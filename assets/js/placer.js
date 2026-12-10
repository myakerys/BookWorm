// "Place it on the bookmark": the customer puts their own picture on an empty bookmark,
// moves it, resizes it and turns it, and can add a note ("leave out the text at the bottom").
// Magnetic bookmarks have a front and a back: the back uses the same picture unless they choose another one.
// We keep where they put it, plus a picture of the result, so the shop sees exactly what they meant.
import { esc, sheet } from './ui.js?v=202612101731';
import { putFile, getFile, checkDesignFile, DESIGN_ACCEPT } from './files.js?v=202612101731';

// Shapes in the proportions of the real bookmarks (the same as the product photos).
// Magnetic: one side, with the cut-in corners. Clip-on: cut around the picture, so this is the most room it has.
const SHAPES = {
  mag: { w: 300, h: 585, d: notched(300, 585, 26), dashed: false },
  clip: { w: 280, h: 608, d: rounded(280, 608, 34), dashed: true },
};
function notched(w, h, r) {
  return `M${r} 0H${w - r}A${r} ${r} 0 0 0 ${w} ${r}V${h - r}A${r} ${r} 0 0 0 ${w - r} ${h}H${r}A${r} ${r} 0 0 0 0 ${h - r}V${r}A${r} ${r} 0 0 0 ${r} 0Z`;
}
function rounded(w, h, r) {
  return `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
}
const TIPS = {
  front: 'Magnetic bookmarks have a front and a back. Anything outside the line gets cut off.',
  back: 'The back uses the same picture as the front, unless you choose a different one.',
  backOwn: 'The back has its own picture.',
  clip: 'Clip-ons are cut around the shape of your picture. They’re 12 cm tall, and the width follows your picture.',
};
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
    if (big <= lim) return { src: img, nw, nh, url };
    const c = document.createElement('canvas');
    c.width = Math.round(nw * lim / big); c.height = Math.round(nh * lim / big);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    return { src: c, nw, nh, url: null };
  } catch { URL.revokeObjectURL(url); return null; }
}

// Draws the bookmark with the picture on it. ctx is set up so 1 unit = 1 unit of the shape, (0,0) its top-left corner.
function paint(ctx, pic, st, shape, lw) {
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
async function renderPreview(cells, shape, note) {
  const K = 2, m = 50, n = cells.length;
  const W = (shape.w * n + m * (n + 1)) * K;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = `600 ${15 * K}px "Bricolage Grotesque", system-ui, sans-serif`;
  const lines = note ? wrapText(ctx, 'Note: ' + note, W - m * K) : [];
  c.width = W; c.height = (shape.h + m * 2) * K + (lines.length ? lines.length * 21 * K + 14 * K : 0) + 26 * K;
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, c.width, c.height);
  cells.forEach((cell, i) => {
    const left = m + i * (shape.w + m);
    ctx.save(); ctx.scale(K, K); ctx.translate(left, m);
    ctx.beginPath(); ctx.rect(-m / 2, -m, shape.w + m, shape.h + m * 2); ctx.clip();   // each side keeps to its own space
    paint(ctx, cell.pic, cell.st, shape, 2);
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
      let k = 1, ox = 0, oy = 0, raf = 0;

      // the tabs, tip and back choices for what's on screen
      const chrome = () => {
        const onBack = side === 'back' && two();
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
        const pad = 22;
        k = Math.min((r.width - pad * 2) / shape.w, (r.height - pad * 2) / shape.h);
        ox = (r.width - shape.w * k) / 2; oy = (r.height - shape.h * k) / 2;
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
          paint(ctx, o.pic, o.st, shape, 2 / k);
          ctx.restore();
          range.value = Math.round(Math.log2(o.st.s / fitScale('fit')) * 50);
          warn.hidden = shape.w / o.st.s >= 200;   // fewer than ~200 pixels across the 3 cm width
        });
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
        reset('fit', S.back); chrome(); draw();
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
          err.hidden = true; chrome(); draw(); return;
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
            : [{ pic: S.front.pic, st: S.front.st, label: 'Clip-on' }];
          const preview = await renderPreview(cells, shape, text);
          done = true; close();
          const placeOut = norm(S.front);
          if (two()) placeOut.back = norm(S.back);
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
