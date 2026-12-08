/* KV — shared bits for every page: sound, toast, mascots. No libraries. */
(() => {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = matchMedia('(hover: hover)').matches;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
};

/* ───────────── sound ─────────────
   Everything is made in code with Web Audio: a soft marimba, paper,
   water drops. A small room reverb and a compressor keep it glued
   together; sounds pan to where they happen on screen. */
const SFX = (() => {
  let ctx = null, out = null, wet = null, noise = null;
  let on = store.get('sound') !== 'off';
  const lastAt = {};
  const GAP = { hover: 40, note: 45, plip: 28, splash: 90, tick: 22, pop: 60, giggle: 400, blub: 200,
    coin: 300, horn: 400, splat: 300, purr: 500, coo: 400, buzz: 350, chime: 300, snip: 120 };
  // D major pentatonic, two octaves and a bit
  const SCALE = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99, 880, 987.77, 1174.66];

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
    comp.connect(ctx.destination);
    out = ctx.createGain(); out.gain.value = 0.8; out.connect(comp);
    // tiny room: decaying stereo noise as the impulse
    const len = ctx.sampleRate * 1.4, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const conv = ctx.createConvolver(); conv.buffer = ir;
    wet = ctx.createGain(); wet.gain.value = 0.28; wet.connect(conv); conv.connect(comp);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    return true;
  }
  function bus(pan, rev) {
    const g = ctx.createGain();
    let tail = g;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan || 0)); g.connect(p); tail = p; }
    tail.connect(out);
    if (rev) { const s = ctx.createGain(); s.gain.value = rev; tail.connect(s); s.connect(wet); }
    return g;
  }
  const vary = (x, amt) => x * (1 + (Math.random() * 2 - 1) * amt);
  function osc({ f, f2, type = 'sine', a = 0.004, d = 0.2, v = 0.05, at = 0, pan = 0, rev = 0 }) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * 0.9);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    o.connect(g).connect(bus(pan, rev));
    o.start(t); o.stop(t + a + d + 0.05);
  }
  function nz({ f = 1000, f2, q = 1, type = 'bandpass', a = 0.004, d = 0.15, v = 0.03, at = 0, pan = 0, rev = 0 }) {
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true;
    fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    s.connect(fl).connect(g).connect(bus(pan, rev));
    s.start(t, Math.random() * 0.5); s.stop(t + a + d + 0.05);
  }
  // a soft wooden bar: fundamental + quick bright partials + a tiny knock
  function marimba(freq, v, at = 0, pan = 0, rev = 0.3) {
    freq = vary(freq, 0.004);
    osc({ f: freq, d: 0.55, v, at, pan, rev });
    osc({ f: freq * 3.98, d: 0.09, v: v * 0.3, at, pan, rev });
    osc({ f: freq * 9.1, d: 0.025, v: v * 0.12, type: 'triangle', at, pan });
    nz({ f: 2400, q: 0.8, d: 0.012, v: v * 0.25, at, pan });
  }
  function plip(pan, at = 0, v = 0.03) {
    const f = 650 + Math.random() * 600;
    osc({ f, f2: f * (2.2 + Math.random()), d: 0.05 + Math.random() * 0.03, v, at, pan, rev: 0.35 });
  }
  const lib = {
    hover: o => nz({ f: vary(4200, 0.1), q: 3, d: 0.022, v: 0.014, pan: o.pan }),
    note: o => marimba(SCALE[Math.max(0, Math.min(SCALE.length - 1, o.i | 0))] * (o.oct || 1), o.v || 0.03, 0, o.pan, 0.35),
    click: o => { osc({ f: vary(1500, 0.05), f2: 650, d: 0.045, v: 0.05, pan: o.pan }); nz({ f: 3500, type: 'highpass', d: 0.012, v: 0.02, pan: o.pan }); },
    open: o => { nz({ f: 700, f2: 3200, q: 0.7, a: 0.05, d: 0.28, v: 0.03, pan: o.pan }); marimba(SCALE[3], 0.03, 0.05, o.pan, 0.5); marimba(SCALE[6], 0.025, 0.12, o.pan, 0.5); },
    close: o => { nz({ f: 3000, f2: 600, q: 0.7, a: 0.02, d: 0.22, v: 0.025, pan: o.pan }); marimba(SCALE[5], 0.022, 0.02, o.pan, 0.4); marimba(SCALE[2], 0.02, 0.09, o.pan, 0.4); },
    swipe: o => { nz({ f: 1200, f2: 2800, q: 0.8, a: 0.02, d: 0.14, v: 0.025, pan: o.pan }); marimba(SCALE[(o.i ?? 4) % SCALE.length], 0.024, 0.03, o.pan); },
    toggle: o => { for (const at of [0, 0.075]) { nz({ f: 2800, type: 'highpass', d: 0.01, v: 0.07, at, pan: o.pan }); osc({ f: 2200, d: 0.012, v: 0.02, at, pan: o.pan }); } },
    on: o => [0, 2, 4, 7].forEach((n, k) => marimba(SCALE[n], 0.028, k * 0.07, o.pan, 0.45)),
    off: o => [7, 4, 2].forEach((n, k) => marimba(SCALE[n], 0.024, k * 0.07, o.pan, 0.45)),
    copy: o => { marimba(SCALE[4], 0.03, 0, o.pan, 0.4); marimba(SCALE[8], 0.03, 0.08, o.pan, 0.5); },
    tick: o => nz({ f: vary(2600, 0.25), q: 4, d: 0.018, v: 0.018, pan: o.pan }),
    pop: o => { osc({ f: vary(1100, 0.1), f2: 260, d: 0.05, v: 0.05, pan: o.pan }); nz({ f: 5000, type: 'highpass', d: 0.008, v: 0.025, pan: o.pan }); },
    plip: o => plip(o.pan, 0, o.v || 0.025),
    splash: o => {
      const k = Math.max(0.25, Math.min(1, o.k ?? 0.6));
      nz({ f: 2600, f2: 380, type: 'lowpass', q: 0.6, a: 0.008, d: 0.26 + k * 0.15, v: 0.045 * k, pan: o.pan, rev: 0.3 });
      const n = 1 + (k * 3 | 0); for (let i = 0; i < n; i++) plip(o.pan + (Math.random() - 0.5) * 0.3, 0.05 + Math.random() * 0.22, 0.018 + k * 0.012);
    },
    blub: o => { for (let i = 0; i < 3; i++) { const f = vary(240 + i * 80, 0.1); osc({ f, f2: f * 2.1, d: 0.07, v: 0.035, at: i * 0.07, pan: o.pan, rev: 0.25 }); } },
    boop: o => { osc({ f: 330, f2: 700, d: 0.11, v: 0.055, pan: o.pan, rev: 0.2 }); osc({ f: 700, f2: 1050, d: 0.09, v: 0.035, at: 0.1, pan: o.pan, rev: 0.3 }); },
    giggle: o => [990, 1180, 1050, 1320].forEach((f, k) => osc({ f: vary(f, 0.03), f2: f * 1.15, d: 0.035, v: 0.018, at: k * 0.055, pan: o.pan })),
    land: o => { nz({ f: 900, f2: 300, type: 'lowpass', d: 0.18, v: 0.04, pan: o.pan, rev: 0.3 }); plip(o.pan, 0.04); plip(o.pan, 0.11); },
    // the cast: each one has its own sound, soft on hover, fuller on click (o.big)
    coin: o => { const v = o.big ? 0.045 : 0.022; osc({ f: 1976, d: 0.06, v, pan: o.pan }); osc({ f: 2637, d: o.big ? 0.4 : 0.16, v, at: 0.07, pan: o.pan, rev: 0.35 }); },
    horn: o => { for (let k = 0; k < (o.big ? 2 : 1); k++) { osc({ f: vary(415, 0.01), type: 'square', d: 0.09, v: 0.011, at: k * 0.17, pan: o.pan }); osc({ f: 523, type: 'square', d: 0.09, v: 0.008, at: k * 0.17, pan: o.pan }); } },
    splat: o => { const k = o.big ? 1 : 0.5; nz({ f: 1900, f2: 280, type: 'lowpass', q: 0.7, a: 0.003, d: 0.1 + 0.12 * k, v: 0.06 * k, pan: o.pan, rev: 0.2 }); osc({ f: 210, f2: 60, d: 0.12, v: 0.05 * k, pan: o.pan }); if (o.big) for (let i = 0; i < 3; i++) plip(o.pan + (Math.random() - 0.5) * 0.3, 0.06 + i * 0.05, 0.02); },
    purr: o => { const n = o.big ? 18 : 7; for (let i = 0; i < n; i++) nz({ f: vary(240, 0.12), type: 'lowpass', q: 1.4, a: 0.01, d: 0.028, v: 0.035, at: i * 0.043, pan: o.pan }); },
    coo: o => { osc({ f: 390, f2: 330, d: 0.18, v: 0.03, pan: o.pan, rev: 0.25 }); if (o.big) { osc({ f: 410, f2: 340, d: 0.26, v: 0.032, at: 0.24, pan: o.pan, rev: 0.25 }); osc({ f: 370, f2: 320, d: 0.16, v: 0.024, at: 0.56, pan: o.pan, rev: 0.25 }); } },
    buzz: o => { const d = o.big ? 0.38 : 0.14; osc({ f: vary(205, 0.03), f2: 185, type: 'sawtooth', d, v: 0.007, pan: o.pan }); osc({ f: 211, f2: 190, type: 'sawtooth', d, v: 0.006, pan: o.pan }); },
    chime: o => { const notes = o.big ? [4, 6, 8] : [6]; notes.forEach((n, k) => { const f = SCALE[n] * 2; osc({ f, d: 0.6, v: 0.022, at: k * 0.09, pan: o.pan, rev: 0.5 }); osc({ f: f * 2.76, d: 0.18, v: 0.006, at: k * 0.09, pan: o.pan, rev: 0.5 }); }); },
    snip: o => { for (const at of [0, 0.055]) nz({ f: 4200, type: 'highpass', a: 0.002, d: 0.014, v: 0.06, at, pan: o.pan }); nz({ f: 2200, f2: 5200, q: 0.8, a: 0.01, d: 0.07, v: 0.018, at: 0.02, pan: o.pan }); },
  };
  function panOf(o) {
    if (o.pan != null) return o.pan;
    let x = o.x;
    if (x == null && o.el && o.el.getBoundingClientRect) { const r = o.el.getBoundingClientRect(); x = r.left + r.width / 2; }
    return x == null ? 0 : (x / innerWidth * 2 - 1) * 0.6;
  }
  function play(name, o = {}) {
    if (!on || !ctx || ctx.state !== 'running') return;
    const now = performance.now(), gap = GAP[name] || 0, key = name + (o.big ? '!' : '');
    if (gap && now - (lastAt[key] || 0) < gap) return;
    lastAt[key] = now;
    o.pan = panOf(o);
    lib[name] && lib[name](o);
  }
  // the first real gesture unlocks audio
  const unlock = () => { if (on && init()) ctx.resume(); };
  addEventListener('pointerdown', unlock, { capture: true });
  addEventListener('keydown', unlock, { capture: true });

  function set(v) {
    on = v; store.set('sound', v ? 'on' : 'off');
    $$('[data-sound]').forEach(b => { b.setAttribute('aria-pressed', String(v)); b.setAttribute('aria-label', v ? 'Sound on' : 'Sound off'); });
    if (v && init()) ctx.resume().then(() => lib.on({ pan: 0.3 }));
  }
  return { play, set, SCALE, get on() { return on; }, _offSound() { if (ctx && ctx.state === 'running') lib.off({ pan: 0.3 }); } };
})();

function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1600);
}

function toggleSound() {
  const v = !SFX.on;
  if (!v) SFX._offSound();
  SFX.set(v);
  toast(v ? 'Sound on' : 'Sound off');
}
async function copy(text, label = 'Copied', el) {
  try { await navigator.clipboard.writeText(text); SFX.play('snip'); }
  catch (e) { toast(text); return; }
  if (!el) { toast(label); return; }
  // a rubber stamp lands on the thing you copied, with a little burst
  const host = el.closest('li, .soc, figure') || el;
  const sc = getComputedStyle(host).getPropertyValue('--b').trim() || 'var(--green)';
  host.querySelectorAll('.stamp, .spark').forEach(n => n.remove());
  const st = document.createElement('span');
  st.className = 'stamp'; st.textContent = label;
  st.style.setProperty('--sc', sc); st.style.setProperty('--rot', (Math.random() * 14 - 10).toFixed(1) + 'deg');
  host.appendChild(st);
  if (!reduced) for (let k = 0; k < 10; k++) {
    const sp = document.createElement('i'), a = k / 10 * Math.PI * 2, r = 34 + Math.random() * 26;
    sp.className = 'spark'; sp.style.setProperty('--sc', sc);
    sp.style.setProperty('--dx', (Math.cos(a) * r * 1.6).toFixed(0) + 'px'); sp.style.setProperty('--dy', (Math.sin(a) * r * 0.7).toFixed(0) + 'px');
    host.appendChild(sp); setTimeout(() => sp.remove(), 800);
  }
  setTimeout(() => st.remove(), 1600);
}

/* ───────────── mascots ─────────────
   .lost  = the hand-drawn blob holding a sign (404 page, About)
   .crit  = the dot critter mark in the header */
function mascots() {
  const blobs = $$('.lost');
  if (blobs.length && !reduced) {
    addEventListener('pointermove', e => {
      for (const b of blobs) {
        const r = b.getBoundingClientRect(); if (!r.width) continue;
        const ex = r.left + r.width * 0.36, ey = r.top + r.height * 0.52;
        const dx = e.clientX - ex, dy = e.clientY - ey, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 220);
        b.style.setProperty('--px', (dx / d * 3.2 * k).toFixed(2) + 'px');
        b.style.setProperty('--py', (dy / d * 2.6 * k).toFixed(2) + 'px');
      }
    }, { passive: true });
  }
  for (const b of blobs) {
    const words = (b.dataset.say || '').split('|').filter(Boolean);
    let i = 0;
    const poke = e => {
      b.classList.remove('jump'); void b.getBoundingClientRect(); b.classList.add('jump');
      SFX.play('boop', { x: e.clientX });
      if (words.length) { i = (i + 1) % words.length; const t = $('.sign-t', b); if (t) t.textContent = words[i]; }
    };
    b.addEventListener('click', poke);
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke({ clientX: b.getBoundingClientRect().left }); } });
    if (canHover) b.addEventListener('pointerenter', e => SFX.play('giggle', { x: e.clientX }));
  }
  for (const m of $$('.mark')) {
    if (canHover) m.addEventListener('pointerenter', e => { m.classList.remove('hop'); void m.offsetWidth; m.classList.add('hop'); SFX.play('giggle', { x: e.clientX }); });
  }
  // the critter in the header watches the cursor, wherever it is on the page
  const crit = $('.mark .crit'), eyes = crit && $('.ce', crit);
  if (eyes && !reduced) {
    let px = null, py = null, queued = false;
    const look = () => {
      queued = false;
      const r = crit.getBoundingClientRect(), dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 120);
      eyes.style.transform = `translate(${(dx / d * k * 0.55).toFixed(2)}px, ${(dy / d * k * 0.42).toFixed(2)}px)`;
      crit.style.transform = `rotate(${(dx / d * k * 5).toFixed(1)}deg)`;
    };
    addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; if (!queued) { queued = true; requestAnimationFrame(look); } }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { eyes.style.transform = ''; crit.style.transform = ''; });
  }
  // the characters on the headings: their own sound, soft on hover, fuller on click
  const CAST = { 'pk-piggy': 'coin', 'pk-auto': 'horn', 'pk-tom': 'splat', 'pk-cat': 'purr', 'pk-pig': 'coo', 'pk-bug': 'buzz', 'pk-claude': 'chime' };
  for (const el of $$('.peek')) {
    const c = Object.keys(CAST).find(k => el.classList.contains(k));
    if (!c) continue;
    if (canHover) el.addEventListener('pointerenter', e => SFX.play(CAST[c], { x: e.clientX }));
    el.addEventListener('click', e => { SFX.play(CAST[c], { x: e.clientX, big: true }); el.classList.remove('poked'); void el.offsetWidth; el.classList.add('poked'); });
  }
}

/* ───────────── shared wiring ───────────── */
/* ───────────── side gutters ─────────────
   A dot grid either side of the page that fades out toward the edges.
   Move the mouse there and the dots near it light up in the site's colours. */
function gutter() {
  if (matchMedia('(max-width: 760px)').matches) return;
  const cv = document.createElement('canvas');
  cv.className = 'gutter'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  const GAP = 18, R = 170;
  const LIT = [110, 168, 255];                                  // --blue
  let W = 0, H = 0, colL = 0, colR = 0, dpr = 1;
  const m = { x: -999, y: -999, tx: -999, ty: -999, glow: 0, on: false };
  let raf = 0, t = 0;
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const col = document.querySelector('.col'), r = col ? col.getBoundingClientRect() : { left: W / 2, right: W / 2 };
    colL = r.left; colR = r.right;
    draw();
  }
  function draw() {
    cx.clearRect(0, 0, W, H);
    const gw = Math.max(1, colL);
    for (let y = GAP / 2; y < H; y += GAP) {
      const vy = Math.min(1, y / 120, (H - y) / 120);
      for (let x = GAP / 2; x < W; x += GAP) {
        if (x > colL - 6 && x < colR + 6) continue;
        const d = x < colL ? colL - x : x - colR;                 // distance from the page edge
        let a = 0.11 * Math.max(0, 1 - d / (gw * 1.05)) * vy;      // fades out toward the window edge
        let r = 1, col = null;
        if (m.glow > 0.01) {
          const dx = x - m.x, dy = y - m.y, dist = Math.hypot(dx, dy);
          if (dist < R) {
            const k = (1 - dist / R) ** 1.6 * m.glow;
            col = LIT;
            a = Math.max(a, Math.min(.42, k * .55)); r = 1 + k * .7;
          }
        }
        if (a < 0.01) continue;
        cx.fillStyle = col ? `rgba(${col[0]},${col[1]},${col[2]},${a.toFixed(3)})` : `rgba(255,255,255,${a.toFixed(3)})`;
        cx.beginPath(); cx.arc(x, y, r, 0, 6.2832); cx.fill();
      }
    }
  }
  function loop(now) {
    t = now / 1000;
    m.x += (m.tx - m.x) * 0.18; m.y += (m.ty - m.y) * 0.18;
    m.glow += ((m.on ? 1 : 0) - m.glow) * 0.08;
    draw();
    raf = (m.on || m.glow > 0.01) ? requestAnimationFrame(loop) : 0;
  }
  addEventListener('pointermove', e => {
    const inGutter = e.clientX < colL || e.clientX > colR;
    if (inGutter && !m.on && m.glow < 0.02) { m.x = e.clientX; m.y = e.clientY; }
    m.tx = e.clientX; m.ty = e.clientY; m.on = inGutter;
    if (!raf && !reduced) raf = requestAnimationFrame(loop);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { m.on = false; });
  addEventListener('resize', size);
  size();
}

function wire() {
  $$('[data-sound]').forEach(b => {
    b.setAttribute('aria-pressed', String(SFX.on)); b.setAttribute('aria-label', SFX.on ? 'Sound on' : 'Sound off');
    b.addEventListener('click', toggleSound);
  });
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-copy]');
    if (c) { copy(c.dataset.copy, c.dataset.copyLabel || 'copied', c); return; }
    const s = e.target.closest('[data-sfx]');
    if (s) SFX.play(s.dataset.sfx, { x: e.clientX });
  });
  if (canHover) {
    document.addEventListener('pointerover', e => {
      const n = e.target.closest('[data-note]');
      if (n && !n.contains(e.relatedTarget)) { SFX.play('note', { i: +n.dataset.note, v: 0.022, x: e.clientX }); return; }
      const st = e.target.closest('.bh');
      if (st && !st.contains(e.relatedTarget)) { SFX.play('pop', { x: e.clientX }); return; }
      const el = e.target.closest('.gbtn, .links a, .links button, .ibtn, .btn, .c-foot button, .ticks button, .thumbs button');
      if (el && !el.contains(e.relatedTarget)) SFX.play('hover', { x: e.clientX });
    });
  }
  mascots();
  gutter();
}

window.KV = { $, $$, reduced, canHover, store, SFX, toast, toggleSound, copy };
wire();
})();
