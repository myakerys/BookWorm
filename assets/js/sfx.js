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
addEventListener('storage', e => { if (e.key === 'bw_sound') { on = e.newValue !== 'off'; window.dispatchEvent(new CustomEvent('sound:change')); } });

// Call this inside a tap/click: browsers only allow sound to start after the visitor touches the page.
export const audio = () => {
  if (!on) return null;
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
    if (ac.state === 'suspended') ac.resume();
  } catch { return null; }
  return ac;
};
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
  win: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .13, .26, { type: 'triangle', vol: .12 })); [1319, 1568, 2093].forEach((f, i) => tone(f, .85 + i * .08, .35, { vol: .045 })); },
};
