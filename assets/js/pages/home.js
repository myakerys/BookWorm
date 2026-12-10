import { loadCatalog } from '../api.js?v=202612101731';
import { addSingle } from '../cart.js?v=202612101731';
import { indexCatalog, bundleRegular } from '../pricing.js?v=202612101731';
import { $, esc, rp, renderChrome, productCard, bundleCard, lightbox, toast, thumbOf, lines2br, rollNote } from '../ui.js?v=202612101731';
import { SEED } from '../seed.js?v=202612101731';
import { lang } from '../i18n.js?v=202612101731';
import { SFX, audio, soundOn, setSound, speakerIcon } from '../sfx.js?v=202612101731';

/* ---------- what's new: a thin strip under the pre-order bar ----------
   Tells visitors who came before something changed (they may have played the game before the comic existed).
   To post a new update: change id (so it shows again, even to people who closed the last one), the texts and link.
   Set NEWS to null to show nothing. It hides itself after `until`, once closed (✕) on that device, and when
   hide() says the visitor doesn't need it (here: they've already seen the comic). */
const NEWS = {
  id: 'comic-ch1',
  // a teaser, not instructions (the locked book on the game page says how to unlock it)
  text: 'The Bookworm comic is out!',
  short: 'Bookworm comic is out!',   // for phones
  link: 'game.html', cta: 'See what happened',
  until: '2027-01-10',
  hide: () => { try { return !!JSON.parse(localStorage.getItem('bw_story') || '{}').reply; } catch { return false; } },
};
renderChrome('home', SEED.settings);
news();
drawBoard();
addEventListener('resize', debounce(drawBoard, 150));
arcade();

const cat = await loadCatalog().catch(() => SEED);
const idx = indexCatalog(cat);
const s = cat.settings;
const ann = document.getElementById('announce'); if (ann) ann.textContent = s.announcement || '';

$('#hero-meta').innerHTML = [
  `<span class="pill pink">${esc(s.pickup_label)}${s.pickup_detail ? ' · ' + esc(s.pickup_detail) : ''}</span>`,
  s.delivery_enabled ? `<span class="pill">${esc(s.delivery_label)}</span>` : '',
  s.store_open ? '' : `<span class="pill cream">${s.preorder_over ? 'Pre-order closed · next drop soon' : 'Orders closed for now'}</span>`,
].join('');

const live = cat.designs.filter(d => !d.is_custom);
const pick = (c, n) => live.filter(d => d.category === c).slice(0, n);
// The two bookmarks fanned out on each type's card (the second one sits in front).
// Magnetic: Anne of Green Gables' house side behind, Cantik Itu Luka's white side in front.
const FAN = { mag: [['anne-of-green-gables', '-b'], ['cantik-itu-luka', '-a']] };
const sideOf = (d, side) => d.images.find(src => new RegExp(side + '\\.\\w+(\\?.*)?$').test(src));
function fanPics(c) {
  const chosen = (FAN[c.id] || []).map(([id, side]) => idx.design[id] && (sideOf(idx.design[id], side) || thumbOf(idx.design[id]))).filter(Boolean);
  if (chosen.length === 2) return chosen;
  return pick(c.id, 2).map(d => (c.id === 'mag' && sideOf(d, '-a')) || thumbOf(d));
}
$('#formats').innerHTML = cat.categories.map(c => `
  <a class="format patch ${c.id === 'clip' ? 'green' : 'pink'} ${esc(c.id)}" href="shop.html?c=${encodeURIComponent(c.id)}">
    <div>
      <h3>${esc(c.name)}</h3>
      <div class="price">${rp(c.price)}</div>
      <p>${esc(c.blurb || '')}</p>
      <span class="go">${live.filter(d => d.category === c.id).length} designs →</span>
    </div>
    <div class="fan">${fanPics(c).map(src => `<img src="${esc(src)}" alt="" loading="lazy">`).join('')}</div>
  </a>`).join('');

$('#featured').innerHTML = live.map(d => productCard(d, cat, { add: s.store_open })).join('');   // closed: look, don't add
$('#bundle-list').innerHTML = cat.bundles.filter(b => b.available).map(b => bundleCard(b, cat, x => bundleRegular(x, idx))).join('');
$('#about-text').innerHTML = lines2br(s.about || '');
$('#step4').innerHTML = `${esc(s.pickup_label)}${s.pickup_detail ? ' (' + esc(s.pickup_detail) + ')' : ''}${s.delivery_enabled ? ',<br>or delivered around UB.' : '.'}`;
if (s.instagram) for (const a of document.querySelectorAll('#ig-link, #games-ig')) { a.href = `https://instagram.com/${encodeURIComponent(s.instagram)}`; a.textContent = '@' + s.instagram; }
if (s.instagram && $('#tease-ig')) $('#tease-ig').href = `https://instagram.com/${encodeURIComponent(s.instagram)}`;   // the "Something is coming" teaser
renderChrome('home', s);
news();   // the header was just drawn again, so put the update strip back
// Opened from a link to a section (About from another page): the browser jumps there straight away, but the products
// above it fill in a moment later and push it down the page. Land on it again once they're in.
if (location.hash.length > 1) {
  const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (t) t.scrollIntoView({ block: 'start', behavior: 'instant' });
}

document.addEventListener('click', e => {
  const z = e.target.closest('[data-zoom]');
  if (z) { const d = idx.design[z.dataset.zoom]; lightbox(d.images, 0, d.title, d.category); return; }
  const a = e.target.closest('[data-add]');
  if (a) {
    const d = idx.design[a.dataset.add];
    addSingle(d.id, 1);
    toast(`<b>${esc(d.title)}</b> added · ${rp(idx.category[d.category].price)}${rollNote(1)}`, { img: thumbOf(d), action: { href: 'cart.html', label: 'View cart' } });
  }
});

function news() {
  const n = NEWS, ann = document.getElementById('announce');
  if (!n || !ann || document.getElementById('news') || new Date() > new Date(n.until + 'T23:59:59')) return;
  try { if (localStorage.getItem('bw_news_closed') === n.id) return; } catch { /* private mode */ }
  if (n.hide?.()) return;
  ann.insertAdjacentHTML('afterend', `<div class="news" id="news">
      <a href="${n.link}"><span class="news-tag">New</span><span class="news-long">${esc(n.text)}</span><span class="news-short">${esc(n.short)}</span><b><span class="news-cta">${esc(n.cta)} </span>→</b></a>
      <button type="button" aria-label="Close this update">✕</button></div>`);
  const el = document.getElementById('news');
  el.querySelector('button').addEventListener('click', () => {
    el.remove();
    try { localStorage.setItem('bw_news_closed', n.id); } catch { /* private mode */ }
  });
}

/* ---------- games banner: a tiny tap-to-roll teaser for the Mean Green board ----------
   8 squares, the pink worm starts on 1 and Mean Green lurks 1–3 squares ahead. Land on him and you go back to 1.
   Reach the flag and the "Play the full game" button starts bouncing. Nothing is saved: it's just a taste. */
function arcade() {
  const dice = document.getElementById('arc-dice');
  if (!dice) return;
  const pink = $('#arc-pink'), green = $('#arc-green'), msg = $('#arc-msg'), go = $('#arc-go');
  const GOAL = 8;
  const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const LINES = {
    start: { en: ['Psst. Tap the dice and run from Mean Green!'], id: ['Psst. Tap dadunya dan kabur dari Mean Green!'] },
    rolled: { en: ['A {n}! Hop hop hop…', '{n}! Wiggle wiggle…', 'You rolled a {n}!'], id: ['Dapat {n}! Lompat lompat…', '{n}! Geal-geol…', 'Kamu dapat {n}!'] },
    safe: {
      en: ['Phew, safe! Mean Green sneaks ahead…', 'He’s lurking up ahead. Roll again!', 'Missed you! Mean Green is not happy.'],
      id: ['Fiuh, aman! Mean Green menyelinap ke depan…', 'Dia mengintai di depan. Lempar lagi!', 'Meleset! Mean Green kesal.'],
    },
    chomp: {
      en: ['CHOMP! Mean Green got you. Back to square 1!', 'AAAH! Almost eaten! You ran all the way back.'],
      id: ['NYAM! Mean Green menangkapmu. Balik ke kotak 1!', 'AAAH! Hampir dimakan! Kamu lari balik ke awal.'],
    },
    win: {
      en: ['You made it! The real board has 30 squares and a free bookmark at the end.'],
      id: ['Berhasil! Papan aslinya ada 30 kotak, dan pembatas gratis di ujungnya.'],
    },
  };
  let last = ['start', 0, 0];
  const say = (key, n = 0, pickIdx = Math.floor(Math.random() * 9)) => {
    last = [key, n, pickIdx];
    const list = LINES[key][lang()];
    msg.textContent = list[pickIdx % list.length].replace('{n}', n);
  };
  const put = (el, sq) => el.style.setProperty('--at', sq);
  const face = v => [...dice.querySelectorAll('i')].forEach((p, k) => p.classList.toggle('on', PIPS[v].includes(k)));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const replay = (el, cls) => { el.classList.remove('pop', 'chomp', 'hop'); void el.offsetWidth; el.classList.add(cls); };

  let at = 1, mg = 4, busy = false;
  function moveGreen() {
    if (at >= GOAL - 1) { mg = 0; green.classList.add('gone'); return; }   // no room ahead: he hides
    mg = Math.min(GOAL - 1, at + 1 + Math.floor(Math.random() * 3));
    put(green, mg); green.classList.remove('gone'); replay(green, 'pop'); SFX.pop();
  }
  put(pink, at); put(green, mg); say('start');
  // sound on/off, shared with the game page (English here; the language layer translates the hidden label)
  const soundBtn = $('#arc-sound');
  const soundLabel = () => {
    soundBtn.innerHTML = `${speakerIcon(soundOn(), 20)}<span class="sr">${soundOn() ? 'Turn sound off' : 'Turn sound on'}</span>`;
    soundBtn.setAttribute('aria-pressed', String(soundOn()));
  };
  soundLabel();
  soundBtn.addEventListener('click', () => { setSound(!soundOn()); if (soundOn()) SFX.pop(); });
  addEventListener('sound:change', soundLabel);
  document.addEventListener('click', e => { if (e.target.closest('[data-lang]')) setTimeout(() => say(...last)); });   // follow the language button

  dice.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    dice.classList.add('rolled');
    if (at >= GOAL) { at = 1; put(pink, 1); go.classList.remove('nudge'); moveGreen(); }   // play again
    audio(); SFX.rattle();   // the tap unlocks sound
    dice.classList.add('spin');
    let k = 0;
    const spin = setInterval(() => face(1 + (k++ % 6)), 70);
    await wait(650);
    clearInterval(spin); dice.classList.remove('spin'); SFX.clack();
    const n = 1 + Math.floor(Math.random() * 6);
    face(n); say('rolled', n);
    for (let i = 0; i < n && at < GOAL; i++) { at++; put(pink, at); replay(pink, 'hop'); SFX.hop(i); await wait(240); }
    await wait(250);
    if (at >= GOAL) { say('win'); SFX.win(); go.classList.add('nudge'); green.classList.add('gone'); }
    else if (at === mg) {
      say('chomp'); SFX.chomp(); replay(green, 'chomp'); pink.classList.add('scared');
      await wait(900);
      pink.classList.remove('scared'); pink.classList.add('slide'); at = 1; put(pink, 1); SFX.slither();
      await wait(650);
      pink.classList.remove('slide'); moveGreen();
    } else { say('safe'); moveGreen(); }
    busy = false;
  });
}

function drawBoard() {
  const board = document.getElementById('board');
  const hero = board.parentElement;
  const w = hero.clientWidth;
  if (!w || !hero.clientHeight) return;   // not laid out yet (hidden tab) — the resize handler draws it later
  const cols = w >= 1100 ? 8 : w >= 720 ? 6 : 4;
  const sq = w / cols;
  const rows = Math.ceil(hero.clientHeight / sq) + 1;
  // Each row is a [light, dark] pair; (c + r) % 2 then gives a true checkerboard (no two neighbours alike).
  const palette = [['blush', 'rose'], ['cream', 'sage'], ['blush', 'clay'], ['cream', 'rose'], ['blush', 'sage']];
  board.style.setProperty('--cols', cols);
  board.style.setProperty('--sq', sq + 'px');
  let html = '';
  for (let r = 0; r < rows; r++) {
    const fromBottom = rows - 1 - r;
    for (let c = 0; c < cols; c++) {
      const n = fromBottom * cols + (fromBottom % 2 === 0 ? c + 1 : cols - c);
      const color = palette[r % palette.length][(c + r) % 2];
      html += `<div class="sq c-${color}${color === 'sage' ? ' grassy' : ''}"><b>${n}</b></div>`;
    }
  }
  board.innerHTML = html;
}
function debounce(fn, ms) { let t; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; }
