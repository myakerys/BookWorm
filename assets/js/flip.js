// A book you turn with your finger (or mouse), like a reading app: grab the page and drag, and the corner peels back
// and follows the pointer, showing the next page underneath. Let go past the middle (or flick) and it turns over
// softly; let go early and it falls back. Grab the left half to turn back. A tap alone does nothing.
// Arrow keys (and the hidden "Turn the page" button, for the keyboard) turn it with the same soft animation.
//
// How it's drawn: the page is folded along a straight line, the perpendicular bisector between its corner and the
// pointer. The page keeps the part on the spine side of that line (clip-path); the part beyond it is shown as the back
// of the paper (.flap), mirrored across the line. Shading follows the fold (--fa angle, --fs where the fold is).

const poly = pts => pts.length ? `polygon(${pts.map(q => `${q[0].toFixed(1)}px ${q[1].toFixed(1)}px`).join(',')})` : 'polygon(0 0,0 0,0 0)';
// the part of a polygon where f(point) >= 0
function cut(pts, f) {
  const out = [];
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  });
  return out;
}
const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const out = t => 1 - Math.pow(1 - t, 3);

// area: the element the pages are stacked in. leaves: the pages, first on top.
// onChange(i) runs after a turn lands on page i. hint(i) says whether page i shows the little turned-up corner.
// hard: the first leaf is a hardcover. It doesn't curl: a tap (or the arrow key) swings it open in one piece,
// and once open the book doesn't turn back to it.
export function flipBook(area, leaves, { onChange = () => {}, hint = () => false, onTurn = () => {}, hard = false } = {}) {
  const wrap = document.createElement('div'), flap = document.createElement('div');
  wrap.className = 'flap-wrap'; flap.className = 'flap'; wrap.hidden = true; wrap.append(flap); area.append(wrap);
  let cur = 0, busy = false, drag = null, W = 1, H = 1, peekTimer = 0, resting = null;
  leaves.forEach((l, i) => { l.style.zIndex = leaves.length - i; });
  const show = () => leaves.forEach((l, i) => { l.classList.toggle('gone', i < cur); l.inert = i !== cur; });
  const size = () => { W = area.clientWidth; H = area.clientHeight; };

  // keep the page attached at the spine: the corner can't be pulled further than the paper reaches
  function limit(p, cy) {
    p = { x: Math.min(p.x, W - .5), y: cy ? Math.min(p.y, H) : Math.max(p.y, 0) };
    for (const [ax, ay, r] of [[0, cy, W], [0, H - cy, Math.hypot(W, H)]]) {
      const vx = p.x - ax, vy = p.y - ay, d = Math.hypot(vx, vy);
      if (d > r) p = { x: ax + vx * r / d, y: ay + vy * r / d };
    }
    return p;
  }
  // draws leaf l with its corner (bottom if cy = H, top if cy = 0) pulled to point p
  function draw(l, cy, p) {
    p = limit(p, cy);
    const dx = W - p.x, dy = cy - p.y, len = Math.hypot(dx, dy);
    if (len < .5) return flat(l);
    const n = { x: dx / len, y: dy / len }, M = { x: (W + p.x) / 2, y: (cy + p.y) / 2 };
    const side = q => (q[0] - M.x) * n.x + (q[1] - M.y) * n.y;
    const rect = [[0, 0], [W, 0], [W, H], [0, H]];
    const ang = Math.atan2(n.x, -n.y) * 180 / Math.PI;
    const fs = (M.x - W / 2) * n.x + (M.y - H / 2) * n.y + (Math.abs(W * n.x) + Math.abs(H * n.y)) / 2;
    l.classList.add('curl');
    l.style.clipPath = poly(cut(rect, q => -side(q)));
    for (const el of [l, flap]) { el.style.setProperty('--fa', `${ang}deg`); el.style.setProperty('--fs', `${fs}px`); }
    // mirror the folded part across the fold line
    const a = 1 - 2 * n.x * n.x, b = -2 * n.x * n.y, d = 1 - 2 * n.y * n.y;
    flap.style.transform = `matrix(${a},${b},${b},${d},${M.x - (a * M.x + b * M.y)},${M.y - (b * M.x + d * M.y)})`;
    flap.style.clipPath = poly(cut(rect, side));
    flap.dataset.of = l.dataset.leaf || '';
    wrap.hidden = false;
  }
  function flat(l) { l.classList.remove('curl'); l.style.clipPath = ''; wrap.hidden = true; }

  // moves the corner from one point to another; lift raises it in an arc on the way, like a real page
  function animate(l, cy, from, to, ms, ease = inOut, lift = 0, live = () => true) {
    return new Promise(done => {
      const t0 = performance.now();
      const step = now => {
        if (!live()) return done();
        const t = Math.min(1, (now - t0) / ms), e = ease(t), k = Math.sin(Math.PI * e) * lift * (cy ? -1 : 1);
        draw(l, cy, { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e + k });
        if (t < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    });
  }

  // the little turned-up corner on pages you can turn, with a peek now and then to show it moves
  const restPoint = () => ({ x: W - 28, y: H - 24 });
  function rest() {
    clearInterval(peekTimer); resting = null;
    if (busy || drag || cur >= leaves.length - 1 || !hint(cur)) { if (!busy && !drag && leaves[cur]) flat(leaves[cur]); return; }
    size(); resting = leaves[cur]; draw(resting, H, restPoint());
    peekTimer = setInterval(async () => {
      if (busy || drag || resting !== leaves[cur]) return;
      // a little wave: the corner lifts, dips, lifts again and settles
      const l = resting, deep = { x: W - 62, y: H - 48 }, mid = { x: W - 40, y: H - 30 }, live = () => resting === l && !drag && !busy;
      await animate(l, H, restPoint(), deep, 420, inOut, 0, live);
      await animate(l, H, deep, mid, 260, inOut, 0, live);
      await animate(l, H, mid, deep, 260, inOut, 0, live);
      await animate(l, H, deep, restPoint(), 480, inOut, 0, live);
    }, 2600);
  }

  async function openCover() {
    if (busy) return; busy = true; clearInterval(peekTimer); resting = null;
    const l = leaves[0]; flat(l); onTurn(); l.classList.add('opening');
    await new Promise(r => setTimeout(r, 850));
    cur = 1; show(); l.classList.remove('opening'); busy = false;
    onChange(cur); rest();
  }
  const coverShut = () => hard && cur === 0;

  async function turn(dir, from = null, cy = 0) {
    if (busy) return; size();
    if (coverShut() && dir > 0) return openCover();
    if (hard && dir < 0 && cur === 1) return;   // no turning back to the hardcover
    if (dir > 0 ? cur >= leaves.length - 1 : cur === 0) return;
    busy = true; clearInterval(peekTimer); resting = null;
    cy = from ? cy : H;
    const l = dir > 0 ? leaves[cur] : leaves[cur - 1], C = { x: W, y: cy }, gone = { x: -W, y: cy };
    l.classList.remove('gone');
    onTurn();
    if (dir > 0) await animate(l, cy, from || C, gone, from ? 420 + 520 * (from.x + W) / (2 * W) : 1100, from ? out : inOut, H * .16);
    else await animate(l, cy, from || gone, C, from ? 420 + 520 * (W - from.x) / (2 * W) : 1100, from ? out : inOut, H * .16);
    flat(l);
    cur += dir; show(); busy = false;
    onChange(cur); rest();
  }
  async function fallBack(dir, l, cy, from) {
    busy = true;
    await animate(l, cy, from, dir > 0 ? { x: W, y: cy } : { x: -W, y: cy }, 320, out);
    flat(l); show(); busy = false; rest();
  }

  // dragging
  const pt = e => { const r = area.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp }; };
  area.addEventListener('pointerdown', e => {
    if (busy || drag || e.button > 0 || e.target.closest('a, button')) return;
    if (coverShut()) { drag = { tap: true }; area.setPointerCapture(e.pointerId); return; }   // the cover opens on release
    size(); const p = pt(e), dir = p.x > W / 2 ? 1 : -1;
    if (dir > 0 ? cur >= leaves.length - 1 : cur === 0) return;
    if (hard && dir < 0 && cur === 1) return;
    drag = { dir, cy: p.y > H / 2 ? H : 0, start: p, moved: false, l: dir > 0 ? leaves[cur] : leaves[cur - 1], trail: [p] };
    area.setPointerCapture(e.pointerId);
    clearInterval(peekTimer); resting = null;
  });
  area.addEventListener('pointermove', e => {
    if (!drag || drag.tap) return;
    const p = pt(e), dx = p.x - drag.start.x, dy = p.y - drag.start.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.moved = true; drag.l.classList.remove('gone'); onTurn();
    }
    drag.trail = [...drag.trail.filter(q => p.t - q.t < 120), p];
    drag.p = { x: (drag.dir > 0 ? W : -W) + dx, y: drag.cy + dy };
    draw(drag.l, drag.cy, drag.p);
  });
  const release = e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.tap) { if (e.type === 'pointerup') openCover(); return; }
    if (!d.moved) { rest(); return; }
    const p = limit(d.p, d.cy), first = d.trail[0], last = d.trail[d.trail.length - 1];
    const vx = last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;   // px per ms
    const progress = d.dir > 0 ? (W - p.x) / (2 * W) : (p.x + W) / (2 * W);
    if (progress > .25 || vx * d.dir < -.45) turn(d.dir, p, d.cy);
    else fallBack(d.dir, d.l, d.cy, p);
  };
  area.addEventListener('pointerup', release);
  area.addEventListener('pointercancel', release);
  addEventListener('resize', () => { if (resting) rest(); });

  show(); requestAnimationFrame(rest);
  return {
    next: () => turn(1), prev: () => turn(-1), rest,
    get page() { return cur; },
    stop: () => clearInterval(peekTimer),
  };
}
