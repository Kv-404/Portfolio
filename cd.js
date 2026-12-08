/* KV — CD player for the "On repeat" section. Pick a song from the list, the disc swaps in,
   press the brass button for the 30-second Apple Music preview. Needs common.js and tapes-data.js.
   Covers are local (/img/tapes/), previews stream from Apple (audio-ssl.itunes.apple.com). */
(() => {
'use strict';
const { $, $$, SFX, reduced } = window.KV;
const TRACKS = window.KV_TAPES || [];
const box = $('#tapes');
if (!box || !TRACKS.length) return;

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return `${(s / 60) | 0}:${pad(s % 60)}`; };
const search = t => encodeURIComponent(t.title + ' ' + t.artist);
const tags = key => [...new Set(TRACKS.flatMap(t => [].concat(t[key] || [])))];
const LANGS = tags('lang'), GENRES = tags('genre');

// all drawing is in a 360 x 360 box. The disc spins at (DX, DY) inside the half-moon window.
const DX = 180, DY = 330;
const RING = 2 * Math.PI * 31.5; // progress ring around the brass button

// speaker grille: a grid of little holes
let grille = '';
for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) grille += `<circle cx="${41 + c * 8}" cy="${127 + r * 8}" r="2.1"/>`;

const screw = (x, y, a) => `<g class="cd-screw"><circle cx="${x}" cy="${y}" r="5.5"/><path d="M${x - 3.4} ${y}h6.8" transform="rotate(${a} ${x} ${y})"/></g>`;

const device = `
<svg class="cd-svg" viewBox="0 0 360 360" aria-hidden="true" focusable="false">
  <defs>
    <clipPath id="cd-win"><path d="M40 338A140 140 0 0 1 320 338Z"/></clipPath>
    <clipPath id="cd-face"><circle cx="${DX}" cy="${DY}" r="120"/></clipPath>
  </defs>

  <!-- body: flat fills, ink outlines, wobbled by the page's pen filter -->
  <g class="cd-ink" filter="url(#penf)">
    <rect class="cd-plate" x="8" y="8" width="344" height="344" rx="20"/>
    <rect class="cd-bevel" x="15" y="15" width="330" height="330" rx="15"/>
    <path class="cd-brush" d="M300 334l20-20M312 336l14-14M24 300l14-14M28 306l9-9M196 128l10-10M330 200l10-10M334 210l7-7"/>
    ${screw(24, 24, 20)}${screw(336, 24, -35)}${screw(24, 336, 70)}${screw(336, 336, 5)}

    <rect class="cd-red" x="40" y="15" width="280" height="22" rx="4"/>
    <text class="cd-lbl" x="50" y="30">KV</text>
    <path class="cd-lbl-line" d="M70 26h150"/>
    <text class="cd-lbl" x="310" y="30" text-anchor="end">COMPACT DISC</text>

    <rect class="cd-red" x="24" y="48" width="152" height="134" rx="9"/>
    <rect class="cd-bezel" x="34" y="58" width="132" height="56" rx="5"/>
    <rect class="cd-grille" x="34" y="120" width="78" height="54" rx="6"/>
    <g class="cd-holes">${grille}</g>
    <text class="cd-tiny" x="136" y="152" text-anchor="middle">PLAY</text>
    <text class="cd-tiny" x="156" y="152" text-anchor="middle">PWR</text>
    <circle class="cd-pin" cx="134" cy="170" r="3"/><circle class="cd-pin" cx="158" cy="170" r="3"/>

    <rect class="cd-glass-sm" x="188" y="48" width="148" height="62" rx="10"/>
    <text class="cd-tiny cd-tiny-l" x="200" y="64">TRACK</text>

    <circle class="cd-socket" cx="262" cy="150" r="27"/>
    <text class="cd-tiny cd-tiny-d" x="262" y="196" text-anchor="middle">PUSH</text>

    <path class="cd-win-back" d="M40 338A140 140 0 0 1 320 338Z"/>
  </g>

  <!-- the disc: cover art cut to a circle, grooves, clear hub, centre hole -->
  <g clip-path="url(#cd-win)">
    <g class="cd-slot"><g class="cd-spin">
      <circle class="cd-disc" cx="${DX}" cy="${DY}" r="126"/>
      <image class="cd-art" x="${DX - 120}" y="${DY - 120}" width="240" height="240" preserveAspectRatio="xMidYMid slice" clip-path="url(#cd-face)"/>
      ${[104, 88, 72, 56].map(r => `<circle class="cd-groove" cx="${DX}" cy="${DY}" r="${r}"/>`).join('')}
      <circle class="cd-hub" cx="${DX}" cy="${DY}" r="32"/>
      <circle class="cd-hub-in" cx="${DX}" cy="${DY}" r="20"/>
      <circle class="cd-hole" cx="${DX}" cy="${DY}" r="9"/>
      <path class="cd-mark" d="M${DX + 40} ${DY - 92}l8 -3"/>
    </g></g>
    <path class="cd-glare" d="M${DX} ${DY}L126 216A126 126 0 0 1 156 206Z"/>
    <path class="cd-glare cd-glare-2" d="M${DX} ${DY}L262 236A126 126 0 0 1 270 247Z"/>
  </g>

  <!-- glass streaks and the window rim -->
  <g class="cd-ink" filter="url(#penf)">
    <g clip-path="url(#cd-win)"><path class="cd-streak" d="M86 344L170 196"/><path class="cd-streak cd-streak-2" d="M110 344L190 204"/></g>
    <path class="cd-rim" d="M40 338A140 140 0 0 1 320 338Z"/>
    <path class="cd-rim-hi" d="M50 334A130 130 0 0 1 120 218"/>
    <path class="cd-streak cd-streak-2" d="M202 102L222 56"/>
  </g>

  <!-- parts that change while playing (kept out of the filter so they stay cheap) -->
  <circle class="cd-ring-bg" cx="262" cy="150" r="31.5"/>
  <circle class="cd-ring" cx="262" cy="150" r="31.5" transform="rotate(-90 262 150)" stroke-dasharray="${RING.toFixed(2)}" stroke-dashoffset="${RING.toFixed(2)}"/>
  <circle class="cd-glow g" cx="136" cy="134" r="11"/><circle class="cd-led g" cx="136" cy="134" r="5"/>
  <circle class="cd-glow r" cx="156" cy="134" r="11"/><circle class="cd-led r" cx="156" cy="134" r="5"/>
  <circle class="cd-led-hi" cx="134.4" cy="132.4" r="1.4"/><circle class="cd-led-hi" cx="154.4" cy="132.4" r="1.4"/>
  <text class="cd-count" x="200" y="100">01</text>
  <text class="cd-of" x="252" y="99">of ${pad(TRACKS.length)}</text>
</svg>`;

const playIcon = `<path class="i-pl" d="M5 3.5v9l7.5-4.5z"/><path class="i-pa" d="M4.5 3.5h2.4v9H4.5zM9.1 3.5h2.4v9H9.1z"/>`;
const key = dir => `<svg viewBox="0 0 30 24" aria-hidden="true" focusable="false">
  <rect class="k-side" x="1.5" y="4" width="27" height="18.5" rx="5"/>
  <g class="k-face"><rect class="k-top" x="1.5" y="1.5" width="27" height="17.5" rx="5"/>
  ${dir < 0 ? '<path class="k-bar" d="M9.5 6.5v8"/><path class="k-tri" d="M20.5 6.5L12.5 10.25L20.5 14z"/>'
            : '<path class="k-bar" d="M20.5 6.5v8"/><path class="k-tri" d="M9.5 6.5L17.5 10.25L9.5 14z"/>'}</g></svg>`;

box.classList.add('cd');
box.innerHTML = `
  <div class="cd-main">
    <div class="cd-dev">
      ${device}
      <div class="cd-lcd" role="status" aria-live="polite" aria-atomic="true">
        <div class="cd-mq"><span class="cd-mq-in"></span></div>
        <div class="cd-st"><span class="cd-state">Ready</span><span class="cd-time" aria-hidden="true">0:00/0:30</span></div>
      </div>
      <button type="button" class="cd-key cd-prev" aria-label="Previous song">${key(-1)}</button>
      <button type="button" class="cd-brass" aria-label="Play preview"><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <circle class="br-rim" cx="24" cy="24" r="21.5"/><circle class="br-top" cx="24" cy="23" r="16"/><path class="br-hi" d="M13.5 18.5a11.5 11.5 0 0 1 8-7.2"/>
        <path class="br-pl" d="M20 16.5v13l10.5-6.5z"/><path class="br-pa" d="M18.6 16.5h3.6v13h-3.6zM25.8 16.5h3.6v13h-3.6z"/></svg></button>
      <button type="button" class="cd-key cd-next" aria-label="Next song">${key(1)}</button>
    </div>
    <p class="cd-links mono">
      <a class="cd-apple" target="_blank" rel="noopener">Apple Music ↗</a>
      <a class="cd-spot" target="_blank" rel="noopener">Spotify ↗</a>
      <a class="cd-yt" target="_blank" rel="noopener">YouTube Music ↗</a>
    </p>
  </div>
  <div class="cd-side">
  <div class="cd-tabs" role="tablist" aria-label="Language">${['All', ...LANGS].map((l, i) => `<button type="button" class="cd-tab" role="tab" aria-selected="${!i}" data-lang="${esc(l)}">${esc(l)}</button>`).join('')}</div>
  ${GENRES.length ? `<div class="cd-genres" aria-label="Genre">${GENRES.map(g => `<button type="button" class="cd-genre" aria-pressed="false" data-genre="${esc(g)}">${esc(g)}</button>`).join('')}</div>` : ''}
  <ol class="cd-list" aria-label="Songs">
    ${TRACKS.map((t, i) => `<li><button type="button" class="cd-row" data-i="${i}" data-note="${i % 8}" style="--tc:${esc(t.color || '#d4432c')}">
      <span class="cd-case" aria-hidden="true"><i class="cd-peek"></i><span class="cd-hinge"></span>${t.cover ? `<img src="${esc(t.cover)}" alt="" loading="lazy" decoding="async">` : '<span class="cd-blank"></span>'}</span>
      <span class="cd-rt"><b>${esc(t.title)}</b><span class="mono">${esc(t.artist)}</span></span>
      <span class="cd-no mono" aria-hidden="true">${pad(i + 1)}</span>
    </button></li>`).join('')}
  </ol>
  <p class="cd-empty" hidden>nothing here yet</p>
  </div>`;

const dev = $('.cd-dev', box), slot = $('.cd-slot', box), art = $('.cd-art', box), ring = $('.cd-ring', box);
const count = $('.cd-count', box), mq = $('.cd-mq', box), mqIn = $('.cd-mq-in', box);
const stateEl = $('.cd-state', box), timeEl = $('.cd-time', box);
const brass = $('.cd-brass', box);
const aApple = $('.cd-apple', box), aSpot = $('.cd-spot', box), aYt = $('.cd-yt', box);
const rows = $$('.cd-row', box);

let cur = -1, audio = null, loaded = -1, raf = 0, swapT = 0, playT = 0, lastSec = -1, resume = false;
const isPlaying = () => !!audio && !audio.paused && !audio.ended;

// LCD title: scrolls back and forth only when it does not fit
function measure() {
  mq.classList.remove('run');
  const d = mq.scrollWidth - mq.clientWidth;
  if (d > 2 && !reduced) {
    mq.style.setProperty('--d', -d + 'px');
    mq.style.setProperty('--t', (3 + d / 22).toFixed(1) + 's');
    void mq.offsetWidth; mq.classList.add('run');
  }
}

const setState = word => { stateEl.textContent = word; };
function setUI(on) {
  box.classList.toggle('playing', on);
  if (cur >= 0) document.dispatchEvent(new CustomEvent('kv:song', { detail: { track: TRACKS[cur], playing: on } }));
  brass.classList.toggle('on', on); brass.setAttribute('aria-label', on ? 'Pause preview' : 'Play preview');
}

// time on the LCD and the ring around the brass button
function progress(reset) {
  const d = (!reset && audio && audio.duration) || 30, t = reset || !audio ? 0 : audio.currentTime;
  ring.setAttribute('stroke-dashoffset', (RING * (1 - Math.min(1, t / d))).toFixed(2));
  const s = Math.floor(t);
  if (reset || s !== lastSec) { lastSec = s; timeEl.textContent = `${fmt(t)}/${fmt(d)}`; }
}
function loop() { progress(); if (isPlaying()) raf = requestAnimationFrame(loop); }

function play() {
  const t = TRACKS[cur];
  if (!t || !t.preview) return;
  if (!audio) {
    audio = new Audio(); audio.preload = 'none'; audio.volume = 0.55;
    audio.addEventListener('ended', () => { cancelAnimationFrame(raf); progress(); setUI(false); setState('End'); });
  }
  if (loaded !== cur) { audio.src = t.preview; loaded = cur; }
  audio.play().catch(() => { if (audio.paused) { setUI(false); setState('Error'); } });
  setUI(true); setState('Play');
  cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
function pause() {
  if (audio) audio.pause();
  cancelAnimationFrame(raf);
  if (box.classList.contains('playing')) { setUI(false); setState('Pause'); }
}
function toggle(e) {
  const o = e && e.clientX ? { x: e.clientX } : { el: brass };
  clearTimeout(playT); resume = false;
  if (isPlaying()) { pause(); SFX.play('off', o); } else { play(); SFX.play('click', o); }
}

// load a song: the old disc drops out of the window, the new one slides up
const DISC_OUT = [{ transform: 'translateY(0) rotate(0deg)' }, { transform: 'translateY(-8px) rotate(-10deg)', offset: .3 }, { transform: 'translateY(178px) rotate(80deg)' }];
const DISC_IN = [{ transform: 'translateY(175px) rotate(-90deg)' }, { transform: 'translateY(-9px) rotate(8deg)', offset: .62 }, { transform: 'translateY(3px) rotate(-3deg)', offset: .82 }, { transform: 'translateY(0) rotate(0deg)' }];
function load(i, e) {
  const n = TRACKS.length;
  i = ((i % n) + n) % n;
  if (i === cur) { toggle(e); return; }
  // keep playing across a swap, even if the user skips again before the new disc is in
  const was = isPlaying() || resume, first = cur < 0, t = TRACKS[i];
  resume = was;
  if (audio) audio.pause();
  cancelAnimationFrame(raf); setUI(false);
  cur = i;
  document.dispatchEvent(new CustomEvent('kv:song', { detail: { track: t, playing: false } }));
  rows.forEach((r, k) => r.setAttribute('aria-current', String(k === i)));
  box.style.setProperty('--tc', t.color || '#d4432c');
  brass.disabled = !t.preview;

  const swap = () => {
    art.setAttribute('href', t.cover || '');
    count.textContent = pad(i + 1);
    mqIn.textContent = `${t.title} — ${t.artist}`;
    setState(t.preview ? 'Ready' : 'N/A');
    progress(true);
    aApple.hidden = !t.apple; if (t.apple) aApple.href = t.apple;
    aSpot.href = 'https://open.spotify.com/search/' + search(t);
    aYt.href = 'https://music.youtube.com/search?q=' + search(t);
    if (!first && !reduced) {
      // new disc rises into the window with a spin, overshoots, settles; the player gives a little jolt
      slot.animate(DISC_IN, { duration: 900, easing: 'cubic-bezier(.2,.8,.3,1)' });
      dev.animate([{ transform: 'none' }, { transform: 'translateY(2px) rotate(-.4deg)', offset: .62 }, { transform: 'none' }], { duration: 900, easing: 'ease-out' });
    }
    requestAnimationFrame(measure);
    if (!first) SFX.play('close', { el: dev });
    // if a song was playing, wait until the new disc has settled before the music starts
    if (was) { setState('Load'); playT = setTimeout(() => { resume = false; play(); }, first || reduced ? 0 : 1100); }
    else resume = false;
  };
  clearTimeout(swapT); clearTimeout(playT);
  if (first || reduced) swap();
  else {
    // old disc lifts a touch, then drops out of the window spinning away
    slot.getAnimations().forEach(a => a.cancel());
    slot.animate(DISC_OUT, { duration: 560, easing: 'cubic-bezier(.5,0,.85,.35)', fill: 'forwards' });
    SFX.play('open', e && e.clientX ? { x: e.clientX } : { el: dev });
    swapT = setTimeout(() => { slot.getAnimations().forEach(a => a.cancel()); swap(); }, 600);
  }
}

// filters: one language tab, plus genre chips (any of the picked genres)
let lang = 'All';
const picked = new Set();
const fits = t => (lang === 'All' || [].concat(t.lang || []).includes(lang)) &&
  (!picked.size || [].concat(t.genre || []).some(g => picked.has(g)));
function filter() {
  let shown = 0;
  rows.forEach((r, i) => { const ok = fits(TRACKS[i]); r.parentElement.hidden = !ok; if (ok) shown++; });
  $('.cd-empty', box).hidden = shown > 0;
  $('.cd-list', box).scrollTop = 0;
}
$$('.cd-tab', box).forEach(b => b.addEventListener('click', e => {
  lang = b.dataset.lang;
  $$('.cd-tab', box).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  SFX.play('tick', { x: e.clientX }); filter();
}));
$$('.cd-genre', box).forEach(b => b.addEventListener('click', e => {
  const g = b.dataset.genre, on = !picked.has(g);
  on ? picked.add(g) : picked.delete(g);
  b.setAttribute('aria-pressed', String(on));
  SFX.play('tick', { x: e.clientX }); filter();
}));
// prev/next skip songs the filters hide
function near(d) {
  const n = TRACKS.length;
  for (let k = 1; k <= n; k++) { const i = (((cur + d * k) % n) + n) % n; if (fits(TRACKS[i])) return i; }
  return cur + d;
}

rows.forEach(r => r.addEventListener('click', e => load(+r.dataset.i, e)));
brass.addEventListener('click', toggle);
const step = d => e => { if (TRACKS.length < 2) return; SFX.play('tick', { x: e.clientX }); load(near(d), e); };
$('.cd-prev', box).addEventListener('click', step(-1));
$('.cd-next', box).addEventListener('click', step(1));

document.addEventListener('visibilitychange', () => { if (document.hidden && isPlaying()) pause(); });
if ('ResizeObserver' in window) new ResizeObserver(() => measure()).observe(mq);
if (document.fonts) document.fonts.ready.then(measure);

load(0);
})();
