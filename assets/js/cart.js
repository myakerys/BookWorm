// Shopping cart, saved in the browser so a refresh never loses it.
// Line shapes:
//   { id, kind: 'single', design, qty, note }
//   { id, kind: 'bundle', bundle, sets: [[{ design, note }, ...], ...] }   (qty = sets.length)
const KEY = 'bw_cart_v2';

const uid = () => Math.random().toString(36).slice(2, 9);

export function getCart() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY));
    if (c && Array.isArray(c.lines)) return c;
  } catch { /* storage unavailable */ }
  return { lines: [] };
}

function save(c) {
  c.lines = c.lines.filter(l => (l.kind === 'single' ? l.qty > 0 : l.sets.length > 0));
  try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* private mode */ }
  window.dispatchEvent(new CustomEvent('cart:change'));
  return c;
}

// Number of bookmarks (a 2-piece bundle counts as 2).
export const cartCount = (c = getCart()) => c.lines.reduce((a, l) => a + (l.kind === 'single' ? l.qty : l.sets.reduce((n, s) => n + s.length, 0)), 0);

export function addSingle(design, qty = 1, note = '') {
  const c = getCart();
  note = (note || '').trim();
  const same = c.lines.find(l => l.kind === 'single' && l.design === design && (l.note || '') === note);
  if (same) same.qty = Math.min(200, same.qty + qty);
  else c.lines.push({ id: uid(), kind: 'single', design, qty: Math.min(200, qty), note });
  return save(c);
}

export function setQty(id, qty) {
  const c = getCart();
  const l = c.lines.find(x => x.id === id);
  if (l && l.kind === 'single') l.qty = Math.max(0, Math.min(200, qty));
  return save(c);
}

export function setNote(id, note) {
  const c = getCart();
  const l = c.lines.find(x => x.id === id);
  if (l) l.note = note;
  return save(c);
}

export function changeDesign(id, design) {
  const c = getCart();
  const l = c.lines.find(x => x.id === id);
  if (!l) return c;
  const twin = c.lines.find(x => x !== l && x.kind === 'single' && x.design === design && (x.note || '') === (l.note || ''));
  if (twin) { twin.qty += l.qty; l.qty = 0; } else l.design = design;
  return save(c);
}

export function removeLine(id) {
  const c = getCart();
  c.lines = c.lines.filter(l => l.id !== id);
  return save(c);
}

// Adds bundles (merging into the existing line for the same bundle) or,
// with lineId, replaces that line's sets after editing.
export function putBundle(bundle, sets, lineId) {
  const c = getCart();
  const clean = sets.map(s => s.map(p => ({ design: p.design, note: (p.note || '').trim() })));
  const target = lineId ? c.lines.find(l => l.id === lineId) : c.lines.find(l => l.kind === 'bundle' && l.bundle === bundle);
  if (target && lineId) target.sets = clean;
  else if (target) target.sets.push(...clean);
  else c.lines.push({ id: uid(), kind: 'bundle', bundle, sets: clean });
  return save(c);
}

export function removeSet(id, index) {
  const c = getCart();
  const l = c.lines.find(x => x.id === id);
  if (l && l.kind === 'bundle') l.sets.splice(index, 1);
  return save(c);
}

export function clearCart() { return save({ lines: [] }); }

// Keep tabs in sync.
window.addEventListener('storage', e => { if (e.key === KEY) window.dispatchEvent(new CustomEvent('cart:change')); });
