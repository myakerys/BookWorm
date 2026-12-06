import { loadCatalog } from '../api.js?v=202612062217';
import { addSingle } from '../cart.js?v=202612062217';
import { indexCatalog, bundleRegular } from '../pricing.js?v=202612062217';
import { $, esc, rp, renderChrome, productCard, bundleCard, lightbox, toast, thumbOf, params, fatal, WORM, searchDesigns, rollNote } from '../ui.js?v=202612062217';
import { SEED } from '../seed.js?v=202612062217';

let filter = params().get('c') || 'all';
let query = (params().get('q') || '').trim();
$('#q').value = query;
renderChrome(filter === 'bundles' ? 'bundles' : 'shop', SEED.settings);

let cat;
try { cat = await loadCatalog(); } catch { fatal($('#shop'), 'We couldn’t load the shop. Check your connection and refresh.'); throw new Error('catalog'); }
const idx = indexCatalog(cat);
renderChrome(filter === 'bundles' ? 'bundles' : 'shop', cat.settings);

const HEAD = {
  all: ['The shelf', 'All <span class="script">bookmarks</span>', 'Tap a design for a close-up and the details.'],
  bundles: ['Bundle & save', 'Two is <span class="script">cheaper</span>', 'Choose every design yourself.<br>Add as many bundles as you like.'],
};
for (const c of cat.categories) HEAD[c.id] = [`${rp(c.price)} each`, `${esc(c.name)} <span class="script">bookmarks</span>`, esc(c.blurb || '')];

const search = q => searchDesigns(cat, q);

function renderSearch() {
  $('#shop-eyebrow').textContent = 'Search';
  $('#shop-title').innerHTML = 'Search <span class="script">results</span>';
  $('#shop-lede').textContent = '';
  document.title = 'Search · Bookworm';
  $$chips(null);
  const found = search(query);
  const custom = cat.designs.find(d => d.is_custom && d.available);
  $('#shop').innerHTML = found.length
    ? `<p class="muted q-count">${found.length} bookmark${found.length === 1 ? '' : 's'} found</p>
       <div class="grid">${found.map(d => productCard(d, cat, { add: cat.settings.store_open })).join('')}</div>`
    : `<div class="empty" style="padding-top:12px"><img src="${WORM}" alt="">
        <h2>No luck.</h2>
        <p>Nothing matches <b>“${esc(query)}”</b>.<br>Try another title or author, or ask us for a custom one.</p>
        <div class="hero-cta" style="justify-content:center"><button class="btn alt" type="button" data-clear>Clear search</button>
        ${custom ? `<a class="btn" href="product.html?id=${encodeURIComponent(custom.id)}">Make it custom</a>` : ''}</div></div>`;
}
function $$chips(active) {
  const chips = [['all', 'All'], ...cat.categories.map(c => [c.id, c.name, rp(c.price)]), ['bundles', 'Bundles', 'save']];
  $('#chips').innerHTML = chips.map(([id, name, small]) =>
    `<button class="chip" type="button" data-f="${esc(id)}" aria-pressed="${active === id}">${esc(name)}${small ? `<small>${esc(small)}</small>` : ''}</button>`).join('');
}

function render() {
  if (query) { renderSearch(); return; }
  if (!HEAD[filter]) filter = 'all';
  const [eyebrow, title, lede] = HEAD[filter];
  $('#shop-eyebrow').textContent = eyebrow;
  $('#shop-title').innerHTML = title;
  $('#shop-lede').innerHTML = lede;
  document.title = (filter === 'all' ? 'Shop' : filter === 'bundles' ? 'Bundles' : idx.category[filter].name + ' bookmarks') + ' · Bookworm';

  $$chips(filter);

  const grid = id => `<div class="grid">${cat.designs.filter(d => d.category === id).map(d => productCard(d, cat, { add: cat.settings.store_open })).join('')}</div>`;   // closed: look, don't add
  const bundles = `<div class="bundles">${cat.bundles.filter(b => b.available).map(b => bundleCard(b, cat, x => bundleRegular(x, idx))).join('')}</div>`;
  if (filter === 'all') {
    $('#shop').innerHTML = cat.categories.map(c => `
      <section style="margin-bottom:56px">
        <div class="sec-head"><div><h2 style="font-size:34px">${esc(c.name)} <span class="muted" style="font-size:22px;font-weight:700">${rp(c.price)}</span></h2><p>${esc(c.blurb || '')}</p></div></div>
        ${grid(c.id)}
      </section>`).join('') + `
      <section><div class="sec-head"><div><h2 style="font-size:34px">Bundles</h2><p>Pick the designs, pay less.</p></div></div>${bundles}</section>`;
  } else if (filter === 'bundles') {
    $('#shop').innerHTML = bundles + `<p class="muted small" style="margin-top:22px">Want just one? Singles are always available at the regular price.</p>`;
  } else {
    $('#shop').innerHTML = grid(filter) + `
      <a class="save-note patch pink" href="shop.html?c=bundles" style="margin-top:36px;text-decoration:none">
        <p><b>Buying two?</b> A bundle saves you up to ${rp(Math.max(...cat.bundles.map(b => bundleRegular(b, idx) - b.price)))}.</p><span class="btn sm">See bundles</span></a>`;
  }
}
render();

const syncUrl = () => history.replaceState(null, '', query ? `shop.html?q=${encodeURIComponent(query)}` : filter === 'all' ? 'shop.html' : `shop.html?c=${filter}`);
$('#q').addEventListener('input', e => {
  query = e.target.value.trim();
  syncUrl(); render();
});

document.addEventListener('click', e => {
  if (e.target.closest('[data-clear]')) { query = ''; $('#q').value = ''; syncUrl(); render(); $('#q').focus(); return; }
  const f = e.target.closest('[data-f]');
  if (f) {
    query = ''; $('#q').value = '';
    filter = f.dataset.f;
    history.replaceState(null, '', filter === 'all' ? 'shop.html' : `shop.html?c=${filter}`);
    renderChrome(filter === 'bundles' ? 'bundles' : 'shop', cat.settings);
    render();
    return;
  }
  const z = e.target.closest('[data-zoom]');
  if (z) { const d = idx.design[z.dataset.zoom]; lightbox(d.images, 0, d.title, d.category); return; }
  const a = e.target.closest('[data-add]');
  if (a) {
    const d = idx.design[a.dataset.add];
    addSingle(d.id, 1);
    toast(`<b>${esc(d.title)}</b> added · ${rp(idx.category[d.category].price)}${rollNote(1)}`, { img: thumbOf(d), action: { href: 'cart.html', label: 'View cart' } });
  }
});
