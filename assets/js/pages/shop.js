import { loadCatalog } from '../api.js';
import { addSingle } from '../cart.js';
import { indexCatalog, bundleRegular } from '../pricing.js';
import { $, esc, rp, renderChrome, productCard, bundleCard, lightbox, toast, thumbOf, params, fatal } from '../ui.js';
import { SEED } from '../seed.js';

let filter = params().get('c') || 'all';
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

function render() {
  if (!HEAD[filter]) filter = 'all';
  const [eyebrow, title, lede] = HEAD[filter];
  $('#shop-eyebrow').textContent = eyebrow;
  $('#shop-title').innerHTML = title;
  $('#shop-lede').innerHTML = lede;
  document.title = (filter === 'all' ? 'Shop' : filter === 'bundles' ? 'Bundles' : idx.category[filter].name + ' bookmarks') + ' — Bookworm';

  const chips = [['all', 'All'], ...cat.categories.map(c => [c.id, c.name, rp(c.price)]), ['bundles', 'Bundles', 'save']];
  $('#chips').innerHTML = chips.map(([id, name, small]) =>
    `<button class="chip" type="button" data-f="${esc(id)}" aria-pressed="${filter === id}">${esc(name)}${small ? `<small>${esc(small)}</small>` : ''}</button>`).join('');

  const grid = id => `<div class="grid">${cat.designs.filter(d => d.category === id).map(d => productCard(d, cat)).join('')}</div>`;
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

document.addEventListener('click', e => {
  const f = e.target.closest('[data-f]');
  if (f) {
    filter = f.dataset.f;
    history.replaceState(null, '', filter === 'all' ? 'shop.html' : `shop.html?c=${filter}`);
    renderChrome(filter === 'bundles' ? 'bundles' : 'shop', cat.settings);
    render();
    return;
  }
  const z = e.target.closest('[data-zoom]');
  if (z) { const d = idx.design[z.dataset.zoom]; lightbox(d.images, 0, d.title); return; }
  const a = e.target.closest('[data-add]');
  if (a) {
    const d = idx.design[a.dataset.add];
    addSingle(d.id, 1);
    toast(`<b>${esc(d.title)}</b> added · ${rp(idx.category[d.category].price)}`, { img: thumbOf(d), action: { href: 'cart.html', label: 'View cart' } });
  }
});
