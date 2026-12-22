// The music for the platformer's last world, "Almost Morning", written out as notes. A handful of tiny
// samples are made here from sines and noise, then pitched, panned and sent through one echo and one
// grainy reverb, as a PS1 sound chip did. The game plays the .mp3 files beside this one. After a change
// here, run `node bake.mjs` to make them again.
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
const held = (parts, wob, breath = 0, rate = 5) => { const f = Math.round(C4 * 3) / 3; let y = 0; return sample(3, (t, R) => { const p = TAU * f * t + wob * Math.sin(TAU * rate * t); let v = 0; for (const [h, g] of parts) v += g * Math.sin(h * p); y += ((R() * 2 - 1) - y) * .4; return v + y * breath; }); };
const MAKE = {
  // Paper: a string with a sheet laid across it, pipes rolled out of card, a fold, a tap, a tear.
  koto: () => { const d = string(1.5, .994, .6); return d.map((v, i) => v + .25 * Math.tanh(5 * v) * Math.exp(-i / SR * 14)); },
  pipes: () => held([[1, 1], [2, .1], [3, .12]], .04, .3, 14 / 3),
  fold: () => { let y = 0; return sample(.32, (t, R) => { const x = R() * 2 - 1; y += (x - y) * .7; return (x - y) * (Math.sin(Math.PI * t / .32) ** 2) * (.35 + .65 * (Math.sin(TAU * (30 * t + 60 * t * t)) > .2 ? 1 : 0)); }); },
  tapped: () => sample(.07, (t, R) => ((R() - .5) * .8 + Math.sin(TAU * 430 * t) * .5) * Math.exp(-t * 85)),
  low: () => struck(1.6, [[1, .8, 2.6], [2, .36, 4], [3, .14, 7]]),
  // Light: something under the horizon, something over it, and a bird.
  dawn: () => crowd((f, h) => 1 / h ** 1.8 / (1 + (f / 1200) ** 2), .003, 307),
  strings: () => crowd((f, h) => 1 / h ** 1.05 / (1 + (f / 2400) ** 2), .0032, 311),
  sun: () => crowd((f, h) => (h & 1 ? 1 : .3) / h, .005, 313),
  bird: () => sample(.16, t => { const e = Math.sin(Math.PI * t / .16) ** 1.4; return e * Math.sin(TAU * (2300 * t + 2600 * t * t) + 1.6 * Math.sin(TAU * 34 * t)); }),
  child: () => struck(4.5, [[1, .8, 1.1], [3.98, .12, 4], [6.9, .07, 9], [12.4, .03, 24]]),
  someone: () => held([[1, 1], [2, .42], [3, .12], [4, .09], [5, .02]], .06, .06),
  // One instrument from each world, for one note each, at the very end.
  comb: () => { const d = struck(2, [[1, .7, 2.4], [2.005, .12, 5], [6.27, .2, 11], [17.55, .05, 40]]), R = rng(3); for (let i = 0; i < 90; i++) d[i] += (R() - .5) * .22 * (1 - i / 90); return d; },
  pan: () => sample(1.6, t => { const w = TAU * C4 * t; return (Math.sin(w + .5 * Math.exp(-t * 9) * Math.sin(w)) * .7 * Math.exp(-t * 3.4) + .42 * Math.sin(2.004 * w) * Math.exp(-t * 4.2) * (1 - Math.exp(-t * 60)) + .16 * Math.sin(3.01 * w) * Math.exp(-t * 7) + .07 * Math.sin(4.9 * w) * Math.exp(-t * 16)) * Math.min(1, t * 600); }),
  parlour: () => { const P = [[1, .7, 1.7], [2.002, .4, 2.3], [3.008, .24, 3], [4.02, .13, 4], [5.04, .08, 5.5], [6.07, .05, 7], [8.15, .025, 10]]; return struck(2.8, P.flatMap(([r, g, k]) => [[r, g * .5, k], [r * 1.0032, g * .3, k * .9], [r * .9975, g * .25, k * .8]])); },
  rods: () => { const d = struck(3, [[1, .6, 1.8], [2.92, .28, 3.4], [5.71, .13, 7], [9.3, .05, 15]]), R = rng(13); for (let i = 0; i < 200; i++) d[i] += (R() - .5) * .2 * Math.exp(-i / 50); return d; },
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

// ---- The tunes of the four worlds before this one, as [beat, note, beats long], as they were first written.
const ONE = [[0, 69, .75], [.75, 72, .5], [1.5, 69, .5], [2.25, 74, 1.25], [3.5, 72, .5], [4, 69, .75], [4.75, 71, .5], [5.5, 67, 1.5], [8, 69, .75], [8.75, 72, .5], [9.5, 74, .5], [10.25, 79, 1.25], [11.5, 76, .5], [12, 77, .75], [12.75, 76, .5], [13.5, 72, 2]];
const ONEB = [[16, 68, .75], [16.75, 72, .5], [17.5, 68, .5], [18.25, 77, 1.25], [19.5, 75, .5], [20, 74, .75], [20.75, 70, .5], [21.5, 67, 1.5], [24, 69, 3]];
const h = 1 / 3, l = 2 / 3, TWO = [[0, 74, l], [l, 78, h], [1, 81, 1], [2 + l, 78, h], [3, 76, l], [3 + l, 78, h], [4, 79, 1], [5, 76, l], [5 + l, 74, h], [7, 71, 1], [8, 76, l], [8 + l, 79, h], [9, 83, 1], [10 + l, 79, h], [11, 78, l], [11 + l, 79, h], [12, 81, 1], [13, 79, l], [13 + l, 76, h], [15, 76, 1],
  [16, 74, l], [16 + l, 78, h], [17, 81, 1], [18 + l, 83, h], [19, 86, 1], [20, 83, l], [20 + l, 81, h], [21, 79, 1], [23, 76, 1], [24, 79, 1], [25, 76, l], [25 + l, 72, h], [26, 74, 1.6], [28, 76, 1], [29, 74, l], [29 + l, 71, h], [31, 69, 1]];
const THREE = [[0, 75, 2], [2, 72, 1], [3, 73, 1.5], [4.5, 72, .5], [5, 70, 1], [6, 72, 2], [8, 65, 1], [9, 70, 2.5], [12, 72, 1], [13, 73, 1], [14, 75, 1], [15, 77, 2], [17, 75, 1], [18, 73, 1], [19, 72, 1], [20, 70, 1], [21, 67, 2.5]];
const FOUR = [[0, 71, 1], [1, 74, 1], [2, 71, 1], [3, 76, 2], [5, 74, 1], [6, 71, 1], [7, 69, 1], [8, 67, 1], [9, 69, 2.5], [12, 71, 1], [13, 74, 1], [14, 71, 1], [15, 79, 2], [17, 76, 1], [18, 74, 1], [19, 71, 1], [20, 69, 1], [21, 67, 2.5]];
// All of them moved to G, so that they can be remembered in the same room. `lost` takes the last note away.
const move = (notes, up, q0 = 0) => notes.map(([q, n, s]) => [q + q0, n + up, s]), lost = notes => notes.slice(0, -1);
const T1 = move([...ONE, ...ONEB], 2), T2 = move(TWO, -7), T3 = move(THREE, -1), T4 = FOUR;
// Chords: bass note, then the hand above it, then how many beats.
const G = [43, [55, 59, 62, 66]], AG = [43, [57, 61, 64, 69]], Em = [40, [55, 59, 62, 67]], Eb = [39, [55, 58, 62, 67]], F = [41, [57, 60, 64, 69]], C = [36, [55, 60, 64, 67]], Am = [45, [55, 60, 64, 67]], Ds = [38, [55, 57, 62, 67]], D7 = [38, [54, 57, 60, 66]], GB = [35, [55, 59, 62, 67]], GD = [38, [55, 59, 62, 67]], D = [38, [54, 57, 62, 66]], G6 = [43, [55, 59, 62, 67]];
const H1 = [G, AG, G, Em, Eb, F, G, AG], H2 = [G, C, Am, Ds, Em, C, F, Ds], H3 = [GB, Am, Em, Ds, C, Em, Am, D7], H4 = [G6, C, GD, D, G6, C, D, C];

// A score is filled in by beat, then handed to the desk a bar at a time.
const score = (bars, beats) => { const plan = Array.from({ length: bars }, () => []); return { at: (q, fn) => { const k = Math.floor(q / beats + 1e-6); if (k >= 0 && k < bars) plan[k].push([q - k * beats, fn]); }, write: (d, k, t) => { for (const [q, fn] of plan[k]) fn(d, t + q * d.b); } }; };
const hold = (d, k, t, n, s, g, o = {}) => d.hit(k, t, g, { n, d: s, at: Math.min(.09, s * .3), re: Math.min(.2, s * .4), loop: 1, ...o });

// "almost": 240 beats at 96, which is 150 seconds. Beats 0 first grey, 16 the first world, 48 the second, 80 the third,
// 104 the fourth, 128 nothing but a bird, 144 the first again, 176 the second, 208 the third and fourth at once,
// which turn out to fit, and 232 a held breath. Not one of the tunes gets to its last note.
const almost = () => {
  const { at, write } = score(60, 4), R = rng(55);
  const koto = (q0, notes, g = .26, up = 0) => { for (const [q, n, s] of notes) at(q0 + q, (d, t) => { d.hit('koto', t + R() * .012, g * (.9 + .2 * R()), { n: n + up, pan: -.2, rv: .4, dl: .15 }); d.hit('child', t, g * .3, { n: n + up + 12, pan: .3, rv: .6 }); }); };
  const pipes = (q0, notes, g = .1, up = 0, pan = .25) => { for (const [q, n, s] of notes) at(q0 + q, (d, t) => hold(d, 'pipes', t, n + up, s * d.b * .95, g, { pan, rv: .55, dl: .12 })); };
  // The ground: one low note and a few folded ones to a chord. `span` is three or four beats.
  const ground = (q0, chords, span, g = 1) => chords.forEach(([root, hand], c) => { const T = q0 + c * span; at(T, (d, t) => { d.hit('low', t, .12 * g, { n: root < 38 ? root + 12 : root, rv: .2 }); hand.forEach((n, i) => d.hit('dawn', t, .05 * g, { n, d: span * 1.3 * d.b, at: span * .35 * d.b, re: span * .45 * d.b, loop: 1, off: R() * 2, pan: (i - 1.5) * .45, rv: .7 })); }); const pat = span === 3 ? [[1, 1], [2, 2]] : c & 1 ? [[1, 1], [2.5, 3]] : [[1.5, 2], [2.5, 1], [3.25, 3]]; for (const [q, i] of pat) at(T + q, (d, t) => d.hit('koto', t, .085 * g, { n: hand[i], pan: .4 - i * .15, rv: .35 })); });
  // Paper hands: a tap, a fold, a fold turning over. Fewer of them each time round.
  const paper = (q0, q1, g = 1, keep = 1) => { for (let q = q0; q < q1; q += .5) if (R() < keep) { const b = (q - q0) % 4; if (b === 1 || b === 3) at(q, (d, t) => d.hit('fold', t, .11 * g, { n: b === 3 ? 62 : 58, pan: b - 2 ? (b - 2) * .5 : 0, rv: .2 })); else if (b % 1 || b === 0) at(q + .02, (d, t) => d.hit('tapped', t, (b ? .05 : .1) * g, { n: 60 + (b * 2 & 3), pan: -.4 + b * .2, rv: .15 })); } };
  const light = (q0, len, notes, g) => at(q0, (d, t) => notes.forEach((n, i) => d.hit('sun', t, g, { n, d: len * d.b, at: len * .6 * d.b, re: len * .35 * d.b, loop: 1, off: R() * 2, hp: 900, pan: (i - 1) * .7, rv: .9 })));

  ground(0, [C, G, C, Ds], 4, .8); light(0, 18, [79, 83, 86], .008); paper(8, 16, .6, .6);
  ground(16, H1, 4); paper(16, 48); koto(16, lost(T1)); 
  ground(48, H2, 4); paper(48, 80, .95, .9); pipes(48, lost(T2), .11); koto(48, lost(T2).filter(e => e[0] % 1 === 0), .13);
  ground(80, H3, 3); paper(80, 104, .5, .35); koto(80, lost(T3), .25); pipes(80, lost(T3).filter(e => e[2] >= 1.5), .06, -12, -.4);
  ground(104, H4, 3, .95); light(104, 25, [83, 86, 90], .01); pipes(104, lost(T4), .11); koto(104, lost(T4), .12, -12);
  // Beats 128 to 144, 80 to 90 seconds. Everything listens. One bird has learned the only rhythm that was ever awake in the
  // first house, and has no idea what it means.
  for (let i = 0; i < 15; i++) at(128 + (.45 + i * .6) / .625, (d, t) => { d.hit('bird', t, i & 1 ? .085 : .11, { n: i & 1 ? 58 : 60, pan: .45, rv: .5 }); });
  ground(144, H1, 4, 1.05); paper(144, 176, .8, .7); light(144, 32, [79, 83, 88], .01); koto(144, lost(T1), .24); pipes(144, lost(T1).filter(e => e[2] >= 1), .08, 12, .4);
  ground(176, H2, 4, 1.05); paper(176, 208, .6, .5); light(176, 33, [81, 86, 91], .013); pipes(176, lost(T2), .11); koto(176, lost(T2), .15, 12);
  ground(208, H4, 3, 1.05); light(208, 26, [83, 86, 91], .015); koto(208, lost(T3), .22, 0); pipes(208, lost(T4), .12, 0, .35);
  ground(232, [C, Ds], 4, .7);
  return record({ bpm: 96, bars: 60, beats: 4, seed: 5, echo: .75, feed: .3, room: .42, loud: .08, kit: ['koto', 'pipes', 'fold', 'tapped', 'low', 'dawn', 'sun', 'bird', 'child'] }, write);
};

// "goodnight": once, 100 seconds. Beats here are seconds. A letter, read until 38. First light. Morning from 44, which stops at
// 60 on one note. Then the lullaby from 64, slowly, with nothing missing, so that its last note falls on 88.
const goodnight = () => {
  const { at, write } = score(50, 2), R = rng(88), s = 24 / 21, when = q => 64 + q * s;
  const box = (T, n, g = .26, o = {}) => at(T, (d, t) => d.hit('child', t, g, { n: n + 12, pan: .05, rv: .45, ...o }));
  for (const [T, n, g] of [[1.5, 71, .9], [2.9, 74, 1], [4.3, 71, .85], [7.4, 76, 1], [10.2, 74, .8], [13.4, 71, .9], [14.8, 69, .85], [16.2, 67, .8], [19.6, 69, .9], [24, 71, .9], [25.3, 74, 1], [26.6, 71, .85], [29.2, 79, 1], [31.6, 76, .85], [34, 74, .8], [35.2, 71, .7], [36.4, 69, .6]]) box(T, n, .25 * g); for (const [T, n] of [[7.4, 60], [19.6, 57], [29.2, 60]]) box(T, n, .08);
  at(38.6, (d, t) => { for (const [n, p] of [[55, -.5], [62, .5]]) d.hit('dawn', t, .02, { n, d: 6.5, at: 4, re: 1.5, loop: 1, off: R() * 2, pan: p, rv: .8 }); }); at(41.4, (d, t) => d.hit('bird', t, .03, { pan: .5, rv: .9 })); at(42, (d, t) => d.hit('bird', t, .024, { n: 58, pan: .5, rv: .9 }));
  // Morning. It is lovely, and it is coming whether or not everyone is ready.
  const DAY = [[44, C, 55], [47.2, G6, 59], [50.4, Am, 60], [53.6, Em, 64], [56.8, Ds, 67]]; DAY.forEach(([T, [root, hand]], c) => at(T, (d, t) => { const u = (c + 1) / 5, len = c === 4 ? 3.2 : 4, o = { d: len, at: c === 4 ? 1.6 : 1.3, re: c === 4 ? .04 : 1.1, loop: 1 }; d.hit('strings', t, .1 * u, { n: root, ...o, off: R() * 2, lp: 900, rv: .3 }); hand.forEach((n, i) => { d.hit('strings', t, .125 * u, { n: n + (c > 2 ? 12 : 0), ...o, off: R() * 2, lp: 1200 + u * 3200, pan: (i - 1.5) * .5, rv: .35 }); d.hit('dawn', t, .1 * u, { n, ...o, off: R() * 2, pan: (1.5 - i) * .5, rv: .35 }); if (c > 1) d.hit('sun', t, .03 * u, { n: n + 24, ...o, off: R() * 2, hp: 1000, pan: (i - 1.5) * .6, rv: .4 }); }); d.hit('low', t, .2 * u, { n: root < 38 ? root + 12 : root, d: Math.min(3, len), re: .2, rv: .2 }); }));
  for (const [q, n, l] of T1) if (q < 13.5) at(44.8 + q * 1.06, (d, t) => { const u = .3 + q / 18; hold(d, 'pipes', t, n, l * 1.06 * .95, .2 * u, { pan: .3, rv: .4 }); if (q > 7) hold(d, 'strings', t, n + 12, l * 1.06, .15 * u, { off: R() * 2, pan: -.3, lp: 4500, rv: .35 }); }); for (const [T, g] of [[52, .04], [52.6, .05], [54.4, .04], [55, .05], [57.1, .05], [57.7, .06], [58.3, .06], [58.9, .06]]) at(T, (d, t) => d.hit('bird', t, g, { n: 58 + (T * 10 & 3), pan: .6 - (T - 52) * .15, rv: .4 }));
  at(58.6, (d, t) => d.hit('someone', t, .12, { n: 74, d: 5.2, at: 1.2, re: 1.6, loop: 1, lp: 1500, rv: .35 }));
  // Whole. Nothing is late and nothing is wrong, and nobody hurries.
  const HOME = [G6, C, GD, D, G6, C, D]; HOME.forEach(([root, hand], c) => { const u = Math.min(1, c / 5); [[0, 0], [1, 1], [2, 2]].forEach(([q, i]) => at(when(c * 3 + q), (d, t) => { d.hit('koto', t, .13, { n: hand[i], pan: -.3 + q * .2, rv: .35 }); if (!q) d.hit('low', t, .2, { n: root < 38 ? root + 12 : root, rv: .25 }); })); at(when(c * 3), (d, t) => hand.slice(0, 3).forEach((n, i) => { d.hit('dawn', t, .045 + u * .03, { n, d: 4.4, at: .9, re: 1.2, loop: 1, off: R() * 2, pan: (i - 1) * .7, rv: .6 }); if (c > 2) d.hit('strings', t, .012 + u * .014, { n: n + 12, d: 4.3, at: 1, re: 1.1, loop: 1, off: R() * 2, lp: 2000, pan: (1 - i) * .7, rv: .6 }); })); });
  for (const [q, n, l] of lost(T4)) { box(when(q), n, .25); at(when(q), (d, t) => { hold(d, 'someone', t, n - 12, l * s * .97, .1, { lp: 1400, rv: .25 }); if (q >= 12) hold(d, 'pipes', t, n, l * s * .97, .05, { pan: .35, rv: .5 }); }); }
  // The last note, and with it the four that went missing: one from each world, each on its own instrument.
  at(88, (d, t) => { d.hit('child', t, .28, { n: 79, pan: .05, rv: .5 }); d.hit('someone', t, .1, { n: 55, d: 6, at: .1, re: 4.5, loop: 1, lp: 1300, rv: .3 }); d.hit('low', t, .26, { n: 43, rv: .3 }); d.hit('comb', t, .13, { n: 74, pan: -.6, rv: .6 }); d.hit('pan', t, .11, { n: 62, pan: .6, rv: .6 }); d.hit('parlour', t, .15, { n: 67, pan: -.25, rv: .6 }); d.hit('rods', t, .11, { n: 71, pan: .3, rv: .6 }); [43, 55, 59, 62, 67].forEach((n, i) => d.hit('dawn', t, .05, { n, d: 11.5, at: .5, re: 9.5, loop: 1, off: R() * 2, pan: (i - 2) * .4, rv: .7 })); });
  return record({ bpm: 60, bars: 50, beats: 2, seed: 1, echo: s / 2, feed: .15, room: .42, loud: .08, once: true, kit: ['child', 'dawn', 'strings', 'sun', 'bird', 'koto', 'low', 'pipes', 'someone', 'comb', 'pan', 'parlour', 'rods'] }, write);
};

export const PIECES = { almost: { make: almost, loop: true }, goodnight: { make: goodnight, loop: false } };
