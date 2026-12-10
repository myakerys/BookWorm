// Customers' own design files, kept in this browser (IndexedDB) until the order is placed.
// The cart only stores a small reference: { id, name, type, size }.
const DB = 'bw_files', STORE = 'files';
export const MAX_DESIGN_BYTES = 15 * 1024 * 1024;
export const DESIGN_ACCEPT = 'image/png,image/jpeg,image/webp,image/heic,image/heif,application/pdf';

let dbp;
function db() {
  dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
const tx = async (mode, fn) => {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, mode); const s = t.objectStore(STORE);
    const out = fn(s);
    t.oncomplete = () => res(out?.result ?? out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
};

// Checks a picked file; returns an error message or ''.
export function checkDesignFile(f) {
  if (!f) return 'Choose your design file first.';
  if (f.size > MAX_DESIGN_BYTES) return 'That file is too big (max 15 MB).';
  if (!/^image\/|^application\/pdf$/.test(f.type) && !/\.(heic|heif|pdf|png|jpe?g|webp)$/i.test(f.name)) return 'Please use a PNG, JPG or PDF file.';
  return '';
}

export async function putFile(file) {
  const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  await tx('readwrite', s => s.put({ blob: file, name: file.name, type: file.type, at: Date.now() }, id));
  return { id, name: file.name.slice(0, 120), type: file.type, size: file.size };
}
export async function getFile(id) {
  try { return await tx('readonly', s => s.get(id)); } catch { return null; }
}
export async function deleteFile(id) {
  try { await tx('readwrite', s => s.delete(id)); } catch { /* ignore */ }
}
// Removes files no longer referenced by the cart (older than an hour, so a bundle being built in another tab keeps its file).
export async function cleanupFiles(keepIds) {
  try {
    const keep = new Set(keepIds);
    const d = await db();
    await new Promise((res, rej) => {
      const t = d.transaction(STORE, 'readwrite'); const s = t.objectStore(STORE);
      s.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (!keep.has(c.key) && Date.now() - (c.value?.at || 0) > 3600_000) c.delete(); c.continue(); };
      t.oncomplete = res; t.onerror = () => rej(t.error);
    });
  } catch { /* ignore */ }
}

// Every design file referenced by the cart, with a label saying which bookmark it is for.
export function cartFiles(lines, title = id => id) {
  const out = [];
  // the design itself, its back (magnetic, when the back has its own picture), then the picture of where it all goes
  const add = (file, label) => {
    out.push({ file, label });
    if (file.back) out.push({ file: file.back, label: label.slice(0, 100) + ' · back' });
    if (file.prev) out.push({ file: file.prev, label: label.slice(0, 100) + ' · placement' });
  };
  for (const l of lines) {
    if (l.kind === 'single' && l.file) add(l.file, title(l.design));
    if (l.kind === 'bundle') l.sets.forEach((set, si) => set.forEach(p => { if (p?.file) add(p.file, `${title(l.bundle, 'bundle')} bundle ${si + 1} · ${title(p.design)}`); }));
  }
  // the same file can be reused (e.g. "Same as bundle 1"): upload it once
  const seen = new Set();
  return out.filter(x => !seen.has(x.file.id) && seen.add(x.file.id));
}

// What the order stores as the custom note when a file is attached.
export const noteWithFile = (note, file) => {
  if (!file) return note || '';
  const b = file.place?.border;
  const tag = file.prev ? `[Own design file, placed on the bookmark${b ? `, ${b.kind === 'double' ? 'double' : 'thin'} border ${b.colour}` : ''}]` : '[Own design file]';
  return note?.trim() ? `${tag} ${note.trim()}` : file.prev ? tag : '[Own design file attached]';
};
export const fileChip = f => `📎 ${f.name.length > 34 ? f.name.slice(0, 22) + '…' + f.name.slice(-9) : f.name}`;
