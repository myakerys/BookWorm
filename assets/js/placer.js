// "Place it on the bookmark": the customer puts their own picture on an empty bookmark,
// moves it, resizes it and turns it, and can add a note ("leave out the text at the bottom").
// Magnetic bookmarks have a front and a back: the back uses the same picture unless they choose another one.
// We keep where they put it, plus a picture of the result, so the shop sees exactly what they meant.
import { esc, sheet } from './ui.js?v=202612110924';
import { putFile, getFile, checkDesignFile, DESIGN_ACCEPT } from './files.js?v=202612110924';

// Shapes in the proportions of the real bookmarks (the same as the product photos).
// Magnetic: one side, with the cut-in corners. Clip-on: cut around the picture, so this is the most room it has.
// cw / ch: real size in cm. Magnetic: each side is 3 × 6 cm (12 × 3 open). Clip-on: the template is 12 cm tall.
const SHAPES = {
  mag: { w: 300, h: 585, d: notched(300, 585, 26), dashed: false, cw: 3, ch: 6 },
  clip: { w: 280, h: 608, d: rounded(280, 608, 34), dashed: true, cw: 280 * 12 / 608, ch: 12 },
};
function notched(w, h, r) {
  return `M${r} 0H${w - r}A${r} ${r} 0 0 0 ${w} ${r}V${h - r}A${r} ${r} 0 0 0 ${w - r} ${h}H${r}A${r} ${r} 0 0 0 0 ${h - r}V${r}A${r} ${r} 0 0 0 ${r} 0Z`;
}
function rounded(w, h, r) {
  return `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
}
const TIPS = {
  front: 'Magnetic bookmarks have a front and a back, each 3 cm wide and 6 cm tall. Anything outside the line gets cut off.',
  back: 'The back uses the same picture as the front, unless you choose a different one.',
  backOwn: 'The back has its own picture.',
  clip: 'Clip-ons are cut around the shape of your picture, so the size depends on how you place it. Up to 12 cm tall and 5.5 cm wide.',
};
const cmTxt = n => (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '');

// The part of the picture that isn't see-through, as shares of its width / height (a round PNG is cut around the circle, not its square).
function solidBox(src, nw, nh) {
  const all = { x0: 0, y0: 0, x1: 1, y1: 1 };
  try {
    const sc = Math.min(1, 300 / Math.max(nw, nh)), w = Math.max(1, Math.round(nw * sc)), h = Math.max(1, Math.round(nh * sc));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, w, h);
    const a = g.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (a[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    return x1 < 0 ? all : { x0: x0 / w, y0: y0 / h, x1: (x1 + 1) / w, y1: (y1 + 1) / h };
  } catch { return all; }
}

// Border colour for a magnetic bookmark, taken from the picture(s): the most common colour that isn't near-white, a bit darker so the line shows.
function borderColour(pics) {
  const acc = new Map();
  try {
    for (const p of pics) {
      const sc = 64 / Math.max(p.nw, p.nh), w = Math.max(1, Math.round(p.nw * sc)), h = Math.max(1, Math.round(p.nh * sc));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(p.src, 0, 0, w, h);
      const a = g.getImageData(0, 0, w, h).data;
      for (let i = 0; i < a.length; i += 4) {
        if (a[i + 3] < 128) continue;
        const k = (a[i] >> 5) << 6 | (a[i + 1] >> 5) << 3 | (a[i + 2] >> 5);
        const e = acc.get(k) || [0, 0, 0, 0]; e[0] += a[i]; e[1] += a[i + 1]; e[2] += a[i + 2]; e[3]++; acc.set(k, e);
      }
    }
  } catch { /* falls back below */ }
  const cols = [...acc.values()].sort((x, y) => y[3] - x[3]).map(([r, g, b, n]) => [r / n, g / n, b / n]);
  const lum = ([r, g, b]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const pick = cols.find(c => lum(c) < 0.82) || cols[0];
  if (!pick) return INK;
  const f = lum(pick) > 0.45 ? 0.72 : 1;
  return '#' + pick.map(v => Math.round(v * f).toString(16).padStart(2, '0')).join('');
}
const BORDER_NAME = { thin: 'thin line', double: 'double line' };
// The border line(s), inside the magnetic shape. kind: 'thin' | 'double'.
function drawBorder(ctx, shape, kind, colour) {
  const line = (i, w) => { ctx.save(); ctx.translate(i, i); ctx.lineWidth = w; ctx.stroke(new Path2D(notched(shape.w - i * 2, shape.h - i * 2, 26 + i * 0.6))); ctx.restore(); };
  ctx.save(); ctx.strokeStyle = colour; ctx.setLineDash([]);
  if (kind === 'thin') line(14, 4);
  if (kind === 'double') { line(12, 5); line(24, 2); }
  ctx.restore();
}

// What a clip-on gets cut to: the solid part of the picture, kept inside the template. In template units, or null if nothing's on it.
function cutBox(o, shape) {
  const { pic, st } = o, b = pic.box, a = st.r * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), xs = [], ys = [];
  for (const fx of [b.x0, b.x1]) for (const fy of [b.y0, b.y1]) {
    const u = (fx - 0.5) * pic.nw * st.s, v = (fy - 0.5) * pic.nh * st.s;
    xs.push(st.x + u * c - v * s); ys.push(st.y + u * s + v * c);
  }
  const x0 = Math.max(0, Math.min(...xs)), x1 = Math.min(shape.w, Math.max(...xs));
  const y0 = Math.max(0, Math.min(...ys)), y1 = Math.min(shape.h, Math.max(...ys));
  return x1 - x0 > 1 && y1 - y0 > 1 ? { x0, y0, x1, y1 } : null;
}
const sizeTxt = (bx, shape) => `about ${cmTxt((bx.x1 - bx.x0) * shape.cw / shape.w)} cm wide × ${cmTxt((bx.y1 - bx.y0) * shape.ch / shape.h)} cm tall`;
const INK = '#4a1d24', ROSE = '#b4506a', PAPER = '#fbf6ef';
const ROT = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>';

// Which files can be shown here (PDFs, and HEIC outside Safari, can't: those are printed as sent).
export const canPlace = f => !!f && (/^image\/(png|jpe?g|webp|gif|hei[cf])$/i.test(f.type || '') || /\.(png|jpe?g|webp|hei[cf])$/i.test(f.name || ''));

async function loadImage(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const nw = img.naturalWidth, nh = img.naturalHeight;
    if (!nw || !nh) return null;
    // very big photos are drawn from a smaller copy, so moving them stays smooth
    const big = Math.max(nw, nh), lim = 2400;
    if (big <= lim) return { src: img, nw, nh, url, box: solidBox(img, nw, nh) };
    const c = document.createElement('canvas');
    c.width = Math.round(nw * lim / big); c.height = Math.round(nh * lim / big);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    return { src: c, nw, nh, url: null, box: solidBox(c, c.width, c.height) };
  } catch { URL.revokeObjectURL(url); return null; }
}

// Draws the bookmark with the picture on it. ctx is set up so 1 unit = 1 unit of the shape, (0,0) its top-left corner.
function paint(ctx, pic, st, shape, lw, border = null) {
  const path = new Path2D(shape.d);
  const drawPic = () => {
    ctx.save();
    ctx.translate(st.x, st.y); ctx.rotate(st.r * Math.PI / 180);
    const iw = pic.nw * st.s, ih = pic.nh * st.s;
    ctx.drawImage(pic.src, -iw / 2, -ih / 2, iw, ih);
    ctx.restore();
  };
  ctx.fillStyle = '#fff'; ctx.fill(path);
  ctx.globalAlpha = 0.28; drawPic(); ctx.globalAlpha = 1;          // what falls outside, faint
  ctx.save(); ctx.clip(path); ctx.fillStyle = '#fff'; ctx.fill(path); drawPic(); ctx.restore();
  if (border) drawBorder(ctx, shape, border.kind, border.colour);
  ctx.lineWidth = lw; ctx.strokeStyle = shape.dashed ? ROSE : INK;
  ctx.setLineDash(shape.dashed ? [lw * 4, lw * 3] : []);
  ctx.stroke(path); ctx.setLineDash([]);
}

const wrapText = (ctx, text, max) => {
  const out = [];
  for (const para of text.split(/\n+/)) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const t = line ? line + ' ' + word : word;
      if (ctx.measureText(t).width > max && line) { out.push(line); line = word; } else line = t;
    }
    if (line) out.push(line);
  }
  return out.slice(0, 8);
};

// The picture the shop gets: the bookmark (both sides for magnetic) with the design where the customer put it, and their note under it.
async function renderPreview(cells, shape, note, border = null) {
  const K = 2, m = 50, n = cells.length;
  const W = (shape.w * n + m * (n + 1)) * K;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = `600 ${15 * K}px "Bricolage Grotesque", system-ui, sans-serif`;
  const lines = [...(border ? [`Border: ${BORDER_NAME[border.kind]}, colour ${border.colour} (picked from the picture)`] : []),
    ...(note ? wrapText(ctx, 'Note: ' + note, W - m * K) : [])];
  c.width = W; c.height = (shape.h + m * 2) * K + (lines.length ? lines.length * 21 * K + 14 * K : 0) + 26 * K;
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, c.width, c.height);
  cells.forEach((cell, i) => {
    const left = m + i * (shape.w + m);
    ctx.save(); ctx.scale(K, K); ctx.translate(left, m);
    ctx.beginPath(); ctx.rect(-m / 2, -m, shape.w + m, shape.h + m * 2); ctx.clip();   // each side keeps to its own space
    paint(ctx, cell.pic, cell.st, shape, 2, border);
    ctx.restore();
    ctx.fillStyle = INK; ctx.textAlign = 'center';
    ctx.font = `700 ${13 * K}px "Bricolage Grotesque", system-ui, sans-serif`;
    ctx.fillText(cell.label, (left + shape.w / 2) * K, (shape.h + m * 2 - 14) * K);
  });
  ctx.fillStyle = INK; ctx.textAlign = 'left';
  ctx.font = `600 ${15 * K}px "Bricolage Grotesque", system-ui, sans-serif`;
  lines.forEach((l, i) => ctx.fillText(l, (m / 2) * K, (shape.h + m * 2 + 14 + i * 21) * K));
  return new Promise(res => c.toBlob(res, 'image/jpeg', 0.88));
}

/* Opens the editor. Resolves with { place, preview, note, category, backFile, backName } when saved,
   null when closed, false if the file can't be shown here.
   place = { x, y, s, r, back? }: the picture's centre (share of the bookmark's width / height), its width (in bookmark widths),
   its turn in degrees; back = the same for the back of a magnetic bookmark. backFile: the back's own picture, if they chose one. */
export async function placeDesign(blob, { category = 'mag', place = null, note = '', choose = false, backBlob = null, backName = '' } = {}) {
  const front = await loadImage(blob);
  if (!front) return false;
  const backPic = backBlob ? await loadImage(backBlob) : null;
  return new Promise(resolve => {
    let done = false, cat = SHAPES[category] ? category : 'mag', shape = SHAPES[cat], side = 'front';
    const S = {
      front: { pic: front, st: { x: 0, y: 0, s: 1, r: 0 } },
      // linked: the back simply copies the front until they change the back itself
      back: { pic: backPic || front, st: { x: 0, y: 0, s: 1, r: 0 }, own: !!backPic, blob: backPic ? backBlob : null, name: backName, linked: !backPic },
    };
    const two = () => cat === 'mag';
    const cur = () => (side === 'back' && two() ? S.back : S.front);
    const fitScale = (mode, o = cur()) => {
      const r = o.st.r, rw = r % 180 ? o.pic.nh : o.pic.nw, rh = r % 180 ? o.pic.nw : o.pic.nh;
      return (mode === 'fill' ? Math.max : Math.min)(shape.w / rw, shape.h / rh);
    };
    const reset = (mode, o = cur()) => { o.st.s = fitScale(mode, o); o.st.x = shape.w / 2; o.st.y = shape.h / 2; };
    const restore = (o, p) => {
      if (p && Number.isFinite(p.s)) { o.st.r = ((p.r || 0) % 360 + 360) % 360; o.st.x = p.x * shape.w; o.st.y = p.y * shape.h; o.st.s = p.s * shape.w / o.pic.nw; }
      else reset('fit', o);
    };
    restore(S.front, place);
    if (place?.back) { S.back.linked = false; restore(S.back, place.back); } else if (backPic) reset('fit', S.back);
    const sync = () => { if (S.back.linked) Object.assign(S.back.st, S.front.st); };
    // about to change the side on screen: the back stops copying the front from here on
    const touch = () => { if (side === 'back' && two()) { sync(); S.back.linked = false; } };
    const norm = o => ({ x: +(o.st.x / shape.w).toFixed(4), y: +(o.st.y / shape.h).toFixed(4), s: +(o.st.s * o.pic.nw / shape.w).toFixed(4), r: o.st.r });
    // magnetic only: no border, a thin line or a double line, the same on both sides; its colour comes from the picture(s)
    let border = ['thin', 'double'].includes(place?.border?.kind) ? place.border.kind : 'none';
    const colourOf = () => borderColour(S.back.own ? [S.front.pic, S.back.pic] : [S.front.pic]);
    let colour = colourOf();
    const bd = () => (two() && border !== 'none' ? { kind: border, colour } : null);

    const html = `
      ${choose ? `<div class="pl-shape" role="group" aria-label="Which bookmark">
        <button type="button" class="btn sm ${cat === 'clip' ? '' : 'alt'}" data-shape="clip" aria-pressed="${cat === 'clip'}">Clip-on</button>
        <button type="button" class="btn sm ${cat === 'mag' ? '' : 'alt'}" data-shape="mag" aria-pressed="${cat === 'mag'}">Magnetic</button></div>` : ''}
      <div class="pl-sides" role="group" aria-label="Side" ${two() ? '' : 'hidden'}>
        <button type="button" data-side="front" aria-pressed="true">Front</button>
        <button type="button" data-side="back" aria-pressed="false">Back</button></div>
      <p class="small pl-tip" id="pl-tip"></p>
      <div class="pl-back" hidden>
        <button type="button" class="btn sm" data-back="same">Same picture</button>
        <label class="btn sm alt" data-back="own">Different picture<input type="file" class="sr" accept="${DESIGN_ACCEPT}" data-backfile></label>
        <span class="err pl-err" hidden></span>
      </div>
      <div class="pl-stage"><canvas role="img" aria-label="Your design on the bookmark. Drag to move it, pinch to resize."></canvas></div>
      <p class="pl-dim" hidden></p>
      <p class="small muted pl-small" hidden>Round pictures come out smaller, since we cut around them. For the full 12 cm, use a tall picture or one with a background.</p>
      <p class="small muted pl-how">Drag to move. Pinch or use the slider to resize.</p>
      <div class="pl-tools">
        <label class="pl-size"><span>Size</span><input type="range" min="-100" max="160" step="1" aria-label="Size"></label>
        <div class="pl-btns">
          <button type="button" class="btn sm alt" data-act="rot">${ROT} Turn</button>
          <button type="button" class="btn sm alt" data-act="fit">Fit inside</button>
          <button type="button" class="btn sm alt" data-act="fill">Fill</button>
          <button type="button" class="btn sm alt" data-act="mid">Centre</button>
        </div>
      </div>
      <div class="pl-border" role="group" aria-label="Border">
        <span>Border</span>
        <button type="button" class="btn sm" data-border="none">No border</button>
        <button type="button" class="btn sm alt" data-border="thin">Thin line</button>
        <button type="button" class="btn sm alt" data-border="double">Double line</button>
      </div>
      <p class="small muted pl-border-tip">Same border on the front and back. We match its colour to your picture.</p>
      <p class="pl-warn" hidden>This picture is quite small for this size, so it may print a little blurry. A bigger file will look sharper.</p>
      <label class="field pl-note"><span>Anything we should know? <em>(optional)</em></span>
        <textarea maxlength="500" placeholder="e.g. Leave out the text at the bottom, don’t crop the corners">${esc(note || '')}</textarea></label>
      <div class="pl-foot">
        <button class="btn" type="button" data-act="save">Save</button>
        <button class="btn alt" type="button" data-close>Cancel</button>
      </div>`;

    const close = sheet('Place it on the bookmark', html, body => {
      body.closest('.sheet').classList.add('placer');
      const cv = body.querySelector('canvas'), ctx = cv.getContext('2d');
      const range = body.querySelector('input[type=range]');
      const warn = body.querySelector('.pl-warn'), err = body.querySelector('.pl-err');
      const dim = body.querySelector('.pl-dim'), small = body.querySelector('.pl-small');
      let k = 1, ox = 0, oy = 0, raf = 0;

      // the tabs, tip and back choices for what's on screen
      const chrome = () => {
        const onBack = side === 'back' && two();
        body.querySelector('.pl-border').hidden = body.querySelector('.pl-border-tip').hidden = !two();
        body.querySelectorAll('[data-border]').forEach(b => { const on = b.dataset.border === border; b.classList.toggle('alt', !on); b.setAttribute('aria-pressed', on); });
        body.querySelector('.pl-sides').hidden = !two();
        body.querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', b.dataset.side === (onBack ? 'back' : 'front')));
        body.querySelector('#pl-tip').textContent = !two() ? TIPS.clip : onBack ? (S.back.own ? TIPS.backOwn : TIPS.back) : TIPS.front;
        body.querySelector('.pl-back').hidden = !onBack;
        body.querySelector('[data-back="same"]').classList.toggle('alt', S.back.own);
        body.querySelector('[data-back="own"]').classList.toggle('alt', !S.back.own);
        body.querySelector('[data-back="own"]').firstChild.textContent = S.back.own ? 'Change picture' : 'Different picture';
      };
      const layout = () => {
        const r = cv.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
        cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
        const pad = 22, pl = 36, pb = 30;   // room for the rulers on the left and underneath
        k = Math.min((r.width - pl - pad) / shape.w, (r.height - pad - pb) / shape.h);
        ox = pl + (r.width - pl - pad - shape.w * k) / 2; oy = pad + (r.height - pad - pb - shape.h * k) / 2;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw();
      };
      const draw = () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          sync();
          const r = cv.getBoundingClientRect(), o = cur();
          ctx.clearRect(0, 0, r.width, r.height);
          ctx.save(); ctx.translate(ox, oy); ctx.scale(k, k);
          paint(ctx, o.pic, o.st, shape, 2 / k, bd());
          const bx = cutBox(o, shape);
          // clip-ons are cut around the picture, so show that cut; a magnetic one is always the full shape
          if (bx && !two()) { ctx.strokeStyle = INK; ctx.lineWidth = 1.5 / k; ctx.strokeRect(bx.x0, bx.y0, bx.x1 - bx.x0, bx.y1 - bx.y0); }
          ctx.restore();
          ruler();
          dim.hidden = false;
          dim.textContent = !bx ? 'Move your picture onto the bookmark.' : `${two() ? 'Picture size' : 'Printed size'}: ${sizeTxt(bx, shape)}`;
          small.hidden = two() || !bx || (bx.y1 - bx.y0) * shape.ch / shape.h >= 9;
          range.value = Math.round(Math.log2(o.st.s / fitScale('fit')) * 50);
          warn.hidden = shape.w / o.st.s >= 200;   // fewer than ~200 pixels across the 3 cm width
        });
      };
      // cm rulers: height on the left, width underneath. Magnetic (6 cm) gets half-cm marks, clip-on (12 cm) a number every 2 cm.
      const ruler = () => {
        const uy = shape.h * k / shape.ch, ux = shape.w * k / shape.cw, lx = ox - 8, by = oy + shape.h * k + 8, big = shape.ch > 8;
        ctx.save();
        ctx.strokeStyle = ctx.fillStyle = 'rgba(74,29,36,.6)'; ctx.lineWidth = 1;
        ctx.font = '600 9px "Bricolage Grotesque", system-ui, sans-serif';
        ctx.beginPath();
        ctx.moveTo(lx, oy); ctx.lineTo(lx, oy + shape.h * k);
        ctx.moveTo(ox, by); ctx.lineTo(ox + shape.w * k, by);
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        const step = big ? 1 : 0.5;
        for (let i = 0; i <= shape.ch + 1e-6; i += step) {
          const y = oy + i * uy, label = big ? i % 2 === 0 : Number.isInteger(i);
          ctx.moveTo(lx, y); ctx.lineTo(lx - (label ? 6 : 3), y);
          if (label) ctx.fillText(String(i), lx - 8, y);
        }
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        for (let i = 0; i * ux <= shape.w * k + 0.5; i += step) {
          const x = ox + i * ux, whole = Number.isInteger(i);
          ctx.moveTo(x, by); ctx.lineTo(x, by + (whole ? 4 : 2));
          if (whole) ctx.fillText(String(i), x, by + 6);
        }
        ctx.textAlign = 'right'; ctx.fillText('cm', lx - 2, by + 6);
        ctx.stroke(); ctx.restore();
      };
      const clampS = () => { const st = cur().st, f = fitScale('fit'); st.s = Math.min(f * 10, Math.max(f / 6, st.s)); };
      const zoomAt = (ratio, px, py) => {   // px, py: point on the canvas (css px) that stays put
        const st = cur().st, mx = (px - ox) / k, my = (py - oy) / k;
        const before = st.s; st.s *= ratio; clampS(); const real = st.s / before;
        st.x = mx + (st.x - mx) * real; st.y = my + (st.y - my) * real;
      };

      // dragging and pinching
      const pts = new Map();
      let last = null;
      const pinch = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
      const local = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      cv.addEventListener('pointerdown', e => {
        try { cv.setPointerCapture(e.pointerId); } catch { /* keeps working without it */ }
        pts.set(e.pointerId, local(e));
        last = pts.size === 2 ? pinch() : null;
      });
      cv.addEventListener('pointermove', e => {
        if (!pts.has(e.pointerId)) return;
        touch();
        const st = cur().st, prev = pts.get(e.pointerId), now = local(e);
        pts.set(e.pointerId, now);
        if (pts.size === 1) { st.x += (now.x - prev.x) / k; st.y += (now.y - prev.y) / k; }
        else if (pts.size === 2) {
          const p = pinch();
          if (last && last.d > 0) { zoomAt(p.d / last.d, p.x, p.y); st.x += (p.x - last.x) / k; st.y += (p.y - last.y) / k; }
          last = p;
        }
        st.x = Math.min(shape.w * 1.6, Math.max(-shape.w * 0.6, st.x));
        st.y = Math.min(shape.h * 1.3, Math.max(-shape.h * 0.3, st.y));
        draw();
      });
      const up = e => { pts.delete(e.pointerId); last = pts.size === 2 ? pinch() : null; };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('wheel', e => { e.preventDefault(); touch(); const p = local(e); zoomAt(Math.exp(-e.deltaY * 0.0015), p.x, p.y); draw(); }, { passive: false });
      cv.tabIndex = 0;
      cv.addEventListener('keydown', e => {
        const st = cur().st, step = e.shiftKey ? 10 : 2, mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
        if (mv) { e.preventDefault(); touch(); st.x += mv[0]; st.y += mv[1]; draw(); }
        else if (e.key === '+' || e.key === '=') { touch(); zoomAt(1.06, ox + st.x * k, oy + st.y * k); draw(); }
        else if (e.key === '-') { touch(); zoomAt(1 / 1.06, ox + st.x * k, oy + st.y * k); draw(); }
      });
      range.addEventListener('input', () => { touch(); cur().st.s = fitScale('fit') * 2 ** (range.value / 50); clampS(); draw(); });

      // the back's own picture
      body.querySelector('[data-backfile]').addEventListener('change', async e => {
        const f = e.target.files[0]; e.target.value = '';
        if (!f) return;
        const bad = checkDesignFile(f);
        const pic = !bad && await loadImage(f);
        err.hidden = !!pic;
        if (!pic) { err.textContent = bad || 'This file can’t be shown here. Use a PNG or JPG for the back, or send it to us on WhatsApp.'; return; }
        if (S.back.own && S.back.pic.url) URL.revokeObjectURL(S.back.pic.url);
        Object.assign(S.back, { pic, own: true, blob: f, name: f.name, linked: false });
        reset('fit', S.back); colour = colourOf(); chrome(); draw();
      });

      body.addEventListener('click', async e => {
        const sh = e.target.closest('[data-shape]');
        if (sh && sh.dataset.shape !== cat) {
          sync();
          const rel = o => ({ x: o.st.x / shape.w, y: o.st.y / shape.h, s: o.st.s / fitScale('fit', o) });
          const rf = rel(S.front), rb = rel(S.back);
          cat = sh.dataset.shape; shape = SHAPES[cat];
          for (const [o, r] of [[S.front, rf], [S.back, rb]]) { o.st.x = r.x * shape.w; o.st.y = r.y * shape.h; o.st.s = r.s * fitScale('fit', o); }
          body.querySelectorAll('[data-shape]').forEach(b => { const on = b.dataset.shape === cat; b.classList.toggle('alt', !on); b.setAttribute('aria-pressed', on); });
          chrome(); layout(); return;
        }
        const sd = e.target.closest('[data-side]');
        if (sd) { sync(); side = sd.dataset.side; err.hidden = true; chrome(); draw(); return; }
        if (e.target.closest('[data-back="same"]')) {
          if (S.back.own && S.back.pic.url) URL.revokeObjectURL(S.back.pic.url);
          Object.assign(S.back, { pic: front, own: false, blob: null, name: '', linked: true });
          colour = colourOf(); err.hidden = true; chrome(); draw(); return;
        }
        const bo = e.target.closest('[data-border]');
        if (bo) { border = bo.dataset.border; chrome(); draw(); return;
        }
        const act = e.target.closest('[data-act]')?.dataset.act;
        if (!act) return;
        if (act !== 'save') touch();
        const st = cur().st;
        if (act === 'rot') { const f = st.s / fitScale('fit'); st.r = (st.r + 90) % 360; st.s = f * fitScale('fit'); }
        if (act === 'fit' || act === 'fill') reset(act);
        if (act === 'mid') { st.x = shape.w / 2; st.y = shape.h / 2; }
        if (act === 'save') {
          const btn = e.target.closest('button'); btn.disabled = true; btn.textContent = 'Saving…';
          sync();
          const text = body.querySelector('textarea').value.trim();
          const cells = two()
            ? [{ pic: S.front.pic, st: S.front.st, label: 'Front' }, { pic: S.back.pic, st: S.back.st, label: S.back.own ? 'Back (its own picture)' : 'Back' }]
            : [{ pic: S.front.pic, st: S.front.st, label: (bx => bx ? `Clip-on · ${sizeTxt(bx, shape)}` : 'Clip-on')(cutBox(S.front, shape)) }];
          const preview = await renderPreview(cells, shape, text, bd());
          done = true; close();
          const placeOut = norm(S.front);
          if (two()) placeOut.back = norm(S.back);
          if (bd()) placeOut.border = bd();
          resolve({ place: placeOut, preview, note: text, category: cat,
            backFile: two() && S.back.own ? S.back.blob : null, backName: two() && S.back.own ? S.back.name : '' });
          return;
        }
        draw();
      });
      chrome();
      const ro = new ResizeObserver(layout); ro.observe(cv);
    });
    const sheetEl = document.querySelector('.sheet.placer');
    const obs = new MutationObserver(() => {
      if (document.contains(sheetEl)) return;
      obs.disconnect();
      for (const p of new Set([front, S.back.pic])) if (p.url) URL.revokeObjectURL(p.url);
      if (!done) resolve(null);
    });
    obs.observe(document.body, { childList: true });
  });
}

// For a design already kept in this browser (cart, bundle): opens the editor on it.
// Resolves with { ref, note } (the file reference with its placement), null when closed, false if it can't be shown.
export async function placeStored(ref, opts = {}) {
  const rec = await getFile(ref.id);
  if (!rec?.blob) return false;
  const back = ref.back ? await getFile(ref.back.id) : null;
  const res = await placeDesign(rec.blob, { ...opts, place: ref.place, backBlob: back?.blob || null, backName: ref.back?.name || '' });
  if (!res) return res;
  return { ref: await withPlacement(ref, res), note: res.note };
}
// The line under an uploaded design in the cart and bundle builder.
export const placeLine = (ref, key) => canPlace(ref)
  ? `<span class="place-line"><span>${ref.prev ? '✓ Placed on the bookmark' : 'Not placed yet'}</span> · <button type="button" class="link" data-place="${esc(key)}">${ref.prev ? 'Change' : 'Place it on the bookmark'}</button></span>`
  : '';
export const UPLOAD_TIP = 'Any shape works. A tall, sharp picture prints best. After you choose it, you can place it on the bookmark.';
export const UPLOAD_TIP_SHORT = 'Any shape works. You can place it on the bookmark next.';

// Keeps the placement picture (and the back's own picture, if any) next to the design file, in this browser until the order is placed.
export async function withPlacement(ref, res) {
  if (!ref || !res) return ref;
  const base = (ref.name || 'design').replace(/\.[^.]+$/, '').slice(0, 80);
  const prev = await putFile(new File([res.preview], `${base} placement.jpg`, { type: 'image/jpeg' }));
  const out = { ...ref, place: res.place, prev };
  delete out.back;
  if (res.backFile) {
    // the same back as before stays as it is; a new one is saved
    out.back = ref.back && res.backFile.size === ref.back.size && (res.backName || '') === ref.back.name
      ? ref.back
      : await putFile(res.backFile instanceof File ? res.backFile : new File([res.backFile], res.backName || `${base} back`, { type: res.backFile.type }));
  }
  return out;
}
