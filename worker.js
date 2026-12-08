// Cloudflare Worker for kv404.dev: serves the static site (wrangler.jsonc assets)
// and one small API, GET /api/insights
//
// Returns daily totals for the last 30 days from Cloudflare Web Analytics,
// plus view counts for this site's own pages. Nothing per visitor: no IPs,
// countries, referrers, devices or user agents ever leave this function.
//
// Needs three secrets on the Worker (Settings → Variables and Secrets).
// They are secrets and must never be committed to this public repo:
//   CF_API_TOKEN   API token with "Account Analytics: Read" only
//   CF_ACCOUNT_ID  the account id (32 hex characters)
//   CF_SITE_TAG    the Web Analytics site tag (32 hex characters)
// For local `wrangler dev`, put them in .dev.vars (git-ignored).

const PAGES = ['/', '/aayam-id', '/foyer', '/aayam', '/image-to-poem'];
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

async function insights(env) {
  if (memo && Date.now() - memo.at < 3600e3) return json(memo.body, 3600);
  if (!env.CF_API_TOKEN || !HEX32.test(env.CF_ACCOUNT_ID || '') || !HEX32.test(env.CF_SITE_TAG || '')) {
    return json({ configured: false }, 300);
  }

  const day = d => d.toISOString().slice(0, 10);
  const until = new Date();
  const since = new Date(until.getTime() - 29 * 864e5);
  const filter = `{ siteTag: "${env.CF_SITE_TAG}", date_geq: "${day(since)}", date_leq: "${day(until)}" }`;
  const query = `{ viewer { accounts(filter: { accountTag: "${env.CF_ACCOUNT_ID}" }) {
    days: rumPageloadEventsAdaptiveGroups(limit: 60, filter: ${filter}, orderBy: [date_ASC]) { count sum { visits } dimensions { date } }
    pages: rumPageloadEventsAdaptiveGroups(limit: 200, filter: ${filter}, orderBy: [count_DESC]) { count dimensions { requestPath } }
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

  // only this site's own pages, never raw paths (they could hold anything)
  const views = new Map(PAGES.map(p => [p, 0]));
  for (const g of acc.pages || []) {
    const p = (g.dimensions.requestPath || '').replace(/\/+$/, '') || '/';
    if (views.has(p)) views.set(p, views.get(p) + (g.count || 0));
  }
  const pages = [...views].map(([path, v]) => ({ path, views: v })).filter(p => p.views > 0).sort((a, b) => b.views - a.views);

  const totals = days.reduce((a, d) => ({ visits: a.visits + d.visits, views: a.views + d.views }), { visits: 0, views: 0 });
  const body = { configured: true, since: day(since), until: day(until), days, pages, totals };
  memo = { at: Date.now(), body };
  return json(body, 3600);
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === '/api/insights') {
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
      return insights(env);
    }
    return env.ASSETS.fetch(request);
  },
};
