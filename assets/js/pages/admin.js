// Staff dashboard: orders, products, bundles & prices, settings, QR code.
import { api, MODE, loadCatalog, dropCatalogCache, friendlyError } from '../api.js?v=202612051020';
import { CONFIG } from '../config.js?v=202612051020';
import { orderText, indexCatalog, bundleRegular } from '../pricing.js?v=202612051020';
import { $, $$, esc, rp, sheet, toast, waLink, thumbOf, icon, WORM, WORM_HEAD, lines2br } from '../ui.js?v=202612051020';

const app = $('#app');
const STATUSES = ['pending', 'confirmed', 'processing', 'completed', 'cancelled'];
const PAY = { unpaid: 'Unpaid', proof_submitted: 'Proof to check', paid: 'Paid', rejected: 'Proof rejected', refunded: 'Refunded' };
const A = api.admin;
let user, cat, idx, orders = [], tab = sessionStorage.getItem('bw_admin_tab') || 'orders';
const seen = new Set(JSON.parse(localStorage.getItem('bw_admin_seen') || '[]'));
const f = { q: '', status: 'open', pay: 'all' };

const when = iso => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const pill = (cls, text) => `<span class="status-pill ${cls}">${esc(text)}</span>`;

start();
async function start() {
  try { user = await A.session(); } catch (e) { console.error(e); user = null; }
  if (!user || user.notAdmin) return login(user?.notAdmin ? `${user.email} is not an admin. Ask the owner to add you (SETUP.md, step 4).` : '');
  try {
    cat = await loadCatalog({ fresh: true }); idx = indexCatalog(cat);
  } catch (e) { app.innerHTML = `<p class="form-error wrap">${esc(friendlyError(e))}</p>`; return; }
  shell();
  A.onOrderChange(async p => {
    await refreshOrders();
    if (p?.eventType === 'INSERT' && p.new?.code) toast(`New order <b>${esc(p.new.code)}</b> · ${rp(p.new.total)}`, { img: WORM_HEAD });
    if (p?.eventType === 'UPDATE' && p.new?.payment_status === 'proof_submitted' && p.old?.payment_status !== 'proof_submitted') toast(`Payment proof for <b>${esc(p.new.code)}</b>`, { img: WORM_HEAD });
  }).catch(e => console.warn('realtime off', e));
}

function login(msg = '') {
  app.innerHTML = `<div class="login">
    <img src="${WORM}" alt="">
    <h1 style="font-size:40px">Staff <span class="script">only</span></h1>
    ${MODE === 'preview' ? '<p class="muted small">Preview mode: any email works and data stays in this browser.<br>Real logins start once the database is connected.</p>' : ''}
    <form id="login" novalidate>
      ${msg ? `<p class="form-error">${esc(msg)}</p>` : ''}
      <label class="field"><span>Email</span><input type="email" name="email" autocomplete="username" required></label>
      <label class="field"><span>Password</span><input type="password" name="password" autocomplete="current-password" ${MODE === 'live' ? 'required' : ''}></label>
      <p class="form-error" id="lerr" hidden></p>
      <button class="btn block" type="submit">Sign in</button>
    </form>
    <p class="small" style="margin-top:22px"><a href="./">← Back to the shop</a></p></div>`;
  $('#login').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target), btn = e.target.querySelector('button');
    btn.disabled = true; btn.textContent = 'Signing in…';
    try {
      const u = await A.signIn(fd.get('email').trim(), fd.get('password'));
      if (!u || u.notAdmin) { await A.signOut(); throw new Error('This account is not an admin.'); }
      start();
    } catch (err) {
      const m = /Invalid login/i.test(err.message) ? 'Wrong email or password.' : err.message || 'Could not sign in.';
      $('#lerr').textContent = m; $('#lerr').hidden = false; btn.disabled = false; btn.textContent = 'Sign in';
    }
  });
}

function shell() {
  app.innerHTML = `
    <div class="a-top"><div class="wrap">
      <a class="logo" href="./" target="_blank" rel="noopener"><img src="${WORM_HEAD}" alt=""><span>bookworm</span></a>
      <span class="pill pink" style="font-size:12px">Staff</span>
      <span class="who">${esc(user.email || '')}</span>
      <button class="btn sm alt" type="button" id="out">Sign out</button>
    </div></div>
    ${MODE === 'preview' ? '<div class="demo-banner"><b>Preview mode</b> — you’re seeing orders placed in this browser only.</div>' : ''}
    <div class="wrap">
      <nav class="a-tabs" role="tablist">
        ${[['orders', 'Orders'], ['rewards', 'Rewards'], ['products', 'Products'], ['bundles', 'Bundles & prices'], ['settings', 'Shop settings'], ['qr', 'QR code']]
          .map(([id, n]) => `<button role="tab" type="button" data-tab="${id}" aria-selected="${tab === id}">${n}${id === 'orders' ? '<span class="dot" id="newdot" hidden></span>' : ''}</button>`).join('')}
      </nav>
      <div id="view"></div>
    </div>`;
  $('#out').addEventListener('click', async () => { await A.signOut(); location.reload(); });
  $('.a-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; sessionStorage.setItem('bw_admin_tab', tab); $$('.a-tabs [data-tab]').forEach(x => x.setAttribute('aria-selected', x === b)); render(); } });
  refreshOrders().then(render);
}

async function refreshOrders() {
  try { orders = await A.listOrders(); } catch (e) { console.error(e); toast('Could not load orders: ' + esc(friendlyError(e))); }
  const fresh = orders.filter(o => !seen.has(o.code) && o.status === 'pending').length;
  const dot = $('#newdot'); if (dot) { dot.hidden = !fresh; dot.textContent = fresh; }
  if (tab === 'orders') renderOrders();
}

function render() {
  ({ orders: renderOrders, rewards: renderRewards, products: renderProducts, bundles: renderBundles, settings: renderSettings, qr: renderQR })[tab]();
}

/* =================== REWARDS (Bookworm board prizes) =================== */
let rq = '';
async function renderRewards() {
  const v = $('#view'); if (!v) return;
  v.innerHTML = '<div class="spinner" role="status" aria-label="Loading"></div>';
  let list = [];
  try { list = await A.prizes(); } catch (e) { console.error(e); v.innerHTML = `<p class="form-error">Could not load rewards: ${esc(friendlyError(e))}<br>Has supabase/game.sql been run?</p>`; return; }
  if (tab !== 'rewards') return;
  const stat = z => z.redeemed_at ? ['st-completed', 'Used'] : z.orders?.some(o => o.cancelled) ? ['st-cancelled', 'Void (order cancelled)']
    : z.orders?.every(o => o.paid) ? ['pay-paid', 'Ready to use'] : ['pay-unpaid', 'Waiting for payment'];
  const draw = () => {
    const q = rq.trim().toUpperCase();
    const shown = list.filter(z => !q || [z.code, z.phone, ...(z.orders || []).map(o => o.code + ' ' + o.name)].join(' ').toUpperCase().includes(q));
    v.innerHTML = `
      <div class="sec-head" style="margin:10px 0 14px"><div><h2 style="font-size:28px">Rewards</h2>
        <p>Free-bookmark codes won on the Bookworm board.<br>At pick-up, find the code here. Give the bookmark only if it says <b>Ready to use</b>, then tap Mark used.</p></div></div>
      <div class="filters" style="grid-template-columns:1fr"><input class="search" type="search" id="rq" placeholder="Search code, order, name or phone…" value="${esc(rq)}" aria-label="Search rewards"></div>
      <div class="olist">${shown.map(z => { const [cls, label] = stat(z); return `
        <div class="orow" style="cursor:default">
          <span><span class="c">${esc(z.code)}</span> <span class="n">· won ${when(z.at)}</span></span>
          <span>${z.redeemed_at ? `<button class="btn sm alt" type="button" data-unredeem="${z.id}">Undo</button>` : `<button class="btn sm" type="button" data-redeem="${z.id}" ${label === 'Ready to use' ? '' : 'disabled'}>Mark used</button>`}</span>
          <span class="pills">${pill(cls, label)} <span class="small muted">WhatsApp ${esc(z.phone)} · orders ${(z.orders || []).map(o => `${esc(o.code)} (${esc(o.name)}${o.cancelled ? ', cancelled' : o.paid ? ', paid' : ', not paid yet'})`).join(', ')}</span></span>
        </div>`; }).join('') || `<div class="empty"><img src="${WORM}" alt="" style="width:140px"><p>${list.length ? 'No code matches that search.' : 'No prizes won yet.'}</p></div>`}</div>`;
    const inp = $('#rq');
    inp.addEventListener('input', e => { rq = e.target.value; const p = e.target.selectionStart; draw(); const n = $('#rq'); n.focus(); n.setSelectionRange(p, p); });
    v.querySelector('.olist').addEventListener('click', async e => {
      const b = e.target.closest('[data-redeem],[data-unredeem]'); if (!b) return;
      const id = +(b.dataset.redeem || b.dataset.unredeem), on = !!b.dataset.redeem;
      b.disabled = true;
      try { await A.redeemPrize(id, on); const z = list.find(x => x.id === id); z.redeemed_at = on ? new Date().toISOString() : null; draw(); toast(on ? 'Marked as used.' : 'Marked as not used.'); }
      catch (err) { console.error(err); toast('Could not save: ' + esc(friendlyError(err))); b.disabled = false; }
    });
  };
  draw();
}

/* =================== ORDERS =================== */
function renderOrders() {
  const v = $('#view'); if (!v) return;
  const q = f.q.toLowerCase();
  const list = orders.filter(o =>
    (f.status === 'all' || (f.status === 'open' ? !['completed', 'cancelled'].includes(o.status) : o.status === f.status)) &&
    (f.pay === 'all' || o.payment_status === f.pay) &&
    (!q || [o.code, o.customer_name, o.contact, o.instagram].join(' ').toLowerCase().includes(q)));
  const today = new Date().toDateString();
  const paid = orders.filter(o => o.payment_status === 'paid' && o.status !== 'cancelled').reduce((a, o) => a + o.total, 0);
  const open = orders.filter(o => !['completed', 'cancelled'].includes(o.status)).reduce((a, o) => a + o.total, 0);
  v.innerHTML = `
    <div class="stats">
      <div class="stat patch pink"><span>Pending</span><b>${orders.filter(o => o.status === 'pending').length}</b></div>
      <div class="stat patch"><span>Proofs to check</span><b>${orders.filter(o => o.payment_status === 'proof_submitted').length}</b></div>
      <div class="stat patch green"><span>Paid so far</span><b>${rp(paid)}</b></div>
      <div class="stat patch clay"><span>Open orders value</span><b>${rp(open)}</b></div>
    </div>
    <div class="filters">
      <input class="search" type="search" id="q" placeholder="Search code, name, phone…" value="${esc(f.q)}" aria-label="Search orders">
      <select id="fs" aria-label="Status"><option value="open">Open orders</option><option value="all">All statuses</option>${STATUSES.map(s => `<option value="${s}">${s[0].toUpperCase() + s.slice(1)}</option>`).join('')}</select>
      <select id="fp" aria-label="Payment"><option value="all">Any payment</option>${Object.entries(PAY).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select>
      <button class="btn sm alt" type="button" id="csv">Export CSV</button>
    </div>
    <p class="small muted" style="margin:0 0 10px">${list.length} order${list.length === 1 ? '' : 's'} · ${orders.filter(o => o.created_at && new Date(o.created_at).toDateString() === today).length} today</p>
    <div class="olist">${list.map(o => `
      <button class="orow ${!seen.has(o.code) && o.status === 'pending' ? 'new' : ''}" type="button" data-o="${esc(o.code)}">
        <span><span class="c">${esc(o.code)}</span> <span class="n">· ${esc(o.customer_name)}</span></span>
        <span class="t">${rp(o.total)}</span>
        <span class="pills">${pill('st-' + o.status, o.status)} ${pill('pay-' + o.payment_status, (o.payment_method === 'cod' && o.payment_status === 'unpaid') ? 'Cash on pick-up' : PAY[o.payment_status])}
          ${o.fulfillment === 'delivery' ? pill('', 'Delivery') : ''}${o.design_files?.length ? pill('', `📎 ${o.design_files.length} design file${o.design_files.length > 1 ? 's' : ''}`) : ''}<time>${when(o.created_at)}</time></span>
      </button>`).join('') || `<div class="empty"><img src="${WORM}" alt="" style="width:140px"><p>No orders here yet.</p></div>`}</div>`;
  $('#fs').value = f.status; $('#fp').value = f.pay;
  $('#q').addEventListener('input', e => { f.q = e.target.value; const p = e.target.selectionStart; renderOrders(); const n = $('#q'); n.focus(); n.setSelectionRange(p, p); });
  $('#fs').addEventListener('change', e => { f.status = e.target.value; renderOrders(); });
  $('#fp').addEventListener('change', e => { f.pay = e.target.value; renderOrders(); });
  $('#csv').addEventListener('click', () => exportCsv(list));
  $('.olist').addEventListener('click', e => { const r = e.target.closest('[data-o]'); if (r) openOrder(r.dataset.o); });
}

function itemsHtml(o) {
  const t = id => { const d = idx.design[id]; return d ? `<img src="${esc(thumbOf(d))}" alt="">` : ''; };
  return o.items.map(it => it.kind === 'single'
    ? `<div class="it"><span><span class="it-thumbs">${t(it.design_id)}</span>${it.qty} × ${esc(it.name)} <small>${esc(it.category_name)} · ${rp(it.unit_price)} each${it.note ? `<br><b>Custom:</b> ${esc(it.note)}` : ''}</small></span><b>${rp(it.total)}</b></div>`
    : `<div class="it"><span>${it.qty} × ${esc(it.name)} bundle <small>${rp(it.unit_price)} each (regular ${rp(it.regular)})<br>${it.sets.map((s, i) => `${i + 1}) <span class="it-thumbs">${s.map(p => t(p.design_id)).join('')}</span>${s.map(p => esc(p.design) + (p.note ? ` <b>[${esc(p.note)}]</b>` : '')).join(' + ')}`).join('<br>')}</small></span><b>${rp(it.total)}</b></div>`).join('');
}

function openOrder(code) {
  const o = orders.find(x => x.code === code);
  if (!o) return;
  seen.add(code); localStorage.setItem('bw_admin_seen', JSON.stringify([...seen].slice(-2000)));
  const msgToCustomer = `Hi ${o.customer_name}! This is Bookworm about your order ${o.code} (${rp(o.total)}).`;
  sheet(`${o.code} · ${when(o.created_at)}`, `
    <div class="detail">
      <div class="btnrow">${pill('st-' + o.status, o.status)} ${pill('pay-' + o.payment_status, PAY[o.payment_status])} ${pill('', o.payment_method === 'cod' ? 'Cash on pick-up/delivery' : 'QRIS / transfer')}</div>
      <div class="grid2">
        <div><h4>Customer</h4><div class="card2">
          <b>${esc(o.customer_name)}</b><br>${esc(o.contact)}${o.instagram ? `<br>@${esc(o.instagram)}` : ''}
          <div class="btnrow" style="margin-top:10px"><a class="btn sm green" href="${waLink(o.contact, msgToCustomer)}" target="_blank" rel="noopener">${icon.wa} WhatsApp</a>
          ${o.instagram ? `<a class="btn sm alt" href="https://instagram.com/${encodeURIComponent(o.instagram)}" target="_blank" rel="noopener">${icon.ig}</a>` : ''}</div>
        </div></div>
        <div><h4>Collect</h4><div class="card2">${o.fulfillment === 'delivery' ? '<b>Delivery</b><br>' + lines2br(o.address) : '<b>Self pick-up</b><br>' + esc(cat.settings.pickup_label)}
          ${o.notes ? `<p style="margin:10px 0 0"><b>Notes:</b> ${lines2br(o.notes)}</p>` : ''}</div></div>
      </div>
      <h4>Items</h4>
      <div class="card2"><div class="mini-items">${itemsHtml(o)}</div>
        <div class="tot"><span>Regular</span><span>${rp(o.regular_total)}</span></div>
        ${o.discount ? `<div class="tot save"><span>Bundle savings</span><span>−${rp(o.discount)}</span></div>` : ''}
        <div class="tot big"><span>Total</span><span>${rp(o.total)}</span></div></div>
      ${o.design_files?.length ? `<h4>Customer’s design files</h4>
      <div class="card2">${o.design_files.map((f, i) => `
        <div data-df="${i}" style="display:flex;gap:12px;align-items:center;${i ? 'margin-top:12px' : ''}">
          <span class="df-thumb" style="width:64px;height:64px;flex:none;display:grid;place-items:center;border-radius:10px;background:var(--cream);font-size:24px">📎</span>
          <span style="flex:1;min-width:0;overflow-wrap:anywhere"><b>${esc(f.name || 'design')}</b><br><small class="muted">${esc(f.label || '')}</small></span>
          <span class="btnrow df-btns"><span class="small muted">Loading…</span></span>
        </div>`).join('')}</div>` : ''}
      <h4>Payment</h4>
      <div class="card2" id="paybox">
        ${o.proof_path ? '<div id="proofslot"><div class="spinner" style="margin:10px"></div></div>' : `<p style="margin:0 0 10px" class="muted">${o.payment_method === 'cod' ? 'Pays cash on pick-up / delivery.' : 'No proof uploaded yet.'}</p>`}
        <div class="btnrow">
          <button class="btn sm green" type="button" data-pay="paid">Mark paid</button>
          ${o.proof_path ? '<button class="btn sm alt" type="button" data-pay="rejected">Reject proof</button>' : ''}
          <button class="btn sm alt" type="button" data-pay="unpaid">Mark unpaid</button>
          <button class="btn sm alt" type="button" data-pay="refunded">Refunded</button>
        </div>
      </div>
      <h4>Order status</h4>
      <div class="card2">
        <div class="btnrow">${STATUSES.map(s => `<button class="btn sm ${o.status === s ? '' : 'alt'}" type="button" data-st="${s}">${s[0].toUpperCase() + s.slice(1)}</button>`).join('')}</div>
        <label class="field" style="margin:14px 0 0"><span>Private note <em>(only staff see this)</em></span><textarea id="anote" maxlength="1000">${esc(o.admin_note || '')}</textarea></label>
        <div class="btnrow" style="margin-top:8px"><button class="btn sm" type="button" id="savenote">Save note</button><span class="saved" id="saved" hidden>Saved ✓</span></div>
      </div>
      <div class="btnrow" style="margin-top:16px"><button class="btn sm alt" type="button" id="copysum">Copy order summary</button></div>
    </div>`, async (body, close) => {
    if (o.proof_path) {
      try {
        const url = await A.proofUrl(o.proof_path);
        const isPdf = /\.pdf$/i.test(o.proof_path);
        body.querySelector('#proofslot').innerHTML = isPdf ? `<a class="btn sm alt" href="${esc(url)}" target="_blank" rel="noopener">Open proof (PDF)</a>`
          : `<a href="${esc(url)}" target="_blank" rel="noopener"><img class="proof" src="${esc(url)}" alt="Payment proof for ${esc(o.code)}"></a>`;
      } catch (e) { body.querySelector('#proofslot').innerHTML = `<p class="form-error">Couldn’t load the proof: ${esc(friendlyError(e))}</p>`; }
    }
    (o.design_files || []).forEach(async (f, i) => {
      const row = body.querySelector(`[data-df="${i}"]`);
      try {
        const [url, dl] = await Promise.all([A.designUrl(f.path), A.designUrl(f.path, f.name || true)]);
        if (/\.(png|jpe?g|webp)$/i.test(f.path) || /^data:image/.test(f.path)) row.querySelector('.df-thumb').innerHTML = `<a href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="${esc(f.name || 'Design')}" style="width:64px;height:64px;object-fit:contain"></a>`;
        row.querySelector('.df-btns').innerHTML = `<a class="btn sm alt" href="${esc(url)}" target="_blank" rel="noopener">Open</a><a class="btn sm alt" href="${esc(dl)}" download>Download</a>`;
      } catch (e) { row.querySelector('.df-btns').innerHTML = `<span class="form-error" style="margin:0">Couldn’t load: ${esc(friendlyError(e))}</span>`; }
    });
    const save = async patch => {
      try {
        const saved = await A.updateOrder(o.id, patch);
        Object.assign(o, saved);
        // The live feed may have swapped `orders` for fresh copies meanwhile, so update those too.
        const cur = orders.find(x => x.id === o.id); if (cur && cur !== o) Object.assign(cur, saved);
        close(); renderOrders(); openOrder(o.code); toast('Saved ✓');
      }
      catch (e) { toast('Not saved: ' + esc(friendlyError(e))); }
    };
    body.addEventListener('click', e => {
      const p = e.target.closest('[data-pay]'); if (p) save({ payment_status: p.dataset.pay });
      const s = e.target.closest('[data-st]'); if (s) save({ status: s.dataset.st });
    });
    body.querySelector('#savenote').addEventListener('click', async () => {
      try {
        const note = body.querySelector('#anote').value;
        await A.updateOrder(o.id, { admin_note: note });
        o.admin_note = note; const cur = orders.find(x => x.id === o.id); if (cur) cur.admin_note = note;
        body.querySelector('#saved').hidden = false;
      }
      catch (e) { toast('Not saved: ' + esc(friendlyError(e))); }
    });
    body.querySelector('#copysum').addEventListener('click', async () => {
      const t = orderText(o, rp);
      try { await navigator.clipboard.writeText(t); toast('Summary copied'); } catch { prompt('Copy:', t); }
    });
  });
  if (tab === 'orders') renderOrders();
}

function exportCsv(list) {
  const rows = [['code', 'date', 'name', 'contact', 'instagram', 'fulfillment', 'address', 'payment_method', 'payment_status', 'status', 'items', 'regular', 'discount', 'total', 'notes']];
  for (const o of list) rows.push([o.code, o.created_at, o.customer_name, o.contact, o.instagram || '', o.fulfillment, o.address || '', o.payment_method, o.payment_status, o.status,
    o.items.map(it => it.kind === 'single' ? `${it.qty}x ${it.category_name} ${it.name}${it.note ? ` (${it.note})` : ''}` : `${it.qty}x ${it.name}: ${it.sets.map(s => s.map(p => p.design).join('+')).join('; ')}`).join(' | '),
    o.regular_total, o.discount, o.total, o.notes || '']);
  const csv = rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
  a.download = `bookworm-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

/* =================== PRODUCTS =================== */
async function reloadCatalog() { dropCatalogCache(); cat = await loadCatalog({ fresh: true }); idx = indexCatalog(cat); }

function renderProducts() {
  $('#view').innerHTML = `
    <div class="sec-head" style="margin:10px 0 14px"><div><h2 style="font-size:28px">Designs</h2><p>Tap Edit to change photos, text or availability.</p></div>
      <button class="btn sm" type="button" id="newd">+ New design</button></div>
    ${cat.categories.map(c => `
      <h3 style="margin:18px 0 10px">${esc(c.name)} <span class="muted" style="font-size:15px">${rp(c.price)} each — change prices in “Bundles & prices”</span></h3>
      <div class="plist">${cat.designs.filter(d => d.category === c.id).map(d => `
        <div class="prow">
          <img src="${esc(d.images?.length ? thumbOf(d) : WORM_HEAD)}" alt="">
          <div><b>${esc(d.title)}</b><div class="sub">${d.number ? 'No. ' + d.number + ' · ' : ''}${esc(d.author || (d.is_custom ? 'Custom' : ''))} · ${(d.images || []).length} photo(s)</div></div>
          <div class="acts"><label class="toggle"><input type="checkbox" data-avail="${esc(d.id)}" ${d.available ? 'checked' : ''}> On sale</label>
            <button class="btn sm alt" type="button" data-edit="${esc(d.id)}">Edit</button></div>
        </div>`).join('')}</div>`).join('')}
    <div style="height:60px"></div>`;
  $('#newd').addEventListener('click', () => editDesign(null));
  $('#view').onclick = e => { const b = e.target.closest('[data-edit]'); if (b) editDesign(idx.design[b.dataset.edit]); };
  $('#view').onchange = async e => {
    const t = e.target.closest('[data-avail]'); if (!t) return;
    try { await A.saveDesign({ ...strip(idx.design[t.dataset.avail]), available: t.checked }); await reloadCatalog(); toast(t.checked ? 'Back on sale' : 'Marked sold out'); }
    catch (err) { t.checked = !t.checked; toast('Not saved: ' + esc(friendlyError(err))); }
  };
}
const strip = d => ({ id: d.id, category: d.category, number: d.number ?? null, title: d.title, author: d.author || '', description: d.description || '', images: d.images || [], thumb: d.thumb || '', available: !!d.available, is_custom: !!d.is_custom, sort: d.sort ?? 100 });
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);

function editDesign(d) {
  const isNew = !d;
  const data = d ? strip(d) : { id: '', category: cat.categories[0].id, number: null, title: '', author: '', description: '', images: [], thumb: '', available: true, is_custom: false, sort: (Math.max(0, ...cat.designs.map(x => x.sort || 0)) + 1) };
  const origFirst = data.images[0];
  sheet(isNew ? 'New design' : `Edit · ${d.title}`, `
    <form id="df" novalidate>
      <div class="row2">
        <label class="field"><span>Title</span><input type="text" name="title" required maxlength="80" value="${esc(data.title)}"></label>
        <label class="field"><span>Author</span><input type="text" name="author" maxlength="80" value="${esc(data.author)}"></label>
      </div>
      <div class="row2">
        <label class="field"><span>Type</span><select name="category">${cat.categories.map(c => `<option value="${esc(c.id)}" ${c.id === data.category ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
        <label class="field"><span>Book number <em>(No. 01…)</em></span><input type="number" name="number" min="0" max="999" value="${data.number ?? ''}"></label>
      </div>
      <label class="field"><span>Short description <em>(1–2 short lines)</em></span><textarea name="description" maxlength="300">${esc(data.description)}</textarea></label>
      <div class="row2">
        <label class="field"><span>Order on the shelf</span><input type="number" name="sort" value="${data.sort}"></label>
        <div class="field"><span>Options</span>
          <label class="toggle"><input type="checkbox" name="available" ${data.available ? 'checked' : ''}> On sale</label>
          <label class="toggle"><input type="checkbox" name="is_custom" ${data.is_custom ? 'checked' : ''}> Custom (customer describes it)</label></div>
      </div>
      <div class="field"><span>Photos <em>— first photo is the main one. PNG with transparent background looks best.</em></span>
        <div class="imgs" id="imgs"></div>
        <div class="upload" style="margin-top:8px"><label class="btn sm alt" for="up">Upload photos</label><input class="sr" id="up" type="file" accept="image/png,image/jpeg,image/webp" multiple><span class="small muted" id="upmsg"></span></div>
      </div>
      <p class="form-error" id="derr" hidden></p>
      <div class="btnrow" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">
        <button class="btn" type="submit">Save design</button>
        ${isNew ? '' : '<button class="btn alt" type="button" id="deld">Delete</button>'}
      </div>
    </form>`, (body, close) => {
    const drawImgs = () => {
      body.querySelector('#imgs').innerHTML = data.images.map((src, i) => `
        <figure class="${i === 0 ? 'first' : ''}"><img src="${esc(src)}" alt="">
          ${i ? `<button class="link" type="button" data-first="${i}">Make main</button><br>` : '<span class="small">Main</span><br>'}
          <button class="link" type="button" data-rm="${i}">Remove</button></figure>`).join('') || '<p class="small muted" style="margin:0">No photos yet.</p>';
    };
    drawImgs();
    body.querySelector('#imgs').addEventListener('click', e => {
      const r = e.target.closest('[data-rm]'); if (r) { data.images.splice(+r.dataset.rm, 1); drawImgs(); }
      const m = e.target.closest('[data-first]'); if (m) { const [x] = data.images.splice(+m.dataset.first, 1); data.images.unshift(x); drawImgs(); }
    });
    body.querySelector('#up').addEventListener('change', async e => {
      const files = [...e.target.files]; const msg = body.querySelector('#upmsg');
      for (const [n, file] of files.entries()) {
        msg.textContent = `Uploading ${n + 1}/${files.length}…`;
        try { data.images.push(await A.uploadImage(file, 'designs')); drawImgs(); }
        catch (err) { msg.textContent = 'Upload failed: ' + friendlyError(err); return; }
      }
      msg.textContent = files.length ? 'Uploaded ✓ — remember to Save.' : '';
      e.target.value = '';
    });
    body.querySelector('#deld')?.addEventListener('click', async () => {
      if (!confirm(`Delete “${d.title}”? Past orders keep their details.`)) return;
      try { await A.deleteDesign(d.id); await reloadCatalog(); close(); renderProducts(); toast('Deleted'); } catch (err) { toast('Not deleted: ' + esc(friendlyError(err))); }
    });
    body.querySelector('#df').addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(e.target), err = body.querySelector('#derr');
      const title = fd.get('title').trim();
      if (!title) { err.textContent = 'Give it a title.'; err.hidden = false; return; }
      Object.assign(data, {
        title, author: fd.get('author').trim(), category: fd.get('category'), number: fd.get('number') === '' ? null : +fd.get('number'),
        description: fd.get('description').trim(), sort: +fd.get('sort') || 100, available: !!fd.get('available'), is_custom: !!fd.get('is_custom'),
      });
      if (isNew) { let id = slug(title) || 'design'; while (idx.design[id]) id += '-2'; data.id = id; }
      // keep the small optimised card image only while the main photo is unchanged
      if (data.images[0] !== origFirst) data.thumb = data.images[0] || '';
      try { await A.saveDesign(data); await reloadCatalog(); close(); renderProducts(); toast('Saved ✓'); }
      catch (e2) { err.textContent = friendlyError(e2); err.hidden = false; }
    });
  });
}

/* =================== BUNDLES & PRICES =================== */
function renderBundles() {
  $('#view').innerHTML = `
    <div class="panel-box" style="margin-top:10px"><h3>Single prices</h3>
      ${cat.categories.map(c => `<form class="catf row2" data-c="${esc(c.id)}" style="align-items:end;margin-bottom:10px">
        <label class="field" style="margin:0"><span>${esc(c.name)} price (Rp)</span><input type="number" name="price" min="0" step="500" value="${c.price}"></label>
        <label class="field" style="margin:0"><span>One-line explainer</span><input type="text" name="blurb" maxlength="120" value="${esc(c.blurb || '')}"></label>
        <button class="btn sm" type="submit" style="grid-column:1/-1;justify-self:start">Save ${esc(c.name)}</button></form>`).join('')}
    </div>
    <div class="sec-head" style="margin:20px 0 12px"><div><h2 style="font-size:28px">Bundles</h2><p>Customers pick a design for every slot.</p></div>
      <button class="btn sm" type="button" id="newb">+ New bundle</button></div>
    <div class="plist">${cat.bundles.map(b => `
      <div class="prow" style="grid-template-columns:1fr auto">
        <div><b>${esc(b.name)}</b> ${b.available ? '' : pill('st-cancelled', 'hidden')}
          <div class="sub">${b.slots.map(s => esc(idx.category[s]?.name || s)).join(' + ')} · <b>${rp(b.price)}</b> instead of ${rp(bundleRegular(b, idx))}</div></div>
        <div class="acts"><button class="btn sm alt" type="button" data-eb="${esc(b.id)}">Edit</button></div>
      </div>`).join('')}</div><div style="height:60px"></div>`;
  $$('.catf').forEach(fm => fm.addEventListener('submit', async e => {
    e.preventDefault();
    const c = idx.category[fm.dataset.c], fd = new FormData(fm);
    try { await A.saveCategory({ id: c.id, name: c.name, sort: c.sort, price: Math.max(0, +fd.get('price') || 0), blurb: fd.get('blurb').trim() }); await reloadCatalog(); renderBundles(); toast('Price saved ✓'); }
    catch (err) { toast('Not saved: ' + esc(friendlyError(err))); }
  }));
  $('#newb').addEventListener('click', () => editBundle(null));
  $('#view').onclick = e => { const b = e.target.closest('[data-eb]'); if (b) editBundle(idx.bundle[b.dataset.eb]); };
  $('#view').onchange = null;
}

function editBundle(b) {
  const isNew = !b;
  const data = b ? { ...b, slots: [...b.slots] } : { id: '', name: '', slots: [cat.categories[0].id, cat.categories[0].id], price: 0, available: true, sort: cat.bundles.length + 1, blurb: '' };
  sheet(isNew ? 'New bundle' : `Edit · ${b.name}`, `
    <form id="bf" novalidate>
      <label class="field"><span>Name</span><input type="text" name="name" maxlength="60" value="${esc(data.name)}" required></label>
      <div class="field"><span>What’s inside</span><div id="slots" style="display:grid;gap:8px"></div>
        <button class="link" type="button" id="addslot" style="justify-self:start">+ Add another bookmark</button></div>
      <div class="row2">
        <label class="field"><span>Bundle price (Rp)</span><input type="number" name="price" min="0" step="500" value="${data.price}"></label>
        <label class="field"><span>Order</span><input type="number" name="sort" value="${data.sort}"></label>
      </div>
      <p class="small muted" id="regnote"></p>
      <label class="field"><span>One-line description</span><input type="text" name="blurb" maxlength="120" value="${esc(data.blurb || '')}"></label>
      <label class="toggle" style="margin-bottom:14px"><input type="checkbox" name="available" ${data.available ? 'checked' : ''}> Show in shop</label>
      <p class="form-error" id="berr" hidden></p>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" type="submit">Save bundle</button>${isNew ? '' : '<button class="btn alt" type="button" id="delb">Delete</button>'}</div>
    </form>`, (body, close) => {
    const reg = () => data.slots.reduce((a, s) => a + (idx.category[s]?.price || 0), 0);
    const drawSlots = () => {
      body.querySelector('#slots').innerHTML = data.slots.map((s, i) => `<div style="display:flex;gap:8px;align-items:center">
        <select data-slot="${i}" class="input" style="min-height:44px">${cat.categories.map(c => `<option value="${esc(c.id)}" ${c.id === s ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
        ${data.slots.length > 2 ? `<button class="link" type="button" data-rmslot="${i}">Remove</button>` : ''}</div>`).join('');
      body.querySelector('#regnote').textContent = `Bought separately: ${rp(reg())}`;
    };
    drawSlots();
    body.querySelector('#slots').addEventListener('change', e => { const s = e.target.closest('[data-slot]'); if (s) { data.slots[+s.dataset.slot] = s.value; drawSlots(); } });
    body.querySelector('#slots').addEventListener('click', e => { const r = e.target.closest('[data-rmslot]'); if (r) { data.slots.splice(+r.dataset.rmslot, 1); drawSlots(); } });
    body.querySelector('#addslot').addEventListener('click', () => { if (data.slots.length < 6) { data.slots.push(cat.categories[0].id); drawSlots(); } });
    body.querySelector('#delb')?.addEventListener('click', async () => {
      if (!confirm(`Delete the “${b.name}” bundle? Past orders keep their details.`)) return;
      try { await A.deleteBundle(b.id); await reloadCatalog(); close(); renderBundles(); toast('Deleted'); } catch (err) { toast('Not deleted: ' + esc(friendlyError(err))); }
    });
    body.querySelector('#bf').addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(e.target), err = body.querySelector('#berr');
      const name = fd.get('name').trim(), price = +fd.get('price');
      if (!name || !(price > 0)) { err.textContent = 'Add a name and a price.'; err.hidden = false; return; }
      Object.assign(data, { name, price, sort: +fd.get('sort') || 1, blurb: fd.get('blurb').trim(), available: !!fd.get('available') });
      if (isNew) { let id = slug(name) || 'bundle'; while (idx.bundle[id]) id += '-2'; data.id = id; }
      try { await A.saveBundle(data); await reloadCatalog(); close(); renderBundles(); toast('Saved ✓'); }
      catch (e2) { err.textContent = friendlyError(e2); err.hidden = false; }
    });
  });
}

/* =================== SETTINGS =================== */
function renderSettings() {
  const s = cat.settings;
  $('#view').innerHTML = `
    <form id="sf" novalidate style="padding:10px 0 60px">
      <div class="panel-box"><h3>Orders</h3>
        <label class="toggle" style="font-size:16px"><input type="checkbox" name="store_open" ${s.store_open ? 'checked' : ''}> Taking orders (untick to close the shop)</label>
        <label class="field" style="margin-top:14px"><span>Top banner text</span><input type="text" name="announcement" maxlength="140" value="${esc(s.announcement)}"></label>
      </div>
      <div class="panel-box"><h3>Pick-up & delivery</h3>
        <div class="row2"><label class="field"><span>Pick-up place</span><input type="text" name="pickup_label" maxlength="80" value="${esc(s.pickup_label)}"></label>
          <label class="field"><span>Pick-up date / time</span><input type="text" name="pickup_detail" maxlength="80" value="${esc(s.pickup_detail)}"></label></div>
        <label class="toggle"><input type="checkbox" name="delivery_enabled" ${s.delivery_enabled ? 'checked' : ''}> Offer delivery</label>
        <label class="field" style="margin-top:12px"><span>Delivery text</span><input type="text" name="delivery_label" maxlength="80" value="${esc(s.delivery_label)}"></label>
      </div>
      <div class="panel-box"><h3>Payment</h3>
        <label class="field"><span>Bank / e-wallet details <em>(shown at checkout)</em></span><textarea name="bank_info" maxlength="400" placeholder="BCA 1234567890 a.n. Your Name&#10;DANA / GoPay 08xx a.n. Your Name">${esc(s.bank_info)}</textarea></label>
        <div class="field"><span>QRIS image</span>
          <div class="upload">${s.qris_url ? `<img class="preview" src="${esc(s.qris_url)}" alt="" style="width:110px;height:auto">` : '<span class="small muted">No QRIS uploaded</span>'}
            <label class="btn sm alt" for="qrisup">${s.qris_url ? 'Replace' : 'Upload QRIS'}</label><input class="sr" id="qrisup" type="file" accept="image/*">
            ${s.qris_url ? '<button class="link" type="button" id="qrisrm">Remove</button>' : ''}</div></div>
      </div>
      <div class="panel-box"><h3>Contact & about</h3>
        <div class="row2"><label class="field"><span>Your WhatsApp number</span><input type="tel" name="whatsapp" maxlength="20" placeholder="08xx…" value="${esc(s.whatsapp)}"></label>
          <label class="field"><span>Instagram handle</span><input type="text" name="instagram" maxlength="40" value="${esc(s.instagram)}"></label></div>
        <label class="field"><span>About us text <em>(short lines)</em></span><textarea name="about" maxlength="600">${esc(s.about)}</textarea></label>
      </div>
      <button class="btn" type="submit">Save settings</button> <span class="saved" id="ssaved" hidden>Saved ✓</span>
    </form>`;
  const fm = $('#sf');
  const saveS = async patch => { await A.saveSettings(patch); await reloadCatalog(); };
  fm.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(fm);
    const patch = { store_open: !!fd.get('store_open'), delivery_enabled: !!fd.get('delivery_enabled') };
    for (const k of ['announcement', 'pickup_label', 'pickup_detail', 'delivery_label', 'bank_info', 'whatsapp', 'instagram', 'about']) patch[k] = fd.get(k).trim();
    patch.instagram = patch.instagram.replace(/^@/, '');
    try { await saveS(patch); $('#ssaved').hidden = false; } catch (err) { toast('Not saved: ' + esc(friendlyError(err))); }
  });
  $('#qrisup').addEventListener('change', async e => {
    const file = e.target.files[0]; if (!file) return;
    try { const url = await A.uploadImage(file, 'settings'); await saveS({ qris_url: url }); renderSettings(); toast('QRIS updated ✓'); }
    catch (err) { toast('Upload failed: ' + esc(friendlyError(err))); }
  });
  $('#qrisrm')?.addEventListener('click', async () => { try { await saveS({ qris_url: '' }); renderSettings(); } catch (err) { toast(esc(friendlyError(err))); } });
}

/* =================== QR CODE =================== */
let qrLib;
const loadQr = () => qrLib ||= new Promise((res, rej) => {
  const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
  s.onload = () => res(window.qrcode); s.onerror = rej; document.head.appendChild(s);
});

function renderQR() {
  const url = localStorage.getItem('bw_qr_url') || CONFIG.SITE_URL;
  $('#view').innerHTML = `
    <div class="qr-wrap" style="padding-top:10px">
      <canvas id="qrc" width="1080" height="1350" aria-label="QR code poster"></canvas>
      <div>
        <div class="panel-box"><h3>QR code for posters & Instagram</h3>
          <label class="field"><span>Link the QR opens</span><input type="text" id="qrurl" value="${esc(url)}"></label>
          <p class="small muted" style="margin-top:-6px">Use the final public address. Never a “localhost” link.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <button class="btn" type="button" id="dlposter">Download poster PNG</button>
            <button class="btn alt" type="button" id="dlplain">Download plain QR PNG</button>
          </div>
          <p class="small muted" style="margin:12px 0 0">Test it: scan the screen with your phone camera before printing.</p>
        </div>
      </div>
    </div>`;
  const draw = async () => {
    const u = $('#qrurl').value.trim();
    localStorage.setItem('bw_qr_url', u);
    await drawPoster($('#qrc'), u);
  };
  $('#qrurl').addEventListener('change', draw);
  $('#dlposter').addEventListener('click', () => download($('#qrc'), 'bookworm-qr-poster.png'));
  $('#dlplain').addEventListener('click', async () => { const c = document.createElement('canvas'); await drawPlain(c, $('#qrurl').value.trim()); download(c, 'bookworm-qr.png'); });
  draw().catch(e => { console.error(e); toast('Could not load the QR generator. Check your connection.'); });
}
function download(canvas, name) { const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = name; a.click(); }
async function qrMatrix(url) { const qrcode = await loadQr(); const q = qrcode(0, 'Q'); q.addData(url); q.make(); return q; }
async function drawPlain(c, url, px = 1200) {
  const q = await qrMatrix(url), n = q.getModuleCount(), quiet = 4, cell = Math.floor(px / (n + quiet * 2));
  c.width = c.height = cell * (n + quiet * 2);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#2b0d13';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + quiet) * cell, (r + quiet) * cell, cell, cell);
}
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
async function drawPoster(c, url) {
  await document.fonts.ready;
  const x = c.getContext('2d'), W = c.width, H = c.height;
  // quilt background
  const colors = [['#f5ddd7', '#e3a3ae'], ['#a9b58c', '#f3eadb'], ['#f5ddd7', '#bf8f7c'], ['#e3a3ae', '#f5ddd7'], ['#f3eadb', '#a9b58c']];
  const sq = W / 4;
  for (let r = 0; r < Math.ceil(H / sq); r++) for (let k = 0; k < 4; k++) {
    x.fillStyle = colors[r % 5][(k + r) % 2]; x.fillRect(k * sq, r * sq, sq, sq);
    x.setLineDash([16, 12]); x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.55)'; x.strokeRect(k * sq + 12, r * sq + 12, sq - 24, sq - 24);
  }
  x.setLineDash([]);
  // card
  const cx = 110, cy = 150, cw = W - 220, ch = H - 330;
  x.fillStyle = '#4a1d24'; roundRect(x, cx + 14, cy + 14, cw, ch, 36); x.fill();
  x.fillStyle = '#fffdf9'; roundRect(x, cx, cy, cw, ch, 36); x.fill();
  x.lineWidth = 6; x.strokeStyle = '#4a1d24'; roundRect(x, cx, cy, cw, ch, 36); x.stroke();
  x.setLineDash([18, 12]); x.lineWidth = 4; x.strokeStyle = '#e3a3ae'; roundRect(x, cx + 18, cy + 18, cw - 36, ch - 36, 24); x.stroke(); x.setLineDash([]);
  x.fillStyle = '#4a1d24'; x.textAlign = 'center';
  x.font = '800 92px "Bricolage Grotesque", sans-serif'; x.fillText('Scan to order', W / 2, cy + 140);
  x.font = '400 64px Yellowtail, cursive'; x.fillStyle = '#b4506a'; x.fillText('your bookworm era starts here', W / 2, cy + 222);
  // QR
  const q = await qrMatrix(url), n = q.getModuleCount(), size = 600, cell = Math.floor(size / n), qs = cell * n, qx = (W - qs) / 2, qy = cy + 280;
  x.fillStyle = '#fff'; x.fillRect(qx - 36, qy - 36, qs + 72, qs + 72);
  x.fillStyle = '#2b0d13';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(qx + k * cell, qy + r * cell, cell, cell);
  x.fillStyle = '#4a1d24'; x.font = '700 34px "Bricolage Grotesque", sans-serif';
  x.fillText(url.replace(/^https?:\/\//, '').replace(/\/$/, ''), W / 2, qy + qs + 100);
  // mascot
  try { const worm = await loadImg(WORM); const w = 250, h = w * worm.height / worm.width; x.drawImage(worm, W - w - 24, H - h - 10, w, h); } catch { /* optional */ }
  x.textAlign = 'left'; x.font = '800 54px "Bricolage Grotesque", sans-serif'; x.fillStyle = '#4a1d24'; x.fillText('bookworm', 120, H - 80);
}
function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
