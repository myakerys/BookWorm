// Bookworm app helper (service worker). It lets phones install the site as an app, and keeps a copy of
// what was already opened so pages load fast and still open on a weak connection.
//  • Pages: always asked from the internet first (so changes show up straight away); the saved copy is only
//    used when there's no connection.
//  • Scripts and styles: they carry a version (?v=…, from tools/stamp.ps1), so a saved copy is always right.
//  • Pictures, sounds and fonts: the saved copy shows at once and is refreshed in the background.
// The database (orders, stock, the game) is never saved here: it always comes live from Supabase.
// Change CACHE only to throw away every saved copy (e.g. if something ever looks stuck).
const CACHE = 'bookworm-1';
const BASE = new URL('./', self.location).pathname;   // "/" on the live site

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;   // (sounds are sometimes fetched in pieces: leave those alone)
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    const path = url.pathname.slice(BASE.length);
    if (req.mode === 'navigate') return e.respondWith(page(req));
    if (/^assets\/(js|css)\//.test(path) && url.searchParams.has('v')) return e.respondWith(versioned(req, url));
    if (/^assets\/(img|sfx)\//.test(path)) return e.respondWith(fresh(req, e));
    return;   // anything else: the normal way
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') e.respondWith(fresh(req, e));
});

async function page(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok && res.type === 'basic') cache.put(req, res.clone());
    return res;
  } catch {
    return (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true })) || (await cache.match(BASE)) || offline();
  }
}

async function versioned(req, url) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) {
    await cache.put(req, res.clone());
    // drop older versions of the same file
    for (const k of await cache.keys()) {
      const u = new URL(k.url);
      if (u.pathname === url.pathname && u.search !== url.search) cache.delete(k);
    }
  }
  return res;
}

async function fresh(req, e) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  const update = fetch(req).then(res => { if (res.ok && (res.type === 'basic' || res.type === 'cors')) cache.put(req, res.clone()); return res; });
  if (hit) { e.waitUntil(update.catch(() => {})); return hit; }
  return update;
}

const offline = () => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bookworm · offline</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#fbf6ef;color:#4a1d24;font:17px/1.5 system-ui,sans-serif;text-align:center;padding:24px">
<div><h1 style="margin:0 0 8px;font-size:28px">You’re offline</h1><p style="margin:0 0 18px">Bookworm needs the internet for this page. Check your connection and try again.</p>
<button onclick="location.reload()" style="font:inherit;font-weight:700;padding:10px 22px;border-radius:999px;border:2px solid #4a1d24;background:#b4506a;color:#fbf6ef">Try again</button></div>`,
  { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
