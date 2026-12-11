// Shopping cart, saved in the browser so a refresh never loses it.
// Line shapes:
//   { id, kind: 'single', design, qty, note, file?, level?, border? }
//   { id, kind: 'bundle', bundle, sets: [[{ design, note, file?, level?, border? }, ...], ...] }   (qty = sets.length)
// border: for a magnetic one we design, 'thin' | 'double' (none when missing). Own files choose theirs in the placer.
// level: how detailed a custom design we make is ('simple' | 'medium' | 'detail'), which sets the design fee (pricing.js).
// file = { id, name, type, size }: the customer's own design, kept in IndexedDB (see files.js).
import { deleteFile } from './files.js?v=202612110924';
import { track } from './visit.js?v=202612110924';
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

export function addSingle(design, qty = 1, note = '', file = null, level = '', border = '') {
  const c = getCart();
  note = (note || '').trim();
  const same = !file && c.lines.find(l => l.kind === 'single' && l.design === design && (l.note || '') === note && !l.file && (l.level || '') === level && (l.border || '') === border);
  if (same) { same.qty = Math.min(200, same.qty + qty); delete same.off; }   // adding more ticks it again
  else c.lines.push({ id: uid(), kind: 'single', design, qty: Math.min(200, qty), note, ...(file ? { file } : {}), ...(level ? { level } : {}), ...(border ? { border } : {}) });
  track('add', design);
  return save(c);
}

// How many of one design are in the cart as single bookmarks (all lines for it, with or without a note).
export const singleQty = (design, c = getCart()) => c.lines.reduce((n, l) => n + (l.kind === 'single' && l.design === design ? l.qty : 0), 0);
// The "−" on a shop card: takes one away, from the plain line first (no note or file), else the newest line for it.
export function takeOne(design) {
  const c = getCart();
  const mine = c.lines.filter(l => l.kind === 'single' && l.design === design);
  const l = mine.find(x => !x.note && !x.file) || mine[mine.length - 1];
  if (!l) return c;
  l.qty -= 1;
  if (l.qty <= 0 && l.file) deleteFile(l.file.id);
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

export function setLevel(id, level) {
  const c = getCart();
  const l = c.lines.find(x => x.id === id);
  if (l) l.level = level;
  return save(c);
}

export function setBorder(id, border) {
  const c = getCart();
  const l = c.lines.find(x => x.id === id);
  if (l) { if (border) l.border = border; else delete l.border; }
  return save(c);
}

export function setFile(id, file) {
  const c = getCart();
  const l = c.lines.find(x => x.id === id);
  if (!l) return c;
  if (l.file && l.file.id !== file?.id) deleteFile(l.file.id);
  if (file) l.file = file; else delete l.file;
  return save(c);
}

export function changeDesign(id, design) {
  const c = getCart();
  const l = c.lines.find(x => x.id === id);
  if (!l) return c;
  const twin = !l.file && c.lines.find(x => x !== l && x.kind === 'single' && x.design === design && (x.note || '') === (l.note || '') && !x.file && (x.level || '') === (l.level || '') && (x.border || '') === (l.border || ''));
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
  const clean = sets.map(s => s.map(p => ({ design: p.design, note: (p.note || '').trim(), ...(p.file ? { file: p.file } : {}), ...(p.level ? { level: p.level } : {}), ...(p.border ? { border: p.border } : {}) })));
  const target = lineId ? c.lines.find(l => l.id === lineId) : c.lines.find(l => l.kind === 'bundle' && l.bundle === bundle);
  if (target && lineId) target.sets = clean;
  else if (target) { target.sets.push(...clean); delete target.off; }
  else c.lines.push({ id: uid(), kind: 'bundle', bundle, sets: clean });
  if (!lineId) track('add', bundle);
  return save(c);
}

export function removeSet(id, index) {
  const c = getCart();
  const l = c.lines.find(x => x.id === id);
  if (l && l.kind === 'bundle') l.sets.splice(index, 1);
  return save(c);
}

// Ticking items: checkout takes only the ticked lines; unticked ones (off: true) wait in the cart for later.
export const pickedLines = (c = getCart()) => c.lines.filter(l => !l.off);
export function setPicked(id, on) {
  const c = getCart();
  for (const l of c.lines) if (id == null || l.id === id) { if (on) delete l.off; else l.off = true; }
  return save(c);
}

export function clearCart() { return save({ lines: [] }); }
// After an order: remove what was bought, keep the rest (ticked again, ready for next time).
export function clearPicked(boughtIds) {
  const c = getCart();
  c.lines = c.lines.filter(l => !boughtIds.includes(l.id));
  for (const l of c.lines) delete l.off;
  return save(c);
}

// Keep tabs in sync.
window.addEventListener('storage', e => { if (e.key === KEY) window.dispatchEvent(new CustomEvent('cart:change')); });
