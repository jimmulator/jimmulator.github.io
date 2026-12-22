// The music for Soft Landing, written out as notes and played on tiny samples made here from sines and noise,
// through one echo and one grainy reverb, as a PS1 sound chip did. The game plays the .mp3 files beside
// this one. After a change here, run `node bake.mjs` to make them again.
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const SR = 22050, hz = n => 440 * 2 ** ((n - 69) / 12), rest = () => new Promise(r => setTimeout(r));

// ---- Samples. Pitched ones are recorded at C4 (note 60).
const C4 = hz(60);
const sample = (sec, fn) => { const n = Math.round(sec * SR), d = new Float32Array(n), R = rng(n); for (let i = 0; i < n; i++) d[i] = fn(i / SR, R, i); return d; };
// Struck things: a list of [ratio, level, decay] partials.
const struck = (sec, parts) => sample(sec, t => { let v = 0; for (const [r, g, k] of parts) v += g * Math.sin(TAU * C4 * r * t) * Math.exp(-t * k); return v * Math.min(1, t * 700); });
// Plucked string: a burst of noise going round a delay line, losing its edge each time.
const string = (sec, damp, soft) => { const n = Math.round(sec * SR), d = new Float32Array(n), R = rng(n), p = SR / C4, w = Math.floor(p - .5), fr = p - .5 - w, L = new Float32Array(w + 2); let y = 0; for (let i = 0; i <= w; i++) L[i] = y += ((R() * 2 - 1) - y) * soft; let mean = 0; for (let i = 0; i <= w; i++) mean += L[i] / (w + 1); for (let i = 0; i < n; i++) { const at = k => i - k < 0 ? (i - k + w + 1 >= 0 ? L[i - k + w + 1] - mean : 0) : d[i - k]; const v = k => at(k) * (1 - fr) + at(k + 1) * fr; d[i] = damp * .5 * (v(w) + v(w + 1)); } return d; };
// A crowd of slightly mistuned voices that loops without a join, because every partial fits the
// loop a whole number of times. `tone(f, h)` is how loud harmonic h, at f Hz, should be.
const crowd = (tone, width, seed) => {
  const sec = 3, n = sec * SR, d = new Float32Array(n), R = rng(seed);
  for (let h = 1; h * C4 < 5200; h++) { const lv = tone(h * C4, h); if (lv < .004) continue; for (let k = -3; k <= 3; k++) { const f = Math.round((h * C4 * (1 + k * width * (.8 + .4 * R()))) * sec) / sec, w = TAU * f / SR, c = 2 * Math.cos(w), ph = R() * TAU, g = lv * Math.exp(-k * k / 5); let a = Math.sin(ph - w), b = Math.sin(ph - 2 * w); for (let i = 0; i < n; i++) { const v = c * a - b; b = a; a = v; d[i] += v * g; } } }
  return d;
};
const peak = (f, c, w) => Math.exp(-(((f - c) / w) ** 2));
// A held tone that loops without a join: every partial, and the wobble, fits three seconds exactly.
const held = (parts, wob, breath = 0, rate = 16 / 3) => { const f = Math.round(C4 * 3) / 3; let y = 0; return sample(3, (t, R) => { const p = TAU * f * t + wob * Math.sin(TAU * rate * t); let v = 0; for (const [h, g] of parts) v += g * Math.sin(h * p); y += ((R() * 2 - 1) - y) * .4; return v + y * breath; }); };
const noise = (sec, edge, fn) => { let p = 0; return sample(sec, (t, R) => { const x = R() * 2 - 1, v = x - p * edge; p = x; return fn(v, t); }); };
const MAKE = {
  // The city: an electric piano with air in it, a bass with no frets, light on glass, a harp for the gardens,
  // a voice that might be a flute, and a string section for when there is enough sky.
  rhodes: () => sample(3.2, t => { const w = TAU * C4 * t; return (Math.sin(w + 1.5 * Math.exp(-t * 3.2) * Math.sin(w) + .35 * Math.exp(-t * 14) * Math.sin(14 * w)) + .18 * Math.sin(2 * w) * Math.exp(-t * 2)) * Math.exp(-t * 1.15) * Math.min(1, t * 500); }),
  fretless: () => held([[1, 1], [2, .62], [3, .4], [4, .2], [5, .12], [6, .06]], .03, .01),
  glass: () => crowd((f, h) => (1 / h ** 1.3 + .5 * peak(f, 2600, 700)) / (1 + (f / 3500) ** 2), .0026, 701),
  garden: () => string(1.6, .995, .55),
  aah: () => held([[1, 1], [2, .34], [3, .12], [4, .1], [5, .03]], .1, .11),
  strings: () => crowd((f, h) => 1 / h ** .95 / (1 + (f / 3000) ** 2), .0032, 709),
  spark: () => struck(1.4, [[1, .7, 3], [3.93, .25, 6], [8.1, .1, 12]]),
  neon: () => held(Array.from({ length: 14 }, (_, i) => [i + 1, 1 / (i + 1) ** .8]), .015),
  // A breakbeat, played by somebody in a good mood.
  heel: () => sample(.24, t => Math.tanh(1.7 * (Math.sin(TAU * (56 * t + 2.2 * (1 - Math.exp(-t * 55)))) * Math.exp(-t * 14) + .3 * Math.exp(-t * 600)))),
  snap: () => noise(.2, .55, (v, t) => Math.tanh(1.5 * (v * .8 * Math.exp(-t * 26) + Math.sin(TAU * (205 * t + .9 * (1 - Math.exp(-t * 60)))) * Math.exp(-t * 26) * .8))),
  tick: () => noise(.05, .95, (v, t) => v * Math.exp(-t * 85)),
  open: () => noise(.3, .95, (v, t) => v * Math.exp(-t * 14)),
  ride: () => { let p = 0; return sample(.9, (t, R) => { const x = R() * 2 - 1, v = x - p; p = x; let m = 0; for (const f of [2870, 4130, 5390, 6710, 8230]) m += Math.sin(TAU * f * t + Math.sin(TAU * f * .27 * t)); return (v * .25 + m * .2) * (Math.exp(-t * 5) * .5 + Math.exp(-t * 60)); }); },
  splash: () => noise(2.2, .9, (v, t) => v * Math.exp(-t * 2.4)),
  lift: () => noise(3, .8, (v, t) => v * (t / 3) ** 2.2 * Math.min(1, (3 - t) * 60)),
  sky: () => sample(1.1, (t, R) => Math.tanh(1.6 * (Math.sin(TAU * (62 * t + 1.7 * (1 - Math.exp(-t * 24)))) * Math.exp(-t * 4.5) + (R() - .5) * .4 * Math.exp(-t * 30)))),
};
const shelf = new Map(), get = k => { if (!shelf.has(k)) { const d = MAKE[k](); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); const b = new AudioBuffer({ length: d.length, numberOfChannels: 1, sampleRate: SR }), o = b.getChannelData(0); for (let i = 0; i < d.length; i++) o[i] = Math.round(d[i] / m * 500) / 500; shelf.set(k, b); } return shelf.get(k); };

// ---- The desk. `write(desk, bar, time)` is called for every bar. Four bars at a time are rendered
// with room for their echoes and laid over each other; what runs past the end is folded back onto
// the start, so the last bar rings over the first. A piece marked `once` just fades out instead.
async function record({ bpm, bars, beats = 4, seed, kit, echo = .75, feed = .42, room = .3, loud = .12, once = false }, write) {
  for (const k of kit) { get(k); await rest(); }
  const b = 60 / bpm, len = Math.round(bars * beats * b * SR), R = rng(seed), mix = [new Float32Array(len), new Float32Array(len)];
  for (let from = 0; from < bars; from += 4) { const at = Math.floor(from * beats * b * SR), part = await phrase(from, at / SR), n = part.length; for (const c of [0, 1]) { const s = part.getChannelData(c), d = mix[c]; for (let i = 0; i < n; i++) { if (once && at + i >= len) break; d[(at + i) % len] += s[i]; } } }
  let e = 0; for (const d of mix) for (const v of d) e += v * v;
  // Bring the piece to the loudness it asks for, rounding the peaks off.
  const g = loud / Math.sqrt(e / len / 2), done = new AudioBuffer({ length: len, numberOfChannels: 2, sampleRate: SR }); mix.forEach((m, c) => { const d = done.getChannelData(c); for (let i = 0; i < len; i++) { const v = m[i] * g, a = Math.abs(v); d[i] = a < .6 ? v : Math.sign(v) * (.6 + .38 * Math.tanh((a - .6) / .38)); } });
  if (once) for (const c of [0, 1]) { const d = done.getChannelData(c), f = Math.round(1.5 * SR); for (let i = 0; i < f; i++) d[len - 1 - i] *= i / f; }
  return done;

  async function phrase(from, start) {
    const end = 4 * beats * b + 20, ox = new OfflineAudioContext(2, Math.round(end * SR), SR);
    const node = (g, to) => { const a = ox.createGain(); a.gain.value = g; if (to) a.connect(to); return a; }, out = node(1, ox.destination);
    const dl = ox.createDelay(2), fb = node(feed), lp = ox.createBiquadFilter(); dl.delayTime.value = b * echo; lp.type = 'lowpass'; lp.frequency.value = 3200; dl.connect(lp).connect(fb).connect(dl); lp.connect(out);
    const ir = ox.createBuffer(2, SR * 2.4, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c), Q = rng(40 + c); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / SR; y += ((Q() * 2 - 1) - y) * (.25 + .5 * Math.exp(-t * 3)); d[i] = y * Math.exp(-t * 2.6) * Math.min(1, t * 60); } }
    const hall = ox.createConvolver(); hall.buffer = ir; hall.connect(node(room, out)); lp.connect(node(.4, hall));
    const desk = { b, R,
      // Play sample k at time t, tuned to note n, for d seconds (or to its end).
      hit(k, t, g, { n = 60, d, at = .002, re = .05, pan = 0, lp: cut, cut2, hp, dl: e, rv: r, loop, to, off = 0, rate = 1 } = {}) {
        const s = ox.createBufferSource(), a = ox.createGain(), p = ox.createStereoPanner(); s.buffer = get(k); const pr = rate * 2 ** ((n - 60) / 12); s.playbackRate.setValueAtTime(pr, t); if (to != null) s.playbackRate.exponentialRampToValueAtTime(2 ** ((to - 60) / 12), t + d); s.loop = !!loop; if (d == null) d = s.buffer.duration / pr;
        a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + at); a.gain.setValueAtTime(g, Math.max(t + at, t + d - re)); a.gain.linearRampToValueAtTime(0, Math.max(t + at, t + d - re) + re); p.pan.value = clamp(pan, -1, 1); let x = s;
        for (const [type, f] of [['lowpass', cut], ['highpass', hp]]) if (f) { const q = ox.createBiquadFilter(); q.type = type; q.frequency.setValueAtTime(f, t); if (cut2 && type === 'lowpass') q.frequency.linearRampToValueAtTime(cut2, t + d); x.connect(q); x = q; }
        x.connect(a).connect(p); p.connect(out); if (e) p.connect(node(e, dl)); if (r) p.connect(node(r, hall)); s.start(t, off); s.stop(Math.min(end, Math.max(t + at, t + d - re) + re + .01));
      },
      // Held chord on a looping sample, voices spread across the stereo field.
      pad(k, t, d, notes, g, o = {}) { notes.forEach((n, i) => desk.hit(k, t, g, { n, d, at: d * .25, re: d * .3, loop: 1, rv: .7, off: R() * 2, pan: notes.length > 1 ? (i / (notes.length - 1) - .5) * 1.4 : 0, ...o })); },
    };
    for (let k = from; k < Math.min(bars, from + 4); k++) write(desk, k, k * beats * b - start);
    return ox.startRendering();
  }
}

// ---- One tune, one set of chords and one grid for all of it, in E flat. 160 beats a minute, so a bar is a second and a half,
// and the chords go round every 16 bars, 24 seconds. Any looping piece can fade into any other at the same place in the 24.
// Chords: bass note, then the hand above it.
const cAb = [44, [60, 63, 67, 70]], cGm = [43, [58, 62, 65, 70]], cCm = [48, [58, 62, 63, 67]], cFm = [41, [56, 60, 63, 67]], cBb = [46, [56, 60, 63, 67]], cEb = [39, [58, 62, 65, 67]], cDb = [49, [56, 60, 63, 67]], cC = [48, [58, 63, 67, 70]], cFn = [41, [56, 60, 63, 68]], cAbm = [44, [59, 63, 65, 70]], cBs = [46, [56, 60, 65, 68]];
const CITY = [cAb, cAb, cGm, cCm, cFm, cFm, cBb, cEb, cDb, cDb, cC, cFn, cAbm, cAbm, cBs, cBs];
const DRIFT = [[0, 79, 2.5], [2.5, 75, .5], [3, 77, 1], [4, 79, 1.5], [5.5, 82, 2.5], [8, 82, 1], [9, 79, 1], [10, 77, 2], [12, 79, 1.5], [13.5, 75, .5], [14, 74, 2], [16, 72, 2.5], [18.5, 75, .5], [19, 77, 1], [20, 79, 1.5], [21.5, 80, 2.5], [24, 79, 1], [25, 77, 1], [26, 75, 1], [27, 77, 1], [28, 74, 4]];
const ABOVE = [[0, 84, 3], [3, 80, 1], [4, 79, 2], [6, 77, 1], [7, 75, 1], [8, 79, 2], [10, 75, 1], [11, 74, 1], [12, 75, 2], [14, 72, 2], [16, 83, 3], [19, 82, 1], [20, 80, 2], [22, 77, 1], [23, 75, 1], [24, 77, 3], [27, 79, 1], [28, 80, 1], [29, 82, 1], [30, 84, 2]];
const TUNE = [...DRIFT, ...ABOVE.map(([q, n, l]) => [q + 32, n, l])];

// A score is filled in by beat, then handed to the desk a bar at a time.
const score = (bars, beats) => { const plan = Array.from({ length: bars }, () => []); return { at: (q, fn) => { const k = Math.floor(q / beats + 1e-6); if (k >= 0 && k < bars) plan[k].push([q - k * beats, fn]); }, write: (d, k, t) => { for (const [q, fn] of plan[k]) fn(d, t + q * d.b); } }; };
const hold = (d, k, t, n, s, g, o = {}) => d.hit(k, t, g, { n, d: s, at: Math.min(.03, s * .3), re: Math.min(.12, s * .4), loop: 1, ...o });

// The players. Each takes the score and a first bar, and plays some bars of the round.
const players = (at, R) => ({
  keys(bar, from, bars, g = 1, beat = [[0, 1.4, 1], [1.5, 1, .6], [3.5, .5, .5]]) { for (let k = 0; k < bars; k++) { const [, hand] = CITY[(from + k) % 16]; for (const [q, l, v] of beat) at((bar + k) * 4 + q, (d, t) => hand.forEach((n, i) => d.hit('rhodes', t + i * .009, .085 * g * v, { n, d: l * d.b * 1.3 + .1, re: .2, pan: (i - 1.5) * .35, rv: .25, dl: .06 }))); } },
  bass(bar, from, bars, g = 1, busy = 0) { for (let k = 0; k < bars; k++) { const c = (from + k) % 16, root = CITY[c][0], next = CITY[(c + 1) % 16][0], T = (bar + k) * 4; const note = (q, n, l, v = 1, to) => at(T + q, (d, t) => hold(d, 'fretless', t, n, l * d.b * .96, .2 * g * v, { at: .02, lp: 620, cut2: 1300, rv: .06, ...(to ? { to } : {}) }));
    if (busy) { for (const [q, up, l] of [[0, 0, .7], [.75, 0, .5], [1.5, 12, .4], [2, 7, .4], [2.5, 0, .7], [3.25, 12, .25]]) note(q, root + up, l, up ? .75 : 1); note(3.5, next + (next > root ? -2 : 2), .5, .8, next); }
    else { note(0, root, 1.4); note(1.5, root + 7, .9, .7); note(2.5, root + 12, .9, .7, root + 11.7); note(3.5, next + (next > root ? -1 : 1), .5, .8, next); } } },
  air(bar, from, bars, g = 1, k = 'glass', up = 12) { for (let c = 0; c < bars; c++) { const [, hand] = CITY[(from + c) % 16]; at((bar + c) * 4, (d, t) => hand.forEach((n, i) => d.hit(k, t, .035 * g, { n: n + (i < 2 ? up : 0), d: 4.7 * d.b, at: .7 * d.b, re: 1.1 * d.b, loop: 1, off: R() * 2, pan: (i - 1.5) * .6, rv: .45 }))); } },
  harp(bar, from, bars, g = 1, step = .5) { for (let q = 0; q < bars * 4 - .01; q += step) { const [, hand] = CITY[(from + Math.floor(q / 4)) % 16], i = Math.round(q / step), j = [0, 2, 1, 3, 2, 4, 3, 5][i % 8]; at(bar * 4 + q, (d, t) => d.hit('garden', t, .085 * g * (i % 4 ? .7 : 1), { n: hand[j % 4] + 12 + 12 * (j >> 2), d: .7, re: .3, pan: Math.sin(i * .37) * .8, hp: 350, rv: .3, dl: .18 })); } },
  sing(bar, notes, k, g = 1, up = 0, o = {}) { for (const [q, n, l] of notes) at(bar * 4 + q, (d, t) => hold(d, k, t, n + up, l * d.b * .97, .13 * g, { at: Math.min(.06, l * d.b * .3), rv: .3, dl: .14, ...o })); },
  strike(bar, notes, k, g = 1, up = 0, o = {}) { for (const [q, n, l] of notes) at(bar * 4 + q, (d, t) => d.hit(k, t, .2 * g, { n: n + up, d: Math.max(.9, l * d.b * 1.6), re: .4, rv: .3, dl: .14, ...o })); },
  drums(bar, bars, lines, g = 1) { const KIT = { k: ['heel', .34, 0], s: ['snap', .26, .06], h: ['tick', .11, -.3], o: ['open', .07, -.3], r: ['ride', .1, .4], x: ['splash', .11, .3], b: ['sky', .34, 0] }; for (let k = 0; k < bars; k++) for (const l of lines) [...l[k % l.length]].forEach((ch, i) => { const v = KIT[ch.toLowerCase()]; if (v) at((bar + k) * 4 + i / 4 + (i % 2 ? .02 : 0), (d, t) => d.hit(v[0], t, v[1] * g * (ch === ch.toLowerCase() ? .35 : 1) * (.9 + .2 * R()), { pan: v[2], rv: .08 })); }); },
});
const X = '................', LIQUID = [['K.........K.....', 'K.........K.....', 'K.........K..k..', 'K.....k...K.....'], ['....S..s.s..S...', '....S..s.s..S..s'], ['h.H.h.H.h.H.h.H.', 'h.H.h.Hhh.H.h.O.'], ['R...r.R...R.r...', 'r.R...r.R...R.r.']], FAST = [['K.K.......KK....', 'K.K.......K.....', 'K.K.......KK....', 'K..K..K...K..K..'], ['....S..s.s..S..s', '....S..s.s..S..s', '....S..s.s....S.', '.s..S..s.s.sS.ss'], ['HhhhHhhhHhhhHhhh', 'HhhhHhhhHhhhHhOh'], ['R...R...R...R...', 'R...R...R.R.R...']];

// "skyline": 64 bars, 96 seconds. Bars 0 the city comes out of the haze, 16 the tune, 32 the gardens (the drums step back), 48 all of it.
const skyline = () => {
  const { at, write } = score(64, 4), R = rng(1999), p = players(at, R);
  p.air(0, 0, 64, 1); p.keys(0, 0, 16, .95); p.harp(0, 0, 8, .5); p.harp(8, 8, 8, .8); p.bass(8, 8, 8, .9); p.drums(4, 4, [[X], [X], ['h.H.h.H.h.H.h.H.']], .8); p.drums(8, 8, LIQUID, .8); at(32, (d, t) => d.hit('splash', t, .06, { rv: .3 }));
  p.strike(0, [[14, 74, 2], [28, 74, 4]], 'spark', .5, 12); p.strike(8, [[8, 79, 2], [24, 77, 2], [28, 80, 1], [29, 82, 1], [30, 84, 2]], 'spark', .45, 12);
  p.keys(16, 0, 16); p.bass(16, 0, 16); p.drums(16, 16, LIQUID); p.sing(16, TUNE, 'aah'); p.strike(16, TUNE.filter(e => e[2] >= 2), 'rhodes', .45, 12);
  // The gardens: half the drums, water everywhere, and the piano has the tune.
  p.harp(32, 0, 16, 1, .25); p.bass(32, 0, 16, .9); p.drums(32, 12, [['K...............', 'K.........k.....'], ['............S...'], ['h...h...h...h...'], ['r...r...r...r...']], .75); p.drums(44, 4, LIQUID, .85); p.strike(32, TUNE, 'rhodes', 1.15); p.air(32, 0, 16, .8, 'strings', 0); p.keys(32, 0, 16, .4, [[0, 3, 1]]); at(188, (d, t) => d.hit('lift', t, .05, { d: 4 * d.b, off: 1.5, rv: .3 }));
  at(192, (d, t) => d.hit('splash', t, .1, { rv: .3 })); p.keys(48, 0, 16); p.bass(48, 0, 16); p.drums(48, 16, LIQUID, 1.05); p.harp(48, 0, 16, .7); p.sing(48, TUNE, 'aah', 1); p.sing(48, TUNE.map(([q, n, l]) => [q, n - 12, l]), 'strings', .55, 0, { off: .5, pan: -.4 }); p.strike(48, TUNE.filter(e => e[0] % 4 === 0), 'spark', .4, 12);
  return record({ bpm: 160, bars: 64, seed: 5, echo: .75, feed: .3, room: .36, loud: .09, kit: ['rhodes', 'fretless', 'glass', 'garden', 'aah', 'strings', 'spark', 'heel', 'snap', 'tick', 'open', 'ride', 'splash', 'lift'] }, write);
};

// "chase": 48 bars, 72 seconds. Bars 0 off the edge, 16 the tune on bright strings and neon, 32 the tune passed round, higher.
const chase = () => {
  const { at, write } = score(48, 4), R = rng(172), p = players(at, R);
  // Neon: a run of sixteenths that opens up over every four bars.
  const run = (bar, bars, g = 1) => { for (let i = 0; i < bars * 16; i++) { const [, hand] = CITY[(bar + (i >> 4)) % 16], j = [0, 1, 2, 3, 1, 2, 3, 4, 2, 3, 4, 5, 3, 2, 1, 2][i % 16], u = i % 64 / 64; at(bar * 4 + i / 4, (d, t) => d.hit('neon', t, .1 * g * (i % 4 ? .75 : 1), { n: hand[j % 4] + 12 * (j >> 2) + 12, d: d.b * .22, at: .004, re: .04, loop: 1, lp: 1100 + 3600 * u, pan: Math.sin(i * .2) * .7, rv: .12, dl: .12 })); } };
  const stab = (bar, bars, g = 1) => { for (let k = 0; k < bars; k++) for (const q of k % 2 ? [.5, 2, 3.5] : [0, 1.5, 3]) at((bar + k) * 4 + q, (d, t) => CITY[(bar + k) % 16][1].forEach((n, i) => { d.hit('neon', t, .034 * g, { n, d: d.b * .42, at: .004, re: .08, loop: 1, off: i * .3, lp: 4200, cut2: 1100, pan: (i - 1.5) * .5, rv: .2 }); d.hit('rhodes', t, .05 * g, { n, d: .4, re: .1, pan: (1.5 - i) * .3 }); })); };
  p.drums(0, 48, FAST, .92); p.bass(0, 0, 48, .68, 1); p.air(0, 0, 48, .8, 'strings', 12); for (const b of [0, 16, 24, 32, 40]) at(b * 4, (d, t) => d.hit('splash', t, b % 16 ? .08 : .15, { rv: .2 })); for (const b of [14, 30, 46]) at(b * 4, (d, t) => d.hit('lift', t, .08, { rv: .2 }));
  run(0, 16, 1); stab(0, 16, .9); p.strike(8, ABOVE.filter(e => e[2] >= 2), 'spark', 1, 0);
  stab(16, 16); run(16, 16, .55); for (const [k, pan] of [[-.05, -.4], [.05, .4]]) p.sing(16, TUNE.map(([q, n, l]) => [q, n + k, l]), 'neon', 1.15, 0, { lp: 5200, cut2: 3400, pan }); p.sing(16, TUNE, 'strings', .8, 12, { off: .3 });
  stab(32, 16); run(32, 16, .8); p.sing(32, DRIFT, 'aah', .85, 12); p.sing(32, DRIFT, 'neon', 1.1, 0, { lp: 3000 }); for (const [k, pan] of [[-.05, -.4], [.05, .4]]) p.sing(40, ABOVE.map(([q, n, l]) => [q, n + k, l]), 'neon', 1.2, 0, { lp: 5600, cut2: 3600, pan }); p.sing(40, ABOVE, 'strings', .7, 12, { off: .3 }); p.strike(32, TUNE.filter(e => e[0] % 2 === 0), 'spark', .5, 12);
  return record({ bpm: 160, bars: 48, seed: 8, echo: .75, feed: .22, room: .24, loud: .13, kit: ['neon', 'rhodes', 'fretless', 'strings', 'aah', 'spark', 'heel', 'snap', 'tick', 'open', 'ride', 'splash', 'lift'] }, write);
};

// "carry": 32 bars, 48 seconds, no drums. Two notes of the harp swing slowly from side to side, which is the line. The tune
// is let out a few notes at a time. The bass only ever moves by sliding, as if it might drop something.
const carry = () => {
  const { at, write } = score(32, 4), R = rng(21), p = players(at, R);
  p.air(0, 0, 32, .9); p.air(16, 0, 16, .7, 'strings', 0);
  for (let c = 0; c < 32; c++) { const [root, hand] = CITY[c % 16], next = CITY[(c + 1) % 16][0]; if (c % 2 === 0 || root !== CITY[(c + 15) % 16][0]) at(c * 4, (d, t) => hold(d, 'fretless', t, root, 3.4 * d.b, .13, { at: .15, re: .3, lp: 520, rv: .15 })); if (next !== root) at(c * 4 + 3.4, (d, t) => hold(d, 'fretless', t, root, .6 * d.b, .11, { to: next, at: .06, re: .06, lp: 520, rv: .15 }));
    for (const [q, i, pan] of [[0, 1, -.75], [2, 3, .75]]) at(c * 4 + q, (d, t) => { d.hit('garden', t, .1, { n: hand[i] + 12, d: 1.4, re: .5, pan, rv: .4 }); d.hit('spark', t, .025, { n: hand[i] + 24, pan: -pan, rv: .5 }); }); }
  const some = q => q % 32 < 8 || q % 32 >= 16 && q % 32 < 24 || q % 32 >= 28;
  p.strike(0, TUNE.filter(e => some(e[0])), 'rhodes', .85, 0, { rv: .45 }); p.sing(16, DRIFT.filter(e => e[0] < 16), 'aah', .7, 0, { rv: .5 }); p.strike(16, DRIFT.filter(e => e[0] >= 16), 'rhodes', .9, 0, { rv: .45 }); p.sing(24, ABOVE.filter(e => some(e[0])), 'aah', .6, 0, { rv: .5 }); p.keys(16, 0, 16, .4, [[0, 3.5, 1]]);
  return record({ bpm: 160, bars: 32, seed: 6, echo: 1.5, feed: .3, room: .45, loud: .065, kit: ['glass', 'strings', 'fretless', 'garden', 'spark', 'rhodes', 'aah'] }, write);
};

// "tuesday": once, 25 bars at half the speed, 75 seconds. Bars 0 one piano, 8 the others join, 16 all the sky there is, 22 what is left.
const tuesday = () => {
  const { at, write } = score(25, 4), R = rng(2), p = players(at, R);
  p.strike(0, DRIFT, 'rhodes', 1.1, 0, { rv: .35, pan: .1 });
  for (let c = 0; c < 8; c++) { const [root, hand] = CITY[c]; at(c * 4, (d, t) => d.hit('rhodes', t, .14, { n: root, d: 3, re: .6, pan: -.3, rv: .25 })); if (c > 1) for (const [q, i] of [[1, 0], [1.5, 1], [2.5, 2], [3, 1]]) at(c * 4 + q, (d, t) => d.hit('rhodes', t, .055, { n: hand[i], d: 1.6, re: .5, pan: -.35 + i * .15, rv: .3 })); }
  p.air(4, 4, 4, .7);
  // Bars 8 to 16: a day, taken slowly.
  p.air(8, 8, 8, .9); p.air(8, 8, 8, 1.1, 'strings', 0); p.harp(8, 8, 8, .7, .5); p.harp(12, 12, 4, .7, .25); p.bass(8, 8, 8, .85); p.sing(8, ABOVE, 'aah', .95); p.strike(8, ABOVE, 'rhodes', .6); p.keys(8, 8, 8, .6, [[0, 3, 1], [2, 2, .6]]); p.sing(12, ABOVE.filter(e => e[0] >= 16).map(([q, n, l]) => [q - 16, n, l]), 'strings', .7, 0, { off: .4, pan: -.3 });
  p.drums(8, 4, [['K...............', 'K.......k.......'], [X], ['h...h...h...h...']], .7); p.drums(12, 3, [['K.....k.K.......'], ['........S.......'], ['h.h.h.h.h.h.h.h.']], .85); p.drums(15, 1, [['K.......K.......'], ['........s.s.sSSS'], ['B...b...B...B.B.']], .9); at(60, (d, t) => d.hit('lift', t, .16, { rv: .4 }));
  // Bars 16 to 22: it goes. The tune is in four places at once, from the bottom of the strings to the top of the voice.
  const HIGH = DRIFT.filter(e => e[0] < 24); at(64, (d, t) => { d.hit('splash', t, .2, { rv: .5 }); d.hit('sky', t, .4, { rv: .4 }); }); at(80, (d, t) => d.hit('splash', t, .14, { rv: .5 }));
  p.sing(16, HIGH, 'strings', 1.25, 12, { off: .2, pan: .3, rv: .4 }); p.sing(16, HIGH, 'strings', 1.1, 0, { off: 1, pan: -.3, rv: .4 }); p.sing(16, HIGH, 'aah', 1.1, 12, { rv: .5 }); p.sing(16, HIGH, 'neon', .4, 0, { lp: 2600, rv: .4 }); p.strike(16, HIGH, 'spark', .6, 12);
  p.air(16, 0, 6, 1.7, 'strings', 0); p.air(16, 0, 6, 1.5); p.harp(16, 0, 6, 1.1, .25); p.keys(16, 0, 6, .9, [[0, 2, 1], [2, 2, .8]]); p.bass(16, 0, 6, 1.15); p.drums(16, 6, [['K.....k.K..K....', 'K.....k.K.......'], ['....S.......S...', '....S.......S.sS'], ['H.h.H.h.H.h.H.h.'], ['B.........b.....']], 1);
  for (let c = 0; c < 3; c++) at((16 + c * 2) * 4, (d, t) => hold(d, 'strings', t, CITY[c * 2][0] + 24, 7.6 * d.b, .06, { at: 1.4, re: 1.2, to: CITY[c * 2][0] + (c === 1 ? 29 : 24), rv: .5 }));
  // Bar 22: held breath, then home, and the last note of the tune is still the one that leans.
  p.sing(22, [[0, 79, 1], [1, 77, 1], [2, 75, 1], [3, 77, 1]], 'aah', .8, 0, { rv: .6 }); p.strike(22, [[0, 79, 1], [1, 77, 1], [2, 75, 1], [3, 77, 1]], 'rhodes', 1); p.air(22, 6, 1, 1.1, 'strings', 0);
  at(92, (d, t) => { d.hit('splash', t, .05, { rv: .6 }); hold(d, 'fretless', t, 39, 5.4, .16, { at: .05, re: 3, lp: 600, rv: .3 }); [51, 58, 62, 65, 67, 74].forEach((n, i) => { d.hit('glass', t, .05, { n, d: 6, at: .3, re: 4.4, loop: 1, off: R() * 2, pan: (i - 2.5) * .35, rv: .6 }); d.hit('strings', t, .04, { n, d: 6, at: .5, re: 4.6, loop: 1, off: R() * 2, pan: (2.5 - i) * .35, rv: .6 }); }); }); p.strike(23, [[0, 74, 4], [4.5, 79, 1], [5.25, 82, 3]], 'rhodes', .9, 0, { rv: .6 });
  return record({ bpm: 80, bars: 25, seed: 4, echo: .75, feed: .25, room: .45, loud: .1, once: true, kit: ['rhodes', 'fretless', 'glass', 'garden', 'aah', 'strings', 'spark', 'neon', 'heel', 'snap', 'tick', 'sky', 'splash', 'lift'] }, write);
};

export const PIECES = { skyline: { make: skyline, loop: true }, chase: { make: chase, loop: true }, carry: { make: carry, loop: true }, tuesday: { make: tuesday, loop: false } };
