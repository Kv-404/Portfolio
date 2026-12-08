/* KV — Arcade: four small games drawn in the page's pen style: Snake, Dot Dash, Type race and Reaction.
   Fills <div class="arcade" id="arcade">. Needs common.js (window.KV) loaded first.
   Keys are only taken while a game has focus, so the page scrolls as usual otherwise.
   Bests are saved in this browser only (snake-best, dash-best, type-best, react-best). */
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

/* what each cartridge shows under its name */
const BEST = {
  snake: ['snake-best', v => `best ${v}`],
  dash: ['dash-best', v => `best ${v}`],
  type: ['type-best', v => `best ${v} wpm`],
  react: ['react-best', v => `best ${v} ms`],
};
// game cards: a small pen drawing of each game, its name and your best
const ART = {
  snake: '<path class="ln" d="M8 30c6 0 6-10 12-10s6 10 12 10 6-10 12-10"/><circle class="hd" cx="46" cy="20" r="3.4"/><circle class="fd" cx="54" cy="31" r="2.4"/>',
  dash: '<path class="ln" d="M6 9h52v30H6zM18 9v10M46 39V29M6 24h10M48 24h10M24 24h16"/><circle class="fd" cx="12" cy="16" r="1.6"/><circle class="fd" cx="31" cy="16" r="1.6"/><circle class="fd" cx="52" cy="16" r="1.6"/><circle class="fd" cx="12" cy="32" r="1.6"/><circle class="fd" cx="31" cy="32" r="1.6"/><circle class="hd" cx="40" cy="32" r="3.2"/>',
  type: '<rect class="ln" x="6" y="12" width="52" height="26" rx="4"/><path class="ln" d="M12 19h4M20 19h4M28 19h4M36 19h4M44 19h4M52 19h1M14 26h4M22 26h4M30 26h4M38 26h4M46 26h4M20 32h24"/><path class="hd" d="M44 6l4 4"/>',
  react: '<circle class="ln" cx="32" cy="26" r="13"/><path class="ln" d="M32 26v-8M32 26l6 4M28 9h8M32 9v4"/><path class="fd" d="M47 13l4-3M49 19l5-1"/>',
};
const cart = (id, name, sel) => `<button class="ac-cart" type="button" role="tab" id="ac-t-${id}" aria-controls="ac-p-${id}" aria-selected="${sel}"${sel ? '' : ' tabindex="-1"'} data-game="${id}"><svg class="ac-art" viewBox="0 0 64 44" aria-hidden="true">${ART[id]}</svg><span class="ac-lbl">${name}</span><span class="ac-sr">, </span><small class="ac-cb mono"></small></button>`;
const hud = (name, score) => `<div class="ac-hud mono"><i class="ac-led"></i><span>${name}</span><span class="ac-score">${score}</span></div>`;
const msgBox = '<div class="ac-msg"><p class="ac-big"></p><p class="ac-small mono"></p><p class="ac-hand"></p></div>';
const aBtn = (cls, label, icon, text) => `<div class="ac-ab"><button class="ac-btn ${cls}" type="button" aria-label="${label}">${icon}</button><span class="ac-btn-l mono" aria-hidden="true">${text}</span></div>`;

root.innerHTML = `
  <div class="ac-carts" role="tablist" aria-label="Pick a game">
    ${cart('snake', 'Snake', true)}${cart('dash', 'Dot Dash', false)}${cart('type', 'Type race', false)}${cart('react', 'Reaction', false)}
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
        ${coarse ? `<div class="ac-pad" role="group" aria-label="Direction pad">
          <i class="ac-pad-c" aria-hidden="true"></i>
          <button class="ac-dir u" type="button" data-dir="up" aria-label="Up">${ICON.arrow}</button>
          <button class="ac-dir l" type="button" data-dir="left" aria-label="Left">${ICON.arrow}</button>
          <button class="ac-dir r" type="button" data-dir="right" aria-label="Right">${ICON.arrow}</button>
          <button class="ac-dir d" type="button" data-dir="down" aria-label="Down">${ICON.arrow}</button>
        </div>` : '<p class="ac-tip">eat the dots. tomatoes are worth more.</p>'}
        ${aBtn('s-go', 'Start game', ICON.play, 'start')}
      </div>
      <p class="ac-help" id="ac-snake-help">${coarse ? 'Swipe on the screen or use the pad. Tap Start to pause.' : 'Arrow keys or WASD to steer. Space to start or pause.'}</p>
      <p class="ac-sr s-live" aria-live="polite"></p>
    </div>

    <div class="ac-panel" role="tabpanel" id="ac-p-dash" aria-labelledby="ac-t-dash" hidden>
      <div class="ac-bezel">
        ${hud('dot dash', 'score <b class="d-score">0</b> · lives <b class="d-lives">3</b> · best <b class="d-best">0</b>')}
        <div class="ac-screen ac-board ac-dash" tabindex="0" role="application" aria-roledescription="game" aria-label="Dot Dash maze" aria-describedby="ac-dash-help">
          <canvas aria-hidden="true"></canvas>
          ${msgBox}
        </div>
      </div>
      <div class="ac-ctrls">
        ${coarse ? `<div class="ac-pad" role="group" aria-label="Direction pad">
          <i class="ac-pad-c" aria-hidden="true"></i>
          <button class="ac-dir u" type="button" data-dir="up" aria-label="Up">${ICON.arrow}</button>
          <button class="ac-dir l" type="button" data-dir="left" aria-label="Left">${ICON.arrow}</button>
          <button class="ac-dir r" type="button" data-dir="right" aria-label="Right">${ICON.arrow}</button>
          <button class="ac-dir d" type="button" data-dir="down" aria-label="Down">${ICON.arrow}</button>
        </div>` : '<p class="ac-tip">coffee turns them blue. catch them then.</p>'}
        ${aBtn('d-go', 'Start game', ICON.play, 'start')}
      </div>
      <p class="ac-help" id="ac-dash-help">${coarse ? 'Swipe on the maze or use the pad. Eat every dot, coffee makes them run, three lives.' : 'Arrow keys or WASD to move. Eat every dot and dodge the tomato, Claude, the bug and the pigeon. Coffee makes them run. The side tunnel wraps around. Three lives. Space to start or pause.'}</p>
      <p class="ac-sr d-live" aria-live="polite"></p>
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
   A plain rounded box drawn as one path and passed through the page's #penf wobble filter. */
(() => {
  const svg = q('.ac-ink'), path = q('path', svg);
  function draw() {
    const w = con.offsetWidth, h = con.offsetHeight;
    if (!w || !h) return;
    const p = 1.5, r = 16, R = r;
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

    // the snake: one thick pen line from tail to head (split where it would jump)
    const dead = state === 'over' && why.indexOf('win') < 0, n = snake.length;
    cx.lineCap = 'round'; cx.lineJoin = 'round';
    cx.strokeStyle = dead ? C.dead : C.body; cx.lineWidth = cell * 0.62;
    cx.beginPath();
    for (let i = n - 1; i >= 0; i--) {
      const s = snake[i], p = snake[i + 1];
      if (i === n - 1 || Math.abs(s.x - p.x) + Math.abs(s.y - p.y) > 1) cx.moveTo(mid(s.x), mid(s.y));
      cx.lineTo(mid(s.x) + (i === n - 1 && n === 1 ? 0.01 : 0), mid(s.y));
    }
    cx.stroke();
    if (n) { cx.fillStyle = dead ? C.dead : C.head; cx.beginPath(); dot(mid(snake[0].x), mid(snake[0].y), cell * 0.44); cx.fill(); }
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

/* ───────────── Dot Dash ─────────────
   A maze of dots. You are the site's dot critter. Four of the cast chase you, each in its own way:
   the tomato comes straight at you, Claude cuts you off ahead, the bug closes in from the other
   side, the pigeon loses interest when it gets close. They take turns going off to their corners,
   then come back. Coffee turns them blue and slow: catch them and they run home as just eyes.
   They wait in the box in the middle and come out one by one. The side tunnel wraps around. */
const Dash = (() => {
  const panel = q('#ac-p-dash'), board = q('.ac-dash', panel), cv = q('canvas', board), cx = cv.getContext('2d');
  const msg = q('.ac-msg', board);
  const go = q('.d-go', panel), live = q('.d-live', panel);
  const elScore = q('.d-score', panel), elLives = q('.d-lives', panel), elBest = q('.d-best', panel);

  // # wall · . dot · o coffee · space: path, no dot · = door of the box · H inside the box · P you
  const MAZE = [
    '#####################',
    '#o........#........o#',
    '#.###.###.#.###.###.#',
    '#...................#',
    '#.###.#.#####.#.###.#',
    '#.....#...#...#.....#',
    '#####.         .#####',
    '#####. ###=### .#####',
    '...... #HHHHH# ......',
    '#####. ####### .#####',
    '#####.    P    .#####',
    '#.........#.........#',
    '#.###.###.#.###.###.#',
    '#o.................o#',
    '#####################',
  ];
  const COLS = MAZE[0].length, ROWS = MAZE.length;
  const DIRS = { up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0] };   // this order breaks ties
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
  const CRIT = ['...xxxxx...', '..xxxxxxx..', '.xxxxxxxxx.', '.xx.xxx.xx.', 'xxx.xxx.xxx', 'xxxxxxxxxxx', 'xxxxxxxxxxx', 'x.x.x.x.x.x', '.x.x.x.x.x.'];
  const cellAt = (x, y) => (y < 0 || y >= ROWS) ? '#' : MAZE[y][((x % COLS) + COLS) % COLS];
  const DOOR = { x: 10, y: 7 }, OUT = { x: 10, y: 6 }, BOX = { x: 10, y: 8 };
  let home = { x: 10, y: 10 };
  MAZE.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'P') home = { x, y }; }));

  // the four chasers: where they start, their corner, how they hunt
  const CAST = [
    { kind: 'tomato', start: { x: 10, y: 6 }, corner: [COLS - 2, -2], wait: 0 },
    { kind: 'claude', start: { x: 10, y: 8 }, corner: [1, -2], wait: 1.5 },
    { kind: 'bug', start: { x: 9, y: 8 }, corner: [COLS - 1, ROWS + 1], wait: 6 },
    { kind: 'pigeon', start: { x: 11, y: 8 }, corner: [0, ROWS + 1], wait: 11 },
  ];
  const WAVES = [7, 20, 7, 20, 5, 20, 5, Infinity];   // scatter, chase, scatter, chase … seconds

  let state = 'idle'; // idle | run | pause | over
  let dots, me, mobs, score = 0, lives = 3, level = 1, fright = 0, combo = 0, clock = 0, wave = 0, waveT = 0, ready = 0, best = num('dash-best');
  let W = 0, H = 0, cell = 0, raf = 0, last = 0, C = {};

  function colours() {
    const cs = getComputedStyle(root), g = (n, f) => cs.getPropertyValue(n).trim() || f;
    C = { bg: g('--ac-screen', '#080808'), wall: g('--ac-pen', 'rgba(201,201,210,.45)'), dot: g('--ac-acc', '#ffb347'), door: g('--pink', '#ff6fb5'),
      me: g('--critter', '#f4f1ea'), tomato: '#e5402f', leaf: '#4caf50', ink: '#2a120c', claude: '#d97757', bug: g('--green', '#3ddc97'),
      pigeon: '#9aa3b0', neck: '#5fae8f', blue: g('--sea', '#6f9fff'), hand: g('--hand', '#c9c9d2') };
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

  // ---- the world ----
  const mover = (x, y, speed) => ({ x, y, dir: null, want: null, p: 0, speed });
  function fresh() { dots = MAZE.map(r => [...r].map(c => c === '.' ? 1 : c === 'o' ? 2 : 0)); }
  function place() {
    const k = 1 + Math.min(6, level - 1) * 0.06;
    me = mover(home.x, home.y, 7 * k);
    mobs = CAST.map((c, i) => ({ ...mover(c.start.x, c.start.y, 6.3 * k), i, kind: c.kind, corner: c.corner,
      mode: i === 0 ? 'out' : 'box', wait: c.wait, base: 6.3 * k, dir: i === 0 ? 'left' : null }));
    fright = 0; combo = 0; ready = 1.4; wave = 0; waveT = 0;
  }
  function reset() { score = 0; lives = 3; level = 1; clock = 0; fresh(); place(); }
  const left = () => dots.reduce((a, r) => a + r.reduce((b, v) => b + (v ? 1 : 0), 0), 0);
  const scatter = () => WAVES[wave] !== Infinity && wave % 2 === 0;

  // who may walk where: you never enter the box; chasers use the door only going out, or home as eyes
  function open(m, x, y, d) {
    const c = cellAt(x + DIRS[d][0], y + DIRS[d][1]);
    if (c === '#') return false;
    if (!m.mode) return c !== '=' && c !== 'H';
    if (c === '=' || c === 'H') return m.mode === 'eyes' || m.mode === 'leave';
    return true;
  }
  const pos = m => m.dir ? [m.x + DIRS[m.dir][0] * m.p, m.y + DIRS[m.dir][1] * m.p] : [m.x, m.y];

  function advance(m, dt, arrive) {
    if (!m.dir) { arrive(m); if (!m.dir) return; }
    const inTunnel = m.y === 8 && (m.x < 5 || m.x > 15);
    m.p += m.speed * (m.mode && inTunnel ? 0.55 : 1) * dt;
    while (m.p >= 1 && m.dir) {
      m.x = ((m.x + DIRS[m.dir][0]) % COLS + COLS) % COLS; m.y += DIRS[m.dir][1]; m.p -= 1;
      arrive(m);
      if (!m.dir) m.p = 0;
    }
  }

  function meArrive(m) {
    const v = dots[m.y][m.x];
    if (v) {
      dots[m.y][m.x] = 0;
      if (v === 2) {
        score += 5; combo = 0; fright = Math.max(2, 7 - (level - 1));
        for (const g of mobs) if (g.mode === 'roam') { g.scared = true; if (g.dir) { g.dir = OPP[g.dir]; g.p = 1 - g.p; g.x -= DIRS[g.dir][0]; g.y -= DIRS[g.dir][1]; } }
        play('on', { el: board }); say(live, 'Coffee. They are scared.');
      } else { score += 1; if (score % 4 === 0) play('note', { i: score % 11, v: 0.018, el: board }); }
      if (!left()) return clear();
    }
    if (m.want && open(m, m.x, m.y, m.want)) m.dir = m.want;
    else if (m.dir && !open(m, m.x, m.y, m.dir)) m.dir = null;
  }

  // where each one is heading right now
  function target(g) {
    if (g.mode === 'eyes') return [DOOR.x, DOOR.y];
    if (g.mode === 'leave') return [OUT.x, OUT.y];
    if (scatter()) return g.corner;
    const [px, py] = pos(me), v = DIRS[me.dir || me.want || 'left'];
    if (g.kind === 'tomato') return [px, py];
    if (g.kind === 'claude') return [px + v[0] * 4, py + v[1] * 4];
    if (g.kind === 'bug') {                                   // from the tomato, through a point 2 ahead of you, and as far again
      const t = mobs[0], [tx, ty] = pos(t), ax = px + v[0] * 2, ay = py + v[1] * 2;
      return [ax * 2 - tx, ay * 2 - ty];
    }
    return Math.hypot(g.x - px, g.y - py) > 8 ? [px, py] : g.corner;   // pigeon: bold from far, shy up close
  }
  function mobArrive(g) {
    // eyes back at the door: drop into the box, then come out again
    if (g.mode === 'eyes' && g.x === DOOR.x && g.y === DOOR.y) { g.dir = 'down'; return; }
    if (g.mode === 'eyes' && g.x === BOX.x && g.y === BOX.y) { g.mode = 'leave'; g.scared = false; g.speed = g.base; g.dir = 'up'; return; }
    if (g.mode === 'leave' && g.x === OUT.x && g.y === OUT.y) { g.mode = 'roam'; g.dir = Math.random() < 0.5 ? 'left' : 'right'; }
    if (g.mode === 'leave' && g.x !== BOX.x && g.y === BOX.y) { g.dir = g.x < BOX.x ? 'right' : 'left'; return; }
    if (g.mode === 'leave' && g.x === BOX.x && g.y > OUT.y) { g.dir = 'up'; return; }
    let ways = Object.keys(DIRS).filter(d => open(g, g.x, g.y, d) && d !== OPP[g.dir]);
    if (!ways.length) ways = Object.keys(DIRS).filter(d => open(g, g.x, g.y, d));
    if (!ways.length) { g.dir = null; return; }
    if (g.scared && g.mode === 'roam') { g.dir = ways[Math.random() * ways.length | 0]; return; }
    const [tx, ty] = target(g);
    let bestD = Infinity, pick = ways[0];
    for (const d of ways) {
      const dd = (g.x + DIRS[d][0] - tx) ** 2 + (g.y + DIRS[d][1] - ty) ** 2;
      if (dd < bestD) { bestD = dd; pick = d; }
    }
    g.dir = pick;
  }

  function step(dt) {
    clock += dt;
    if (ready > 0) { ready -= dt; return; }
    if (fright > 0) { fright -= dt; if (fright <= 0) for (const g of mobs) g.scared = false; }
    else if ((waveT += dt) > WAVES[wave]) {                 // scatter ↔ chase: everyone turns around
      waveT = 0; wave = Math.min(WAVES.length - 1, wave + 1);
      for (const g of mobs) if (g.mode === 'roam' && g.dir) { g.dir = OPP[g.dir]; g.p = 1 - g.p; g.x -= DIRS[g.dir][0]; g.y -= DIRS[g.dir][1]; }
    }
    advance(me, dt, meArrive);
    if (state !== 'run') return;
    for (const g of mobs) {
      if (g.mode === 'box') {                                 // waiting its turn, bobbing in the box
        g.wait -= dt;
        if (g.wait <= 0) { g.mode = 'leave'; g.dir = g.x === BOX.x ? 'up' : (g.x < BOX.x ? 'right' : 'left'); g.p = 0; }
        continue;
      }
      if (g.mode === 'out') g.mode = 'roam';
      g.speed = g.mode === 'eyes' ? g.base * 2.1 : g.scared ? g.base * 0.55 : g.base;
      advance(g, dt, mobArrive);
    }
    const [mx, my] = pos(me);
    for (const g of mobs) {
      if (g.mode !== 'roam') continue;
      const [gx, gy] = pos(g);
      if (Math.hypot(gx - mx, gy - my) > 0.6) continue;
      if (g.scared) {
        combo++; const pts = 10 * 2 ** (combo - 1); score += pts;
        g.mode = 'eyes'; g.scared = false;
        play('giggle', { el: board }); say(live, `Caught the ${g.kind}. ${pts} points.`);
      } else return hit(g);
    }
    elScore.textContent = score;
  }
  function hit(g) {
    lives--; elLives.textContent = lives;
    play('splash', { k: 0.8, el: board }); shake();
    if (lives <= 0) return end(g);
    say(live, `The ${g.kind} got you. ${lives} ${lives === 1 ? 'life' : 'lives'} left.`);
    place();
  }
  function clear() {
    level++; score += 50;
    play('on', { el: board }); say(live, `Board clear. Level ${level}.`);
    fresh(); place();
  }
  function end(g) {
    state = 'over';
    const isBest = score > best;
    if (isBest) { best = score; store.set('dash-best', String(best)); cartBest('dash', best); }
    if (isBest && score > 0) setTimeout(() => play('copy', { el: board }), 260);
    fill(msg, `${score} ${score === 1 ? 'point' : 'points'}`, `The ${g ? g.kind : 'cast'} got you on level ${level}. ${coarse ? 'Tap to play again.' : 'Space to play again.'}`, isBest && score > 0 ? 'new best!' : best ? `best is ${best}` : '');
    say(live, `Game over. Score ${score}. ${isBest && score > 0 ? 'New best.' : 'Best ' + best + '.'}`);
    ui();
  }
  function ui() {
    const run = state === 'run';
    const b = { idle: ['play', 'Start game', 'start'], run: ['pause', 'Pause', 'pause'], pause: ['play', 'Resume', 'resume'], over: ['again', 'Play again', 'again'] }[state];
    setBtn(go, b[0], b[1], b[2]);
    board.classList.toggle('live', run);
    panel.classList.toggle('on', run);
    elScore.textContent = score; elLives.textContent = lives; elBest.textContent = best;
  }
  function start() { reset(); state = 'run'; msg.hidden = true; play('on', { el: board }); say(live, 'Game started.'); ui(); kick(); }
  function pause(auto) {
    if (state !== 'run') return;
    state = 'pause';
    if (!auto) play('click', { el: board });
    fill(msg, 'Paused', coarse ? 'Tap Start or the screen to go on.' : 'Space or Start to go on.', '');
    say(live, `Paused. Score ${score}.`);
    ui(); draw();
  }
  function resume() { state = 'run'; msg.hidden = true; play('click', { el: board }); ui(); kick(); }
  function toggle() { if (state === 'run') pause(); else if (state === 'pause') resume(); else start(); }
  function turn(d) {
    if (!me) return; me.want = d;
    if (me.dir && d === OPP[me.dir]) { me.x = ((me.x + DIRS[me.dir][0]) % COLS + COLS) % COLS; me.y += DIRS[me.dir][1]; me.p = 1 - me.p; me.dir = d; }
  }

  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function loop(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (state === 'run') step(dt);
    draw();
    if (state === 'run') raf = requestAnimationFrame(loop);
  }

  // ---- drawing ----
  function dot(x, y, r) { cx.moveTo(x + r, y); cx.arc(x, y, r, 0, Math.PI * 2); }
  const mid = i => (i + 0.5) * cell;
  // walls: a pen line along every side of a wall that faces a path, a little in from the edge
  function walls() {
    const path = (x, y) => y >= 0 && y < ROWS && cellAt(x, y) !== '#';
    const i = cell * 0.28;
    cx.strokeStyle = C.wall; cx.lineWidth = Math.max(1.6, cell * 0.12); cx.lineCap = 'round'; cx.beginPath();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (cellAt(x, y) !== '#') continue;
      const X = x * cell, Y = y * cell, c = cell;
      if (path(x, y - 1)) { cx.moveTo(X + (path(x - 1, y) ? i : 0), Y + i); cx.lineTo(X + c - (path(x + 1, y) ? i : 0), Y + i); }
      if (path(x, y + 1)) { cx.moveTo(X + (path(x - 1, y) ? i : 0), Y + c - i); cx.lineTo(X + c - (path(x + 1, y) ? i : 0), Y + c - i); }
      if (path(x - 1, y)) { cx.moveTo(X + i, Y + (path(x, y - 1) ? i : 0)); cx.lineTo(X + i, Y + c - (path(x, y + 1) ? i : 0)); }
      if (path(x + 1, y)) { cx.moveTo(X + c - i, Y + (path(x, y - 1) ? i : 0)); cx.lineTo(X + c - i, Y + c - (path(x, y + 1) ? i : 0)); }
      // inside corners: a wall touching a path only diagonally gets a short corner
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        if (!path(x + dx, y + dy) || path(x + dx, y) || path(x, y + dy)) continue;
        const cxp = dx < 0 ? X + i : X + c - i, cyp = dy < 0 ? Y + i : Y + c - i;
        cx.moveTo(cxp, dy < 0 ? Y : Y + c); cx.lineTo(cxp, cyp); cx.lineTo(dx < 0 ? X : X + c, cyp);
      }
    }
    cx.stroke();
    cx.strokeStyle = C.door; cx.lineWidth = Math.max(1.5, cell * 0.1); cx.beginPath();
    cx.moveTo(DOOR.x * cell + 2, mid(DOOR.y)); cx.lineTo((DOOR.x + 1) * cell - 2, mid(DOOR.y)); cx.stroke();
  }
  function cup(x, y, s, t) {
    cx.save(); cx.translate(x, y); cx.scale(s, s);
    cx.fillStyle = '#fffdf6'; cx.strokeStyle = C.ink; cx.lineWidth = 0.09;
    cx.beginPath(); cx.moveTo(-0.32, -0.12); cx.lineTo(0.32, -0.12); cx.lineTo(0.25, 0.34); cx.lineTo(-0.25, 0.34); cx.closePath(); cx.fill(); cx.stroke();
    cx.beginPath(); cx.arc(0.36, 0.08, 0.11, -1.4, 1.4); cx.stroke();
    cx.strokeStyle = C.dot; cx.lineWidth = 0.07; cx.beginPath();
    const w = Math.sin(t * 5) * 0.05;
    cx.moveTo(-0.1, -0.22); cx.quadraticCurveTo(-0.18 + w, -0.36, -0.1, -0.48);
    cx.moveTo(0.1, -0.22); cx.quadraticCurveTo(0.02 - w, -0.36, 0.1, -0.48); cx.stroke();
    cx.restore();
  }
  function critter(x, y, s) {
    const u = s / 11;
    cx.fillStyle = C.me; cx.beginPath();
    CRIT.forEach((r, j) => [...r].forEach((c, i) => { if (c === 'x') dot(x + (i - 5) * u, y + (j - 4) * u, u * 0.42); }));
    cx.fill();
  }
  // a pair of pill eyes; when "eyes" they float alone and look where they go
  function eyes(dx, dir, white) {
    const v = DIRS[dir || 'left'];
    if (white) {
      cx.fillStyle = '#fff';
      for (const ex of [-0.14, 0.14]) { cx.beginPath(); cx.ellipse(dx + ex, -0.02, 0.1, 0.13, 0, 0, Math.PI * 2); cx.fill(); }
      cx.fillStyle = '#1d3a8a';
      for (const ex of [-0.14, 0.14]) { cx.beginPath(); cx.arc(dx + ex + v[0] * 0.045, -0.02 + v[1] * 0.05, 0.055, 0, Math.PI * 2); cx.fill(); }
      return;
    }
    cx.fillStyle = C.ink;
    for (const ex of [-0.13, 0.13]) cx.fillRect(dx + ex - 0.035 + v[0] * 0.03, -0.1 + v[1] * 0.03, 0.07, 0.16);
  }
  function mob(g, t) {
    const [gx, gy] = pos(g), x = mid(gx), y = mid(gy) + (g.mode === 'box' ? Math.sin(t * 5 + g.i) * cell * 0.12 : 0);
    const s = cell * 0.95;
    cx.save(); cx.translate(x, y); cx.scale(s, s);
    if (g.mode === 'eyes') { eyes(0, g.dir, true); cx.restore(); return; }
    const flash = g.scared && fright < 1.8 && Math.floor(clock * 6) % 2;
    const scaredCol = flash ? C.hand : C.blue;
    const col = k => (g.scared ? scaredCol : C[k]);
    const face = g.dir === 'right' ? 1 : g.dir === 'left' ? -1 : 1;
    cx.strokeStyle = C.ink; cx.lineWidth = 0.08; cx.lineCap = 'round'; cx.lineJoin = 'round';
    if (g.kind === 'tomato') {
      cx.fillStyle = col('tomato'); cx.beginPath(); cx.ellipse(0, 0.06, 0.42, 0.37, 0, 0, Math.PI * 2); cx.fill(); cx.stroke();
      cx.fillStyle = C.leaf; cx.beginPath(); cx.moveTo(0, -0.28); cx.lineTo(-0.2, -0.4); cx.lineTo(-0.05, -0.33); cx.lineTo(0, -0.48); cx.lineTo(0.05, -0.33); cx.lineTo(0.2, -0.4); cx.closePath(); cx.fill();
    } else if (g.kind === 'claude') {
      cx.beginPath(); for (const lx of [-0.24, -0.08, 0.08, 0.24]) { cx.moveTo(lx, 0.2); cx.lineTo(lx, 0.38); } cx.stroke();
      cx.fillStyle = col('claude'); cx.beginPath(); cx.roundRect(-0.38, -0.3, 0.76, 0.52, 0.06); cx.fill(); cx.stroke();
      cx.beginPath(); cx.roundRect(-0.5, -0.08, 0.12, 0.12, 0.03); cx.roundRect(0.38, -0.08, 0.12, 0.12, 0.03); cx.fill(); cx.stroke();
    } else if (g.kind === 'bug') {
      cx.beginPath(); for (const lx of [-0.2, 0, 0.2]) { cx.moveTo(lx, 0.2); cx.lineTo(lx + 0.06, 0.38); } cx.stroke();
      cx.beginPath(); cx.moveTo(face * 0.28, -0.22); cx.quadraticCurveTo(face * 0.36, -0.44, face * 0.5, -0.46); cx.stroke();
      cx.fillStyle = col('bug'); cx.beginPath(); cx.ellipse(-face * 0.06, 0.04, 0.36, 0.3, 0, Math.PI, 0); cx.lineTo(0.3, 0.22); cx.lineTo(-0.42, 0.22); cx.closePath(); cx.fill(); cx.stroke();
      cx.beginPath(); cx.moveTo(-face * 0.06, -0.26); cx.lineTo(-face * 0.06, 0.22); cx.stroke();
      cx.fillStyle = g.scared ? scaredCol : '#2f3440'; cx.beginPath(); cx.arc(face * 0.32, 0.04, 0.17, 0, Math.PI * 2); cx.fill(); cx.stroke();
    } else {
      cx.strokeStyle = '#c4504a'; cx.beginPath(); cx.moveTo(-0.06, 0.2); cx.lineTo(-0.06, 0.4); cx.moveTo(0.1, 0.2); cx.lineTo(0.1, 0.4); cx.stroke();
      cx.strokeStyle = C.ink;
      cx.fillStyle = col('pigeon'); cx.beginPath(); cx.ellipse(-face * 0.06, 0.06, 0.38, 0.24, 0, 0, Math.PI * 2); cx.fill(); cx.stroke();
      cx.beginPath(); cx.arc(face * 0.26, -0.2, 0.17, 0, Math.PI * 2); cx.fill(); cx.stroke();
      cx.fillStyle = '#c9a3a0'; cx.beginPath(); cx.moveTo(face * 0.42, -0.22); cx.lineTo(face * 0.56, -0.18); cx.lineTo(face * 0.42, -0.13); cx.closePath(); cx.fill();
      if (!g.scared) { cx.strokeStyle = C.neck; cx.lineWidth = 0.07; cx.beginPath(); cx.moveTo(face * 0.12, -0.08); cx.lineTo(face * 0.28, 0); cx.stroke(); }
    }
    if (g.scared) {
      cx.strokeStyle = C.ink; cx.lineWidth = 0.06; cx.beginPath();
      cx.moveTo(-0.2, 0.17); cx.lineTo(-0.1, 0.11); cx.lineTo(0, 0.17); cx.lineTo(0.1, 0.11); cx.lineTo(0.2, 0.17); cx.stroke();
      cx.fillStyle = C.ink; cx.beginPath(); dot(-0.12, -0.03, 0.045); dot(0.12, -0.03, 0.045); cx.fill();
    } else eyes(g.kind === 'pigeon' ? face * 0.26 : g.kind === 'bug' ? face * 0.32 : 0, g.dir, false);
    cx.restore();
  }

  function draw() {
    if (!cell || !dots) return;
    const t = performance.now() / 1000;
    cx.fillStyle = C.bg; cx.fillRect(0, 0, W, H);
    walls();
    cx.fillStyle = C.dot; cx.beginPath();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (dots[y][x] === 1) dot(mid(x), mid(y), Math.max(1.2, cell * 0.09));
    cx.fill();
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (dots[y][x] === 2 && (Math.sin(t * 4) > -0.6 || state !== 'run')) cup(mid(x), mid(y), cell * 0.95, t);
    for (const g of mobs) mob(g, t);
    const [x, y] = pos(me);
    const hop = me.dir && state === 'run' ? Math.abs(Math.sin(t * 14)) * cell * 0.06 : 0;
    critter(mid(x), mid(y) - hop, cell * 0.9);
    if (ready > 0 && state === 'run') {
      cx.fillStyle = C.dot; cx.font = `700 ${cell * 1.1}px Caveat, cursive`; cx.textAlign = 'center';
      cx.fillText('ready?', W / 2, mid(BOX.y + 2) + cell * 0.35);
    }
  }

  // ---- input (same as Snake) ----
  panel.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
    const d = KEYS[e.key];
    if (d && state === 'run') { e.preventDefault(); turn(d); return; }
    if ((e.key === ' ' || e.key === 'Enter') && e.target === board) { e.preventDefault(); toggle(); return; }
    if (e.key === 'Escape' && state === 'run') pause();
  });
  go.addEventListener('click', () => { toggle(); board.focus({ preventScroll: true }); });
  for (const b of panel.querySelectorAll('.ac-dir')) {
    const press = () => {
      if (!panel.contains(document.activeElement)) board.focus({ preventScroll: true });
      if (state === 'pause') resume(); else if (state !== 'run') start();
      turn(b.dataset.dir);
    };
    b.addEventListener('pointerdown', e => { e.preventDefault(); press(); b.classList.add('down'); });
    b.addEventListener('mousedown', e => e.preventDefault());
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, () => b.classList.remove('down'));
    b.addEventListener('click', e => { if (e.detail === 0) press(); });
  }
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
  fill(msg, 'Dot Dash', coarse ? 'Tap Start or the screen to play.' : 'Click here, then Space to play.', best ? `best is ${best}` : 'eat every dot. coffee = revenge.');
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

const GAMES = { snake: Snake, dash: Dash, type: Type, react: Reaction };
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
