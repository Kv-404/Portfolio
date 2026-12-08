/* KV — home page script. Needs common.js first. No libraries. */
(() => {
'use strict';
const { $, $$, reduced, canHover, SFX, copy, toggleSound, store } = window.KV;

/* ───────────── projects ───────────── */
const I = (name, label, color) => ({ name, label, color });
const PROJECTS = [
  {
    slug: 'aayam-id', color: 'blue', sticker: 's-id', name: 'Aayam ID', group: 'main', tag: 'Concept',
    year: '2026', role: 'concept and launch deck',
    ds: 'Verified work history for hiring',
    one: 'Every past job, confirmed by the company that employed you.',
    lead: 'A launch pitch for an HR conference. One ID carries a person’s work history, and each job on it is confirmed by that employer. A hiring team checks it in seconds, with the candidate’s consent.',
    note: 'This is a concept and a launch deck, not a live product.',
    visual: 'idcard',
    facts: [['7 days', 'sensitive details stay open after a yes'], ['~2 min', 'for HR to seal an exit record'], ['1', 'ID per person, serial never reused']],
    flow: ['HR issues the ID', 'person carries it', 'new employer asks', 'person says yes', 'verified history'],
    sections: [
      ['What opens when', [
        ['Basic details', 'role, dates and skills open with the ID serial and date of birth.'],
        ['Sensitive details', 'salary, performance and exit open only after the candidate says yes in the app, for 7 days.'],
        ['Issuing', 'HR uploads a staff list once. Each person is matched by PAN and gets their ID on their phone.'],
        ['Leaving', 'HR writes the record and seals it with a SHA-256 fingerprint. The holder sees it and can flag it.'],
      ]],
    ],
    built: [I(null, 'DPDP Act consent', 'var(--blue)'), I(null, 'EPFO records', 'var(--blue)'), I(null, 'SHA-256 seals', 'var(--blue)')],
    links: [['Open the pitch deck', '/aayam-id/deck', false]],
  },
  {
    slug: 'foyer', color: 'green', sticker: 's-door', name: 'Foyer', group: 'main', tag: 'Live',
    year: '2026', role: 'browser extension',
    ds: 'Calm, private new tab for Brave and Chrome',
    one: 'A calm, private start page for Brave and Chromium.',
    lead: 'The time, a search bar, your bookmarks and a short brief of what matters right now, on one screen. Weather, news, GitHub and live status are each one key away. No account, no tracking, no build step.',
    imgs: [['foyer-home-dark.webp', 'the home screen, dark mode'], ['foyer-search.webp', 'search with live suggestions'], ['foyer-weather.webp', 'weather: next 12 hours and 7 days']],
    facts: [['0', 'dependencies'], ['0', 'trackers or accounts'], ['MV3', 'Brave, Chrome, Edge']],
    sections: [
      ['On the page', [
        ['Brief', 'up to five short lines: weather, one headline, whether your sites are up, open PRs.'],
        ['Search', 'Brave, Google, DuckDuckGo, Kagi and more. Type <code>:3000</code> to open localhost.'],
        ['Ask AI', 'Shift+Enter opens Claude, ChatGPT or Perplexity with your question filled in. Foyer holds no keys.'],
        ['Focus', 'a Pomodoro timer and a site blocker.'],
        ['Your layout', 'turn off anything and the page closes up around what’s left.'],
      ]],
    ],
    built: [I('javascript', 'JavaScript', '#f7df1e'), I('css3', 'CSS', '#2965f1'), I('html5', 'HTML', '#e34f26'), I(null, 'Manifest V3', 'var(--green)')],
    links: [['foyer.kv404.dev', 'https://foyer.kv404.dev', true], ['Source on GitHub', 'https://github.com/Kv-404/Foyer']],
  },
  {
    slug: 'aayam', color: 'orange', sticker: 's-cal', name: 'Aayam', group: 'main', tag: 'Live',
    year: '2026', role: 'design and engineering',
    ds: 'Live college timetable from a Google Sheet',
    one: 'A live college timetable that reads straight from the Google Sheet.',
    lead: 'The timetable office keeps editing the same Google Sheet it always has. Aayam reads it every few minutes, works out what changed, and shows every student and teacher their own week. When a class moves, their phone hears about it.',
    imgs: [['aayam-week.webp', 'week view on a laptop'], ['aayam-phone-day.webp', 'day view on a phone'], ['aayam-all-classes.webp', 'all classes, every batch']],
    facts: [['~400', 'classes a week'], ['~5 min', 'sheet edit to every phone'], ['0.3 ms', 'Worker CPU per read'], ['₹0', 'a month to run']],
    flow: ['Google Sheet', 'sync job (GitHub Actions)', 'D1 database', 'Worker API', 'phone and laptop'],
    sections: [
      ['Who uses it', [
        ['Students', 'pick a batch and section. No account. Alerts, reminders before class, a calendar feed.'],
        ['Faculty', 'sign in with Google and see every lecture they teach on one grid.'],
        ['Visiting faculty', 'get a 6-digit code instead of an account.'],
        ['Admins', 'post notices that expire on their own and switch on exam time.'],
      ]],
    ],
    built: [I('cloudflareworkers', 'Cloudflare Workers', '#f38020'), I(null, 'D1', '#f38020'), I('react', 'React', '#61dafb'), I('vite', 'Vite', '#9499ff'), I('tailwindcss', 'Tailwind', '#06b6d4'), I('githubactions', 'GitHub Actions', '#2088ff')],
    links: [['aayam.kv404.dev', 'https://aayam.kv404.dev', true], ['Source on GitHub', 'https://github.com/Kv-404/Aayam']],
  },
  {
    slug: 'image-to-poem', color: 'pink', sticker: 's-quill', name: 'Image to Poem', group: 'exp', tag: 'Experiment',
    year: '2026', role: 'college ML mini-project',
    ds: 'Photo in, eight-line poem out, offline',
    one: 'Drop in a photo. Get a caption, a mood and an eight-line poem.',
    lead: 'About 7 seconds per photo, offline on a laptop. One mood classifier trained from scratch, one small language model fine-tuned with LoRA.',
    note: 'BLIP, CLIP and the base Qwen model are pretrained. I fine-tuned 1.75% of the language model’s weights. The mood classifier is mine from scratch.',
    imgs: [['poem-01-studio.webp', 'the studio: photo in, poem out'], ['poem-02-models.webp', 'the six models, in order'], ['poem-10-phone.webp', 'on a phone']],
    facts: [['87.5%', 'mood accuracy, 5-fold CV'], ['28→99%', 'poems with exactly 8 lines'], ['251', 'photos labelled by hand'], ['~7 s', 'per photo, laptop CPU']],
    flow: ['photo', 'BLIP caption + CLIP features', 'mood (PCA + KNN)', 'Qwen 0.5B + my LoRA', 'eight-line poem'],
    sections: [],
    built: [I('python', 'Python', '#4b8bbe'), I('pytorch', 'PyTorch', '#ee4c2c'), I('scikitlearn', 'scikit-learn', '#f7931e'), I('huggingface', 'Hugging Face', '#ffd21e')],
    links: [['Source on GitHub', 'https://github.com/Kv-404/ImagetoPoem', true]],
  },
];
const bySlug = Object.fromEntries(PROJECTS.map(p => [p.slug, p]));

function renderRows() {
  let n = 0;
  for (const [id, g] of [['rows-main', 'main'], ['rows-exp', 'exp']]) {
    $('#' + id).innerHTML = PROJECTS.filter(p => p.group === g).map(p =>
      `<li><a class="row" href="/${p.slug}" data-open="${p.slug}" data-note="${[4, 5, 6, 8][n++]}" style="--a:var(--${p.color})">
        <span class="nm"><svg class="stk rw" style="--r:${PROJECTS.indexOf(p) % 2 ? 6 : -6}deg" aria-hidden="true"><use href="#${p.sticker}"/></svg>${p.name}</span><span class="ds">${p.ds}</span>
        <span class="tg">${p.tag}</span><span class="ar" aria-hidden="true">→</span></a></li>`).join('');
  }
}

/* ───────────── greeting + clock ───────────── */
function greet() {
  const el = $('#greet'); if (!el) return;
  const hr = +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date());
  el.textContent = hr >= 5 && hr < 12 ? 'Good morning!' : hr >= 12 && hr < 17 ? 'Good afternoon!' : hr >= 17 && hr < 21 ? 'Good evening!' : 'Up late?';
}
function clock() {
  const el = $('#clock');
  const f = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' });
  const tick = () => { el.textContent = f.format(new Date()).toUpperCase(); };
  tick(); setInterval(tick, 30000);
}

/* ───────────── the water ─────────────
   1D spring water drawn with ordered-dither dots. Your cursor pushes it
   in the direction you move, fast moves throw spray, the page scroll
   tilts it, and a small dot critter lives on the surface. */
const Wave = (() => {
  const cv = $('#wave'), cx = cv.getContext('2d');
  const CELL = 4, DOT = 2, G = 0.13;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  let W = 0, H = 0, cols = 0, rows = 0, h, v, t = 0, raf = 0, visible = true, last = 0, quiet = 0, nextRain = 4;
  const ptr = { x: -1, y: -1, px: -1, py: -1, inside: false, down: false };
  const drops = [], bubbles = [], later = [];
  let foam, prevDepth = -9;

  let C = {}, tintC = null, tintTo = null, mix = 0;
  const hex = s => { s = s.trim().replace('#', ''); if (s.length === 3) s = [...s].map(c => c + c).join(''); const n = parseInt(s, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  const hash = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
  function readColours() {
    const cs = getComputedStyle(document.documentElement), g = n => hex(cs.getPropertyValue(n));
    C = { sea: g('--sea'), sea2: g('--sea2'), spark: rgb(g('--spark')), spark2: rgb(g('--spark2')), critter: rgb(g('--critter')), bg: g('--bg') };
    C.haze = rgb(lerp(C.sea2, C.bg, 0.25)); C.drop = rgb(lerp(C.sea, [255, 255, 255], 0.25)); C.foam = rgb(lerp(C.sea, [255, 255, 255], 0.7));
    if (tintTo) tintC = g('--' + tintTo);
  }

  const BODY = ['...xxxxx...', '..xxxxxxx..', '.xxxxxxxxx.', '.xxxxxxxxx.', 'xxxxxxxxxxx', 'xxxxxxxxxxx', 'xxxxxxxxxxx'];
  const LEGS = ['x.x.x.x.x.x', '.x.x.x.x.x.'];
  const SW = 11;
  const crit = { x: 30, y: 0, vy: 0, air: false, dive: 0, gx: 0, gy: 0, blink: 0, nextBlink: 2, target: 30, idle: 0, happy: 0, hover: false };

  const clampI = i => Math.max(0, Math.min(cols - 1, i | 0));
  const base = i => rows * 0.52 + 3 * Math.sin(i * 0.06 + t * 0.6) + 1.7 * Math.sin(i * 0.15 - t * 1.05);
  const surfAt = i => base(clampI(i)) + h[clampI(i)];
  const xToScreen = cxl => cv.getBoundingClientRect().left + cxl * CELL;

  function size() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const nc = Math.ceil(W / CELL);
    if (nc !== cols) { cols = nc; h = new Float32Array(cols); v = new Float32Array(cols); foam = new Float32Array(cols); crit.x = crit.target = Math.min(crit.x, cols - SW - 2); }
    rows = Math.ceil(H / CELL);
    readColours();
  }
  // a soft, bell-shaped shove: real water never moves in hard-edged blocks
  function push(ci, amt, sig) {
    const R = Math.ceil(sig * 2.5), c0 = Math.round(ci);
    for (let k = -R; k <= R; k++) { const i = c0 + k; if (i >= 0 && i < cols) v[i] += amt * Math.exp(-(k * k) / (2 * sig * sig)); }
  }
  function froth(ci, amt, sig) {
    const R = Math.ceil(sig * 2), c0 = Math.round(ci);
    for (let k = -R; k <= R; k++) { const i = c0 + k; if (i >= 0 && i < cols) foam[i] = Math.min(1.4, foam[i] + amt * Math.exp(-(k * k) / (2 * sig * sig))); }
  }
  function drop(x, y, vx, vy, extra) {
    drops.push(Object.assign({ x, y, vx, vy, big: Math.random() < 0.3 }, extra));
    if (drops.length > 140) drops.splice(0, drops.length - 140);
  }
  // spray thrown off one side or both (a crown), angled outward
  function spray(ci, n, vx, power, crown) {
    const y = surfAt(ci) - 0.5;
    for (let k = 0; k < n; k++) {
      const side = crown ? (k % 2 ? 1 : -1) : 0;
      drop(ci + side * (1 + Math.random() * 2), y, vx + side * (0.35 + Math.random() * 0.7) + (Math.random() - 0.5) * 0.5, -(0.7 + Math.random() * 1.1) * power);
    }
  }
  function scare(ci) {
    if (!crit.air && crit.dive <= 0 && Math.abs(ci - (crit.x + SW / 2)) < 12) { crit.dive = 1; SFX.play('blub', { x: xToScreen(crit.x) }); }
  }
  // something hits the water: a dip, a crown of spray, then the jet that shoots back up
  function splash(ci, k) {
    push(ci, 0.45 + 0.6 * k, 2.6);
    spray(ci, 6 + (k * 10 | 0), 0, 0.8 + k * 0.6, true);
    froth(ci, 0.6 + k * 0.6, 3);
    later.push({ in: 0.16 + k * 0.06, ci, k });
    scare(ci);
    SFX.play('splash', { k, x: xToScreen(ci) });
  }

  function step(dt) {
    const f = dt * 60;
    // the cursor is a finger in the water: it pushes the surface down where it is,
    // heaps a little water ahead of it and leaves a wake behind
    if (ptr.inside && ptr.px >= 0) {
      const ci = ptr.x / CELL, sf = surfAt(ci), depth = ptr.y / CELL - sf;
      const dx = (ptr.x - ptr.px) / CELL, dy = (ptr.y - ptr.py) / CELL, sp = Math.hypot(dx, dy);
      if (prevDepth < 0 && depth >= 0 && dy > 0.5) splash(ci, Math.min(1, dy / 7) * (ptr.down ? 1 : 0.7));          // dipped in
      else if (prevDepth >= 0 && depth < 0 && dy < -0.5) {                                                            // pulled out
        push(ci, -Math.min(1.2, -dy * 0.15), 1.8);
        for (let k = 0; k < 2 + (Math.min(4, -dy) | 0); k++) drop(ci + (Math.random() - 0.5) * 1.5, sf - 1 - k * 0.6, dx * 0.1, -0.2 - Math.random() * 0.4);
        SFX.play('plip', { x: xToScreen(ci), v: 0.03 });
      }
      if (sp > 0.05 && depth > -1.5 && depth < 9) {
        const w = depth < 0 ? 0.35 : Math.exp(-depth / 4), P = Math.min(0.3, sp * 0.04) * w * (ptr.down ? 1.6 : 1);
        push(ci, P, 1.6);
        if (Math.abs(dx) > 0.15) push(ci + Math.sign(dx) * 3, -P * 0.55, 1.6);
        if (sp > 3.2 && Math.abs(depth) < 3) {
          spray(ci + Math.sign(dx) * 2, Math.min(4, sp / 3 | 0), dx * 0.18, Math.min(1.3, sp / 7), false);
          froth(ci, 0.15, 2);
          SFX.play('splash', { k: Math.min(1, sp / 15), x: xToScreen(ci) }); scare(ci);
        }
        quiet = 0;
      }
      prevDepth = depth;
    } else prevDepth = -9;
    ptr.px = ptr.x; ptr.py = ptr.y;
    // the jet that rises after a splash
    for (let k = later.length - 1; k >= 0; k--) {
      const j = later[k];
      if ((j.in -= dt) > 0) continue;
      const y = surfAt(j.ci);
      for (let n = 0; n < 2 + (j.k * 4 | 0); n++) drop(j.ci + (Math.random() - 0.5) * 0.8, y - n * 0.7, (Math.random() - 0.5) * 0.25, -(1.1 + j.k * 1.1) * (1 - n * 0.12), { big: n === 0 });
      push(j.ci, -0.25 - j.k * 0.3, 1.6);
      later.splice(k, 1);
    }
    // surface: a damped wave equation in small substeps, with a little viscosity
    // so short ripples die first and long swells carry
    const sub = Math.max(1, Math.min(8, Math.round(3 * f)));
    for (let pass = 0; pass < sub; pass++) {
      for (let i = 0; i < cols; i++) {
        const l = i > 0 ? h[i - 1] : h[i], r = i < cols - 1 ? h[i + 1] : h[i];
        v[i] += (l + r - 2 * h[i]) * 0.16 - h[i] * 0.0025;
      }
      let pv = v[0];
      for (let i = 1; i < cols - 1; i++) { const cur = v[i]; v[i] += (pv + v[i + 1] - 2 * cur) * 0.05; pv = cur; }
      for (let i = 0; i < cols; i++) { v[i] *= 0.9965; h[i] += v[i]; if (h[i] > 8 || h[i] < -8) { h[i] = Math.max(-8, Math.min(8, h[i])); v[i] *= 0.5; } }
    }
    // foam: whipped up on steep, fast water, drifts and fades
    for (let i = 1; i < cols - 1; i++) {
      const slope = Math.abs(h[i + 1] - h[i - 1]);
      if (slope > 1.1) foam[i] = Math.min(1.4, foam[i] + (slope - 1.1) * 0.04 * f);
      foam[i] = (foam[i] * 0.9 + (foam[i - 1] + foam[i + 1]) * 0.05) * Math.pow(0.985, f);
    }
    // spray + rain drops
    for (let k = drops.length - 1; k >= 0; k--) {
      const d = drops[k];
      d.vy += G * f; d.vx *= Math.pow(0.992, f); d.x += d.vx * f * 0.5; d.y += d.vy * f * 0.5;
      if (d.x < 0 || d.x >= cols) { drops.splice(k, 1); continue; }
      if (d.vy > 0 && d.y >= surfAt(d.x)) {
        const hit = Math.min(1, d.vy * 0.25) * (d.big ? 1.4 : 1) * (d.rain ? 1.6 : 1);
        push(d.x, 0.12 + hit * 0.35, 1.1);
        if (d.rain) { froth(d.x, 0.25, 1.2); if (d.vy > 1.5) drop(d.x, surfAt(d.x) - 0.5, 0, -0.9, { big: false }); }
        SFX.play('plip', { x: xToScreen(d.x), v: d.rain ? 0.03 : 0.012 });
        if (Math.abs(d.x - (crit.x + SW / 2)) < 4 && !crit.air) crit.blink = 0.18;
        drops.splice(k, 1);
      }
    }
    // a raindrop now and then when nobody is playing
    quiet += dt;
    if (quiet > 3 && (nextRain -= dt) <= 0) { drops.push({ x: 4 + Math.random() * (cols - 8), y: -2, vx: 0, vy: 0.4, rain: true }); nextRain = 2.5 + Math.random() * 5; }
    // the critter
    const mid = crit.x + SW / 2;
    if (ptr.inside && !crit.hover) {
      const pc = ptr.x / CELL, away = pc > mid ? -10 : 10;
      crit.target = Math.max(1, Math.min(cols - SW - 1, pc + away - SW / 2));
      crit.idle = 0;
    } else if (!ptr.inside && (crit.idle -= dt) <= 0) {
      crit.target = 4 + Math.random() * (cols - SW - 8);
      crit.idle = 4 + Math.random() * 5;
    }
    crit.x += Math.max(-0.35, Math.min(0.35, (crit.target - crit.x) * 0.02)) * f;
    const rest = surfAt(mid) - 5;
    if (crit.air) {
      crit.vy += G * 0.9 * f; crit.y += crit.vy * f * 0.6;
      if (crit.vy > 0 && crit.y >= rest) {
        crit.air = false; crit.y = rest; crit.vy = 0.6;
        push(mid, 1.3, 3); spray(mid, 9, 0, 1, true); froth(mid, 0.8, 4);
        SFX.play('land', { x: xToScreen(mid) });
      }
    } else if (crit.dive > 0) {
      crit.dive -= dt * 0.9; crit.y += (rest + 9 - crit.y) * 0.15 * f;
      if (Math.random() < 0.25) bubbles.push({ x: mid + (Math.random() - 0.5) * 6, y: crit.y + 4, vy: -0.25 - Math.random() * 0.2 });
      if (crit.dive <= 0) { crit.vy = -1.6; crit.y = rest + 6; }
    } else {
      crit.vy += (rest - crit.y) * 0.06 * f; crit.vy *= Math.pow(0.86, f); crit.y += crit.vy * f;
    }
    for (let k = bubbles.length - 1; k >= 0; k--) { const b = bubbles[k]; b.y += b.vy * f; b.x += Math.sin(t * 6 + k) * 0.05; if (b.y < surfAt(b.x)) bubbles.splice(k, 1); }
    if (ptr.inside) { const ex = ptr.x / CELL - mid, ey = ptr.y / CELL - (crit.y + 3); crit.gx = Math.abs(ex) < 2 ? 0 : Math.sign(ex); crit.gy = ey < -3 ? -1 : 0; }
    else { crit.gx = Math.abs(crit.target - crit.x) > 1 ? Math.sign(crit.target - crit.x) : 0; crit.gy = 0; }
    if ((crit.nextBlink -= dt) <= 0) { crit.blink = 0.14; crit.nextBlink = 2.5 + Math.random() * 4; }
    if (crit.blink > 0) crit.blink -= dt;
    if (crit.happy > 0) crit.happy -= dt;
  }

  function drawCritter() {
    const x0 = Math.round(crit.x), y0 = Math.round(crit.y), squint = crit.happy > 0 || crit.hover;
    cx.fillStyle = C.critter;
    for (let r = 0; r < BODY.length; r++) for (let c = 0; c < SW; c++) if (BODY[r][c] === 'x') cx.fillRect((x0 + c) * CELL, (y0 + r) * CELL, DOT + 1, DOT + 1);
    const legs = crit.air ? 'x.........x' : LEGS[(t * (crit.dive > 0 ? 8 : 4) | 0) & 1];
    for (let c = 0; c < SW; c++) if (legs[c] === 'x') cx.fillRect((x0 + c) * CELL, (y0 + BODY.length) * CELL, DOT + 1, DOT + 1);
    // eyes are holes; happy = little ^ ^ arcs
    const ey = y0 + 3 + crit.gy;
    for (const ex of [3, 7]) {
      const xx = x0 + ex + crit.gx;
      if (squint) { cx.clearRect(xx * CELL - 1 - CELL, (ey + 1) * CELL - 1, CELL + 1, CELL + 1); cx.clearRect(xx * CELL - 1, ey * CELL - 1, CELL + 1, CELL + 1); cx.clearRect(xx * CELL - 1 + CELL, (ey + 1) * CELL - 1, CELL + 1, CELL + 1); }
      else if (crit.blink > 0) cx.clearRect(xx * CELL - 1, (ey + 1) * CELL - 1, CELL + 1, CELL + 1);
      else for (let k = 0; k < 2; k++) cx.clearRect(xx * CELL - 1, (ey + k) * CELL - 1, CELL + 1, CELL + 1);
    }
    cx.fillStyle = C.spark;
    const ch = squint ? DOT + 2 : DOT + 1;
    cx.fillRect((x0 + 1 + crit.gx) * CELL, (y0 + 5) * CELL, ch, ch);
    cx.fillRect((x0 + 9 + crit.gx) * CELL, (y0 + 5) * CELL, ch, ch);
  }
  function draw() {
    cx.clearRect(0, 0, W, H);
    const sparks = [], sparks2 = [];
    const deepS = rgb(lerp(C.sea2, C.bg, 0.15));
    for (let i = 0; i < cols; i++) {
      const s = base(i) + h[i], x = i * CELL;
      // foam whitens the top and leaves white flecks on it
      const fm = Math.min(1, foam[i]);
      let top = C.sea;
      if (tintC && mix > 0.01) top = lerp(top, tintC, mix * 0.8);
      if (fm > 0.04) top = lerp(top, [255, 255, 255], fm * 0.65);
      const topS = rgb(top);
      let mode = -1;
      const sj = Math.floor(s);
      for (let j = 0; j < rows; j++) {
        const dep = j - s;
        let d = dep < 0 ? 0.26 + dep * 0.09 : 0.94 - dep * 0.03 + 0.16 * Math.sin(i * 0.21 + t * 0.8) * Math.sin(j * 0.33 - t * 0.5);
        if (dep > -4 && dep < 4) {
          const hs = hash(i, j);
          if (hs > 0.955 && Math.sin(t * 2.2 + hs * 60) > 0.55) { (hs > 0.978 ? sparks2 : sparks).push(x, j * CELL); continue; }
        }
        if (j === sj) continue;                                   // the surface row is drawn below, unsnapped
        const want = dep < 0 ? 0 : dep < 6 ? 1 : 2;
        if (want !== mode) { cx.fillStyle = want === 1 ? topS : want === 2 ? deepS : C.haze; mode = want; }
        if (d > BAYER[((j & 3) << 2) | (i & 3)]) cx.fillRect(x, j * CELL, DOT, DOT);
      }
      // the waterline sits at its true height, so the surface moves smoothly instead of in steps
      cx.fillStyle = topS; cx.fillRect(x, s * CELL, DOT, DOT);
      if (fm > 0.25 && hash(i, (t * 3) | 0) < fm * 0.6) { cx.fillStyle = C.foam; cx.fillRect(x, (s - 1) * CELL, DOT, DOT); }
    }
    cx.fillStyle = C.spark; for (let k = 0; k < sparks.length; k += 2) cx.fillRect(sparks[k], sparks[k + 1], DOT + 1, DOT + 1);
    cx.fillStyle = C.spark2; for (let k = 0; k < sparks2.length; k += 2) cx.fillRect(sparks2[k] - 1, sparks2[k + 1] - 1, DOT + 2, DOT + 2);
    cx.fillStyle = C.drop; for (const d of drops) { const sz = d.big ? DOT + 1 : DOT; cx.fillRect(d.x * CELL, d.y * CELL, sz, sz); if (d.vy > 1.2) cx.fillRect(d.x * CELL, (d.y - 0.6) * CELL, sz - 1, sz - 1); }
    cx.fillStyle = C.critter; for (const b of bubbles) { const bx = Math.round(b.x) * CELL, by = Math.round(b.y) * CELL; cx.clearRect(bx - 1, by - 1, DOT + 3, DOT + 3); cx.fillRect(bx, by, 1, 1); cx.fillRect(bx + DOT, by + DOT, 1, 1); }
    drawCritter();
  }
  function loop(now) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    t += dt;
    mix += ((tintTo ? 1 : 0) - mix) * 0.06;
    step(dt); draw();
    raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
    if (!raf) last = 0;
  }
  function start() { if (!raf && !reduced) raf = requestAnimationFrame(loop); }
  function onCritter(px, py) {
    const a = crit.x * CELL, b = crit.y * CELL;
    return px > a - 4 && px < a + SW * CELL + 4 && py > b - 4 && py < b + (BODY.length + 1) * CELL + 4;
  }

  function init() {
    size(); crit.y = surfAt(crit.x + SW / 2) - 5; draw(); start();
    new ResizeObserver(() => { size(); draw(); }).observe(cv);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(cv);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    cv.addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect();
      ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.inside = true;
      const over = onCritter(ptr.x, ptr.y);
      if (over && !crit.hover) SFX.play('giggle', { x: e.clientX });
      crit.hover = over;
      cv.style.cursor = over ? 'pointer' : 'crosshair';
      if (reduced) { step(0.016); draw(); }
    });
    cv.addEventListener('pointerleave', () => { ptr.inside = false; ptr.px = -1; ptr.down = false; crit.hover = false; });
    cv.addEventListener('pointerup', () => { ptr.down = false; });
    cv.addEventListener('pointerdown', e => {
      const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      if (onCritter(px, py)) {
        if (!crit.air) { crit.air = true; crit.vy = -2.9; crit.happy = 1.4; crit.dive = 0; SFX.play('boop', { x: e.clientX }); }
        start(); return;
      }
      ptr.down = true;
      splash(px / CELL, Math.min(1, 0.5 + Math.max(0, surfAt(px / CELL) - py / CELL) * 0.05));
      start();
    });
    // scrolling the page tilts the water
    let sy = scrollY;
    addEventListener('scroll', () => {
      const d = scrollY - sy; sy = scrollY;
      if (!visible || reduced || !cols) return;
      const k = Math.max(-3, Math.min(3, d * 0.05));
      for (let i = 0; i < cols; i++) v[i] += k * (i / cols - 0.5) * 0.25;
      start();
    }, { passive: true });
  }
  return {
    init,
    redraw() { readColours(); if (cols) draw(); },
    tint(name) {
      if (name) { tintTo = name; tintC = hex(getComputedStyle(document.documentElement).getPropertyValue('--' + name)); }
      else tintTo = null;
      if (reduced) { mix = name ? 1 : 0; if (cols) draw(); } else start();
    },
  };
})();

/* ───────────── footer: Bandra–Worli Sea Link in dots ───────────── */
const Sea = (() => {
  const cv = $('#sea');
  if (!cv) return { init() {}, redraw() {} };
  const cx = cv.getContext('2d');
  const CELL = 4, DOT = 2;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  let W = 0, H = 0, cols = 0, rows = 0, horizon = 0, t = 0, raf = 0, on = false, last = 0;
  let struct = null, lights = [], moon = null, C = {};
  const hex = s => { s = s.trim().replace('#', ''); const n = parseInt(s, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  const mixc = (a, b, k) => rgb([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function colours() {
    const cs = getComputedStyle(document.documentElement), g = n => hex(cs.getPropertyValue(n));
    const bg = g('--bg');
    C = { city: mixc(g('--sea2'), bg, 0.1), bridge: mixc(g('--sea'), bg, 0.15), water: mixc(g('--sea2'), bg, 0.35),
      light: rgb(g('--spark')), light2: rgb(g('--spark2')), moon: rgb(g('--spark2')), refl: mixc(g('--spark'), bg, 0.35) };
  }
  function build() {
    seed = 7;
    horizon = Math.round(rows * 0.68);
    const off = document.createElement('canvas'); off.width = cols; off.height = rows;
    const o = off.getContext('2d');
    o.fillStyle = '#000'; o.fillRect(0, 0, cols, rows);
    let x = 0; lights = [];
    while (x < cols) {
      const w = 3 + (rnd() * 6 | 0), far = x < cols * 0.55;
      const hgt = (far ? 4 : 6) + rnd() * (far ? 8 : 16) + (x > cols * 0.75 && x < cols * 0.85 ? 10 : 0);
      o.fillStyle = far ? 'rgb(90,0,0)' : 'rgb(150,0,0)';
      o.fillRect(x, horizon - hgt, w, hgt);
      for (let k = 0; k < hgt * w * 0.08; k++) if (rnd() > 0.35) lights.push([x + (rnd() * w | 0), horizon - 1 - (rnd() * (hgt - 1) | 0), rnd() * 6.28, 0]);
      x += w + (rnd() * 2 | 0);
    }
    const deckY = horizon - 3, p1 = Math.round(cols * 0.3), p2 = Math.round(cols * 0.56), top = Math.round(rows * 0.12);
    o.strokeStyle = 'rgb(255,0,0)'; o.lineWidth = 1;
    o.beginPath(); o.moveTo(0, deckY + 0.5); o.quadraticCurveTo(cols * 0.43, deckY - 3, cols, deckY + 0.5); o.stroke();
    for (const p of [p1, p2]) {
      o.fillStyle = 'rgb(255,0,0)';
      o.beginPath(); o.moveTo(p - 2, deckY + 2); o.lineTo(p - 0.5, top); o.lineTo(p + 0.5, top); o.lineTo(p + 2, deckY + 2); o.closePath(); o.fill();
      o.strokeStyle = 'rgb(200,0,0)';
      for (let k = 1; k <= 7; k++) {
        const yy = top + 2 + k * 0.6, span = k * (cols * 0.019);
        o.beginPath(); o.moveTo(p, yy); o.lineTo(p - span, deckY - 1); o.stroke();
        o.beginPath(); o.moveTo(p, yy); o.lineTo(p + span, deckY - 1); o.stroke();
      }
      lights.push([p, top - 1, 0, 2]);
    }
    for (let i = 2; i < cols; i += 5) lights.push([i, deckY - 1 + (i > cols * 0.2 && i < cols * 0.7 ? -1 : 0), i * 0.7, 1]);
    moon = [Math.round(cols * 0.84), Math.round(rows * 0.2), 4.2];
    const img = o.getImageData(0, 0, cols, rows).data;
    struct = new Float32Array(cols * rows);
    for (let k = 0; k < cols * rows; k++) struct[k] = img[k * 4] / 255;
  }
  function size() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / CELL); rows = Math.ceil(H / CELL);
    colours(); build();
  }
  function draw() {
    cx.clearRect(0, 0, W, H);
    const city = [], bridge = [], water = [], refl = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const b = BAYER[((j & 3) << 2) | (i & 3)];
      if (j < horizon) {
        const d = struct[j * cols + i];
        if (d > 0.9 && d > b) bridge.push(i, j); else if (d > 0.2 && d * 0.95 > b) city.push(i, j);
      } else {
        const dep = j - horizon, wob = Math.round(Math.sin(j * 0.9 + t * 1.6 + i * 0.05) * (1 + dep * 0.08));
        const mj = horizon - 1 - dep, mi = i + wob;
        const m = mj >= 0 && mi >= 0 && mi < cols ? struct[mj * cols + mi] : 0;
        if (0.1 + dep * 0.012 + m * 0.4 > b) water.push(i, j);
      }
    }
    const put = (arr, col, sz = DOT) => { cx.fillStyle = col; for (let k = 0; k < arr.length; k += 2) cx.fillRect(arr[k] * CELL, arr[k + 1] * CELL, sz, sz); };
    put(city, C.city); put(water, C.water); put(bridge, C.bridge);
    const [mx, my, mr] = moon;
    cx.fillStyle = C.moon;
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (i * i + j * j <= mr * mr && !((i + 2) ** 2 + (j - 1) ** 2 <= (mr - 0.6) ** 2)) cx.fillRect((mx + i) * CELL, (my + j) * CELL, DOT + 1, DOT + 1);
    for (let j = horizon + 1; j < rows; j++) {
      const w = Math.sin(j * 1.7 + t * 2) * 2 | 0, len = 1 + ((j * 7 + (t * 3 | 0)) % 3);
      if ((j + (t * 4 | 0)) % 2) for (let k = 0; k < len; k++) refl.push(mx + w + k - 1, j);
    }
    put(refl, C.refl);
    for (const [x, y, ph, kind] of lights) {
      if (kind === 0 && Math.sin(t * 0.7 + ph * 5) < -0.2) continue;
      if (kind === 2 && Math.sin(t * 3) < 0) continue;
      cx.fillStyle = kind === 1 ? C.light2 : C.light;
      cx.fillRect(x * CELL, y * CELL, DOT + 1, DOT + 1);
    }
    const deckY = horizon - 3;
    for (const [sp, off, dir] of [[9, 0, 1], [7, 0.4, -1]]) {
      const f = ((t / sp + off) % 1 + 1) % 1, x = Math.round((dir > 0 ? f : 1 - f) * cols);
      const y = Math.round(deckY - 1 - 3 * Math.sin(Math.PI * x / cols) * 0.6);
      cx.fillStyle = dir > 0 ? C.light2 : C.light;
      cx.fillRect(x * CELL, y * CELL, DOT + 2, DOT + 1);
    }
  }
  function loop(now) {
    if (now - last > 50) { t += Math.min(0.1, (now - last) / 1000 || 0.05); last = now; draw(); }
    raf = on && !document.hidden ? requestAnimationFrame(loop) : 0;
  }
  function init() {
    size(); draw();
    new ResizeObserver(() => { size(); draw(); }).observe(cv);
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf && !reduced) raf = requestAnimationFrame(loop); }, { rootMargin: '100px' }).observe(cv);
  }
  return { init, redraw() { if (cols) { colours(); draw(); } } };
})();

/* ───────────── project card ───────────── */
const Card = (() => {
  const ov = $('#ov'), card = $('#card');
  let current = null, lastFocus = null, pushed = false;
  const arrow = '<svg class="fl-ar" viewBox="0 0 40 16" aria-hidden="true"><path d="M2 9c8-4 20-5 32-1M28 3c3 2 5 4 7 5-2 1-5 3-7 5"/></svg>';

  function media(p) {
    if (p.visual === 'idcard') return `
      <div class="c-media"><figure class="photo idphoto" style="--tilt:-1.5deg"><span class="tape l"></span><span class="tape r"></span>
        <div class="idc" id="idc" role="img" aria-label="Drawing of an Aayam ID card">
          <div class="lg"><span class="wm">AAYAM</span><b>ID</b></div>
          <div class="vf"><i></i>VERIFIED</div>
          <div class="nm"><b>Devpratap Singh</b><span>3 employers confirmed</span></div>
          <div class="se"><small>SERIAL</small><b>AYM-7Q2X-4180</b></div>
          <div class="st"><span>ZH</span><span>NX</span><span>+1</span></div>
        </div><figcaption>a sample ID from the deck (made-up person)</figcaption></figure></div>`;
    if (!p.imgs) return '';
    const [src, cap] = p.imgs[0];
    return `<div class="c-media">
      <figure class="photo" style="--tilt:${p.slug.length % 2 ? '-1.2deg' : '1deg'}"><span class="tape l"></span><span class="tape r"></span>
        <img id="c-main" src="/img/${src}" alt="${p.name}: ${cap}" decoding="async"><figcaption id="c-cap">${cap}</figcaption></figure>
      <div class="thumbs" role="group" aria-label="Screenshots">${p.imgs.map(([s, c], i) =>
        `<button type="button" data-shot="${i}" aria-label="Show ${c}" aria-pressed="${i === 0}"><img src="/img/${s}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div>
    </div>`;
  }
  function chip(b) {
    return b.name
      ? `<span class="chip" style="--b:${b.color}"><svg class="ic" aria-hidden="true"><use href="/img/icons.svg#i-${b.name}"/></svg>${b.label}</span>`
      : `<span class="chip dot" style="--b:${b.color}">${b.label}</span>`;
  }
  // ── for nerds ──
  const escH = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function hl(src, py) {
    const re = py
      ? /(#[^\n]*)|("""[\s\S]*?"""|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(def|return|if|for|in|not|and|or|None|True|False|import|from|any|len|set)\b|\b(\d+(?:\.\d+)?)\b/g
      : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(\/(?![\/*])(?:\[(?:[^\]\\\n]|\\.)*\]|[^\/\\\n\[]|\\.)+\/[gimsuy]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`[^`]*`)|\b(function|const|let|return|if|async|await|new|null|true|false|export|string|some)\b|\b(\d+(?:\.\d+)?)\b/g;
    let out = '', last = 0, m;
    while ((m = re.exec(src))) {
      out += escH(src.slice(last, m.index));
      const cls = m[1] ? 'cm' : m[2] ? 'st' : m[3] ? 'kw' : 'nu';
      out += `<span class="${cls}">${escH(m[0])}</span>`;
      last = re.lastIndex;
    }
    return out + escH(src.slice(last));
  }
  function nerd(p) {
    const n = (window.KV_NERD || {})[p.slug];
    if (!n) return '<p class="c-lead">Nothing nerdy written up for this one yet.</p>';
    return `
      <section class="c-sec"><h3>Under the hood</h3><div class="diagram"><pre class="mono">${escH(n.diagram)}</pre></div></section>
      <section class="c-sec"><h3>How it works</h3><dl class="c-dl">${n.how.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></section>
      ${n.tree ? `<section class="c-sec"><h3>Files</h3><pre class="tree mono">${escH(n.tree).replace(/(\S+\/)(?=\s|$)/g, '<b>$1</b>').replace(/(├──|└──|│)/g, '<i>$1</i>')}</pre></section>` : ''}
      <section class="c-sec"><h3>One piece of code</h3>
        <figure class="code"><figcaption><span class="mono">${n.code.file}</span><em>${n.code.note}</em>
          <button type="button" class="ibtn cp" data-copycode aria-label="Copy code"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="8.5" height="8.5" rx="2"/><path d="M3 10.5V4a1.5 1.5 0 0 1 1.5-1.5H10"/></svg></button></figcaption>
          <pre class="mono"><code>${hl(n.code.src, /\.py$/.test(n.code.file))}</code></pre></figure></section>
`;
  }
  let mode = store.get('mode') === 'nerd' ? 'nerd' : 'hr';
  function html(p) {
    const i = PROJECTS.indexOf(p);
    const prev = PROJECTS[(i - 1 + PROJECTS.length) % PROJECTS.length], next = PROJECTS[(i + 1) % PROJECTS.length];
    return `
      <header class="c-top">
        <button type="button" class="c-back" data-close><span aria-hidden="true">←</span> Work</button>
        <span class="c-crumb mono">kv404.dev/${p.slug}</span>
        <button class="ibtn x" type="button" data-close aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button>
      </header>
      <div class="c-hero">
        <svg class="stk big" style="--r:${i % 2 ? 6 : -6}deg" aria-hidden="true"><use href="#${p.sticker}"/></svg>
        <div>
          <h2 id="c-name">${p.name}</h2>
          <p class="c-meta"><span class="tg">${p.tag}</span><span class="mono">${p.year} · ${p.role}</span></p>
        </div>
      </div>
      <div class="mode-sw" role="radiogroup" aria-label="Who is reading">
        <button type="button" role="radio" data-mode="hr" aria-checked="${mode === 'hr'}">for humans</button>
        <button type="button" role="radio" data-mode="nerd" aria-checked="${mode === 'nerd'}">for nerds <kbd aria-hidden="true">N</kbd></button>
        <i aria-hidden="true"></i>
      </div>
      <div class="c-hr"${mode === 'nerd' ? ' hidden' : ''}>
      <p class="c-one">${p.one}</p>
      <p class="c-lead">${p.lead}</p>
      ${media(p)}
      ${p.note ? `<aside class="sticky"><span class="tape"></span>${p.note}</aside>` : ''}
      <div class="c-nums">${p.facts.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div>
      ${p.flow ? `<section class="c-sec"><h3>How it works</h3><ol class="flow">${p.flow.map((s, k) => `<li style="--d:${k * 70}ms"><span>${s}</span>${k < p.flow.length - 1 ? arrow : ''}</li>`).join('')}</ol></section>` : ''}
      ${p.sections.map(([h, rows]) => `<section class="c-sec"><h3>${h}</h3><dl class="c-dl">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></section>`).join('')}
      ${p.built ? `<section class="c-sec"><h3>${p.visual === 'idcard' ? 'Built around' : 'Built with'}</h3><div class="chips">${p.built.map(chip).join('')}</div></section>` : ''}
      </div>
      <div class="c-nerd"${mode === 'nerd' ? '' : ' hidden'}>${nerd(p)}</div>
      <div class="c-links">${p.links.map(([t, u, pri]) => `<a class="btn${pri ? ' pri' : ''}" href="${u}" target="_blank" rel="noopener" data-sfx="click">${t} <span aria-hidden="true">↗</span></a>`).join('')}</div>
      <nav class="c-foot" aria-label="Other projects">
        <button type="button" data-go="${prev.slug}" style="--n:var(--${prev.color})"><small>← Previous</small><span><i></i>${prev.name}</span></button>
        <button type="button" data-go="${next.slug}" style="--n:var(--${next.color})"><small>Next →</small><span><i></i>${next.name}</span></button>
      </nav>`;
  }
  function open(slug, { push = true, sound = true } = {}) {
    const p = bySlug[slug]; if (!p) return;
    const switching = !!current;
    if (!switching) lastFocus = document.activeElement;
    current = p;
    card.style.setProperty('--a', `var(--${p.color})`);
    card.innerHTML = html(p);
    card.classList.toggle('is-nerd', mode === 'nerd');
    Wave.tint(p.color);
    card.scrollTop = 0;
    ov.hidden = false; ov.classList.remove('out');
    if (switching) { card.style.animation = 'none'; void card.offsetHeight; card.style.animation = ''; }
    document.body.classList.add('lock');
    document.title = `${p.name} · KV`;
    if (push) {
      if (switching || !pushed) history[switching && pushed ? 'replaceState' : 'pushState']({ p: slug }, '', '/' + slug);
      pushed = true;
    }
    if (sound) SFX.play(switching ? 'swipe' : 'open', { i: PROJECTS.indexOf(p) + 3 });
    card.focus({ preventScroll: true });
    wireCard(p);
  }
  function close({ fromPop = false } = {}) {
    if (!current) return;
    current = null;
    Wave.tint(null);
    SFX.play('close');
    ov.classList.add('out');
    setTimeout(() => { ov.hidden = true; ov.classList.remove('out'); card.innerHTML = ''; }, reduced ? 0 : 240);
    document.body.classList.remove('lock');
    document.title = 'KV';
    if (!fromPop) {
      if (pushed && history.state && history.state.p) history.back();
      else history.replaceState(null, '', '/');
    }
    pushed = false;
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }
  function wireCard(p) {
    $$('[data-mode]', card).forEach(b => b.onclick = e => {
      const m = b.dataset.mode; if (m === mode) return;
      mode = m; store.set('mode', m);
      $$('[data-mode]', card).forEach(x => x.setAttribute('aria-checked', String(x.dataset.mode === m)));
      card.classList.toggle('is-nerd', m === 'nerd');
      const hr = $('.c-hr', card), nd = $('.c-nerd', card), show = m === 'nerd' ? nd : hr;
      hr.hidden = m === 'nerd'; nd.hidden = m !== 'nerd';
      show.classList.remove('swapin'); void show.offsetWidth; show.classList.add('swapin');
      SFX.play(m === 'nerd' ? 'on' : 'off', { x: e.clientX });
    });
    const cc = $('[data-copycode]', card);
    if (cc) cc.onclick = () => { copy((window.KV_NERD[p.slug] || {}).code.src, 'Code copied'); cc.classList.add('done'); setTimeout(() => cc.classList.remove('done'), 1400); };
    const main = $('#c-main', card), cap = $('#c-cap', card);
    $$('[data-shot]', card).forEach(b => b.onclick = e => {
      const k = +b.dataset.shot, [src, c] = p.imgs[k];
      SFX.play('note', { i: 5 + k, x: e.clientX });
      $$('[data-shot]', card).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      main.classList.remove('swap'); void main.offsetWidth; main.classList.add('swap');
      main.src = '/img/' + src; main.alt = `${p.name}: ${c}`; cap.textContent = c;
    });
    const idc = $('#idc', card);
    if (idc && canHover && !reduced) {
      idc.onpointermove = e => {
        const r = idc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        idc.style.setProperty('--ry', (x * 14) + 'deg'); idc.style.setProperty('--rx', (-y * 10) + 'deg');
        idc.style.setProperty('--sx', (50 - x * 100) + '%');
      };
      idc.onpointerleave = () => { idc.style.setProperty('--ry', '0deg'); idc.style.setProperty('--rx', '0deg'); };
    }
  }
  ov.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) close();
    const go = e.target.closest('[data-go]');
    if (go) open(go.dataset.go);
  });
  ov.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.target.closest('input')) {
      const i = PROJECTS.indexOf(current), d = e.key === 'ArrowRight' ? 1 : -1;
      open(PROJECTS[(i + d + PROJECTS.length) % PROJECTS.length].slug);
    }
    if (e.key === 'Tab') trap(e, card);
    // N flips between "for humans" and "for nerds"
    if ((e.key === 'n' || e.key === 'N') && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest('input, textarea')) {
      const other = $(`[data-mode="${mode === 'nerd' ? 'hr' : 'nerd'}"]`, card);
      if (other) { e.preventDefault(); other.click(); }
    }
  });
  addEventListener('popstate', () => {
    const slug = location.pathname.replace(/^\/|\/$/g, '');
    if (bySlug[slug]) { pushed = false; open(slug, { push: false }); }
    else {
      if (current) close({ fromPop: true });
      // Chrome shows the old tab text after a history step, and setting the same 'KV' again is ignored.
      // So set a different value first, then 'KV', once the step has landed.
      setTimeout(() => { document.title = 'KV\u200b'; setTimeout(() => { document.title = 'KV'; }, 40); }, 30);
    }
  });
  return { open, close, get current() { return current; } };
})();

function trap(e, box) {
  const f = $$('a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])', box).filter(el => el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

/* ───────────── command menu ───────────── */
const Menu = (() => {
  const km = $('#km'), inp = $('#kin'), list = $('#klist');
  let items = [], shown = [], sel = 0, lastFocus = null;
  const go2 = u => () => window.open(u, '_blank', 'noopener');
  function build() {
    items = [
      ...PROJECTS.map(p => ({ label: p.name, hint: p.tag, k: `var(--${p.color})`, run: () => Card.open(p.slug) })),
      ...$$('[data-sec]').map(s => ({ label: s.dataset.sec, hint: 'Section', k: s.style.getPropertyValue('--c'), run: () => s.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }) })),
      { label: 'GitHub Sponsors', hint: 'Link', k: '#ea4aaa', run: go2('https://github.com/sponsors/Kv-404') },
      { label: 'Buy me a coffee', hint: 'Link', k: '#ffdd00', run: go2('https://buymeacoffee.com/404kv') },
      { label: 'GitHub profile', hint: 'Link', run: go2('https://github.com/Kv-404') },
      { label: 'Copy email', hint: 'Action', run: () => copy('Kv404@protonmail.com', 'Email copied') },
      { label: 'Sound on / off', hint: 'Action', run: toggleSound },
    ];
  }
  const match = (q, s) => { q = q.toLowerCase(); s = s.toLowerCase(); let i = 0; for (const c of s) if (c === q[i]) i++; return i === q.length; };
  function render() {
    const q = inp.value.trim();
    shown = q ? items.filter(it => match(q, it.label)) : items;
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    list.innerHTML = shown.length
      ? shown.map((it, i) => `<li role="option" id="k${i}" aria-selected="${i === sel}" data-i="${i}"${it.k ? ` style="--k:${it.k}"` : ''}><i></i><span>${it.label}</span><small>${it.hint}</small></li>`).join('')
      : '<li class="empty">Nothing found</li>';
    inp.setAttribute('aria-activedescendant', shown.length ? 'k' + sel : '');
    const el = $('#k' + sel); el && el.scrollIntoView({ block: 'nearest' });
  }
  function open() {
    if (!km.hidden) return;
    if (Card.current) Card.close();
    lastFocus = document.activeElement;
    build(); inp.value = ''; sel = 0; render();
    km.hidden = false; document.body.classList.add('lock');
    SFX.play('open');
    setTimeout(() => inp.focus(), 10);
  }
  function close(run) {
    km.hidden = true; document.body.classList.remove('lock');
    if (!run) { SFX.play('close'); lastFocus && lastFocus.focus && lastFocus.focus(); }
  }
  function go(i) { const it = shown[i]; if (!it) return; close(true); it.run(); }
  inp.addEventListener('input', () => { sel = 0; render(); SFX.play('tick'); });
  km.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, shown.length); render(); SFX.play('note', { i: sel % 11, v: 0.016 }); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(1, shown.length); render(); SFX.play('note', { i: sel % 11, v: 0.016 }); }
    else if (e.key === 'Enter') { e.preventDefault(); go(sel); }
    else if (e.key === 'Tab') e.preventDefault();
  });
  list.addEventListener('click', e => { const li = e.target.closest('[data-i]'); li && go(+li.dataset.i); });
  list.addEventListener('pointermove', e => { const li = e.target.closest('[data-i]'); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; render(); } });
  km.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  return { open, close, get isOpen() { return !km.hidden; } };
})();

/* ───────────── side rail: one thin bar per section on the left edge ───────────── */
function ticks() {
  const nav = $('#ticks'), secs = $$('[data-sec]');
  nav.innerHTML = '<i class="rl" aria-hidden="true"></i>' + secs.map((s, i) =>
    `<button type="button" class="tk" data-t="${i}" aria-label="Go to ${s.dataset.sec}"><i></i><span>${s.dataset.sec}</span></button>`).join('');
  const btns = $$('.tk', nav);
  btns.forEach((b, i) => b.onclick = e => { SFX.play('note', { i: 7 - i, x: e.clientX }); secs[i].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); });
  // the current bar is full length; the rest get shorter the further away they are
  const set = i => btns.forEach((b, k) => {
    const d = Math.abs(k - i);
    b.style.setProperty('--s', d === 0 ? 1 : Math.max(0.5, 1 - d * 0.143 - 0.071).toFixed(3));
    b.classList.toggle('on', d === 0);
    if (d === 0) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current');
  });
  set(0);
  const io = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) set(secs.indexOf(e.target)); });
  }, { rootMargin: '-35% 0px -60% 0px' });
  secs.forEach(s => io.observe(s));
}

/* ───────────── footer: say-hi counter + what I'm doing now ───────────── */
function footer() {
  const n = $('#hi-n'), now = $('#now-t');
  if (!n || !now) return;
  // rolling digits: each digit is a strip 0–9 that slides to its number
  function roll(v) {
    const txt = v.toLocaleString('en-IN');
    n.setAttribute('aria-label', txt);
    n.innerHTML = [...txt].map(c => /\d/.test(c)
      ? `<span class="dg" aria-hidden="true"><span class="strip" data-d="${c}">${'0123456789'.split('').map(d => `<span>${d}</span>`).join('')}</span></span>`
      : `<span class="sep" aria-hidden="true">${c}</span>`).join('');
    const go = () => $$('.strip', n).forEach((el, i) => setTimeout(() => { el.style.transform = `translateY(-${el.dataset.d}0%)`; }, reduced ? 0 : i * 90));
    if (reduced) return go();
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); setTimeout(go, 150); SFX.play('tick'); } }, { threshold: 0.6 });
    io.observe(n);
  }
  fetch('/api/insights', { headers: { accept: 'application/json' } })
    .then(r => r.ok ? r.json() : null)
    .then(d => {
      const v = d && d.configured ? (d.now.visits || 0) + (d.before.visits || 0) : 0;
      if (v) roll(v); else { n.textContent = 'everyone'; n.classList.add('word'); $('.hi small').textContent = 'who made it this far'; }
    })
    .catch(() => { n.textContent = 'everyone'; n.classList.add('word'); });
  // latest public push → "what I'm doing now"
  const ago = t => {
    const m = Math.round((Date.now() - new Date(t)) / 60000);
    if (m < 60) return `${Math.max(1, m)} min ago`;
    if (m < 1440) return `${Math.round(m / 60)} h ago`;
    const d = Math.round(m / 1440);
    return d === 1 ? 'yesterday' : `${d} days ago`;
  };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  window.KVGitHub.repos().then(list => {
    const r = list.slice().sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))[0];
    if (!r) throw 0;
    now.innerHTML = `Pushing to <a href="${esc(r.html_url)}" target="_blank" rel="noopener">${esc(r.name)}</a>${r.description ? ` <span class="dim">· ${esc(r.description)}</span>` : ''} <span class="mono when">${ago(r.pushed_at)}</span>`;
  }).catch(() => { now.innerHTML = 'Building small, calm tools. <a href="https://github.com/Kv-404" target="_blank" rel="noopener">GitHub ↗</a>'; });
}

function github() {
  const box = $('#cal');
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    try {
      const days = await window.KVGitHub.load();
      window.KVGitHub.render(box, days);
    } catch (err) {
      box.innerHTML = '<a class="mono" href="https://github.com/Kv-404" target="_blank" rel="noopener">See activity on GitHub ↗</a>';
    }
  }, { rootMargin: '300px' });
  io.observe(box);
}

/* ───────────── wiring ───────────── */
function wire() {
  $('#kbtn').onclick = () => Menu.open();
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open]');
    if (o) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault(); Card.open(o.dataset.open);
    }
  });
  $$('.row').forEach(r => {
    const c = bySlug[r.dataset.open].color;
    r.addEventListener('pointerenter', () => Wave.tint(c));
    r.addEventListener('focus', () => Wave.tint(c));
    r.addEventListener('pointerleave', () => { if (!Card.current) Wave.tint(null); });
    r.addEventListener('blur', () => { if (!Card.current) Wave.tint(null); });
  });
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); Menu.isOpen ? Menu.close() : Menu.open(); return; }
    if (e.key === '/' && !Menu.isOpen && !Card.current && !/input|textarea/i.test(e.target.tagName)) { e.preventDefault(); Menu.open(); }
  });
  document.addEventListener('kv:theme', () => { Wave.redraw(); Sea.redraw(); });
}

/* ───────────── boot ───────────── */
renderRows();
wire();
clock();
Wave.init();
Sea.init();
greet();
ticks();
github();
footer();
const start = location.pathname.replace(/^\/|\/$/g, '');
if (bySlug[start]) { history.replaceState({ p: start }, '', '/' + start); Card.open(start, { push: false, sound: false }); }
})();
