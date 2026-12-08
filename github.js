/* KV — GitHub activity graph (home + insights). Needs common.js. */
(() => {
'use strict';
const { $, SFX } = window.KV;
/* ───────────── GitHub activity ───────────── */
window.KVGitHub = (() => {
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmt = d => { const x = new Date(d + 'T00:00:00'); return `${DAYS[x.getDay()]} ${x.getDate()} ${MONTHS[x.getMonth()]}`; };
  const LEAF = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 11.5V6.5C6 3.5 8 1.5 11 1.5 11 4.5 9 6.5 6 6.5ZM6 8C6 6 4.5 4.5 1.5 4.5 1.5 6.5 3 8 6 8Z"/></svg>';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function load() {
    const r = await fetch('https://github-contributions-api.jogruber.de/v4/Kv-404?y=last');
    if (!r.ok) throw new Error('gh ' + r.status);
    const data = await r.json();
    const days = (data.contributions || []).filter(d => d.date <= new Date().toISOString().slice(0, 10));
    if (!days.length) throw new Error('empty');
    return days;
  }
  // public repos, fetched once per page (insights uses it too)
  let reposP = null;
  function repos() {
    reposP = reposP || fetch('https://api.github.com/users/Kv-404/repos?per_page=100&type=owner&sort=pushed')
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(all => all.filter(x => !x.fork && !x.private));
    return reposP;
  }
  function stats(days) {
    const total = days.reduce((a, d) => a + d.count, 0);
    let longest = 0, run = 0;
    for (const d of days) { run = d.count ? run + 1 : 0; longest = Math.max(longest, run); }
    return { total, longest };
  }

  function render(box, days) {
    const s = stats(days);
    const pad = new Date(days[0].date + 'T00:00:00').getDay();
    const weeks = Math.ceil((days.length + pad) / 7);
    const last = days.length - 1;
    // month labels at the first week that holds the 1st; drop ones that would touch
    const months = [];
    days.forEach((d, i) => { if (d.date.endsWith('-01') || i === 0) months.push([Math.floor((i + pad) / 7), MONTHS[+d.date.slice(5, 7) - 1]]); });
    for (let k = months.length - 2; k >= 0; k--) if (months[k + 1][0] - months[k][0] < 3) months.splice(k, 1);
    const cells = '<i class="pad"></i>'.repeat(pad) + days.map((d, i) => {
      const w = Math.floor((i + pad) / 7), r = (i + pad) % 7;
      return `<i data-l="${d.level}" data-c="${d.count}" data-d="${d.date}"${i === last ? ' class="today"' : ''} style="--w:${w};--r:${r};--z:${weeks - 1 - w}"></i>`;
    }).join('');
    box.innerHTML = `
      <div class="gh-scroll">
        <div class="gh-cal" style="--weeks:${weeks}">
          <div class="gh-months">${months.map(([w, m]) => `<span style="--w:${w}">${m}</span>`).join('')}</div>
          <div class="gh-wd"><span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span></div>
          <div class="gh-grid" role="img" aria-label="${s.total} GitHub contributions in the last year. Longest streak ${s.longest} days.">${cells}</div>
        </div>
      </div>
      <div class="gh-foot mono">
        <div class="gh-legend">less <i data-l="0"></i><i data-l="1"></i><i data-l="2"></i><i data-l="3"></i><i data-l="4"></i> more
          <span class="gh-key" hidden><i class="new">${LEAF}</i> new repo</span></div>
        <a href="https://github.com/Kv-404" target="_blank" rel="noopener">github.com/Kv-404 ↗</a>
      </div>
      <div class="gh-tip mono" role="status" aria-live="polite" hidden></div>`;

    const cal = $('.gh-cal', box), scroll = $('.gh-scroll', box), grid = $('.gh-grid', box), tip = $('.gh-tip', box);

    // dots grow to fill the width; on small screens they stay readable and the graph scrolls
    const fit = () => {
      const g = 2.5, room = scroll.clientWidth - 28;
      const c = Math.max(9, Math.min(16, room / weeks - g));
      cal.style.setProperty('--c', c + 'px'); cal.style.setProperty('--g', g + 'px');
      scroll.scrollLeft = scroll.scrollWidth;
    };
    fit();
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(scroll);
    requestAnimationFrame(() => box.classList.add('in'));

    // days a public repo was born get a little sprout
    const born = new Map();
    repos().then(all => {
      for (const x of all) {
        const d = (x.created_at || '').slice(0, 10);
        if (d >= days[0].date) born.set(d, [...(born.get(d) || []), x.name]);
      }
      for (const [d] of born) {
        const c = grid.querySelector(`i[data-d="${d}"]`);
        if (c) { c.classList.add('new'); c.innerHTML = LEAF; }
      }
      if (born.size) $('.gh-key', box).hidden = false;
    }).catch(() => {});

    let lastCell = null;
    grid.addEventListener('pointerover', e => {
      const c = e.target.closest('i[data-d]'); if (!c || c === lastCell) return;
      lastCell = c;
      const n = +c.dataset.c, br = box.getBoundingClientRect(), cr = c.getBoundingClientRect();
      const nw = born.get(c.dataset.d);
      tip.innerHTML = `<b>${n || 'No'}</b> contribution${n === 1 ? '' : 's'} · ${fmt(c.dataset.d)}${nw ? `<br><span>new repo: ${nw.map(esc).join(', ')}</span>` : ''}`;
      tip.hidden = false;
      tip.style.left = Math.max(4, Math.min(br.width - tip.offsetWidth - 4, cr.left - br.left + cr.width / 2 - tip.offsetWidth / 2)) + 'px';
      tip.style.top = (cr.top - br.top - tip.offsetHeight - 8) + 'px';
      // the graph is a tiny instrument: weekday picks the note, busy days ring an octave up
      const wd = new Date(c.dataset.d + 'T00:00:00').getDay();
      if (n) SFX.play('note', { i: wd + (+c.dataset.l >= 3 ? 4 : 0), v: 0.012 + c.dataset.l * 0.005, x: e.clientX });
      if (nw) SFX.play('plip', { x: e.clientX });
    });
    grid.addEventListener('pointerleave', () => { tip.hidden = true; lastCell = null; });
    return s;
  }
  return { load, render, stats, repos };
})();
})();
