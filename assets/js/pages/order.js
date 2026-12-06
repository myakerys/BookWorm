import { loadCatalog, api, friendlyError, myOrders, MODE } from '../api.js?v=202612062217';
import { orderText } from '../pricing.js?v=202612062217';
import { $, esc, rp, renderChrome, params, lines2br, waLink, icon, sheet, WORM, IDEA_HEAD } from '../ui.js?v=202612062217';
import { SEED } from '../seed.js?v=202612062217';
import { checkDesignFile, fileChip, DESIGN_ACCEPT } from '../files.js?v=202612062217';
import { celebrate } from '../celebrate.js?v=202612062217';
import { inviteLink, track } from '../visit.js?v=202612062217';

// The Bookworm board card: a yellow ladder like the ones on the board, out of its hole, with a gold sparkle at the top (the prize).
const LADDER = (() => {
  const rungs = (dy = 0) => [22, 32, 42, 52, 62].map(y => `<line x1="20" y1="${y + dy}" x2="34" y2="${y + dy}"/>`).join('');
  const rails = '<line x1="20" y1="13" x2="20" y2="73"/><line x1="34" y1="13" x2="34" y2="73"/>';
  return `<svg class="cta-ladder" viewBox="0 -6 60 88" aria-hidden="true">
    <ellipse cx="25" cy="74" rx="20" ry="6.5" fill="#8a5a3a"/><ellipse cx="25" cy="74.6" rx="15" ry="4.2" fill="#3a2318"/>
    <g transform="rotate(14 25 72)" stroke-linecap="round">
      <g transform="translate(2.5 2.5)" stroke="rgba(43,13,19,.45)" stroke-width="4.6">${rails}${rungs()}</g>
      <g stroke="#2f6e73" stroke-width="3.6">${rungs(1.6)}</g>
      <g stroke="#d8c441" stroke-width="4.2">${rungs()}${rails}</g>
    </g>
    <path class="spark" d="M43 -4.5l1.9 4.6 4.6 1.9-4.6 1.9-1.9 4.6-1.9-4.6-4.6-1.9 4.6-1.9z" fill="#f2d64b" stroke="#4a1d24" stroke-width="1.3" stroke-linejoin="round"/>
    <circle cx="52" cy="10" r="1.6" fill="#f2d64b"/><circle cx="33" cy="1" r="1.2" fill="#f2d64b"/>
  </svg>`;
})();
// The pick-up card's corner: a drawn ribbon bow in the shop's colours (rose loops, deep-rose knot, notched tails).
const BOW = `<svg class="pc-bow" viewBox="0 0 80 72" aria-hidden="true">
    <g stroke="#4a1d24" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
      <path d="M36 36 21 62l6-1.5 1.5 6.5L43 40z" fill="#e3a3ae"/>
      <path d="M44 36l15 26-6-1.5-1.5 6.5L37 40z" fill="#e3a3ae"/>
      <path d="M38 30C27 10 5 11 6 28c1 14 22 13 32 6z" fill="#e3a3ae"/>
      <path d="M42 30C53 10 75 11 74 28c-1 14-22 13-32 6z" fill="#e3a3ae"/>
      <path d="M35 31c-7-6-16-9-21-5M45 31c7-6 16-9 21-5" fill="none" stroke="#b4506a" stroke-width="2"/>
      <path d="M12 22c2-3 5-4 8-3.5M60 18.5c3-.5 6 .5 8 3.5" fill="none" stroke="#fffdf9" stroke-width="2.2"/>
      <rect x="33.5" y="24.5" width="13" height="15" rx="4.5" fill="#b4506a"/>
    </g>
  </svg>`;
const TICKET = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h15A1.5 1.5 0 0 1 21 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5V14a2 2 0 0 0 0-4z"/><path d="M15 6.5v11" stroke-dasharray="2 2.2"/></svg>';

renderChrome('track', SEED.settings);
const page = $('#page');
const cat = await loadCatalog().catch(() => SEED);
const s = cat.settings;
renderChrome('track', s);

const q = params();
const code = q.get('c'), token = q.get('t');

if (!code || !token) listMine();
else load();

function listMine() {
  const list = myOrders();
  page.innerHTML = `
    <div class="page-head"><h1 style="font-size:clamp(40px,9vw,64px)">Track your <span class="script">order</span></h1>
      <p class="lede">${list.length ? 'Orders placed on this device.' : 'No orders on this device yet.<br>Use the link from your order page or WhatsApp.'}</p></div>
    <div style="padding-bottom:64px">
      ${list.map(o => `<a class="line" style="text-decoration:none;grid-template-columns:54px 1fr" href="order.html?c=${encodeURIComponent(o.code)}&t=${encodeURIComponent(o.token)}">
        <span class="thumb tile cat-mag" style="width:54px;height:54px"><img src="${IDEA_HEAD}" alt=""></span>
        <span><h3>${esc(o.code)}</h3><span class="sub">${new Date(o.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })} · ${rp(o.total)}</span></span></a>`).join('')}
      ${list.length ? '' : '<a class="btn" href="shop.html">Start shopping</a>'}
    </div>`;
}

async function load() {
  let o;
  try { o = await api.getOrder(code, token); } catch (e) {
    page.innerHTML = `<div class="empty"><img src="${WORM}" alt=""><h2>Hmm.</h2><p>${esc(friendlyError(e))}</p><a class="btn" href="order.html">My orders</a></div>`;
    return;
  }
  const isNew = q.get('new');
  if (isNew && !sessionStorage.getItem('bw_tracked_' + code)) { track('order'); try { sessionStorage.setItem('bw_tracked_' + code, '1'); } catch { /* ignore */ } }
  const steps = ['pending', 'confirmed', 'processing', 'completed'];
  const stepNames = ['Received', 'Confirmed', 'Making', 'Done'];
  const at = steps.indexOf(o.status);
  const needsProof = o.payment_method === 'transfer' && ['unpaid', 'rejected'].includes(o.payment_status);
  const payLabel = { unpaid: o.payment_method === 'cod' ? 'Pay on pick-up' : 'Waiting for payment', proof_submitted: 'Proof received, checking', paid: 'Paid', rejected: 'Proof not accepted, please re-upload', refunded: 'Refunded' }[o.payment_status] || o.payment_status;
  const link = location.href.replace(/&(new|upfail|designfail)=1/g, '');
  const isCustom = id => !!cat.designs.find(d => d.id === id)?.is_custom;
  const hasCustom = o.items.some(it => it.kind === 'single' ? isCustom(it.design_id) : it.sets.some(set => set.some(p => isCustom(p.design_id))));
  const files = o.design_files || [];
  const canAddDesign = !['completed', 'cancelled'].includes(o.status);
  const msg = `Hi Bookworm! I just placed an order.\n\n${orderText(o, rp)}\n\nOrder page: ${link}`;

  page.innerHTML = `
    <div class="order-hero">
      <img src="${WORM}" alt="">
      <h1 style="font-size:clamp(36px,8vw,56px);margin-top:8px">${isNew ? 'You climbed the <span class="script">ladder</span>!' : 'Your <span class="script">order</span>'}</h1>
      <p class="lede" style="margin:10px auto 0">${isNew ? 'Your order is in. Screenshot this or save the link.' : 'Here’s where things stand.'}</p>
      <div class="order-code">${esc(o.code)}</div>
      ${MODE === 'preview' ? '<p class="small muted" style="margin-top:10px">Preview mode: this order is saved on this device only.<br>Send it to us on WhatsApp so we actually see it.</p>' : ''}
    </div>

    ${o.status === 'cancelled' ? '<p class="form-error" style="text-align:center">This order was cancelled. Message us if that’s a surprise.</p>' : `
    <div class="track" aria-label="Order progress">${stepNames.map((n, i) => `<div class="${i < at ? 'done' : i === at ? 'now' : ''}"><b>${i + 1}</b>${n}</div>`).join('')}</div>`}

    <div id="game-slot"></div>
    <div id="invite-slot"></div>

    ${q.get('upfail') ?'<p class="form-error">Your order is saved, but the payment proof didn’t upload. Please try again below.</p>' : ''}
    ${q.get('designfail') ? '<p class="form-error">Your order is saved, but your design file didn’t upload. Please add it again below.</p>' : ''}

    <section class="box">
      <h2>Payment <span class="status-pill pay-${esc(o.payment_status)}" style="margin-left:auto;font-size:13px">${esc(payLabel)}</span></h2>
      ${needsProof ? `
        <div class="payinfo" style="margin-top:0">
          <div><span class="muted small">Amount to pay</span><div style="font-size:26px;font-weight:800">${rp(o.total)}</div></div>
          ${s.qris_url ? `<img class="qris" src="${esc(s.qris_url)}" alt="QRIS code for Bookworm">` : ''}
          ${s.bank_info ? `<pre>${esc(s.bank_info)}</pre>` : ''}
          ${!s.qris_url && !s.bank_info ? '<p style="margin:0">We’ll send payment details on WhatsApp.</p>' : ''}
          <div>
            <b>Upload proof of payment</b>
            <div class="upload" style="margin-top:8px">
              <label class="btn sm" for="proof">Choose photo</label>
              <input id="proof" type="file" accept="image/*,application/pdf" class="sr">
              <span id="proof-msg" class="small muted">Screenshot of the transfer is perfect.</span>
            </div>
          </div>
        </div>` : `<p style="margin:0">${o.payment_method === 'cod' ? 'Cash on pick-up / delivery.' : 'QRIS / bank transfer.'} Total ${rp(o.total)}.</p>`}
    </section>

    <section class="box">
      <h2>Items</h2>
      <div class="mini-items">${o.items.map(it => it.kind === 'single'
        ? `<div class="it"><span>${it.qty} × ${esc(it.name)}<small>${esc(it.category_name)}${it.note ? ' · “' + esc(it.note) + '”' : ''}</small></span><b>${rp(it.total)}</b></div>`
        : `<div class="it"><span>${it.qty} × ${esc(it.name)} bundle<small>${it.sets.map((set, i) => `${i + 1}) ${set.map(p => esc(p.design) + (p.note ? ' (“' + esc(p.note) + '”)' : '')).join(' + ')}`).join('<br>')}</small></span><b>${rp(it.total)}</b></div>`).join('')}</div>
      ${o.discount ? `<div class="tot save"><span>Bundle savings</span><span>−${rp(o.discount)}</span></div>` : ''}
      <div class="tot big"><span>Total</span><span>${rp(o.total)}</span></div>
    </section>

    ${hasCustom || files.length ? `
    <section class="box">
      <h2>Your design files</h2>
      ${files.length ? `<div class="mini-items">${files.map(f => `<div class="it"><span>${esc(fileChip(f))}<small>${esc(f.label || '')}</small></span><b style="color:var(--ok)">✓ Received</b></div>`).join('')}</div>`
        : '<p style="margin:0">Have a finished design? Upload it here and we’ll print it as is.</p>'}
      ${canAddDesign ? `<div class="upload" style="margin-top:12px">
        <label class="btn sm alt" for="dfile">${files.length ? 'Add another file' : 'Upload design'}</label>
        <input id="dfile" type="file" accept="${DESIGN_ACCEPT}" class="sr">
        <span id="dfile-msg" class="small muted">PNG, JPG or PDF · max 15 MB</span>
      </div>` : ''}
    </section>` : ''}

    <section class="box">
      <h2>Collect</h2>
      <p style="margin:0">${o.fulfillment === 'delivery' ? 'Delivery to:<br>' + lines2br(o.address) : esc(s.pickup_label) + (s.pickup_detail ? ' · ' + esc(s.pickup_detail) : '')}</p>
      <p class="small muted" style="margin:8px 0 0">For ${esc(o.customer_name)} · ${esc(o.contact)}</p>
      ${['completed', 'cancelled'].includes(o.status) ? '' : `<button class="btn block" type="button" id="showcard" style="margin-top:14px">${TICKET} ${o.fulfillment === 'delivery' ? 'Show this when we meet' : 'Show this at pick-up'}</button>`}
    </section>

    <div style="display:flex;gap:12px;flex-wrap:wrap;padding-bottom:64px">
      ${s.whatsapp ? `<a class="btn green" href="${waLink(s.whatsapp, msg)}" target="_blank" rel="noopener">${icon.wa} Send to Bookworm on WhatsApp</a>` : ''}
      <button class="btn alt" type="button" id="copy">Copy order link</button>
      <a class="btn alt" href="shop.html">Back to shop</a>
    </div>`;

  // Bookworm board: dice rolls are given as soon as the order is placed.
  if (o.status !== 'cancelled') api.getGame(code, token).then(g => {
    const slot = $('#game-slot'); if (!slot) return;
    const n = g.rolls_left, ready = g.prizes.filter(z => z.status === 'ready').length;
    slot.innerHTML = `<a class="game-cta patch green" href="game.html?c=${encodeURIComponent(code)}&t=${encodeURIComponent(token)}">
      ${LADDER}
      <span>${n ? `<b>You have ${n} dice roll${n === 1 ? '' : 's'}!</b><small>Play the Bookworm board. Reach square 30 for a free bookmark.</small>`
        : `<b>Your Bookworm board</b><small>${ready ? 'Your free bookmark code is ready.' : `You’re on square ${g.position}. Every bookmark you order adds a roll.`}</small>`}</span>
      <span class="btn sm green">${n ? 'Play' : 'See board'}</span></a>`;
    inviteCard(g);
    // 🎉 the first time this order's page opens on this device: "You got N dice rolls!"
    let seen = [];
    try { seen = JSON.parse(localStorage.getItem('bw_cele')) || []; } catch { /* ignore */ }
    const mine = isNew || myOrders().some(x => x.code === code);   // not when staff open a customer's link
    if (mine && g.order_rolls > 0 && n > 0 && !seen.includes(code)) {
      try { localStorage.setItem('bw_cele', JSON.stringify([code, ...seen].slice(0, 30))); } catch { /* ignore */ }
      celebrate({ rolls: g.order_rolls, href: `game.html?c=${encodeURIComponent(code)}&t=${encodeURIComponent(token)}` });
    }
  }).catch(() => { /* game not set up: just leave it out */ });

  // Invite a friend: their paid order gives this customer's board one more roll (see supabase/growth.sql).
  // Buttons: WhatsApp across the top, then Share (phones) and Copy side by side.
  function inviteCard(g) {
    const slot = $('#invite-slot'); if (!slot) return;
    const url = inviteLink(code);
    const shareText = `I ordered bookmarks from Bookworm 📚 Have a look: ${url}`;
    const done = g.invites_done || 0, waiting = g.invites_waiting || 0;
    const progress = [done ? `${done} friend${done === 1 ? '' : 's'} joined: +${done} roll${done === 1 ? '' : 's'}` : '',
      waiting ? `${waiting} friend${waiting === 1 ? '' : 's'} ordered, waiting for payment` : ''].filter(Boolean).join(' · ');
    slot.innerHTML = `<section class="box invite" id="invite">
      <h2 class="invite-h"><span class="dice-badge" aria-hidden="true">${icon.dice}</span><span>Invite a friend, get a dice roll</span></h2>
      <p style="margin:0">Send your link to a friend. When they order through it and pay, you get an extra dice roll on your board.</p>
      <p class="small muted" style="margin:6px 0 0">One roll for each friend.</p>
      ${progress ? `<p class="invite-done">${esc(progress)}</p>` : ''}
      <div class="invite-btns${navigator.share ? '' : ' one'}">
        <a class="btn sm green wa" href="https://wa.me/?text=${encodeURIComponent(shareText)}" target="_blank" rel="noopener">${icon.wa} Share on WhatsApp</a>
        ${navigator.share ? '<button class="btn sm alt" type="button" id="inv-share">Share</button>' : ''}
        <button class="btn sm alt" type="button" id="inv-copy">Copy invite link</button>
      </div></section>`;
    if (location.hash === '#invite') slot.scrollIntoView({ block: 'start' });   // came from the game page's link
    $('#inv-share')?.addEventListener('click', () => navigator.share({ title: 'Bookworm', text: 'I ordered bookmarks from Bookworm 📚 Have a look:', url }).catch(() => { /* closed */ }));
    $('#inv-copy').addEventListener('click', async e => {
      try { await navigator.clipboard.writeText(url); e.target.textContent = 'Link copied ✓'; } catch { prompt('Copy this link:', url); }
    });
  }

  // A big, bright card to hold up at pick-up: we find the name on the Pick-up list straight away.
  $('#showcard')?.addEventListener('click', () => {
    const payNote = o.payment_status === 'paid' ? '<span class="pc-pay ok">Paid ✓</span>'
      : o.payment_status === 'proof_submitted' ? '<span class="pc-pay">Waiting for payment check</span>'
      : `<span class="pc-pay due"><span>Unpaid: bring the exact amount</span> · ${rp(o.total)}</span>`;
    const items = o.items.map(it => `${it.qty} × ${esc(it.name)}${it.kind === 'bundle' ? ' bundle' : ''}`).join('<br>');
    sheet(o.fulfillment === 'delivery' ? 'Show this when we meet' : 'Show this at pick-up', `
      <div class="pickcard">
        ${BOW}
        <p class="pc-k">Your order code</p>
        <div class="pc-code">${esc(o.code)}</div>
        <div class="pc-name">${esc(o.customer_name)}</div>
        ${payNote}
        <div class="pc-tear" aria-hidden="true"></div>
        <p class="pc-items">${items}</p>
        <p class="pc-where">${o.fulfillment === 'delivery' ? lines2br(o.address) : esc(s.pickup_label) + (s.pickup_detail ? '<br>' + esc(s.pickup_detail) : '')}</p>
        <p class="small muted" style="margin:10px 0 0">Show this screen to us when you collect your order.</p>
      </div>`);
  });

  $('#copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(link); $('#copy').textContent = 'Link copied ✓'; }
    catch { prompt('Copy this link:', link); }
  });
  $('#dfile')?.addEventListener('change', async e => {
    const f = e.target.files[0];
    if (!f) return;
    const msgEl = $('#dfile-msg');
    const bad = checkDesignFile(f);
    if (bad) { msgEl.textContent = bad; e.target.value = ''; return; }
    msgEl.textContent = 'Uploading…';
    try { await api.uploadDesign(code, token, f, f.name, 'Added on the order page'); history.replaceState(null, '', link); q.delete('designfail'); load(); }
    catch (err) { console.error(err); msgEl.textContent = friendlyError(err); }
  });
  $('#proof')?.addEventListener('change', async e => {
    const f = e.target.files[0];
    if (!f) return;
    const msgEl = $('#proof-msg');
    if (f.size > 15 * 1024 * 1024) { msgEl.textContent = 'That file is too big (max 15 MB).'; return; }
    msgEl.textContent = 'Uploading…';
    try { await api.uploadProof(code, token, f); history.replaceState(null, '', link); q.delete('upfail'); load(); }
    catch (err) { console.error(err); msgEl.textContent = friendlyError(err); }
  });
}
