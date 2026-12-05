import { loadCatalog } from '../api.js?v=202612051438';
import { addSingle } from '../cart.js?v=202612051438';
import { indexCatalog, bundleRegular } from '../pricing.js?v=202612051438';
import { $, esc, rp, renderChrome, productCard, bundleCard, lightbox, toast, thumbOf, lines2br } from '../ui.js?v=202612051438';
import { SEED } from '../seed.js?v=202612051438';

renderChrome('home', SEED.settings);
drawBoard();
addEventListener('resize', debounce(drawBoard, 150));

const cat = await loadCatalog().catch(() => SEED);
const idx = indexCatalog(cat);
const s = cat.settings;
const ann = document.getElementById('announce'); if (ann) ann.textContent = s.announcement || '';

$('#hero-meta').innerHTML = [
  `<span class="pill pink">${esc(s.pickup_label)}${s.pickup_detail ? ' · ' + esc(s.pickup_detail) : ''}</span>`,
  s.delivery_enabled ? `<span class="pill">${esc(s.delivery_label)}</span>` : '',
  s.store_open ? '' : `<span class="pill cream">${s.preorder_over ? 'Pre-order closed · next drop soon' : 'Orders closed for now'}</span>`,
].join('');

const live = cat.designs.filter(d => !d.is_custom);
const pick = (c, n) => live.filter(d => d.category === c).slice(0, n);
// The two bookmarks fanned out on each type's card (the second one sits in front).
// Magnetic: Anne of Green Gables' house side behind, Cantik Itu Luka's white side in front.
const FAN = { mag: [['anne-of-green-gables', '-b'], ['cantik-itu-luka', '-a']] };
const sideOf = (d, side) => d.images.find(src => new RegExp(side + '\\.\\w+(\\?.*)?$').test(src));
function fanPics(c) {
  const chosen = (FAN[c.id] || []).map(([id, side]) => idx.design[id] && (sideOf(idx.design[id], side) || thumbOf(idx.design[id]))).filter(Boolean);
  if (chosen.length === 2) return chosen;
  return pick(c.id, 2).map(d => (c.id === 'mag' && sideOf(d, '-a')) || thumbOf(d));
}
$('#formats').innerHTML = cat.categories.map(c => `
  <a class="format patch ${c.id === 'clip' ? 'green' : 'pink'} ${esc(c.id)}" href="shop.html?c=${encodeURIComponent(c.id)}">
    <div>
      <h3>${esc(c.name)}</h3>
      <div class="price">${rp(c.price)}</div>
      <p>${esc(c.blurb || '')}</p>
      <span class="go">${live.filter(d => d.category === c.id).length} designs →</span>
    </div>
    <div class="fan">${fanPics(c).map(src => `<img src="${esc(src)}" alt="" loading="lazy">`).join('')}</div>
  </a>`).join('');

$('#featured').innerHTML = live.map(d => productCard(d, cat, { add: s.store_open })).join('');   // closed: look, don't add
$('#bundle-list').innerHTML = cat.bundles.filter(b => b.available).map(b => bundleCard(b, cat, x => bundleRegular(x, idx))).join('');
$('#about-text').innerHTML = lines2br(s.about || '');
$('#step4').innerHTML = `${esc(s.pickup_label)}${s.pickup_detail ? ' (' + esc(s.pickup_detail) + ')' : ''}${s.delivery_enabled ? ',<br>or delivered around UB.' : '.'}`;
if (s.instagram) { const a = $('#ig-link'); a.href = `https://instagram.com/${encodeURIComponent(s.instagram)}`; a.textContent = '@' + s.instagram; }
renderChrome('home', s);

document.addEventListener('click', e => {
  const z = e.target.closest('[data-zoom]');
  if (z) { const d = idx.design[z.dataset.zoom]; lightbox(d.images, 0, d.title, d.category); return; }
  const a = e.target.closest('[data-add]');
  if (a) {
    const d = idx.design[a.dataset.add];
    addSingle(d.id, 1);
    toast(`<b>${esc(d.title)}</b> added · ${rp(idx.category[d.category].price)}`, { img: thumbOf(d), action: { href: 'cart.html', label: 'View cart' } });
  }
});

function drawBoard() {
  const board = document.getElementById('board');
  const hero = board.parentElement;
  const w = hero.clientWidth;
  if (!w || !hero.clientHeight) return;   // not laid out yet (hidden tab) — the resize handler draws it later
  const cols = w >= 1100 ? 8 : w >= 720 ? 6 : 4;
  const sq = w / cols;
  const rows = Math.ceil(hero.clientHeight / sq) + 1;
  // Each row is a [light, dark] pair; (c + r) % 2 then gives a true checkerboard (no two neighbours alike).
  const palette = [['blush', 'rose'], ['cream', 'sage'], ['blush', 'clay'], ['cream', 'rose'], ['blush', 'sage']];
  board.style.setProperty('--cols', cols);
  board.style.setProperty('--sq', sq + 'px');
  let html = '';
  for (let r = 0; r < rows; r++) {
    const fromBottom = rows - 1 - r;
    for (let c = 0; c < cols; c++) {
      const n = fromBottom * cols + (fromBottom % 2 === 0 ? c + 1 : cols - c);
      const color = palette[r % palette.length][(c + r) % 2];
      html += `<div class="sq c-${color}${color === 'sage' ? ' grassy' : ''}"><b>${n}</b></div>`;
    }
  }
  board.innerHTML = html;
}
function debounce(fn, ms) { let t; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; }
