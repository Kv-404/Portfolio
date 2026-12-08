/* KV — GitHub activity graph (home + insights). Needs common.js. */
(() => {
'use strict';
const { $, SFX } = window.KV;
/* ───────────── GitHub activity ───────────── */
window.KVGitHub = (() => {
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmt = d => { const x = new Date(d + 'T00:00:00'); return `${DAYS[x.getDay()]} ${x.getDate()} ${MONTHS[x.getMonth()]}`; };
  const STK = ['s-sprout', 's-plane', 's-blocks', 's-note', 's-heart', 's-quill', 's-folder', 's-moon', 's-cup', 's-door'];
  const stk = name => { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) | 0; return `<svg aria-hidden="true"><use href="#${STK[Math.abs(h) % STK.length]}"/></svg>`; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // everything comes from our own /api/github (cached on the server), asked for as soon as the page loads
  const apiP = fetch('/api/github', { headers: { accept: 'application/json' } }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  async function load() {
    const d = await apiP;
    let days = d && d.days;
    if (!days) {
      const r = await fetch('https://github-contributions-api.jogruber.de/v4/Kv-404?y=last');
      if (!r.ok) throw new Error('gh ' + r.status);
      days = (await r.json()).contributions || [];
    }
    days = days.filter(d => d.date <= new Date().toISOString().slice(0, 10));
    if (!days.length) throw new Error('empty');
    return days;
  }
  // public repos, fetched once per page (insights uses it too)
  let reposP = null;
  function repos() {
    reposP = reposP || apiP.then(d => d && d.repos ? d.repos : fetch('https://api.github.com/users/Kv-404/repos?per_page=100&type=owner&sort=pushed')
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(all => all.filter(x => !x.fork && !x.private)));
    return reposP;
  }
  // a year of empty days: the same grid, so the space is held before the real one lands
  function blank() {
    const out = [], end = new Date();
    for (let i = 364; i >= 0; i--) { const d = new Date(end - i * 864e5); out.push({ date: d.toISOString().slice(0, 10), count: 0, level: 0 }); }
    return out;
  }
  function stats(days) {
    const total = days.reduce((a, d) => a + d.count, 0);
    let longest = 0, run = 0;
    for (const d of days) { run = d.count ? run + 1 : 0; longest = Math.max(longest, run); }
    return { total, longest };
  }

  function render(box, days, opt = {}) {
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
      return `<i data-l="${d.level}" data-c="${d.count}" data-d="${d.date}"${i === last ? ' class="today"' : ''} style="--w:${w};--r:${r};--z:${weeks - 1 - w}">${d.count ? `<b>${d.count > 99 ? '99' : d.count}</b>` : ''}</i>`;
    }).join('');
    box.innerHTML = `
      <div class="gh-scroll">
        <div class="gh-cal" style="--weeks:${weeks}">
          <div class="gh-months">${months.map(([w, m]) => `<span style="--w:${w}">${m}</span>`).join('')}</div>
          <div class="gh-grid" role="img" aria-label="${s.total} GitHub contributions in the last year. Longest streak ${s.longest} days.">${cells}</div>
        </div>
      </div>
      <div class="gh-foot mono">
        <span class="gh-sum">${s.total} contributions · last 12 months</span>
        <div class="gh-legend">Less <i data-l="0"></i><i data-l="1"></i><i data-l="2"></i><i data-l="3"></i><i data-l="4"></i> More
          <span class="gh-key" hidden><i class="new">${stk('kv')}</i> New repo</span></div>
      </div>
      <div class="gh-tip mono" role="status" aria-live="polite" hidden></div>`;

    const cal = $('.gh-cal', box), scroll = $('.gh-scroll', box), grid = $('.gh-grid', box), tip = $('.gh-tip', box);

    // fixed dot size so the numbers stay readable; start at today, drag or scroll for older weeks
    scroll.scrollLeft = scroll.scrollWidth;
    const edge = () => { scroll.classList.toggle('at-start', scroll.scrollLeft < 4); scroll.classList.toggle('at-end', scroll.scrollLeft > scroll.scrollWidth - scroll.clientWidth - 4); };
    scroll.addEventListener('scroll', edge, { passive: true }); edge();
    let drag = null;
    scroll.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') drag = { x: e.clientX, l: scroll.scrollLeft, moved: false }; });
    addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x; if (Math.abs(d) > 3) { drag.moved = true; scroll.classList.add('drag'); } scroll.scrollLeft = drag.l - d; });
    addEventListener('pointerup', () => { drag = null; scroll.classList.remove('drag'); });
    box.classList.toggle('sk', !!opt.sk);
    if (opt.sk) return s;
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
        if (c) { c.classList.add('new'); c.innerHTML = stk(born.get(d)[0]); }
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
  return { load, render, stats, repos, blank };
})();
})();
