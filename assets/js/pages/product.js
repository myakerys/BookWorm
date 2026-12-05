import { loadCatalog } from '../api.js?v=202612051234';
import { addSingle } from '../cart.js?v=202612051234';
import { indexCatalog, bundleRegular } from '../pricing.js?v=202612051234';
import { $, $$, esc, rp, renderChrome, productCard, lightbox, toast, thumbOf, params, fatal, lines2br, numLabel,
  stepperHtml, bindStepper, WORM_HEAD, icon, SIZE } from '../ui.js?v=202612051234';
import { SEED } from '../seed.js?v=202612051234';
import { putFile, checkDesignFile, DESIGN_ACCEPT } from '../files.js?v=202612051234';

renderChrome('shop', SEED.settings);
const page = $('#page');
let cat;
try { cat = await loadCatalog(); } catch { fatal(page, 'We couldn’t load this bookmark. Check your connection and refresh.'); throw new Error('catalog'); }
renderChrome('shop', cat.settings);
const idx = indexCatalog(cat);
const d = idx.design[params().get('id')];
if (!d) { fatal(page, 'That bookmark has wandered off the shelf.'); throw new Error('nf'); }

const c = idx.category[d.category];
const s = cat.settings;
const siblings = cat.designs.filter(x => x.category === d.category);
// Magnetic photos are named …-stand / … / …-a / …-b; anything uploaded later just gets no label.
const labelOf = src => {
  const m = /mag-[\w-]+?(-stand|-a|-b)?\.\w+(\?.*)?$/.exec(src);
  return m ? ({ '-stand': 'Standing up', '-a': 'Side one', '-b': 'Side two' }[m[1]] || 'Both sides') : '';
};
const labels = d.category === 'mag' && d.images.length > 1 ? d.images.map(labelOf) : [];
const pairBundle = cat.bundles.filter(b => b.available && b.slots.includes(d.category))
  .sort((a, b) => (bundleRegular(b, idx) - b.price) - (bundleRegular(a, idx) - a.price))
  .find(b => new Set(b.slots).size > 1) || cat.bundles.find(b => b.available && b.slots.includes(d.category));
document.title = `${d.title} — ${c.name} bookmark — Bookworm`;

page.innerHTML = `
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="shop.html">Shop</a> / <a href="shop.html?c=${esc(c.id)}">${esc(c.name)}</a> / <span>${esc(d.title)}</span></nav>
    <div class="pdp">
      <div class="gallery">
        <div class="stage cat-${esc(c.id)} tile" id="stage" role="button" tabindex="0" aria-label="Open close-up">
          ${d.number ? `<span class="no">${numLabel(d)}</span>` : ''}
          ${d.images.length ? `<img id="main-img" src="${esc(d.images[0])}" alt="${esc(d.title)} ${esc(c.name)} bookmark">` : `<div class="custom-tile"><img src="${WORM_HEAD}" alt="" style="width:50%;margin:auto"><span style="font-size:40px">your idea here</span></div>`}
          ${d.images.length ? `<span class="hint">${icon.zoom.replace('<svg', '<svg width="16" height="16"')} Tap to zoom</span>` : ''}
        </div>
        ${d.images.length > 1 ? `<div class="thumbs" id="thumbs">${d.images.map((src, i) => `
          <button type="button" data-i="${i}" aria-current="${i === 0}" aria-label="${esc(labels[i] || 'Image ' + (i + 1))}">
            <img src="${esc(src)}" alt="">${labels[i] ? '' : ''}</button>`).join('')}</div>
          ${labels.length && labels.every(Boolean) ? `<p class="small muted" style="margin:8px 0 0">${labels.join(' · ')}</p>` : ''}` : ''}
      </div>

      <div class="buybox">
        <p class="eyebrow">${esc(c.name)} bookmark${d.number ? ' · ' + numLabel(d) : ''}</p>
        <h1>${esc(d.title)}</h1>
        ${d.author ? `<p class="by book">${esc(d.author)}</p>` : ''}
        <p class="price">${rp(c.price)}</p>
        <p class="size-spec"><span>Size</span> ${SIZE}</p>
        ${d.description ? `<p class="desc">${lines2br(d.description)}</p>` : ''}

        <div class="field-label">Design <span>${siblings.filter(x => x.available && !x.is_custom).length} designs${siblings.some(x => x.is_custom && x.available) ? ' + custom' : ''}</span></div>
        <div class="swatches">${siblings.map(x => `
          <a class="swatch tile cat-${esc(x.category)} ${x.available ? '' : 'out'}" href="product.html?id=${encodeURIComponent(x.id)}" ${x.id === d.id ? 'aria-current="page"' : ''} title="${esc(x.title)}${x.available ? '' : ' (sold out)'}">
            ${x.is_custom && !x.images.length ? '<span class="plus">you</span>' : `<img src="${esc(thumbOf(x))}" alt="${esc(x.title)}" loading="lazy">`}</a>`).join('')}</div>

        ${d.is_custom ? `
          <div class="field-label">Your design</div>
          <div class="cmode" role="radiogroup" aria-label="Your design">
            <label class="choice"><input type="radio" name="cmode" value="describe" checked>
              <span><b>Design it for me</b><small>Describe it and we’ll design it.</small></span></label>
            <label class="choice"><input type="radio" name="cmode" value="file">
              <span><b>I have my design</b><small>Upload it and we’ll print it as is.</small></span></label>
          </div>
          <div id="file-box" class="field" hidden>
            <div class="upload">
              <label class="btn sm alt" for="dfile">Choose file</label>
              <input id="dfile" type="file" accept="${DESIGN_ACCEPT}" class="sr">
              <span id="dfile-name" class="small muted">PNG, JPG or PDF · max 15 MB</span>
            </div>
            <span class="err" id="file-err" hidden></span>
          </div>
          <label class="field note-field"><span id="note-label">Describe your design <em>(character, quote, book, colours)</em></span>
            <textarea id="note" maxlength="500" placeholder="e.g. Heathcliff on the moors with ‘whatever our souls are made of’"></textarea>
            <span class="err" id="note-err" hidden>Tell us a little about the design first.</span></label>
          <p class="small muted" id="custom-tip" style="margin:-6px 0 0">We’ll confirm the sketch with you on WhatsApp.</p>` : ''}

        <div class="buyrow">
          ${d.available ? stepperHtml(1) : ''}
          <button class="btn" type="button" id="add" ${d.available && s.store_open ? '' : 'disabled'}>${!d.available ? 'Sold out' : !s.store_open ? 'Orders closed' : 'Add to cart'}</button>
        </div>

        ${pairBundle && !d.is_custom ? `
          <a class="save-note patch green" style="text-decoration:none" href="bundle.html?id=${encodeURIComponent(pairBundle.id)}&pick=${encodeURIComponent(d.id)}">
            <p><b>Save ${rp(bundleRegular(pairBundle, idx) - pairBundle.price)}</b> — put it in a ${esc(pairBundle.name)} bundle.</p>
            <span class="btn sm green">Bundle it</span></a>` : ''}

        <div class="accs">
          <details class="acc" open><summary>How it works</summary><p>${esc(c.blurb || '')}</p></details>
          <details class="acc"><summary>Pre-order &amp; pick-up</summary><p>${esc(s.announcement || '')}<br>${esc(s.pickup_label)}${s.pickup_detail ? ' · ' + esc(s.pickup_detail) : ''}${s.delivery_enabled ? `<br>${esc(s.delivery_label)}` : ''}</p></details>
          <details class="acc"><summary>Payment</summary><p>Pay by QRIS or bank transfer and upload your proof.<br>Or pay cash when you collect.</p></details>
        </div>
      </div>
    </div>

    <section style="padding-bottom:64px">
      <div class="sec-head"><div><h2 style="font-size:32px">More from the <span class="script">shelf</span></h2></div></div>
      <div class="rail">${cat.designs.filter(x => x.id !== d.id && !x.is_custom && x.available).map(x => productCard(x, cat, { add: false })).join('')}</div>
    </section>
  </div>`;

let current = 0;
const showImg = i => {
  current = i;
  $('#main-img').src = d.images[i];
  $$('#thumbs button').forEach((b, n) => b.setAttribute('aria-current', n === i));
};
$('#thumbs')?.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) showImg(+b.dataset.i); });
const open = () => d.images.length && lightbox(d.images, current, d.title);
$('#stage').addEventListener('click', open);
$('#stage').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });

const step = $('.buyrow .stepper') && bindStepper($('.buyrow .stepper'));

// Custom bookmarks: describe it, or upload a finished design.
let picked = null;
const mode = () => document.querySelector('[name=cmode]:checked')?.value || 'describe';
const showMode = () => {
  const own = mode() === 'file';
  $('#file-box').hidden = !own;
  $('#note-label').innerHTML = own ? 'Anything to add? <em>(optional · size, which side, colours)</em>' : 'Describe your design <em>(character, quote, book, colours)</em>';
  $('#note').placeholder = own ? 'e.g. Front only, keep the white border' : 'e.g. Heathcliff on the moors with ‘whatever our souls are made of’';
  $('#custom-tip').textContent = own ? 'We’ll check the file and message you on WhatsApp if anything needs fixing.' : 'We’ll confirm the sketch with you on WhatsApp.';
  $('#note-err').hidden = true; $('#file-err').hidden = true;
};
if (d.is_custom) {
  $$('[name=cmode]').forEach(r => r.addEventListener('change', showMode));
  $('#dfile').addEventListener('change', e => {
    const f = e.target.files[0] || null;
    const bad = f && checkDesignFile(f);
    picked = f && !bad ? f : null;
    if (bad) e.target.value = '';
    $('#file-err').textContent = bad || ''; $('#file-err').hidden = !bad;
    $('#dfile-name').textContent = picked ? '✓ ' + picked.name : 'PNG, JPG or PDF · max 15 MB';
  });
}

$('#add').addEventListener('click', async () => {
  let note = '', file = null;
  if (d.is_custom) {
    note = $('#note').value.trim();
    if (mode() === 'file') {
      if (!picked) { $('#file-err').textContent = 'Choose your design file first.'; $('#file-err').hidden = false; $('#dfile').focus(); return; }
      try { file = await putFile(picked); }
      catch { $('#file-err').textContent = 'Your browser couldn’t keep this file. Try another browser, or send it to us on WhatsApp after ordering.'; $('#file-err').hidden = false; return; }
    } else {
      $('#note-err').hidden = note.length >= 3;
      if (note.length < 3) { $('#note').focus(); return; }
    }
  }
  const qty = step ? step.get() : 1;
  addSingle(d.id, qty, note, file);
  if (d.is_custom) { $('#note').value = ''; picked = null; $('#dfile').value = ''; $('#dfile-name').textContent = 'PNG, JPG or PDF · max 15 MB'; }
  toast(`<b>${qty} × ${esc(d.title)}</b> added · ${rp(c.price * qty)}`, { img: d.images.length ? thumbOf(d) : WORM_HEAD, action: { href: 'cart.html', label: 'View cart' } });
});

document.addEventListener('click', e => {
  const z = e.target.closest('[data-zoom]');
  if (z) { const x = idx.design[z.dataset.zoom]; lightbox(x.images, 0, x.title); }
});
