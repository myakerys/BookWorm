import { loadCatalog, myOrders } from '../api.js?v=202612110924';
import { lang } from '../i18n.js?v=202612110924';
import { addSingle, singleQty } from '../cart.js?v=202612110924';
import { indexCatalog, bundleRegular, designFees, LEVELS, LEVEL_NAME } from '../pricing.js?v=202612110924';
import { $, $$, esc, rp, renderChrome, productCard, lightbox, toast, thumbOf, params, fatal, lines2br, numLabel,
  stepperHtml, bindStepper, IDEA_HEAD, ideaArt, icon, sizeOf, rollNote, LEVEL_INFO } from '../ui.js?v=202612110924';
import { SEED } from '../seed.js?v=202612110924';
import { putFile, checkDesignFile, DESIGN_ACCEPT } from '../files.js?v=202612110924';
import { placeDesign, canPlace, withPlacement } from '../placer.js?v=202612110924';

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
const fees = designFees(s);
// Example pictures for the levels: the back of Crime and Punishment (simple) and its front (a full scene).
const LEVEL_EG = { simple: 'assets/img/products/mag-crime-and-punishment-b-sm.webp', detail: 'assets/img/products/mag-crime-and-punishment-a-sm.webp' };
// what to write: for magnetic, both sides
const PH = d.category === 'mag' ? 'e.g. Front: Heathcliff on the moors. Back: ‘whatever our souls are made of’' : 'e.g. Heathcliff on the moors with ‘whatever our souls are made of’';
const level = () => document.querySelector('[name=lvl]:checked')?.value || '';
// "Rp10.000 + Rp4.000 design" once a level is picked; before that, the range.
function priceFee() {
  if (document.querySelector('[name=cmode]:checked')?.value === 'file') return '';
  const k = level();
  return k ? ` <small>+ ${rp(fees[k])} <span>design</span></small>`
    : ` <small>+ <span>design fee from</span> ${rp(Math.min(...LEVELS.map(x => fees[x])))}</small>`;
}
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
document.title = `${d.title} · ${c.name} bookmark · Bookworm`;

// "How it works": what the bookmark does, with little drawn icons in the shop's colours.
const ICO = {
  clip: '<path d="M9.5 7.5v8a2.5 2.5 0 0 0 5 0V6a4 4 0 0 0-8 0v10a5.5 5.5 0 0 0 11 0V8"/>',
  magnet: '<path class="f" d="M5.5 4h4.5v3.5H5.5zM14 4h4.5v3.5H14z"/><path d="M5.5 4h4.5v8a2 2 0 0 0 4 0V4h4.5v8a6.5 6.5 0 0 1-13 0z"/>',
  tote: '<path class="f2" d="M5 9h14l-1.1 11H6.1z"/><path d="M5 9h14l-1.1 11H6.1z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>',
  fridge: '<rect class="f2" x="6" y="3" width="12" height="18" rx="2.5"/><rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M6 10h12M9 6v1.5M9 13v3"/><circle class="f" cx="14.5" cy="15.5" r="1.6"/>',
  book: '<path d="M12 6.5C10 5 7 4.6 3.5 5v13.2c3.5-.4 6.3.1 8.5 1.6 2.2-1.5 5-2 8.5-1.6V5C17 4.6 14 5 12 6.5z"/><path d="M12 6.5v13.3"/><path class="f" d="M15 5.3v5.9l1.6-1.2 1.6 1.2V5"/>',
};
const PERKS = {
  clip: [['clip', 'Clips onto the edge of the page, so it won’t slip out.'],
    ['tote', 'Clip it on your tote, tie, lanyard or notebook too.']],
  mag: [['magnet', 'Folds over the page and the magnet holds it, so it stays put, even in your bag.'],
    ['fridge', 'Sticks on your fridge or anything metal between reads.']],
};
const perks = PERKS[c.id] ? [...PERKS[c.id],
  ['book', d.is_custom ? 'Your own design, made to match your book.' : 'Designed for the book, not a random bookmark that doesn’t match.']] : null;
const perksHtml = perks ? `<ul class="perks">${perks.map(([k, t], i) => `
  <li><span class="perk-ico p${i}" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22">${ICO[k]}</svg></span><span>${t}</span></li>`).join('')}</ul>`
  : `<p>${esc(c.blurb || '')}</p>`;

page.innerHTML = `
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="shop.html">Shop</a> / <a href="shop.html?c=${esc(c.id)}">${esc(c.name)}</a> / <span>${esc(d.title)}</span></nav>
    <div class="pdp">
      <div class="gallery">
        <div class="stage cat-${esc(c.id)} tile" id="stage" role="button" tabindex="0" aria-label="Open close-up">
          ${d.number ? `<span class="no">${numLabel(d)}</span>` : ''}
          ${d.images.length ? `<img id="main-img" src="${esc(d.images[0])}" alt="${esc(d.title)} ${esc(c.name)} bookmark">` : ideaArt('your idea here', true, d.category)}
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
        <p class="price" id="price">${rp(c.price)}${d.is_custom ? priceFee() : ''}</p>
        <p class="size-spec"><span>Size</span> ${sizeOf(d)}</p>
        ${d.description ? `<p class="desc">${lines2br(d.description)}</p>` : ''}

        <div class="field-label">Design <span>${siblings.filter(x => x.available && !x.is_custom).length} designs${siblings.some(x => x.is_custom && x.available) ? ' + custom' : ''}</span></div>
        <div class="swatches">${siblings.map(x => `
          <a class="swatch tile cat-${esc(x.category)} ${x.available ? '' : 'out'}" href="product.html?id=${encodeURIComponent(x.id)}" ${x.id === d.id ? 'aria-current="page"' : ''} title="${esc(x.title)}${x.available ? '' : ' (sold out)'}">
            ${x.is_custom && !x.images.length ? '<span class="plus">you</span>' : `<img src="${esc(thumbOf(x))}" alt="${esc(x.title)}" loading="lazy">`}</a>`).join('')}</div>

        ${d.is_custom ? `
          <div class="field-label">Your design</div>
          <div class="cmode" role="radiogroup" aria-label="Your design">
            <label class="choice"><input type="radio" name="cmode" value="describe" checked>
              <span><b>Design it for me</b><small>Tell us your idea and we’ll design it.</small></span></label>
            <label class="choice"><input type="radio" name="cmode" value="file">
              <span><b>I have my design</b><small>Upload it and place it on the bookmark. No design fee.</small></span></label>
          </div>
          <div id="lvl-box">
            <div class="field-label">How detailed is it?</div>
            <div class="lvl" role="radiogroup" aria-label="How detailed is it?">${LEVELS.map(k => `
              <label class="choice"><input type="radio" name="lvl" value="${k}">
                <span><b><span>${LEVEL_NAME[k]}</span> <span class="fee">+${rp(fees[k])}</span></b><small>${LEVEL_INFO[k]}</small></span>
                ${LEVEL_EG[k] ? `<img src="${LEVEL_EG[k]}" alt="" loading="lazy">` : ''}</label>`).join('')}
            </div>
            ${d.category === 'mag' ? '<p class="small lvl-note"><b>One price covers both sides.</b> Pick the level of your most detailed side.</p>' : ''}
            <p class="small muted lvl-note">Not sure? Pick the closest one. If it’s a different level, we’ll message you on WhatsApp before we start.</p>
            <span class="err" id="lvl-err" hidden>Pick how detailed your design is.</span>
            ${d.category === 'mag' ? `<div class="field-label">Border</div>
            <div class="bd-row" role="radiogroup" aria-label="Border">
              <label class="bd"><input type="radio" name="bd" value="" checked><span>No border</span></label>
              <label class="bd"><input type="radio" name="bd" value="thin"><span>Thin line</span></label>
              <label class="bd"><input type="radio" name="bd" value="double"><span>Double line</span></label>
            </div>
            <p class="small muted lvl-note">A line around the edge, like on our other bookmarks. We match its colour to your design.</p>` : ''}
          </div>
          <div id="file-box" class="field" hidden>
            <div class="upload">
              <label class="btn sm alt" for="dfile">Choose file</label>
              <input id="dfile" type="file" accept="${DESIGN_ACCEPT}" class="sr">
              <span id="dfile-name" class="small muted">PNG, JPG or PDF · max 15 MB</span>
            </div>
            <p class="small muted up-tip">Any shape works. A tall, sharp picture prints best. After you choose it, you can place it on the bookmark.</p>
            <div class="placed" id="placed" hidden><img id="placed-img" alt="Your design placed on the bookmark">
              <span><b id="placed-t">Placed on the bookmark</b><button class="link" type="button" id="replace">Change placement</button></span></div>
            <span class="err" id="file-err" hidden></span>
          </div>
          <label class="field note-field"><span id="note-label">Describe your design <em>(character, quote, book, colours)</em></span>
            <textarea id="note" maxlength="500" placeholder="${esc(PH)}"></textarea>
            <span class="err" id="note-err" hidden>Tell us a little about the design first.</span></label>
          <p class="small muted" id="custom-tip" style="margin:-6px 0 0">We’ll confirm the sketch with you on WhatsApp.</p>` : ''}

        <div class="buyrow">
          ${d.available ? stepperHtml(1) : ''}
          <button class="btn" type="button" id="add" ${d.available && s.store_open ? '' : 'disabled'}>${!d.available ? 'Sold out' : !s.store_open ? 'Orders closed' : 'Add to cart'}</button>
        </div>
        <p class="incart-line" id="incart" hidden></p>

        <div class="share-row">
          <button class="btn sm alt" type="button" id="share">${icon.wa} Send to a friend</button>
          <button class="link" type="button" id="sharecopy">Copy link</button>
        </div>

        ${pairBundle && !d.is_custom ? `
          <a class="save-note patch green" style="text-decoration:none" href="bundle.html?id=${encodeURIComponent(pairBundle.id)}&pick=${encodeURIComponent(d.id)}">
            <p><b>Save ${rp(bundleRegular(pairBundle, idx) - pairBundle.price)}</b> if you put it in a ${esc(pairBundle.name)} bundle.</p>
            <span class="btn sm green">Bundle it</span></a>` : ''}

        <div class="accs">
          <details class="acc" open><summary>How it works</summary>${perksHtml}</details>
          <details class="acc"><summary>Pre-order &amp; pick-up</summary><p>${esc(s.announcement || '')}<br>${esc(s.pickup_label)}${s.pickup_detail ? ' · ' + esc(s.pickup_detail) : ''}${s.delivery_enabled ? `<br>${esc(s.delivery_label)}` : ''}</p></details>
          <details class="acc"><summary>Payment</summary><p>Pay by QRIS or bank transfer and upload your proof.</p></details>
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
const open = () => d.images.length && lightbox(d.images, current, d.title, d.category);
$('#stage').addEventListener('click', open);
$('#stage').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });

const step = $('.buyrow .stepper') && bindStepper($('.buyrow .stepper'));

/* ---------- send this design to a friend ----------
   Phones: the share menu, with the bookmark photo attached. Laptops: WhatsApp with the link.
   Someone who has ordered before shares with their own code (?ref=BW-…): if the friend orders and pays,
   they get a free dice roll, same as the invite link on the order page. */
const shareUrl = (() => {
  const u = new URL(`product.html?id=${encodeURIComponent(d.id)}`, location.href);
  const mine = myOrders().slice().sort((a, b) => (b.at || 0) - (a.at || 0))[0];
  if (mine?.code) u.searchParams.set('ref', mine.code);
  return u.href;
})();
const shareText = () => {
  const id = lang() === 'id';
  if (d.is_custom) return id ? `Bisa bikin pembatas buku desain sendiri di Bookworm (${rp(c.price)}):` : `You can get your own bookmark design made at Bookworm (${rp(c.price)}):`;
  return id ? `Lihat pembatas buku ${d.title} dari Bookworm (${rp(c.price)}):` : `Look at this ${d.title} bookmark from Bookworm (${rp(c.price)}):`;
};
$('#share').addEventListener('click', async () => {
  const text = `${shareText()}\n${shareUrl}`;
  if (navigator.share) {
    try {
      // share the photo as PNG: some chat apps turn .webp pictures into stickers
      const src = d.images[0] && d.images[0].replace(/^(assets\/img\/products\/[\w-]+)\.webp$/, '$1.png');
      if (src && navigator.canShare) {
        const blob = await (await fetch(src)).blob();
        const file = new File([blob], `bookworm-${d.id}.${(blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}`, { type: blob.type });
        if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return; }
      }
      await navigator.share({ text });
      return;
    } catch (e) { if (e?.name === 'AbortError') return; /* closed the menu */ }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
});
$('#sharecopy').addEventListener('click', async e => {
  try { await navigator.clipboard.writeText(shareUrl); e.target.textContent = lang() === 'id' ? 'Link tersalin ✓' : 'Link copied ✓'; }
  catch { prompt('Copy this link:', shareUrl); }
});

// Custom bookmarks: describe it, or upload a finished design.
let picked = null;
const mode = () => document.querySelector('[name=cmode]:checked')?.value || 'describe';
const showMode = () => {
  const own = mode() === 'file';
  $('#file-box').hidden = !own;
  $('#note-label').innerHTML = own ? 'Anything we should know? <em>(optional)</em>' : 'Describe your design <em>(character, quote, book, colours)</em>';
  $('#note').placeholder = own ? 'e.g. Leave out the text at the bottom, don’t crop the corners' : PH;
  $('#custom-tip').textContent = own ? 'We’ll check the file and message you on WhatsApp if anything needs fixing.' : 'We’ll confirm the sketch with you on WhatsApp.';
  $('#note-err').hidden = true; $('#file-err').hidden = true;
  $('#lvl-box').hidden = own; $('#lvl-err').hidden = true;
  showPrice();
};
const showPrice = () => { $('#price').innerHTML = rp(c.price) + priceFee(); };
if (d.is_custom) {
  $$('[name=cmode]').forEach(r => r.addEventListener('change', showMode));
  $$('[name=lvl]').forEach(r => r.addEventListener('change', () => { $('#lvl-err').hidden = true; showPrice(); }));
  $('#dfile').addEventListener('change', e => {
    const f = e.target.files[0] || null;
    const bad = f && checkDesignFile(f);
    picked = f && !bad ? f : null;
    if (bad) e.target.value = '';
    $('#file-err').textContent = bad || ''; $('#file-err').hidden = !bad;
    $('#dfile-name').textContent = picked ? '✓ ' + picked.name : 'PNG, JPG or PDF · max 15 MB';
    unreadable = false; setPlaced(null);
    if (picked) place();
  });
  $('#replace').addEventListener('click', place);
}
// Placing the picture on the bookmark (opens right after choosing the file; "Change placement" opens it again).
let placed = null, placedUrl = '', unreadable = false;
const placeable = () => !!picked && canPlace(picked) && !unreadable;
function setPlaced(res) {
  placed = res;
  if (placedUrl) URL.revokeObjectURL(placedUrl);
  placedUrl = res ? URL.createObjectURL(res.preview) : '';
  $('#placed').hidden = !picked;
  $('#placed-img').hidden = !res;
  if (res) $('#placed-img').src = placedUrl;
  $('#placed-t').textContent = res ? 'Placed on the bookmark' : placeable() ? 'Not placed yet' : 'We’ll print this file as it is. Tell us below if anything needs moving.';
  $('#replace').hidden = !placeable();
  $('#replace').textContent = res ? 'Change placement' : 'Place it on the bookmark';
}
async function place() {
  if (!placeable()) { setPlaced(null); return; }
  const res = await placeDesign(picked, { category: d.category, place: placed?.place, note: $('#note').value, backBlob: placed?.backFile || null, backName: placed?.backName || '' });
  if (res === false) unreadable = true;   // e.g. a PDF, or HEIC outside Safari
  if (res) { $('#note').value = res.note; setPlaced(res); }
  else setPlaced(placed);
}

$('#add').addEventListener('click', async () => {
  let note = '', file = null;
  if (d.is_custom) {
    note = $('#note').value.trim();
    if (mode() === 'file') {
      if (!picked) { $('#file-err').textContent = 'Choose your design file first.'; $('#file-err').hidden = false; $('#dfile').focus(); return; }
      try { file = await withPlacement(await putFile(picked), placed); }
      catch { $('#file-err').textContent = 'Your browser couldn’t keep this file. Try another browser, or send it to us on WhatsApp after ordering.'; $('#file-err').hidden = false; return; }
    } else {
      $('#lvl-err').hidden = !!level();
      if (!level()) { $('#lvl-box').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      $('#note-err').hidden = note.length >= 3;
      if (note.length < 3) { $('#note').focus(); return; }
    }
  }
  const qty = step ? step.get() : 1;
  const lvl = d.is_custom && !file ? level() : '', fee = lvl ? fees[lvl] : 0;
  const bd = lvl && d.category === 'mag' ? document.querySelector('[name=bd]:checked')?.value || '' : '';
  addSingle(d.id, qty, note, file, lvl, bd);
  if (d.is_custom) { $('#note').value = ''; picked = null; $('#dfile').value = ''; $('#dfile-name').textContent = 'PNG, JPG or PDF · max 15 MB'; setPlaced(null);
    $$('[name=lvl]').forEach(r => { r.checked = false; }); $$('[name=bd]').forEach(r => { r.checked = !r.value; }); showPrice(); }
  toast(`<b>${qty} × ${esc(d.title)}</b> added · ${rp((c.price + fee) * qty)}${rollNote(qty)}`, { img: thumbOf(d), action: { href: 'cart.html', label: 'View cart' } });
});

// "✓ 2 already in your cart": so nobody adds the same one twice by accident
function showInCart() {
  const n = singleQty(d.id), box = $('#incart');
  box.hidden = !n;
  if (n) box.innerHTML = `✓ <b>${n}</b> <span>already in your cart</span> · <a href="cart.html">View cart</a>`;
}
showInCart();
window.addEventListener('cart:change', showInCart);
window.addEventListener('pageshow', showInCart);

document.addEventListener('click', e => {
  const z = e.target.closest('[data-zoom]');
  if (z) { const x = idx.design[z.dataset.zoom]; lightbox(x.images, 0, x.title, x.category); }
});
