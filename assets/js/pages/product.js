import { loadCatalog } from '../api.js';
import { addSingle } from '../cart.js';
import { indexCatalog, bundleRegular } from '../pricing.js';
import { $, $$, esc, rp, renderChrome, productCard, lightbox, toast, thumbOf, params, fatal, lines2br, numLabel,
  stepperHtml, bindStepper, WORM_HEAD, icon } from '../ui.js';
import { SEED } from '../seed.js';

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
const labels = d.category === 'mag' && d.images.length > 1 ? ['Both sides', 'Side one', 'Side two'] : [];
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
          ${labels.length ? `<p class="small muted" style="margin:8px 0 0">${labels.slice(0, d.images.length).join(' · ')}</p>` : ''}` : ''}
      </div>

      <div class="buybox">
        <p class="eyebrow">${esc(c.name)} bookmark${d.number ? ' · ' + numLabel(d) : ''}</p>
        <h1>${esc(d.title)}</h1>
        ${d.author ? `<p class="by book">${esc(d.author)}</p>` : ''}
        <p class="price">${rp(c.price)}</p>
        <p class="desc">${lines2br(d.description)}</p>

        <div class="field-label">Design <span>${siblings.filter(x => x.available && !x.is_custom).length} designs${siblings.some(x => x.is_custom && x.available) ? ' + custom' : ''}</span></div>
        <div class="swatches">${siblings.map(x => `
          <a class="swatch tile cat-${esc(x.category)} ${x.available ? '' : 'out'}" href="product.html?id=${encodeURIComponent(x.id)}" ${x.id === d.id ? 'aria-current="page"' : ''} title="${esc(x.title)}${x.available ? '' : ' (sold out)'}">
            ${x.is_custom && !x.images.length ? '<span class="plus">you</span>' : `<img src="${esc(thumbOf(x))}" alt="${esc(x.title)}" loading="lazy">`}</a>`).join('')}</div>

        ${d.is_custom ? `
          <label class="field note-field"><span>Describe your design <em>(character, quote, book, colours)</em></span>
            <textarea id="note" maxlength="500" placeholder="e.g. Heathcliff on the moors with ‘whatever our souls are made of’"></textarea>
            <span class="err" id="note-err" hidden>Tell us a little about the design first.</span></label>
          <p class="small muted" style="margin:-6px 0 0">We’ll confirm the sketch with you on WhatsApp.</p>` : ''}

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
$('#add').addEventListener('click', () => {
  let note = '';
  if (d.is_custom) {
    note = $('#note').value.trim();
    $('#note-err').hidden = note.length >= 3;
    if (note.length < 3) { $('#note').focus(); return; }
  }
  const qty = step ? step.get() : 1;
  addSingle(d.id, qty, note);
  if (d.is_custom) $('#note').value = '';
  toast(`<b>${qty} × ${esc(d.title)}</b> added · ${rp(c.price * qty)}`, { img: d.images.length ? thumbOf(d) : WORM_HEAD, action: { href: 'cart.html', label: 'View cart' } });
});

document.addEventListener('click', e => {
  const z = e.target.closest('[data-zoom]');
  if (z) { const x = idx.design[z.dataset.zoom]; lightbox(x.images, 0, x.title); }
});
