// Shared UI: header/footer, formatting, cards, toast, zoom lightbox, design picker.
import { MODE, loadCatalog, api, myOrders, lastSettings } from './api.js?v=202612110924';
import { SEED } from './seed.js?v=202612110924';
import { cartCount, singleQty, addSingle, takeOne } from './cart.js?v=202612110924';
import { startI18n, lang } from './i18n.js?v=202612110924';
import { track, rememberRef } from './visit.js?v=202612110924';
import { startLurker } from './lurker.js?v=202612110924';
import { LEVELS, LEVEL_NAME } from './pricing.js?v=202612110924';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const rp = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');
// Design fee for custom bookmarks we design (see pricing.js). Words in their own tags so they get translated.
export const feeHtml = (level, fee) => fee ? `<span class="fee-tag"><span>Design</span>: <span>${esc(LEVEL_NAME[level] || level)}</span> +${rp(fee)}</span>` : '';
// A small level picker for the cart and the bundle builder (the product page has the full cards, see LEVEL_INFO).
// short = for narrow spots (bundle slots): "+2k" instead of "+Rp2.000"
// Shown as a row of pills (radio buttons). attr goes on each one, so a change handler reads the picked value from e.target.
let pickN = 0;
const pills = (title, attr, opts, cur) => {
  const name = 'pk' + (++pickN);
  return `<div class="pk" role="radiogroup" aria-label="${title}"><span class="pk-h">${title}</span><div class="pk-row">${opts.map(([v, t]) => `
    <label class="pk-o"><input type="radio" name="${name}" value="${v}" ${attr} ${v === cur ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></div>`;
};
export const levelSelect = (attr, level, fees, short = false) => pills('How detailed?', attr,
  LEVELS.map(k => [k, `${LEVEL_NAME[k]} +${short && fees[k] % 1000 === 0 ? fees[k] / 1000 + 'k' : rp(fees[k])}`]), level || '');
// Border for a magnetic bookmark we design (own files choose theirs in the placer).
export const borderSelect = (attr, border) => pills('Border', attr, [['', 'No border'], ['thin', 'Thin line'], ['double', 'Double line']], border || '');
// What each level means. One price covers both sides of a magnetic bookmark: the more detailed side decides.
export const LEVEL_INFO = {
  simple: 'One object or just text, on a plain background.',
  medium: '2–4 objects, with a plain or single-colour background.',
  detail: 'A full scene: lots of objects plus a background, like buildings, sky or a room.',
};
export const lines2br = s => esc(s).replace(/\n/g, '<br>');
export const params = () => new URLSearchParams(location.search);
export const WORM = 'assets/img/brand/worm-full.webp';      // lines on the glasses cleaned off
export const WORM_HEAD = 'assets/img/brand/worm-head.webp';   // cut-out: only for the logo and corners
// Whole heads from the game (nothing cut off): pictures for custom designs and small thumbnails.
export const IDEA_HEAD = 'assets/img/game/pink-head.webp';
export const IDEA_GREEN = 'assets/img/game/green-head.webp';
// The custom bookmark's picture matches the product colour: green worm for clip-on, pink worm for magnetic.
export const ideaHead = category => (category === 'clip' ? IDEA_GREEN : IDEA_HEAD);
// Worm peeking at "your idea" (the custom-design tile). With a category: just that colour's worm; without: both.
export const ideaArt = (label = 'your idea', big = false, category = '') =>
  `<div class="custom-tile${big ? ' big' : ''}"><span class="duo${category ? ' solo' : ''}" aria-hidden="true">${category
    ? `<img src="${ideaHead(category)}" alt="">`
    : `<img class="h-pink" src="${IDEA_HEAD}" alt=""><img class="h-green" src="${IDEA_GREEN}" alt="">`}</span><span class="lbl">${label}</span></div>`;
// Magnetic: 12 cm is both sides together, so folded over the page it's 6 cm.
// Clip-on: 12 cm tall; a custom one is cut around the customer's picture, so its width depends on the picture.
export const sizeOf = d => d.category === 'mag' ? '12 × 3 cm open, 6 × 3 cm folded'
  : d.is_custom ? 'Up to 12 × 5.5 cm, cut around your picture' : '12 × 3 cm';

export const icon = {
  bag: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  dice: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="8.5" cy="8.5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.6" fill="currentColor" stroke="none"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/></svg>',
  zoom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8M10.5 7.5v6M7.5 10.5h6"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  left: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  wa: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
};

export const waNumber = n => { const d = String(n || '').replace(/\D/g, ''); return d.startsWith('0') ? '62' + d.slice(1) : d; };
export const waLink = (n, text) => `https://wa.me/${waNumber(n)}${text ? '?text=' + encodeURIComponent(text) : ''}`;

/* ---------------- page chrome ---------------- */
let chromeBound = false;
export function renderChrome(active, settings) {
  // pages draw the header straight away with the built-in settings: use the real ones from the last visit if we have them
  const s = (settings === SEED.settings && lastSettings()) || settings || {};
  const head = document.getElementById('site-header');
  if (head) {
    head.innerHTML = `
      ${MODE === 'preview' ? '<div class="demo-banner"><b>Preview mode</b>: orders stay on this device until the database is connected (see SETUP.md).</div>' : ''}
      <div class="announce" id="announce">${esc(s.announcement || '')}<span class="cd" data-countdown hidden></span></div>
      <header class="site-header${document.getElementById('q') ? ' own-search' : ''}">
        <div class="wrap">
          <a class="logo" href="./" aria-label="Bookworm home"><img src="${WORM_HEAD}" alt=""><span>bookworm</span></a>
          <!-- Big screens: always showing in the gap after the logo. Small screens: drops down under the header from the search button. -->
          <form class="hsearch" id="hsearch" action="shop.html" method="get" role="search">
            <div class="hs-in">
              <span class="hs-icon">${icon.search}</span>
              <input type="search" name="q" placeholder="Search books, authors or numbers" aria-label="Search" autocomplete="off" enterkeyhint="search" required
                role="combobox" aria-autocomplete="list" aria-controls="suggest" aria-expanded="false">
              <button class="btn sm" type="submit">Search</button>
              <div class="suggest" id="suggest" role="listbox" aria-label="Suggestions" hidden></div>
            </div>
          </form>
          <nav class="nav" aria-label="Main">
            <a href="shop.html" ${active === 'shop' ? 'aria-current="page"' : ''}>Shop</a>
            <a href="shop.html?c=bundles" ${active === 'bundles' ? 'aria-current="page"' : ''}>Bundles</a>
            <a class="hide-sm" href="./#about">About</a>
            <a class="hide-sm" href="order.html" ${active === 'track' ? 'aria-current="page"' : ''}>Track order</a>
          </nav>
          <button class="hbtn" type="button" id="search-btn" aria-label="Search" aria-expanded="false" aria-controls="hsearch">${icon.search}</button>
          <button class="hbtn langbtn" type="button" data-lang data-noi18n>${lang() === 'id' ? 'EN' : 'ID'}</button>
          <a class="hbtn gamebtn" id="game-btn" href="game.html" aria-label="Play the Bookworm game">${icon.dice}<span class="gcount" id="game-count"></span></a>
          <a class="cartbtn" href="cart.html" aria-label="Cart">${icon.bag}<span class="count" id="cart-count" data-n="0">0</span></a>
        </div>
      </header>${orderBar(active)}`;
  }
  const foot = document.getElementById('site-footer');
  if (foot) {
    foot.innerHTML = `
      <footer class="site-footer" id="contact">
        <div class="wrap foot">
          <div>
            <div class="brand"><img src="${WORM_HEAD}" alt=""><b>bookworm</b></div>
            <p>Your bookworm era starts here.<br>Malang, Indonesia.</p>
          </div>
          <div>
            <h4>Shop</h4>
            <ul>
              <li><a href="shop.html?c=clip">Clip-on bookmarks</a></li>
              <li><a href="shop.html?c=mag">Magnetic bookmarks</a></li>
              <li><a href="shop.html?c=bundles">Bundles</a></li>
              <li><a href="order.html">Track my order</a></li>
              ${installed() ? '' : '<li class="foot-app-li"><button class="link foot-app" type="button" data-install>Get the Bookworm app</button><span class="foot-app-note">No download needed.</span></li>'}
            </ul>
          </div>
          <div>
            <h4>Say hi</h4>
            <ul id="foot-contact">
              <li><a href="https://instagram.com/${esc(s.instagram || 'bookwormera_')}" target="_blank" rel="noopener">@${esc(s.instagram || 'bookwormera_')} on Instagram</a></li>
              ${s.whatsapp ? `<li><a href="${waLink(s.whatsapp, 'Hi Bookworm!')}" target="_blank" rel="noopener">WhatsApp us</a></li>` : ''}
              <li>${esc(s.pickup_label || 'Self pick-up at FIB A UB')}</li>
            </ul>
          </div>
        </div>
        <div class="wrap"><small>© ${new Date().getFullYear()} Bookworm · <a href="admin.html">Staff</a></small></div>
      </footer>`;
  }
  updateCartCount();
  paintGameBtn();
  endsAt = s.store_open !== false && s.preorder_ends ? Date.parse(s.preorder_ends) || null : null;
  shopClosed = s.store_open === false && !!s.preorder_ends;   // closed after a pre-order: say so in the banner
  paintCountdown();
  if (!chromeBound) {
    findGame().then(paintGameBtn);
    chromeBound = true;
    rememberRef();
    track('view');
    loadAhead();
    startLurker();   // Mean Green peeks in now and then
    appSetup();
    window.addEventListener('cart:change', () => updateCartCount(true));
    document.addEventListener('click', e => {
      if (!e.target.closest('#search-btn')) return;
      // the shop page has its own search box: just jump to it
      const own = document.getElementById('q');
      if (own) { own.scrollIntoView({ block: 'center', behavior: 'smooth' }); own.focus({ preventScroll: true }); return; }
      const f = document.getElementById('hsearch'), btn = document.getElementById('search-btn');
      const open = f.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      if (open) { f.querySelector('input').focus(); headerCatalog(); } else sugClose();
    });
    document.addEventListener('input', e => { if (e.target.matches('#hsearch input')) sugShow(e.target.value); });
    document.addEventListener('focusin', e => { if (e.target.matches('#hsearch input') && e.target.value.trim()) sugShow(e.target.value); });
    document.addEventListener('click', e => { if (!e.target.closest('#hsearch')) sugClose(); });
    document.addEventListener('keydown', e => {
      const f = document.getElementById('hsearch');
      if (e.target.matches?.('#hsearch input')) {
        const open = !document.getElementById('suggest').hidden;
        if (e.key === 'ArrowDown' && open) { e.preventDefault(); sugHighlight(sugActive + 1); return; }
        if (e.key === 'ArrowUp' && open) { e.preventDefault(); sugHighlight(sugActive - 1); return; }
        if (e.key === 'Enter' && open && sugActive >= 0) { e.preventDefault(); location.href = sugOptions()[sugActive].href; return; }
      }
      if (e.key === 'Escape') {
        if (sugClose()) return;   // first Escape closes the suggestions, the second the search bar
        if (f?.classList.contains('open')) { f.classList.remove('open'); document.getElementById('search-btn')?.setAttribute('aria-expanded', 'false'); }
      }
    });
  }
  startI18n();
}

/* ---------------- the Bookworm app (the site, installed on the home screen) ----------------
   sw.js makes the site installable and keeps pages quick. "Get the Bookworm app" in the footer opens the phone's
   own install window where there is one (Android Chrome, desktop Chrome/Edge), or shows how to add it (iPhone). */
let installPrompt = null;
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
addEventListener('beforeinstallprompt', e => { installPrompt = e; });
addEventListener('appinstalled', () => { installPrompt = null; document.querySelectorAll('[data-install]').forEach(b => b.closest('li')?.remove()); });
function appSetup() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* the site works without it */ });
  document.addEventListener('click', async e => {
    if (!e.target.closest('[data-install]')) return;
    if (installPrompt) {
      const p = installPrompt; installPrompt = null;
      try { await p.prompt(); return; } catch { /* fall through to the steps */ }
    }
    const share = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Share" style="vertical-align:-4px"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
    // Only shown when the browser can't open its own install window (always on iPhone). Checked against iOS 26 and
    // Chrome in Dec 2026: menu names differ between versions, so the steps name the words to look for.
    const ua = navigator.userAgent;
    const macSafari = /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua) && !isIOS();
    const steps = isIOS()
      ? [`Tap the Share button ${share}. If you don’t see it, tap ••• next to the address bar first.`,
         'Tap “Add to Home Screen”. If it isn’t there, tap “View More”.', 'Tap “Add”.']
      : /Android/i.test(ua)
        ? ['Tap your browser’s menu (the three dots ⋮).', 'Tap “Install”, “Add to Home screen” or “Install and create shortcut”.']
        : macSafari
          ? ['In the menu bar, click File, then “Add to Dock”.']
          : ['Click the install icon at the right end of the address bar.', 'No icon? Open the browser menu (⋮ or •••) and look for “Install” or “Apps”.'];
    sheet('Get the Bookworm app', `
      <div class="app-sheet">
        <img src="assets/img/brand/app-192.png" alt="" width="72" height="72">
        <p>No download, no app store. It’s on your home screen in seconds.</p>
      </div>
      <ol class="app-steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol>`);
  });
}

/* ---------------- pre-order countdown (set in the staff page: Shop settings → Pre-order closes) ---------------- */
// Any element with data-countdown shows a live "Pre-order closes in 1 day 23:59:59", ticking every second,
// and hides once the time has passed.
let endsAt = null, clockSkew = 0, ticking = false, synced = false, shopClosed = false;
const now = () => Date.now() + clockSkew;
// Pages where hitting zero should refresh, so "Add to cart" / "Checkout" turn off straight away.
// (Not the game or order pages: a refresh there would interrupt someone.)
const SHOP_PAGES = /(^\/$|index|shop|product|bundle|cart|checkout)(\.html)?$/;
export function timeLeft(ms, id = lang() === 'id') {
  const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400);
  const two = n => String(n).padStart(2, '0');
  const clock = `${two(Math.floor((s % 86400) / 3600))}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
  return d ? `${d} ${id ? 'hari' : d === 1 ? 'day' : 'days'} ${clock}` : clock;
}
export function paintCountdown() {
  const left = endsAt ? endsAt - now() : 0;
  const id = lang() === 'id';
  if (endsAt && left <= 0) {   // the time just ran out while the page was open
    endsAt = null; shopClosed = true;
    let again = false; try { again = sessionStorage.getItem('bw_closed_reload') === '1'; sessionStorage.setItem('bw_closed_reload', '1'); } catch { /* ignore */ }
    if (!again && SHOP_PAGES.test(location.pathname)) { setTimeout(() => location.reload(), 1200); }
  }
  for (const el of document.querySelectorAll('[data-countdown]')) {
    el.setAttribute('data-noi18n', '');   // written in the right language here, every second
    if (left <= 0) {
      const banner = el.closest('#announce');
      if (shopClosed && banner) { el.textContent = id ? 'Pre-order udah tutup' : 'Pre-order closed'; el.classList.add('soon', 'over'); el.hidden = false; }
      else el.hidden = true;
      continue;
    }
    // last-day push: say it out loud in the final 24 hours, louder in the final hour
    const push = left < 36e5 ? (id ? 'Jam terakhir! ' : 'Last hour! ') : left < 864e5 ? (id ? 'Hari terakhir! ' : 'Last day! ') : '';
    const text = `${push}${id ? 'Pre-order tutup dalam' : 'Pre-order closes in'} ${timeLeft(left, id)}`;
    if (el.textContent !== text) el.textContent = text;
    el.classList.toggle('soon', left < 864e5);   // last day: brighter
    el.hidden = false;
  }
  if (endsAt && left > 0 && !ticking) { ticking = true; tick(); }
  if (endsAt && !synced) { synced = true; syncClock(); }
}
// Ticks right after each new second starts, so the seconds change evenly.
function tick() { setTimeout(() => { paintCountdown(); if (endsAt && endsAt > now()) tick(); else ticking = false; }, 1000 - (now() % 1000) + 15); }
// A phone with its clock set wrong would show the wrong time left: compare with the website's own server clock.
function syncClock() {
  const t0 = Date.now();
  fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then(r => {
    const server = Date.parse(r.headers.get('date') || '');
    if (!server) return;
    const skew = server + 500 - (t0 + Date.now()) / 2;   // the header has whole seconds only: +0.5 s on average
    if (Math.abs(skew) > 5000) { clockSkew = skew; paintCountdown(); }   // only fix clocks that are clearly off
  }).catch(() => { /* offline: keep the phone's clock */ });
}

/* ---------------- phones: "Track order" is hidden in the full header, so a slim bar links to recent orders on this device ---------------- */
function orderBar(active) {
  if (active === 'track') return '';   // already on the order (or game) page
  const recent = myOrders().filter(o => Date.now() - new Date(o.at).getTime() < 60 * 864e5);   // last 60 days
  if (!recent.length) return '';
  const one = recent.length === 1 ? recent[0] : null;
  const href = one ? `order.html?c=${encodeURIComponent(one.code)}&t=${encodeURIComponent(one.token)}` : 'order.html';
  return `<a class="orderbar" href="${href}">${icon.bag}<span>${one ? 'Your order' : 'Your orders'}</span>
    <b data-noi18n>${one ? esc(one.code) : `(${recent.length})`}</b><span class="go">Track it →</span></a>`;
}

/* ---------------- header dice button: everyone can play; buyers go to their prize board, with rolls left ---------------- */
let gameInfo = null, gamePromise = null;
const GAME_KEY = 'bw_game';
const findGame = () => (gamePromise ||= lookUpGame());
// Link to this phone's prize board, or null if it has none (the game page uses this on the just-for-fun board).
export const myGameLink = () => findGame().then(g => g?.link || null);
async function lookUpGame() {
  if (MODE !== 'live') return null;
  const latest = myOrders()[0]?.code || '';   // a new order on this device means new rolls: don't trust the cache
  try { const c = JSON.parse(sessionStorage.getItem(GAME_KEY)); if (c && c.latest === latest && Date.now() - c.at < 60000) return (gameInfo = c.g || gameInfo); } catch { /* ignore */ }
  let g = null;
  for (const o of myOrders().slice(0, 5)) {
    try {
      const s = await api.getGame(o.code, o.token);
      if (s.order_cancelled) continue;
      g = { link: `game.html?c=${encodeURIComponent(o.code)}&t=${encodeURIComponent(o.token)}`, n: s.rolls_left, ready: s.prizes.some(z => z.status === 'ready') };
      break;
    } catch { /* deleted order or game not set up */ }
  }
  try { sessionStorage.setItem(GAME_KEY, JSON.stringify({ at: Date.now(), latest, g })); } catch { /* ignore */ }
  return (gameInfo = g || gameInfo);   // keep the board the game page already set

}
function paintGameBtn() {
  const b = document.getElementById('game-btn');
  if (!b) return;
  const g = gameInfo || { link: 'game.html', n: 0, ready: false, fun: true };   // no order: the just-for-fun board
  const id = lang() === 'id';
  b.href = g.link;
  b.classList.toggle('has', g.n > 0);
  const c = document.getElementById('game-count');
  c.textContent = g.n > 0 ? g.n : g.ready ? '!' : '';
  c.hidden = !c.textContent;
  const label = g.fun ? (id ? 'Main game Bookworm' : 'Play the Bookworm game')
    : g.n > 0 ? (id ? `Papan hadiah: sisa ${g.n} lemparan` : `Prize board: ${g.n} roll${g.n === 1 ? '' : 's'} left`) : (id ? 'Papan hadiah' : 'Prize board');
  b.setAttribute('aria-label', label); b.title = label;
}
// The game page calls this when a prize board opens and after each roll, so the header badge stays right
// (also when the board was opened from an order link on a device that didn't place the order).
export function setGameRolls(n, ready, link) {
  if (!gameInfo && !link) return;
  gameInfo = { ...(gameInfo || { link }), n, ready: !!ready };
  try { sessionStorage.setItem(GAME_KEY, JSON.stringify({ at: Date.now(), latest: myOrders()[0]?.code || '', g: gameInfo })); } catch { /* ignore */ }
  paintGameBtn();
}

export function updateCartCount(bump) {
  const el = document.getElementById('cart-count');
  if (!el) return;
  const n = cartCount();
  el.textContent = n; el.dataset.n = n;
  if (bump) { const b = el.closest('.cartbtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
}

/* ---------------- search ---------------- */
// Every word typed must appear in the title, author, format, number or description.
// Indonesian format words work too (magnetik, jepit). Best matches first: title starts with it, then a word in the title, then the author.
const fold = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const SYN = { clip: 'clip on clipon jepit', mag: 'magnetic magnetik magnet' };
export function searchDesigns(cat, q) {
  const words = fold(q).split(' ').filter(Boolean);
  if (!words.length) return [];
  const phrase = words.join(' ');
  const out = [];
  for (const d of cat.designs) {
    const hay = ' ' + fold([d.title, d.author, catName(cat, d.category), SYN[d.category],
      d.number ? `no ${d.number} ${String(d.number).padStart(2, '0')}` : '', d.is_custom ? 'custom own design sendiri' : '', d.description].join(' ')) + ' ';
    if (!words.every(w => hay.includes(w))) continue;
    const title = ' ' + fold(d.title), author = ' ' + fold(d.author);
    const rank = title.startsWith(' ' + phrase) ? 0 : title.includes(' ' + words[0]) ? 1 : author.includes(' ' + words[0]) ? 2 : 3;
    out.push([rank + (d.available ? 0 : 0.5), d.sort ?? 0, d]);
  }
  return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}

// Suggestions under the header search box, shown while typing.
let catP = null;
const headerCatalog = () => (catP ||= loadCatalog().catch(() => SEED));
let sugActive = -1;
function sugOptions() { return [...document.querySelectorAll('#suggest [role=option]')]; }
function sugHighlight(i) {
  const opts = sugOptions(), input = document.querySelector('#hsearch input');
  sugActive = opts.length ? (i + opts.length) % opts.length : -1;
  opts.forEach((o, n) => o.setAttribute('aria-selected', String(n === sugActive)));
  if (sugActive >= 0) { input.setAttribute('aria-activedescendant', opts[sugActive].id); opts[sugActive].scrollIntoView({ block: 'nearest' }); }
  else input.removeAttribute('aria-activedescendant');
}
function sugClose() {
  const box = document.getElementById('suggest');
  if (!box || box.hidden) return false;
  box.hidden = true; box.innerHTML = ''; sugActive = -1;
  const input = document.querySelector('#hsearch input');
  input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant');
  return true;
}
async function sugShow(q) {
  const box = document.getElementById('suggest'), input = document.querySelector('#hsearch input');
  if (!box) return;
  if (!q.trim()) { sugClose(); return; }
  const cat = await headerCatalog();
  if (input.value !== q) return;   // they kept typing
  const found = searchDesigns(cat, q);
  box.innerHTML = found.length
    ? found.slice(0, 6).map((d, i) => `
        <a class="sug" role="option" id="sug-${i}" aria-selected="false" href="product.html?id=${encodeURIComponent(d.id)}">
          <img src="${esc(thumbOf(d))}" alt="" loading="lazy">
          <span><b>${esc(d.title)}</b><small>${d.author ? esc(d.author) + ' · ' : ''}${esc(catName(cat, d.category))}${d.available ? '' : ' · Sold out'}</small></span>
        </a>`).join('') +
      `<a class="sug all" role="option" id="sug-all" aria-selected="false" href="shop.html?q=${encodeURIComponent(q.trim())}">See all results for “${esc(q.trim())}”</a>`
    : `<p class="sug none">No matches yet. Try a title or author.</p>`;
  box.hidden = false; sugActive = -1;
  input.setAttribute('aria-expanded', 'true');
}

/* ---------------- product helpers ---------------- */
export const thumbOf = d => d.thumb || d.images?.[0] || ideaHead(d.category);
export const catName = (cat, id) => cat.categories.find(c => c.id === id)?.name || id;
export const priceOf = (cat, d) => cat.categories.find(c => c.id === d.category)?.price || 0;
export const numLabel = d => (d.number ? 'No. ' + String(d.number).padStart(2, '0') : '');

// Browsers that can (Chrome on Android, Edge…) start loading a shop page as soon as a finger lands on its link,
// so it's ready by the time the finger lifts. Only browsing pages: never the cart, checkout, orders, game or staff page.
function loadAhead() {
  try {
    if (!HTMLScriptElement.supports?.('speculationrules')) return;
    const s = document.createElement('script');
    s.type = 'speculationrules';
    s.textContent = JSON.stringify({ prerender: [{
      where: { or: [{ href_matches: '/' }, { href_matches: '/index.html' }, { href_matches: '/shop.html' }, { href_matches: '/product.html' }, { href_matches: '/bundle.html' }] },
      eagerness: 'moderate' }] });
    document.head.append(s);
  } catch { /* just a speed-up */ }
}

export function productCard(d, cat, { add = true } = {}) {
  const price = priceOf(cat, d);
  const img = d.is_custom && !d.images?.length
    ? ideaArt('your idea', false, d.category)
    : `<img src="${esc(thumbOf(d))}" alt="${esc(d.title)} ${esc(catName(cat, d.category))} bookmark" loading="lazy">`;
  return `
    <article class="card cat-${esc(d.category)}">
      <div class="tile">
        ${d.number ? `<span class="no">${numLabel(d)}</span>` : ''}
        ${img}
        ${d.available ? '' : '<span class="badge soldout">Sold out</span>'}
      </div>
      ${d.images?.length ? `<button class="zoom" type="button" data-zoom="${esc(d.id)}" aria-label="Close-up of ${esc(d.title)}">${icon.zoom}</button>` : ''}
      <span class="kind" style="margin-top:10px">${esc(catName(cat, d.category))}</span>
      <h3><a href="product.html?id=${encodeURIComponent(d.id)}">${esc(d.title)}</a></h3>
      ${d.author ? `<p class="by book">${esc(d.author)}</p>` : ''}
      <div class="meta"><span class="price">${rp(price)}</span></div>
      ${add && d.available ? (d.is_custom
        ? `<a class="btn sm add" href="product.html?id=${encodeURIComponent(d.id)}">Customise</a>`
        : `<div class="add-slot" data-slot="${esc(d.id)}">${addControl(d.id)}</div>`) : ''}
    </article>`;
}

/* Add to cart on a card: a plain button until it's in the cart, then "− 2 +" with "in cart",
   so people scrolling the shop can see what they've already got and change it right there. */
const MAX_QTY = 200;
function addControl(id, n = singleQty(id)) {
  if (!n) return `<button class="btn sm add" type="button" data-add="${esc(id)}">Add to cart</button>`;
  return `<div class="stepper sm incart add" role="group" aria-label="In your cart">
      <button type="button" data-less="${esc(id)}" aria-label="${n === 1 ? 'Remove from cart' : 'One less'}">−</button>
      <output aria-live="polite">${n}</output>
      <button type="button" data-more="${esc(id)}" aria-label="One more" ${n >= MAX_QTY ? 'disabled' : ''}>+</button>
    </div><span class="incart-note">in cart</span>`;
}
function refreshAddSlots() {
  for (const slot of document.querySelectorAll('[data-slot]')) {
    const id = slot.dataset.slot, n = singleQty(id);
    if (+slot.dataset.n === n && slot.dataset.n != null) continue;
    const had = slot.contains(document.activeElement) ? (document.activeElement.dataset.less != null ? 'less' : 'more') : null;
    slot.dataset.n = n;
    slot.innerHTML = addControl(id, n);
    if (had) (slot.querySelector(n ? `[data-${had}]` : '[data-add]') || slot.querySelector('button'))?.focus();   // keep keyboard focus
  }
}
window.addEventListener('cart:change', refreshAddSlots);
window.addEventListener('pageshow', refreshAddSlots);   // back from the cart page: show the new numbers
document.addEventListener('click', e => {
  const more = e.target.closest('[data-more]'), less = e.target.closest('[data-less]');
  if (more) addSingle(more.dataset.more, 1);
  else if (less) takeOne(less.dataset.less);
});

export function bundleCard(b, cat, regularOf) {
  const reg = regularOf(b);
  const slotHtml = b.slots.map(s => `<span class="slot-ico ${esc(s)}"><i></i>${esc(catName(cat, s))}</span>`).join('<span>+</span>');
  return `
    <a class="bundle patch ${b.id === 'cm' ? 'pink' : b.slots[0] === 'clip' ? 'green' : 'clay'}" href="bundle.html?id=${encodeURIComponent(b.id)}">
      <span class="b-patch">Save ${rp(reg - b.price)}</span>
      <h3 style="font-size:26px">${esc(b.name)}</h3>
      <div class="slots">${slotHtml}</div>
      ${b.blurb ? `<p style="margin:0" class="muted">${esc(b.blurb)}</p>` : ''}
      <div class="prices"><span class="now">${rp(b.price)}</span><s>${rp(reg)}</s></div>
      <span class="btn sm" style="align-self:flex-start;margin-top:6px">${b.available ? 'Choose designs' : 'Unavailable'}</span>
    </a>`;
}

// "+1 dice roll on the prize board": every bookmark ordered = one roll, so show it the moment it goes in the cart.
export const rollNote = n => `<span class="roll-note">${icon.dice}<span>+${n} dice roll${n === 1 ? '' : 's'} on the prize board</span></span>`;

/* ---------------- toast ---------------- */
let toastTimer;
export function toast(html, { img, action } = {}) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status');
  t.innerHTML = `${img ? `<img src="${esc(img)}" alt="">` : ''}<p>${html}</p>${action ? `<a class="btn sm" href="${action.href}">${esc(action.label)}</a>` : ''}`;
  document.body.appendChild(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), 4200);
}

/* ---------------- sheet ---------------- */
export function sheet(title, bodyHtml, onMount) {
  const prev = document.activeElement;
  const el = document.createElement('div');
  el.className = 'sheet';
  el.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <header><h3>${esc(title)}</h3><button class="iconbtn" type="button" data-close aria-label="Close">${icon.close}</button></header>
      <div class="body">${bodyHtml}</div></div>`;
  const close = () => { el.remove(); document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(el);
  document.body.style.overflow = 'hidden';
  el.querySelector('[data-close]').focus();
  onMount?.(el.querySelector('.body'), close);
  return close;
}

// Visual design picker. Resolves with a design id (or null if dismissed).
export function pickDesign(cat, category, current) {
  return new Promise(resolve => {
    let done = false;
    const opts = cat.designs.filter(d => d.category === category);
    const html = `<div class="pick-grid">${opts.map(d => `
      <button type="button" data-id="${esc(d.id)}" aria-pressed="${d.id === current}" ${d.available ? '' : 'disabled'}>
        <span class="im">${d.is_custom && !d.images?.length ? `<img class="idea" src="${ideaHead(d.category)}" alt="">` : `<img src="${esc(thumbOf(d))}" alt="" loading="lazy">`}</span>
        <span>${esc(d.title)}${d.available ? '' : ' (sold out)'}</span>
      </button>`).join('')}</div>`;
    const close = sheet(`Choose a ${catName(cat, category).toLowerCase()} design`, html, body => {
      body.addEventListener('click', e => {
        const b = e.target.closest('button[data-id]');
        if (!b) return;
        done = true; close(); resolve(b.dataset.id);
      });
    });
    const obs = new MutationObserver(() => { if (!document.contains(document.querySelector('.pick-grid'))) { obs.disconnect(); if (!done) resolve(null); } });
    obs.observe(document.body, { childList: true });
  });
}

/* ---------------- zoom lightbox ---------------- */
// Opens with the whole picture on the same coloured background as the product tile (green clip-on, pink magnetic).
// Mouse: just move over the picture and it magnifies right where the mouse is (no clicking or scrolling).
// Touch: pinch with two fingers to zoom, drag with one finger to look around, double-tap to zoom in/out;
// swipe for the next photo when not zoomed in.
export function lightbox(images, start = 0, title = '', category = '') {
  if (!images.length) return;
  const Z = 2.4, MAX = 4;                           // hover zoom, and the most a pinch can zoom
  const hover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let i = start, s = 1, tx = 0, ty = 0;              // current zoom and shift of the picture (px, inside the frame)
  const el = document.createElement('div');
  el.className = 'lightbox';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Close-up');
  el.innerHTML = `
    <div class="lb-top"><span>${esc(title)} <span class="muted" style="color:#e9c9cf" id="lb-hint">${hover ? '· point at it to zoom' : '· pinch to zoom'}</span></span>
      <button class="iconbtn" type="button" data-close aria-label="Close close-up">${icon.close}</button></div>
    <div class="lb-stage">
      ${images.length > 1 ? `<button class="iconbtn lb-arrow prev" type="button" aria-label="Previous">${icon.left}</button><button class="iconbtn lb-arrow next" type="button" aria-label="Next">${icon.right}</button>` : ''}
      <div class="lb-frame${/^(clip|mag)$/.test(category) ? ' cat-' + category : ''}"><img alt="" draggable="false"></div>
    </div>
    <div class="lb-nav">${images.length > 1 ? images.map((src, k) => `<button type="button" data-k="${k}" aria-label="Image ${k + 1}"><img src="${esc(src)}" alt=""></button>`).join('') : ''}</div>`;
  const frame = el.querySelector('.lb-frame');
  const img = frame.querySelector('img');
  // The picture fills the frame; zoom = scale s from its top-left corner, then shift by tx/ty.
  // Shifts are kept so the picture always covers the frame (no empty gaps at the edges).
  const box = () => frame.getBoundingClientRect();
  const fit = () => { const r = box(); tx = Math.min(0, Math.max(r.width - r.width * s, tx)); ty = Math.min(0, Math.max(r.height - r.height * s, ty)); };
  const paint = (smooth = true) => {
    frame.classList.toggle('panning', !smooth);
    img.style.transformOrigin = '0 0';
    img.style.transform = s > 1 ? `translate(${tx}px, ${ty}px) scale(${s})` : '';
    frame.classList.toggle('zoomed', s > 1);
  };
  // zoom to `to`, keeping the spot at screen point (x, y) where it is
  const zoomAt = (to, x, y, smooth = true) => {
    const r = box(), px = x - r.left, py = y - r.top;
    const cx = (px - tx) / s, cy = (py - ty) / s;       // that spot on the unzoomed picture
    s = Math.max(1, Math.min(MAX, to)); tx = px - cx * s; ty = py - cy * s;
    if (s === 1) { tx = 0; ty = 0; }
    fit(); paint(smooth);
  };
  const unzoom = () => { s = 1; tx = 0; ty = 0; paint(true); };
  const show = k => {
    i = (k + images.length) % images.length;
    frame.classList.add('still'); s = 1; tx = 0; ty = 0; paint(true); img.src = images[i];
    requestAnimationFrame(() => requestAnimationFrame(() => frame.classList.remove('still')));
    el.querySelectorAll('.lb-nav button').forEach((b, n) => b.setAttribute('aria-current', n === i));
  };

  // mouse: magnifier follows the pointer
  // (moves the zoom spot itself, so it follows the mouse instantly; only zooming in and out is animated)
  frame.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = box();
    img.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`;
    img.style.transform = `scale(${Z})`; frame.classList.add('zoomed');
  });
  frame.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { img.style.transform = ''; frame.classList.remove('zoomed'); } });

  // touch / pen: pinch, drag, double-tap, swipe
  const fingers = new Map();
  let one = null, pinch = null, moved = false, lastTap = null;
  const dist = ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y);
  const mid = ([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const startOne = p => { one = { x: p.x, y: p.y, tx, ty, t: Date.now() }; };
  frame.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    try { frame.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 1) { startOne({ x: e.clientX, y: e.clientY }); moved = false; }
    if (fingers.size === 2) { const f = [...fingers.values()]; pinch = { d: dist(f), m: mid(f), s, tx, ty }; one = null; moved = true; }
  });
  frame.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && fingers.size >= 2) {
      // pinch: zoom by how far the fingers spread, around the point between them (which can also move)
      const f = [...fingers.values()].slice(0, 2), m = mid(f), r = box();
      const cx = (pinch.m.x - r.left - pinch.tx) / pinch.s, cy = (pinch.m.y - r.top - pinch.ty) / pinch.s;
      s = Math.max(1, Math.min(MAX, pinch.s * dist(f) / pinch.d));
      tx = m.x - r.left - cx * s; ty = m.y - r.top - cy * s;
      fit(); paint(false);
    } else if (one) {
      const dx = e.clientX - one.x, dy = e.clientY - one.y;
      if (Math.abs(dx) + Math.abs(dy) > 8) moved = true;
      if (s > 1 && moved) { tx = one.tx + dx; ty = one.ty + dy; fit(); paint(false); }   // look around
    }
  });
  const lift = e => {
    if (!fingers.has(e.pointerId)) return;
    fingers.delete(e.pointerId);
    if (pinch) {
      if (fingers.size === 1) { pinch = null; startOne([...fingers.values()][0]); }   // carry on dragging with the other finger
      else if (!fingers.size) pinch = null;
      if (s < 1.08) unzoom(); else paint(true);
      return;
    }
    if (!one || fingers.size) return;
    const dx = e.clientX - one.x, quick = Date.now() - one.t < 300; one = null;
    if (!moved && quick) {
      // double-tap: zoom in there, or back out
      const now = Date.now();
      if (lastTap && now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40) {
        lastTap = null; if (s > 1) unzoom(); else zoomAt(2.5, e.clientX, e.clientY);
      } else lastTap = { t: now, x: e.clientX, y: e.clientY };
      return;
    }
    if (s === 1 && Math.abs(dx) > 50 && images.length > 1) show(i + (dx < 0 ? 1 : -1));   // swipe
    else paint(true);
  };
  frame.addEventListener('pointerup', lift);
  frame.addEventListener('pointercancel', lift);
  const close = () => { el.remove(); document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  const onKey = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); };
  el.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) close();
    else if (e.target.closest('.prev')) show(i - 1);
    else if (e.target.closest('.next')) show(i + 1);
    else if (e.target.closest('[data-k]')) show(+e.target.closest('[data-k]').dataset.k);
  });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(el);
  document.body.style.overflow = 'hidden';
  show(start);
  el.querySelector('[data-close]').focus();
}

/* small stepper widget */
export function stepperHtml(value, { min = 1, max = 200, sm = false, label = 'Quantity' } = {}) {
  return `<div class="stepper ${sm ? 'sm' : ''}" data-min="${min}" data-max="${max}">
    <button type="button" data-step="-1" aria-label="Decrease" ${value <= min ? 'disabled' : ''}>−</button>
    <input type="number" inputmode="numeric" value="${value}" min="${min}" max="${max}" aria-label="${esc(label)}">
    <button type="button" data-step="1" aria-label="Increase" ${value >= max ? 'disabled' : ''}>+</button></div>`;
}
export function bindStepper(root, onChange) {
  const input = root.querySelector('input');
  const min = +root.dataset.min, max = +root.dataset.max;
  const set = v => {
    v = Math.max(min, Math.min(max, Math.round(+v) || min));
    input.value = v;
    root.querySelector('[data-step="-1"]').disabled = v <= min;
    root.querySelector('[data-step="1"]').disabled = v >= max;
    onChange?.(v);
  };
  root.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) set(+input.value + +b.dataset.step); });
  input.addEventListener('change', () => set(input.value));
  return { get: () => +input.value, set };
}

export function fatal(el, msg) {
  el.innerHTML = `<div class="empty wrap"><img src="${WORM}" alt=""><h2>Hmm.</h2><p>${esc(msg)}</p><a class="btn" href="shop.html">Back to the shop</a></div>`;
}
