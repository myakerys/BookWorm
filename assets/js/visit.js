// Visit stats and invite links.
// Stats: nothing personal is sent. Each device gets a random id, so the staff page can count visitors.
// Not counted: the preview / local copy, and any browser that has signed in to the staff page.
import { api, MODE, myOrders } from './api.js?v=202612101830';

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$|\.(localhost|test)$/.test(location.hostname);
const ON = MODE === 'live' && !LOCAL;

const store = {
  get: (k, s = localStorage) => { try { return s.getItem(k); } catch { return null; } },
  set: (k, v, s = localStorage) => { try { s.setItem(k, v); } catch { /* private mode */ } },
};

function visitor() {
  let v = store.get('bw_vid');
  if (!v || !/^[a-z0-9]{8,40}$/.test(v)) {
    v = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/[^a-z0-9]/g, '').slice(0, 32);
    store.set('bw_vid', v);
  }
  return v;
}

const pageName = () => { const n = (location.pathname.split('/').pop() || '').replace(/\.html$/, ''); return !n || n === 'index' ? 'home' : n; };
const itemOnPage = () => (['product', 'bundle'].includes(pageName()) ? new URLSearchParams(location.search).get('id') || '' : '');

// Where this visit came from (only worked out on the first page of a visit).
function whereFrom() {
  const q = new URLSearchParams(location.search);
  if (q.get('ref')) return 'invite';
  const utm = (q.get('utm_source') || '').toLowerCase().trim();
  if (utm) return utm.slice(0, 30);
  let h = '';
  try { h = new URL(document.referrer).hostname.toLowerCase(); } catch { /* no referrer */ }
  if (!h || h === location.hostname) return 'direct';
  const known = [[/instagram/, 'instagram'], [/whatsapp|wa\.me/, 'whatsapp'], [/google\./, 'google'], [/facebook|^fb\.|^m\.me$/, 'facebook'],
    [/^t\.co$|twitter|^x\.com$/, 'x / twitter'], [/tiktok/, 'tiktok'], [/linktr\.ee/, 'linktree'], [/bing\./, 'bing'], [/line\.me/, 'line']];
  for (const [re, name] of known) if (re.test(h)) return name;
  return h.replace(/^www\./, '').slice(0, 30);
}

const counting = () => ON && store.get('bw_notrack') !== '1';
const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
let pv = '';   // this page view's random id, so its time on screen can be added to it

export function track(kind, item = '') {
  try {
    if (!counting()) return;
    // a page loaded ahead of time (see ui.js) only counts once the visitor actually opens it
    if (document.prerendering) { document.addEventListener('prerenderingchange', () => track(kind, item), { once: true }); return; }
    let source = '';
    if (kind === 'view' && !store.get('bw_src', sessionStorage)) { source = whereFrom(); store.set('bw_src', source, sessionStorage); }
    if (kind === 'view') { pv = newId(); onScreen = 0; sent = -1; since = document.visibilityState === 'visible' ? Date.now() : 0; }
    const mobile = matchMedia('(max-width: 719px)').matches || /Mobi|Android|iPhone/i.test(navigator.userAgent);
    api.track({ visitor: visitor(), kind, page: pageName(), item: item || (kind === 'view' ? itemOnPage() : ''), source, mobile, pv: kind === 'view' ? pv : '' })
      .catch(() => { /* never mind */ });
    if (kind === 'view') sendLeftovers();
  } catch { /* stats must never break the page */ }
}

/* ---------------- time on page ----------------
   Only the time the page is actually on screen counts (not a tab left in the background), up to 30 minutes.
   It's sent whenever the page goes out of view: leaving, switching apps or tabs, locking the phone.
   It's also kept on the device until the next page view, in case the phone cut it off while leaving. */
let onScreen = 0, since = 0, sent = -1;
const LEFT_KEY = 'bw_pv_time';
function sendTime() {
  if (!pv || !counting()) return;
  if (since) { onScreen += Date.now() - since; since = 0; }
  const secs = Math.min(1800, Math.round(onScreen / 1000));
  if (secs < 1 || secs === sent) return;   // (leaving fires two events: send once)
  sent = secs;
  const p = { visitor: visitor(), kind: 'time', pv, secs };
  try {
    const left = JSON.parse(store.get(LEFT_KEY) || '[]').filter(x => x.pv !== pv);
    store.set(LEFT_KEY, JSON.stringify([...left, p].slice(-10)));
  } catch { /* ignore */ }
  api.track(p).catch(() => { /* kept for next time */ });
}
function sendLeftovers() {
  try {
    const left = JSON.parse(store.get(LEFT_KEY) || '[]');
    localStorage.removeItem(LEFT_KEY);
    left.filter(x => x.pv !== pv).forEach(x => api.track(x).catch(() => { /* never mind */ }));
  } catch { /* ignore */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') sendTime();
  else if (pv && !since) since = Date.now();
});
addEventListener('pagehide', sendTime);
// back / forward buttons can bring a page back from memory: that's a new view of it
addEventListener('pageshow', e => { if (e.persisted && pv) track('view'); });

// Staff browsers aren't counted (the staff page calls this after signing in).
export const dontTrackThisBrowser = () => store.set('bw_notrack', '1');

/* ---------------- invite a friend ---------------- */
const REF_KEY = 'bw_ref';
// A visit with ?ref=BW-0004 remembers the code for 30 days, so it still counts if they order later.
export function rememberRef() {
  const r = (new URLSearchParams(location.search).get('ref') || '').trim().toUpperCase();
  if (!/^BW-\d{3,7}$/.test(r)) return;
  if (myOrders().some(o => o.code === r)) return;   // opened their own share link
  store.set(REF_KEY, JSON.stringify({ code: r, at: Date.now() }));
}
export function savedRef() {
  try {
    const x = JSON.parse(store.get(REF_KEY));
    if (x?.code && Date.now() - x.at < 30 * 864e5 && !myOrders().some(o => o.code === x.code)) return x.code;
  } catch { /* ignore */ }
  return '';
}
export const forgetRef = () => { try { localStorage.removeItem(REF_KEY); } catch { /* ignore */ } };
// The shop's home page with the customer's order code as the invite.
export const inviteLink = code => new URL(`./?ref=${encodeURIComponent(code)}`, location.href).href;
