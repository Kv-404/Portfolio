# kv404.dev

Personal site of KV. Plain HTML, CSS and JS, served by a small Cloudflare Worker.

- `index.html`, `style.css`, `common.js`, `app.js`, `github.js`, `insights.js`: the site
- `worker.js`: serves the files and `GET /api/insights` (daily visitor totals from Cloudflare Web Analytics, nothing per visitor)
- `wrangler.jsonc`: Worker config

Run locally: `wrangler dev`. Secrets (`CF_API_TOKEN`, `CF_ACCOUNT_ID`, `CF_SITE_TAG`) live only in Cloudflare or a git-ignored `.dev.vars`.

MIT licensed.
