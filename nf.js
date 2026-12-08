/* KV — 404: a beaten-up tomato who let you wander off. Click to punish him. Needs common.js. */
(() => {
'use strict';
const { $, SFX, store, reduced } = window.KV;
const stage = $('.tom');
if (!stage) return;
const say = $('.tom-say'), count = $('#tom-count'), splats = $('.splats');

const LINES = [
  ['ow.', 'hey!', 'ok, fair'],                       // hp 1
  ['not the face', 'OW. what the hell', 'my eye!!'], // hp 2
  ['my seeds…', 'you absolute menace', 'i have a family'],
  ['ok ok I get it', 'i can see my own pulp', 'why are you like this'],
  ['…', 'tell my vine I loved it'],
];
const MAX = 6;
let hp = 0, busy = false;
let harmed = +(store.get('tomatoes') || 0);
const showCount = () => { count.textContent = harmed ? `tomatoes harmed: ${harmed}` : 'no tomatoes harmed. yet.'; };
showCount();

function talk(t) {
  say.textContent = t;
  say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop');
}
function juice(x, y, n, big) {
  if (reduced) return;
  for (let k = 0; k < n; k++) {
    const d = document.createElement('i');
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5, v = 50 + Math.random() * (big ? 140 : 80);
    d.className = 'juice' + (Math.random() < 0.3 ? ' seed' : '');
    d.style.left = x + 'px'; d.style.top = y + 'px';
    d.style.setProperty('--dx', (Math.cos(a) * v).toFixed(0) + 'px');
    d.style.setProperty('--dy', (Math.sin(a) * v * 0.8).toFixed(0) + 'px');
    d.style.setProperty('--s', (0.5 + Math.random() * (big ? 1.4 : 0.9)).toFixed(2));
    stage.appendChild(d);
    setTimeout(() => d.remove(), 900);
  }
}
// cartoon splats (flat red, ink edge) stay on the wall behind him
const SHAPES = [
  'M15 3c3 4 2 7 6 6s6 3 3 6 3 6-1 7-4 1-6 5-3 0-7 2-8-2-6-2-5-6-3-4 0-6 4-3 5-7 3-1 4-3z',
  'M14 2c4 1 3 6 7 5 4 0 5 4 2 7 3 3 3 8-2 8-3 0-3 5-7 4-4 0-4-4-8-4-4-1-4-6-1-8-2-4 2-7 5-6 1-3 2-6 4-6z',
  'M16 4c2 3 6 1 8 4 2 4-2 5 0 9 1 4-4 6-8 5-3 0-5 4-9 1-3-3 1-6-2-9-2-3 2-7 5-6 3 0 4-5 6-4z',
];
function stain(x, y, big) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
  s.setAttribute('class', 'stain' + (big ? ' big' : ''));
  s.setAttribute('viewBox', '0 0 30 30');
  s.innerHTML = `<path d="${SHAPES[Math.floor(Math.random() * SHAPES.length)]}"/><circle class="dot" cx="${(Math.random() > .5 ? 30 : -2).toFixed(0)}" cy="${(4 + Math.random() * 22).toFixed(0)}" r="2.2"/>`;
  s.style.left = x + 'px'; s.style.top = y + 'px';
  s.style.setProperty('--r', (Math.random() * 360).toFixed(0) + 'deg');
  s.style.setProperty('--z', (0.55 + Math.random() * 0.5).toFixed(2));
  splats.appendChild(s);
  while (splats.children.length > 10) splats.firstChild.remove();
}

function hit(e) {
  if (busy) return;
  const r = stage.getBoundingClientRect();
  const x = e && e.clientX ? e.clientX - r.left : r.width / 2, y = e && e.clientY ? e.clientY - r.top : r.height / 2;
  hp++;
  stage.dataset.hp = Math.min(hp, MAX);
  stage.classList.remove('hit'); void stage.offsetWidth; stage.classList.add('hit');
  if (hp >= MAX) { splat(x, y); return; }
  juice(x, y, 4 + hp, false);
  if (hp % 2 === 0) stain(x + (Math.random() - 0.5) * 120, y + (Math.random() - 0.5) * 50, false);
  const pool = LINES[Math.min(hp - 1, LINES.length - 1)];
  talk(pool[Math.floor(Math.random() * pool.length)]);
  SFX.play('boop', { x: e && e.clientX });
  SFX.play('splash', { k: 0.25 + hp * 0.1, x: e && e.clientX });
}
function splat(x, y) {
  busy = true;
  stage.classList.add('dead');
  juice(x, y, 14, true);
  for (let k = 0; k < 2; k++) stain(x + (k ? 1 : -1) * (40 + Math.random() * 50), y + 10 + Math.random() * 30, true);
  talk('SPLAT.');
  SFX.play('land', { x: x });
  SFX.play('splash', { k: 1 });
  harmed++; store.set('tomatoes', harmed); showCount();
  setTimeout(() => {
    // a fresh one drops in. they never learn.
    hp = 0; stage.dataset.hp = 0;
    stage.classList.remove('dead', 'hit'); stage.classList.add('drop');
    talk(harmed > 2 ? 'another one. they never learn.' : 'i’m back. that was rude.');
    SFX.play('pop');
    setTimeout(() => { stage.classList.remove('drop'); busy = false; }, 700);
  }, 1700);
}

stage.addEventListener('click', hit);
stage.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(); } });
talk('you got lost. so did i.');
})();
