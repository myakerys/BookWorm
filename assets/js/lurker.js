// Mean Green, the big green worm from the game, visits the website now and then.
// Most visits it peeks in from the side, wobbling like on the game board. Sometimes it crawls across the
// screen instead, on a random path (across, corner to corner, up/down, or along the bottom), slithering
// like it does in the game. Tap it and it gets a fright ("!!") and dives away.
// Just for fun: it never stays long and keeps away from checkout, the game and the staff page.

import { lang } from './i18n.js?v=202612062045';

const HEAD = 'assets/img/game/green-head.webp';
// small pointing hand in the site's colours (cream fill, dark-brown outline), instead of the yellow emoji
const HAND = '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
  + '<path fill="#fffdf9" stroke="#4a1d24" stroke-width="1.9" d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15V4a2 2 0 0 1 4 0v5.5a2 2 0 0 1 3 .5a2 2 0 0 1 4 1z"/>'
  + '<path stroke="#4a1d24" stroke-width="1.6" d="M11 9.5V12M14 10v2M18 11v1.5"/></svg>';
const FIRST = [6000, 11000];    // first visit after 6–11 s on a page (people don't stay long)
const AGAIN = [20000, 38000];   // then every 20–38 s
const STAY = 6000;              // a peek lasts this long if nobody taps it
const MAX_PER_PAGE = 4;
const CRAWL_CHANCE = 0.4;       // the rest are peeks
const SPEED = 150;              // crawling speed, px per second

// Mean Green is the bully of the game, always after the pink worm. It only talks once you've got its attention:
// 1st poke "!!"; the next poke while it's peeking, it asks you about the pink worm (it never talks while crawling);
// the poke after that, it gives up and leaves for the rest of the visit.
const ASK = { en: 'Do you know where the pink guy is?', id: 'Kamu tahu si pink di mana?' };
const BYE = { en: 'Fine. I’ll go find some other victims.', id: 'Yaudah. Aku cari korban lain aja.' };

const rand = ([a, b]) => a + Math.random() * (b - a);
const pick = list => list[Math.floor(Math.random() * list.length)];
let el, tilt, shown = 0, timer = 0, leaving = 0, crawl = null;

export function startLurker() {
  if (el) return;
  // busy pages: no visitors (the game has both worms on its board already)
  if (document.body.hasAttribute('data-no-worms') || /(checkout|game|admin)(\.html)?\/?$/.test(location.pathname)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (sstore('bw_worm_gone') === '1') return;                                // poked too many times: gone for this visit
  el = document.createElement('button');
  el.type = 'button';
  el.className = 'lurker';
  el.tabIndex = -1;                      // a bit of fun, not something keyboard users need to step through
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<span class="tilt"><img src="${HEAD}" alt="" draggable="false"></span><b class="eek" data-noi18n>!!</b><b class="say" data-noi18n></b><span class="tap-hint">${HAND}</span>`;
  tilt = el.firstElementChild;
  el.addEventListener('click', scare);
  document.body.appendChild(el);
  timer = setTimeout(visit, rand(FIRST));
  // local preview only: bwWorm.crawl() / bwWorm.peek() to see it straight away
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.bwWorm = { crawl: () => { clearTimeout(timer); crawlAcross(); }, peek: () => { clearTimeout(timer); peek(); }, pink: (side = 'r') => pinkCameo(side, true) };
}

function busy() {
  // not while a pop-up, close-up or celebration is open, or the tab is hidden
  return document.hidden || document.querySelector('.sheet, .lightbox, .celebrate, [role=dialog]');
}

/* ---------- the little 👆 "you can tap me" hint ----------
   Shows on the first visit of a browsing session, at most 3 sessions in total,
   and never again once this person has tapped the worm. */
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* ignore */ } };
const sstore = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch { /* ignore */ } };
let hintTimer = 0;
function maybeHint(delay) {
  if (store('bw_worm_tapped') === '1' || sstore('bw_worm_hinted') === '1' || +(store('bw_worm_hints') || 0) >= 3) return;
  sstore('bw_worm_hinted', '1');
  store('bw_worm_hints', String(+(store('bw_worm_hints') || 0) + 1));
  hintTimer = setTimeout(() => { el.classList.add('hinting'); hintTimer = setTimeout(() => el.classList.remove('hinting'), 2400); }, delay);
}

function next(extra = 0) {
  clearTimeout(timer);
  if (shown < MAX_PER_PAGE) timer = setTimeout(visit, rand(AGAIN) + extra);
}

function visit() {
  if (busy()) { timer = setTimeout(visit, 5000); return; }
  shown++;
  // Most people only see a page for a short while: make sure the crawl shows up early in a visit to the site.
  let crawledBefore = false; try { crawledBefore = sessionStorage.getItem('bw_worm_crawled') === '1'; } catch { /* ignore */ }
  if ((!crawledBefore && shown === 2) || Math.random() < CRAWL_CHANCE) crawlAcross(); else peek();
}

/* ---------- peek from the side ---------- */
function peek() {
  const side = Math.random() < 0.5 ? 'l' : 'r';
  tilt.style.transform = '';
  el.style.cssText = `top:${Math.round(24 + Math.random() * 38)}vh`;   // somewhere in the middle of the screen
  el.className = `lurker ${side}`;
  void el.offsetWidth;                                                  // start from outside the screen
  el.classList.add('in');
  maybeHint(1000);                                                      // once it has slid in
  timer = setTimeout(() => hidePeek(false), STAY);
}
function hidePeek(fast) {
  el.classList.remove('saying');
  el.classList.toggle('fast', fast);
  el.classList.remove('in');
  next(fast ? 15000 : 0);                                               // scared: stays away longer
}

/* ---------- crawl across on a random path ---------- */
function crawlAcross() {
  try { sessionStorage.setItem('bw_worm_crawled', '1'); } catch { /* ignore */ }
  el.className = 'lurker crawl';
  el.style.cssText = '';
  const W = innerWidth, H = innerHeight, s = el.offsetWidth || 80, h = s * 1.25;
  const bar = document.querySelector('.sticky-bar');                    // keep clear of bottom button bars
  const floor = bar && bar.getBoundingClientRect().top < H ? bar.getBoundingClientRect().top : H;
  const out = { l: -s - 10, r: W + 10, t: -h - 10, b: H + 10 };
  const path = pick(['across', 'across', 'diagonal', 'diagonal', 'vertical', 'bottom']);
  let a, b;
  if (path === 'across') { const y = H * (0.2 + Math.random() * 0.45); [a, b] = [[out.l, y], [out.r, y]]; }
  else if (path === 'diagonal') { [a, b] = [[out.l, out.t], [out.r, Math.min(out.b, floor)]]; if (Math.random() < 0.5) { a[1] = Math.min(out.b, floor); b[1] = out.t; } }
  else if (path === 'vertical') { const x = W * (0.08 + Math.random() * 0.8) - s / 2; [a, b] = [[x, out.t], [x, out.b]]; }
  else { const y = floor - h * 0.55; [a, b] = [[out.l, y], [out.r, y]]; }                   // half-hidden along the bottom
  if (Math.random() < 0.5) [a, b] = [b, a];                             // either direction
  const dx = b[0] - a[0], dy = b[1] - a[1];
  // face the way it's going (the head looks right), leaning a little up or down
  const lean = Math.max(-28, Math.min(28, Math.atan2(dy, Math.abs(dx) || 1) * 180 / Math.PI * 0.4));
  tilt.style.transform = `${dx < 0 ? 'scaleX(-1) ' : ''}rotate(${lean}deg)`;
  const ms = Math.max(4500, Math.min(11000, Math.hypot(dx, dy) / SPEED * 1000));
  maybeHint(Math.min(1800, ms * 0.25));                                 // once it's well on screen
  crawl = el.animate([{ transform: `translate(${a[0]}px, ${a[1]}px)` }, { transform: `translate(${b[0]}px, ${b[1]}px)` }], { duration: ms, easing: 'linear', fill: 'forwards' });
  crawl.onfinish = () => { crawl = null; el.className = 'lurker'; next(); };
}

/* ---------- the pink worm's cameo ----------
   Once Mean Green has asked you where the pink guy is and gone, the pink worm peeks in from the other side:
   half a head at first, flinches back, inches out a little, then ducks away (always facing into the page). Not a word, can't be
   poked. Once per browsing session, only for people who poked Mean Green enough to hear the question. */
const PINK = 'assets/img/game/pink-head.webp';
function pinkCameo(side, force) {
  if (!force && (sstore('bw_pink_seen') === '1' || busy())) return;
  sstore('bw_pink_seen', '1');
  const p = document.createElement('div');
  p.className = `pinky ${side}`;
  p.setAttribute('aria-hidden', 'true');
  p.style.top = `${Math.round(30 + Math.random() * 30)}vh`;
  p.innerHTML = `<span class="look"><img src="${PINK}" alt="" draggable="false"></span>`;
  document.body.appendChild(p);
  void p.offsetWidth;                                   // start from outside the screen
  const steps = [[50, 'in'], [1500, 'back'], [1950, '-back'], [2300, 'more'], [3500, 'gone']];
  for (const [t, c] of steps) setTimeout(() => (c[0] === '-' ? p.classList.remove(c.slice(1)) : p.classList.add(c)), t);
  setTimeout(() => p.remove(), 4200);
}

/* ---------- tap: fright, then away ---------- */
function scare() {
  const peeking = el.classList.contains('in');
  if ((!peeking && !crawl) || el.classList.contains('eekd') || el.classList.contains('saying')) return;
  clearTimeout(timer); clearTimeout(leaving); clearTimeout(hintTimer);
  store('bw_worm_tapped', '1');                    // they know the secret now: no more hints
  el.classList.remove('hinting');
  const n = +(sstore('bw_worm_pokes') || 0) + 1, asked = sstore('bw_worm_asked') === '1', L = lang() === 'id' ? 'id' : 'en';
  sstore('bw_worm_pokes', String(n));
  let talk = '';
  if (n > 1 && !asked && peeking) { talk = ASK[L]; sstore('bw_worm_asked', '1'); }          // now it's paying attention to you
  else if (n > 1 && asked) { talk = BYE[L]; sstore('bw_worm_gone', '1'); shown = MAX_PER_PAGE; }   // gives up on you
  if (talk) {
    // talks instead of flinching, then goes on its way (slides out, or carries on crawling)
    el.querySelector('.say').textContent = talk;
    el.classList.add('saying');
    const asking = talk === ASK[L], side = el.classList.contains('l') ? 'r' : 'l';
    leaving = setTimeout(() => {
      el.classList.remove('saying');
      if (peeking) hidePeek(false);
      else { crawl.play(); }
      if (asking) setTimeout(() => pinkCameo(side), 2600);     // ...and the pink one was hiding nearby all along
    }, Math.min(3200, 900 + talk.length * 45));
    crawl?.pause();
    return;
  }
  crawl?.pause();                                  // freezes mid-crawl
  el.querySelector('.eek').textContent = '!!';
  el.classList.add('eekd');                        // jumps, shivers, "!!"
  leaving = setTimeout(() => {
    el.classList.remove('eekd');
    if (peeking) return hidePeek(true);
    // dive straight down off the screen from wherever it was
    const m = new DOMMatrix(getComputedStyle(el).transform);
    crawl.cancel(); crawl = null;
    const dive = el.animate([{ transform: `translate(${m.e}px, ${m.f}px)` }, { transform: `translate(${m.e}px, ${innerHeight + 20}px)` }],
      { duration: 380, easing: 'cubic-bezier(.6, 0, .9, .4)', fill: 'forwards' });
    dive.onfinish = () => { dive.cancel(); el.className = 'lurker'; next(15000); };
  }, 650);
}
