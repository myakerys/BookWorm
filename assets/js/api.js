// Backend adapter.
//  • LIVE mode  — config.js has Supabase keys: real database, storage and login.
//  • PREVIEW mode — no keys yet: everything is kept in this browser only, so the
//    whole flow can be tried before the database exists. Nothing is sent anywhere.
import { CONFIG, IS_LIVE } from './config.js?v=202612101731';
import { SEED } from './seed.js?v=202612101731';
import { priceCart, orderItems } from './pricing.js?v=202612101731';

export const MODE = IS_LIVE ? 'live' : 'preview';

const ERRORS = {
  STORE_CLOSED: 'Orders are closed right now. Follow @bookwormera_ for the next drop.',
  BAD_NAME: 'Please enter your name.',
  BAD_CONTACT: 'Please enter a valid WhatsApp number.',
  BAD_FULFILLMENT: 'Choose pick-up or delivery.',
  BAD_ADDRESS: 'Please enter your delivery address.',
  BAD_PAYMENT: 'Choose how you’d like to pay.',
  EMPTY_CART: 'Your cart is empty.',
  INCOMPLETE_BUNDLE: 'One of your bundles is missing a design. Please check your cart.',
  CUSTOM_NOTE: 'Please describe every custom design.',
  CUSTOM_LEVEL: 'Pick how detailed each custom design is. Please check your cart.',
  UNAVAILABLE: 'Something in your cart just sold out. Please check your cart.',
  BAD_QTY: 'Please check the quantities in your cart.',
  RATE_LIMIT: 'Too many orders from this number in the last hour. Message us on WhatsApp instead.',
  NOT_FOUND: 'We couldn’t find that order. Check the link and try again.',
  DESIGN_CLOSED: 'This order can’t take new design files any more. Send it to us on WhatsApp.',
  NO_ROLLS: 'No dice left. Every bookmark you order gives you another roll.',
  GAME_CLOSED: 'This order was cancelled, so it can’t roll dice.',
  GAME_LIVE_ONLY: 'The board game needs the live database.',
};
export function friendlyError(e) {
  const msg = String(e?.message || e || '');
  if (/invalid input syntax for type uuid/i.test(msg)) return ERRORS.NOT_FOUND;
  const key = Object.keys(ERRORS).find(k => msg.includes(k));
  if (key) return ERRORS[key];
  if (/Failed to fetch|NetworkError|network/i.test(msg)) return 'No connection. Check your internet and try again.';
  return 'Something went wrong. Please try again, or message us on WhatsApp.';
}

/* ---------------- shared helpers ---------------- */
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const clone = o => JSON.parse(JSON.stringify(o));

// Shrinks photos before upload (phone photos are often 5–10 MB).
export async function compressImage(file, { max = 1600, type = 'image/jpeg', quality = 0.85 } = {}) {
  if (!file.type.startsWith('image/')) return file;
  try {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * s); canvas.height = Math.round(bmp.height * s);
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(r => canvas.toBlob(r, type, quality));
    return blob || file;
  } catch { return file; } // e.g. HEIC on browsers that can't decode it: upload as-is
}
const blobToDataUrl = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
const extOf = b => ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf', 'image/heic': 'heic', 'image/heif': 'heif' }[b.type] || 'bin');

/* ---------------- my orders (this device) ---------------- */
export function rememberOrder(o) {
  const list = read('bw_my_orders', []).filter(x => x.code !== o.code);
  list.unshift({ code: o.code, token: o.token, total: o.total, at: new Date().toISOString() });
  write('bw_my_orders', list.slice(0, 20));
}
export const myOrders = () => read('bw_my_orders', []);

/* ================= LIVE (Supabase) ================= */
let sbPromise;
function sb() {
  sbPromise ||= import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm')
    .then(({ createClient }) => createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY));
  return sbPromise;
}
const must = ({ data, error }) => { if (error) throw error; return data; };

const live = {
  async getCatalog() {
    const c = await sb();
    const [settings, categories, designs, bundles] = await Promise.all([
      c.from('settings').select('*').eq('id', 1).single().then(must),
      c.from('categories').select('*').order('sort').then(must),
      c.from('designs').select('*').order('sort').then(must),
      c.from('bundles').select('*').order('sort').then(must),
    ]);
    return { settings, categories, designs, bundles };
  },
  async placeOrder(payload) {
    const c = await sb();
    return must(await c.rpc('place_order', { p: payload }));
  },
  async getOrder(code, token) {
    const c = await sb();
    const o = must(await c.rpc('get_order', { p_code: code, p_token: token }));
    if (!o) throw new Error('NOT_FOUND');
    return o;
  },
  async uploadProof(code, token, file) {
    const c = await sb();
    const blob = await compressImage(file);
    const path = `${code}/${token}/proof-${Date.now()}.${extOf(blob)}`;
    must(await c.storage.from('proofs').upload(path, blob, { contentType: blob.type || 'application/octet-stream', upsert: false }));
    must(await c.rpc('submit_payment_proof', { p_code: code, p_token: token, p_path: path }));
    return path;
  },
  // The customer's own design for a custom bookmark: kept at full quality (no compression).
  async uploadDesign(code, token, blob, name, label) {
    const c = await sb();
    const type = blob.type || (/\.pdf$/i.test(name) ? 'application/pdf' : /\.hei[cf]$/i.test(name) ? 'image/heic' : 'application/octet-stream');
    const path = `${code}/${token}/design-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${extOf({ type })}`;
    must(await c.storage.from('designs').upload(path, blob, { contentType: type, upsert: false }));
    return must(await c.rpc('add_design_file', { p_code: code, p_token: token, p_path: path, p_name: name || 'design', p_label: label || '' }));
  },
  // Bookworm board (snakes & ladders): dice are rolled on the server.
  async getGame(code, token) { const c = await sb(); return must(await c.rpc('get_game', { p_code: code, p_token: token })); },
  async rollDice(code, token) { const c = await sb(); return must(await c.rpc('roll_dice', { p_code: code, p_token: token })); },
  // Invite a friend: links the new order to the order code from the share link.
  async setOrderRef(code, token, ref) { const c = await sb(); return must(await c.rpc('set_order_ref', { p_code: code, p_token: token, p_ref: ref })); },
  // Order notifications: this device's push subscription, linked to one order.
  async pushSubscribe(code, token, sub, lang) {
    const c = await sb(), k = sub.toJSON().keys;
    must(await c.rpc('push_subscribe', { p_code: code, p_token: token, p_endpoint: sub.endpoint, p_p256dh: k.p256dh, p_auth: k.auth, p_lang: lang }));
  },
  async pushUnsubscribe(code, token, endpoint) { const c = await sb(); must(await c.rpc('push_unsubscribe', { p_code: code, p_token: token, p_endpoint: endpoint })); },
  // Sent straight (no database library needed), and with keepalive so it still arrives when the visitor is leaving the page.
  async track(p) {
    await fetch(`${CONFIG.SUPABASE_URL}/rest/v1/rpc/track`, {
      method: 'POST', keepalive: true,
      headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: `Bearer ${CONFIG.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p }),
    });
  },
  admin: {
    async prizes() { const c = await sb(); return must(await c.rpc('admin_prizes')); },
    async stats(days) { const c = await sb(); return must(await c.rpc('admin_stats', { p_days: days })); },
    async visits(days) { const c = await sb(); return must(await c.rpc('admin_visits', { p_days: days })); },
    async redeemPrize(id, redeemed) { const c = await sb(); must(await c.rpc('admin_redeem_prize', { p_id: id, p_redeemed: redeemed })); },
    async me() { const c = await sb(); return must(await c.rpc('admin_me')); },
    async team() { const c = await sb(); return must(await c.rpc('admin_team')); },
    async changes(limit = 300) { const c = await sb(); return must(await c.rpc('admin_changes', { p_limit: limit })); },
    // Pick-up reminder to everyone who turned on order notifications (orders not collected or cancelled).
    async remindPickup(text) { const c = await sb(); const { data, error } = await c.functions.invoke('push-order', { body: { action: 'remind', text } }); if (error) throw error; return data; },
    async setMyName(name) { const c = await sb(); must(await c.rpc('set_my_name', { p_name: name })); },
    async session() {
      const c = await sb();
      const { data } = await c.auth.getSession();
      if (!data.session) return null;
      const ok = must(await c.rpc('is_admin'));
      return ok ? data.session.user : { notAdmin: true, email: data.session.user.email };
    },
    async signIn(email, password) {
      const c = await sb();
      must(await c.auth.signInWithPassword({ email, password }));
      return this.session();
    },
    async signOut() { const c = await sb(); await c.auth.signOut(); },
    async listOrders() {
      const c = await sb();
      return must(await c.from('orders').select('*').order('created_at', { ascending: false }).limit(1000));
    },
    async updateOrder(id, patch) {
      const c = await sb();
      return must(await c.from('orders').update(patch).eq('id', id).select().single());
    },
    async proofUrl(path) {
      const c = await sb();
      return must(await c.storage.from('proofs').createSignedUrl(path, 3600)).signedUrl;
    },
    async designUrl(path, download) {
      const c = await sb();
      return must(await c.storage.from('designs').createSignedUrl(path, 3600, download ? { download } : undefined)).signedUrl;
    },
    async saveDesign(d) { const c = await sb(); return must(await c.from('designs').upsert(d).select().single()); },
    async deleteDesign(id) { const c = await sb(); must(await c.from('designs').delete().eq('id', id)); },
    async saveCategory(cat) { const c = await sb(); return must(await c.from('categories').upsert(cat).select().single()); },
    async saveBundle(b) { const c = await sb(); return must(await c.from('bundles').upsert(b).select().single()); },
    async deleteBundle(id) { const c = await sb(); must(await c.from('bundles').delete().eq('id', id)); },
    async saveSettings(s) { const c = await sb(); return must(await c.from('settings').update(s).eq('id', 1).select().single()); },
    async uploadImage(file, folder) {
      const c = await sb();
      const blob = await compressImage(file, { max: 1600, type: file.type === 'image/png' ? 'image/png' : 'image/jpeg', quality: 0.9 });
      const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${extOf(blob)}`;
      must(await c.storage.from('products').upload(path, blob, { contentType: blob.type, upsert: false }));
      return c.storage.from('products').getPublicUrl(path).data.publicUrl;
    },
    async onOrderChange(cb) {
      const c = await sb();
      return c.channel('orders-feed')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, payload => cb(payload))
        .subscribe();
    },
  },
};

/* ================= PREVIEW (this browser only) ================= */
const demoCatalog = () => read('bw_demo_catalog', null) || clone(SEED);
const saveDemoCatalog = cat => write('bw_demo_catalog', cat);

const preview = {
  async getCatalog() { return demoCatalog(); },
  async placeOrder(p) {
    const cat = demoCatalog();
    if (!applyDeadline(cat.settings).store_open) throw new Error('STORE_CLOSED');
    const c = p.customer || {};
    if (!c.name || c.name.trim().length < 2) throw new Error('BAD_NAME');
    const digits = (c.contact || '').replace(/\D/g, '');
    if (digits.length < 9 || digits.length > 15) throw new Error('BAD_CONTACT');
    if (!['pickup', 'delivery'].includes(p.fulfillment)) throw new Error('BAD_FULFILLMENT');
    if (p.fulfillment === 'delivery' && (p.address || '').trim().length < 5) throw new Error('BAD_ADDRESS');
    if (!['transfer', 'cod'].includes(p.payment_method)) throw new Error('BAD_PAYMENT');
    if (!p.lines?.length) throw new Error('EMPTY_CART');
    const priced = priceCart(p.lines, cat);
    if (!priced.ok) throw new Error(priced.rows.some(r => /detailed/i.test(r.problem || '')) ? 'CUSTOM_LEVEL' : priced.rows.some(r => /custom/i.test(r.problem || '')) ? 'CUSTOM_NOTE' : 'INCOMPLETE_BUNDLE');
    const seq = read('bw_demo_seq', 0) + 1; write('bw_demo_seq', seq);
    const order = {
      id: seq, code: 'BW-' + String(seq).padStart(4, '0'), token: crypto.randomUUID?.() || String(Math.random()).slice(2),
      created_at: new Date().toISOString(), customer_name: c.name.trim(), contact: c.contact.trim(), instagram: (c.instagram || '').trim(),
      fulfillment: p.fulfillment, address: (p.address || '').trim(), notes: (p.notes || '').trim(), payment_method: p.payment_method,
      payment_status: 'unpaid', status: 'pending', proof_path: null, admin_note: '',
      items: orderItems(priced), regular_total: priced.regular, discount: priced.savings, total: priced.total,
    };
    const orders = read('bw_demo_orders', []); orders.unshift(order);
    if (!write('bw_demo_orders', orders)) throw new Error('Storage full');
    return { code: order.code, token: order.token, total: order.total };
  },
  async getOrder(code, token) {
    const o = read('bw_demo_orders', []).find(x => x.code === code && x.token === token);
    if (!o) throw new Error('NOT_FOUND');
    const { admin_note, ...pub } = o; return { ...pub, has_proof: !!o.proof_path };
  },
  async uploadProof(code, token, file) {
    const orders = read('bw_demo_orders', []);
    const o = orders.find(x => x.code === code && x.token === token);
    if (!o) throw new Error('NOT_FOUND');
    const blob = await compressImage(file, { max: 900, quality: 0.7 });
    o.proof_path = blob.type.startsWith('image/') ? await blobToDataUrl(blob) : 'preview-file.' + extOf(blob);
    o.payment_status = 'proof_submitted';
    if (!write('bw_demo_orders', orders)) throw new Error('Storage full');
    return o.proof_path;
  },
  async uploadDesign(code, token, blob, name, label) {
    const orders = read('bw_demo_orders', []);
    const o = orders.find(x => x.code === code && x.token === token);
    if (!o) throw new Error('NOT_FOUND');
    const small = blob.type?.startsWith('image/') ? await blobToDataUrl(await compressImage(blob, { max: 700, quality: 0.7 })) : 'preview-file';
    (o.design_files ||= []).push({ path: small, name, label, at: new Date().toISOString() });
    if (!write('bw_demo_orders', orders)) throw new Error('Storage full');
    return o.design_files;
  },
  async getGame() { throw new Error('GAME_LIVE_ONLY'); },
  async rollDice() { throw new Error('GAME_LIVE_ONLY'); },
  async setOrderRef() { return false; },
  async pushSubscribe() { throw new Error('Notifications need the live shop.'); },
  async pushUnsubscribe() {},
  async track() { /* no stats in preview */ },
  admin: {
    async prizes() { return []; },
    async stats() { return { visitors: 0, views: 0, mobile: 0, adders: 0, checkouts: 0, buyers: 0, days: [], items: [], sources: [], invites: 0 }; },
    async visits() { return { pages: [], items: [], events: [], firsts: {} }; },
    async redeemPrize() { /* nothing in preview */ },
    async me() { const u = read('bw_demo_admin', {}); return { name: u.name || '', owner: true }; },
    async team() { const u = read('bw_demo_admin', {}); return [{ name: u.name || '', owner: true, me: true, since: new Date().toISOString() }]; },
    async changes() { return []; },
    async remindPickup() { return { sent: 0, devices: 0 }; },
    async setMyName(name) { const u = read('bw_demo_admin', {}); u.name = name; write('bw_demo_admin', u); },
    async session() { return read('bw_demo_admin', null); },
    async signIn(email) { const u = { email: email || 'preview@bookworm', preview: true }; write('bw_demo_admin', u); return u; },
    async signOut() { localStorage.removeItem('bw_demo_admin'); },
    async listOrders() { return read('bw_demo_orders', []); },
    async updateOrder(id, patch) {
      const orders = read('bw_demo_orders', []);
      const o = orders.find(x => x.id === id); Object.assign(o, patch); write('bw_demo_orders', orders); return o;
    },
    async proofUrl(path) { return path; },
    async designUrl(path) { return path; },
    async saveDesign(d) { const cat = demoCatalog(); const i = cat.designs.findIndex(x => x.id === d.id); i >= 0 ? cat.designs[i] = { ...cat.designs[i], ...d } : cat.designs.push(d); cat.designs.sort((a, b) => a.sort - b.sort); saveDemoCatalog(cat); return d; },
    async deleteDesign(id) { const cat = demoCatalog(); cat.designs = cat.designs.filter(x => x.id !== id); saveDemoCatalog(cat); },
    async saveCategory(c) { const cat = demoCatalog(); Object.assign(cat.categories.find(x => x.id === c.id), c); saveDemoCatalog(cat); return c; },
    async saveBundle(b) { const cat = demoCatalog(); const i = cat.bundles.findIndex(x => x.id === b.id); i >= 0 ? cat.bundles[i] = { ...cat.bundles[i], ...b } : cat.bundles.push(b); saveDemoCatalog(cat); return b; },
    async deleteBundle(id) { const cat = demoCatalog(); cat.bundles = cat.bundles.filter(x => x.id !== id); saveDemoCatalog(cat); },
    async saveSettings(s) { const cat = demoCatalog(); Object.assign(cat.settings, s); saveDemoCatalog(cat); return cat.settings; },
    async uploadImage(file) { return blobToDataUrl(await compressImage(file, { max: 700, type: file.type === 'image/png' ? 'image/png' : 'image/jpeg', quality: 0.8 })); },
    async onOrderChange(cb) { window.addEventListener('storage', e => { if (e.key === 'bw_demo_orders') cb({}); }); },
  },
};

export const api = IS_LIVE ? live : preview;

// Once the pre-order closing time has passed, the shop counts as closed: people can still look around
// and play the game, but can't order. (The database refuses late orders too.)
export function applyDeadline(s) {
  if (s && s.store_open && s.preorder_ends && Date.now() >= Date.parse(s.preorder_ends)) { s.store_open = false; s.preorder_over = true; }
  return s;
}

/* catalog cache for snappy page loads (refreshed every minute) */
// raw: the staff page wants the settings exactly as saved (its "Taking orders" box must not untick itself).
// The shop's own product photos also exist as much smaller .webp files (same size and sharpness), so visitors get those.
// The database keeps the .png names; the staff page (raw) sees them unchanged.
const lighter = u => (typeof u === 'string' ? u.replace(/^(assets\/img\/products\/[\w-]+)\.png(\?.*)?$/, '$1.webp') : u);
function useWebp(v) {
  for (const d of v.designs || []) { if (Array.isArray(d.images)) d.images = d.images.map(lighter); d.thumb = lighter(d.thumb); }
  return v;
}
export async function loadCatalog({ fresh = false, raw = false } = {}) {
  const k = 'bw_cat_cache_' + MODE;
  const out = v => (raw ? v : (applyDeadline(v.settings), useWebp(v)));
  // Kept on the device (not just this tab), so a visit that opens in a new tab is quick too.
  const fetchAndKeep = async () => {
    const v = await api.getCatalog();
    try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), v })); } catch { /* ignore */ }
    return v;
  };
  if (!fresh && IS_LIVE) {
    try {
      const c = JSON.parse(localStorage.getItem(k));
      const age = c ? Date.now() - c.t : Infinity;
      if (age < 60_000) return out(c.v);
      // Up to an hour old: show the page straight away with what we have, and quietly fetch the latest for the next
      // page. (Checkout always loads fresh, and orders are checked against the live prices and stock.)
      if (age < 60 * 60_000) { fetchAndKeep().catch(() => { /* try again next page */ }); return out(c.v); }
    } catch { /* ignore */ }
  }
  return out(await fetchAndKeep());
}
export function dropCatalogCache() { try { localStorage.removeItem('bw_cat_cache_' + MODE); } catch { /* ignore */ } }
// The shop settings from the last visit (announcement, pre-order deadline…), so the top bar can be drawn right the
// first time instead of with the built-in defaults and then again a moment later (which made every page jump).
export function lastSettings() {
  try { const c = JSON.parse(localStorage.getItem('bw_cat_cache_' + MODE)); if (c?.v?.settings) return applyDeadline({ ...c.v.settings }); } catch { /* ignore */ }
  return null;
}
