/* KV — insights section on the home page. Needs common.js and github.js. */
(() => {
'use strict';
const { $, SFX } = window.KV;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = d => { const x = new Date(d + 'T00:00:00'); return `${x.getDate()} ${MON[x.getMonth()]}`; };
const nf = n => n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : n.toLocaleString('en-IN');

/* ───── visitors (from /api/insights: totals only) ───── */
async function traffic() {
  const box = $('#traffic');
  let data = null;
  try { const r = await fetch('/api/insights', { headers: { accept: 'application/json' } }); if (r.ok) data = await r.json(); } catch (e) {}
  if (!data || !data.configured || !data.days || !data.days.length) {
    box.innerHTML = `<div class="empty">
      ${chartSVG(Array.from({ length: 30 }, (_, i) => ({ date: '', visits: 3 + Math.sin(i / 3) * 2 + (i % 5), views: 5 + Math.sin(i / 3) * 3 + (i % 7) })), true)}
      <p class="empty-note">Visitor numbers show up here once the site is live and Cloudflare Web Analytics is on.</p></div>`;
    return;
  }
  const t = data.totals || {};
  const best = data.days.reduce((a, d) => d.views > a.views ? d : a, data.days[0]);
  box.innerHTML = `
    <div class="gh-stats tr-stats">
      <div><b>${nf(t.visits || 0)}</b><span>visits</span></div>
      <div><b>${nf(t.views || 0)}</b><span>page views</span></div>
      <div><b>${nf(best.views)}</b><span>best day · ${short(best.date)}</span></div>
      <div><b>${t.visits ? (t.views / t.visits).toFixed(1) : '0'}</b><span>pages per visit</span></div>
    </div>
    <div class="tr-chart">${chartSVG(data.days, false)}<div class="gh-tip mono" hidden></div></div>
    <div class="tr-legend mono"><span class="lv">visits</span><span class="lp">page views</span></div>
    ${data.pages && data.pages.length ? `<h3 class="sub">Most viewed</h3><ul class="tops">${(() => {
      const max = Math.max(...data.pages.map(p => p.views), 1);
      return data.pages.map(p => `<li><span class="mono">${esc(p.path)}</span><i style="--w:${(p.views / max * 100).toFixed(1)}%"></i><b class="mono">${nf(p.views)}</b></li>`).join('');
    })()}</ul>` : ''}`;
  hover(box, data.days);
}

// a slightly wobbly, hand-drawn line chart
function chartSVG(days, ghost) {
  const W = 640, H = 200, L = 6, R = 6, T = 18, B = 26;
  const max = Math.max(...days.map(d => d.views), 1) * 1.12;
  const x = i => L + i * (W - L - R) / Math.max(1, days.length - 1);
  const y = v => T + (H - T - B) * (1 - v / max);
  const line = key => days.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d[key]).toFixed(1)}`).join(' ');
  const area = `${line('views')} L${x(days.length - 1)} ${H - B} L${x(0)} ${H - B} Z`;
  let best = 0; days.forEach((d, i) => { if (d.views > days[best].views) best = i; });
  const ticks = ghost ? '' : days.map((d, i) => (i % 7 === 0 || i === days.length - 1) ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${short(d.date)}</text>` : '').join('');
  const grid = [0.25, 0.5, 0.75].map(f => `<path d="M${L} ${(T + (H - T - B) * f).toFixed(1)} H${W - R}"/>`).join('');
  const bx = x(best), by = y(days[best].views);
  return `<svg class="chart${ghost ? ' ghost' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${ghost ? 'Empty chart' : 'Visits and page views per day for the last 30 days'}">
    <g class="grid">${grid}<path d="M${L} ${H - B} H${W - R}" class="base"/></g>
    <path class="area" d="${area}"/>
    <g class="pen"><path class="lp" d="${line('views')}"/><path class="lv" d="${line('visits')}"/></g>
    ${ghost ? '' : `<g class="best"><circle cx="${bx}" cy="${by}" r="4"/><path d="M${bx + (bx > W - 140 ? -14 : 14)} ${by - 14} q${bx > W - 140 ? -18 : 18} -10 ${bx > W - 140 ? -40 : 40} -8"/><text x="${bx + (bx > W - 140 ? -60 : 60)}" y="${by - 20}" text-anchor="middle">best day</text></g>`}
    <g class="ticks">${ticks}</g>
    <path class="guide" d="M0 ${T} V${H - B}" style="opacity:0"/>
  </svg>`;
}
function hover(box, days) {
  const svg = $('.chart', box), tip = $('.gh-tip', box), guide = $('.guide', svg);
  if (!svg) return;
  let lastI = -1;
  svg.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width;
    const i = Math.max(0, Math.min(days.length - 1, Math.round((fx * 640 - 6) / ((640 - 12) / (days.length - 1)))));
    if (i === lastI) return; lastI = i;
    const gx = 6 + i * (640 - 12) / (days.length - 1);
    guide.setAttribute('d', `M${gx} 18 V174`); guide.style.opacity = 1;
    const d = days[i];
    tip.textContent = `${short(d.date)} · ${d.visits} visits · ${d.views} views`;
    tip.hidden = false;
    const bw = box.querySelector('.tr-chart').getBoundingClientRect().width;
    tip.style.left = Math.max(0, Math.min(bw - tip.offsetWidth, gx / 640 * bw - tip.offsetWidth / 2)) + 'px';
    tip.style.top = '-6px';
    SFX.play('note', { i: Math.min(10, Math.round(d.views / Math.max(...days.map(x => x.views), 1) * 10)), v: 0.014, x: e.clientX });
  });
  svg.addEventListener('pointerleave', () => { tip.hidden = true; guide.style.opacity = 0; lastI = -1; });
}

/* ───── public repos + languages ───── */
const LANG = { JavaScript: '#f7df1e', TypeScript: '#3178c6', Python: '#4b8bbe', Java: '#ed8b00', 'C++': '#3c8fd6', C: '#a8b9cc', HTML: '#e34f26', CSS: '#663399', Rust: '#dea584', Dart: '#40c4ff', 'Jupyter Notebook': '#f37626', Shell: '#4eaa25', TSQL: '#e48e00', PLpgSQL: '#336791', GLSL: '#5586a4' };
async function repos() {
  const box = $('#repos');
  try {
    const all = await window.KVGitHub.repos();
    const stars = all.reduce((a, x) => a + x.stargazers_count, 0);
    const langs = {};
    for (const x of all) if (x.language) langs[x.language] = (langs[x.language] || 0) + 1;
    const ls = Object.entries(langs).sort((a, b) => b[1] - a[1]);
    const tot = ls.reduce((a, [, n]) => a + n, 0) || 1;
    const top = ls.slice(0, 7), rest = ls.slice(7).reduce((a, [, n]) => a + n, 0);
    if (rest) top.push(['Other', rest]);
    $('#rp-sum').textContent = `${all.length} public · ${stars} ★`;
    const recent = all.slice(0, 6);
    box.innerHTML = `
      <div class="langbar" role="img" aria-label="Main language of each public repo">${top.map(([l, n]) => `<span style="--w:${(n / tot * 100).toFixed(2)}%;--b:${LANG[l] || 'var(--dim)'}" title="${esc(l)}: ${n}"></span>`).join('')}</div>
      <ul class="langs">${top.map(([l, n]) => `<li style="--b:${LANG[l] || 'var(--dim)'}"><i></i>${esc(l)} <span class="mono dim">${n}</span></li>`).join('')}</ul>
      <h3 class="sub">Recently pushed</h3>
      <ul class="recent">${recent.map((x, k) => `<li><a href="${esc(x.html_url)}" target="_blank" rel="noopener" data-note="${k + 2}">
        <b>${esc(x.name)}</b><span>${esc(x.description || '')}</span><small class="mono">${x.language ? esc(x.language) + ' · ' : ''}${short(x.pushed_at.slice(0, 10))}</small></a></li>`).join('')}</ul>`;
  } catch (e) {
    box.innerHTML = '<p class="pad"><a class="mono" href="https://github.com/Kv-404?tab=repositories" target="_blank" rel="noopener">See repos on GitHub ↗</a></p>';
  }
}

traffic();
repos();
})();
