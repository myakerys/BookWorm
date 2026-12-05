// Bookworm board: snakes & ladders, in two modes.
// Prize board (game.html?c=…&t=…): one roll per bookmark ordered; the server rolls the dice and keeps
//   the board (see supabase/game.sql). Reaching 30 wins a free-bookmark code.
// Play for fun (game.html, or &mode=fun): anyone can play, unlimited rolls in the browser, no prizes.
import { api, friendlyError, loadCatalog } from '../api.js?v=202612051319';
import { $, esc, renderChrome, params, WORM, setGameRolls, myGameLink } from '../ui.js?v=202612051319';
import { lang } from '../i18n.js?v=202612051319';
import { SEED } from '../seed.js?v=202612051319';

renderChrome('track', SEED.settings);
loadCatalog().then(c => renderChrome('track', c.settings)).catch(() => {});
const page = $('#page');
const q = params();
const code = q.get('c'), token = q.get('t');
const orderQs = code && token ? `c=${encodeURIComponent(code)}&t=${encodeURIComponent(token)}` : '';
const mode = orderQs && q.get('mode') !== 'fun' ? 'prize' : 'fun';
const orderLink = `order.html?${orderQs}`;
const funHref = orderQs ? `game.html?${orderQs}&mode=fun` : 'game.html';
let prizeHref = orderQs ? `game.html?${orderQs}` : null;   // found later from this phone's orders, if any
const IMG = 'assets/img/game/';
const PINK = IMG + 'pink-head.png?v=4', GREEN = IMG + 'green-head.png?v=3', MOLEHILL = IMG + 'molehill.png';
// The just-for-fun board copies the prize board's rules. Keep these the same as supabase/game.sql
// (game_jump, game_worm, game_step).
const BOARD = { 2: 13, 6: 17, 19: 28 };   // ladders
const CHASE = 8;                          // Mean Green sends you back this many squares
const FUN_KEY = 'bw_fun_pos';
const isFoot = n => BOARD[n] > n;
// Mean Green lurks 1–6 squares ahead of you, never on a ladder foot or on 30
const funWorm = p => { if (p >= 29) return null; const c = Math.min(p + 1 + Math.floor(Math.random() * 6), 29); return isFoot(c) ? c + 1 : c; };
const stepTo = (land, worm) => {
  if (land >= 30) return 30;
  if (land === worm) { const t = Math.max(land - CHASE, 1); return isFoot(t) ? t - 1 : t; }
  return BOARD[land] ?? land;
};

const stop = msg => {
  page.innerHTML = `<div class="empty"><img src="${WORM}" alt=""><h2>Hmm.</h2><p>${esc(msg)}</p>
    <a class="btn" href="order.html">My orders</a> <a class="btn ghost" href="game.html">Play for fun</a></div>`;
  throw new Error('stop');
};
let st;
if (mode === 'prize') { try { st = await api.getGame(code, token); } catch (e) { stop(friendlyError(e)); } }
else {
  const p = Math.min(Math.max(+localStorage.getItem(FUN_KEY) || 1, 1), 29);
  st = { position: p, worm: funWorm(p), rolls_left: Infinity, prizes: [], jumps: BOARD, order_cancelled: false };
}

// just-for-fun dice, rolled in the browser
function funRoll() {
  const roll = 1 + Math.floor(Math.random() * 6), from = st.position, landed = Math.min(from + roll, 30), worm = st.worm;
  const to = stepTo(landed, worm), won = to >= 30, next = won ? 1 : to;
  try { localStorage.setItem(FUN_KEY, next); } catch { /* private mode */ }
  return { roll, from, landed, to, won, prize: null, worm_was: worm, caught: landed < 30 && landed === worm, state: { position: next, worm: funWorm(next) } };
}
const rollDice = mode === 'prize' ? () => api.rollDice(code, token) : async () => funRoll();

/* ---------- messages (picked at random, in the visitor's language) ---------- */
// The green worm's name. To rename him, change it here and in the "How to play" line in i18n.js.
const BADDIE = 'Mean Green';
const LINES = {
  start: { en: [`Tap the button to throw the dice. Watch out for ${BADDIE}!`], id: [`Tekan tombolnya untuk lempar dadu. Awas ${BADDIE}!`] },
  where: { en: [`${BADDIE} is lurking on square {w}.`], id: [`${BADDIE} mengintai di kotak {w}.`] },
  lurk: {
    en: [`${BADDIE} slithers over to square {w}…`, `${BADDIE} is sneaking after you. Now he’s on square {w}!`,
      `Psst… ${BADDIE} just moved to square {w}.`, `${BADDIE} wiggles to square {w}. Don’t land there!`],
    id: [`${BADDIE} merayap ke kotak {w}…`, `${BADDIE} diam-diam mengikutimu. Sekarang dia di kotak {w}!`,
      `Psst… ${BADDIE} baru pindah ke kotak {w}.`, `${BADDIE} menggeliat ke kotak {w}. Jangan mendarat di situ!`],
  },
  roll: {
    en: ['You rolled a {n}!', 'A {n}! Wiggle wiggle…', '{n}! Off you go.', 'The dice says {n}.'],
    id: ['Kamu dapat {n}!', 'Angka {n}! Ayo merayap…', '{n}! Gas jalan.', 'Kata dadunya: {n}.'],
  },
  ladder: {
    en: ['A ladder! Climb, climb, don’t look down… square {to}!', 'Wheee, a shortcut! Up to square {to}.', 'You found a ladder out of the hole. Hello, square {to}!'],
    id: ['Ada tangga! Naik, naik, jangan lihat ke bawah… kotak {to}!', 'Asyik, jalan pintas! Naik ke kotak {to}.', 'Ketemu tangga dari lubang. Halo, kotak {to}!'],
  },
  worm: {
    en: [`CHOMP! ${BADDIE} nearly ate you! You dove into a tunnel and popped out on square {to}.`,
      `AAAH! It’s ${BADDIE}! Run!! You hid all the way back on square {to}.`,
      `${BADDIE} wanted a snack… and the snack was you. You escaped to square {to}. Phew.`,
      `Gulp. Wrong square! ${BADDIE} chased you down to {to}.`],
    id: [`NYAM! ${BADDIE} hampir memakanmu! Kamu kabur lewat terowongan ke kotak {to}.`,
      `AAAH! Ada ${BADDIE}! Lari!! Kamu sembunyi jauh di kotak {to}.`,
      `${BADDIE} lagi lapar… dan camilannya kamu. Kamu kabur ke kotak {to}. Fiuh.`,
      `Glek. Salah kotak! ${BADDIE} mengejarmu sampai kotak {to}.`],
  },
  plain: {
    en: ['Square {to}. Safe… for now.', 'Square {to}. Phew, missed him!', 'Square {to}. Keep wiggling!'],
    id: ['Kotak {to}. Aman… untuk sekarang.', 'Kotak {to}. Fiuh, lolos!', 'Kotak {to}. Terus merayap!'],
  },
  win: { en: [`YOU MADE IT! Square 30! ${BADDIE} can’t reach you up here.`], id: [`KAMU BERHASIL! Kotak 30! ${BADDIE} tidak bisa menyusul ke sini.`] },
  code: { en: ['Your free bookmark code is below.'], id: ['Kode pembatas buku gratismu ada di bawah.'] },
  funwin: { en: ['This was a just-for-fun round, so no prize this time. Order a bookmark to play the prize board!'], id: ['Ini ronde santai, jadi belum ada hadiah. Pesan pembatas buku untuk main di papan hadiah!'] },
  again: { en: ['Back to square 1 for another round.'], id: ['Kembali ke kotak 1 untuk ronde berikutnya.'] },
  empty: { en: ['Out of dice! Order another bookmark to roll again.'], id: ['Dadunya habis! Pesan pembatas buku lagi untuk lempar lagi.'] },
  cancelled: { en: ['This order was cancelled, so it can’t roll dice.'], id: ['Pesanan ini dibatalkan, jadi tidak bisa lempar dadu.'] },
};
// A message line remembers which line it was, so it can be shown again in the other language when the visitor switches.
const pick = (key, v, i) => {
  const pool = LINES[key][lang() === 'id' ? 'id' : 'en'];
  const s = new String(pool[i % pool.length].replace(/\{(\w+)\}/g, (_, k) => v[k]));
  s.key = key; s.v = v; s.i = i;
  return s;
};
const line = (key, v = {}, skip) => {
  const pool = LINES[key][lang() === 'id' ? 'id' : 'en'];
  let ok = pool.map((s, i) => i);
  if (skip) { const kept = ok.filter(i => !pool[i].includes(skip)); if (kept.length) ok = kept; }
  return pick(key, v, ok[Math.floor(Math.random() * ok.length)]);
};

/* ---------- sound: tiny synth, no files. Everything goes through a soft filter and a little room echo ---------- */
let ac = null, bus = null, soundOn = localStorage.getItem('bw_sound') !== 'off';
const audio = () => {
  if (!soundOn) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2600; soft.Q.value = .5;
      const room = ac.createConvolver(), len = Math.floor(ac.sampleRate * .9), ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      room.buffer = ir;
      const dry = ac.createGain(), wet = ac.createGain(); dry.gain.value = .85; wet.gain.value = .3;
      soft.connect(dry).connect(ac.destination); soft.connect(room).connect(wet).connect(ac.destination);
      bus = soft;
    }
    if (ac.state === 'suspended') ac.resume();
  } catch { return null; }
  return ac;
};
function tone(freq, at, dur, { type = 'sine', vol = .15, to = 0, attack = .012 } = {}) {
  const c = audio(); if (!c) return;
  const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + .05);
}
function noise(at, dur, vol, freq, q = .8) {
  const c = audio(); if (!c) return;
  const t = c.currentTime + at, n = Math.ceil(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  s.connect(f).connect(g).connect(bus); s.start(t);
}
// a dice hitting a wooden board: low knock + a little rattle
const knock = (at, v) => { tone(210 + Math.random() * 50, at, .14, { vol: .22 * v, to: 120, attack: .004 }); noise(at, .06, .35 * v, 700 + Math.random() * 200); };
const SFX = {
  rattle: () => { for (let i = 0; i < 6; i++) noise(i * .055 + Math.random() * .02, .04, .12, 1100 + Math.random() * 300, 1.2); },
  clack: (v = 1) => { knock(0, v); knock(.05 + Math.random() * .03, v * .45); },
  hop: i => tone(330 + i * 30, 0, .12, { vol: .09, to: 380 + i * 30 }),
  ladder: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, i * .09, .2, { type: 'triangle', vol: .1 })),
  chomp: () => { tone(130, 0, .16, { type: 'triangle', vol: .22, to: 75 }); tone(125, .2, .16, { type: 'triangle', vol: .22, to: 70 }); tone(620, .42, .6, { vol: .09, to: 120 }); },
  pop: () => tone(240, 0, .14, { vol: .13, to: 700 }),
  slither: () => { for (let i = 0; i < 4; i++) noise(i * .2, .22, .06, 500 + i * 60, .7); tone(160, 0, .8, { vol: .04, to: 120 }); },
  win: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .13, .26, { type: 'triangle', vol: .12 })); [1319, 1568, 2093].forEach((f, i) => tone(f, .85 + i * .08, .35, { vol: .045 })); },
};

/* ---------- board geometry: 30 squares, 5 across, 6 rows, snaking up from the bottom left ---------- */
const COLS = 5, ROWS = 6, S = 100, LAST = 30;
const cell = n => {
  const r = Math.floor((n - 1) / COLS), i = (n - 1) % COLS, c = r % 2 ? COLS - 1 - i : i;
  return { r, c, x: (c + 0.5) * S, y: (ROWS - 1 - r + 0.5) * S };
};
const jumps = Object.entries(st.jumps || {}).map(([a, b]) => [+a, +b]);
const ladders = jumps.filter(([a, b]) => b > a);
const used = new Set(jumps.flat());
const PALETTE = [['blush', 'rose'], ['cream', 'sage'], ['blush', 'clay'], ['cream', 'rose'], ['blush', 'sage'], ['cream', 'clay']];

function squaresHtml() {
  let html = '';
  for (let r = ROWS - 1; r >= 0; r--) for (let c = 0; c < COLS; c++) {
    const n = r * COLS + (r % 2 ? COLS - c : c + 1);
    const color = PALETTE[r % PALETTE.length][(c + r) % 2];
    html += `<div class="sq c-${color}${color === 'sage' ? ' grass' : ''}"><b>${n}</b>${n === 1 ? '<span class="sq-label">Start</span>' : ''}${n === LAST ? `<span class="sq-label goal">${mode === 'prize' ? 'Free bookmark' : 'Finish'}</span>` : ''}</div>`;
  }
  return html;
}

const hole = (x, y, s = 1) => `<ellipse class="hole-rim" cx="${x}" cy="${y}" rx="${34 * s}" ry="${13 * s}"/><ellipse class="hole" cx="${x}" cy="${y + 1}" rx="${27 * s}" ry="${9 * s}"/>`;
function ladderSvg([from, to]) {
  const a = cell(from), b = cell(to);
  const x1 = a.x, y1 = a.y + 24, x2 = b.x, y2 = b.y - 6;
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, px = -uy * 13, py = ux * 13;
  const rails = (o, cls) => `<line class="${cls}" x1="${x1 + px + o}" y1="${y1 + py + o}" x2="${x2 + px + o}" y2="${y2 + py + o}"/><line class="${cls}" x1="${x1 - px + o}" y1="${y1 - py + o}" x2="${x2 - px + o}" y2="${y2 - py + o}"/>`;
  let rungs = '', shadow = '';
  for (let t = 20; t < len - 6; t += 24) {
    const cx = x1 + ux * t, cy = y1 + uy * t;
    shadow += `<line class="rung-shadow" x1="${cx + px + 4}" y1="${cy + py + 4}" x2="${cx - px + 4}" y2="${cy - py + 4}"/>`;
    rungs += `<line class="rung-teal" x1="${cx + px}" y1="${cy + py + 3}" x2="${cx - px}" y2="${cy - py + 3}"/><line class="rung" x1="${cx + px}" y1="${cy + py}" x2="${cx - px}" y2="${cy - py}"/>`;
  }
  return `<g class="ladder">${hole(a.x, a.y + 26)}${shadow}${rails(4, 'rail-shadow')}${rungs}${rails(0, 'rail')}</g>`;
}
// When Mean Green catches you: a dotted tunnel from his square down to the hole you pop out of.
function chasePath(from, to) {
  const h = cell(from), t = cell(to);
  const mx = (h.x + t.x) / 2 + (t.y - h.y) * .18, my = (h.y + t.y) / 2 - (t.x - h.x) * .18;
  return `M${h.x} ${h.y + 20} Q${mx} ${my} ${t.x} ${t.y + 22}`;
}
const decos = [8, 27].filter(n => !used.has(n));
const deco = n => { const p = cell(n); return `<image href="${MOLEHILL}" x="${p.x - 34}" y="${p.y + 16}" width="68" height="20" opacity=".95"/>`; };

const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const faceHtml = v => [...Array(9)].map((_, k) => `<i${PIPS[v].includes(k) ? ' class="on"' : ''}></i>`).join('');
// which face sits where on the cube, and how to turn the cube to show it
const FACES = { 1: '', 6: 'rotateY(180deg)', 2: 'rotateY(90deg)', 5: 'rotateY(-90deg)', 3: 'rotateX(90deg)', 4: 'rotateX(-90deg)' };
const SHOW = { 1: [0, 0], 6: [0, 180], 2: [0, -90], 5: [0, 90], 3: [-90, 0], 4: [90, 0] };

/* ---------- page ---------- */
page.innerHTML = `
  <div class="page-head" style="padding-bottom:10px">
    <p class="eyebrow">${orderQs ? `<a class="textlink" href="${orderLink}">← Your order</a>` : '<a class="textlink" href="shop.html">← <span>Back to shop</span></a>'}</p>
    <h1 class="game-title">Don’t get caught by <span class="script">something green</span></h1>
    <p class="lede">Something green is lurking around…<br>${mode === 'prize'
      ? 'Reach square 30 without getting caught to win a free bookmark.'
      : 'Play for fun: no prizes, roll as much as you like.'}</p>
  </div>
  <nav class="game-tabs" aria-label="Game mode">
    <a class="gtab${mode === 'prize' ? ' on' : ''}" id="tab-prize" href="${prizeHref || '#want-prize'}"${mode === 'prize' ? ' aria-current="page"' : ''}><span aria-hidden="true">🎁</span><span>Prize board</span></a>
    <a class="gtab${mode === 'fun' ? ' on' : ''}" href="${funHref}"${mode === 'fun' ? ' aria-current="page"' : ''}><span aria-hidden="true">🎲</span><span>Play for fun</span></a>
  </nav>
  <div class="game">
    <div class="board-wrap" role="img" id="board" aria-label="">
      <div class="gboard" aria-hidden="true">${squaresHtml()}</div>
      <svg class="gsvg" viewBox="0 0 ${COLS * S} ${ROWS * S}" aria-hidden="true">
        ${decos.map(deco).join('')}
        <g id="chase" class="chase"><path class="tunnel" id="chase-path" d=""/><g id="chase-hole"></g></g>
        ${ladders.map(ladderSvg).join('')}
        <g id="mg" class="mg"><g class="ghead" id="mghead"><image href="${GREEN}" x="-37" y="-50" width="74" height="103"/></g></g>
        <g id="piece"><g class="pc"><ellipse cx="0" cy="16" rx="22" ry="6" fill="rgba(43,13,19,.3)"/><image href="${PINK}" x="-22" y="-46" width="44" height="62"/></g></g>
      </svg>
      <div class="die-stage" id="stage" aria-hidden="true"><div class="die-shadow" id="dshadow"></div>
        <div class="cube" id="cube">${[1, 2, 3, 4, 5, 6].map(v => `<div class="face" style="transform:${FACES[v]} translateZ(calc(var(--d) / 2))">${faceHtml(v)}</div>`).join('')}</div></div>
    </div>
    <aside class="game-panel patch white">
      <button class="sound-btn" type="button" id="sound"></button>
      <div class="dice" id="dice" aria-hidden="true">${'<i></i>'.repeat(9)}</div>
      <p class="rolls" id="rolls"></p>
      <button class="btn block" type="button" id="roll">Roll the dice</button>
      <p class="game-msg" id="msg" aria-live="polite" data-noi18n></p>
      <div id="prizes"></div>
      ${mode === 'prize' && !st.order_cancelled ? `<p class="small" style="margin:12px 0 0;text-align:center"><a class="textlink" href="${orderLink}#invite">Invite a friend for an extra roll →</a></p>` : ''}
      <details class="acc" style="margin-top:14px"><summary>How to play</summary>
        <ul class="howto">${mode === 'prize' ? `
          <li>Every bookmark you order gives you one roll.</li>
          <li>Yellow ladder: climb up!</li>
          <li>Mean Green moves after every roll, always lurking somewhere ahead. Land on his square and he chases you back 8 squares!</li>
          <li>Reach square 30 to win a free bookmark code.</li>
          <li>The code works once your payment is confirmed.</li>
          <li>All orders from your WhatsApp number share this board.</li>
          <li>Want to practise? “Play for fun” has unlimited rolls, but no prizes.</li>` : `
          <li>Roll as much as you like. This board is just for fun, so there are no prizes.</li>
          <li>Yellow ladder: climb up!</li>
          <li>Mean Green moves after every roll, always lurking somewhere ahead. Land on his square and he chases you back 8 squares!</li>
          <li>Want a prize? Every bookmark you order gives you one roll on the prize board.</li>`}
        </ul></details>
    </aside>
  </div>`;

const piece = $('#piece'), dice = $('#dice'), rollBtn = $('#roll'), msgEl = $('#msg'), board = $('#board');
const stage = $('#stage'), cube = $('#cube'), dshadow = $('#dshadow'), soundBtn = $('#sound');
let pos = st.position, busy = false;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 120) : ms));
const mg = $('#mg');
let wormAt = st.worm ?? null;
// Mean Green to a square (null = nothing left ahead of you, so he hides)
const placeWorm = async (w, move) => {
  wormAt = w ?? null;
  mg.classList.toggle('gone', wormAt == null);
  if (wormAt == null) return;
  const p = cell(wormAt);
  mg.classList.toggle('moving', !!move);
  mg.style.transform = `translate(${p.x}px, ${p.y}px)`;
  if (move) { SFX.slither(); await wait(950); mg.classList.remove('moving'); }
};
const place = (n, slow) => {
  const p = cell(Math.min(Math.max(n, 1), LAST));
  const cower = n === wormAt ? [-30, 22] : [0, -4];   // next to Mean Green, not under him
  piece.classList.toggle('slide', !!slow);
  piece.style.transform = `translate(${p.x + cower[0]}px, ${p.y + cower[1]}px)`;
  board.setAttribute('aria-label', `Board: your worm is on square ${n}`);
};
const face = v => [...dice.children].forEach((i, k) => i.classList.toggle('on', PIPS[v].includes(k)));
let shown = [];   // the message parts on screen
const say = parts => { shown = parts.filter(Boolean); msgEl.innerHTML = shown.map(t => `<span>${esc(String(t))}</span>`).join(' '); };
// the language button: say the same message again in the new language
const resay = () => say(shown.map(t => (t.key ? pick(t.key, t.v, t.i) : t)));
document.addEventListener('click', e => { if (e.target.closest('[data-lang]')) setTimeout(resay); });
addEventListener('storage', e => { if (e.key === 'bw_lang') setTimeout(resay); });
const soundLabel = () => {
  // English here; the language layer translates it (also when the language is switched later)
  soundBtn.innerHTML = `${soundOn ? '🔊' : '🔇'}<span class="sr">${soundOn ? 'Turn sound off' : 'Turn sound on'}</span>`;
  soundBtn.setAttribute('aria-pressed', String(soundOn));
};
soundBtn.addEventListener('click', () => { soundOn = !soundOn; localStorage.setItem('bw_sound', soundOn ? 'on' : 'off'); soundLabel(); if (soundOn) SFX.pop(); });

function panel() {
  if (mode === 'fun') {
    $('#rolls').textContent = 'Unlimited rolls';
    rollBtn.disabled = busy;
    rollBtn.textContent = busy ? 'Rolling…' : 'Roll the dice';
    $('#prizes').innerHTML = `<div class="prize patch pink" id="want-prize"><small>Want a real prize?</small>
      <p>Every bookmark you order gives you one roll on the prize board. Reach square 30 there for a free bookmark.</p>
      <a class="btn sm" style="margin-top:10px" href="${prizeHref || 'shop.html'}">${prizeHref ? 'Go to my prize board' : 'Shop bookmarks'}</a></div>`;
    return;
  }
  const n = st.rolls_left;
  $('#rolls').textContent = n ? `${n} roll${n === 1 ? '' : 's'} left` : 'No rolls left';
  rollBtn.disabled = busy || !n || st.order_cancelled;
  rollBtn.textContent = busy ? 'Rolling…' : 'Roll the dice';
  const STATUS = {
    locked: 'Unlocks once your payment is confirmed.',
    ready: 'Ready! Show this code at pick-up for one free bookmark.',
    redeemed: 'Already used. Enjoy your bookmark!',
    void: 'Cancelled, because an order behind it was cancelled.',
  };
  $('#prizes').innerHTML = st.prizes.length ? `<h3 style="font-size:18px;margin:18px 0 0">Your prizes</h3>${st.prizes.map(z => `
    <div class="prize patch ${z.status === 'ready' ? 'green' : z.status === 'locked' ? 'pink' : 'cream'}">
      <small>Free bookmark code</small><b class="prize-code" data-noi18n>${esc(z.code)}</b><p>${STATUS[z.status] || ''}</p></div>`).join('')}` : '';
}

/* ---------- the dice throw: a yellow cube tumbles onto the board ---------- */
async function throwDie(v) {
  const W = stage.clientWidth, H = stage.clientHeight, d = Math.round(W * .15);
  stage.style.setProperty('--d', d + 'px');
  cube.getAnimations().forEach(a => a.cancel()); dshadow.getAnimations().forEach(a => a.cancel());
  stage.classList.add('show');
  if (calm) { cube.style.transform = `translate(${W / 2 - d / 2}px, ${H / 2 - d / 2}px) rotateX(-16deg) rotateX(${SHOW[v][0]}deg) rotateY(${SHOW[v][1]}deg)`; SFX.clack(); return; }
  const L = [W * (.3 + Math.random() * .3), H * (.36 + Math.random() * .22)];
  const S0 = [W + d * .4, H * (.78 + Math.random() * .14)];
  const at = k => [L[0] + (S0[0] - L[0]) * k, L[1] + (S0[1] - L[1]) * k];
  const [fx, fy] = SHOW[v], z = Math.round(Math.random() * 40 - 20), dir = Math.random() < .5 ? 1 : -1;
  const tf = ([x, y], lift, s, k) => `translate(${x}px, ${y - lift}px) scale(${s}) rotateX(-16deg) rotateZ(${z + 160 * k * dir}deg) rotateX(${fx + 720 * k}deg) rotateY(${fy + 540 * k * dir}deg)`;
  const path = [[0, at(1), d * .9, 1.35, 1], [.42, at(.42), 0, 1, .55], [.6, at(.25), d * .55, 1.1, .3], [.76, at(.1), 0, 1, .12], [.88, at(.03), d * .14, 1.02, .03], [1, at(0), 0, 1, 0]];
  const T = 1150;
  const a1 = cube.animate(path.map(([offset, p, lift, s, k]) => ({ offset, transform: tf(p, lift, s, k) })), { duration: T, easing: 'cubic-bezier(.3,.55,.4,1)', fill: 'forwards' });
  dshadow.animate(path.map(([offset, p, lift]) => ({ offset, transform: `translate(${p[0]}px, ${p[1] + d * .55}px) scale(${1 - lift / d * .5})`, opacity: .55 - lift / d * .35 })), { duration: T, easing: 'cubic-bezier(.3,.55,.4,1)', fill: 'forwards' });
  setTimeout(() => SFX.clack(1), T * .42); setTimeout(() => SFX.clack(.6), T * .76); setTimeout(() => SFX.clack(.35), T);
  await a1.finished;
}
const hideDie = () => stage.classList.remove('show');

placeWorm(wormAt); face(6); place(pos); panel(); soundLabel();
const badge = () => { if (mode === 'prize' && !st.order_cancelled) setGameRolls(st.rolls_left, st.prizes.some(z => z.status === 'ready'), prizeHref); };
badge();   // header dice button shows this board, even on a device that didn't place the order
requestAnimationFrame(() => requestAnimationFrame(() => mg.classList.add('anim')));
// on the fun board, point the prize tab at this phone's prize board if it has one
if (!prizeHref) myGameLink().then(link => {
  if (!link) return;
  prizeHref = link; $('#tab-prize').href = link;
  if (!busy) panel();
}).catch(() => {});
requestAnimationFrame(() => requestAnimationFrame(() => piece.classList.add('anim')));   // no slide-in on first paint
if (st.order_cancelled) say([line('cancelled')]);
else if (!st.rolls_left) say([line('empty')]);
else say([line('start'), wormAt ? line('where', { w: wormAt }) : '']);

rollBtn.addEventListener('click', async () => {
  if (busy || !st.rolls_left) return;
  busy = true; panel(); say([]);
  audio(); SFX.rattle();                           // unlocks sound on this tap
  dice.classList.add('spin');
  const spin = setInterval(() => face(1 + Math.floor(Math.random() * 6)), 90);
  let res;
  try { res = await rollDice(); }
  catch (e) {
    clearInterval(spin); dice.classList.remove('spin'); busy = false;
    say([friendlyError(e)]);
    if (mode === 'prize') try { st = { ...st, ...(await api.getGame(code, token)) }; } catch { /* keep what we have */ }
    panel(); return;
  }
  clearInterval(spin); dice.classList.remove('spin');
  await throwDie(res.roll);
  face(res.roll);
  const rolled = line('roll', { n: res.roll });
  say([rolled]);
  await wait(650);
  hideDie();
  if (res.from !== pos) place(res.from);
  await wait(200);
  for (let n = res.from + 1, i = 0; n <= res.landed; n++, i++) { place(n); SFX.hop(i); await wait(240); }
  if (res.to > res.landed) {
    say([rolled, line('ladder', { to: res.to })]); SFX.ladder(); await wait(300);
    place(res.to, true); await wait(850);
  } else if (res.caught ?? res.to < res.landed) {
    const head = $('#mghead'), chase = $('#chase');
    head.classList.add('chomp'); piece.classList.add('scared'); SFX.chomp();
    say([rolled, line('worm', { to: res.to })]);
    await wait(700);
    $('#chase-path').setAttribute('d', chasePath(res.landed, res.to));
    const t = cell(res.to); $('#chase-hole').innerHTML = hole(t.x, t.y + 24, .8);
    chase.classList.add('show');
    piece.classList.add('under'); await wait(320);       // dives into the tunnel…
    piece.classList.remove('anim'); place(res.to); piece.getBoundingClientRect();
    await wait(380);
    piece.classList.add('anim'); piece.classList.remove('under', 'scared'); SFX.pop();   // …and pops out
    head.classList.remove('chomp');
    await wait(600);
    chase.classList.remove('show');
  } else if (!res.won) {
    say([rolled, line('plain', { to: res.to })]);
  }
  st = { ...st, ...res.state };
  // Mean Green moves after every roll (after a win he waits on the new board)
  if (!res.won && st.worm != null && st.worm !== wormAt) {
    await wait(250);
    say([...shown, line('lurk', { w: st.worm })]);
    await placeWorm(st.worm, true);
  } else if (!res.won) placeWorm(st.worm);
  if (res.won) {
    const after = mode === 'prize' ? line('code') : line('funwin');
    say([line('win'), after]); SFX.win();
    board.classList.add('won');
    panel();
    if (mode === 'prize') document.querySelector('.prize')?.classList.add('pop');
    await wait(1800);
    board.classList.remove('won');
    place(1, true); pos = 1;
    await wait(900);
    await placeWorm(st.worm, true);
    say([line('win'), after, line('again'), st.worm ? line('where', { w: st.worm }) : '']);
  } else pos = res.to;
  busy = false; panel();
  badge();
  if (!st.rolls_left) { await wait(1200); if (!busy) say([...shown, line('empty')]); }
});
