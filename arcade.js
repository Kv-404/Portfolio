/* KV — Arcade: a small dark handheld with four games: Snake, Type race, Whack-a-tomato and Reaction.
   Fills <div class="arcade" id="arcade">. Needs common.js (window.KV) loaded first.
   Keys are only taken while a game has focus, so the page scrolls as usual otherwise.
   Bests are saved in this browser only (snake-best, type-best, whack-best, react-best). */
(() => {
'use strict';

const root = document.getElementById('arcade');
if (!root) return;

const KV = window.KV || {};
const SFX = KV.SFX || { play() {} };
const store = KV.store || { get() { return null; }, set() {} };
const reduced = KV.reduced != null ? KV.reduced : matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const play = (name, o) => { try { SFX.play(name, o || {}); } catch (e) {} };
const num = k => Math.max(0, parseInt(store.get(k), 10) || 0);

const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.5h3.6v13H7zM13.4 5.5H17v13h-3.6z"/></svg>',
  again: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ln" d="M18.5 12a6.5 6.5 0 1 1-2-4.7"/><path d="M19.5 4.5v5h-5z"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5l6 8.5H6z"/></svg>',
};

// the site's tomato, small, with a normal face and a knocked-out one
const TOMATO = `<svg class="ac-tom" viewBox="4 1 56 50" aria-hidden="true">
  <path class="tb" d="M32 14c-14 0-24 9-24 20s10 14 24 14 24-3 24-14-10-20-24-20z"/>
  <path class="tc" d="M32 15l-8-2 5-3-3-5 6 3 1-6 2 6 6-3-3 5 6 2-7 2z"/>
  <g class="f1"><circle cx="25" cy="30" r="2.3"/><circle cx="39" cy="30" r="2.3"/><path d="M29 37c2 2 4 2 6 0"/></g>
  <g class="f2"><path d="M22.5 27.5l5 5M27.5 27.5l-5 5M36.5 27.5l5 5M41.5 27.5l-5 5M28 39.5c2-2 6-2 8 0"/></g>
</svg>`;

/* what each cartridge shows under its name */
const BEST = {
  snake: ['snake-best', v => `best ${v}`],
  type: ['type-best', v => `best ${v} wpm`],
  whack: ['whack-best', v => `best ${v}`],
  react: ['react-best', v => `best ${v} ms`],
};
const cart = (id, name, sel) => `<button class="ac-cart" type="button" role="tab" id="ac-t-${id}" aria-controls="ac-p-${id}" aria-selected="${sel}"${sel ? '' : ' tabindex="-1"'} data-game="${id}"><span class="ac-lbl">${name}</span><span class="ac-sr">, </span><small class="ac-cb mono"></small></button>`;
const hud = (name, score) => `<div class="ac-hud mono"><i class="ac-led"></i><span>${name}</span><span class="ac-score">${score}</span></div>`;
const msgBox = '<div class="ac-msg"><p class="ac-big"></p><p class="ac-small mono"></p><p class="ac-hand"></p></div>';
const aBtn = (cls, label, icon, text) => `<div class="ac-ab"><button class="ac-btn ${cls}" type="button" aria-label="${label}">${icon}</button><span class="ac-btn-l mono" aria-hidden="true">${text}</span></div>`;
const holes = Array.from({ length: 9 }, (_, i) => `<div class="ac-hole" data-i="${i}"><i class="ac-pit"></i><div class="ac-mole">${TOMATO}</div>${coarse ? '' : `<span class="ac-key mono">${i + 1}</span>`}</div>`).join('');

root.innerHTML = `
  <div class="ac-carts" role="tablist" aria-label="Pick a game">
    ${cart('snake', 'Snake', true)}${cart('type', 'Type race', false)}${cart('whack', 'Whack', false)}${cart('react', 'Reaction', false)}
  </div>
  <div class="ac-con">
    <svg class="ac-ink" aria-hidden="true"><path/></svg>

    <div class="ac-panel" role="tabpanel" id="ac-p-snake" aria-labelledby="ac-t-snake">
      <div class="ac-bezel">
        ${hud('snake', 'score <b class="s-score">0</b> · best <b class="s-best">0</b>')}
        <div class="ac-screen ac-board" tabindex="0" role="application" aria-roledescription="game" aria-label="Snake board" aria-describedby="ac-snake-help">
          <canvas aria-hidden="true"></canvas>
          ${msgBox}
        </div>
      </div>
      <div class="ac-ctrls">
        <div class="ac-pad" role="group" aria-label="Direction pad">
          <i class="ac-pad-c" aria-hidden="true"></i>
          <button class="ac-dir u" type="button" data-dir="up" aria-label="Up">${ICON.arrow}</button>
          <button class="ac-dir l" type="button" data-dir="left" aria-label="Left">${ICON.arrow}</button>
          <button class="ac-dir r" type="button" data-dir="right" aria-label="Right">${ICON.arrow}</button>
          <button class="ac-dir d" type="button" data-dir="down" aria-label="Down">${ICON.arrow}</button>
        </div>
        <div class="ac-grill" aria-hidden="true"></div>
        ${aBtn('s-go', 'Start game', ICON.play, 'start')}
      </div>
      <p class="ac-help" id="ac-snake-help">${coarse ? 'Swipe on the screen or use the pad. Tap Start to pause.' : 'Arrow keys or WASD to steer. Space to start or pause.'}</p>
      <p class="ac-sr s-live" aria-live="polite"></p>
    </div>

    <div class="ac-panel" role="tabpanel" id="ac-p-type" aria-labelledby="ac-t-type" hidden>
      <div class="ac-bezel">
        ${hud('<span class="t-lang">js</span>', '<b class="t-wpm">0</b> wpm · <b class="t-acc">100</b>% · best <b class="t-best">0</b>')}
        <div class="ac-screen ac-type">
          <p class="ac-code mono" aria-hidden="true"></p>
          <p class="ac-sr" id="ac-type-line"></p>
          <input class="ac-in" type="text" aria-label="Type the line of code" aria-describedby="ac-type-line ac-type-help"
            autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" inputmode="text">
          <p class="ac-tap" aria-hidden="true">${coarse ? 'tap here and type' : 'click here and type'}</p>
          <div class="ac-msg" hidden><p class="ac-big"></p><p class="ac-small mono"></p><p class="ac-hand"></p><p class="ac-small mono ac-next">${coarse ? 'Tap New line for another' : 'Enter or Esc for a new line'}</p></div>
        </div>
      </div>
      <div class="ac-ctrls">
        <p class="ac-tip">The timer starts on your first key.</p>
        ${aBtn('t-new', 'New line', ICON.again, 'new line')}
      </div>
      <p class="ac-help" id="ac-type-help">Type the line exactly, then it checks itself. Esc gives a new line.</p>
      <p class="ac-sr t-live" aria-live="polite"></p>
    </div>

    <div class="ac-panel" role="tabpanel" id="ac-p-whack" aria-labelledby="ac-t-whack" hidden>
      <div class="ac-bezel">
        ${hud('whack-a-tomato', 'hits <b class="w-score">0</b> · <b class="w-time">30</b>s · best <b class="w-best">0</b>')}
        <div class="ac-screen ac-whack" tabindex="0" role="application" aria-roledescription="game" aria-label="Whack-a-tomato board" aria-describedby="ac-whack-help">
          <div class="ac-holes" aria-hidden="true">${holes}</div>
          ${msgBox}
        </div>
      </div>
      <div class="ac-ctrls">
        <p class="ac-tip">${coarse ? 'Tap them before they duck.' : 'Keys 1 to 9 hit the holes.'}</p>
        ${aBtn('w-go', 'Start game', ICON.play, 'start')}
      </div>
      <p class="ac-help" id="ac-whack-help">${coarse ? '30 seconds. Tap a tomato before it hides. It gets faster.' : '30 seconds. Click a tomato, or press its number (1 to 9, top left to bottom right), before it hides. It gets faster. Space to start or pause.'}</p>
      <p class="ac-sr w-live" aria-live="polite"></p>
    </div>

    <div class="ac-panel" role="tabpanel" id="ac-p-react" aria-labelledby="ac-t-react" hidden>
      <div class="ac-bezel">
        ${hud('reaction', 'try <b class="r-try">0</b>/5 · best <b class="r-best">-</b>')}
        <div class="ac-screen ac-react" tabindex="0" role="application" aria-roledescription="game" aria-label="Reaction screen" aria-describedby="ac-react-help">
          ${msgBox}
        </div>
      </div>
      <div class="ac-ctrls">
        <p class="ac-tip">Wait for the colour, then go.</p>
        ${aBtn('r-go', 'Start', ICON.play, 'start')}
      </div>
      <p class="ac-help" id="ac-react-help">${coarse ? 'Tap the screen the moment it changes colour. Five tries, your average counts. Tap too early and that try starts over.' : 'Click the screen or press Space the moment it changes colour. Five tries, your average counts. Too early and that try starts over.'}</p>
      <p class="ac-sr r-live" aria-live="polite"></p>
    </div>
  </div>`;

const q = (s, r = root) => r.querySelector(s);
const con = q('.ac-con');

function say(el, text) {
  el.textContent = '';
  setTimeout(() => { el.textContent = text; }, 60);
}
function cartBest(game, v) {
  const el = q(`.ac-cart[data-game="${game}"] .ac-cb`);
  if (el) el.textContent = v ? BEST[game][1](v) : 'no best yet';
}
for (const g in BEST) cartBest(g, num(BEST[g][0]));

function fill(msg, big, small, hand) {
  q('.ac-big', msg).textContent = big; q('.ac-small', msg).textContent = small; q('.ac-hand', msg).textContent = hand;
  msg.hidden = false;
}
function setBtn(btn, kind, label, text) {
  btn.innerHTML = ICON[kind]; btn.setAttribute('aria-label', label);
  btn.nextElementSibling.textContent = text;
}

/* ───────────── the inked outline ─────────────
   A rounded body with the big bottom-right corner of an old handheld,
   drawn as one path and passed through the page's #penf wobble filter. */
(() => {
  const svg = q('.ac-ink'), path = q('path', svg);
  function draw() {
    const w = con.offsetWidth, h = con.offsetHeight;
    if (!w || !h) return;
    const p = 1.5, r = 22, R = Math.min(58, w * 0.14);
    const x0 = p, y0 = p, x1 = w - p, y1 = h - p;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    path.setAttribute('d', `M${x0 + r} ${y0}H${x1 - r}Q${x1} ${y0} ${x1} ${y0 + r}V${y1 - R}Q${x1} ${y1} ${x1 - R} ${y1}H${x0 + r}Q${x0} ${y1} ${x0} ${y1 - r}V${y0 + r}Q${x0} ${y0} ${x0 + r} ${y0}Z`);
  }
  if (window.ResizeObserver) new ResizeObserver(draw).observe(con); else addEventListener('resize', draw);
  draw();
})();

function shake() {
  if (reduced) return;
  con.classList.remove('shake'); void con.offsetWidth; con.classList.add('shake');
}
con.addEventListener('animationend', e => { if (e.animationName === 'ac-shake') con.classList.remove('shake'); });

// pause a game when focus really leaves it (not when one of its own buttons is tapped)
function pauseOnLeave(panel, pause) {
  let ptrAt = 0;
  panel.addEventListener('pointerdown', () => { ptrAt = performance.now(); }, true);
  panel.addEventListener('focusout', e => {
    if (panel.contains(e.relatedTarget) || performance.now() - ptrAt < 500) return;
    pause();
  });
}

/* ───────────── Snake ───────────── */
const Snake = (() => {
  const panel = q('#ac-p-snake'), board = q('.ac-board', panel), cv = q('canvas', board), cx = cv.getContext('2d');
  const msg = q('.ac-msg', board);
  const go = q('.s-go', panel), live = q('.s-live', panel);
  const elScore = q('.s-score', panel), elBest = q('.s-best', panel);

  const COLS = 22, ROWS = 14;
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };

  let state = 'idle'; // idle | run | pause | over
  let snake = [], dir = 'right', queue = [], food = null, tom = null, grow = 0, score = 0, eaten = 0, why = '';
  let best = num('snake-best');
  let W = 0, H = 0, cell = 0, raf = 0, last = 0, acc = 0, C = {};

  function colours() {
    const cs = getComputedStyle(root), g = (n, f) => cs.getPropertyValue(n).trim() || f;
    C = { bg: g('--ac-screen', '#080808'), grid: g('--ac-grid', 'rgba(255,255,255,.1)'), acc: g('--ac-acc', '#c8935a'),
      body: g('--ac-snake', '#9a9aa3'), head: g('--ac-head', '#d6d6dc'), dead: g('--ac-dead', '#55555c'),
      tomato: g('--ac-tomato', '#b54a3c'), leaf: g('--ac-leaf', '#5f8a4e') };
  }
  function size() {
    const w = board.clientWidth;
    if (!w) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = w; cell = W / COLS; H = cell * ROWS;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  const at = (p, x, y) => p && p.x === x && p.y === y;
  function spawn() {
    const free = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (at(food, x, y) || at(tom, x, y) || snake.some(s => s.x === x && s.y === y)) continue;
      free.push({ x, y });
    }
    return free.length ? free[Math.random() * free.length | 0] : null;
  }
  function reset() {
    const y = ROWS >> 1;
    snake = [{ x: 6, y }, { x: 5, y }, { x: 4, y }];
    dir = 'right'; queue = []; grow = 0; score = 0; eaten = 0; tom = null; food = null; why = '';
    food = spawn();
  }
  const speed = () => Math.max(66, 150 - eaten * 3);

  function turn(d) {
    const lastDir = queue.length ? queue[queue.length - 1] : dir;
    if (d === lastDir || d === OPP[lastDir] || queue.length > 2) return;
    queue.push(d);
  }

  function step() {
    if (queue.length) dir = queue.shift();
    const v = DIRS[dir], h = snake[0], nx = h.x + v[0], ny = h.y + v[1];
    const eatFood = at(food, nx, ny), eatTom = at(tom, nx, ny);
    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return end('Hit the wall.');
    const len = grow > 0 || eatFood || eatTom ? snake.length : snake.length - 1;
    for (let i = 0; i < len; i++) if (snake[i].x === nx && snake[i].y === ny) return end('Bit its own tail.');
    snake.unshift({ x: nx, y: ny });
    if (eatFood) {
      score++; eaten++; grow++;
      play('note', { i: eaten % 11, v: 0.035, el: board });
      food = spawn();
      if (!tom && eaten >= 3 && Math.random() < 0.22) { tom = spawn(); if (tom) tom.ttl = 46; }
    } else if (eatTom) {
      score += 3; grow += 2; tom = null;
      play('giggle', { el: board });
    }
    if (grow > 0) grow--; else snake.pop();
    if (tom && --tom.ttl <= 0) tom = null;
    elScore.textContent = score;
    if (!food) end('The board is full. You win.', true);
  }

  function end(text, won) {
    state = 'over'; why = text;
    const isBest = score > best;
    if (isBest) { best = score; store.set('snake-best', String(best)); cartBest('snake', best); }
    if (won) play('on', { el: board });
    else { play('splash', { k: 0.8, el: board }); shake(); }
    if (isBest && !won) setTimeout(() => play('copy', { el: board }), 260);
    fill(msg, `${score} ${score === 1 ? 'point' : 'points'}`, `${text} ${coarse ? 'Tap to play again.' : 'Space to play again.'}`, isBest && score > 0 ? 'new best!' : best ? `best is ${best}` : '');
    say(live, `Game over. ${text} Score ${score}. ${isBest && score > 0 ? 'New best.' : 'Best ' + best + '.'}`);
    ui();
  }

  function ui() {
    const run = state === 'run';
    const b = { idle: ['play', 'Start game', 'start'], run: ['pause', 'Pause', 'pause'], pause: ['play', 'Resume', 'resume'], over: ['again', 'Play again', 'again'] }[state];
    setBtn(go, b[0], b[1], b[2]);
    board.classList.toggle('live', run);
    panel.classList.toggle('on', run);
    elScore.textContent = score; elBest.textContent = best;
  }

  function start() {
    reset(); state = 'run'; acc = 0; msg.hidden = true;
    play('on', { el: board });
    say(live, 'Game started.');
    ui(); kick();
  }
  function pause(auto) {
    if (state !== 'run') return;
    state = 'pause';
    if (!auto) play('click', { el: board });
    fill(msg, 'Paused', coarse ? 'Tap Start or the screen to go on.' : 'Space or Start to go on.', '');
    say(live, `Paused. Score ${score}.`);
    ui(); draw();
  }
  function resume() {
    state = 'run'; acc = 0; msg.hidden = true;
    play('click', { el: board });
    ui(); kick();
  }
  function toggle() {
    if (state === 'run') pause(); else if (state === 'pause') resume(); else start();
  }

  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0;
    const dt = Math.min(100, now - last); last = now;
    if (state === 'run') {
      acc += dt;
      let s = speed();
      while (acc >= s && state === 'run') { acc -= s; step(); s = speed(); }
    }
    draw();
    if (state === 'run') raf = requestAnimationFrame(loop);
  }

  // ---- drawing: every cell is a dot, like the rest of the site ----
  function dot(x, y, r) { cx.moveTo(x + r, y); cx.arc(x, y, r, 0, Math.PI * 2); }
  const mid = i => (i + 0.5) * cell;

  function draw() {
    if (!cell) return;
    cx.fillStyle = C.bg; cx.fillRect(0, 0, W, H);
    // the empty board: a faint dot grid
    cx.fillStyle = C.grid; cx.beginPath();
    const gr = Math.max(1, cell * 0.06);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) dot(mid(x), mid(y), gr);
    cx.fill();

    if (food) { cx.fillStyle = C.acc; cx.beginPath(); dot(mid(food.x), mid(food.y), cell * 0.3); cx.fill(); }
    if (tom) {
      const blink = tom.ttl < 12 && !reduced && tom.ttl % 2 === 0;
      if (!blink) {
        const tx = mid(tom.x), ty = mid(tom.y) + cell * 0.04;
        cx.globalAlpha = reduced && tom.ttl < 12 ? 0.5 : 1;
        cx.fillStyle = C.tomato; cx.beginPath(); dot(tx, ty, cell * 0.38); cx.fill();
        cx.fillStyle = C.leaf; cx.beginPath();
        const lr = Math.max(1, cell * 0.085);
        dot(tx, ty - cell * 0.36, lr); dot(tx - cell * 0.16, ty - cell * 0.3, lr); dot(tx + cell * 0.16, ty - cell * 0.3, lr);
        cx.fill(); cx.globalAlpha = 1;
      }
    }

    // the snake: beads that get a little smaller and fainter toward the tail
    const dead = state === 'over' && why.indexOf('win') < 0, n = snake.length;
    for (let i = n - 1; i >= 0; i--) {
      const s = snake[i], k = n > 1 ? i / (n - 1) : 0;
      cx.globalAlpha = 1 - k * 0.45;
      cx.fillStyle = dead ? C.dead : i ? C.body : C.head;
      cx.beginPath(); dot(mid(s.x), mid(s.y), cell * (i ? 0.42 - k * 0.1 : 0.47)); cx.fill();
    }
    cx.globalAlpha = 1;
    if (n) {
      const h = snake[0], v = DIRS[dir], px = -v[1], py = v[0], hx = mid(h.x), hy = mid(h.y);
      cx.fillStyle = C.bg; cx.beginPath();
      const er = Math.max(1, cell * 0.08);
      dot(hx + v[0] * cell * 0.14 + px * cell * 0.18, hy + v[1] * cell * 0.14 + py * cell * 0.18, er);
      dot(hx + v[0] * cell * 0.14 - px * cell * 0.18, hy + v[1] * cell * 0.14 - py * cell * 0.18, er);
      cx.fill();
    }
  }

  // ---- input ----
  panel.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const onBtn = e.target.closest('button');
    if (onBtn && (e.key === ' ' || e.key === 'Enter')) return; // let buttons click
    const d = KEYS[e.key];
    if (d && state === 'run') { e.preventDefault(); turn(d); return; }
    if ((e.key === ' ' || e.key === 'Enter') && e.target === board) { e.preventDefault(); toggle(); return; }
    if (e.key === 'Escape' && state === 'run') pause();
  });

  go.addEventListener('click', () => { toggle(); board.focus({ preventScroll: true }); });

  for (const b of panel.querySelectorAll('.ac-dir')) {
    const press = () => {
      if (!panel.contains(document.activeElement)) board.focus({ preventScroll: true });
      if (state === 'pause') resume();
      else if (state !== 'run') start();
      turn(b.dataset.dir);
    };
    b.addEventListener('pointerdown', e => { e.preventDefault(); press(); b.classList.add('down'); });
    b.addEventListener('mousedown', e => e.preventDefault()); // keep focus on the board
    for (const t of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(t, () => b.classList.remove('down'));
    b.addEventListener('click', e => { if (e.detail === 0) press(); }); // keyboard press
  }

  // swipe on the screen (touch only blocks scrolling while a game runs, see .live in the CSS)
  let sx = 0, sy = 0, sid = -1, swiped = false;
  board.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; sid = e.pointerId; sx = e.clientX; sy = e.clientY; swiped = false; });
  board.addEventListener('pointermove', e => {
    if (e.pointerId !== sid || state !== 'run') return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    sx = e.clientX; sy = e.clientY; swiped = true;
  });
  const lift = e => { if (e.pointerId === sid) sid = -1; };
  board.addEventListener('pointerup', lift);
  board.addEventListener('pointercancel', lift);
  board.addEventListener('click', () => { if (swiped) { swiped = false; return; } if (state !== 'run') toggle(); });

  pauseOnLeave(panel, () => pause(true));

  if (window.ResizeObserver) new ResizeObserver(size).observe(board); else addEventListener('resize', size);
  document.addEventListener('kv:theme', () => { colours(); draw(); });

  colours(); reset();
  fill(msg, 'Snake', coarse ? 'Tap Start or the screen to play.' : 'Click here, then Space to play.', best ? `best is ${best}` : '');
  ui(); size();

  return { pause: () => pause(true), show: size, focus() { board.focus({ preventScroll: true }); } };
})();

/* ───────────── Type race ───────────── */
const Type = (() => {
  const panel = q('#ac-p-type'), screen = q('.ac-type', panel), code = q('.ac-code', panel), line = q('#ac-type-line', panel);
  const inp = q('.ac-in', panel), msg = q('.ac-msg', panel), live = q('.t-live', panel);
  const elWpm = q('.t-wpm', panel), elAcc = q('.t-acc', panel), elBest = q('.t-best', panel), elLang = q('.t-lang', panel);

  const LINES = [
    ['js', 'const sum = (a, b) => a + b;'],
    ['js', 'const ids = users.map(u => u.id);'],
    ['js', 'if (!res.ok) throw new Error(res.status);'],
    ['js', 'btn.addEventListener("click", open);'],
    ['python', 'for i in range(3): print(i)'],
    ['python', 'nums = [n * 2 for n in nums if n > 0]'],
    ['python', 'with open("notes.txt") as f: text = f.read()'],
    ['html', '<a href="/about">About me</a>'],
    ['html', '<img src="cat.png" alt="a sleepy cat">'],
    ['html', '<button type="submit">Send</button>'],
    ['shell', 'git commit -m "fix typo in readme"'],
    ['shell', 'mkdir -p src && cd src'],
    ['shell', 'ls -la | grep ".js"'],
  ];
  // phones like to swap in curly quotes and odd spaces
  const norm = s => s.replace(/[‘’‚′]/g, "'").replace(/[“”„″]/g, '"').replace(/ /g, ' ');

  let idx = -1, target = '', spans = [], prev = '', keys = 0, errs = 0, t0 = 0, timer = 0, done = false;
  let best = num('type-best');

  function pick() {
    let i; do { i = Math.random() * LINES.length | 0; } while (i === idx && LINES.length > 1);
    idx = i; return LINES[i];
  }
  function stop() { clearInterval(timer); timer = 0; panel.classList.remove('on'); }

  function fresh() {
    stop();
    const [lang, text] = pick();
    target = text; prev = ''; keys = 0; errs = 0; t0 = 0; done = false;
    elLang.textContent = lang;
    code.textContent = '';
    spans = [...text].map(ch => { const s = document.createElement('span'); s.textContent = ch; code.appendChild(s); return s; });
    line.textContent = `Line to type, ${lang}: ${text}`;
    inp.value = ''; inp.maxLength = text.length; inp.readOnly = false;
    msg.hidden = true;
    paint(''); stats();
    elBest.textContent = best;
  }

  function paint(v) {
    for (let i = 0; i < spans.length; i++) {
      const s = spans[i];
      s.className = i < v.length ? (v[i] === target[i] ? 'ok' : 'bad') : i === v.length ? 'cur' : '';
    }
  }

  function wpmNow(v, ms) {
    let good = 0; for (let i = 0; i < v.length; i++) if (v[i] === target[i]) good++;
    return ms < 1000 ? 0 : Math.round(good / 5 / (ms / 60000));
  }
  const accNow = () => keys ? Math.round((keys - errs) / keys * 100) : 100;
  function stats() {
    const ms = t0 ? performance.now() - t0 : 0;
    elWpm.textContent = t0 ? wpmNow(prev, ms) : 0;
    elAcc.textContent = accNow();
  }

  function onInput() {
    if (done) { inp.value = target; return; }
    let v = norm(inp.value);
    if (v.length > target.length) v = v.slice(0, target.length);
    if (v !== inp.value) inp.value = v;
    if (!t0 && v.length) { t0 = performance.now(); timer = setInterval(stats, 250); panel.classList.add('on'); }
    if (v.length > prev.length && v.startsWith(prev)) {
      for (let i = prev.length; i < v.length; i++) { keys++; if (v[i] !== target[i]) errs++; }
      if (v[v.length - 1] === target[v.length - 1]) play('tick', { el: screen });
    }
    prev = v;
    paint(v); stats();
    if (v === target) finish();
  }

  function finish() {
    const ms = performance.now() - t0;
    stop(); done = true;
    const wpm = wpmNow(target, Math.max(ms, 1000)), acc = accNow(), isBest = wpm > best;
    if (isBest) { best = wpm; store.set('type-best', String(best)); cartBest('type', best); }
    elWpm.textContent = wpm; elAcc.textContent = acc; elBest.textContent = best;
    play(isBest ? 'on' : 'copy', { el: screen });
    q('.ac-big', msg).textContent = `${wpm} wpm`;
    q('.ac-small', msg).textContent = `${acc}% accuracy · ${(ms / 1000).toFixed(1)} s`;
    q('.ac-hand', msg).textContent = isBest ? 'new best!' : `best is ${best}`;
    msg.hidden = false;
    paint(target);
    say(live, `Done. ${wpm} words per minute, ${acc} percent accuracy. ${isBest ? 'New best.' : 'Best ' + best + '.'}`);
  }

  inp.addEventListener('input', onInput);
  inp.addEventListener('paste', e => e.preventDefault());
  inp.addEventListener('drop', e => e.preventDefault());
  inp.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); fresh(); say(live, 'New line.'); }
    else if (e.key === 'Enter') { e.preventDefault(); if (done) { fresh(); say(live, 'New line.'); } }
  });
  // keep the caret at the end: this is a race, not an editor
  const toEnd = () => { const n = inp.value.length; if (inp.selectionStart !== n || inp.selectionEnd !== n) { try { inp.setSelectionRange(n, n); } catch (e) {} } };
  inp.addEventListener('select', toEnd);
  inp.addEventListener('keyup', toEnd);
  inp.addEventListener('pointerup', toEnd);

  q('.t-new', panel).addEventListener('click', () => {
    fresh(); play('click', { el: screen }); say(live, 'New line.');
    if (!coarse || document.activeElement === inp) inp.focus({ preventScroll: true });
  });

  fresh();
  return { pause() {}, show() {}, focus() { inp.focus({ preventScroll: true }); } };
})();

/* ───────────── Whack-a-tomato ─────────────
   Nine holes, 30 seconds. Tomatoes pop up, stay a little shorter as the round goes on,
   and later on two can be up at once. Time only runs while the game runs, so pausing is free. */
const Whack = (() => {
  const panel = q('#ac-p-whack'), board = q('.ac-whack', panel), msg = q('.ac-msg', board);
  const go = q('.w-go', panel), live = q('.w-live', panel);
  const elScore = q('.w-score', panel), elTime = q('.w-time', panel), elBest = q('.w-best', panel);
  const cells = [...board.querySelectorAll('.ac-hole')];

  const ROUND = 30000;
  const ROWKEYS = 'qweasdzxc';
  let state = 'idle'; // idle | run | pause | over
  let g = 0, last = 0, raf = 0, nextAt = 0, hits = 0, lastHole = -1, endedAt = 0;
  let best = num('whack-best');
  let up = Array(9).fill(null); // { until, hit }

  const p = () => Math.min(1, g / ROUND);
  const upTime = () => (1150 - 620 * p()) * (0.85 + Math.random() * 0.3);
  const gap = () => (820 - 430 * p()) * (0.75 + Math.random() * 0.5);
  const maxUp = () => (p() > 0.4 ? 2 : 1);

  function down(i) {
    up[i] = null;
    cells[i].classList.remove('up', 'hit');
  }
  function clear() { for (let i = 0; i < 9; i++) down(i); }

  function pop() {
    const free = [];
    for (let i = 0; i < 9; i++) if (!up[i] && i !== lastHole) free.push(i);
    if (!free.length) return;
    const i = free[Math.random() * free.length | 0];
    lastHole = i;
    up[i] = { until: g + upTime(), hit: false };
    cells[i].classList.add('up');
  }

  function hud() {
    elScore.textContent = hits;
    elTime.textContent = Math.max(0, Math.ceil((ROUND - g) / 1000));
    elBest.textContent = best;
  }

  function ui() {
    const run = state === 'run';
    const b = { idle: ['play', 'Start game', 'start'], run: ['pause', 'Pause', 'pause'], pause: ['play', 'Resume', 'resume'], over: ['again', 'Play again', 'again'] }[state];
    setBtn(go, b[0], b[1], b[2]);
    board.classList.toggle('live', run);
    panel.classList.toggle('on', run);
    hud();
  }

  function start() {
    clear(); g = 0; hits = 0; lastHole = -1; nextAt = 500; state = 'run'; msg.hidden = true;
    play('on', { el: board });
    say(live, 'Round started. 30 seconds.');
    ui(); kick();
  }
  function pause(auto) {
    if (state !== 'run') return;
    state = 'pause';
    if (!auto) play('click', { el: board });
    fill(msg, 'Paused', coarse ? 'Tap Start or the screen to go on.' : 'Space or Start to go on.', '');
    say(live, `Paused. ${hits} hits.`);
    ui();
  }
  function resume() {
    state = 'run'; msg.hidden = true;
    play('click', { el: board });
    ui(); kick();
  }
  function end() {
    state = 'over'; endedAt = performance.now(); g = ROUND;
    clear();
    const isBest = hits > best;
    if (isBest) { best = hits; store.set('whack-best', String(best)); cartBest('whack', best); }
    play(isBest && hits > 0 ? 'on' : 'copy', { el: board });
    fill(msg, `${hits} ${hits === 1 ? 'hit' : 'hits'}`, `Time. ${coarse ? 'Tap to play again.' : 'Space to play again.'}`, isBest && hits > 0 ? 'new best!' : best ? `best is ${best}` : '');
    say(live, `Time. ${hits} hits. ${isBest && hits > 0 ? 'New best.' : 'Best ' + best + '.'}`);
    ui();
  }
  function toggle() {
    if (state === 'run') pause();
    else if (state === 'pause') resume();
    else if (state === 'idle' || performance.now() - endedAt > 700) start(); // don't restart from a stray tap right at the end
  }

  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0;
    if (state !== 'run') return;
    g += Math.min(100, now - last); last = now;
    for (let i = 0; i < 9; i++) if (up[i] && g >= up[i].until) down(i);
    if (g >= nextAt) {
      if (up.filter(Boolean).length < maxUp()) pop();
      nextAt = g + gap();
    }
    if (g >= ROUND) { end(); return; }
    hud();
    raf = requestAnimationFrame(loop);
  }

  function whack(i) {
    if (state !== 'run') { toggle(); return; }
    const t = up[i];
    if (!t || t.hit) return;
    t.hit = true; t.until = g + 260;
    cells[i].classList.add('hit');
    hits++; hud();
    play('pop', { el: cells[i] });
  }

  // touch and mouse: react on press, not on release, so it feels quick
  board.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    const cell = e.target.closest('.ac-hole');
    if (e.pointerType === 'mouse') { e.preventDefault(); board.focus({ preventScroll: true }); }
    if (cell && state === 'run') whack(+cell.dataset.i);
    else if (state !== 'run') toggle();
  });

  panel.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.target !== board) return;
    let i = -1;
    if (/^Numpad[1-9]$/.test(e.code)) { const n = +e.code.slice(6); i = (3 - Math.ceil(n / 3)) * 3 + (n - 1) % 3; } // numpad: 7 8 9 is the top row
    else if (/^[1-9]$/.test(e.key)) i = +e.key - 1;
    else if (ROWKEYS.includes(e.key.toLowerCase())) i = ROWKEYS.indexOf(e.key.toLowerCase());
    if (i >= 0) { e.preventDefault(); if (state === 'run') whack(i); return; }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); return; }
    if (e.key === 'Escape' && state === 'run') pause();
  });

  go.addEventListener('click', () => { toggle(); board.focus({ preventScroll: true }); });
  pauseOnLeave(panel, () => pause(true));

  fill(msg, 'Whack-a-tomato', coarse ? 'Tap Start or the screen to play.' : 'Click here, then Space to play.', best ? `best is ${best}` : '');
  ui();

  return { pause: () => pause(true), show() {}, focus() { board.focus({ preventScroll: true }); } };
})();

/* ───────────── Reaction ─────────────
   Wait for the screen to change colour, then hit it. Five tries, the average counts, lower is better. */
const Reaction = (() => {
  const panel = q('#ac-p-react'), screen = q('.ac-react', panel), msg = q('.ac-msg', screen);
  const go = q('.r-go', panel), live = q('.r-live', panel);
  const elTry = q('.r-try', panel), elBest = q('.r-best', panel);
  const TRIES = 5;

  let state = 'idle'; // idle | wait | go | between | done
  let tries = [], timer = 0, t0 = 0, doneAt = 0;
  let best = num('react-best');
  const tap = coarse ? 'Tap' : 'Space or click';

  function look(cls) {
    screen.classList.remove('wait', 'go', 'early');
    if (cls) screen.classList.add(cls);
  }
  function hud() {
    elTry.textContent = Math.min(TRIES, tries.length + (state === 'wait' || state === 'go' ? 1 : 0));
    elBest.textContent = best ? best + ' ms' : '-';
    const b = state === 'idle' ? ['play', 'Start', 'start'] : state === 'done' ? ['again', 'Go again', 'again'] : ['again', 'Start over', 'restart'];
    setBtn(go, b[0], b[1], b[2]);
    panel.classList.toggle('on', state === 'wait' || state === 'go');
  }

  function arm() {
    clearTimeout(timer);
    state = 'wait'; look('wait');
    fill(msg, 'Wait…', `try ${tries.length + 1} of ${TRIES}`, '');
    say(live, 'Wait.');
    timer = setTimeout(now, 1500 + Math.random() * 2500);
    hud();
  }
  function now() {
    state = 'go'; look('go');
    t0 = performance.now();
    requestAnimationFrame(() => { if (state === 'go') t0 = performance.now(); }); // count from the frame it shows up
    fill(msg, 'Now', '', '');
    say(live, 'Now.');
  }
  function begin() { tries = []; play('on', { el: screen }); arm(); }

  function hit() {
    if (state === 'idle') return begin();
    if (state === 'done') { if (performance.now() - doneAt > 700) begin(); return; }
    if (state === 'between') return arm();
    if (state === 'wait') {
      clearTimeout(timer);
      state = 'between'; look('early');
      play('boop', { el: screen });
      fill(msg, 'Too soon', `Wait for the colour. ${tap} to try again.`, '');
      say(live, 'Too soon. That try does not count.');
      hud(); return;
    }
    if (state === 'go') {
      const ms = Math.max(1, Math.round(performance.now() - t0));
      tries.push(ms);
      play('tick', { el: screen });
      if (tries.length >= TRIES) return finish();
      state = 'between'; look('');
      fill(msg, `${ms} ms`, `try ${tries.length} of ${TRIES} · ${tap.toLowerCase()} for the next one`, '');
      say(live, `${ms} milliseconds.`);
      hud();
    }
  }

  function finish() {
    const avg = Math.round(tries.reduce((a, b) => a + b, 0) / tries.length);
    const isBest = !best || avg < best;
    if (isBest) { best = avg; store.set('react-best', String(best)); cartBest('react', best); }
    state = 'done'; doneAt = performance.now(); look('');
    play(isBest ? 'on' : 'copy', { el: screen });
    fill(msg, `${avg} ms`, `average of ${tries.join(' · ')}`, isBest ? 'new best!' : `best is ${best} ms`);
    say(live, `Done. Average ${avg} milliseconds. ${isBest ? 'New best.' : 'Best ' + best + '.'}`);
    hud();
  }

  // stop a try in the middle (scrolled away, tab hidden, other game): it just doesn't count
  function pause() {
    if (state !== 'wait' && state !== 'go') return;
    clearTimeout(timer);
    state = 'between'; look('');
    fill(msg, 'Paused', `That try didn't count. ${tap} to go on.`, '');
    hud();
  }

  screen.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    if (e.pointerType === 'mouse') { e.preventDefault(); screen.focus({ preventScroll: true }); }
    hit();
  });
  panel.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target !== screen) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hit(); }
  });
  go.addEventListener('click', () => { clearTimeout(timer); state = 'idle'; begin(); screen.focus({ preventScroll: true }); });
  pauseOnLeave(panel, pause);

  fill(msg, 'Reaction', `${tap === 'Tap' ? 'Tap the screen' : 'Click here or press Space'} to start. ${TRIES} tries.`, best ? `best is ${best} ms` : '');
  hud();

  return { pause, show() {}, focus() { screen.focus({ preventScroll: true }); } };
})();

const GAMES = { snake: Snake, type: Type, whack: Whack, react: Reaction };
const pauseAll = () => { for (const k in GAMES) GAMES[k].pause(); };

/* ───────────── cartridges (tabs) ───────────── */
(() => {
  const tabs = [...root.querySelectorAll('.ac-cart')];
  function select(tab, fromUser) {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      q('#' + t.getAttribute('aria-controls')).hidden = !on;
      if (!on) GAMES[t.dataset.game].pause();
    }
    const game = GAMES[tab.dataset.game];
    game.show();
    if (fromUser) {
      play('land', { el: tab });
      if (!coarse) game.focus();
    }
  }
  for (const t of tabs) t.addEventListener('click', () => { if (t.getAttribute('aria-selected') !== 'true') select(t, true); });
  q('.ac-carts').addEventListener('keydown', e => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    let j = -1;
    if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = tabs.length - 1;
    if (j < 0) return;
    e.preventDefault(); tabs[j].focus(); select(tabs[j], false);
  });
})();

/* ───────────── stop when nobody is looking ───────────── */
if (window.IntersectionObserver) {
  new IntersectionObserver(([e]) => { if (!e.isIntersecting || e.intersectionRatio < 0.3) pauseAll(); }, { threshold: [0, 0.3] }).observe(con);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseAll(); });
addEventListener('blur', pauseAll);
})();
