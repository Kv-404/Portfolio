// Cloudflare Worker for kv404.dev: serves the static site (wrangler.jsonc assets)
// and one small API, GET /api/insights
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

async function insights(env) {
  if (memo && Date.now() - memo.at < 3600e3) return json(memo.body, 3600);
  if (!env.CF_API_TOKEN || !HEX32.test(env.CF_ACCOUNT_ID || '') || !HEX32.test(env.CF_SITE_TAG || '')) {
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
  const body = { configured: true, since: day(since), until: day(until), days, now: sum(days.slice(-30)), before: sum(days.slice(0, -30)) };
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
