// Cloudflare Worker for kv404.dev: serves the static site (wrangler.jsonc assets)
// and two small read-only APIs:
//   GET /api/insights  visits + page views per day, plus the all-time visit total
//   GET /api/github    the contribution graph + public repos for Kv-404, cached 15 minutes
//
// Returns daily visits and page views for the last 60 days from Cloudflare Web
// Analytics (30 to show, 30 before that to compare). Nothing per visitor: no
// IPs, paths, countries, referrers, devices or user agents leave this Worker.
//
// Needs three secrets on the Worker (Settings → Variables and Secrets).
// They are secrets and must never be committed to this public repo:
//   CF_API_TOKEN   API token with "Account Analytics: Read" only
//   CF_ACCOUNT_ID  the account id (32 hex characters)
//   CF_SITE_TAG    the Web Analytics site tag (32 hex characters)
// For local `wrangler dev`, put them in .dev.vars (git-ignored).


const HEX32 = /^[a-f0-9]{32}$/i;

function json(body, maxAge) {
  return new Response(JSON.stringify(body), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': `public, max-age=${maxAge}`,
      'x-content-type-options': 'nosniff',
    },
  });
}

let memo = null; // per isolate: one GraphQL query an hour at most

async function insights(env, request) {
  if (memo && Date.now() - memo.at < 3600e3) return json(memo.body, 3600);
  if (!env.CF_API_TOKEN || !HEX32.test(env.CF_ACCOUNT_ID || '') || !HEX32.test(env.CF_SITE_TAG || '')) {
    // local preview (wrangler dev) has no secrets: borrow the live site's public numbers
    const host = new URL(request.url).hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      const r = await fetch('https://kv404.dev/api/insights').catch(() => null);
      if (r && r.ok) return json(await r.json(), 300);
    }
    return json({ configured: false }, 300);
  }

  const day = d => d.toISOString().slice(0, 10);
  const until = new Date();
  const since = new Date(until.getTime() - 59 * 864e5);
  const filter = `{ siteTag: "${env.CF_SITE_TAG}", date_geq: "${day(since)}", date_leq: "${day(until)}" }`;
  const query = `{ viewer { accounts(filter: { accountTag: "${env.CF_ACCOUNT_ID}" }) {
    days: rumPageloadEventsAdaptiveGroups(limit: 100, filter: ${filter}, orderBy: [date_ASC]) { count sum { visits } dimensions { date } }
  } } }`;

  let acc;
  try {
    const r = await fetch('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.CF_API_TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    if (!r.ok) return json({ configured: true, error: 'upstream' }, 120);
    const data = await r.json();
    acc = data && data.data && data.data.viewer && data.data.viewer.accounts && data.data.viewer.accounts[0];
  } catch (e) {
    return json({ configured: true, error: 'upstream' }, 120);
  }
  if (!acc) return json({ configured: true, error: 'no data' }, 120);

  // one entry per day, zeros where nothing happened
  const byDay = new Map((acc.days || []).map(g => [g.dimensions.date, { visits: g.sum.visits || 0, views: g.count || 0 }]));
  const days = [];
  for (let t = since.getTime(); t <= until.getTime() + 1; t += 864e5) {
    const d = day(new Date(t)), v = byDay.get(d) || { visits: 0, views: 0 };
    days.push({ date: d, visits: v.visits, views: v.views });
  }

  const sum = list => list.reduce((a, d) => ({ visits: a.visits + d.visits, views: a.views + d.views }), { visits: 0, views: 0 });
  const now = sum(days.slice(-30)), before = sum(days.slice(0, -30));
  const total = (await allTime(env, until).catch(() => null)) ?? now.visits + before.visits;
  const body = { configured: true, since: day(since), until: day(until), days, now, before, total };
  memo = { at: Date.now(), body };
  return json(body, 3600);
}

// every visit since the site went up. Cloudflare keeps Web Analytics for a limited time
// (about six months), so very old visits drop out of this number.
const SITE_START = '2026-11-01';
async function allTime(env, until) {
  const day = d => d.toISOString().slice(0, 10);
  const parts = [];
  for (let a = new Date(SITE_START + 'T00:00:00Z'); a <= until; a = new Date(a.getTime() + 30 * 864e5)) {
    const b = new Date(Math.min(a.getTime() + 29 * 864e5, until.getTime()));
    parts.push(`t${parts.length}: rumPageloadEventsAdaptiveGroups(limit: 1, filter: { siteTag: "${env.CF_SITE_TAG}", date_geq: "${day(a)}", date_leq: "${day(b)}" }) { sum { visits } }`);
  }
  const r = await fetch('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.CF_API_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query: `{ viewer { accounts(filter: { accountTag: "${env.CF_ACCOUNT_ID}" }) { ${parts.join(' ')} } } }` }),
  });
  if (!r.ok) return null;
  const d = await r.json();
  const acc = d && d.data && d.data.viewer && d.data.viewer.accounts && d.data.viewer.accounts[0];
  if (!acc) return null;
  return Object.values(acc).reduce((n, g) => n + ((g && g[0] && g[0].sum && g[0].sum.visits) || 0), 0);
}

/* ───────────── /api/github: contributions + public repos ─────────────
   Fetched here and cached, so the page gets them in one quick same-site call
   instead of asking two outside services from every visitor's browser. */
let ghMemo = null;
async function github(env, request) {
  if (ghMemo && Date.now() - ghMemo.at < 900e3) return json(ghMemo.body, 900);
  const cache = typeof caches !== 'undefined' ? caches.default : null, key = new Request(new URL('/api/github', request.url).toString());
  const hit = cache && await cache.match(key).catch(() => null);
  if (hit) return hit;
  const get = (u, accept) => fetch(u, { headers: { 'user-agent': 'kv404.dev', accept }, signal: AbortSignal.timeout(8000) }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  const [c, r] = await Promise.all([
    get('https://github-contributions-api.jogruber.de/v4/Kv-404?y=last', 'application/json'),
    get('https://api.github.com/users/Kv-404/repos?per_page=100&type=owner&sort=pushed', 'application/vnd.github+json'),
  ]);
  if (!c && !r) return json({ days: null, repos: null }, 60);
  const body = {
    days: c && c.contributions ? c.contributions.map(d => ({ date: d.date, count: d.count, level: d.level })) : null,
    repos: Array.isArray(r) ? r.filter(x => !x.fork && !x.private).map(x => ({ name: x.name, html_url: x.html_url, description: x.description, pushed_at: x.pushed_at, created_at: x.created_at })) : null,
  };
  ghMemo = { at: Date.now(), body };
  const res = json(body, 900);
  if (cache) await cache.put(key, res.clone()).catch(() => {});
  return res;
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const api = { '/api/insights': insights, '/api/github': github }[path];
    if (api) {
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
      return api(env, request);
    }
    if (path.startsWith('/api/')) return json({ error: 'not found' }, 60);
    return env.ASSETS.fetch(request);
  },
};
