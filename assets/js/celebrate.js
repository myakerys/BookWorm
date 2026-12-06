// "You got dice rolls!" pop-up: confetti poppers from both sides of the screen, a party-popper sound,
// and a button to the prize board. Shown once per order on this device (see order.js).
import { lang } from './i18n.js?v=202612062050';
import { holdMedia } from './sfx.js?v=202612062050';

const COLORS = ['#e2758f', '#d8c441', '#7b9a5a', '#fbf6ef', '#b04a63', '#5b8fd0', '#f2a65a'];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- confetti: two poppers in the bottom corners, shooting up and inwards ---------- */
function confetti() {
  if (calm()) return;
  const cv = document.createElement('canvas');
  cv.className = 'confetti';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let W, H;
  const size = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener('resize', size);
  const bits = [];
  // Speeds are "per 1/60 s", scaled by the real time between frames, so 120 Hz phones aren't twice as fast.
  const G = .21;                                  // gravity: low, so the paper hangs in the air
  const burst = (side, n) => {
    const x = side < 0 ? -10 : W + 10, y = H * .92;
    const power = Math.sqrt(2 * G * H * .92) * 1.4;   // strongest pieces reach the top of the screen
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 - side * (.12 + Math.random() * .55);   // up, leaning in towards the middle
      const v = power * (.75 + Math.random() * .33);
      const big = 11 + Math.random() * 9;
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * Math.PI, vr: (Math.random() - .5) * .16,
        w: big, h: big * (.6 + Math.random() * .5), c: COLORS[i % COLORS.length], shape: Math.random() < .18 ? 'dot' : Math.random() < .3 ? 'strip' : 'rect',
        fall: 1.25 + Math.random() * .8,             // how fast it drifts down once it stops rising
        sway: .8 + Math.random() * 1.2, wob: Math.random() * 10, t: 0 });
    }
  };
  burst(-1, 70); burst(1, 70);
  setTimeout(() => { burst(-1, 35); burst(1, 35); }, 450);
  const t0 = performance.now(), END = 10000;
  let last = t0;
  (function frame(now) {
    const k = Math.min((now - last) / 16.67, 3); last = now;
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = Math.min(1, (END - (now - t0)) / 1200);   // fade out whatever is still on screen at the end
    for (const b of bits) {
      b.t += k;
      b.vx *= Math.pow(.985, k);
      b.vy = Math.min(b.vy * Math.pow(.988, k) + G * k, b.fall);   // rises, slows, then flutters down slowly
      b.x += (b.vx + (b.vy > 0 ? Math.sin((b.t + b.wob * 10) / 22) * b.sway : 0)) * k;
      b.y += b.vy * k; b.r += b.vr * k;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.fillStyle = b.c;
      const flip = Math.abs(Math.cos(b.t / 11 + b.wob));   // paper turning over
      if (b.shape === 'dot') { ctx.beginPath(); ctx.arc(0, 0, b.w / 2.6, 0, 7); ctx.fill(); }
      else if (b.shape === 'strip') ctx.fillRect(-b.w, -2.6 * flip, b.w * 2, 5.2 * flip + .6);
      else ctx.fillRect(-b.w / 2, -b.h / 2 * flip, b.w, b.h * flip + .6);
      ctx.restore();
    }
    if (now - t0 < END && bits.some(b => b.y < H + 40)) requestAnimationFrame(frame);
    else { removeEventListener('resize', size); cv.remove(); }
  })(t0);
}

/* ---------- sound: two poppers (left ear, then right ear) and a little ta-da ---------- */
function popperSound() {
  try { if (localStorage.getItem('bw_sound') === 'off') return Promise.resolve(true); } catch { /* ignore */ }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return Promise.resolve(true);
  holdMedia();   // rings out even with an iPhone on silent (sfx.js)
  const ac = new AC();
  const play = () => {
    const out = ac.createGain(); out.gain.value = .55;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
    lp.connect(out).connect(ac.destination);
    const t = ac.currentTime + .05;
    const noise = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const pop = (when, pan) => {
      const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = pan; p.connect(lp);
      const n = ac.createBufferSource(); n.buffer = noise;   // the bang
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = .7;
      const g = ac.createGain(); g.gain.setValueAtTime(.9, when); g.gain.exponentialRampToValueAtTime(.001, when + .25);
      n.connect(bp).connect(g).connect(p); n.start(when);
      const o = ac.createOscillator(); o.type = 'sine';      // the thump
      o.frequency.setValueAtTime(240, when); o.frequency.exponentialRampToValueAtTime(55, when + .12);
      const og = ac.createGain(); og.gain.setValueAtTime(.7, when); og.gain.exponentialRampToValueAtTime(.001, when + .16);
      o.connect(og).connect(p); o.start(when); o.stop(when + .2);
    };
    pop(t, -.8); pop(t + .14, .8);
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {   // ta-da: C E G C
      const w = t + .3 + i * .085, o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(.22, w + .015); g.gain.exponentialRampToValueAtTime(.001, w + (i === 3 ? .7 : .25));
      o.connect(g).connect(lp); o.start(w); o.stop(w + .8);
    });
    setTimeout(() => ac.close?.(), 2500);
  };
  // Phones may block sound until the visitor taps: then it reports false and we try again on the first tap.
  if (ac.state === 'running') { play(); return Promise.resolve(true); }
  return Promise.race([ac.resume().then(() => ac.state === 'running'), new Promise(r => setTimeout(() => r(false), 300))])
    .then(ok => { if (ok) play(); else ac.close?.(); return ok; }).catch(() => false);
}

/* ---------- the pop-up ---------- */
export function celebrate({ rolls, href }) {
  const id = lang() === 'id';
  const T = id ? {
    hi: 'Selamat!', got: `Kamu dapat ${rolls} lemparan dadu!`,
    sub: 'Satu lemparan untuk setiap pembatas buku yang kamu pesan. Capai kotak 30 tanpa ketangkap Mean Green untuk menang pembatas buku gratis.',
    play: 'Main sekarang', later: 'Nanti dulu',
  } : {
    hi: 'Congratulations!', got: `You got ${rolls} dice roll${rolls === 1 ? '' : 's'}!`,
    sub: 'One roll for every bookmark you ordered. Reach square 30 without getting caught by Mean Green to win a free bookmark.',
    play: 'Play the game', later: 'Later',
  };
  const prev = document.activeElement;
  const el = document.createElement('div');
  el.className = 'celebrate';
  el.setAttribute('data-noi18n', '');
  el.innerHTML = `<div class="cele-card" role="dialog" aria-modal="true" aria-labelledby="cele-got">
      <div class="cele-die" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <p class="cele-hi"><span class="flip" aria-hidden="true">🎉</span> ${T.hi} <span aria-hidden="true">🎉</span></p>
      <h2 id="cele-got">${T.got}</h2>
      <p class="cele-sub">${T.sub}</p>
      <a class="btn block" href="${href}">🎲 ${T.play}</a>
      <button class="btn alt block" type="button" data-close>${T.later}</button>
    </div>`;
  const close = () => {
    el.classList.add('bye'); document.removeEventListener('keydown', onKey); document.body.style.overflow = '';
    setTimeout(() => el.remove(), 250); prev?.focus?.();
  };
  const onKey = e => { if (e.key === 'Escape') close(); };
  el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(el);
  document.body.style.overflow = 'hidden';
  el.querySelector('a.btn').focus({ preventScroll: true });
  confetti();
  popperSound().then(ok => {
    if (!ok) el.addEventListener('pointerdown', e => { if (!e.target.closest('a')) popperSound(); }, { once: true });   // not on the link: the page changes anyway
  });
}
