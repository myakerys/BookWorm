import { loadCatalog } from '../api.js?v=202612102200';
import { getCart, setQty, removeLine, removeSet, changeDesign, setNote, setFile, setLevel, setBorder, pickedLines, setPicked } from '../cart.js?v=202612102200';
import { priceCart, bundleRegular, indexCatalog, designFees } from '../pricing.js?v=202612102200';
import { $, esc, rp, renderChrome, fatal, thumbOf, stepperHtml, pickDesign, toast, WORM, IDEA_HEAD, paintCountdown, icon, feeHtml, levelSelect, borderSelect } from '../ui.js?v=202612102200';
import { SEED } from '../seed.js?v=202612102200';
import { putFile, checkDesignFile, cleanupFiles, cartFiles, fileChip, DESIGN_ACCEPT } from '../files.js?v=202612102200';
import { placeStored, placeLine, UPLOAD_TIP } from '../placer.js?v=202612102200';

renderChrome('cart', SEED.settings);
const page = $('#page');
let cat;
try { cat = await loadCatalog(); } catch { fatal(page, 'We couldn’t load your cart. Check your connection and refresh.'); throw new Error('catalog'); }
renderChrome('cart', cat.settings);
const idx = indexCatalog(cat);
const fees = designFees(cat.settings);

const img = d => (d ? thumbOf(d) : IDEA_HEAD);

function draw() {
  let cart = getCart();
  if (cart.lines.length === 1 && cart.lines[0].off) cart = setPicked(null, true);   // a lone item has no tick box
  if (!cart.lines.length) {
    page.innerHTML = `<div class="empty">
      <img src="${WORM}" alt="">
      <h2>The worm is <span class="script">hungry</span></h2>
      <p>Your cart is empty.<br>Feed it a bookmark or two.</p>
      <a class="btn" href="shop.html">Browse bookmarks</a></div>`;
    return;
  }
  const A = priceCart(cart.lines, cat);              // every item, for the list
  const picked = pickedLines(cart);
  const P = priceCart(picked, cat);                  // only the ticked items: the summary and checkout
  const some = picked.length < cart.lines.length, many = cart.lines.length > 1;
  // Suggest a bundle when singles could be paired more cheaply.
  const singles = P.rows.filter(r => r.line.kind === 'single' && !r.problem);
  const nClip = singles.filter(r => r.category.id === 'clip').reduce((a, r) => a + r.qty, 0);
  const nMag = singles.filter(r => r.category.id === 'mag').reduce((a, r) => a + r.qty, 0);
  const hint = (nClip + nMag >= 2) ? cat.bundles.find(b => b.available && (
    (b.slots.join() === 'clip,mag' && nClip && nMag) || (b.slots.join() === 'clip,clip' && nClip >= 2) || (b.slots.join() === 'mag,mag' && nMag >= 2))) : null;

  page.innerHTML = `
    <div class="page-head"><h1 style="font-size:clamp(40px,9vw,64px)">Your <span class="script">cart</span></h1>
      <p class="lede">${A.count} bookmark${A.count === 1 ? '' : 's'} so far.</p></div>
    <div class="cart-layout">
      <div>
        ${many ? `<label class="pick-all"><input type="checkbox" data-pickall ${picked.length === cart.lines.length ? 'checked' : ''}><span>Select all</span>
          <small class="muted">Untick what you want to buy later. It stays in your cart.</small></label>` : ''}
        ${A.rows.map(r => pickBox(r.line, r.line.kind === 'single' ? singleRow(r) : bundleRow(r))).join('')}
        ${hint ? `<a class="save-note patch green" style="text-decoration:none;margin-top:22px" href="bundle.html?id=${esc(hint.id)}">
          <p><b>Tip:</b> a ${esc(hint.name)} bundle would save you ${rp(bundleRegular(hint, idx) - hint.price)} on two of these.</p><span class="btn sm green">Build it</span></a>` : ''}
        <p style="margin-top:22px"><a class="textlink" href="shop.html">← Keep shopping</a></p>
      </div>
      <aside class="summary patch white">
        <h2>Summary</h2>
        <div class="tot"><span>Regular price</span><span>${rp(P.regular)}</span></div>
        ${P.savings ? `<div class="tot save"><span>Bundle savings</span><span>−${rp(P.savings)}</span></div>` : ''}
        <div class="tot big"><span>Total</span><span>${rp(P.total)}</span></div>
        ${P.count && cat.settings.store_open ? `<a class="rolls-box" href="game.html">
          <span class="dice-badge" aria-hidden="true">${icon.dice}</span>
          <span><b>This order = ${P.count} dice roll${P.count === 1 ? '' : 's'}</b>
          <small>One roll for every bookmark. Reach square 30 on the prize board to win a free bookmark.</small></span></a>` : ''}
        ${!picked.length ? '<p class="form-error" style="margin:14px 0 0">Tick at least one item to check out.</p>'
          : P.ok ? '' : '<p class="form-error" style="margin:14px 0 0">Fix the item marked in red before checking out.</p>'}
        ${cat.settings.store_open ? '' : `<p class="form-error" style="margin:14px 0 0"><span>${cat.settings.preorder_over ? 'Pre-order is closed. Thanks for stopping by!' : 'Orders are closed right now.'}</span>
          <span>Follow</span> <a href="https://instagram.com/${esc(cat.settings.instagram || 'bookwormera_')}" target="_blank" rel="noopener">@${esc(cat.settings.instagram || 'bookwormera_')}</a> <span>for the next drop.</span></p>`}
        ${some && picked.length ? '<p class="small" style="margin:14px 0 0">Only the ticked items are ordered. The rest stay in your cart for later.</p>' : ''}
        <a class="btn block" style="margin-top:18px" href="checkout.html" ${picked.length && P.ok && cat.settings.store_open ? '' : 'aria-disabled="true" onclick="return false"'}>Checkout</a>
        <p class="small muted" style="margin:12px 0 0;text-align:center">Pay by QRIS or transfer.</p>
        <p class="cd-line" data-countdown hidden></p>
      </aside>
    </div>`;
  paintCountdown();
}

// A tick box in front of each item (only when there's more than one: a lone item is always bought).
function pickBox(l, html) {
  if (getCart().lines.length < 2) return html;
  return html.replace('<div class="line">', `<div class="line pickable${l.off ? ' off' : ''}">
    <label class="pick-box"><input type="checkbox" data-pick="${l.id}" ${l.off ? '' : 'checked'} aria-label="Include in this order"></label>`);
}

function singleRow(r) {
  const d = r.design, l = r.line;
  if (!d) return `<div class="line"><div class="thumb tile"></div><div><h3>Unavailable item</h3><p class="warn">${esc(r.problem)}</p><div class="actions"><button class="link" data-remove="${l.id}">Remove</button></div></div></div>`;
  return `<div class="line">
    <a class="thumb tile cat-${esc(d.category)}" href="product.html?id=${encodeURIComponent(d.id)}"><img src="${esc(img(d))}" alt=""></a>
    <div>
      <h3>${esc(d.title)}</h3>
      <p class="sub">${esc(r.category.name)} · ${rp(r.unit)} each${r.fee ? '<br>' + feeHtml(r.level, r.fee) : ''}</p>
      ${d.is_custom ? `<div class="cpanel cp-${esc(d.category)}">
        ${l.file ? `<div style="margin-top:8px"><span class="file-chip">${esc(fileChip(l.file))}<button type="button" data-unfile="${l.id}" aria-label="Remove design file">×</button></span>${placeLine(l.file, l.id)}</div>` : ''}
        <textarea class="input" data-note="${l.id}" maxlength="500" style="margin-top:8px;min-height:60px" placeholder="${l.file ? 'Anything we should know? (optional)' : 'Describe your custom design'}" aria-label="${l.file ? 'Anything we should know about your design' : 'Describe your custom design'}">${esc(l.note || '')}</textarea>
        <label class="file-add">${l.file ? 'Replace design file' : 'Or upload your own design'}<input type="file" class="sr" accept="${DESIGN_ACCEPT}" data-file="${l.id}"></label>
        ${l.file ? '' : levelSelect(`data-level="${l.id}"`, l.level, fees)}
        ${l.file || d.category !== 'mag' ? '' : borderSelect(`data-border="${l.id}"`, l.border)}
        ${l.file ? '' : `<p class="small muted up-tip">${UPLOAD_TIP}</p>`}</div>` : ''}
      ${r.problem ? `<p class="warn">${esc(r.problem)}</p>` : ''}
      <div class="row">
        <div data-line="${l.id}">${stepperHtml(r.qty, { min: 1, max: 200, sm: true })}</div>
        <span class="lp">${rp(r.total)}</span>
      </div>
      <div class="actions">${d.is_custom ? '' : `<button class="link" data-swap="${l.id}">Change design</button>`}<button class="link" data-remove="${l.id}">Remove</button></div>
    </div></div>`;
}

function bundleRow(r) {
  const l = r.line, b = r.bundle;
  if (!b) return `<div class="line"><div class="thumb tile"></div><div><h3>Unavailable bundle</h3><p class="warn">${esc(r.problem)}</p><div class="actions"><button class="link" data-remove="${l.id}">Remove</button></div></div></div>`;
  const first = r.sets[0]?.find(p => p.design)?.design;
  return `<div class="line">
    <div class="thumb tile cat-bundle"><img src="${esc(img(first))}" alt=""></div>
    <div>
      <h3>${esc(b.name)} bundle</h3>
      <p class="sub">${b.slots.map(s => esc(idx.category[s]?.name || s)).join(' + ')} · ${rp(r.unit)} each</p>
      <div class="sets">${r.sets.map((set, si) => `
        <div class="set"><span class="k">${si + 1}</span>
          <span class="picks">${set.map(p => `<span class="pick">${p.design ? `<img src="${esc(img(p.design))}" alt="">${esc(p.design.title)}${p.fee ? ' ' + feeHtml(p.level, p.fee) : ''}${p.file ? ` <em class="muted">${esc(fileChip(p.file))}</em>` : ''}${p.note ? ` <em class="muted">(“${esc(p.note)}”)</em>` : ''}` : '<em class="muted">missing</em>'}</span>`).join('<span class="muted">+</span>')}</span>
          ${r.sets.length > 1 ? `<button class="x" type="button" data-rmset="${l.id}:${si}" aria-label="Remove bundle ${si + 1}">×</button>` : ''}
        </div>`).join('')}</div>
      ${r.problem ? `<p class="warn">${esc(r.problem)}</p>` : ''}
      <div class="row">
        <div class="stepper sm" role="group" aria-label="Number of bundles">
          <button type="button" data-bminus="${l.id}" aria-label="Remove last bundle" ${r.qty <= 1 ? 'disabled' : ''}>−</button>
          <output>${r.qty}</output>
          <button type="button" data-bplus="${l.id}" aria-label="Add another bundle">+</button>
        </div>
        <span class="lp"><s>${rp(r.regular)}</s>${rp(r.total)}</span>
      </div>
      <div class="actions"><a class="link" href="bundle.html?edit=${encodeURIComponent(l.id)}">Edit designs</a><button class="link" data-remove="${l.id}">Remove</button></div>
    </div></div>`;
}

page.addEventListener('click', async e => {
  const t = e.target;
  const step = t.closest('[data-line] [data-step]');
  if (step) {
    const id = step.closest('[data-line]').dataset.line;
    const input = step.parentElement.querySelector('input');
    setQty(id, Math.max(1, +input.value + +step.dataset.step)); draw(); return;
  }
  const pl = t.closest('[data-place]');
  if (pl) { placeLineFile(pl.dataset.place); return; }
  const uf = t.closest('[data-unfile]');
  if (uf) { setFile(uf.dataset.unfile, null); draw(); return; }
  const rm = t.closest('[data-remove]');
  if (rm) { removeLine(rm.dataset.remove); draw(); return; }
  const rs = t.closest('[data-rmset]');
  if (rs) { const [id, i] = rs.dataset.rmset.split(':'); removeSet(id, +i); draw(); return; }
  const bm = t.closest('[data-bminus]');
  if (bm) { const l = getCart().lines.find(x => x.id === bm.dataset.bminus); removeSet(l.id, l.sets.length - 1); draw(); return; }
  const bp = t.closest('[data-bplus]');
  if (bp) { location.href = `bundle.html?edit=${encodeURIComponent(bp.dataset.bplus)}&add=1`; return; }
  const sw = t.closest('[data-swap]');
  if (sw) {
    const l = getCart().lines.find(x => x.id === sw.dataset.swap);
    const d = idx.design[l.design];
    const id = await pickDesign(cat, d.category, d.id);
    if (id && id !== d.id) { changeDesign(l.id, id); draw(); }
  }
});
page.addEventListener('change', e => {
  const pk = e.target.closest('[data-pick]');
  if (pk) { setPicked(pk.dataset.pick, pk.checked); draw(); page.querySelector(`[data-pick="${pk.dataset.pick}"]`)?.focus(); return; }
  if (e.target.closest('[data-pickall]')) { setPicked(null, e.target.checked); draw(); page.querySelector('[data-pickall]')?.focus(); return; }
  const input = e.target.closest('[data-line] input');
  if (input) { setQty(input.closest('[data-line]').dataset.line, Math.max(1, Math.min(200, Math.round(+input.value) || 1))); draw(); }
  const lv = e.target.closest('[data-level]');
  if (lv) { setLevel(lv.dataset.level, lv.value); draw(); return; }
  const bd = e.target.closest('[data-border]');
  if (bd) { setBorder(bd.dataset.border, bd.value); return; }
  const note = e.target.closest('[data-note]');
  if (note) { setNote(note.dataset.note, note.value.trim()); draw(); }
  const fi = e.target.closest('[data-file]');
  if (fi) {
    const f = fi.files[0]; if (!f) return;
    const bad = checkDesignFile(f);
    if (bad) { toast(esc(bad)); fi.value = ''; return; }
    putFile(f).then(ref => { setFile(fi.dataset.file, ref); draw(); placeLineFile(fi.dataset.file); })
      .catch(() => toast('Your browser couldn’t keep this file. Send it to us on WhatsApp after ordering.'));
  }
});
// Place the uploaded design on the bookmark; the editor's note becomes the line's note.
async function placeLineFile(id) {
  const l = getCart().lines.find(x => x.id === id);
  const d = l && idx.design[l.design];
  if (!l?.file || !d) return;
  const res = await placeStored(l.file, { category: d.category, note: l.note || '' });
  if (!res) return;
  setFile(id, res.ref); setNote(id, res.note); draw();
}
window.addEventListener('cart:change', () => { if (!page.contains(document.activeElement) || document.activeElement === document.body) draw(); });

draw();
cleanupFiles(cartFiles(getCart().lines).map(x => x.file.id));
