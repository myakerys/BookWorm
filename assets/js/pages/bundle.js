import { loadCatalog } from '../api.js?v=202612102200';
import { getCart, putBundle } from '../cart.js?v=202612102200';
import { indexCatalog, bundleRegular, designFees, LEVELS } from '../pricing.js?v=202612102200';
import { $, $$, esc, rp, renderChrome, params, fatal, pickDesign, thumbOf, stepperHtml, bindStepper, sheet, catName, feeHtml, levelSelect, borderSelect } from '../ui.js?v=202612102200';
import { SEED } from '../seed.js?v=202612102200';
import { putFile, checkDesignFile, fileChip, DESIGN_ACCEPT } from '../files.js?v=202612102200';
import { placeStored, placeLine, UPLOAD_TIP_SHORT } from '../placer.js?v=202612102200';

renderChrome('bundles', SEED.settings);
const page = $('#page');
let cat;
try { cat = await loadCatalog(); } catch { fatal(page, 'We couldn’t load bundles. Check your connection and refresh.'); throw new Error('catalog'); }
renderChrome('bundles', cat.settings);
const idx = indexCatalog(cat);
const q = params();
const editId = q.get('edit');
const editLine = editId ? getCart().lines.find(l => l.id === editId && l.kind === 'bundle') : null;
const b = idx.bundle[editLine ? editLine.bundle : q.get('id')] || cat.bundles.find(x => x.available);
if (!b) { fatal(page, 'That bundle isn’t available right now.'); throw new Error('nf'); }
const reg = bundleRegular(b, idx);
const empty = () => b.slots.map(() => null);

let sets = editLine ? editLine.sets.map(s => s.map(p => ({ ...p }))) : [empty()];
if (editLine && q.get('add')) sets.push(empty());
const pre = idx.design[q.get('pick')];
if (!editLine && pre) { const k = b.slots.indexOf(pre.category); if (k >= 0) sets[0][k] = { design: pre.id, note: '' }; }
document.title = `${b.name} bundle · Bookworm`;

const fees = designFees(cat.settings);
// a custom slot needs its own design file, or a description plus how detailed it is (that sets the design fee)
const filled = p => p && idx.design[p.design] && (!idx.design[p.design].is_custom || !!p.file || ((p.note || '').trim().length >= 3 && LEVELS.includes(p.level)));
const feeOf = p => (p && idx.design[p.design]?.is_custom && !p.file && LEVELS.includes(p.level) ? fees[p.level] : 0);
const feeSum = () => sets.reduce((a, s) => a + s.reduce((n, p) => n + feeOf(p), 0), 0);
const missing = () => sets.reduce((a, s) => a + s.filter(p => !filled(p)).length, 0);

page.innerHTML = `
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="shop.html?c=bundles">Bundles</a> / <span>${esc(b.name)}</span></nav>
    <div class="page-head" style="padding-top:18px">
      <p class="eyebrow">Bundle · ${b.slots.map(s => esc(catName(cat, s))).join(' + ')}</p>
      <h1 style="font-size:clamp(40px,9vw,68px)">${esc(b.name)}</h1>
      <p class="lede"><b style="color:var(--ink);font-size:24px">${rp(b.price)}</b> <s>${rp(reg)}</s> · you save ${rp(reg - b.price)} per bundle</p>
      ${b.blurb ? `<p class="muted" style="margin:6px 0 0">${esc(b.blurb)}</p>` : ''}
    </div>
    <div class="field-label" style="margin-top:8px;align-items:center">How many bundles? ${stepperHtml(sets.length, { min: 1, max: 50, label: 'Number of bundles' })}</div>
    <p class="small muted" style="margin:-4px 0 14px">Each bundle gets its own designs. Tap a slot to choose.</p>
    <div class="builder" id="builder"></div>
  </div>
  <div class="sticky-bar"><div class="wrap">
    <div class="t" id="bar-total"></div>
    <button class="btn" type="button" id="go"></button>
  </div></div>`;

const qty = bindStepper($('.field-label .stepper'), n => {
  while (sets.length < n) sets.push(empty());
  if (sets.length > n) sets = sets.slice(0, n);
  draw();
});

function slotHtml(si, k) {
  const p = sets[si][k];
  const d = p && idx.design[p.design];
  const label = catName(cat, b.slots[k]);
  return `<div class="bslot-wrap">
    <button type="button" class="bslot ${d ? 'filled' : ''}" data-s="${si}" data-k="${k}" aria-label="${esc(label)} for bundle ${si + 1}: ${d ? esc(d.title) + ', tap to change' : 'choose a design'}">
      ${d ? `<img src="${esc(thumbOf(d))}" alt="">` : `<span class="ph tile cat-${esc(b.slots[k])}">+</span>`}
      <span><small>${esc(label)}</small><b>${d ? esc(d.title) : 'Choose design'}</b></span>
    </button>
    ${d?.is_custom ? `<div class="cpanel cp-${esc(b.slots[k])}">
      ${p.file ? `<span class="file-chip">${esc(fileChip(p.file))}<button type="button" data-unfile="${si}-${k}" aria-label="Remove design file">×</button></span>${placeLine(p.file, `${si}-${k}`)}` : ''}
      <textarea class="input" data-note="${si}-${k}" maxlength="500" placeholder="${p.file ? 'Anything we should know? (optional)' : 'Describe your custom design'}" aria-label="${p.file ? 'Anything we should know about your design' : 'Describe your custom design'}">${esc(p.note || '')}</textarea>
      <label class="file-add">${p.file ? 'Replace design file' : 'Or upload your own design'}<input type="file" class="sr" accept="${DESIGN_ACCEPT}" data-file="${si}-${k}"></label>
      ${p.file ? '' : levelSelect(`data-level="${si}-${k}"`, p.level, fees, true)}
      ${p.file || b.slots[k] !== 'mag' ? '' : borderSelect(`data-border="${si}-${k}"`, p.border)}
      ${p.file ? '' : `<span class="small muted up-tip">${UPLOAD_TIP_SHORT}</span>`}
      <span class="err" data-ferr="${si}-${k}" hidden></span></div>` : ''}
  </div>`;
}

function draw() {
  $('#builder').innerHTML = sets.map((s, si) => `
    <section class="bset ${s.every(filled) ? '' : 'incomplete'}" id="set-${si}">
      <header><h3>Bundle ${si + 1}</h3><div class="tools">
        ${si > 0 ? `<button type="button" class="link" data-copy="${si}">Same as bundle ${si}</button>` : ''}
        ${sets.length > 1 ? `<button type="button" class="link" data-del="${si}">Remove</button>` : ''}
      </div></header>
      <div class="bslots">${b.slots.map((_, k) => slotHtml(si, k)).join('')}</div>
    </section>`).join('');
  bar();
}
function bar() {
  const n = sets.length, left = missing();
  $('#bar-total').innerHTML = `${rp(b.price * n + feeSum())}<small>${n} bundle${n > 1 ? 's' : ''} · save ${rp((reg - b.price) * n)}${left ? ` · ${left} pick${left > 1 ? 's' : ''} left` : ''}</small>`;
  const go = $('#go');
  go.textContent = !cat.settings.store_open ? 'Orders closed' : editLine ? 'Review & save' : `Review & add`;
  go.setAttribute('aria-disabled', left || !cat.settings.store_open ? 'true' : 'false');
}

$('#builder').addEventListener('click', async e => {
  const slot = e.target.closest('.bslot');
  if (slot) {
    const si = +slot.dataset.s, k = +slot.dataset.k;
    const id = await pickDesign(cat, b.slots[k], sets[si][k]?.design);
    if (id) {
      const keep = sets[si][k]?.design === id;
      sets[si][k] = { design: id, note: keep ? sets[si][k].note : '', ...(keep && sets[si][k].file ? { file: sets[si][k].file } : {}), ...(keep && sets[si][k].level ? { level: sets[si][k].level } : {}) };
      draw();
      // custom: just bring the description box into view. No auto-focus: on phones that pops the keyboard up and zooms in.
      if (idx.design[id].is_custom) $(`[data-note="${si}-${k}"]`)?.closest('.bslot-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      else {
        // jump to the next empty slot to keep the flow quick
        const next = $$('.bslot:not(.filled)')[0];
        next?.focus({ preventScroll: true });
      }
    }
    return;
  }
  const pl = e.target.closest('[data-place]');
  if (pl) { const [si, k] = pl.dataset.place.split('-').map(Number); placeSlot(si, k); return; }
  const uf = e.target.closest('[data-unfile]');
  if (uf) { const [si, k] = uf.dataset.unfile.split('-').map(Number); delete sets[si][k].file; draw(); return; }
  const cp = e.target.closest('[data-copy]');
  if (cp) { const si = +cp.dataset.copy; sets[si] = sets[si - 1].map(p => p && { ...p }); draw(); return; }
  const del = e.target.closest('[data-del]');
  if (del) { sets.splice(+del.dataset.del, 1); qty.set(sets.length); draw(); }
});
$('#builder').addEventListener('input', e => {
  const t = e.target.closest('[data-note]');
  if (!t) return;
  const [si, k] = t.dataset.note.split('-').map(Number);
  sets[si][k].note = t.value;
  $(`#set-${si}`).classList.toggle('incomplete', !sets[si].every(filled));
  bar();
});

$('#builder').addEventListener('change', async e => {
  const lv = e.target.closest('[data-level]');
  if (lv) {
    const [si, k] = lv.dataset.level.split('-').map(Number);
    sets[si][k].level = lv.value;
    $(`#set-${si}`).classList.toggle('incomplete', !sets[si].every(filled));
    bar(); return;
  }
  const bd = e.target.closest('[data-border]');
  if (bd) { const [si, k] = bd.dataset.border.split('-').map(Number); if (bd.value) sets[si][k].border = bd.value; else delete sets[si][k].border; return; }
  const t = e.target.closest('[data-file]');
  if (!t?.files[0]) return;
  const [si, k] = t.dataset.file.split('-').map(Number);
  const err = $(`[data-ferr="${si}-${k}"]`);
  const bad = checkDesignFile(t.files[0]);
  if (bad) { err.textContent = bad; err.hidden = false; t.value = ''; return; }
  try { sets[si][k].file = await putFile(t.files[0]); draw(); }
  catch { err.textContent = 'Your browser couldn’t keep this file. Send it to us on WhatsApp after ordering.'; err.hidden = false; return; }
  placeSlot(si, k);   // straight on to placing it on the bookmark
});

// Place the uploaded design on the bookmark (the note box below stays in step with the note in the editor).
async function placeSlot(si, k) {
  const p = sets[si][k];
  if (!p?.file) return;
  const res = await placeStored(p.file, { category: b.slots[k], note: p.note || '' });
  if (!res) return;
  // the same file in other bundles ("Same as bundle 1") gets the same placement
  for (const set of sets) set.forEach((q, j) => { if (q?.file?.id === p.file.id && b.slots[j] === b.slots[k]) { q.file = res.ref; if (q === p) q.note = res.note; } });
  draw();
}

$('#go').addEventListener('click', () => {
  if (!cat.settings.store_open) return;   // closed: they can still look at the bundle, just not add it
  if (missing()) {
    const first = sets.findIndex(s => !s.every(filled));
    const el = $(`#set-${first}`);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 });
    return;
  }
  const n = sets.length;
  sheet(`Review: ${n} × ${b.name}`, `
    <div class="sets" style="margin:0 0 16px">${sets.map((s, si) => `
      <div class="set"><span class="k">${si + 1}</span><span class="picks">${s.map(p => {
        const d = idx.design[p.design];
        return `<span class="pick"><img src="${esc(thumbOf(d))}" alt="">${esc(d.title)}${feeOf(p) ? ' ' + feeHtml(p.level, feeOf(p)) : ''}${p.file ? ` <em class="muted">${esc(fileChip(p.file))}</em>` : ''}${p.note ? ` <em class="muted">(“${esc(p.note)}”)</em>` : ''}</span>`;
      }).join('<span class="muted">+</span>')}</span></div>`).join('')}</div>
    <div class="tot"><span>Regular price</span><span>${rp(reg * n + feeSum())}</span></div>
    <div class="tot save"><span>Bundle savings</span><span>−${rp((reg - b.price) * n)}</span></div>
    <div class="tot big"><span>Total</span><span>${rp(b.price * n + feeSum())}</span></div>
    <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">
      <button class="btn" type="button" id="confirm" style="flex:1">${editLine ? 'Save bundle' : 'Add to cart'}</button>
      <button class="btn alt" type="button" data-close>Keep editing</button>
    </div>`, body => {
    body.querySelector('#confirm').addEventListener('click', () => {
      putBundle(b.id, sets, editLine?.id);
      location.href = 'cart.html';
    });
  });
});

draw();
