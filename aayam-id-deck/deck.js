/* Aayam ID deck: track switch, slide nav, scaling, the live seal demo. No libraries. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, '0');

  const stage = $('#stage'), view = $('#view');
  const all = $$('.slide');
  const TRACKS = ['companies', 'investors'];
  const LABEL = { companies: 'For companies', investors: 'For investors' };

  /* ---------- scale the 1600x900 stage to the window ---------- */
  function fit() {
    const w = view.clientWidth, h = view.clientHeight;
    const m = w < 760 ? 12 : 32;
    const s = Math.min((w - m) / 1600, (h - m) / 900);
    stage.style.transform = `translate(-50%, -50%) scale(${Math.max(s, 0.1)})`;
  }
  addEventListener('resize', fit);
  fit();

  /* ---------- state ---------- */
  const q = new URLSearchParams(location.search);
  let track = TRACKS.includes(q.get('track')) ? q.get('track') : 'companies';
  let list = [];   // slides in the current track
  let cur = 0;

  const inTrack = (el, t) => !el.dataset.track || el.dataset.track === t;

  // footers
  all.forEach(s => {
    const f = document.createElement('div');
    f.className = 'sf';
    f.innerHTML = '<span>Aayam ID</span><span class="sf-n"></span>';
    s.appendChild(f);
  });

  function setTrack(t, keepEl) {
    track = t;
    document.body.classList.toggle('t-companies', t === 'companies');
    document.body.classList.toggle('t-investors', t === 'investors');
    $$('.track button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === t)));
    list = all.filter(s => inTrack(s, t));
    all.forEach(s => {
      s.classList.toggle('out', !inTrack(s, t));
      s.classList.remove('last');
    });
    list[list.length - 1].classList.add('last');
    list.forEach((s, i) => {
      $('.sf-n', s).textContent = `${LABEL[t]} · ${pad(i + 1)} / ${pad(list.length)}`;
      const n = $('.eb .n', s);
      if (n) n.textContent = pad(i + 1);
    });
    // stay on the same slide if it exists in this track, else the nearest earlier one that does
    let idx = 0;
    if (keepEl) {
      let k = all.indexOf(keepEl);
      while (k > 0 && !inTrack(all[k], t)) k--;
      idx = Math.max(0, list.indexOf(all[k]));
    }
    go(idx, true);
  }

  function go(i, instant) {
    cur = Math.max(0, Math.min(list.length - 1, i));
    all.forEach(s => {
      const on = s === list[cur];
      s.classList.toggle('on', on);
      s.classList.toggle('before', !on && list.indexOf(s) > -1 && list.indexOf(s) < cur);
      s.setAttribute('aria-hidden', String(!on));
      if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
    });
    $('#cnt').textContent = `${pad(cur + 1)} / ${pad(list.length)}`;
    $('#progi').style.width = `${((cur + 1) / list.length) * 100}%`;
    $('#prev').disabled = cur === 0;
    $('#next').disabled = cur === list.length - 1;
    const url = new URL(location.href);
    url.searchParams.set('track', track);
    url.hash = cur ? String(cur + 1) : '';
    history.replaceState(null, '', url);
    document.title = `Aayam ID · ${list[cur].getAttribute('aria-label')}`;
  }

  const next = () => go(cur + 1);
  const prev = () => go(cur - 1);

  /* ---------- controls ---------- */
  $('#next').addEventListener('click', next);
  $('#prev').addEventListener('click', prev);
  $$('.track button').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.t !== track) setTrack(b.dataset.t, list[cur]);
  }));

  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) {
      if (k === ' ' && tag === 'a') return;
      e.preventDefault(); next();
    } else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || (k === ' ' && e.shiftKey)) {
      e.preventDefault(); prev();
    } else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(list.length - 1); }
  });

  // swipe
  let sx = 0, sy = 0, st = 0;
  view.addEventListener('touchstart', e => {
    const t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; st = Date.now();
  }, { passive: true });
  view.addEventListener('touchend', e => {
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2 && Date.now() - st < 800) {
      dx < 0 ? next() : prev();
    }
  }, { passive: true });

  /* ---------- moat loop diagram ---------- */
  (function loop() {
    const svg = $('#loop');
    if (!svg) return;
    const cx = 320, cy = 290, R = 215;
    const nodes = [
      ['Company issues IDs', 200],
      ['Staff carry them', 176],
      ['Someone switches jobs', 218],
      ['New employer checks it', 228],
      ['…and starts issuing', 196],
    ];
    const A = i => (-90 + i * 72) * Math.PI / 180;
    const P = (a, r = R) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    let g = '';
    const gap = 25 * Math.PI / 180;
    nodes.forEach((_, i) => {
      const a0 = A(i) + gap, a1 = A(i + 1) - gap;
      const [x0, y0] = P(a0), [x1, y1] = P(a1);
      g += `<path class="arc" d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}"/>`;
      // arrow head, tangent direction at a1
      const tx = -Math.sin(a1), ty = Math.cos(a1), nx = Math.cos(a1), ny = Math.sin(a1);
      const h1 = [x1 - tx * 14 + nx * 8, y1 - ty * 14 + ny * 8], h2 = [x1 - tx * 14 - nx * 8, y1 - ty * 14 - ny * 8];
      g += `<path class="arc" d="M${h1[0].toFixed(1)} ${h1[1].toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)} L${h2[0].toFixed(1)} ${h2[1].toFixed(1)}"/>`;
    });
    nodes.forEach(([t, w], i) => {
      const [x, y] = P(A(i));
      g += `<g class="nd${i === 0 || i === 4 ? ' hl' : ''}"><rect x="${(x - w / 2).toFixed(1)}" y="${(y - 24).toFixed(1)}" width="${w}" height="48" rx="24"/><text x="${x.toFixed(1)}" y="${y.toFixed(1)}">${t}</text></g>`;
    });
    g += `<text class="ctr" x="${cx}" y="${cy - 6}">each issuer</text><text class="ctr2" x="${cx}" y="${cy + 28}">adds verified jobs to</text><text class="ctr2" x="${cx}" y="${cy + 54}">every ID it touches</text>`;
    svg.innerHTML = g;
  })();

  /* ---------- live seal demo ---------- */
  (function sealDemo() {
    const perf = $('#perf'), fph = $('#fph'), fps = $('#fps'), fp = $('#fp'), btn = $('#try');
    if (!perf) return;
    const rec = {
      serial: 'AYM-3K8P-5521', name: 'Arjun Nair', employer: 'sample employer',
      role: 'Support Lead', dates: 'Jun 2021 - Nov 2026', skills: 'Zendesk, team of 8',
      performance: 'Exceeds', exit: 'Resigned, eligible for rehire',
    };
    const canHash = !!(window.crypto && crypto.subtle && window.TextEncoder);
    async function seal(r) {
      const text = JSON.stringify(r, Object.keys(r).sort());
      const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let sealed = '', edited = false;
    async function show() {
      if (!canHash) { fph.textContent = '4ca492e0035e32555dc6f911092812508e6be3924361c901404f04d422f41d3e'; btn.hidden = true; return; }
      const h = await seal({ ...rec, performance: edited ? 'Meets' : 'Exceeds' });
      if (!sealed) sealed = h;
      fph.textContent = h;
      const ok = h === sealed;
      fp.classList.toggle('bad', !ok);
      fps.classList.toggle('g', ok); fps.classList.toggle('bad', !ok);
      fps.textContent = ok ? '✓ matches the seal' : '✕ does not match the seal';
    }
    btn.addEventListener('click', () => {
      edited = !edited;
      perf.textContent = edited ? 'Meets' : 'Exceeds';
      perf.classList.toggle('ed', edited);
      btn.textContent = edited ? 'Undo the edit' : 'Try an edit: change one word';
      show();
    });
    show();
  })();

  /* ---------- start ---------- */
  const h = parseInt(location.hash.slice(1), 10);
  setTrack(track);
  if (h > 1) go(h - 1, true);
  document.title = `Aayam ID · ${list[cur].getAttribute('aria-label')}`;
})();
