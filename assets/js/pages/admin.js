// Staff dashboard: orders, products, bundles & prices, settings, QR code.
import { api, MODE, loadCatalog, dropCatalogCache, friendlyError } from '../api.js?v=202612110924';
import { CONFIG } from '../config.js?v=202612110924';
import { orderText, indexCatalog, bundleRegular, feeLabel, designFees, LEVELS, LEVEL_NAME } from '../pricing.js?v=202612110924';
import { $, $$, esc, rp, sheet, toast, waLink, thumbOf, icon, WORM, WORM_HEAD, IDEA_HEAD, lines2br } from '../ui.js?v=202612110924';
import { dontTrackThisBrowser } from '../visit.js?v=202612110924';

const app = $('#app');
const STATUSES = ['pending', 'confirmed', 'processing', 'completed', 'cancelled'];
const PAY = { unpaid: 'Unpaid', proof_submitted: 'Proof to check', paid: 'Paid', rejected: 'Proof rejected', refunded: 'Refunded' };
const A = api.admin;
let user, me = null, cat, idx, orders = [], tab = sessionStorage.getItem('bw_admin_tab') || 'orders';
const seen = new Set(JSON.parse(localStorage.getItem('bw_admin_seen') || '[]'));
const f = { q: '', status: 'open', pay: 'all' };

const when = iso => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const pill = (cls, text) => `<span class="status-pill ${cls}">${esc(text)}</span>`;

start();
async function start() {
  try { user = await A.session(); } catch (e) { console.error(e); user = null; }
  if (!user || user.notAdmin) return login(user?.notAdmin ? `${user.email} is not an admin. Ask the owner to add you (SETUP.md, step 4).` : '');
  dontTrackThisBrowser();   // staff visits to the shop don't count in Stats
  try { me = await A.me(); } catch (e) { console.warn('names need supabase/team.sql', e); me = null; }
  try {
    cat = await loadCatalog({ fresh: true, raw: true }); idx = indexCatalog(cat);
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
      <span class="who" id="who">${esc(me?.name || user.email || '')}</span>
      <button class="btn sm alt" type="button" id="out">Sign out</button>
    </div></div>
    ${MODE === 'preview' ? '<div class="demo-banner"><b>Preview mode</b>: you’re seeing orders placed in this browser only.</div>' : ''}
    <div class="wrap">
      <nav class="a-tabs" role="tablist">
        ${[['orders', 'Orders'], ['pay', 'Pay at stand'], ['pickup', 'Pick-up list'], ['rewards', 'Rewards'], ['stats', 'Stats'], ['visits', 'Visits'], ['products', 'Products'], ['bundles', 'Bundles & prices'], ['settings', 'Shop settings'], ['log', 'Team & changes'], ['qr', 'QR code']]
          .map(([id, n]) => `<button role="tab" type="button" data-tab="${id}" aria-selected="${tab === id}">${n}${id === 'orders' ? '<span class="dot" id="newdot" hidden></span>' : ''}</button>`).join('')}
      </nav>
      <div id="view"></div>
    </div>`;
  $('#out').addEventListener('click', async () => { await A.signOut(); location.reload(); });
  $('.a-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; sessionStorage.setItem('bw_admin_tab', tab); $$('.a-tabs [data-tab]').forEach(x => x.setAttribute('aria-selected', x === b)); render(); } });
  refreshOrders().then(render);
  if (me && !me.name) askName();   // first time: pick the name the team sees instead of your email
}

/* =================== TEAM & CHANGES (from supabase/team.sql) =================== */
function askName() {
  sheet('Your name', `
    <form id="nameform" novalidate>
      <p class="muted" style="margin-top:0">This is how you show up in the staff page and the change log, instead of your email.</p>
      <label class="field"><span>Name</span><input class="input" name="name" maxlength="30" required value="${esc(me?.name || '')}" autocomplete="nickname"></label>
      <p class="form-error" id="nerr" hidden></p>
      <button class="btn block" type="submit">Save</button>
    </form>`, (body, close) => {
    const form = body.querySelector('#nameform'), input = form.elements.name;
    setTimeout(() => input.focus(), 50);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const name = input.value.trim();
      if (!name) { input.focus(); return; }
      try {
        await A.setMyName(name);
        me = { ...(me || {}), name };
        $('#who').textContent = name;
        close(); toast('Name saved ✓');
        if (tab === 'log') renderLog();
      } catch (err) { $('#nerr', body).textContent = friendlyError(err); $('#nerr', body).hidden = false; }
    });
  });
}

const AREA = { order: 'order', design: 'design', bundle: 'bundle', price: 'the price of', settings: 'the shop settings', prize: 'prize code' };
const ACT = { added: 'added', changed: 'changed', deleted: 'deleted' };
const FIELD = {
  status: 'Status', payment_status: 'Payment', admin_note: 'Note', customer_name: 'Name', contact: 'WhatsApp', address: 'Address',
  fulfillment: 'Pick-up / delivery', payment_method: 'Pay by', items: 'Items', total: 'Total', proof_path: 'Payment proof',
  price: 'Price', available: 'On sale', title: 'Title', author: 'Author', description: 'Description', images: 'Photos', thumb: 'Thumbnail',
  number: 'Number', category: 'Type', sort: 'Position', blurb: 'Description', slots: 'Slots', name: 'Name',
  store_open: 'Taking orders', announcement: 'Announcement', pickup_label: 'Pick-up text', pickup_detail: 'Pick-up detail',
  delivery_enabled: 'Delivery', delivery_label: 'Delivery text', whatsapp: 'WhatsApp', instagram: 'Instagram', bank_info: 'Bank info',
  qris_url: 'QRIS picture', about: 'About text', preorder_ends: 'Pre-order closes', redeemed_at: 'Used',
};
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function fmtVal(k, v) {
  if (k === 'redeemed_at') return v ? 'used' : 'not used';
  if (v === null || v === undefined || v === '') return '(empty)';
  if (k === 'payment_status') return PAY[v] || v;
  if (k === 'status') return cap(String(v));
  if (typeof v === 'boolean') return k === 'store_open' ? (v ? 'open' : 'closed') : v ? 'yes' : 'no';
  if (['price', 'total', 'discount', 'regular_total'].includes(k) && typeof v === 'number') return rp(v);
  if (k === 'images' && Array.isArray(v)) return `${v.length} photo${v.length === 1 ? '' : 's'}`;
  if (k === 'preorder_ends') return wib(v, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  if (typeof v === 'object') return '(updated)';
  const s = String(v);
  return s.length > 60 ? s.slice(0, 57) + '…' : s;
}
const changeLine = c => Object.entries(c.changes || {}).map(([k, [a, b]]) =>
  `<li><span class="muted">${esc(FIELD[k] || cap(k.replace(/_/g, ' ')))}:</span> ${typeof a === 'object' && a && typeof b === 'object' && k !== 'images'
    ? 'updated' : `${esc(fmtVal(k, a))} → <b>${esc(fmtVal(k, b))}</b>`}</li>`).join('');

let logWho = '';
async function renderLog() {
  const v = $('#view'); if (!v) return;
  v.innerHTML = '<div class="spinner" role="status" aria-label="Loading"></div>';
  let team, log;
  try { [team, log] = await Promise.all([A.team(), A.changes(300)]); }
  catch (e) { console.error(e); v.innerHTML = `<p class="form-error">Could not load the team: ${esc(friendlyError(e))}<br>Has supabase/team.sql been run?</p>`; return; }
  if (tab !== 'log') return;
  const people = [...new Set(log.map(x => x.who))];
  const shown = log.filter(x => !logWho || x.who === logWho);
  let lastDay = '';
  const rows = shown.map(x => {
    const day = wib(x.at, { weekday: 'long', day: 'numeric', month: 'short' });
    const head = day !== lastDay ? `<li class="cl-day">${esc(day)}</li>` : ''; lastDay = day;
    return `${head}<li class="cl-row">
      <time>${esc(wib(x.at, { hour: '2-digit', minute: '2-digit' }))}</time>
      <div><p><b>${esc(x.who)}</b> ${ACT[x.action] || x.action} ${AREA[x.area] || x.area}${x.target ? ` <b>${esc(x.target)}</b>` : ''}</p>
        ${x.action === 'changed' ? `<ul class="cl-changes">${changeLine(x)}</ul>` : ''}</div></li>`;
  }).join('');
  v.innerHTML = `
    <section class="patch white team-box">
      <div class="sec-head" style="margin:0 0 12px"><div><h2 style="font-size:24px;margin:0">Team</h2>
        <p class="small muted" style="margin:4px 0 0">Only the owner can add or remove staff (in Supabase). Nobody can edit or delete the change log.</p></div>
        <button class="btn sm alt" type="button" id="rename">Change my name</button></div>
      <ul class="team">${team.map(t => `<li><span class="tm-name">${esc(t.name || '(no name yet)')}</span>
        ${t.owner ? '<span class="status-pill st-completed">Owner</span>' : '<span class="status-pill st-confirmed">Staff</span>'}
        ${t.me ? '<span class="small muted">you</span>' : ''}</li>`).join('')}</ul>
    </section>
    <section style="margin-top:28px">
      <div class="sec-head" style="margin:0 0 10px"><div><h2 style="font-size:24px;margin:0">Change log</h2>
        <p class="small muted" style="margin:4px 0 0">Every change made in this staff page: orders, products, bundles, prices, settings and prize codes. Times in WIB.</p></div>
        ${people.length > 1 ? `<label class="field" style="margin:0;min-width:160px"><span class="sr">Show changes by</span>
          <select class="input" id="logwho"><option value="">Everyone</option>${people.map(p => `<option ${p === logWho ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>` : ''}</div>
      ${shown.length ? `<ul class="changelog">${rows}</ul>` : '<p class="muted">No changes yet. They’ll show up here as soon as someone edits something.</p>'}
    </section>`;
  $('#rename').addEventListener('click', askName);
  $('#logwho')?.addEventListener('change', e => { logWho = e.target.value; renderLog(); });
}

async function refreshOrders() {
  try { orders = await A.listOrders(); } catch (e) { console.error(e); toast('Could not load orders: ' + esc(friendlyError(e))); }
  paintAttention();
  if (tab === 'orders') renderOrders();
  if (tab === 'pickup') renderPickup();
}

// What needs the staff: new orders not opened yet, payment proofs to check, transfers still unpaid after a day.
function attention() {
  const live = orders.filter(o => o.status !== 'cancelled');
  return {
    fresh: live.filter(o => !seen.has(o.code) && o.status === 'pending').length,
    proofs: live.filter(o => o.payment_status === 'proof_submitted').length,
    late: live.filter(o => o.payment_method === 'transfer' && ['unpaid', 'rejected'].includes(o.payment_status) && o.status !== 'completed'
      && Date.now() - new Date(o.created_at).getTime() > 864e5).length,
  };
}
function paintAttention() {
  const a = attention(), n = a.fresh + a.proofs;
  const dot = $('#newdot'); if (dot) { dot.hidden = !n; dot.textContent = n; }
  document.title = (n ? `(${n}) ` : '') + 'Staff · Bookworm';
}

function render() {
  ({ orders: renderOrders, pay: renderPay, pickup: renderPickup, rewards: renderRewards, stats: renderStats, visits: renderVisits, products: renderProducts, bundles: renderBundles, settings: renderSettings, log: renderLog, qr: renderQR })[tab]();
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

/* =================== PICK-UP LIST (for pick-up day: tick people off as they collect) =================== */
let pq = '', pkHide = false;
const shortItems = o => o.items.map(it => it.kind === 'single'
  ? `${it.qty}× ${it.name} (${it.category_name})${it.note ? ` [${it.note}]` : ''}`
  : `${it.qty}× ${it.name}: ${it.sets.map(s => s.map(p => p.design).join(' + ')).join('; ')}`).join(' · ');
const bookmarksIn = o => o.items.reduce((a, it) => a + (it.kind === 'single' ? it.qty : it.sets.reduce((n, s) => n + s.length, 0)), 0);
function renderPickup() {
  const v = $('#view'); if (!v) return;
  const all = orders.filter(o => o.status !== 'cancelled').sort((x, y) => x.customer_name.localeCompare(y.customer_name, 'id'));
  const q = pq.trim().toLowerCase();
  const shown = all.filter(o => (!pkHide || o.status !== 'completed') && (!q || [o.code, o.customer_name, o.contact, o.instagram].join(' ').toLowerCase().includes(q)));
  const done = all.filter(o => o.status === 'completed').length;
  const payNote = o => o.payment_status === 'paid' ? pill('pay-paid', 'Paid')
    : o.payment_method === 'cod' ? pill('pay-unpaid', `Collect ${rp(o.total)} cash`)
    : o.payment_status === 'proof_submitted' ? pill('pay-proof_submitted', 'Proof to check') : pill('pay-rejected', `Not paid · ${rp(o.total)}`);
  const row = o => `
    <label class="pkrow ${o.status === 'completed' ? 'done' : ''}">
      <input type="checkbox" data-collect="${o.id}" ${o.status === 'completed' ? 'checked' : ''} aria-label="${esc(o.customer_name)} collected">
      <span class="pk-main"><b>${esc(o.customer_name)}</b> <span class="c">${esc(o.code)}</span> <span class="small muted">· ${esc(o.contact)}</span>
        <small>${esc(shortItems(o))}</small>
        ${o.fulfillment === 'delivery' ? `<small>🛵 ${esc(o.address)}</small>` : ''}</span>
      <span class="pk-pay">${payNote(o)}<small class="muted">${bookmarksIn(o)} bookmark${bookmarksIn(o) === 1 ? '' : 's'}</small></span>
    </label>`;
  const group = (title, list) => list.length ? `<h3 class="pk-h">${title} <span class="muted">(${list.length})</span></h3><div class="pklist">${list.map(row).join('')}</div>` : '';
  v.innerHTML = `
    <div class="sec-head pk-tools" style="margin:10px 0 14px"><div><h2 style="font-size:28px">Pick-up list</h2>
      <p>Everyone with an order, A to Z. Tick a name when they collect: the order is marked <b>Completed</b>.<br>Untick if it was a mistake.</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" type="button" id="pkremind">Send pick-up reminder</button><button class="btn sm alt" type="button" id="pkprint">Print</button></div></div>
    <div class="stats pk-tools" style="grid-template-columns:repeat(3,1fr)">
      <div class="stat patch"><span>To collect</span><b>${all.length - done}</b></div>
      <div class="stat patch green"><span>Collected</span><b>${done}</b></div>
      <div class="stat patch clay"><span>Cash to collect</span><b>${rp(all.filter(o => o.status !== 'completed' && o.payment_method === 'cod' && o.payment_status !== 'paid').reduce((a, o) => a + o.total, 0))}</b></div>
    </div>
    <div class="filters pk-tools" style="grid-template-columns:1fr auto">
      <input class="search" type="search" id="pq" placeholder="Search name, code or phone…" value="${esc(pq)}" aria-label="Search the pick-up list">
      <label class="toggle"><input type="checkbox" id="pkhide" ${pkHide ? 'checked' : ''}> Hide collected</label>
    </div>
    ${group('Pick-up', shown.filter(o => o.fulfillment !== 'delivery'))}
    ${group('Delivery', shown.filter(o => o.fulfillment === 'delivery'))}
    ${shown.length ? '' : `<div class="empty"><img src="${WORM}" alt="" style="width:140px"><p>${all.length ? 'Nobody matches that search.' : 'No orders yet.'}</p></div>`}`;
  $('#pq').addEventListener('input', e => { pq = e.target.value; const p = e.target.selectionStart; renderPickup(); const n = $('#pq'); n.focus(); n.setSelectionRange(p, p); });
  $('#pkhide').addEventListener('change', e => { pkHide = e.target.checked; renderPickup(); });
  $('#pkprint').addEventListener('click', () => print());
  $('#pkremind').addEventListener('click', remindSheet);
  if (!v.pkBound) { v.pkBound = true; v.addEventListener('change', onCollect); }   // #view stays, so bind once
}
// Pick-up reminder: a phone notification to customers who turned on order updates
// (orders that aren't collected or cancelled). Sent by the "push-order" Supabase function.
function remindSheet() {
  const s = cat.settings || {};
  const text = `Your bookmarks are ready! Pick them up at ${s.pickup_label || 'our pick-up spot'}${s.pickup_detail ? ', ' + s.pickup_detail : ''}.`;
  sheet('Send pick-up reminder', `
    <p style="margin:0 0 10px">Goes to everyone who turned on order updates and hasn’t collected yet. It arrives as a notification on their phone.</p>
    <textarea id="rmtext" rows="3" maxlength="200" style="width:100%">${esc(text.slice(0, 200))}</textarea>
    <p class="small muted" style="margin:6px 0 14px">Customers without updates turned on won’t get this, so still message them on WhatsApp.</p>
    <button class="btn" type="button" id="rmsend">Send reminder</button>`, (body, close) => {
    body.querySelector('#rmsend').addEventListener('click', async e => {
      const msg = body.querySelector('#rmtext').value.trim();
      if (!msg) return;
      e.target.disabled = true;
      try {
        const r = await A.remindPickup(msg);
        close();
        toast(r.devices ? `Reminder sent to ${r.sent} of ${r.devices} phone${r.devices === 1 ? '' : 's'}.` : 'Nobody has order updates turned on yet.');
      } catch (err) { console.error(err); toast('Not sent: ' + esc(friendlyError(err))); e.target.disabled = false; }
    });
  });
}

async function onCollect(e) {
  {
    const box = e.target.closest('[data-collect]'); if (!box) return;
    const o = orders.find(x => x.id === +box.dataset.collect); if (!o) return;
    let patch;
    if (box.checked) {
      if (o.payment_method === 'cod' && o.payment_status !== 'paid') {
        if (!confirm(`${o.customer_name} (${o.code}) collected and paid ${rp(o.total)} in cash?`)) { box.checked = false; return; }
        patch = { status: 'completed', payment_status: 'paid' };
      } else if (o.payment_status !== 'paid') {
        if (!confirm(`${o.code} isn’t marked as paid yet. Mark it collected anyway?`)) { box.checked = false; return; }
        patch = { status: 'completed' };
      } else patch = { status: 'completed' };
    } else patch = { status: 'processing' };
    box.disabled = true;
    try { Object.assign(o, await A.updateOrder(o.id, patch)); renderPickup(); toast(box.checked ? `${esc(o.code)} collected ✓` : `${esc(o.code)} back to Making`); }
    catch (err) { console.error(err); toast('Not saved: ' + esc(friendlyError(err))); box.checked = !box.checked; box.disabled = false; }
  }
}

/* =================== STATS (visits, from supabase/growth.sql) =================== */
let statDays = 7;
const nameOf = id => cat.designs.find(d => d.id === id)?.title || (cat.bundles.find(b => b.id === id) ? cat.bundles.find(b => b.id === id).name + ' bundle' : id);
const picOf = id => { const d = cat.designs.find(x => x.id === id); return d ? thumbOf(d) : WORM_HEAD; };
const SOURCE_NAMES = { direct: 'Direct / WhatsApp chat', invite: 'Invite links', app: 'Bookworm app (home screen)', instagram: 'Instagram', whatsapp: 'WhatsApp', google: 'Google',
  facebook: 'Facebook', 'x / twitter': 'X / Twitter', tiktok: 'TikTok', linktree: 'Linktree', bing: 'Bing', line: 'LINE' };
async function renderStats() {
  const v = $('#view'); if (!v) return;
  v.innerHTML = '<div class="spinner" role="status" aria-label="Loading"></div>';
  let st;
  try { st = await A.stats(statDays); } catch (e) { console.error(e); v.innerHTML = `<p class="form-error">Could not load stats: ${esc(friendlyError(e))}<br>Has supabase/growth.sql been run?</p>`; return; }
  if (tab !== 'stats') return;
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  // every day in the range, including days with no visitors
  const byDay = Object.fromEntries(st.days.map(d => [d.day, d.visitors]));
  const days = [];
  for (let i = statDays - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5);
    const key = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });   // yyyy-mm-dd in Indonesian time
    days.push({ key, label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' }), n: byDay[key] || 0 });
  }
  const maxDay = Math.max(1, ...days.map(d => d.n));
  const steps = [['Visited the shop', st.visitors], ['Added to cart', st.adders], ['Reached checkout', st.checkouts], ['Ordered', st.buyers]];
  const maxItem = Math.max(1, ...st.items.map(x => x.views));
  const maxSrc = Math.max(1, ...st.sources.map(x => x.visitors));
  const bar = (n, max, label) => `<span class="hbar" title="${esc(label)}"><i style="width:${Math.max(n ? 2 : 0, (n / max) * 100)}%"></i></span>`;
  v.innerHTML = `
    <div class="sec-head" style="margin:10px 0 14px"><div><h2 style="font-size:28px">Stats</h2>
      <p>Visits to the shop. No names or numbers are kept: each phone or laptop just counts as one visitor.<br>Your own visits on this browser aren’t counted.</p></div>
      <div class="seg" role="group" aria-label="Time range">${[[7, '7 days'], [30, '30 days'], [90, '90 days']].map(([d, l]) => `<button type="button" data-days="${d}" aria-pressed="${statDays === d}">${l}</button>`).join('')}</div></div>
    <div class="stats">
      <div class="stat patch pink"><span>Visitors</span><b>${st.visitors}</b></div>
      <div class="stat patch"><span>Pages viewed</span><b>${st.views}</b></div>
      <div class="stat patch green"><span>On phones</span><b>${pct(st.mobile, st.visitors)}%</b></div>
      <div class="stat patch clay"><span>Orders from invite links</span><b>${st.invites}</b></div>
    </div>
    <div class="panel-box"><h3>Visitors per day</h3>
      <div class="vbars" role="img" aria-label="Visitors per day">${days.map(d => `<span class="vb" title="${esc(d.label)}: ${d.n} visitor${d.n === 1 ? '' : 's'}"><i style="height:${(d.n / maxDay) * 100}%"></i><em>${d.n || ''}</em></span>`).join('')}</div>
      <div class="vlabels" aria-hidden="true"><span>${esc(days[0].label)}</span><span>${esc(days[days.length - 1].label)}</span></div>
      <details class="acc" style="margin-top:10px"><summary>As a table</summary><table class="stable"><tr><th>Day</th><th>Visitors</th></tr>${days.map(d => `<tr><td>${esc(d.label)}</td><td>${d.n}</td></tr>`).join('')}</table></details>
    </div>
    <div class="panel-box"><h3>From visit to order</h3>
      <p class="small muted" style="margin:-6px 0 12px">How many visitors got to each step.</p>
      <div class="hrows">${steps.map(([label, n]) => `<div class="hrow"><span>${label}</span>${bar(n, Math.max(1, st.visitors), `${label}: ${n}`)}<b>${n}${label !== 'Visited the shop' ? ` <small class="muted">(${pct(n, st.visitors)}%)</small>` : ''}</b></div>`).join('')}</div>
    </div>
    <div class="sgrid">
      <div class="panel-box"><h3>Most viewed designs</h3>
        ${st.items.length ? `<div class="hrows">${st.items.map(x => `<div class="hrow item"><span><img src="${esc(picOf(x.item))}" alt="">${esc(nameOf(x.item))}</span>${bar(x.views, maxItem, `${x.views} views, added to cart ${x.adds} times`)}<b>${x.views} <small class="muted">· ${x.adds} 🛒</small></b></div>`).join('')}</div>
          <p class="small muted" style="margin:10px 0 0">Views · 🛒 times added to cart</p>` : '<p class="muted">No design views yet.</p>'}
      </div>
      <div class="panel-box"><h3>Where visitors came from</h3>
        ${st.sources.length ? `<div class="hrows">${st.sources.map(x => `<div class="hrow"><span>${esc(SOURCE_NAMES[x.source] || x.source)}</span>${bar(x.visitors, maxSrc, `${x.visitors} visitors`)}<b>${x.visitors}</b></div>`).join('')}</div>
          <p class="small muted" style="margin:10px 0 0">Links opened inside WhatsApp chats usually show up as Direct.</p>` : '<p class="muted">No visits yet.</p>'}
      </div>
    </div>`;
  v.querySelector('.seg').addEventListener('click', e => { const b = e.target.closest('[data-days]'); if (b) { statDays = +b.dataset.days; renderStats(); } });
}

/* =================== VISITS (time on page + visit trace, from supabase/visits.sql) =================== */
let visDays = 7, visWho = '', visShown = 25;
const PAGE_NAMES = { home: 'Home', shop: 'Shop', product: 'Design page', bundle: 'Bundle page', cart: 'Cart', checkout: 'Checkout', order: 'Order page', game: 'Bookworm game' };
const pageLabel = p => PAGE_NAMES[p] || p;
// a friendly made-up name for each device, so the same visitor is easy to spot (it's only a random id underneath)
const ADJ = ['Sleepy', 'Curious', 'Happy', 'Shy', 'Brave', 'Busy', 'Quiet', 'Sunny', 'Cosy', 'Lucky', 'Gentle', 'Clever', 'Dreamy', 'Giddy', 'Sneaky', 'Merry', 'Bold', 'Snug', 'Wild', 'Calm'];
const NOUN = ['Owl', 'Moth', 'Fox', 'Bee', 'Cat', 'Frog', 'Snail', 'Mouse', 'Hare', 'Deer', 'Wren', 'Otter', 'Duck', 'Bear', 'Crow', 'Newt', 'Lark', 'Mole', 'Seal', 'Finch'];
function nickname(id) {
  let h = 2166136261; for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return `${ADJ[h % ADJ.length]} ${NOUN[(h >>> 8) % NOUN.length]}`;
}
const dur = s => !s ? '–' : s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m${s % 60 ? ` ${s % 60}s` : ''}` : `${Math.floor(s / 3600)}h ${Math.round((s % 3600) / 60)}m`;
const wib = (iso, o) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Jakarta', ...o });
const GAP = 30 * 60e3;   // 30 minutes without anything = a new visit

// Events → visits: one visitor's events, split wherever they were gone for more than 30 minutes.
function groupVisits(events, firsts) {
  const per = {};
  for (const e of events) (per[e.v] ||= []).push(e);
  const visits = [];
  for (const [v, list] of Object.entries(per)) {
    list.sort((a, b) => a.at.localeCompare(b.at));
    let cur = null, n = 0;
    for (const e of list) {
      const t = Date.parse(e.at);
      if (!cur || t - cur.end > GAP) {
        cur = { v, start: t, end: t, ev: [], n: ++n, isNew: Math.abs(Date.parse(firsts[v] || e.at) - t) < 60e3 };
        visits.push(cur);
      }
      cur.ev.push(e);
      cur.end = Math.max(cur.end, t + (e.t || 0) * 1000);
    }
  }
  for (const x of visits) {
    const views = x.ev.filter(e => e.k === 'view');
    x.views = views.length;
    x.secs = views.reduce((a, e) => a + (e.t || 0), 0);
    x.src = x.ev.find(e => e.s)?.s || '';
    x.mobile = x.ev.some(e => e.m);
    x.added = x.ev.some(e => e.k === 'add');
    x.ordered = x.ev.some(e => e.k === 'order');
  }
  return visits.sort((a, b) => b.start - a.start);
}

let visData = null;
async function renderVisits(reload = true) {
  const v = $('#view'); if (!v) return;
  if (reload || !visData) {
    v.innerHTML = '<div class="spinner" role="status" aria-label="Loading"></div>';
    try { visData = await A.visits(visDays); } catch (e) { console.error(e); v.innerHTML = `<p class="form-error">Could not load visits: ${esc(friendlyError(e))}<br>Has supabase/visits.sql been run?</p>`; return; }
    if (tab !== 'visits') return;
  }
  const st = visData;
  const all = groupVisits(st.events, st.firsts);
  const timed = all.filter(x => x.secs > 0);
  const avgVisit = timed.length ? Math.round(timed.reduce((a, x) => a + x.secs, 0) / timed.length) : 0;
  const people = new Set(all.map(x => x.v));
  const back = new Set(all.filter(x => !x.isNew).map(x => x.v));
  const avg = r => (r.timed ? Math.round(r.secs / r.timed) : 0);
  const pages = st.pages.filter(r => r.page).sort((a, b) => avg(b) - avg(a) || b.views - a.views);
  const maxPage = Math.max(1, ...pages.map(avg));
  const items = st.items.map(r => ({ ...r, avg: avg(r) })).sort((a, b) => b.avg - a.avg);
  const maxItem = Math.max(1, ...items.map(r => r.avg));
  const hours = Array.from({ length: 24 }, () => 0);
  for (const x of all) hours[+wib(x.start, { hour: '2-digit', hourCycle: 'h23' }) % 24]++;
  const maxHour = Math.max(1, ...hours);
  const bar = (n, max, label) => `<span class="hbar" title="${esc(label)}"><i style="width:${Math.max(n ? 2 : 0, (n / max) * 100)}%"></i></span>`;
  const step = e => e.k === 'add' ? `<li class="add">🛒 Added ${esc(nameOf(e.i))}</li>`
    : e.k === 'order' ? '<li class="ord">✓ Ordered</li>'
    : `<li><span>${esc(e.i ? `${nameOf(e.i)}` : pageLabel(e.p))}</span>${e.t ? `<small>${dur(e.t)}</small>` : ''}</li>`;
  const shown = all.filter(x => !visWho || x.v === visWho);
  const visit = x => `
    <div class="vvisit">
      <div class="vv-head">
        <b>${esc(wib(x.start, { weekday: 'short', day: 'numeric', month: 'short' }))} · ${esc(wib(x.start, { hour: '2-digit', minute: '2-digit' }))}</b>
        <button type="button" class="vv-who" data-who="${esc(x.v)}" title="See every visit from this device">${esc(nickname(x.v))}</button>
        <span class="small muted">${x.mobile ? '📱 Phone' : '💻 Computer'}${x.src ? ` · from ${esc(SOURCE_NAMES[x.src] || x.src)}` : ''} · ${x.isNew ? 'first visit' : 'came back'}</span>
        <span class="vv-tags">${x.ordered ? pill('pay-paid', 'Ordered') : x.added ? pill('pay-unpaid', 'Added to cart') : ''}<span class="vv-dur" title="Time on screen">${x.secs ? dur(x.secs) : ''}</span></span>
      </div>
      <ol class="vpath">${x.ev.map(step).join('')}</ol>
    </div>`;
  v.innerHTML = `
    <div class="sec-head" style="margin:10px 0 14px"><div><h2 style="font-size:28px">Visits</h2>
      <p>How long people stay on each page, and the path each visit took. Still no names: every phone or laptop gets a made-up nickname.<br>Time only counts while the page is on screen (up to 30 minutes a page).</p></div>
      <div class="seg" role="group" aria-label="Time range">${[[1, '24 hours'], [7, '7 days'], [30, '30 days']].map(([d, l]) => `<button type="button" data-days="${d}" aria-pressed="${visDays === d}">${l}</button>`).join('')}</div></div>
    <div class="stats">
      <div class="stat patch pink"><span>Visits</span><b>${all.length}</b></div>
      <div class="stat patch"><span>Average visit</span><b>${dur(avgVisit)}</b></div>
      <div class="stat patch green"><span>Pages per visit</span><b>${all.length ? (all.reduce((a, x) => a + x.views, 0) / all.length).toFixed(1) : 0}</b></div>
      <div class="stat patch clay"><span>Came back</span><b>${back.size} <small style="font-size:.5em">of ${people.size}</small></b></div>
    </div>
    <div class="sgrid" style="padding-bottom:0">
      <div class="panel-box"><h3>Where people spend the most time</h3>
        ${pages.some(avg) ? `<div class="hrows">${pages.map(r => `<div class="hrow"><span>${esc(pageLabel(r.page))}</span>${bar(avg(r), maxPage, `average ${dur(avg(r))}`)}<b>${dur(avg(r))} <small class="muted">· ${r.views} view${r.views === 1 ? '' : 's'}</small></b></div>`).join('')}</div>
          <p class="small muted" style="margin:10px 0 0">Average time on screen · how many times the page was opened</p>` : '<p class="muted">No time measured yet. It starts with visits after this update.</p>'}
      </div>
      <div class="panel-box"><h3>Designs people look at longest</h3>
        ${items.length ? `<div class="hrows">${items.map(r => `<div class="hrow item"><span><img src="${esc(picOf(r.item))}" alt="">${esc(nameOf(r.item))}</span>${bar(r.avg, maxItem, `average ${dur(r.avg)}`)}<b>${dur(r.avg)} <small class="muted">· ${r.views} view${r.views === 1 ? '' : 's'}</small></b></div>`).join('')}</div>` : '<p class="muted">No time measured on design pages yet.</p>'}
      </div>
    </div>
    <div class="panel-box"><h3>What time people visit</h3>
      <div class="vbars" role="img" aria-label="Visits by hour of the day">${hours.map((n, h) => `<span class="vb" title="${String(h).padStart(2, '0')}:00–${String(h).padStart(2, '0')}:59: ${n} visit${n === 1 ? '' : 's'}"><i style="height:${(n / maxHour) * 100}%"></i><em>${n || ''}</em></span>`).join('')}</div>
      <div class="vlabels" aria-hidden="true"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span></div>
    </div>
    <div class="panel-box vtrace"><div class="vt-head"><h3>Visit trace</h3>
      ${visWho ? `<span class="small">Only <b>${esc(nickname(visWho))}</b> (${shown.length} visit${shown.length === 1 ? '' : 's'}) <button type="button" class="btn sm alt" data-who="">Show everyone</button></span>` : '<span class="small muted">Newest first. Tap a nickname to see all their visits.</span>'}</div>
      ${shown.length ? shown.slice(0, visShown).map(visit).join('') : '<p class="muted">No visits in this time range.</p>'}
      ${shown.length > visShown ? `<button type="button" class="btn sm alt" id="vmore" style="margin-top:12px">Show more (${shown.length - visShown} left)</button>` : ''}
    </div>`;
  v.querySelector('.seg').addEventListener('click', e => { const b = e.target.closest('[data-days]'); if (b) { visDays = +b.dataset.days; visShown = 25; renderVisits(); } });
  v.querySelector('.vtrace').addEventListener('click', e => {
    const w = e.target.closest('[data-who]');
    if (w) { visWho = w.dataset.who; visShown = 25; renderVisits(false); $('.vtrace')?.scrollIntoView({ block: 'start' }); return; }
    if (e.target.closest('#vmore')) { visShown += 25; renderVisits(false); }
  });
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
  const a = attention();
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  v.innerHTML = `
    ${a.fresh || a.proofs || a.late ? `<div class="attn" role="status"><b>Needs you:</b>
      ${a.proofs ? `<button type="button" data-attn="proof">🧾 ${plural(a.proofs, 'payment proof')} to check</button>` : ''}
      ${a.fresh ? `<button type="button" data-attn="new">🆕 ${plural(a.fresh, 'new order')} not opened yet</button>` : ''}
      ${a.late ? `<button type="button" data-attn="late">⏰ ${plural(a.late, 'transfer')} not paid after a day</button>` : ''}
    </div>` : '<div class="attn ok" role="status">✓ All caught up: no proofs to check and no new orders.</div>'}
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
  v.querySelector('.attn')?.addEventListener('click', e => {
    const b = e.target.closest('[data-attn]'); if (!b) return;
    f.q = '';
    if (b.dataset.attn === 'proof') { f.status = 'all'; f.pay = 'proof_submitted'; }
    if (b.dataset.attn === 'new') { f.status = 'pending'; f.pay = 'all'; }
    if (b.dataset.attn === 'late') { f.status = 'open'; f.pay = 'unpaid'; }
    renderOrders();
    $('.olist')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('.olist').addEventListener('click', e => { const r = e.target.closest('[data-o]'); if (r) openOrder(r.dataset.o); });
}

function itemsHtml(o) {
  const t = id => { const d = idx.design[id]; return d ? `<img src="${esc(thumbOf(d))}" alt="">` : ''; };
  return o.items.map(it => it.kind === 'single'
    ? `<div class="it"><span><span class="it-thumbs">${t(it.design_id)}</span>${it.qty} × ${esc(it.name)} <small>${esc(it.category_name)} · ${rp(it.unit_price)} each${it.design_fee ? `<br><b>${esc(feeLabel(it, rp))}</b>` : ''}${it.note ? `<br><b>Custom:</b> ${esc(it.note)}` : ''}</small></span><b>${rp(it.total)}</b></div>`
    : `<div class="it"><span>${it.qty} × ${esc(it.name)} bundle <small>${rp(it.unit_price)} each (regular ${rp(it.regular)})<br>${it.sets.map((s, i) => `${i + 1}) <span class="it-thumbs">${s.map(p => t(p.design_id)).join('')}</span>${s.map(p => esc(p.design) + (p.design_fee ? ` <b>(${esc(feeLabel(p, rp))})</b>` : '') + (p.note ? ` <b>[${esc(p.note)}]</b>` : '')).join(' + ')}`).join('<br>')}</small></span><b>${rp(it.total)}</b></div>`).join('');
}

function openOrder(code) {
  const o = orders.find(x => x.code === code);
  if (!o) return;
  seen.add(code); localStorage.setItem('bw_admin_seen', JSON.stringify([...seen].slice(-2000)));
  paintAttention();
  // the customer's own order page (same site as this dashboard, so it follows a custom domain too)
  const orderUrl = new URL(`order.html?c=${encodeURIComponent(o.code)}&t=${encodeURIComponent(o.token)}`, location.href).href;
  const msgToCustomer = customerMessages(o, orderUrl)[0].text;
  sheet(`${o.code} · ${when(o.created_at)}`, `
    <div class="detail">
      <div class="btnrow">${pill('st-' + o.status, o.status)} ${pill('pay-' + o.payment_status, PAY[o.payment_status])} ${pill('', o.payment_method === 'cod' ? 'Cash on pick-up/delivery' : 'QRIS / transfer')}
        ${o.ref_code ? pill('', `💌 Invited by ${o.ref_code}`) : ''}</div>
      <div class="grid2">
        <div><h4>Customer</h4><div class="card2">
          <b>${esc(o.customer_name)}</b><br>${esc(o.contact)}${o.instagram ? `<br>@${esc(o.instagram)}` : ''}
          <div class="btnrow" style="margin-top:10px"><a class="btn sm green" href="${waLink(o.contact, msgToCustomer)}" target="_blank" rel="noopener">${icon.wa} WhatsApp</a>
          ${o.instagram ? `<a class="btn sm alt" href="https://instagram.com/${encodeURIComponent(o.instagram)}" target="_blank" rel="noopener">${icon.ig}</a>` : ''}</div>
        </div></div>
        <div><h4>Collect</h4><div class="card2">${o.fulfillment === 'delivery' ? '<b>Delivery</b><br>' + lines2br(o.address) : '<b>Self pick-up</b><br>' + esc(cat.settings.pickup_label)}
          ${o.notes ? `<p style="margin:10px 0 0"><b>Notes:</b> ${lines2br(o.notes)}</p>` : ''}</div></div>
      </div>
      <h4>Message the customer <span class="msg-lang" role="group" aria-label="Message language">
        <button type="button" data-mlang="id" aria-pressed="${msgLang() === 'id'}">ID</button><button type="button" data-mlang="en" aria-pressed="${msgLang() === 'en'}">EN</button></span></h4>
      <div class="card2"><div class="btnrow" id="msgs">${msgButtons(o, orderUrl)}</div>
        <p class="small muted" style="margin:10px 0 0">Opens WhatsApp with the message already written. You can change it before sending. The green one fits this order right now.</p></div>
      <h4>Items</h4>
      <div class="card2"><div class="mini-items">${itemsHtml(o)}</div>
        <div class="tot"><span>Regular</span><span>${rp(o.regular_total)}</span></div>
        ${o.discount ? `<div class="tot save"><span>Bundle savings</span><span>−${rp(o.discount)}</span></div>` : ''}
        <div class="tot big"><span>Total</span><span>${rp(o.total)}</span></div></div>
      ${o.design_files?.length ? `<h4>Customer’s design files</h4>
      <div class="card2">${o.design_files.map((f, i) => `
        <div data-df="${i}" style="display:flex;gap:12px;align-items:center;${i ? 'margin-top:12px' : ''}">
          <span class="df-thumb" style="width:64px;height:${/placement$/.test(f.label || '') ? 110 : 64}px;flex:none;display:grid;place-items:center;border-radius:10px;background:var(--cream);font-size:24px">📎</span>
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
      <div class="btnrow" style="margin-top:16px"><button class="btn sm alt" type="button" id="copylink">Copy order link</button>
        <a class="btn sm alt" href="${esc(orderUrl)}" target="_blank" rel="noopener">Open order page</a>
        <button class="btn sm alt" type="button" id="copysum">Copy order summary</button></div>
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
        if (/\.(png|jpe?g|webp)$/i.test(f.path) || /^data:image/.test(f.path)) row.querySelector('.df-thumb').innerHTML = `<a href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="${esc(f.name || 'Design')}" style="width:64px;height:${/placement$/.test(f.label || '') ? 110 : 64}px;object-fit:contain"></a>`;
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
      const ml = e.target.closest('[data-mlang]');
      if (ml) {
        try { localStorage.setItem(MSG_LANG, ml.dataset.mlang); } catch { /* ignore */ }
        $$('[data-mlang]', body).forEach(x => x.setAttribute('aria-pressed', x === ml));
        body.querySelector('#msgs').innerHTML = msgButtons(o, orderUrl);
        return;
      }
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
    body.querySelector('#copylink').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(orderUrl); toast('Order link copied'); } catch { prompt('Copy:', orderUrl); }
    });
    body.querySelector('#copysum').addEventListener('click', async () => {
      const t = orderText(o, rp);
      try { await navigator.clipboard.writeText(t); toast('Summary copied'); } catch { prompt('Copy:', t); }
    });
  });
  if (tab === 'orders') renderOrders();
}

/* Ready-made WhatsApp messages, one for each stage of an order (Indonesian or English). */
const MSG_LANG = 'bw_admin_msglang';
const msgLang = () => { try { return localStorage.getItem(MSG_LANG) === 'en' ? 'en' : 'id'; } catch { return 'id'; } };
function customerMessages(o, orderUrl) {
  const s = cat.settings, id = msgLang() === 'id';
  const name = o.customer_name.trim().split(/\s+/)[0];
  const ID_MONTHS = { May: 'Mei', Aug: 'Agu', Oct: 'Okt', Dec: 'Des' };
  const place = [String(s.pickup_label || '').replace(/^self pick-up at /i, ''), s.pickup_detail].filter(Boolean).join(', ')
    .replace(/\b(May|Aug|Oct|Dec)\b/g, m => (id ? ID_MONTHS[m] : m));
  const cash = o.payment_method === 'cod' && o.payment_status !== 'paid';
  const page = `\n\n${id ? 'Halaman pesananmu' : 'Your order page'}: ${orderUrl}`;
  const ig = s.instagram ? ` @${s.instagram}` : '';
  const ready = o.fulfillment === 'delivery'
    ? (id ? `Halo ${name}! Pesanan Bookworm ${o.code} sudah siap 🎉 Akan kami antar ke: ${o.address}. Kapan waktu yang pas buat kamu?`
          : `Hi ${name}! Your Bookworm order ${o.code} is ready 🎉 We'll bring it to: ${o.address}. What time works for you?`)
    : (id ? `Halo ${name}! Pesanan Bookworm ${o.code} sudah siap 🎉 Bisa diambil di ${place}. Tinggal tunjukkan kode pesananmu ya.`
          : `Hi ${name}! Your Bookworm order ${o.code} is ready 🎉 You can pick it up at ${place}. Just show your order code.`);
  const cashLine = cash ? (id ? ` Jangan lupa bawa uang tunai ${rp(o.total)} ya.` : ` Please bring ${rp(o.total)} in cash.`) : '';
  return [
    ['hello', id ? 'Sapa' : 'Hello', id ? `Halo ${name}! Ini Bookworm, soal pesanan ${o.code} (${rp(o.total)}).` : `Hi ${name}! This is Bookworm about your order ${o.code} (${rp(o.total)}).`],
    ['remind', id ? 'Ingatkan bayar' : 'Payment reminder', id
      ? `Halo ${name}! Mau mengingatkan pesanan Bookworm ${o.code} ya. Totalnya ${rp(o.total)}. Bisa bayar lewat QRIS atau transfer, lalu upload bukti bayarnya di halaman pesananmu.`
      : `Hi ${name}! Just a friendly reminder about your Bookworm order ${o.code}. The total is ${rp(o.total)}. You can pay by QRIS or transfer, then upload the proof on your order page.`],
    ['paid', id ? 'Pembayaran diterima' : 'Payment received', id
      ? `Halo ${name}! Pembayaran ${rp(o.total)} untuk pesanan ${o.code} sudah kami terima. Terima kasih! 💛 Nanti kami kabari kalau sudah siap.`
      : `Hi ${name}! We've received your payment of ${rp(o.total)} for order ${o.code}. Thank you! 💛 We'll let you know when it's ready.`],
    ['proof', id ? 'Bukti bayar belum jelas' : 'Proof not clear', id
      ? `Halo ${name}! Bukti bayar untuk pesanan ${o.code} belum bisa kami konfirmasi. Boleh dicek lagi dan upload ulang di halaman pesananmu? Terima kasih!`
      : `Hi ${name}! We couldn't confirm the payment proof for order ${o.code}. Could you check it and upload it again on your order page? Thank you!`],
    ['making', id ? 'Sedang dibuat' : 'Being made', id
      ? `Halo ${name}! Pembatas buku untuk pesanan ${o.code} sedang kami buat ✂️ Nanti kami kabari kalau sudah siap.`
      : `Hi ${name}! Your bookmarks for order ${o.code} are being made now ✂️ We'll let you know when they're ready.`],
    ['ready', id ? (o.fulfillment === 'delivery' ? 'Siap diantar' : 'Siap diambil') : 'Ready', ready + cashLine],
    ['thanks', id ? 'Terima kasih' : 'Thank you', id
      ? `Halo ${name}! Terima kasih sudah pesan di Bookworm 💛 Semoga suka sama pembatas bukunya. Kami senang banget kalau kamu kirim foto pembatas bukunya di bukumu! Tag kami di Instagram${ig} ya.`
      : `Hi ${name}! Thank you for ordering from Bookworm 💛 We hope you love your bookmarks. We'd love to see a photo of them in your book! Tag us on Instagram${ig}.`],
  ].map(([key, label, text]) => ({ key, label, text: text + page }));
}
// Which message fits the order right now (shown in green).
function suggestedMessage(o) {
  if (o.status === 'cancelled') return '';
  if (o.payment_status === 'rejected') return 'proof';
  if (o.status === 'completed') return 'thanks';
  if (o.status === 'processing') return 'making';
  if (o.payment_status === 'paid') return 'paid';
  if (o.payment_method === 'transfer' && o.payment_status === 'unpaid') return 'remind';
  return 'hello';
}
function msgButtons(o, orderUrl) {
  const pick = suggestedMessage(o);
  return customerMessages(o, orderUrl).map(m => `<a class="btn sm ${m.key === pick ? 'green' : 'alt'}" href="${esc(waLink(o.contact, m.text))}" target="_blank" rel="noopener" title="${esc(m.text)}">${m.key === pick ? icon.wa + ' ' : ''}${esc(m.label)}</a>`).join('');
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
async function reloadCatalog() { dropCatalogCache(); cat = await loadCatalog({ fresh: true, raw: true }); idx = indexCatalog(cat); }

function renderProducts() {
  $('#view').innerHTML = `
    <div class="sec-head" style="margin:10px 0 14px"><div><h2 style="font-size:28px">Designs</h2><p>Tap Edit to change photos, text or availability.</p></div>
      <button class="btn sm" type="button" id="newd">+ New design</button></div>
    ${cat.categories.map(c => `
      <h3 style="margin:18px 0 10px">${esc(c.name)} <span class="muted" style="font-size:15px">${rp(c.price)} each · change prices in “Bundles & prices”</span></h3>
      <div class="plist">${cat.designs.filter(d => d.category === c.id).map(d => `
        <div class="prow">
          <img src="${esc(thumbOf(d))}" alt="">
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
      <div class="field"><span>Photos <em>(the first photo is the main one; PNG with a see-through background looks best)</em></span>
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
      msg.textContent = files.length ? 'Uploaded ✓ Remember to Save.' : '';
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
    <div class="panel-box" style="margin-top:14px"><h3>Design fees</h3>
      <p class="small muted" style="margin:0 0 10px">Added to a custom bookmark when we design it. One fee per bookmark (both sides), set by its most detailed side. Customers who upload their own design pay none.</p>
      <form id="feef" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;align-items:end">
        ${LEVELS.map(k => `<label class="field" style="margin:0"><span>${LEVEL_NAME[k]} (Rp)</span><input type="number" name="${k}" min="0" step="500" value="${designFees(cat.settings)[k]}"></label>`).join('')}
        <button class="btn sm" type="submit" style="grid-column:1/-1;justify-self:start">Save design fees</button></form>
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
  $('#feef').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const design_fees = Object.fromEntries(LEVELS.map(k => [k, Math.max(0, Math.round(+fd.get(k) || 0))]));
    try { await A.saveSettings({ design_fees }); await reloadCatalog(); renderBundles(); toast('Design fees saved ✓'); }
    catch (err) { toast('Not saved: ' + esc(friendlyError(err))); }
  });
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
// ISO time → the "2026-12-07T23:59" a datetime-local box wants, in this computer's time zone
const localInput = iso => { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? '' : new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
function renderSettings() {
  const s = cat.settings;
  $('#view').innerHTML = `
    <form id="sf" novalidate style="padding:10px 0 60px">
      <div class="panel-box"><h3>Orders</h3>
        <label class="toggle" style="font-size:16px"><input type="checkbox" name="store_open" ${s.store_open ? 'checked' : ''}> Taking orders (untick to close the shop)</label>
        <label class="field" style="margin-top:14px"><span>Top banner text</span><input type="text" name="announcement" maxlength="140" value="${esc(s.announcement)}"></label>
        <label class="field" style="margin-top:14px"><span>Pre-order closes <em>(shows a live “Pre-order closes in 1 day 23:59:59” on the site, in Indonesian time if this computer is set to it; leave empty for no countdown)</em></span>
          <span style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input type="datetime-local" name="preorder_ends" value="${esc(localInput(s.preorder_ends))}" style="max-width:260px">
          <button class="link" type="button" id="cdclear">Clear</button></span></label>
        <p class="small muted" style="margin:6px 0 0">At this time the shop stops taking orders by itself. People can still look around and play the game. To take orders again, set a later time or clear it.</p>
        ${s.store_open && s.preorder_ends && Date.now() >= Date.parse(s.preorder_ends) ? '<p class="small" style="margin:8px 0 0;font-weight:700;color:var(--rose-deep)">⏹ Pre-order time has passed: the shop is closed to new orders now.</p>' : ''}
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
    const ends = fd.get('preorder_ends');
    patch.preorder_ends = ends ? new Date(ends).toISOString() : null;   // the input is in this computer's time zone
    try { await saveS(patch); $('#ssaved').hidden = false; } catch (err) { toast('Not saved: ' + esc(friendlyError(err))); }
  });
  $('#cdclear').addEventListener('click', () => { fm.elements.preorder_ends.value = ''; });
  $('#qrisup').addEventListener('change', async e => {
    const file = e.target.files[0]; if (!file) return;
    try { const url = await A.uploadImage(file, 'settings'); await saveS({ qris_url: url }); renderSettings(); toast('QRIS updated ✓'); }
    catch (err) { toast('Upload failed: ' + esc(friendlyError(err))); }
  });
  $('#qrisrm')?.addEventListener('click', async () => { try { await saveS({ qris_url: '' }); renderSettings(); } catch (err) { toast(esc(friendlyError(err))); } });
}

/* =================== PAY AT STAND (QRIS for buying on the spot) =================== */
function renderPay() {
  $('#view').innerHTML = `
    <div class="pay-stand">
      <button class="pay-qr" type="button" id="payfull" aria-label="Show the QR full screen">
        <img src="assets/img/qris-stand.png" alt="QRIS payment code for BookWorm" width="1040" height="1040">
      </button>
      <p class="pay-name">QRIS · BookWorm, Mainan</p>
      <p class="small muted">Let the buyer scan it with any app that has the QRIS logo. Before you hand over the bookmark, check that the payment came in and that the name says <b>BookWorm</b>.</p>
      <button class="btn" type="button" id="payfull2">Full screen</button>
    </div>`;
  const full = () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    const q = $('.pay-qr'); (q.requestFullscreen || q.webkitRequestFullscreen)?.call(q);
  };
  $('#payfull').addEventListener('click', full);
  $('#payfull2').addEventListener('click', full);
}

/* =================== QR CODE =================== */
let qrLib;
const loadQr = () => qrLib ||= new Promise((res, rej) => {
  const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
  s.onload = () => res(window.qrcode); s.onerror = rej; document.head.appendChild(s);
});

function renderQR() {
  // Default: the address this staff page is open on (the live site), unless it's a local preview.
  const here = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? CONFIG.SITE_URL : new URL('./', location.href).href;
  const saved = localStorage.getItem('bw_qr_url');
  const url = saved && !/github\.io|localhost|127\.0\.0\.1/.test(saved) ? saved : here;   // old GitHub address: replace it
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
  // the staff page may not have used these fonts yet, so ask for them before drawing
  await Promise.all(['400 64px Yellowtail', '800 92px "Bricolage Grotesque"', '700 34px "Bricolage Grotesque"'].map(f => document.fonts.load(f).catch(() => {})));
  await document.fonts.ready;
  const x = c.getContext('2d'), W = c.width, H = c.height;
  // quilt-board background, same as the game board posters: 4 × 5 stitched squares
  const T = {   // fill, stitch colour
    blush: ['#f4d6ca', '#dc9c88'], rose: ['#c75470', '#e3889d'], cream: ['#ede7d3', '#b9c08f'],
    clay: ['#a86a5c', '#d6a394'], grass: ['#78845a', '#cdd3a3'],
  };
  const ROWS = [['blush', 'rose'], ['grass', 'cream'], ['blush', 'clay'], ['rose', 'blush'], ['cream', 'grass']];
  const sq = W / 4;
  let grass = null; try { grass = await loadImg('assets/img/game/grass.jpg?v=2'); } catch { /* plain green */ }
  for (let r = 0; r < Math.ceil(H / sq); r++) for (let k = 0; k < 4; k++) {
    const name = ROWS[r % 5][k % 2], [fill, stitch] = T[name], X = k * sq, Y = r * sq;
    x.fillStyle = fill; x.fillRect(X, Y, sq, sq);
    if (name === 'grass' && grass) {
      // crop a square from the grass photo so it isn't stretched
      const s = Math.min(grass.width, grass.height); x.drawImage(grass, 0, 0, s, s, X, Y, sq, sq);
    }
    // soft seam between squares
    x.strokeStyle = 'rgba(74,29,36,.12)'; x.lineWidth = 3; x.strokeRect(X + 1.5, Y + 1.5, sq - 3, sq - 3);
    // running stitch
    x.setLineDash([24, 18]); x.lineCap = 'round'; x.lineWidth = 6; x.strokeStyle = stitch;
    roundRect(x, X + 20, Y + 20, sq - 40, sq - 40, 6); x.stroke();
    x.setLineDash([]); x.lineCap = 'butt';
  }
  // card
  const cx = 110, cy = 150, cw = W - 220, ch = H - 330;
  x.fillStyle = '#4a1d24'; roundRect(x, cx + 14, cy + 14, cw, ch, 36); x.fill();
  x.fillStyle = '#fffdf9'; roundRect(x, cx, cy, cw, ch, 36); x.fill();
  x.lineWidth = 6; x.strokeStyle = '#4a1d24'; roundRect(x, cx, cy, cw, ch, 36); x.stroke();
  x.setLineDash([18, 12]); x.lineWidth = 4; x.strokeStyle = '#e3a3ae'; roundRect(x, cx + 18, cy + 18, cw - 36, ch - 36, 24); x.stroke(); x.setLineDash([]);
  x.fillStyle = '#4a1d24'; x.textAlign = 'center';
  x.font = '800 92px "Bricolage Grotesque", sans-serif'; x.fillText('Scan to order', W / 2, cy + 140);
  const tag = 'your bookworm era starts here';
  let fs = 64; x.font = `400 ${fs}px Yellowtail, cursive`;
  while (fs > 36 && x.measureText(tag).width > cw - 100) { fs -= 2; x.font = `400 ${fs}px Yellowtail, cursive`; }   // keep it inside the card
  x.fillStyle = '#b4506a'; x.fillText(tag, W / 2, cy + 222);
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
