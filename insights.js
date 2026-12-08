/* KV — insights section on the home page: visitor stats + chart. Needs common.js. */
(() => {
'use strict';
const { $, SFX } = window.KV;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = d => { const x = new Date(d + 'T00:00:00'); return `${x.getDate()} ${MON[x.getMonth()]}`; };
const nf = n => n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : Math.round(n).toLocaleString('en-IN');

// up/down against the 30 days before
function delta(now, before) {
  if (!before) return now ? '<i class="dl up">new</i>' : '';
  const p = (now - before) / before * 100;
  if (Math.abs(p) < 0.5) return '<i class="dl">±0%</i>';
  return `<i class="dl ${p > 0 ? 'up' : 'down'}">${p > 0 ? '↗' : '↘'} ${Math.abs(p).toFixed(Math.abs(p) < 10 ? 1 : 0)}%</i>`;
}

async function traffic() {
  const box = $('#traffic');
  let data = null;
  try { const r = await fetch('/api/insights', { headers: { accept: 'application/json' } }); if (r.ok) data = await r.json(); } catch (e) {}
  if (!data || !data.configured || !data.days || !data.days.length) {
    const fake = Array.from({ length: 30 }, (_, i) => ({ date: '', visits: 4 + Math.sin(i / 4) * 2 + (i % 5) * 0.4, views: 7 + Math.sin(i / 4) * 3 + (i % 7) * 0.5 }));
    box.innerHTML = `<div class="empty">${chartSVG(fake, true)}<p class="empty-note">Visitor numbers show up here once Cloudflare Web Analytics has data.</p></div>`;
    return;
  }
  let days = data.days.slice(-30);
  const prev = data.days.slice(0, -30);
  // a young site: start the chart on the first day anyone came, not on a run of empty days
  const first = days.findIndex(d => d.views || d.visits);
  const young = data.days.findIndex(d => d.views || d.visits) > 0;   // nothing before the first visit → no fair comparison yet
  if (first > 0 && days.length - first >= 3) {
    days = days.slice(first);
    const hint = $('#insights .bh .hint');
    if (hint) hint.textContent = `since ${short(days[0].date)}`;
  }
  const now = data.now, before = young ? { visits: 0, views: 0 } : data.before;
  const best = days.reduce((a, d) => d.views > a.views ? d : a, days[0]);
  const prevBest = young ? 0 : prev.reduce((a, d) => Math.max(a, d.views), 0);
  const ppv = now.visits ? now.views / now.visits : 0, ppvB = before.visits ? before.views / before.visits : 0;
  box.innerHTML = `
    <div class="tr-stats">
      <div><span>Visits</span><b>${nf(now.visits)}${delta(now.visits, before.visits)}</b></div>
      <div><span>Page views</span><b>${nf(now.views)}${delta(now.views, before.views)}</b></div>
      <div><span>Pages per visit</span><b>${ppv.toFixed(1)}${delta(ppv, ppvB)}</b></div>
      <div><span>Best day · ${short(best.date)}</span><b>${nf(best.views)}${delta(best.views, prevBest)}</b></div>
    </div>
    <div class="tr-legend mono"><span class="lv">Visits</span><span class="lp">Page views</span></div>
    <div class="tr-chart">${chartSVG(days, false)}<div class="gh-tip mono" hidden></div></div>`;
  hover(box, days);
}

// smooth line through the points (monotone, so it never overshoots below zero)
function smooth(pts) {
  if (pts.length < 2) return '';
  const n = pts.length, dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i]; }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], h = a * a + b * b;
    if (h > 9) { const k = 3 / Math.sqrt(h); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${(pts[i][0] + h).toFixed(1)} ${(pts[i][1] + t[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)} ${(pts[i + 1][1] - t[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)} ${pts[i + 1][1].toFixed(1)}`;
  }
  return d;
}
const G = { W: 640, H: 230, L: 4, R: 4, T: 34, B: 24 };
// hand-drawn look: a steady pseudo-random wobble, so the chart looks the same on every load
const wob = (k, amp) => (Math.sin(k * 12.9898) * 43758.5453 % 1) * amp;
// a ruled line drawn by hand: a slight bow and wobble, and it overshoots its ends a little
function handLine(x0, y0, x1, y1, seed) {
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / 40)), bow = wob(seed, 1.6);
  let d = `M${(x0 - 2 + wob(seed + 1, 3)).toFixed(1)} ${(y0 + wob(seed + 2, 1)).toFixed(1)}`;
  for (let i = 1; i <= n; i++) {
    const f = i / n, x = x0 + (x1 - x0) * f + (i === n ? 2 + wob(seed + 3, 3) : 0), y = y0 + (y1 - y0) * f + Math.sin(f * Math.PI) * bow + wob(seed + i * 7, 0.7);
    d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}
// the same points, nudged a touch: drawn over the main line, it reads as a second pen stroke
const jitter = (pts, seed) => pts.map(([x, y], i) => [x + wob(seed + i * 3, 1.4) - 0.7, y + wob(seed + i * 5, 2.2) - 1.1]);
// a ring around the best day, drawn in one go and not quite closed
function handRing(cx, cy, r, seed) {
  let d = '';
  for (let i = 0; i <= 26; i++) {
    const a = -0.6 + (i / 24) * Math.PI * 2, rr = r + wob(seed + i, 1.4) - 0.7 + i * 0.08;
    d += `${i ? ' L' : 'M'}${(cx + Math.cos(a) * rr * 1.15).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
  }
  return d;
}
// the drawn line is a 3-day average so a few visits don't zigzag; hover still shows each day's real numbers
const avg3 = (days, key) => days.map((d, i) => {
  const w = days.slice(Math.max(0, i - 1), i + 2);
  return w.reduce((a, z) => a + z[key], 0) / w.length;
});
const scale = days => Math.max(...avg3(days, 'views'), 1) * 1.15;
const gx = (i, n) => G.L + i * (G.W - G.L - G.R) / Math.max(1, n - 1);

function chartSVG(days, ghost) {
  const { W, H, L, R, T, B } = G, n = days.length;
  const max = ghost ? Math.max(...days.map(d => d.views), 1) * 1.08 : scale(days);
  const y = v => T + (H - T - B) * (1 - v / max);
  const sv = ghost ? days.map(d => d.visits) : avg3(days, 'visits'), sp = ghost ? days.map(d => d.views) : avg3(days, 'views');
  const pts = key => (key === 'views' ? sp : sv).map((v, i) => [gx(i, n), y(v)]);
  const pv = smooth(pts('views')), vv = smooth(pts('visits'));
  const pv2 = smooth(jitter(pts('views'), 11)), vv2 = smooth(jitter(pts('visits'), 29));
  const area = `${pv} L${gx(n - 1, n)} ${H - B} L${gx(0, n)} ${H - B} Z`;
  let bi = 0; days.forEach((d, i) => { if (d.views > days[bi].views) bi = i; });
  const bx = gx(bi, n), by = y(sp[bi]), anchor = bx < 90 ? 'start' : bx > W - 90 ? 'end' : 'middle';
  const every = n > 20 ? 7 : n > 10 ? 4 : 2;
  const ticks = ghost ? '' : days.map((d, i) => (i % every === 0 || i === n - 1) && !(i !== n - 1 && i > n - every + 1) ? `<text x="${gx(i, n)}" y="${H - 6}" text-anchor="${i === n - 1 ? 'end' : 'middle'}">${short(d.date)}</text>` : '').join('');
  return `<svg class="chart${ghost ? ' ghost' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${ghost ? 'Empty chart' : `Visits and page views per day, ${short(days[0].date)} to ${short(days[n - 1].date)}`}">
    <defs><linearGradient id="trfade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".16"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
    <g class="grid">${[0.33, 0.66].map((f, k) => { const gy = T + (H - T - B) * f; return `<path d="${handLine(L, gy, W - R, gy, 40 + k * 9)}"/>`; }).join('')}<path d="${handLine(L, H - B, W - R, H - B, 77)}" class="base"/></g>
    <path class="area" d="${area}"/>
    <g class="pen"><path class="ln lp" d="${pv}"/><path class="ln lp sk" d="${pv2}"/><path class="ln lv" d="${vv}"/><path class="ln lv sk" d="${vv2}"/></g>
    ${ghost ? '' : `<g class="best"><path d="M${bx} ${(by - 8).toFixed(1)} Q${(bx + 1.6).toFixed(1)} ${((by + T) / 2).toFixed(1)} ${(bx - 0.6).toFixed(1)} ${T - 8}"/><text x="${bx}" y="${T - 14}" text-anchor="${anchor}">Best day <tspan>${days[bi].views}</tspan></text><circle cx="${bx}" cy="${by}" r="3"/><path class="ring" d="${handRing(bx, by, 7, 5)}"/></g>`}
    <g class="xt">${ticks}</g>
    <path class="guide" d="M0 ${T} V${H - B}" style="opacity:0"/>
    <circle class="dot dv" r="4" cx="-9" cy="-9"/><circle class="dot dp" r="4" cx="-9" cy="-9"/>
  </svg>`;
}

function hover(box, days) {
  const svg = $('.chart', box), tip = $('.gh-tip', box), guide = $('.guide', svg), dv = $('.dv', svg), dp = $('.dp', svg);
  const wrap = $('.tr-chart', box), n = days.length;
  const max = scale(days), y = v => G.T + (G.H - G.T - G.B) * (1 - v / max);
  const sv = avg3(days, 'visits'), sp = avg3(days, 'views');
  let lastI = -1;
  svg.addEventListener('pointermove', e => {
    const r = svg.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width * G.W;
    const i = Math.max(0, Math.min(n - 1, Math.round((fx - G.L) / ((G.W - G.L - G.R) / (n - 1)))));
    if (i === lastI) return; lastI = i;
    const x = gx(i, n), d = days[i];
    guide.setAttribute('d', `M${x} ${G.T} V${G.H - G.B}`); guide.style.opacity = 1; svg.classList.add('hov');
    dv.setAttribute('cx', x); dv.setAttribute('cy', y(sv[i])); dp.setAttribute('cx', x); dp.setAttribute('cy', y(sp[i]));
    tip.innerHTML = `<b>${short(d.date)}</b> · ${d.visits} visit${d.visits === 1 ? '' : 's'} · ${d.views} view${d.views === 1 ? '' : 's'}`;
    tip.hidden = false;
    const bw = wrap.getBoundingClientRect().width;
    tip.style.left = Math.max(0, Math.min(bw - tip.offsetWidth, x / G.W * bw - tip.offsetWidth / 2)) + 'px';
    tip.style.top = '-30px';
    SFX.play('note', { i: Math.min(10, Math.round(d.views / Math.max(...days.map(z => z.views), 1) * 10)), v: 0.014, x: e.clientX });
  });
  svg.addEventListener('pointerleave', () => { tip.hidden = true; guide.style.opacity = 0; svg.classList.remove('hov'); dv.setAttribute('cx', -9); dp.setAttribute('cx', -9); lastI = -1; });
}

traffic();
})();
