import { loadCatalog, api, friendlyError, rememberOrder, MODE, dropCatalogCache } from '../api.js?v=202612051202';
import { getCart, pickedLines, clearPicked } from '../cart.js?v=202612051202';
import { priceCart } from '../pricing.js?v=202612051202';
import { $, $$, esc, rp, renderChrome, fatal, sheet, lines2br, paintCountdown } from '../ui.js?v=202612051202';
import { savedRef, forgetRef } from '../visit.js?v=202612051202';
import { SEED } from '../seed.js?v=202612051202';
import { cartFiles, getFile, deleteFile, noteWithFile, fileChip } from '../files.js?v=202612051202';

renderChrome('cart', SEED.settings);
const page = $('#page');
let cat;
try { cat = await loadCatalog({ fresh: true }); } catch { fatal(page, 'We couldn’t load checkout. Check your connection and refresh.'); throw new Error('catalog'); }
const s = cat.settings;
renderChrome('cart', s);

// Only the items ticked in the cart are ordered; the others stay in the cart for later.
const lines = pickedLines(getCart());
const P = priceCart(lines, cat);
if (!lines.length) { location.replace('cart.html'); throw new Error('empty'); }
if (!P.ok || !s.store_open) { location.replace('cart.html'); throw new Error('cart has problems'); }

const designs = cartFiles(lines,(id, kind) => kind === 'bundle' ? (cat.bundles.find(b => b.id === id)?.name || id) : (cat.designs.find(d => d.id === id)?.title || id));
const draft = (() => { try { return JSON.parse(sessionStorage.getItem('bw_checkout')) || {}; } catch { return {}; } })();
let proofFile = null;

page.innerHTML = `
  <div class="page-head"><p class="eyebrow"><a href="cart.html" class="textlink">← Cart</a></p>
    <h1 style="font-size:clamp(40px,9vw,64px)">Check<span class="script">out</span></h1></div>
  <form class="checkout" id="form" novalidate>
    <div>
      <div id="errors"></div>
      <section class="box">
        <h2><span class="n">1</span>Your details</h2>
        <label class="field" id="f-name"><span>Full name</span><input type="text" name="name" autocomplete="name" maxlength="80" required value="${esc(draft.name || '')}"><span class="err" hidden>Please enter your name.</span></label>
        <label class="field" id="f-contact"><span>WhatsApp number <em>— we’ll confirm here</em></span><input type="tel" name="contact" autocomplete="tel" inputmode="tel" placeholder="08xx xxxx xxxx" maxlength="20" required value="${esc(draft.contact || '')}"><span class="err" hidden>Please enter a valid WhatsApp number.</span></label>
        <label class="field"><span>Instagram <em>(optional)</em></span><input type="text" name="instagram" maxlength="40" placeholder="@yourhandle" value="${esc(draft.instagram || '')}"></label>
      </section>

      <section class="box">
        <h2><span class="n">2</span>Pick-up or delivery</h2>
        <label class="choice"><input type="radio" name="fulfillment" value="pickup" ${draft.fulfillment !== 'delivery' ? 'checked' : ''}>
          <span><b>${esc(s.pickup_label)}</b><small>${esc(s.pickup_detail || '')}</small></span></label>
        ${s.delivery_enabled ? `<label class="choice"><input type="radio" name="fulfillment" value="delivery" ${draft.fulfillment === 'delivery' ? 'checked' : ''}>
          <span><b>${esc(s.delivery_label)}</b><small>We’ll arrange the time with you on WhatsApp.</small></span></label>` : ''}
        <label class="field" id="f-address" ${draft.fulfillment === 'delivery' ? '' : 'hidden'}><span>Delivery address</span>
          <textarea name="address" maxlength="300" placeholder="Building / kos name, room, street, landmark">${esc(draft.address || '')}</textarea><span class="err" hidden>Please enter your delivery address.</span></label>
      </section>

      <section class="box">
        <h2><span class="n">3</span>Payment</h2>
        <label class="choice"><input type="radio" name="payment" value="transfer" ${draft.payment !== 'cod' ? 'checked' : ''}>
          <span><b>Pay now — QRIS or transfer</b><small>Upload your proof of payment. We’ll verify it.</small></span></label>
        <div class="payinfo" id="payinfo" ${draft.payment === 'cod' ? 'hidden' : ''}>
          <div><span class="muted small">Amount to pay</span><div style="font-size:26px;font-weight:800">${rp(P.total)}</div></div>
          ${s.qris_url ? `<img class="qris" src="${esc(s.qris_url)}" alt="QRIS code for Bookworm">` : ''}
          ${s.bank_info ? `<pre>${esc(s.bank_info)}</pre>` : ''}
          ${!s.qris_url && !s.bank_info ? '<p style="margin:0">We’ll send the payment details on WhatsApp right after you order.</p>' : ''}
          <div>
            <span style="font-weight:700">Proof of payment <span class="muted" style="font-weight:500">(you can also upload it later)</span></span>
            <div class="upload" style="margin-top:8px">
              <label class="btn sm alt" for="proof">Choose photo</label>
              <input id="proof" type="file" accept="image/*,application/pdf" class="sr">
              <span id="proof-name" class="small muted">No file yet</span>
            </div>
          </div>
        </div>
        <label class="choice" style="margin-top:10px"><input type="radio" name="payment" value="cod" ${draft.payment === 'cod' ? 'checked' : ''}>
          <span><b>Pay cash on pick-up / delivery</b><small>Bring the exact amount if you can.</small></span></label>
      </section>

      <section class="box">
        <h2><span class="n">4</span>Notes <span class="muted" style="font-size:16px;font-weight:600">(optional)</span></h2>
        <label class="field" style="margin:0"><span class="sr">Notes</span><textarea name="notes" maxlength="500" placeholder="Anything we should know?">${esc(draft.notes || '')}</textarea></label>
      </section>
    </div>

    <aside class="summary patch white">
      <h2>Your order</h2>
      <div class="mini-items">${P.rows.map(r => r.line.kind === 'single'
        ? `<div class="it"><span>${r.qty} × ${esc(r.design.title)}<small>${esc(r.category.name)}${r.line.file ? ' · ' + esc(fileChip(r.line.file)) : ''}</small></span><b>${rp(r.total)}</b></div>`
        : `<div class="it"><span>${r.qty} × ${esc(r.bundle.name)} bundle<small>${r.sets.map((set, i) => `${i + 1}) ${set.map(p => esc(p.design.title) + (p.file ? ' (' + esc(fileChip(p.file)) + ')' : '')).join(' + ')}`).join('<br>')}</small></span><b>${rp(r.total)}</b></div>`).join('')}</div>
      <div class="tot"><span>Regular price</span><span>${rp(P.regular)}</span></div>
      ${P.savings ? `<div class="tot save"><span>Bundle savings</span><span>−${rp(P.savings)}</span></div>` : ''}
      <div class="tot big"><span>Total</span><span>${rp(P.total)}</span></div>
      <button class="btn block" type="submit" style="margin-top:18px">Review order</button>
      <p class="cd-line" data-countdown hidden></p>
      ${MODE === 'preview' ? '<p class="small muted" style="margin:10px 0 0;text-align:center">Preview mode: the order is saved on this device only.</p>' : ''}
    </aside>
  </form>`;

paintCountdown();
const form = $('#form');
const val = n => form.elements[n]?.value?.trim() || '';
const radio = n => form.querySelector(`[name=${n}]:checked`)?.value;

form.addEventListener('change', e => {
  if (e.target.name === 'fulfillment') $('#f-address').hidden = radio('fulfillment') !== 'delivery';
  if (e.target.name === 'payment') $('#payinfo').hidden = radio('payment') !== 'transfer';
  if (e.target.id === 'proof') {
    proofFile = e.target.files[0] || null;
    if (proofFile && proofFile.size > 15 * 1024 * 1024) { proofFile = null; e.target.value = ''; $('#proof-name').textContent = 'That file is too big (max 15 MB).'; return; }
    $('#proof-name').textContent = proofFile ? '✓ ' + proofFile.name : 'No file yet';
  }
});
form.addEventListener('input', () => {
  try { sessionStorage.setItem('bw_checkout', JSON.stringify({ name: val('name'), contact: val('contact'), instagram: val('instagram'), fulfillment: radio('fulfillment'), address: val('address'), payment: radio('payment'), notes: val('notes') })); } catch { /* ignore */ }
});

function validate() {
  const checks = [
    ['f-name', val('name').length >= 2],
    ['f-contact', (d => d.length >= 9 && d.length <= 15)(val('contact').replace(/\D/g, ''))],
    ['f-address', radio('fulfillment') !== 'delivery' || val('address').length >= 5],
  ];
  let first = null;
  for (const [id, ok] of checks) {
    const f = $('#' + id);
    f.classList.toggle('invalid', !ok);
    f.querySelector('.err').hidden = ok;
    if (!ok && !first) first = f;
  }
  if (first) { first.scrollIntoView({ behavior: 'smooth', block: 'center' }); first.querySelector('input,textarea').focus({ preventScroll: true }); }
  return !first;
}

form.addEventListener('submit', e => {
  e.preventDefault();
  if (!validate()) return;
  const payload = {
    customer: { name: val('name'), contact: val('contact'), instagram: val('instagram').replace(/^@/, '') },
    fulfillment: radio('fulfillment'), address: radio('fulfillment') === 'delivery' ? val('address') : '',
    payment_method: radio('payment'), notes: val('notes'),
    lines: lines.map(l => l.kind === 'single'
      ? { kind: 'single', design: l.design, qty: l.qty, note: noteWithFile(l.note, l.file) }
      : { kind: 'bundle', bundle: l.bundle, sets: l.sets.map(set => set.map(p => ({ design: p.design, note: noteWithFile(p.note, p.file) }))) }),
  };
  sheet('Review your order', `
    <div class="mini-items">${$('.mini-items').innerHTML}</div>
    <div class="tot"><span>Regular price</span><span>${rp(P.regular)}</span></div>
    ${P.savings ? `<div class="tot save"><span>Bundle savings</span><span>−${rp(P.savings)}</span></div>` : ''}
    <div class="tot big"><span>Total</span><span>${rp(P.total)}</span></div>
    <div class="review" style="margin-top:16px"><dl>
      <dt>Name</dt><dd>${esc(payload.customer.name)}</dd>
      <dt>WhatsApp</dt><dd>${esc(payload.customer.contact)}</dd>
      ${payload.customer.instagram ? `<dt>Instagram</dt><dd>@${esc(payload.customer.instagram)}</dd>` : ''}
      <dt>Collect</dt><dd>${payload.fulfillment === 'delivery' ? 'Delivery: ' + lines2br(payload.address) : esc(s.pickup_label) + (s.pickup_detail ? ' · ' + esc(s.pickup_detail) : '')}</dd>
      <dt>Payment</dt><dd>${payload.payment_method === 'cod' ? 'Cash on pick-up / delivery' : `QRIS / transfer${proofFile ? ' · proof attached' : ' · proof later'}`}</dd>
      ${payload.notes ? `<dt>Notes</dt><dd>${lines2br(payload.notes)}</dd>` : ''}
    </dl></div>
    <p class="form-error" id="place-err" hidden></p>
    <div style="display:flex;gap:10px;margin-top:20px;flex-wrap:wrap">
      <button class="btn" type="button" id="place" style="flex:1">Place order · ${rp(P.total)}</button>
      <button class="btn alt" type="button" data-close>Edit</button>
    </div>`, body => {
    const btn = body.querySelector('#place');
    btn.addEventListener('click', async () => {
      btn.disabled = true; btn.textContent = 'Placing order…';
      const err = body.querySelector('#place-err'); err.hidden = true;
      try {
        const res = await api.placeOrder(payload);
        rememberOrder(res);
        // came from a friend's share link: their board gets a roll once this order is paid
        const ref = savedRef();
        if (ref && ref !== res.code) {
          try { await api.setOrderRef(res.code, res.token, ref); forgetRef(); } catch (e4) { console.warn('invite not linked', e4); }
        }
        let upfail = false, designfail = false;
        // the customer's own design files go up first: they matter more than the proof, which can be re-sent easily
        for (const [n, x] of designs.entries()) {
          btn.textContent = designs.length > 1 ? `Uploading design ${n + 1} of ${designs.length}…` : 'Uploading your design…';
          try {
            const rec = await getFile(x.file.id);
            if (!rec?.blob) throw new Error('missing');
            await api.uploadDesign(res.code, res.token, rec.blob, x.file.name, x.label);
            deleteFile(x.file.id);
          } catch (e3) { console.error(e3); designfail = true; }
        }
        if (proofFile && payload.payment_method === 'transfer') {
          btn.textContent = 'Uploading proof…';
          try { await api.uploadProof(res.code, res.token, proofFile); } catch { upfail = true; }
        }
        clearPicked(lines.map(l => l.id));   // the unticked items stay in the cart
        try { sessionStorage.removeItem('bw_checkout'); } catch { /* ignore */ }
        location.href = `order.html?c=${encodeURIComponent(res.code)}&t=${encodeURIComponent(res.token)}&new=1${upfail ? '&upfail=1' : ''}${designfail ? '&designfail=1' : ''}`;
      } catch (e2) {
        console.error(e2);
        dropCatalogCache();
        err.textContent = friendlyError(e2); err.hidden = false;
        btn.disabled = false; btn.textContent = `Place order · ${rp(P.total)}`;
      }
    });
  });
});
