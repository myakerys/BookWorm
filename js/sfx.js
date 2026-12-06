// Sound effects: a tiny synth, no sound files. Everything goes through a soft filter and a little room echo.
// Shared by the game page and the dice teaser on the homepage. The on/off choice is remembered (bw_sound).
let ac = null, bus = null;
let on = (() => { try { return localStorage.getItem('bw_sound') !== 'off'; } catch { return true; } })();
export const soundOn = () => on;
export function setSound(v) {
  on = !!v;
  try { localStorage.setItem('bw_sound', on ? 'on' : 'off'); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent('sound:change'));
}
// The speaker on every sound button (game board, homepage dice, comic): waves when on, a little cross when muted.
export const speakerIcon = (isOn, size = 18) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/>${isOn
    ? '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'
    : '<path d="m16 9.5 5 5M21 9.5l-5 5"/>'}</svg>`;
addEventListener('storage', e => { if (e.key === 'bw_sound') { on = e.newValue !== 'off'; window.dispatchEvent(new CustomEvent('sound:change')); } });

// Call this inside a tap/click: browsers only allow sound to start after the visitor touches the page.
export const audio = () => {
  if (!on) return null;
  holdMedia();   // plays even with the iPhone on silent (see below)
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2600; soft.Q.value = .5;
      const room = ac.createConvolver(), len = Math.floor(ac.sampleRate * .9), ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      room.buffer = ir;
      const dry = ac.createGain(), wet = ac.createGain(); dry.gain.value = .85; wet.gain.value = .3;
      soft.connect(dry).connect(ac.destination); soft.connect(room).connect(wet).connect(ac.destination);
      bus = soft;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});   // 'suspended', or 'interrupted' on iPhones
  } catch { return null; }
  return ac;
};
// iPhones mute web sound when the ringer switch is on silent, but never a playing video or song. People don't know the
// site has sound, so it plays like media (the sound buttons mute it instead). Two ways, so it works on old and new iPhones:
//   1. newer Safari: navigator.audioSession.type = 'playback' (set before the sound engine starts)
//   2. any iPhone: a silent, looping audio clip plays while sound is on; while it plays, the page counts as "playing
//      media", so the effects ring out too. It starts on a tap (phones need one), pauses when the page is hidden.
export function mediaMode() {
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch { /* not supported */ }
}
mediaMode();
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let hold = null;
function silentClip() {
  const rate = 8000, n = rate, b = new Uint8Array(44 + n), v = new DataView(b.buffer);   // 1 s of 8-bit silence (.wav)
  const str = (o, s) => [...s].forEach((c, i) => { b[o + i] = c.charCodeAt(0); });
  str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  str(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
export function holdMedia() {
  if (!IOS || !on || document.visibilityState !== 'visible') return;
  if (!hold) {
    hold = document.createElement('audio');
    hold.src = silentClip(); hold.loop = true; hold.preload = 'auto';
    hold.setAttribute('playsinline', ''); hold.setAttribute('x-webkit-airplay', 'deny'); hold.disableRemotePlayback = true;
  }
  if (hold.paused) hold.play().catch(() => {});
}
const dropHold = () => { if (hold && !hold.paused) hold.pause(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') dropHold(); });
addEventListener('pagehide', dropHold);
addEventListener('sound:change', () => { if (!on) dropHold(); });
// Phones (Safari on iPhone especially) interrupt the page's sound when you leave it: tapping Follow (Instagram),
// switching apps, locking the screen. Coming back, that old sound engine can stay stuck and silent until a refresh.
// So when the page is shown again and the sound isn't running, it's thrown away; the next sound or tap makes a fresh
// one. (The recorded clips are kept: decoded sounds work with any engine.)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !ac || ac.state === 'running') return;
  try { ac.close(); } catch { /* already closed */ }
  ac = null; bus = null;
});
addEventListener('pageshow', e => { if (e.persisted && ac && ac.state !== 'running') { try { ac.close(); } catch { /* ignore */ } ac = null; bus = null; } });   // back/forward cache
// any tap wakes a sleeping sound engine back up (browsers only let sound start after a touch)
addEventListener('pointerdown', () => { if (on && ac && (ac.state !== 'running' || (hold && hold.paused))) audio(); }, { capture: true, passive: true });
function tone(freq, at, dur, { type = 'sine', vol = .15, to = 0, attack = .012 } = {}) {
  const c = audio(); if (!c) return;
  const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + .05);
}
function noise(at, dur, vol, freq, q = .8) {
  const c = audio(); if (!c) return;
  const t = c.currentTime + at, n = Math.ceil(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  s.connect(f).connect(g).connect(bus); s.start(t);
}
// Recorded sounds (assets/sfx/*.mp3), for the few spots where the synth isn't enough. They're decoded once, then
// played straight to the speakers (not through the soft filter) and follow the same sound on/off switch.
// The files start with some silence (the fart has 0.78 s of it), so playback skips to where the sound begins,
// which keeps it in sync with the animation it belongs to.
const clips = {};
export function loadClip(name) {
  const c = audio(); if (!c) return Promise.resolve(null);
  if (!clips[name]) clips[name] = fetch(`assets/sfx/${name}.mp3`).then(r => r.arrayBuffer())
    .then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no)))
    .then(buf => {
      const d = buf.getChannelData(0); let i = 0;
      while (i < d.length && Math.abs(d[i]) < .02) i++;
      return { buf, lead: Math.max(0, i / buf.sampleRate - .02) };
    }).catch(() => null);
  return clips[name];
}
async function clip(name, vol = .8) {
  const c = audio(); if (!c) return;
  const cl = await loadClip(name); if (!cl || !on) return;
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = cl.buf; g.gain.value = vol;
  s.connect(g).connect(c.destination); s.start(0, cl.lead);
}
// a dice hitting a wooden board: low knock + a little rattle
const knock = (at, v) => { tone(210 + Math.random() * 50, at, .14, { vol: .22 * v, to: 120, attack: .004 }); noise(at, .06, .35 * v, 700 + Math.random() * 200); };
export const SFX = {
  rattle: () => { for (let i = 0; i < 6; i++) noise(i * .055 + Math.random() * .02, .04, .12, 1100 + Math.random() * 300, 1.2); },
  clack: (v = 1) => { knock(0, v); knock(.05 + Math.random() * .03, v * .45); },
  hop: i => tone(330 + i * 30, 0, .12, { vol: .09, to: 380 + i * 30 }),
  ladder: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, i * .09, .2, { type: 'triangle', vol: .1 })),
  chomp: () => { tone(130, 0, .16, { type: 'triangle', vol: .22, to: 75 }); tone(125, .2, .16, { type: 'triangle', vol: .22, to: 70 }); tone(620, .42, .6, { vol: .09, to: 120 }); },
  pop: () => tone(240, 0, .14, { vol: .13, to: 700 }),
  slither: () => { for (let i = 0; i < 4; i++) noise(i * .2, .22, .06, 500 + i * 60, .7); tone(160, 0, .8, { vol: .04, to: 120 }); },
  // story + hide and seek
  dun: () => { tone(98, 0, .45, { type: 'sawtooth', vol: .07, to: 94 }); tone(92, .5, 1.1, { type: 'sawtooth', vol: .08, to: 82 }); tone(49, .5, 1.1, { vol: .12, to: 41 }); },
  beat: () => { tone(62, 0, .13, { vol: .32, to: 44, attack: .005 }); tone(58, .17, .15, { vol: .24, to: 40, attack: .005 }); },
  tick: (hi = false) => tone(hi ? 1320 : 990, 0, .05, { type: 'triangle', vol: .05, attack: .002 }),
  sniff: () => { noise(0, .12, .1, 2400, 1.5); noise(.17, .12, .1, 2600, 1.5); },
  rummage: () => { for (let i = 0; i < 5; i++) noise(i * .09 + Math.random() * .03, .08, .14, 500 + Math.random() * 400, .9); },
  scare: () => { noise(0, .55, .35, 1100, .4); tone(900, 0, .7, { type: 'sawtooth', vol: .1, to: 80 }); tone(55, 0, .6, { vol: .3, to: 35 }); },
  phew: () => tone(520, 0, .55, { vol: .07, to: 260 }),
  // a typewriter key: a short click with a little wooden knock under it, never exactly the same twice
  type: () => { noise(0, .022, .09, 2600 + Math.random() * 900, 1.4); tone(150 + Math.random() * 40, 0, .035, { type: 'triangle', vol: .05, attack: .002 }); },
  page: () => { noise(0, .3, .1, 2200, .5); noise(.18, .22, .07, 1100, .6); },   // a page turning: a papery swish
  // the comic's ending: recorded sounds the user picked (an angry grunt, a fart)
  grunt: () => clip('angry'),
  fart: () => clip('fart'),
  win: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .13, .26, { type: 'triangle', vol: .12 })); [1319, 1568, 2093].forEach((f, i) => tone(f, .85 + i * .08, .35, { vol: .045 })); },
};
