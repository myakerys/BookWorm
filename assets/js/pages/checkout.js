import { loadCatalog, api, friendlyError, rememberOrder, MODE, dropCatalogCache } from '../api.js?v=202612102200';
import { getCart, pickedLines, clearPicked } from '../cart.js?v=202612102200';
import { priceCart } from '../pricing.js?v=202612102200';
import { $, $$, esc, rp, renderChrome, fatal, sheet, lines2br, paintCountdown, feeHtml } from '../ui.js?v=202612102200';
import { savedRef, forgetRef } from '../visit.js?v=202612102200';
import { SEED } from '../seed.js?v=202612102200';
import { cartFiles, getFile, deleteFile, noteWithFile, fileChip } from '../files.js?v=202612102200';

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
// Pay first: the order can't be placed without a payment screenshot (unless no payment details are set, then we send them on WhatsApp).
const needProof = !!(s.qris_url || s.bank_info);
// Delivery is only on the UB campus, so ask for a campus spot, not a street address.
const UB_PLACES = ['FIB', 'FISIP', 'FEB', 'FH', 'FIA', 'FILKOM', 'FT', 'FMIPA', 'FP', 'FAPET', 'FPIK', 'FTP', 'FK', 'FKG', 'FKH', 'FIKES', 'Vokasi', 'Pascasarjana', 'Rektorat', 'Perpustakaan Pusat', 'Masjid Raden Patah', 'Samantha Krida'];
const campusSpot = () => {
  const s = [val('faculty'), val('building'), val('landmark')].filter(Boolean).join(' · ');
  return s.length < 5 ? s + ' (UB)' : s;   // the server wants at least 5 characters; "FIB" alone is fine
};

page.innerHTML = `
  <div class="page-head"><p class="eyebrow"><a href="cart.html" class="textlink">← Cart</a></p>
    <h1 style="font-size:clamp(40px,9vw,64px)">Check<span class="script">out</span></h1></div>
  <form class="checkout" id="form" novalidate>
    <div>
      <div id="errors"></div>
      <section class="box">
        <h2><span class="n">1</span>Your details</h2>
        <label class="field" id="f-name"><span>Full name</span><input type="text" name="name" autocomplete="name" maxlength="80" required value="${esc(draft.name || '')}"><span class="err" hidden>Please enter your name.</span></label>
        <label class="field" id="f-contact"><span>WhatsApp number <em>(we’ll confirm here)</em></span><input type="tel" name="contact" autocomplete="tel" inputmode="tel" placeholder="08xx xxxx xxxx" maxlength="20" required value="${esc(draft.contact || '')}"><span class="err" hidden>Please enter a valid WhatsApp number.</span></label>
        <label class="field"><span>Instagram <em>(optional)</em></span><input type="text" name="instagram" maxlength="40" placeholder="@yourhandle" value="${esc(draft.instagram || '')}"></label>
      </section>

      <section class="box">
        <h2><span class="n">2</span>Pick-up or delivery</h2>
        <label class="choice"><input type="radio" name="fulfillment" value="pickup" ${draft.fulfillment !== 'delivery' ? 'checked' : ''}>
          <span><b>${esc(s.pickup_label)}</b><small>${esc(s.pickup_detail || '')}</small></span></label>
        ${s.delivery_enabled ? `<label class="choice"><input type="radio" name="fulfillment" value="delivery" ${draft.fulfillment === 'delivery' ? 'checked' : ''}>
          <span><b>${esc(s.delivery_label)}</b><small>We’ll arrange the time with you on WhatsApp.</small></span></label>` : ''}
        <div id="addr-box" style="margin-top:14px" ${draft.fulfillment === 'delivery' ? '' : 'hidden'}>
          <p class="small muted" style="margin:0 0 12px">Where on campus should we bring it?</p>
          <label class="field" id="f-address"><span>Faculty / area</span>
            <input type="text" name="faculty" list="ub-places" maxlength="80" placeholder="e.g. FIB" value="${esc(draft.faculty || '')}">
            <span class="err" hidden>Please tell us the faculty or area.</span></label>
          <datalist id="ub-places">${UB_PLACES.map(p => `<option value="${esc(p)}">`).join('')}</datalist>
          <label class="field"><span>Building, floor / room <em>(optional)</em></span>
            <input type="text" name="building" maxlength="80" placeholder="e.g. Gedung A, 2nd floor" value="${esc(draft.building || '')}"></label>
          <label class="field"><span>Landmark / where to meet <em>(optional)</em></span>
            <input type="text" name="landmark" maxlength="120" placeholder="e.g. in front of the canteen" value="${esc(draft.landmark || '')}"></label>
        </div>
      </section>

      <section class="box">
        <h2><span class="n">3</span>Payment</h2>
        <p class="small muted" style="margin:0 0 12px">Once your payment’s in, we’ll start working on your order.</p>
        <div class="payinfo" id="payinfo" style="margin-top:0">
          <div><span class="muted small">Amount to pay</span><div style="font-size:26px;font-weight:800">${rp(P.total)}</div></div>
          ${s.qris_url ? `<img class="qris" src="${esc(s.qris_url)}" alt="QRIS code for Bookworm">` : ''}
          ${s.bank_info ? `<pre>${esc(s.bank_info)}</pre>` : ''}
          ${!s.qris_url && !s.bank_info ? '<p style="margin:0">We’ll send the payment details on WhatsApp right after you order.</p>' : ''}
          <div class="field" id="f-proof" style="margin:0">
            <span style="font-weight:700">Proof of payment${needProof ? '' : ' <span class="muted" style="font-weight:500">(you can also upload it later)</span>'}</span>
            <div class="upload" style="margin-top:8px">
              <label class="btn sm alt" for="proof">Choose photo</label>
              <input id="proof" type="file" accept="image/*,application/pdf" class="sr">
              <span id="proof-name" class="small muted">No file yet</span>
            </div>
            <span class="err" hidden>Don’t forget to upload your proof of payment.</span>
          </div>
        </div>
      </section>

      <section class="box">
        <h2><span class="n">4</span>Notes <span class="muted" style="font-size:16px;font-weight:600">(optional)</span></h2>
        <label class="field" style="margin:0"><span class="sr">Notes</span><textarea name="notes" maxlength="500" placeholder="Anything we should know?">${esc(draft.notes || '')}</textarea></label>
      </section>
    </div>

    <aside class="summary patch white">
      <h2>Your order</h2>
      <div class="mini-items">${P.rows.map(r => r.line.kind === 'single'
        ? `<div class="it"><span>${r.qty} × ${esc(r.design.title)}<small>${esc(r.category.name)}${r.fee ? ' · ' + feeHtml(r.level, r.fee) : ''}${r.line.file ? ' · ' + esc(fileChip(r.line.file)) : ''}</small></span><b>${rp(r.total)}</b></div>`
        : `<div class="it"><span>${r.qty} × ${esc(r.bundle.name)} bundle<small>${r.sets.map((set, i) => `${i + 1}) ${set.map(p => esc(p.design.title) + (p.fee ? ' ' + feeHtml(p.level, p.fee) : '') + (p.file ? ' (' + esc(fileChip(p.file)) + ')' : '')).join(' + ')}`).join('<br>')}</small></span><b>${rp(r.total)}</b></div>`).join('')}</div>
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
  if (e.target.name === 'fulfillment') $('#addr-box').hidden = radio('fulfillment') !== 'delivery';
  if (e.target.id === 'proof') {
    proofFile = e.target.files[0] || null;
    if (proofFile && proofFile.size > 15 * 1024 * 1024) { proofFile = null; e.target.value = ''; $('#proof-name').textContent = 'That file is too big (max 15 MB).'; return; }
    $('#proof-name').textContent = proofFile ? '✓ ' + proofFile.name : 'No file yet';
    if (proofFile) { $('#f-proof').classList.remove('invalid'); $('#f-proof .err').hidden = true; }
  }
});
form.addEventListener('input', () => {
  try { sessionStorage.setItem('bw_checkout', JSON.stringify({ name: val('name'), contact: val('contact'), instagram: val('instagram'), fulfillment: radio('fulfillment'), faculty: val('faculty'), building: val('building'), landmark: val('landmark'), notes: val('notes') })); } catch { /* ignore */ }
});

function validate() {
  const checks = [
    ['f-name', val('name').length >= 2],
    ['f-contact', (d => d.length >= 9 && d.length <= 15)(val('contact').replace(/\D/g, ''))],
    ['f-address', radio('fulfillment') !== 'delivery' || val('faculty').length >= 2],
    ['f-proof', !needProof || !!proofFile],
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

// For a custom bookmark: they upload their own design (no design fee), or we design it at the level they picked.
const designPick = p => p.file ? { own: true } : p.level ? { level: p.level } : {};
// A magnetic one we design: the border they picked goes at the start of the note for the team.
const noteOf = p => { const n = noteWithFile(p.note, p.file); return !p.file && ['thin', 'double'].includes(p.border) ? `[Border: ${p.border} line]${n ? ' ' + n : ''}` : n; };

form.addEventListener('submit', e => {
  e.preventDefault();
  if (!validate()) return;
  const payload = {
    customer: { name: val('name'), contact: val('contact'), instagram: val('instagram').replace(/^@/, '') },
    fulfillment: radio('fulfillment'), address: radio('fulfillment') === 'delivery' ? campusSpot() : '',
    payment_method: 'transfer', notes: val('notes'),   // pre-orders are paid up front: no cash option
    lines: lines.map(l => l.kind === 'single'
      ? { kind: 'single', design: l.design, qty: l.qty, note: noteOf(l), ...designPick(l) }
      : { kind: 'bundle', bundle: l.bundle, sets: l.sets.map(set => set.map(p => ({ design: p.design, note: noteOf(p), ...designPick(p) }))) }),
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
      <dt>Payment</dt><dd>QRIS / transfer${proofFile ? ' · proof attached' : ' · proof later'}</dd>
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
