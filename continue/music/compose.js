// The music for Continue?, written out as notes and played on tiny samples made here from sines and noise,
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
const held = (parts, wob, breath = 0) => { const f = Math.round(C4 * 3) / 3; let y = 0; return sample(3, (t, R) => { const p = TAU * f * t + wob * Math.sin(TAU * 17 / 3 * t); let v = 0; for (const [h, g] of parts) v += g * Math.sin(h * p); y += ((R() * 2 - 1) - y) * .35; return v + y * breath; }); };
const saws = (n, k) => Array.from({ length: n }, (_, i) => [i + 1, 1 / (i + 1) ** k]);
const MAKE = {
  // The fight: synth brass, a picked bass, harpsichord, a string section that saws, a big kit.
  brass: () => held(saws(16, .9), .05),
  bows: () => crowd((f, h) => 1 / h ** .85 / (1 + (f / 3800) ** 2), .0028, 61),
  pick: () => { const d = string(1, .996, .8); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); return d.map((v, i) => { const t = i / SR, w = TAU * C4 * t; return Math.tanh(2.2 * (v / m * .7 + .6 * Math.sin(w + .8 * Math.sin(w)) * Math.exp(-t * 2.2))) * .7; }); },
  quill: () => { const a = string(1.3, .998, 1), b = string(1.3, .996, 1); return a.map((v, i) => { const j = i * 2; return v + (j < b.length ? b[j] * .55 : 0); }); },
  boot: () => sample(.32, t => Math.tanh(1.8 * (Math.sin(TAU * (48 * t + 7 * (1 - Math.exp(-t * 45)) / 3)) * Math.exp(-t * 9) + .4 * Math.exp(-t * 500)))),
  crack: () => { let p = 0; return sample(.3, (t, R) => { const x = R() * 2 - 1, v = x - p * .35; p = x; const gate = t < .17 ? 1 : Math.exp(-(t - .17) * 60); return Math.tanh(1.6 * (v * (.7 * Math.exp(-t * 22) + .22 * gate) + Math.sin(TAU * (196 * t + 1.5 * (1 - Math.exp(-t * 55)))) * Math.exp(-t * 22) * .8)); }); },
  tss: () => { let p = 0, q = 0; return sample(.07, (t, R) => { const x = R() * 2 - 1, v = x - 1.8 * p + .85 * q; q = p; p = x; return v * Math.exp(-t * 60); }); },
  crash: () => { let p = 0; return sample(1.6, (t, R) => { const x = R() * 2 - 1, v = x - p * .9; p = x; let m = 0; for (const f of [2130, 3170, 4410, 5870, 7310]) m += Math.sin(TAU * f * t + 2.2 * Math.sin(TAU * f * .39 * t)); return (v * .7 + m * .1) * Math.exp(-t * 3.6); }); },
  timp: () => struck(1.2, [[1, .8, 4], [1.5, .35, 5], [1.99, .25, 7], [2.44, .12, 9]]),
  // The town: an ocarina, a guitar, a squeezebox with two reeds that disagree, bells, a tuba, a jingle, a second voice.
  oca: () => held([[1, 1], [2, .09], [3, .05]], .05, .1),
  gut: () => string(1.7, .994, .32),
  wheeze: () => { const a = held(saws(9, .75), .01, .02), f = Math.round(C4 * 3 + 4) / 3; return a.map((v, i) => { let w = 0; for (let h = 1; h < 8; h++) w += Math.sin(TAU * h * f * i / SR) / h ** .8; return v + w * .8; }); },
  bells: () => struck(1.8, [[1, .7, 2.6], [2.756, .3, 5], [5.404, .14, 10], [13.3, .05, 30]]),
  tuba: () => held([[1, 1], [2, .7], [3, .35], [4, .15], [5, .06]], .01, .015),
  jingle: () => { let p = 0; return sample(.2, (t, R) => { const x = R() * 2 - 1, v = x - p; p = x; let m = 0; for (const f of [5230, 6370, 7910, 8840]) m += Math.sin(TAU * f * t); return (v * .5 + m * .25) * Math.exp(-t * 22) * Math.min(1, t * 300); }); },
  // The cathedral: boys and men who never breathe in, a small organ with three stops, a pane being tapped, a drop
  // of rain leaving the floor, and drums the size of doors.
  boys: () => crowd((f, h) => (.5 * peak(f, 350, 220) + peak(f, 900, 260) + .45 * peak(f, 1250, 200) + .3 * peak(f, 2900, 450)) / h ** .4, .003, 401),
  men: () => crowd((f, h) => (peak(f, 330, 230) + .7 * peak(f, 640, 200) + .2 * peak(f, 2500, 400)) / h ** .5, .0036, 409),
  stopped: () => held([[1, 1], [3, .2], [5, .05]], .006, .035),
  principal: () => held([[1, .8], [2, .7], [3, .35], [4, .45], [6, .22], [8, .26], [12, .08], [16, .06]], .006, .015),
  pane: () => struck(3, [[1, .6, 1.5], [2.32, .3, 2.4], [4.25, .2, 4], [6.63, .1, 7]]),
  upward: () => sample(.2, t => Math.sin(TAU * (500 * t + 2600 * t * t + 6000 * t ** 3)) * Math.sin(Math.PI * t / .2) ** 1.5),
  doors: () => sample(.9, (t, R) => Math.tanh(1.6 * (Math.sin(TAU * (58 * t + 1.6 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 5.5) + .35 * Math.sin(TAU * 133 * t) * Math.exp(-t * 11) + (R() - .5) * .5 * Math.exp(-t * 90)))),
  toms: () => sample(.5, (t, R) => Math.sin(TAU * (112 * t + 1.4 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 9) + .3 * Math.sin(TAU * 236 * t) * Math.exp(-t * 17) + (R() - .5) * .4 * Math.exp(-t * 110)),
  // The orchard: little tines in a tin lid, two soft reeds, warm air under them, and the same tines and a cup
  // recorded backward, so that they swell up to the moment they were struck and stop.
  tines: () => struck(3, [[1, .9, 1.7], [3.01, .12, 4], [6.2, .1, 9], [9.7, .04, 22]]),
  reed: () => held([[1, 1], [2, .05], [3, .42], [4, .05], [5, .16], [7, .07], [9, .03]], .025, .05),
  lowreed: () => held([[1, .55], [2, .9], [3, .7], [4, .35], [5, .28], [6, .14], [7, .1], [8, .06]], .02, .03),
  linen: () => crowd((f, h) => 1 / h ** 1.5 / (1 + (f / 1500) ** 2), .0024, 601),
  senit: () => MAKE.tines().reverse(),
  puc: () => struck(1.5, [[1, .7, 4], [2.74, .35, 7], [5.2, .15, 12]]).reverse(),
  // The peel: a fairground whistle, plucked cellos, a wood block, a small tight drum, a paring knife going round,
  // and those that are needed the other way round as well.
  whistle: () => held([[1, 1], [2, .3], [3, .12], [4, .05]], .12, .22),
  cello: () => { const d = string(.9, .988, .5); return d.map((v, i) => v * Math.exp(-i / SR * 2.5)); },
  block: () => struck(.14, [[3.1, .8, 38], [5.03, .4, 55]]),
  skin: () => sample(.3, (t, R) => Math.tanh(1.6 * (Math.sin(TAU * (92 * t + 1.9 * (1 - Math.exp(-t * 42)))) * Math.exp(-t * 13) + (R() - .5) * .7 * Math.exp(-t * 60)))),
  knife: () => { let p = 0; return sample(.42, (t, R) => { const x = R() * 2 - 1, v = x - p; p = x; const u = t / .42; return (v * .5 + .3 * Math.sin(TAU * (2100 * t + 1900 * t * t)) + .2 * Math.sin(TAU * (3350 * t + 2600 * t * t))) * Math.sin(Math.PI * u) ** 1.5 * (.6 + .4 * Math.sin(TAU * 62 * t)); }); },
  brush: () => { let p = 0; return sample(.12, (t, R) => { const x = R() * 2 - 1, v = x - p * .8; p = x; return v * Math.exp(-t * 32); }); },
  ollec: () => MAKE.cello().reverse(),
  niks: () => MAKE.skin().reverse(),
  hsurb: () => { let p = 0; return sample(1.8, (t, R) => { const x = R() * 2 - 1, v = x - p * .85; p = x; return v * Math.exp(-t * 3.2); }).reverse(); },
  // Penny Row: a concertina, a tin whistle, a mandolin, a bass made from a washtub, spoons, a washboard, a boot on
  // planks, a bottle, the sea, and a pencil that hisses at the pitch it means. Then a viola and a horn to ink it in.
  squeeze: () => { const a = held([[1, .5], [2, .6], [3, .55], [4, .3], [5, .34], [6, .16], [7, .18], [9, .1]], .012, .03), f = Math.round(C4 * 6 + 2) / 3; return a.map((v, i) => { const w = TAU * f * i / SR; return v + .35 * Math.sin(w) + .2 * Math.sin(2 * w) + .12 * Math.sin(3 * w); }); },
  tinny: () => held([[1, 1], [2, .4], [3, .1], [4, .06]], .07, .16),
  mando: () => { const a = string(1.1, .993, .9), b = string(1.1, .991, .8); return a.map((v, i) => { const j = i * 1.004, m = Math.floor(j), u = j - m; return v + (m + 1 < b.length ? b[m] * (1 - u) + b[m + 1] * u : 0); }); },
  tub: () => { const d = string(.8, .985, .25); return d.map((v, i) => { const t = i / SR; return Math.tanh(1.5 * (v + .5 * Math.sin(TAU * C4 * t) * Math.exp(-t * 6) + .25 * Math.sin(TAU * 2 * C4 * t) * Math.exp(-t * 9))); }); },
  spoons: () => struck(.09, [[6.1, .6, 60], [9.7, .5, 75], [14.3, .4, 95]]),
  washboard: () => { let p = 0; return sample(.13, (t, R) => { const x = R() * 2 - 1, v = x - p * .9; p = x; return v * (.25 + .75 * ((t * 90) % 1 < .3)) * Math.sin(Math.PI * t / .13); }); },
  planks: () => sample(.3, (t, R) => Math.tanh(1.5 * (Math.sin(TAU * (74 * t + 1.1 * (1 - Math.exp(-t * 50)))) * Math.exp(-t * 15) + .4 * Math.sin(TAU * 187 * t) * Math.exp(-t * 28) + (R() - .5) * .5 * Math.exp(-t * 80)))),
  clack: () => sample(.16, (t, R) => Math.tanh(1.6 * ((R() - .5) * 1.5 * Math.exp(-t * 34) + Math.sin(TAU * 310 * t) * Math.exp(-t * 40) + .4 * Math.sin(TAU * 742 * t) * Math.exp(-t * 55)))),
  bottle: () => struck(.5, [[4.02, .7, 11], [7.31, .3, 18], [11.9, .15, 30]]),
  sea: () => { let y = 0, z = 0; return sample(4.5, (t, R) => { y += ((R() * 2 - 1) - y) * .25; z += (y - z) * (.1 + .5 * Math.sin(Math.PI * t / 4.5) ** 2); return z * Math.sin(Math.PI * t / 4.5) ** 2; }); },
  pencil: () => { let y = 0, p = 0; return sample(3, (t, R) => { const x = R() * 2 - 1, h = x - p; p = x; y += (x - y) * .012; const s = Math.abs(Math.sin(Math.PI * 7 * t)) ** .7; return s * (Math.sin(TAU * C4 * t) * y * 9 + Math.sin(TAU * 2 * C4 * t) * y * 4 + h * .09); }); },
  viola: () => held(Array.from({ length: 13 }, (_, i) => [i + 1, [1, .8, .7, .5, .55, .3, .2, .22, .14, .1, .08, .06, .05][i]]), .13, .03),
  horn: () => held([[1, 1], [2, .55], [3, .3], [4, .14], [5, .06]], .03, .02),
  // The campfire: a very small guitar, something enormous a long way off, sparks, the lights in the sky, a disc turning,
  // and a person whistling through their teeth.
  uke: () => { const d = string(1.1, .988, .4); return d.map((v, i) => v * (1 + .3 * Math.exp(-i / SR * 30))); },
  yonder: () => held([[1, 1], [2, .5], [3, .12], [4, .2], [5, .04]], .035, .05),
  ember: () => { let p = 0; return sample(.05, (t, R) => { const x = R() * 2 - 1, v = x - p * .7; p = x; return v * (Math.exp(-t * 260) + .4 * Math.exp(-Math.abs(t - .021) * 700)); }); },
  aurora: () => crowd((f, h) => (.4 / h + peak(f, 1900, 380) + .7 * peak(f, 3300, 500)) / (1 + (f / 4000) ** 4), .0042, 1009),
  disc: () => sample(2.5, t => { let v = 0; for (const [f, g] of [[2093, .5], [3136, .35], [4186, .25], [5274, .15]]) v += g * Math.sin(TAU * f * t + .6 * Math.sin(TAU * 3 * t)); return v * Math.sin(Math.PI * t / 2.5) ** 2; }),
  lips: () => { let y = 0; const f = Math.round(C4 * 3) / 3; return sample(3, (t, R) => { y += ((R() * 2 - 1) - y) * .5; return Math.sin(TAU * f * t + .14 * Math.sin(TAU * 17 / 3 * t)) * (.9 + y * .5) + y * .16; }); },
  // 1999, in the menu: two square waves, a triangle, hiss for drums, a cowbell, and one orchestra, pressed flat.
  square: () => held(Array.from({ length: 11 }, (_, i) => [2 * i + 1, 1 / (2 * i + 1)]), 0),
  pulse: () => held(Array.from({ length: 20 }, (_, i) => [i + 1, Math.sin(Math.PI * (i + 1) * .25) / (i + 1)]), .02),
  tri: () => held([[1, 1], [3, -1 / 9], [5, 1 / 25], [7, -1 / 49]], 0),
  hiss: () => sample(.1, (t, R) => (R() < .5 ? -1 : 1) * Math.exp(-t * 38)),
  thud: () => sample(.12, t => Math.sin(TAU * (70 * t + 2.4 * (1 - Math.exp(-t * 60)))) > 0 ? Math.exp(-t * 26) : -Math.exp(-t * 26)),
  cow: () => sample(.16, t => ((560 * t % 1 < .5 ? 1 : -1) + (845 * t % 1 < .5 ? 1 : -1)) * Math.exp(-t * 24)),
  tutti: () => { const a = crowd((f, h) => 1 / h ** .7, .004, 1013); return sample(.4, (t, R, i) => (a[i] + (R() - .5) * 2 * Math.exp(-t * 60)) * Math.exp(-t * 7)); },
  // The swarm: three trumpets, a jelly, a band that claps, and fireworks, going up and going off.
  trumpets: () => crowd((f, h) => (h === 1 ? .7 : 1) / h ** .55 / (1 + (f / 3300) ** 3), .0012, 1019),
  jelly: () => sample(.34, t => { const p = TAU * (C4 * t + 7 * Math.sin(TAU * 7 * t) * Math.exp(-t * 9) * .35); return (Math.sin(p) + .4 * Math.sin(2 * p) + .15 * Math.sin(3 * p)) * Math.exp(-t * 9) * Math.min(1, t * 200); }),
  kickoff: () => sample(.22, t => Math.tanh(1.8 * (Math.sin(TAU * (54 * t + 2.2 * (1 - Math.exp(-t * 48)))) * Math.exp(-t * 14) + .3 * Math.exp(-t * 500)))),
  claps: () => { let p = 0; return sample(.2, (t, R) => { const x = R() * 2 - 1, v = x - p * .5; p = x; let e = Math.exp(-t * 26) * .8; for (const u of [0, .011, .023]) if (t >= u) e += Math.exp(-(t - u) * 260); return v * e; }); },
  rocket: () => sample(.5, (t, R) => (Math.sin(TAU * (900 * t + 1500 * t * t)) * .7 + (R() - .5) * .5) * Math.min(1, t * 9) * Math.min(1, (.5 - t) * 30)),
  burst: () => { let y = 0; return sample(1.4, (t, R) => { const x = R() * 2 - 1; y += (x - y) * .35; const s = R() < .012 * Math.exp(-t * 1.5) ? 3 * (R() - .5) : 0; return y * 1.6 * Math.exp(-t * 7) + s * Math.min(1, t * 8) * Math.exp(-t * 2) + Math.sin(TAU * (60 * t + 1.4 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 9); }); },
  // The castle: a horn as long as a hall, light with weight in it, a gong, a very old heart, and wind with no roof to stop it.
  crown: () => held([[1, 1], [2, .8], [3, .55], [4, .36], [5, .22], [6, .13], [7, .08], [8, .05]], .02, .025),
  glow: () => crowd((f, h) => (1 / h ** 1.1 + .35 * peak(f, 1100, 350)) / (1 + (f / 2600) ** 3), .0038, 1103),
  gong: () => sample(5, t => { let v = 0; for (const [r, g, k] of [[.5, .5, .5], [1, .6, .7], [1.38, .4, .9], [1.83, .35, 1.1], [2.41, .3, 1.5], [3.17, .22, 2], [4.35, .15, 3]]) v += g * Math.sin(TAU * C4 * r * t + .4 * Math.sin(TAU * 1.3 * r * t)) * Math.exp(-t * k) * Math.min(1, t * (3 + 12 / r)); return v; }),
  heart: () => sample(.5, t => Math.sin(TAU * (68 * t + 1.1 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 9) + .3 * Math.sin(TAU * 136 * t) * Math.exp(-t * 14)),
  windy: () => { let y = 0, z = 0; return sample(6, (t, R) => { y += ((R() * 2 - 1) - y) * .2; z += (y - z) * (.05 + .1 * Math.sin(Math.PI * t / 6)); return z * Math.sin(Math.PI * t / 6) ** 2; }); },
  // The inn: a music box on the shelf over the fire, and something low and wooden that breathes.
  shelf: () => { const d = struck(5, [[1, .8, 1], [2.004, .1, 2.2], [4.02, .14, 5], [7.9, .05, 16]]), R = rng(27); for (let i = 0; i < 70; i++) d[i] += (R() - .5) * .16 * (1 - i / 70); return d; },
  oak: () => held([[1, 1], [2, .35], [3, .28], [4, .06], [5, .07]], .012, .03),
  blank: () => sample(.5, t => ((C4 * t % 1) < .5 ? .5 : -.5)),
  fiddle: () => { const a = held(saws(12, 1.05), .16); return a; },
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

// A score is filled in by beat, then handed to the desk a bar at a time.
const score = (bars, beats) => { const plan = Array.from({ length: bars }, () => []); return { at: (q, fn) => { const k = Math.floor(q / beats + 1e-6); if (k >= 0 && k < bars) plan[k].push([q - k * beats, fn]); }, write: (d, k, t) => { for (const [q, fn] of plan[k]) fn(d, t + q * d.b); } }; };

// "fight": 16 bars at 140, 27.4286 seconds, made to be heard two bars at a time. Every phrase is 8 beats:
// it hits on 0, and on beat 6 it lands on the last of its three chords, which the game then holds for as long as
// the player thinks. Every note is let go before the next phrase starts, and there is very little echo.
// Each chord: bass note, then the notes above it.
const Em = [40, [59, 64, 67, 71]], C = [36, [60, 64, 67, 72]], D = [38, [62, 66, 69, 74]], Dadd = [38, [57, 62, 64, 66, 69]], Am = [45, [60, 64, 69, 72]], Bm = [47, [59, 62, 66, 69]], G = [43, [59, 62, 67, 71]], F = [41, [60, 65, 69, 72]], B7 = [35, [57, 59, 63, 66]], Cj = [36, [59, 64, 67, 71]], Em9 = [40, [55, 59, 62, 66, 71]], E = [40, [56, 59, 64, 66, 71]], C9 = [36, [59, 62, 64, 67]], B9 = [35, [57, 60, 63, 66]];
const PHRASES = [
  { chords: [Em, C, Dadd], lead: [[0, 76, 1.5], [1.5, 79, .5], [2, 83, 1.5], [3.5, 81, .5], [4, 79, 1], [5, 76, .5], [5.5, 78, .5], [6, 81, 2]] },
  { chords: [Em, Am, Bm], lead: [[0, 83, 1.5], [1.5, 79, .5], [2, 76, 1.5], [3.5, 78, .5], [4, 84, 1], [5, 83, .5], [5.5, 81, .5], [6, 78, 2]] },
  { chords: [C, D, G], lead: [[0, 79, .5], [.5, 84, 1], [1.5, 83, .5], [2, 79, 1], [3, 76, 1], [4, 78, .5], [4.5, 81, 1], [5.5, 86, .5], [6, 83, 2]] },
  { chords: [F, Am, B7], lead: [[0, 84, 1], [1, 81, .5], [1.5, 77, .5], [2, 76, 1], [3, 77, .5], [3.5, 81, .5], [4, 84, .75], [4.75, 83, .75], [5.5, 81, .5], [6, 87, 2]] },
  { chords: [Cj, D, Em9], wide: 1, lead: [[0, 76, 3], [3, 74, .5], [3.5, 71, .5], [4, 74, 1.5], [5.5, 69, .5], [6, 71, 2]] },
  { chords: [Cj, D, E], wide: 1, lead: [[0, 76, 2], [2, 79, 1], [3, 76, 1], [4, 78, 1.5], [5.5, 74, .5], [6, 80, 2]] },
  { chords: [Am, Bm, C9], lead: [[0, 81, .5], [.5, 84, .5], [1, 83, .5], [1.5, 79, .5], [2, 81, 1], [3, 76, 1], [4, 78, .5], [4.5, 83, .5], [5, 81, .5], [5.5, 78, .5], [6, 79, 2]] },
  { chords: [Am, F, B9], lead: [[0, 81, .5], [.5, 84, .5], [1, 88, 1.5], [2.5, 86, .5], [3, 84, .5], [3.5, 83, .5], [4, 81, .75], [4.75, 84, .75], [5.5, 88, .5], [6, 90, 2]] },
];
const fight = () => {
  const { at, write } = score(16, 4), R = rng(1999);
  const KIT = { k: ['boot', .27, 0], s: ['crack', .42, .05], t: ['tss', .13, -.35], x: ['crash', .2, .4] };
  PHRASES.forEach(({ chords, lead, wide }, p) => {
    const T = p * 8, spans = [[0, 4], [4, 2], [6, 2]], last = p === 7;
    const add = (q, fn) => at(T + q, fn), stop = (d, q, len) => Math.min(len, 7.9 - q) * d.b;
    // Drums run hard to the landing, then only a few hits carry it over.
    const lines = wide ? ['x...............', 'K.....K.K.....K.K.....K.K.......', '........S...............S.....s.', 'T.t.T.t.T.t.T.t.T.t.T.t.T...t...'] : ['x.......................' + (last ? 'x' : ''), p & 1 ? 'K..K..K...K.K..KK.K.....K.......' : 'K..K..K...K.K...K.K...K.K.......', p & 1 ? '....S..s....S.......S.sSS...s.s.' : '....S.......S..s....S..sS.....s.', 'TtTtTtTtTtTtTtTtTtTtTtTtT.t.t...'];
    for (const line of lines) [...line].forEach((ch, i) => { const v = KIT[ch.toLowerCase()]; if (v) add(i / 4, (d, t) => d.hit(v[0], t, v[1] * (ch === 'x' ? p % 2 ? .5 : 1 : ch === 't' || ch === 's' ? .5 : 1) * (.94 + .12 * R()), { pan: v[2], rv: ch === 'x' ? .1 : .06, ...(ch === 'x' ? { d: i ? .75 : 1.6, re: .3 } : {}) })); });
    spans.forEach(([q0, len], c) => { const [root, hand] = chords[c], land = c === 2;
      // Bass gallops in octaves until the chord lands, then holds.
      if (land) add(q0, (d, t) => { d.hit('pick', t, .26, { n: root, d: stop(d, q0, 2), re: .12 }); d.hit('timp', t, .2, { n: root + (root < 40 ? 12 : 0), d: .75, re: .3, rv: .1 }); });
      else for (let i = 0; i < len * 4; i++) if (i % 4 !== 1 || wide && i % 8 === 1) add(q0 + i / 4, (d, t) => d.hit('pick', t, i % 4 ? .14 : .2, { n: root + (i % 4 === 3 ? 12 : 0), d: d.b * .24, re: .03, lp: 2600 }));
      // The section saws eighths; on the landing it holds. In the wide phrases it holds all the way.
      if (land || wide) add(q0, (d, t) => hand.forEach((n, i) => d.hit('bows', t, land ? .062 : .05, { n: n + (wide && !land ? 12 : 0), d: stop(d, q0, len * .98), at: .025, re: .14, loop: 1, off: R() * 2, lp: 4200, pan: (i / (hand.length - 1) - .5) * 1.5, rv: .12 })));
      else for (let i = 0; i < len * 2; i++) if (![1, 4].includes(i % 8)) add(q0 + i / 2, (d, t) => hand.forEach((n, j) => d.hit('bows', t, .05, { n, d: d.b * .3, at: .008, re: .05, loop: 1, off: R() * 2, pan: (j / 3 - .5) * 1.4, rv: .1 })));
      // Harpsichord, running sixteenths, stopping dead on the landing.
      if (!land) for (let i = 0; i < len * 4; i++) add(q0 + i / 4, (d, t) => d.hit('quill', t, i % 4 ? .075 : .1, { n: hand[[0, 1, 2, 3, 2, 1, 2, 3][i % 8]] + 12, d: .32, re: .1, pan: .45, rv: .08 })); else add(q0, (d, t) => hand.forEach((n, i) => d.hit('quill', t + i * .014, .1, { n: n + 12, d: stop(d, q0, 1.9), re: .2, pan: .45, rv: .1 })));
      // Brass answers underneath, and lands with everyone.
      if (land || !wide) add(q0, (d, t) => hand.slice(0, 4).forEach((n, i) => d.hit('brass', t, land ? .05 : .042, { n, d: land ? stop(d, q0, 1.95) : d.b * .45, at: .02, re: land ? .3 : .06, loop: 1, lp: 1200, cut2: land ? 2600 : 900, pan: (i - 1.5) * .3, rv: .12 })));
    });
    for (const [q, n, len] of lead) add(q, (d, t) => { const s = stop(d, q, len * .95), o = { d: s, re: Math.min(.12, s * .3), loop: 1, rv: .14 };
      if (wide) { for (const [k, pan] of [[-.06, -.5], [.06, .5]]) d.hit('bows', t, .12, { n: n + 12 + k, at: .05, off: R() * 2, lp: 5000, pan, ...o }); d.hit('brass', t, .13, { n: n + (n < 72 ? 0 : -12), at: .04, lp: 1100, cut2: 1900, ...o }); }
      else { for (const [k, pan] of [[-.05, -.25], [.05, .25]]) d.hit('brass', t, .12, { n: n + k, at: .018, lp: 3600, cut2: 1900, pan, ...o }); d.hit('brass', t, .08, { n: n - 12, at: .018, lp: 2200, ...o }); if (p > 1) d.hit('bows', t, .06, { n: n - (p > 5 ? 0 : 12), at: .02, off: R() * 2, ...o }); } });
    // A run up into the next phrase, over before it begins.
    if (p === 3 || last) [0, 1, 2, 3].forEach(i => add(7 + i * .2, (d, t) => d.hit('timp', t, .16 + i * .05, { n: 47 + (i & 1 ? 12 : 0), d: .1, re: .05, pan: -.3 })));
  });
  return record({ bpm: 140, bars: 16, seed: 3, echo: .5, feed: .1, room: .16, loud: .14, kit: ['brass', 'bows', 'pick', 'quill', 'boot', 'crack', 'tss', 'crash', 'timp'] }, write);
};

// "town": a waltz for a square where the sun has been setting since 1999. 32 bars at 96, exactly a minute.
// `whole` is how it went in 1999. Since then the tuba and the fiddle have gone, the guitar has lost a string (it has
// no Bs, and leaves the gaps), the bells miss their cues, and the ocarina forgets the middle. The rest play on.
const tG = [31, [55, 59, 62, 67]], tDF = [30, [57, 62, 66, 69]], tEm = [28, [55, 59, 64, 67]], tC = [36, [55, 60, 64, 67]], tGB = [35, [55, 59, 62, 67]], tAm = [33, [55, 60, 64, 69]], tDs = [38, [55, 60, 62, 69]], tD = [38, [54, 60, 62, 69]], tCm = [36, [55, 60, 63, 69]], tBm = [35, [57, 59, 62, 66]], tEb = [39, [55, 58, 62, 67]];
const A1 = [tG, tDF, tEm, tC, tGB, tAm, tDs, tD], A2 = [tG, tDF, tEm, tCm, tGB, tAm, tG, tG], MID = [tC, tBm, tAm, tG, tC, tBm, tEb, tDs];
const AIR1 = [[0, 71, 2], [2, 74, 1], [3, 69, 2], [5, 74, 1], [6, 71, 1.5], [7.5, 69, .5], [8, 67, 1], [9, 64, 2], [11, 67, 1], [12, 74, 2], [14, 76, 1], [15, 72, 1.5], [16.5, 71, .5], [17, 69, 1], [18, 67, 2], [20, 69, 1], [21, 66, 2]];
const AIR2 = [[0, 71, 2], [2, 74, 1], [3, 78, 2], [5, 76, 1], [6, 76, 1.5], [7.5, 74, .5], [8, 71, 1], [9, 75, 2], [11, 72, 1], [12, 74, 2], [14, 71, 1], [15, 72, 1], [16, 71, 1], [17, 69, 1], [18, 67, 4.5]];
const AIRB = [[0, 76, 1], [1, 79, 1], [2, 83, 1], [3, 81, 1.5], [4.5, 78, .5], [5, 74, 1], [6, 76, 1], [7, 79, 1], [8, 81, 1], [9, 79, 2.5], [12, 76, 1], [13, 79, 1], [14, 83, 1], [15, 86, 1.5], [16.5, 81, .5], [17, 78, 1], [18, 79, 1.5], [19.5, 77, .5], [20, 75, 1], [21, 72, 2]];
const waltz = whole => () => {
  const { at, write } = score(32, 3), R = rng(17), all = [...A1, ...A2, ...MID, ...A2];
  all.forEach(([root, hand], c) => { const T = c * 3;
    [[0, 0], [.5, 1], [1, 2], [1.5, 3], [2, 2], [2.5, 1]].forEach(([q, i]) => { const n = hand[i]; if (whole || n % 12 !== 11) at(T + q, (d, t) => d.hit('gut', t + R() * .012, q ? .2 : .27, { n: n + (q ? 0 : root > 33 ? -12 : 0), pan: -.35, rv: .25 })); });
    for (const q of [1, 2]) at(T + q, (d, t) => hand.slice(1).forEach(n => d.hit('wheeze', t, .028, { n: n - .08, d: d.b * .55, at: .05, re: .14, loop: 1, lp: 1500, pan: .4, rv: .3 })));
    at(T + 1, (d, t) => d.hit('jingle', t, .05, { pan: .6, rv: .2 })); at(T + 2, (d, t) => d.hit('jingle', t, .035, { pan: .6, rv: .2 }));
    if (whole) at(T, (d, t) => d.hit('tuba', t, .24, { n: root + (root < 33 ? 12 : 0), d: d.b * 1.1, at: .03, re: .2, loop: 1, lp: 700, rv: .2 })); });
  const oca = (T, notes) => { for (const [q, n, l] of notes) at(T + q, (d, t) => d.hit('oca', t, .2, { n, d: l * d.b * .97, at: .05, re: Math.min(.16, l * d.b * .4), loop: 1, pan: -.05, rv: .5, dl: .12 })); };
  const lost = (q0, q1) => ([q]) => whole || q < q0 || q >= q1;
  oca(0, AIR1); oca(24, AIR2.filter(lost(9, 18))); oca(48, whole ? AIRB : AIRB.filter(([q]) => q >= 21)); oca(72, AIR2.filter(lost(12, 15)));
  // Bells: a small answer at the end of every fourth bar. These days, one of them, and it comes in a bar late.
  const ring = (T, notes, g = .1) => notes.forEach(([q, n]) => at(T + q, (d, t) => d.hit('bells', t, g, { n, pan: .55, rv: .6, dl: .2 })));
  const CUES = [[9, [[.5, 84], [1, 88], [2, 91]]], [21, [[1, 81], [1.5, 84], [2, 86]]], [42, [[1, 83], [1.5, 86], [2, 91]]], [57, [[.5, 86], [1, 83], [2, 91]]], [66, [[.5, 82], [1, 86], [2, 91]]], [90, [[1, 83], [1.5, 86], [2, 91], [4, 95]]]];
  CUES.forEach(([T, notes], i) => whole ? ring(T, notes) : i % 2 === 0 && ring(T + (i === 2 ? 3 : 0), i === 4 ? notes.slice(0, 2) : notes.slice(0, 3), .09));
  if (whole) for (const [q, n, l] of [[24, 62, 3], [27, 66, 3], [30, 67, 3], [33, 67, 3], [36, 67, 3], [39, 64, 3], [42, 62, 5], [48, 67, 3], [51, 66, 3], [54, 64, 3], [57, 62, 3], [60, 67, 3], [63, 69, 3], [66, 70, 3], [69, 67, 3], [72, 74, 3], [75, 74, 3], [78, 71, 3], [81, 72, 3], [84, 71, 3], [87, 76, 3], [90, 74, 5]]) at(q, (d, t) => d.hit('fiddle', t, .085, { n, d: l * d.b * .97, at: .16, re: .25, loop: 1, lp: 2600, pan: .2, rv: .45 }));
  return record({ bpm: 96, bars: 32, beats: 3, seed: 12, echo: 1, feed: .3, room: .4, loud: whole ? .1 : .085, kit: ['oca', 'gut', 'wheeze', 'bells', 'jingle', ...(whole ? ['tuba', 'fiddle'] : [])] }, write);
};

// "inn": the inside of the Inn at Last Light. 36 bars of three at 80, which is 81 seconds. A music box high up and a
// guitar low down, with the middle left empty for talking. It limps: the second step is late and the third is early.
// The tune is made of fours, and the fourth bar is usually left empty. In bar 30, 67.5 seconds in, one note is not
// there: the box ticks where it should be, something plain sounds in its place, and nobody in the room looks up.
const iF = [41, [53, 57, 60]], iDm = [38, [53, 57, 62]], iGm = [43, [55, 58, 62]], iC7 = [36, [52, 58, 60]], iFA = [45, [53, 57, 60]], iBb = [46, [53, 58, 62]], iAm = [45, [52, 57, 60]], iBbm = [46, [53, 58, 61]], iFC = [36, [53, 57, 60]];
const SOUP = [[0, 81, 1], [1, 84, 1], [2, 82, 1], [3, 81, 2], [5, 77, 1], [6, 79, 1.5], [7.5, 81, .5], [8, 82, 1]], SOUP1 = [...SOUP, [12, 84, 1], [13, 86, 1], [14, 84, 1], [15, 82, 2], [17, 79, 1], [18, 81, 1.5], [19.5, 79, .5], [20, 76, 1]], SOUP2 = [...SOUP, [12, 84, 1], [13, 86, 1], [14, 89, 1], [15, 88, 1.5], [16.5, 86, .5], [17, 82, 1], [18, 79, 1], [19, 81, 1], [20, 76, 1], [21, 77, 2]];
const FIRE = [[0, 86, 2], [2, 82, 1], [3, 84, 2], [5, 81, 1], [6, 82, 1.5], [7.5, 81, .5], [8, 79, 1], [12, 86, 1], [13, 89, 1], [14, 86, 1], [15, 85, 2], [17, 82, 1], [18, 84, 1.5], [19.5, 81, .5], [20, 77, 1], [21, 79, 2]];
const inn = () => {
  const { at, write } = score(36, 3), R = rng(4), EAT = [iF, iDm, iGm, iC7, iFA, iBb, iC7, iF], all = [iF, iGm, iF, iC7, ...EAT, ...EAT, iBb, iAm, iGm, iDm, iBb, iBbm, iFC, iC7, ...EAT], BAD = 30;
  all.forEach(([root, hand], c) => { const T = c * 3, low = root > 43 ? root - 12 : root;
    at(T, (d, t) => { d.hit('gut', t, .31, { n: low, d: 2.6 * d.b, re: .4, pan: -.15, rv: .2, lp: 1200 }); d.hit('oak', t, .055, { n: low + 12, d: (c === BAD ? .9 : 3.1) * d.b, at: c === BAD ? .3 : .7, re: c === BAD ? .02 : .8, loop: 1, lp: 420, pan: .2, rv: .35 }); });
    if (c !== BAD) for (const [q, g] of [[1.07, .085], [1.95, .065]]) at(T + q, (d, t) => hand.forEach((n, i) => d.hit('gut', t + i * .016, g, { n, d: .8 * d.b, re: .25, pan: -.45 + i * .1, rv: .2, lp: 900 }))); });
  const box = (bar, notes, g = .3) => { for (const [q, n, l] of notes) at(bar * 3 + q + .02, (d, t) => d.hit('shelf', t + R() * .02, g * (q % 3 ? .85 : 1) * (.92 + .16 * R()), { n: n + 12, d: Math.max(1.6, l * d.b * 1.8), re: .7, pan: .3, rv: .4 })); };
  box(0, [[2, 72, 1], [5, 74, 1], [8, 72, 1]], .18); box(4, SOUP1); box(12, SOUP2); box(20, FIRE, .28); box(28, SOUP2.filter(([q]) => q < 6 || q >= 9));
  // A second, lower voice for the last two rounds: whole bars, and quiet enough to talk over.
  for (const [c, n] of [[12, 45], [13, 45], [14, 46], [15, 48], [16, 48], [17, 50], [18, 48], [19, 45], [20, 50], [21, 48], [22, 46], [23, 45], [24, 50], [25, 49], [26, 48], [27, 46]]) at(c * 3, (d, t) => d.hit('oak', t, .06, { n, d: 3 * d.b, at: .5, re: .6, loop: 1, lp: 600, pan: .4, rv: .4 }));
  // The fourth bar of each phrase: one bell, far off, now and then.
  for (const [q, n] of [[21.5, 89], [68.5, 86], [106, 89]]) at(q, (d, t) => d.hit('bells', t, .035, { n, pan: -.5, rv: .9 }));
  // The note that never loaded.
  at(BAD * 3, (d, t) => { for (const q of [0, 1.5, 2]) d.hit('blank', t + q * d.b, .1, { n: 60, d: .004, at: .0005, re: .002, pan: .3 }); d.hit('blank', t + .01, .05, { n: 85, d: 1.12 * d.b, at: .001, re: .002, loop: 1, lp: 2600, pan: .3 }); });
  return record({ bpm: 80, bars: 36, beats: 3, seed: 22, echo: 1, feed: .2, room: .36, loud: .075, kit: ['shelf', 'gut', 'oak', 'bells', 'blank'] }, write);
};

// ---- Cold Hollow. One tune for both pieces, in D. Its second half is its first half upside down, as the river is.
const VOW = [[0, 74, 2], [2, 76, 1], [3, 77, 1], [4, 76, 3.5], [8, 74, 2], [10, 72, 2], [12, 69, 3.5], [16, 77, 2], [18, 79, 1], [19, 81, 1], [20, 79, 3.5], [24, 77, 2], [26, 76, 2], [28, 74, 4]], WOV = VOW.map(([q, n, l]) => [q, 148 - n, l]);
const vDm = [38, [57, 62, 65, 69]], vAm = [36, [57, 60, 64, 69]], vBb = [34, [58, 62, 65, 70]], vF = [33, [57, 60, 65, 69]], vC = [36, [55, 60, 64, 67]], vGm = [43, [58, 62, 64, 67]], vD = [38, [57, 62, 66, 69]], vG = [43, [55, 59, 62, 67]], vF2 = [41, [57, 60, 65, 69]], vGB = [35, [59, 62, 67, 71]], vEm = [40, [55, 59, 62, 67]];
const UP = [vDm, vAm, vBb, vF, vBb, vC, vGm, vD], DOWN = [vG, vF2, vGB, vC, vEm, vF2, vG, vD];

// "hollow": 30 bars at 80, which is 90 seconds. What is not right: the echo comes first. Before each note the choir sings, the
// building has already answered it, and the answer stops as the note begins.
// Bars 0 organ, 2 the tune, 10 the river, 14 the tune turned over, 22 both at once, 28 the river again.
const hollow = () => {
  const { at, write } = score(30, 4), R = rng(90);
  const early = (T, n, g, pan) => { const lead = 1.35; at(((T * .75 - lead) / .75 + 120) % 120, (d, t) => { d.hit('boys', t, g, { n, d: lead, at: lead * .93, re: .02, loop: 1, off: R() * 2, lp: 1900, pan: -pan, rv: .35 }); d.hit('pane', t + lead * .55, g * .35, { n: n + 12, d: lead * .45, at: lead * .4, re: .02, pan, rv: .2 }); }); };
  const choir = (bar, notes, up, g, pan = 0) => { for (const [q, n, l] of notes) { const T = bar * 4 + q; early(T, n + up, g * .6, pan || .5); at(T, (d, t) => { const s = l * d.b; for (const [c, p, k] of [[0, pan, 'boys'], [.06, pan + .4, 'boys'], [-12, pan - .3, 'men']]) d.hit(k, t, g * (c < -1 ? .8 : 1) * (c === .06 ? .6 : 1), { n: n + up + c, d: s * .99, at: .12, re: Math.min(.35, s * .3), loop: 1, off: R() * 2, lp: 4200, pan: p, rv: .08 }); }); } };
  const organ = (bar, chords, g = 1, feet = 1) => chords.forEach(([root, hand], c) => at((bar + c) * 4, (d, t) => { hand.forEach((n, i) => d.hit('stopped', t + i * .012, .055 * g, { n, d: 3.9 * d.b, at: .04, re: .12, loop: 1, pan: (i - 1.5) * .35, rv: .35 })); if (feet) { d.hit('stopped', t, .075 * g, { n: root < 36 ? root + 12 : root, d: 3.9 * d.b, at: .07, re: .2, loop: 1, rv: .3 }); d.hit('principal', t, .02 * g, { n: root < 36 ? root + 12 : root, d: 3.9 * d.b, at: .07, re: .2, loop: 1, lp: 900, rv: .3 }); } }));
  // Rain, going home.
  const rain = (bar, bars, g) => { for (let q = bar * 4; q < (bar + bars) * 4; q += .3 + R() * 1.5) { const n = [62, 64, 65, 69, 72, 74][Math.floor(R() * 6)], p = R() * 1.8 - .9; at(q, (d, t) => d.hit('upward', t, g * (.5 + R()), { n: n - 5, pan: p, rv: .7 })); } };
  // The river overhead, and something very large turning over in it.
  const river = (bar, bars) => { for (let k = 0; k < bars; k += 2) at((bar + k) * 4, (d, t) => { for (const [n, to, p] of [[74, 73.8, -.7], [76, 76.2, .7], [81, 80.9, 0]]) d.hit('boys', t, .022, { n, to, d: 9 * d.b, at: 3 * d.b, re: 4 * d.b, loop: 1, off: R() * 2, lp: 2400, pan: p, rv: .8 }); }); at((bar + 1) * 4, (d, t) => { d.hit('men', t, .075, { n: 45, to: 38, d: 6.5, at: 2.5, re: 3, loop: 1, lp: 600, pan: -.6, rv: .7 }); d.hit('men', t + 1.2, .05, { n: 50, to: 45, d: 5.6, at: 2.2, re: 2.6, loop: 1, lp: 700, pan: .6, rv: .7 }); }); };
  const panes = (bar, chords, g = .06) => chords.forEach(([, hand], c) => [[1, 3], [2.5, 1]].forEach(([q, i]) => (c + i) % 3 && at((bar + c) * 4 + q, (d, t) => d.hit('pane', t, g, { n: hand[i] + 12, pan: i - 2, rv: .7, dl: .2 }))));

  organ(0, [vDm, vC], .9); rain(0, 30, .02); organ(2, UP); choir(2, VOW, 0, .2); panes(6, UP.slice(4));
  river(10, 4); organ(10, [vDm, vDm, vG, vG], .75); rain(10, 4, .04); panes(10, [vDm, vDm, vG, vG], .07);
  organ(14, DOWN); choir(14, WOV, 0, .2); panes(14, DOWN, .05);
  // Right way up and upside down at the same time, six bars of it, and then it is only the river.
  const BOTH = [[38, [57, 62, 65, 69]], [36, [57, 60, 64, 69]], [43, [55, 58, 62, 67]], [45, [57, 60, 64, 69]], [34, [58, 62, 65, 69]], [38, [57, 62, 67, 69]]]; organ(22, BOTH, 1.05); choir(22, VOW.filter(e => e[0] < 16), 0, .18, -.4); choir(22, WOV.filter(e => e[0] < 12), 0, .12, .4); choir(22, [[16, 77, 2], [18, 76, 2], [20, 74, 4]], 0, .18, -.2); panes(22, BOTH, .06);
  organ(28, [vDm, vC], .8); river(27, 2);
  return record({ bpm: 80, bars: 30, seed: 41, echo: 1.5, feed: .25, room: .5, loud: .08, kit: ['boys', 'men', 'stopped', 'principal', 'pane', 'upward'] }, write);
};

// "dive": the fight under the river. Laid out exactly as "fight" is: 8 phrases of 8 beats at 140, landing on beat 6.
const DIVE = [
  { chords: [vDm, [34, [58, 62, 65, 70]], [36, [55, 60, 64, 67, 72]]], lead: [[0, 74, 1.5], [1.5, 76, .5], [2, 77, 1.5], [3.5, 76, .5], [4, 74, 1], [5, 72, .5], [5.5, 74, .5], [6, 76, 2]] },
  { chords: [vDm, [43, [58, 62, 67, 70]], [33, [57, 61, 64, 69]]], lead: [[0, 77, 1.5], [1.5, 79, .5], [2, 81, 1.5], [3.5, 79, .5], [4, 82, 1], [5, 81, .5], [5.5, 79, .5], [6, 81, 2]] },
  { chords: [[34, [58, 62, 65, 70]], [36, [60, 64, 67, 72]], [41, [57, 60, 65, 69, 72]]], lead: [[0, 82, 1], [1, 81, .5], [1.5, 79, .5], [2, 77, 1], [3, 74, 1], [4, 79, 1], [5, 81, .5], [5.5, 82, .5], [6, 84, 2]] },
  { chords: [[43, [58, 62, 67, 70]], [39, [58, 63, 67, 70]], [33, [55, 61, 64, 69]]], lead: [[0, 86, 1], [1, 82, .5], [1.5, 79, .5], [2, 77, 1], [3, 79, .5], [3.5, 82, .5], [4, 79, .75], [4.75, 82, .75], [5.5, 87, .5], [6, 85, 2]] },
  { chords: [vG, vF2, [43, [55, 59, 62, 67, 71]]], wide: 1, lead: [[0, 74, 3], [3, 72, .5], [3.5, 71, .5], [4, 72, 1.5], [5.5, 69, .5], [6, 74, 2]] },
  { chords: [vEm, vF2, [38, [57, 62, 66, 69, 74]]], wide: 1, lead: [[0, 76, 2], [2, 79, 1], [3, 76, 1], [4, 77, 1.5], [5.5, 79, .5], [6, 78, 2]] },
  { chords: [vDm, [43, [58, 62, 67, 70]], [34, [57, 58, 62, 65]]], lead: [[0, 86, .5], [.5, 81, .5], [1, 77, .5], [1.5, 81, .5], [2, 86, 1], [3, 84, 1], [4, 82, .5], [4.5, 86, .5], [5, 84, .5], [5.5, 82, .5], [6, 81, 2]] },
  { chords: [[34, [58, 62, 65, 70]], [40, [58, 62, 64, 67]], [33, [55, 58, 61, 64]]], lead: [[0, 82, .5], [.5, 86, .5], [1, 89, 1.5], [2.5, 88, .5], [3, 86, .5], [3.5, 82, .5], [4, 79, .75], [4.75, 82, .75], [5.5, 86, .5], [6, 88, 2]] },
];
const dive = () => {
  const { at, write } = score(16, 4), R = rng(140), KIT = { d: ['doors', .2, 0], o: ['toms', .26, 0], s: ['crack', .3, .05], x: ['crash', .16, .4], t: ['tss', .09, -.35] };
  DIVE.forEach(({ chords, lead, wide }, p) => {
    const T = p * 8, spans = [[0, 4], [4, 2], [6, 2]], add = (q, fn) => at(T + q, fn), stop = (d, q, len) => Math.min(len, 7.9 - q) * d.b;
    // Low drums in threes and twos, against everything else in fours.
    const lines = wide ? ['x...............', 'D.....D.....D...D.....D.D.......', '....................o.o.O.....o.', 't...t...t...t...t...t...t.......'] : ['x...............', p & 1 ? 'D..D..D...D..D..D..D..D.D.......' : 'D.....D..D....D.D.....D.D.......', p & 1 ? '..o.o..OO.o.o.O.o.O.oOOOO...o.oo' : '...oo.....oo..o...oo..OOO.....oo', p & 1 ? '....S.......S.......S...S.......' : '....S.......S.......S...........', 't.t.t.t.t.t.t.t.t.t.t.t.t.......'];
    for (const line of lines) [...line].forEach((ch, i) => { const v = KIT[ch.toLowerCase()]; if (v && ch !== '.') add(i / 4, (d, t) => d.hit(v[0], t, v[1] * (ch === 'o' ? .5 : ch === 'x' && p & 1 ? .5 : 1) * (.94 + .12 * R()), { n: ch.toLowerCase() === 'o' ? 60 + [0, 3, -2, 5][i & 3] : 60, d: ch === 'x' ? 1.6 : Math.min(.9, (31.7 - i) / 4 * d.b), re: .05, pan: ch.toLowerCase() === 'o' ? (i % 8 - 3.5) * .18 : v[2], rv: .09 })); });
    spans.forEach(([q0, len], c) => { const [root, hand] = chords[c], land = c === 2, low = root < 38 ? root + 12 : root;
      // Pedals: the feet walk in eighths, then stand.
      if (land) add(q0, (d, t) => { d.hit('principal', t, .13, { n: low, d: stop(d, q0, 2), at: .01, re: .1, loop: 1, lp: 2200, rv: .1 }); d.hit('principal', t, .06, { n: low - 12, d: stop(d, q0, 2), at: .01, re: .1, loop: 1, lp: 1500 }); });
      else for (let i = 0; i < len * 2; i++) add(q0 + i / 2, (d, t) => d.hit('principal', t, i % 2 ? .09 : .13, { n: low + (wide ? 0 : [0, 0, 12, 0, 7, 0, 12, 7][i]), d: d.b * (wide ? .46 : .36), at: .008, re: .05, loop: 1, lp: 1800, rv: .06 }));
      // Hands: a running figure on the small stops, full organ on the landing.
      if (!land) for (let i = 0; i < len * 4; i++) add(q0 + i / 4, (d, t) => d.hit('principal', t, .04, { n: hand[[3, 2, 1, 2, 3, 1, 2, 0][i % 8]] + 12, d: d.b * .22, at: .005, re: .03, loop: 1, pan: i & 1 ? .5 : .3, rv: .08 }));
      add(q0, (d, t) => hand.forEach((n, i) => { const s = land ? stop(d, q0, 2) : wide ? len * d.b * .97 : d.b * .7, o = { d: s, at: .012, re: Math.min(.12, s * .3), loop: 1, pan: (i / (hand.length - 1) - .5) * 1.4, rv: .1 }; d.hit('principal', t, land ? .055 : .045, { n, ...o }); d.hit('men', t, land || wide ? .07 : .06, { n, ...o, at: .03, off: R() * 2 }); if (land || wide) d.hit('boys', t, .045, { n: n + 12, ...o, at: .05, off: R() * 2 }); }));
      if (!land && !wide) for (const q of [1.5, 3].filter(q => q < len)) add(q0 + q, (d, t) => hand.forEach((n, i) => d.hit('men', t, .055, { n, d: d.b * .45, at: .02, re: .08, loop: 1, off: R() * 2, pan: (i - 1.5) * .4, rv: .1 }))); });
    for (const [q, n, len] of lead) add(q, (d, t) => { const s = stop(d, q, len * .96), o = { d: s, re: Math.min(.12, s * .3), loop: 1, rv: .12 }; for (const [k, pan] of [[-.05, -.3], [.05, .3]]) d.hit('boys', t, .2, { n: n + k, at: .02, off: R() * 2, pan, ...o }); d.hit('principal', t, wide ? .06 : .13, { n, at: .008, pan: .1, ...o }); d.hit('men', t, .08, { n: n - 12, at: .03, off: R() * 2, ...o }); if (!wide && len >= 1) d.hit('pane', t, .06, { n: n + 12, d: Math.min(s, 1), re: .2, pan: -.5, rv: .1 }); });
  });
  return record({ bpm: 140, bars: 16, seed: 14, echo: .5, feed: .08, room: .2, loud: .14, kit: ['principal', 'boys', 'men', 'pane', 'doors', 'toms', 'crack', 'crash', 'tss'] }, write);
};

// ---- The orchard ward. Things played backward swell for `len` beats and stop on the beat where they were struck.
const LONG = { senit: 3, puc: 1.5, ollec: .9, niks: .3, hsurb: 1.8 };
const back = (d, k, t, g, { n = 60, len, ...o }) => { const r = 2 ** ((n - 60) / 12), s = len * d.b, l = Math.min(s, LONG[k] / r - .01); d.hit(k, t + s - l, g, { n, d: l, off: LONG[k] - l * r, at: Math.min(.02, l * .3), re: .008, ...o }); };

// "orchard": a lullaby in three, 36 bars at 72, which is 90 seconds. Its eight chords read the same from either end,
// so the lullaby can be sung from its last note to its first over the same bars, and the backward voice does that.
// Bars 0 light, 4 the lullaby, 12 again with the backward voice, 20 the rows of trees, 28 the lullaby both ways at once.
const oA = [45, [57, 61, 64]], oFm = [42, [57, 61, 66]], oD = [38, [57, 62, 66]], oE = [40, [56, 59, 64]], oDm = [38, [57, 62, 65]], oAC = [37, [57, 61, 64]], oC = [36, [55, 60, 64]], oF = [41, [57, 60, 64]], oBd = [35, [57, 62, 65]], oEs = [40, [57, 59, 64]], oE7 = [40, [56, 62, 64]], oDA = [45, [57, 62, 66]];
const WARD = [oA, oFm, oD, oE, oE, oD, oFm, oA], ROWS = [oD, oDm, oAC, oC, oF, oBd, oEs, oE7];
const LULL = [[0, 73, 2], [2, 76, 1], [3, 78, 2], [5, 73, 1], [6, 74, 1], [7, 78, 1], [8, 81, 1], [9, 80, 2], [11, 76, 1], [12, 83, 1.5], [13.5, 80, .5], [14, 76, 1], [15, 78, 2], [17, 74, 1], [18, 73, 1], [19, 69, 1], [20, 73, 1], [21, 69, 3]];
const LLUL = LULL.map(([q, n, l]) => [24 - q - l, n, l]).reverse();
const APPLE = [[0, 78, 2], [2, 81, 1], [3, 77, 2], [5, 81, 1], [6, 76, 2], [8, 73, 1], [9, 79, 2], [11, 76, 1], [12, 81, 1.5], [13.5, 79, .5], [14, 76, 1], [15, 77, 1], [16, 74, 1], [17, 71, 1], [18, 76, 2], [20, 81, 1], [21, 80, 2], [23, 74, 1]];
const orchard = () => {
  const { at, write } = score(36, 3), R = rng(1908);
  const bed = (bar, chords, g = 1, rock = 1) => chords.forEach(([root, hand], c) => { const T = (bar + c) * 3;
    at(T, (d, t) => { const low = root < 40 ? root + 12 : root; hand.forEach((n, i) => d.hit('linen', t, .05 * g, { n, d: 3.3 * d.b, at: .5, re: .8, loop: 1, off: R() * 2, pan: (i - 1) * .7, rv: .4 })); d.hit('lowreed', t, .05 * g, { n: low, d: 2.7 * d.b, at: .09, re: .5, loop: 1, lp: 900, pan: .15, rv: .3 }); });
    if (rock) [[1, 1], [1.5, 2], [2, 0], [2.5, 1]].forEach(([q, i]) => at(T + q, (d, t) => d.hit('tines', t + R() * .012, .06 * g, { n: hand[i] + 12, d: 1.6, re: .5, pan: -.5 + i * .2, rv: .35 }))); });
  const box = (bar, notes, g = 1) => { for (const [q, n, l] of notes) at(bar * 3 + q, (d, t) => d.hit('tines', t + R() * .012, .36 * g * (.92 + .16 * R()), { n: n + 12, d: Math.max(1.5, l * d.b * 1.6), re: .6, pan: -.1, rv: .4 })); };
  const pipe = (bar, notes, up, g = 1, k = 'reed') => { for (const [q, n, l] of notes) at(bar * 3 + q, (d, t) => { const s = l * d.b * .97; d.hit(k, t, .1 * g, { n: n + up, d: s, at: Math.min(.09, s * .3), re: Math.min(.22, s * .35), loop: 1, lp: 2800, pan: -.3, rv: .35 }); }); };
  // The backward voice: a reed, a tine and a cup, each run in reverse. It is always a breath in, never a breath out.
  const eciov = (bar, notes, up, g = 1) => { for (const [q, n, l] of notes) at(bar * 3 + q, (d, t) => { const s = l * d.b, o = { pan: .45, rv: .12 }; d.hit('reed', t, .13 * g, { n: n + up, d: s * .985, at: s * .93, re: .012, loop: 1, lp: 900, cut2: 5200, ...o }); back(d, 'senit', t, .24 * g, { n: n + up + 12, len: l * .985, ...o }); back(d, 'puc', t, .07 * g, { n: n + up + 12, len: l * .985, ...o }); }); };
  // Petals leaving the ground: a few quick notes, always upward, each one backward.
  const petals = (q, hand, g = .06) => at(q, (d, t) => [0, 1, 2, 3, 4, 5].forEach(i => back(d, 'puc', t + i * .15, g * (.5 + i * .12), { n: hand[i % 3] + 12 + 12 * Math.floor(i / 3), len: .32, pan: -.8 + i * .32, rv: .5 })));
  bed(0, [oA, oDA, oA, oE7], .8, 0); [[0, oA], [3, oDA], [6, oA], [9, oE7]].forEach(([q, c]) => petals(q + 1, c[1])); box(2, [[2, 76, 1], [3, 78, 1], [4, 80, 1], [5, 74, 1]], .6);
  bed(4, WARD); box(4, LULL); pipe(8, [[0, 71, 3], [3, 74, 3], [6, 73, 3], [9, 73, 2.5]], -12, .75, 'reed'); petals(34, oA[1]);
  bed(12, WARD); pipe(12, LULL, 0, 1.05); eciov(12, LLUL, 0, .75); petals(58, oA[1]);
  // One row of trees to a bar, and each row a different season.
  bed(20, ROWS, 1.05); pipe(20, APPLE, 0, .95); box(20, APPLE.filter(([q]) => q % 3 === 0), .6); pipe(20, [[0, 66, 3], [3, 65, 3], [6, 64, 3], [9, 60, 3], [12, 60, 3], [15, 62, 3], [18, 59, 3], [21, 62, 3]], -12, .6, 'lowreed'); [oD, oDm, oAC, oC, oF, oBd].forEach((c, i) => petals(60 + i * 3 + 1.5, c[1], .04));
  bed(28, WARD, 1.05); box(28, LULL); pipe(28, LULL, -12, .8); eciov(28, LLUL, 0, .85); petals(106, oA[1], .05);
  return record({ bpm: 72, bars: 36, beats: 3, seed: 9, echo: 1, feed: .2, room: .4, loud: .08, kit: ['tines', 'reed', 'lowreed', 'linen', 'senit', 'puc'] }, write);
};

// "peel": the fight in the ward, laid out as "fight" is. The tune goes round in threes and mostly downward, as peel
// comes off a knife. Phrases 3, 6 and 8 run backward: nothing in them is struck, everything swells until it stops.
// `spin` is 18 thirds of a beat, where 0 holds the note before.
const spin = (row, land) => { const o = []; row.forEach((n, i) => n ? o.push([i / 3, n, 1 / 3]) : o[o.length - 1][2] += 1 / 3); return [...o, [6, land, 2]]; };
const pAm = [45, [57, 60, 64, 69]], pDm = [38, [57, 62, 65, 69]], pF = [41, [57, 60, 65, 69]], pE = [40, [56, 59, 64, 68]], pA = [45, [57, 61, 64, 69]], pD = [38, [57, 62, 66, 69]], pFm = [42, [57, 61, 66, 69]];
const PEEL = [
  { chords: [pAm, pDm, [40, [56, 59, 62, 64, 68]]], lead: spin([76, 0, 75, 76, 0, 72, 69, 0, 68, 69, 72, 76, 77, 0, 76, 77, 74, 71], 80) },
  { chords: [pAm, pF, [45, [57, 59, 60, 64, 69]]], lead: spin([81, 0, 80, 81, 0, 76, 72, 0, 71, 72, 76, 81, 84, 0, 83, 84, 81, 77], 76) },
  { chords: [pDm, pE, [41, [57, 60, 64, 65, 69]]], back: 1, lead: spin([74, 77, 81, 80, 0, 81, 77, 0, 74, 73, 0, 74, 71, 74, 80, 83, 82, 83], 81) },
  { chords: [pF, pDm, [34, [56, 58, 62, 65]]], lead: spin([84, 83, 82, 81, 80, 79, 78, 77, 76, 77, 81, 84, 86, 0, 85, 86, 81, 77], 80) },
  { chords: [pA, pD, [40, [56, 59, 64, 68, 71]]], wide: 1, lead: [[0, 73, 2], [2, 76, 1], [3, 73, 1], [4, 78, 1], [5, 81, 1], [6, 80, 2]] },
  { chords: [pFm, pD, [45, [57, 61, 64, 69, 73]]], wide: 1, back: 1, lead: [[0, 81, 1], [1, 78, 1], [2, 73, 2], [4, 74, 1], [5, 78, 1], [6, 76, 2]] },
  { chords: [pDm, pF, [36, [55, 60, 64, 67, 69]]], lead: spin([77, 76, 77, 81, 0, 77, 74, 0, 73, 74, 77, 81, 84, 0, 83, 84, 81, 77], 79) },
  { chords: [pF, pDm, [40, [56, 59, 62, 65]]], back: 1, lead: spin([72, 76, 77, 81, 0, 80, 81, 84, 81, 80, 79, 78, 77, 81, 86, 85, 0, 86], 88) },
];
const peel = () => {
  const { at, write } = score(16, 4), R = rng(33);
  PEEL.forEach(({ chords, lead, wide, back: bk }, p) => {
    const T = p * 8, spans = [[0, 4], [4, 2], [6, 2]], add = (q, fn) => at(T + q, fn), stop = (d, q, len) => Math.min(len, 7.9 - q) * d.b, turn = q => Math.sin(TAU * (q + p) / 4) * .8;
    const swell = (d, k, t, s, g, o) => d.hit(k, t, g, { d: s * .985, at: s * .93, re: .01, loop: 1, ...o });
    // Drums, in thirds of a beat. Backward, each one is drawn in toward the beat it belongs to.
    const lines = wide ? ['K.....K.....K..K..', '...b.....b.....b..', '..w..w..w..w..w..w'] : p & 1 ? ['K....KK....KK..K.K', '...B..b..B.b...B..', 'w.ww.ww.ww.ww.www.'] : ['K..K..K....KK..K..', '...B.....B.....B.b', 'w.ww..w.ww..w.ww.w'];
    for (const line of lines) [...line].forEach((ch, i) => { const c = ch.toLowerCase(), g = (c === ch ? .55 : 1) * (.93 + .14 * R()); if (ch === '.') return;
      if (bk) { if (c === 'k') add(i / 3, (d, t) => back(d, 'niks', t, .3 * g, { len: Math.min(.7, 6 - i / 3), rv: .05 })); if (c === 'b') add(i / 3, (d, t) => back(d, 'hsurb', t, .14 * g, { len: 1, hp: 700, pan: .3, rv: .08 })); return; }
      const [k, v, pan] = { k: ['skin', .34, 0], b: ['brush', .24, .25], w: ['block', .09, -.5] }[c]; add(i / 3, (d, t) => d.hit(k, t, v * g, { pan: c === 'w' ? turn(i / 3) : pan, rv: .08 })); });
    // The knife, once round for every beat; backward, one long breath in to the landing.
    if (!bk) for (let q = 0; q < 6; q += wide ? 2 : 1) add(q + 1 / 3, (d, t) => d.hit('knife', t, .05, { pan: turn(q), rv: .12, rate: .9 + .05 * q }));
    else { add(2, (d, t) => back(d, 'hsurb', t, .2, { len: 3.98, hp: 400, rv: .1 })); add(4, (d, t) => chords[2][1].forEach((n, i) => swell(d, 'reed', t, 2 * d.b, .035, { n: n + 12, lp: 700, cut2: 5000, pan: (i - 2) * .4 }))); }
    // Everyone lands.
    if (!bk) add(6, (d, t) => { d.hit('skin', t, .36, { rv: .1 }); d.hit('brush', t, .2, { pan: .25, rv: .15 }); });
    spans.forEach(([q0, len], c) => { const [root, hand] = chords[c], land = c === 2, low = root < 40 ? root + 12 : root;
      if (land) { add(q0, (d, t) => { const s = stop(d, q0, 2), o = { d: s, re: .14, loop: 1, rv: .12 };
        d.hit('lowreed', t, .11, { n: low, at: .015, lp: 1500, ...o }); if (!bk) d.hit('cello', t, .24, { n: low, d: .7, re: .2 });
        hand.forEach((n, i) => { const pan = (i / (hand.length - 1) - .5) * 1.4; d.hit('linen', t, .075, { n, at: .02, off: R() * 2, pan, ...o }); d.hit('lowreed', t, .032, { n, at: .02, pan: -pan, ...o }); d.hit('reed', t, .03, { n: n + 12, at: .02, pan, ...o }); if (!bk) d.hit('tines', t + i * .018, .08, { n: n + 12, d: s - .05, re: .15, pan }); }); }); return; }
      // Cellos step down the chord and round again.
      const walk = [0, 12, 7, 12, 0, 7, 4, 7];
      for (let i = 0; i < len * 2; i++) { const st = walk[i] === 4 ? hand[1] % 12 === (low + 4) % 12 ? 4 : 3 : walk[i]; add(q0 + i / 2, (d, t) => bk ? back(d, 'ollec', t, .3, { n: low + st, len: .49, rv: .05 }) : d.hit('cello', t, i % 2 ? .2 : .28, { n: low + st, d: d.b * .46, re: .05, rv: .06 })); }
      if (bk) for (let q = 0; q < len; q += 2) add(q0 + q, (d, t) => hand.forEach((n, i) => { swell(d, 'linen', t, 2 * d.b, .07, { n, off: R(), pan: (i - 1.5) * .4, rv: .08 }); swell(d, 'lowreed', t, 2 * d.b, .025, { n, lp: 600, cut2: 3000, pan: (1.5 - i) * .4 }); }));
      else if (wide) add(q0, (d, t) => hand.forEach((n, i) => { d.hit('linen', t, .075, { n, d: len * d.b * .97, at: .06, re: .15, loop: 1, off: R(), pan: (i - 1.5) * .45, rv: .15 }); d.hit('reed', t, .02, { n: n + 12, d: len * d.b * .97, at: .06, re: .15, loop: 1, pan: (1.5 - i) * .45, rv: .15 }); }));
      else for (let q = 0; q < len; q++) for (const [f, g] of [[1 / 3, .8], [2 / 3, 1]]) add(q0 + q + f, (d, t) => hand.slice(1).forEach((n, i) => d.hit('lowreed', t, .042 * g, { n, d: d.b * .2, at: .008, re: .04, loop: 1, lp: 2200, pan: turn(q + f) + i * .1, rv: .08 }))); });
    for (const [q, n, len] of lead) add(q, (d, t) => { const land = q === 6, s = stop(d, q, len * .95), o = { d: s, re: Math.min(.1, s * .3), loop: 1, rv: .12 };
      if (bk && !land) { const s2 = len * d.b; swell(d, 'whistle', t, s2, .19, { n, lp: 1200, cut2: 6000, pan: .15, rv: .06 }); swell(d, 'reed', t, s2, .13, { n: n - 12, pan: -.2 }); back(d, 'senit', t, .22, { n: n + 12, len: len * .985, pan: -.3 }); return; }
      if (wide || bk) { d.hit('reed', t, .17, { n, at: .03, pan: -.15, ...o }); d.hit('whistle', t, .08, { n: n + 12, at: .03, pan: .3, ...o }); d.hit('lowreed', t, .05, { n: n - 12, at: .03, ...o }); }
      else { d.hit('whistle', t, .16, { n, at: .012, pan: turn(q) * .5, ...o }); d.hit('reed', t, .1, { n: n - 12, at: .012, pan: -.2, ...o }); }
      if (!bk) d.hit('tines', t, .13, { n: n + 12, d: Math.min(s, .9), re: Math.min(.2, s * .4), pan: -turn(q) * .5, rv: .1 }); });
  });
  return record({ bpm: 140, bars: 16, seed: 31, echo: .5, feed: .08, room: .18, loud: .135, kit: ['whistle', 'reed', 'lowreed', 'linen', 'tines', 'cello', 'block', 'skin', 'brush', 'knife', 'senit', 'ollec', 'niks', 'hsurb'] }, write);
};

// ---- Penny Row. "row": a hornpipe with a limp for a harbor nobody finished drawing. 36 bars of four at 96, which is 90 seconds.
// One voice has only been sketched: a pencil hisses where it should be, and leaves bits out. In the middle it has the tune, so
// there the band plays round a gap. `whole` is after the ink has run in, and that voice is a viola and a horn.
// Bars 0 the band sits down, 4 the hornpipe, 12 again with the whistle, 20 the gap, 28 the hornpipe.
const rC = [48, [60, 64, 67]], rC7 = [48, [58, 64, 67]], rCG = [43, [60, 64, 67]], rF = [41, [57, 60, 65]], rFm = [41, [56, 60, 65]], rG = [43, [59, 62, 65]], rDm = [38, [57, 62, 65]], rAm = [45, [57, 60, 64]], rEm = [40, [55, 59, 64]], rD7 = [38, [54, 60, 62]];
const PIER = [rC, rC, rF, rC, rDm, rG, rC, rG, rC, rC7, rF, rFm, rCG, rG, rC, rC], GAP = [rAm, rAm, rEm, rEm, rF, rF, rC, rG, rAm, rAm, rD7, rD7, rF, rFm, rCG, rG];
const HORNPIPE = [[0, 72, .5], [.5, 76, .5], [1, 79, 1], [2, 84, .5], [2.5, 83, .5], [3, 79, 1], [4, 81, .5], [4.5, 84, .5], [5, 81, .5], [5.5, 77, .5], [6, 79, 1], [7, 76, 1], [8, 77, .5], [8.5, 81, .5], [9, 77, .5], [9.5, 74, .5], [10, 71, .5], [10.5, 74, .5], [11, 79, 1], [12, 76, 1], [13, 72, 1], [14, 74, 1.5], [15.5, 71, .5], [16, 72, .5], [16.5, 76, .5], [17, 79, 1], [18, 82, 1], [19, 84, 1], [20, 81, 1], [21, 84, 1], [22, 80, 1], [23, 77, 1], [24, 79, .5], [24.5, 76, .5], [25, 72, 1], [26, 74, .5], [26.5, 77, .5], [27, 71, 1], [28, 72, 2.5]];
const HOUSE = [[0, 84, 3], [3, 83, 1], [4, 79, 3], [7, 76, 1], [8, 81, 2], [10, 77, 1], [11, 81, 1], [12, 79, 2], [14, 74, 2], [16, 76, 3], [19, 84, 1], [20, 81, 2], [22, 78, 1], [23, 81, 1], [24, 84, 2], [26, 80, 2], [28, 79, 2], [30, 77, 1], [31, 74, 1]], UNDER = [[0, 64, 4], [4, 65, 2], [6, 67, 2], [8, 69, 2], [10, 67, 2], [12, 67, 2], [14, 65, 2], [16, 64, 2], [18, 70, 2], [20, 69, 2], [22, 68, 2], [24, 67, 2], [26, 65, 2], [28, 64, 3.5]];
const harbor = whole => () => {
  const { at, write } = score(36, 4), R = rng(1913);
  // Everything on the second half of a beat comes late, and nobody is late by the same amount.
  const limp = q => q % 1 === .5 ? q + .13 : q;
  const band = (bar, chords, g = 1) => chords.forEach(([root, hand], c) => { const T = bar * 4 + c * 2, alt = chords[c - 1] && chords[c - 1][0] === root ? (root > 43 ? -5 : 7) : 0;
    at(T, (d, t) => { d.hit('tub', t + R() * .015, .15 * g, { n: root + alt, d: .9, re: .3, pan: -.1, rv: .12 }); d.hit('planks', t, .08 * g, { rv: .15 }); });
    at(T + 1, (d, t) => { hand.forEach((n, i) => { d.hit('squeeze', t, .036 * g, { n: n + (i ? 0 : 12), d: d.b * .42, at: .025, re: .09, loop: 1, lp: 2400, pan: .35, rv: .2 }); d.hit('mando', t + i * .013, .055 * g, { n: n + 12, d: .35, re: .12, pan: -.5, rv: .15 }); }); d.hit('spoons', t, .05 * g, { pan: .6, rv: .15 }); });
    at(T + limp(1.5), (d, t) => d.hit('washboard', t, .035 * g, { pan: .55, rv: .1 })); if (c % 4 === 3) at(T + limp(.5), (d, t) => d.hit('spoons', t, .035 * g, { rate: 1.1, pan: .6, rv: .15 })); });
  const pluck = (bar, notes, g = 1, up = 0) => { for (const [q, n, l] of notes) at(bar * 4 + limp(q), (d, t) => { d.hit('mando', t + R() * .012, .2 * g, { n: n + up, d: Math.max(.6, l * d.b * 1.3), re: .25, pan: -.3, rv: .25 }); if (l >= 1.5) for (let i = 1; i < l * 6; i++) d.hit('mando', t + i * d.b / 6, .1 * g * (.8 + .3 * R()), { n: n + up, d: .2, re: .08, pan: -.3, rv: .2 }); }); };
  const blow = (bar, notes, k, g = 1, up = 0, o = {}) => { for (const [q, n, l] of notes) { const Q = limp(q), L = limp(q + l) - Q; at(bar * 4 + Q, (d, t) => { const s = L * d.b * .9; d.hit(k, t, .1 * g, { n: n + up, d: s, at: Math.min(.035, s * .3), re: Math.min(.1, s * .35), loop: 1, rv: .28, ...o }); }); } };
  // The line somebody meant to come back to.
  const line = (bar, notes, g = 1, up = 0) => { for (const [q, n, l] of notes) { if (whole) at(bar * 4 + q, (d, t) => { const s = l * d.b * .98, o = { d: s, re: Math.min(.2, s * .3), loop: 1, rv: .4 }; d.hit('viola', t, .1 * g, { n: n + up, at: .1, lp: 3200, pan: .12, ...o }); d.hit('horn', t, .1 * g, { n: n + up - (n + up > 74 ? 12 : 0), at: .07, lp: 1800, pan: -.15, ...o }); }); else if ((q * 7 + n) % 5 > .5) at(bar * 4 + q, (d, t) => { const s = l * d.b * (.55 + .4 * R()); d.hit('pencil', t, .34 * g, { n: n + up, d: s, at: .03, re: .03, loop: 1, off: Math.floor(R() * 14) / 7, pan: .12, rv: .1 }); }); } };
  band(0, [rC, rC, rF, rC, rC, rC, rG, rG], .85); blow(0, [[2, 79, .5], [2.5, 76, .5], [3, 72, 1], [10, 79, .5], [10.5, 81, .5], [11, 83, 1], [14, 74, .5], [14.5, 77, .5], [15, 71, 1]], 'squeeze', .8, 0, { pan: .3 }); line(2, [[0, 64, 2], [2, 67, 2], [4, 65, 4]]);
  band(4, PIER); blow(4, HORNPIPE, 'squeeze', 1, 0, { pan: .25 }); pluck(4, HORNPIPE.filter(e => e[0] % 4 === 0), .6); line(4, UNDER);
  band(12, PIER); blow(12, HORNPIPE, 'tinny', 1.05, 12, { pan: -.05 }); blow(12, HORNPIPE, 'squeeze', .55, 0, { pan: .3 }); line(12, UNDER, 1.05); for (const q of [59, 79]) at(q, (d, t) => d.hit('bottle', t, .05, { pan: .7, rv: .3 }));
  // The gap. The band is quieter here, and polite about it.
  band(20, GAP, whole ? .8 : .7); line(20, HOUSE, whole ? 1.3 : 1.25); if (whole) { line(20, HOUSE.map(([q, n, l]) => [q, n - 12, l]), .6); GAP.forEach(([, hand], c) => at(80 + c * 2, (d, t) => hand.forEach((n, i) => d.hit('viola', t, .025, { n: n + (i ? 0 : 12), d: 2.1 * d.b, at: .2, re: .3, loop: 1, lp: 1500, pan: i - 1, rv: .4 })))); } pluck(20, [[2, 76, .5], [2.5, 79, .5], [6, 71, .5], [6.5, 76, .5], [14.5, 71, .5], [18, 72, .5], [18.5, 76, .5], [30.5, 71, .5]], .5);
  band(28, PIER, 1.05); blow(28, HORNPIPE, 'squeeze', 1, 0, { pan: .25 }); blow(28, HORNPIPE.filter(e => e[0] >= 16), 'tinny', .9, 12, { pan: -.05 }); pluck(28, HORNPIPE, .6); line(28, UNDER, 1.1); if (whole) line(28, UNDER, .5, 12); at(143, (d, t) => d.hit('bottle', t, .06, { pan: .7, rv: .3 }));
  // Finished, there is a sea. Unfinished, somebody is still shading it.
  for (let q = 0; q < 144; q += whole ? 8 : 12) at(q + 1, (d, t) => whole ? d.hit('sea', t, .09, { pan: q % 16 ? .5 : -.5, rv: .3 }) : [0, 1, 2, 3, 4].forEach(i => d.hit('washboard', t + i * .17, .014, { rate: i % 2 ? .62 : .7, pan: -.8 + i * .1, rv: .1 })));
  return record({ bpm: 96, bars: 36, seed: 19, echo: .75, feed: .15, room: .32, loud: whole ? .1 : .085, kit: ['squeeze', 'tinny', 'mando', 'tub', 'spoons', 'washboard', 'planks', 'bottle', ...(whole ? ['viola', 'horn', 'sea'] : ['pencil'])] }, write);
};

// "draft": the fight on the pier, laid out as "fight" is. The game plays each phrase again, quietly, under the next one, so every
// phrase shares its chords with its neighbours, beat for beat, and their tunes never sit a semitone apart. 8 goes round to 1.
const kCm = [48, [60, 63, 67, 72]], kFm = [41, [60, 65, 68, 72]], kEb = [51, [58, 63, 67, 70]], kAb = [44, [60, 63, 68, 72]], kGm = [43, [58, 62, 67, 70]], kBb = [46, [58, 62, 65, 70]], kDb = [49, [56, 61, 65, 68]], kCm7 = [48, [58, 63, 67, 70]], kFm6 = [38, [56, 60, 65, 68]];
const DRAFT = [
  { chords: [kCm, kFm, [48, [55, 60, 63, 67, 72]]], lead: [[0, 72, .5], [.5, 75, .5], [1, 79, 1], [2, 84, .5], [2.5, 82, .5], [3, 79, 1], [4, 80, 1], [5, 77, .5], [5.5, 80, .5], [6, 79, 2]] },
  { chords: [kEb, kAb, [44, [55, 60, 63, 68, 72]]], lead: [[0, 87, 1.5], [1.5, 84, .5], [2, 82, 1], [3, 79, .5], [3.5, 82, .5], [4, 84, 1], [5, 80, .5], [5.5, 84, .5], [6, 87, 2]] },
  { chords: [kGm, kFm, [41, [56, 60, 63, 65, 72]]], lead: [[0, 70, .5], [.5, 79, .5], [1, 82, 1.5], [2.5, 79, .5], [3, 74, .5], [3.5, 77, .5], [4, 80, 1], [5, 84, .5], [5.5, 80, .5], [6, 84, 2]] },
  { chords: [kBb, kDb, [46, [56, 58, 63, 65, 70]]], lead: [[0, 86, 1], [1, 82, .5], [1.5, 77, .5], [2, 74, 1], [3, 77, .5], [3.5, 82, .5], [4, 85, 1], [5, 80, .5], [5.5, 77, .5], [6, 80, 2]] },
  { chords: [kEb, kAb, [51, [58, 63, 65, 67, 70]]], wide: 1, lead: [[0, 79, 3], [3, 77, 1], [4, 75, 1], [5, 72, 1], [6, 87, 2]] },
  { chords: [kCm7, kFm, [48, [58, 60, 63, 67, 70]]], wide: 1, lead: [[0, 84, 2], [2, 82, 1], [3, 79, 1], [4, 80, 1.5], [5.5, 77, .5], [6, 79, 2]] },
  { chords: [kAb, kFm6, [44, [60, 63, 65, 68, 72]]], lead: [[0, 84, .5], [.5, 87, .5], [1, 84, .5], [1.5, 80, .5], [2, 75, 1], [3, 72, .5], [3.5, 75, .5], [4, 77, .5], [4.5, 80, .5], [5, 84, 1], [6, 84, 2]] },
  { chords: [kFm, kFm6, [43, [56, 60, 62, 65, 67]]], lead: [[0, 80, .5], [.5, 84, .5], [1, 89, 1], [2, 87, .5], [2.5, 84, .5], [3, 77, 1], [4, 86, 1], [5, 84, .5], [5.5, 80, .5], [6, 86, 2]] },
];
const draft = () => {
  const { at, write } = score(16, 4), R = rng(1899), KIT = { p: ['planks', .3, 0], s: ['spoons', .16, .4], w: ['washboard', .11, -.5], b: ['bottle', .09, .7], c: ['clack', .2, .05] };
  DRAFT.forEach(({ chords, lead, wide }, p) => {
    const T = p * 8, spans = [[0, 4], [4, 2], [6, 2]], add = (q, fn) => at(T + q, fn), stop = (d, q, len) => Math.min(len, 7.9 - q) * d.b, odd = p & 1;
    // Neighbouring phrases leave room for each other: one hits where the other rests.
    const lines = wide ? ['P.......P.......P.....P.P', '......s.......s.....s....', 'w...w...w...w...w...w...'] : odd ? ['P..P....P..P....P..P....P', '....C.......C.......C.s.C', '..w...w...w...w...w...w.', '......b.......b.........'] : ['P.....P.P.....P.P.....P.P', '....C..s....C..s....C...C', 'w.w.w.w.w.w.w.w.w.w.w.w.'];
    for (const line of lines) [...line].forEach((ch, i) => { const v = KIT[ch.toLowerCase()]; if (v) add(i / 4, (d, t) => d.hit(v[0], t, v[1] * (ch === ch.toLowerCase() ? .6 : 1) * (.92 + .16 * R()), { pan: v[2], rv: .08 })); });
    spans.forEach(([q0, len], c) => { const [root, hand] = chords[c], land = c === 2;
      if (land) { add(q0, (d, t) => { const s = stop(d, q0, 2), o = { d: s, re: .14, loop: 1, rv: .12 }; d.hit('tub', t, .2, { n: root, d: .75, re: .2 }); d.hit('horn', t, .08, { n: root, at: .015, ...o }); hand.forEach((n, i) => { const pan = (i / 4 - .5) * 1.4; d.hit('squeeze', t, .055, { n, at: .015, lp: 3600, pan, ...o }); d.hit('viola', t, .035, { n, at: .03, pan: -pan, ...o }); }); });
        for (let i = 0; i < 11; i++) add(q0 + i / 6, (d, t) => hand.slice(2).forEach(n => d.hit('mando', t, i ? .035 : .09, { n: n + 12, d: .2, re: .06, pan: -.4 }))); return; }
      for (let i = 0; i < len; i++) add(q0 + i, (d, t) => d.hit('tub', t, .19, { n: root + (i % 2 ? (root > 46 ? -5 : 7) : 0), d: d.b * .8, re: .1, rv: .05 }));
      if (wide) add(q0, (d, t) => hand.forEach((n, i) => { const o = { d: len * d.b * .97, at: .05, re: .12, loop: 1, rv: .15 }; d.hit('viola', t, .05, { n, pan: (i - 1.5) * .45, ...o }); d.hit('squeeze', t, .028, { n, lp: 1800, pan: (1.5 - i) * .4, ...o }); }));
      else for (let i = 0; i < len; i++) add(q0 + i + .5, (d, t) => hand.forEach((n, j) => { d.hit('squeeze', t, .05, { n, d: d.b * .3, at: .01, re: .06, loop: 1, lp: 3200, pan: .3 + j * .1, rv: .08 }); d.hit('mando', t + j * .008, .07, { n: n + 12, d: .22, re: .08, pan: -.5, rv: .08 }); }));
      // The pencil keeps up as best it can.
      for (let i = odd ? 1 : 0; i < len * 4; i += wide ? 4 : 2) add(q0 + i / 4, (d, t) => d.hit('pencil', t, .07, { n: hand[(i >> 1) % 4] + 12, d: d.b * .2, at: .004, re: .02, loop: 1, off: .03, pan: i % 4 ? .8 : -.8 })); });
    for (const [q, n, len] of lead) add(q, (d, t) => { const s = stop(d, q, len * .92), o = { d: s, re: Math.min(.1, s * .3), loop: 1, rv: .12 };
      if (wide) { d.hit('viola', t, .2, { n, at: .04, pan: .1, ...o }); d.hit('horn', t, .15, { n: n - 12, at: .04, pan: -.2, ...o }); d.hit('tinny', t, .05, { n: n + 12, at: .04, pan: .3, ...o }); }
      else { d.hit('squeeze', t, .17, { n, at: .012, lp: 5000, pan: odd ? .25 : -.1, ...o }); d.hit(odd ? 'tinny' : 'horn', t, odd ? .11 : .1, { n: n + (odd ? 12 : -12), at: .015, pan: odd ? -.25 : .1, ...o }); d.hit('mando', t, .14, { n, d: Math.min(s, .7), re: Math.min(.15, s * .4), pan: -.4 }); } });
  });
  return record({ bpm: 140, bars: 16, seed: 23, echo: .5, feed: .08, room: .17, loud: .13, kit: ['squeeze', 'tinny', 'mando', 'tub', 'spoons', 'washboard', 'planks', 'bottle', 'pencil', 'viola', 'horn', 'clack'] }, write);
};

// ---- The campfire. "camp": 24 bars of four at 64, which is 90 seconds, in E. A small guitar by the fire plays a phrase, and something
// beyond the edge of the map plays it back a beat late, getting one more note wrong each time.
// Bars 0 the fire, 8 the washing-up (the hornpipe from Penny Row, whistled by somebody who only half remembers it), 16 the fire again.
const nE = [40, [59, 64, 68]], nA = [45, [57, 61, 64]], nCs = [49, [56, 61, 64]], nFs = [42, [57, 61, 66]], nB = [47, [57, 63, 66]], nEA = [40, [57, 61, 64]], nEb = [40, [59, 64, 66]];
const FIRESIDE = [nE, nE, nEA, nE, nCs, nA, nFs, nB], EMBERS = [[0, 71, 1], [1, 76, 1.5], [2.5, 75, .5], [3, 73, 1], [4, 71, 3], [8, 73, 1], [9, 76, 1], [10, 78, 1], [11, 76, 1], [12, 71, 3], [16, 73, 1], [17, 76, 1.5], [18.5, 75, .5], [19, 73, 1], [20, 69, 3], [24, 66, 1], [25, 69, 1], [26, 73, 1], [27, 71, 1], [28, 66, 3]];
const camp = () => {
  const { at, write } = score(24, 4), R = rng(1909), up = ([root, hand], k) => [root + k, hand.map(n => n + k)], WASHING = PIER.map(c => up(c, 4));
  const roll = (q, [root, hand], g = 1, half = 0) => { at(q, (d, t) => d.hit('uke', t, .2 * g, { n: root < 47 ? root + 12 : root, d: 1.8, re: .6, lp: 1500, pan: -.1, rv: .15 })); [[.5, 0], [1, 1], [1.5, 2], [2.5, 1], [3, 2], [3.5, 0]].forEach(([p, i]) => (!half || p < 2) && at(q + p + .04, (d, t) => d.hit('uke', t + R() * .02, .085 * g * (.8 + .4 * R()), { n: hand[i], d: 1.1, re: .4, pan: -.3 + i * .12, rv: .15 }))); };
  const pick = (bar, notes, g = 1) => { for (const [q, n, l] of notes) at(bar * 4 + q, (d, t) => d.hit('uke', t + R() * .015, .27 * g, { n, d: Math.max(1, l * d.b), re: .4, pan: .1, rv: .2 })); };
  const yonder = (bar, notes, wrong, g = 1) => { notes.forEach(([q, n, l], i) => at(bar * 4 + q + 1, (d, t) => { const m = n - 12 + (wrong.includes(i) ? (i % 2 ? 2 : -1) : 0); d.hit('yonder', t, .085 * g, { n: m, to: m - (l > 2 ? .35 : 0), d: l * d.b * 1.15, at: .16, re: .4, loop: 1, lp: 900, pan: .75, rv: 1 }); })); };
  const sky = (bar, c, g = 1) => at(bar * 4, (d, t) => c[1].forEach((n, i) => { const m = n + 12 + (i === 1 ? -.12 : 0); d.hit('aurora', t, .014 * g, { n: m, to: m + .3 * (i - 1), d: 8.5 * d.b, at: 3 * d.b, re: 4 * d.b, loop: 1, off: R() * 2, pan: i - 1, rv: .9 }); }));
  FIRESIDE.forEach((c, k) => { roll(k * 4, c); roll((k + 16) * 4, k === 7 ? nEb : c); }); WASHING.forEach((c, k) => roll(32 + k * 2, c, 1.05, 1));
  pick(0, EMBERS); yonder(0, EMBERS, [7]); pick(16, EMBERS.filter(e => e[0] < 28)); pick(16, [[28, 64, 3.5]]); yonder(16, EMBERS.filter(e => e[0] < 28), [2, 7, 13]);
  // The whistler. Flat on the way up, sharp on the way down, stops to look at the pan, and goes back for the bit they missed.
  const tune = [...HORNPIPE.filter(e => e[0] < 11), [11, 79, 1.6], ...HORNPIPE.filter(e => e[0] >= 16 && e[0] < 24).map(([q, n, l]) => [q - .02, n, l]), ...HORNPIPE.filter(e => e[0] >= 20 && e[0] < 22).map(([q, n, l]) => [q + 4.4, n, l]), [27, 71, .9], [28.3, 72, 2.6]];
  let was = 72; for (const [q, n, l] of tune) { const off = (n > was ? -.28 : .2) + (R() - .5) * .3, late = R() * .09; was = n; at(32 + q + late, (d, t) => { const s = l * d.b * .86; d.hit('lips', t, .045, { n: n + 4 + off - (l >= 1 ? .7 : 0), to: n + 4 + off, d: Math.min(.09, s * .4), at: .03, re: .02, loop: 1, lp: 3200, pan: -.65, rv: .65 }); d.hit('lips', t + Math.min(.075, s * .35), .052, { n: n + 4 + off, d: s, at: .03, re: Math.min(.1, s * .3), loop: 1, lp: 3200, pan: -.65, rv: .65 }); }); }
  for (const q of [44.3, 45.1, 60.2]) at(q, (d, t) => d.hit('cow', t, .012, { rate: 1.9, pan: -.7, rv: .7 }));
  yonder(8, [[6, 71, 2], [14, 73, 2], [22, 72, 2], [29, 76, 3]], [], .8);
  [[0, nE], [6, nFs], [11, nA], [16, nE], [21, nA]].forEach(([b, c]) => sky(b, c)); for (const q of [13, 45, 77]) at(q, (d, t) => d.hit('disc', t, .012, { pan: .3, rv: .9 }));
  for (let q = 0; q < 96; q += .15 + R() ** 2 * 1.6) { const g = .02 + .05 * R() ** 3, p = -.2 + R() * .3, r = .7 + R(); at(q, (d, t) => d.hit('ember', t, g, { rate: r, pan: p, rv: .06 })); }
  return record({ bpm: 64, bars: 24, seed: 29, echo: 1, feed: .12, room: .42, loud: .065, kit: ['uke', 'yonder', 'ember', 'aurora', 'disc', 'lips', 'cow'] }, write);
};

// ---- "old": the random battle, 20 bars at 160, which is 30 seconds, in B flat. It is never quiet, it never rests on B flat, and nobody
// who wrote it expected you to be here for more than a minute. Bars 0 the tune, 8 the other tune, 16 round again.
const jBb = [46, [58, 62, 65]], jEb = [39, [58, 63, 67]], jF = [41, [57, 60, 65]], jF7 = [41, [57, 60, 63]], jGm = [43, [58, 62, 67]], jD7 = [38, [57, 60, 66]], jBF = [41, [58, 62, 65]], jC7 = [36, [58, 60, 64]];
const eighths = (q0, row) => row.map((n, i) => [q0 + i / 2, n, .5]).filter(e => e[1]);
const JOLLY = [...eighths(0, [77, 77, 82, 77, 79, 77, 74, 0, 75, 75, 79, 75, 77, 75, 72, 0, 74, 75, 77, 79, 81, 79, 77, 0, 79, 77, 75, 74, 72, 0, 77, 0]), ...eighths(16, [77, 77, 82, 77, 79, 77, 74, 0, 75, 75, 79, 75, 77, 75, 72, 0, 81, 82, 84, 81, 82, 79, 77, 0, 84, 0, 81, 0, 84, 0, 86, 0])];
const JOLLIER = eighths(0, [82, 0, 79, 82, 86, 0, 82, 0, 81, 0, 78, 81, 84, 0, 81, 0, 79, 0, 75, 79, 82, 0, 79, 0, 77, 79, 77, 74, 77, 77, 77, 0, 82, 0, 79, 82, 86, 0, 82, 0, 84, 0, 82, 79, 76, 0, 79, 0, 77, 79, 81, 82, 84, 82, 81, 79, 77, 77, 84, 77, 82, 77, 81, 0]);
const ROUNDAGAIN = eighths(0, [79, 82, 87, 82, 79, 82, 87, 0, 81, 84, 89, 84, 81, 84, 89, 0, 79, 82, 87, 82, 79, 82, 87, 0, 89, 89, 87, 86, 84, 82, 81, 79]);
const OLDCHORDS = [jBb, jEb, jF, jF, jBb, jEb, jF, jF7, jGm, jD7, jEb, jBF, jGm, jC7, jF, jF7, jEb, jF, jEb, jF7];
const cheap = (at, R) => ({
  tune(q0, notes, g = 1) { for (const [q, n, l] of notes) at(q0 + q, (d, t) => { const o = { d: l * d.b * .8, at: .002, re: .012, loop: 1 }; d.hit('pulse', t, .11 * g, { n: n + .06, pan: -.15, ...o }); d.hit('square', t, .05 * g, { n: n + 12, pan: .25, ...o }); d.hit('square', t + d.b * .5, .022 * g, { n, pan: .7, ...o }); }); },
  under(q0, notes, g = 1) { for (const [q, n, l] of notes) { const c = OLDCHORDS[Math.floor((q0 + q) / 4) % 20][1], m = [...c, ...c.map(x => x + 12)].filter(x => x < n - 2).pop(); at(q0 + q, (d, t) => d.hit('pulse', t, .05 * g, { n: m, d: l * d.b * .8, at: .002, re: .012, loop: 1, pan: .3 })); } },
  band(bar, chords, g = 1) { chords.forEach(([root, hand], c) => { for (let i = 0; i < 16; i++) at((bar + c) * 4 + i / 4, (d, t) => { d.hit('square', t, .026 * g, { n: hand[i % 3] + 12, d: d.b * .2, at: .002, re: .01, loop: 1, pan: i % 2 ? .6 : -.6 }); if (i % 2 === 0) d.hit('tri', t, .11 * g, { n: root + 12 * (i % 4 === 2) + (root < 41 ? 12 : 0), d: d.b * .4, at: .002, re: .02, loop: 1 }); if (i % 8 === 0) d.hit('thud', t, .16 * g); if (i % 8 === 4) d.hit('hiss', t, .13 * g, { pan: .1 }); else if (i % 2 === 0) d.hit('hiss', t, .035 * g, { rate: 1.8, d: .03, re: .01, pan: -.2 }); if (i === 6 || i === 14) d.hit('cow', t, .05 * g, { pan: .45 }); }); }); },
});
const old = () => {
  const { at, write } = score(20, 4), R = rng(9114), c = cheap(at, R);
  c.band(0, OLDCHORDS); c.tune(0, JOLLY); c.under(0, JOLLY); c.tune(32, JOLLIER); c.under(32, JOLLIER); c.tune(64, ROUNDAGAIN); c.under(64, ROUNDAGAIN, .8);
  for (const q of [0, 16, 32, 64, 68, 72, 76, 79]) at(q, (d, t) => OLDCHORDS[Math.floor(q / 4)][1].forEach((n, i) => d.hit('tutti', t, .06, { n, pan: (i - 1) * .4, rv: .15 })));
  return record({ bpm: 160, bars: 20, seed: 30, echo: .5, feed: .05, room: .12, loud: .1, kit: ['pulse', 'square', 'tri', 'hiss', 'thud', 'cow', 'tutti'] }, write);
};
// "won": once, four and a half seconds. The only time that band is ever allowed to finish.
const won = () => {
  const { at, write } = score(3, 4), R = rng(1), c = cheap(at, R), T = [[0, 74, .5], [.5, 77, .5], [1, 82, 1], [2, 79, .5], [2.5, 82, .5], [3, 87, 1], [4, 86, .5], [4.5, 84, .5], [5, 81, .5], [5.5, 84, .5], [6, 82, 4.5]];
  c.tune(0, T); T.forEach(([q, n, l], i) => at(q, (d, t) => d.hit('pulse', t, .06, { n: [70, 74, 77, 75, 79, 82, 81, 81, 77, 77, 77][i], d: l * d.b * .8, at: .002, re: .012, loop: 1, pan: .3 })));
  [[0, jBb], [2, jEb], [4, jF], [6, jBb]].forEach(([q, [root, hand]]) => at(q, (d, t) => { hand.forEach((n, i) => d.hit('tutti', t, .08, { n, pan: (i - 1) * .4, rv: .2 })); d.hit('tri', t, .065, { n: root < 41 ? root + 12 : root, d: (q < 6 ? 1.7 : 4) * d.b, at: .002, re: .05, loop: 1 }); d.hit('thud', t, .16); d.hit('hiss', t, .13); }));
  for (let i = 0; i < 18; i++) at(6 + i / 4, (d, t) => d.hit('square', t, .05 * (1 - i / 20), { n: jBb[1][i % 3] + 12 + 12 * (Math.floor(i / 3) % 2), d: d.b * .22, at: .002, re: .01, loop: 1, pan: i % 2 ? .6 : -.6 })); for (const q of [5, 5.25, 5.5, 5.75]) at(q, (d, t) => d.hit('hiss', t, .08));
  return record({ bpm: 160, bars: 3, seed: 32, echo: .5, feed: .05, room: .15, loud: .11, once: true, kit: ['pulse', 'square', 'tri', 'hiss', 'thud', 'cow', 'tutti'] }, write);
};

// "swarm": the same tune let out of its box. Laid out as "fight" is: 8 phrases of 8 beats at 140, landing on beat 6. The first bars are still
// the menu's; then there are trumpets. Phrases 7 and 8 are the tower, and climb.
const sBb = [46, [58, 62, 65, 70]], sEb = [39, [58, 63, 67, 70]], sF = [41, [57, 60, 65, 69]], sDm = [38, [57, 62, 65, 69]], sGm = [43, [58, 62, 67, 70]], sCm = [36, [60, 63, 67, 70]], sEbm = [39, [58, 63, 66, 70]], sF2 = [41, [60, 65, 69, 72]];
const SWARM = [
  { chords: [sBb, sEb, [41, [57, 60, 65, 69, 72]]], lead: [...eighths(0, [77, 77, 82, 77, 79, 77, 74, 0, 75, 75, 79, 75]), [6, 81, 2]] },
  { chords: [sF, sDm, [43, [58, 62, 65, 67, 70]]], lead: [...eighths(0, [74, 75, 77, 79, 81, 79, 77, 0, 77, 81]), [5, 86, 1], [6, 82, 2]] },
  { chords: [sBb, sEb, [44, [60, 63, 67, 68, 72]]], lead: [...eighths(0, [77, 77, 82, 77, 79, 77, 74, 0, 79, 82, 87, 82]), [6, 84, 2]] },
  { chords: [sGm, sCm, [38, [57, 60, 62, 66, 69]]], lead: [...eighths(0, [82, 0, 79, 82, 86, 0, 82, 0, 84, 87, 84, 0]), [6, 84, 2]] },
  { chords: [sBb, sGm, [39, [58, 62, 63, 67, 70]]], wide: 1, lead: [[0, 77, 1], [1, 82, 1], [2, 86, 2], [4, 84, 1], [5, 82, 1], [6, 79, 2]] },
  { chords: [sCm, sF, [46, [58, 62, 65, 70, 74]]], wide: 1, lead: [[0, 75, 1], [1, 79, 1], [2, 84, 2], [4, 82, 1], [5, 81, 1], [6, 82, 2]] },
  { chords: [sEb, sF2, [49, [56, 61, 65, 68, 73]]], lead: [...eighths(0, [79, 79, 87, 79, 82, 87, 84, 0, 81, 84, 81, 87]), [6, 89, 2]] },
  { chords: [sEb, sEbm, [41, [57, 60, 63, 65, 69]]], lead: [...eighths(0, [82, 82, 87, 82, 86, 87, 91, 0, 90, 87, 90, 87]), [6, 93, 2]] },
];
const swarm = () => {
  const { at, write } = score(16, 4), R = rng(9115), KIT = { k: ['kickoff', .29, 0], c: ['claps', .22, .1], h: ['hiss', .05, -.3], w: ['cow', .05, .5] };
  SWARM.forEach(({ chords, lead, wide }, p) => {
    const T = p * 8, spans = [[0, 4], [4, 2], [6, 2]], add = (q, fn) => at(T + q, fn), stop = (d, q, len) => Math.min(len, 7.9 - q) * d.b, tower = p > 5;
    const lines = wide ? ['K.....K.K.....K.K.....K.K', '....C.......C.......C...C', 'h.h.h.h.h.h.h.h.h.h.h.h.'] : tower ? ['K...K...K...K...K.K.K.K.K', '....C.......C...C.C.CCCCC', 'hhHhhhHhhhHhhhHhhhHhhhHh', '..W..W..W..W..W..W..W.W.'] : ['K..K..K.K..K..K.K..K..K.K', '....C.......C..c....C.c.C', 'h.Hhh.Hhh.Hhh.Hhh.Hhh.Hh', '......W.......W.......W.'];
    for (const line of lines) [...line].forEach((ch, i) => { const v = KIT[ch.toLowerCase()]; if (v) add(i / 4, (d, t) => d.hit(v[0], t, v[1] * (ch === ch.toLowerCase() ? .6 : 1) * (.94 + .12 * R()), { pan: v[2], rv: .07, ...(ch.toLowerCase() === 'h' ? { rate: 1.8, d: .035, re: .01 } : {}) })); });
    // Up it goes, and off.
    for (const [q, pan, r] of wide ? [[2.8, -.7, 1], [4.8, .7, 1.15]] : [[1, .7, 1.2], [2.8, -.6, 1], [4.8, .3, 1.35]]) add(q, (d, t) => { d.hit('rocket', t, .05, { rate: r, pan, rv: .2 }); d.hit('burst', t + .5 / r, q > 4 ? .06 : .1, { rate: r, d: Math.min(1.3, (7.9 - q) * d.b - .5 / r), pan, rv: .15 }); });
    add(6, (d, t) => d.hit('burst', t, .24, { d: 1.9 * d.b, re: .2, rv: .1 }));
    spans.forEach(([q0, len], c) => { const [root, hand] = chords[c], land = c === 2, low = root < 40 ? root + 12 : root;
      if (land) { add(q0, (d, t) => { const s = stop(d, q0, 2), o = { d: s, re: .14, loop: 1, rv: .12 }; d.hit('tri', t, .13, { n: low, at: .01, ...o }); hand.forEach((n, i) => { const pan = (i / 4 - .5) * 1.4; d.hit('trumpets', t, .055, { n, at: .015, off: R(), pan, ...o }); d.hit('viola', t, .04, { n: n + 12, at: .03, pan: -pan, ...o }); d.hit('tutti', t, .07, { n, pan }); }); }); return; }
      // The jellies bounce the bass between them.
      for (let i = 0; i < len * 2; i++) add(q0 + i / 2, (d, t) => { d.hit('jelly', t, i % 2 ? .13 : .18, { n: low + [0, 12, 7, 12][i % 4], d: .3, pan: i % 2 ? .3 : -.3, rv: .06 }); if (i % 2) d.hit('jelly', t + d.b * .25, .08, { n: hand[i % 4] + 24, d: .2, pan: Math.sin(i * 2 + p) * .9, rv: .1 }); });
      if (wide) add(q0, (d, t) => hand.forEach((n, i) => { const o = { d: len * d.b * .97, at: .05, re: .12, loop: 1, rv: .15 }; d.hit('viola', t, .06, { n: n + 12, pan: (i - 1.5) * .45, ...o }); d.hit('trumpets', t, .03, { n, off: R(), lp: 1800, pan: (1.5 - i) * .4, ...o }); }));
      else for (const q of [.5, 1.5, 1.75, 2.5, 3.5].filter(q => q < len)) add(q0 + q, (d, t) => hand.forEach((n, i) => d.hit('trumpets', t, .05, { n, d: d.b * .22, at: .008, re: .04, loop: 1, off: R(), pan: (i - 1.5) * .45, rv: .1 })));
      for (let i = 0; i < len * 4; i++) add(q0 + i / 4, (d, t) => d.hit('square', t, .025, { n: hand[i % 4] + 12 * (1 + (i >> 2 & 1) * tower), d: d.b * .2, at: .002, re: .01, loop: 1, pan: i % 2 ? .7 : -.7 })); });
    for (const [q, n, len] of lead) add(q, (d, t) => { const s = stop(d, q, len * .92), o = { d: s, re: Math.min(.1, s * .3), loop: 1, rv: .12 }, hi = n > 88 ? -12 : 0;
      // Three of them, side by side: trumpet, reed, whistle. In the very first bar it is only the menu playing.
      const menu = p === 0 && q < 4; d.hit('pulse', t, menu ? .2 : .07, { n, at: .002, pan: -.1, ...o });
      if (menu) { if (q % 1 === 0) d.hit('trumpets', t, .03 + .03 * q, { n, at: .015, off: .3, ...o }); return; }
      d.hit('trumpets', t, .21, { n: n + hi, at: .015, off: .3, pan: -.35, ...o }); d.hit('lowreed', t, .09, { n: n - 12, at: .015, pan: 0, ...o }); d.hit('tinny', t, wide ? .1 : .07, { n: n + 12 + hi, at: .015, pan: .35, ...o });
      if (wide || q === 6 || tower) { const c = chords[q < 4 ? 0 : q < 6 ? 1 : 2][1], m = [...c, ...c.map(x => x + 12)].filter(x => x < n - 2).sort((a, b) => a - b).pop(); d.hit('trumpets', t, .1, { n: m, at: .015, off: .8, pan: .2, ...o }); } });
  });
  return record({ bpm: 140, bars: 16, seed: 34, echo: .5, feed: .08, room: .17, loud: .14, kit: ['pulse', 'square', 'tri', 'hiss', 'cow', 'tutti', 'trumpets', 'jelly', 'kickoff', 'claps', 'rocket', 'burst', 'viola', 'lowreed', 'tinny'] }, write);
};

// ---- The castle. "castle": 20 bars of four, four and a half seconds each, which is 90 seconds. One note, the A over middle C, is held
// from the first moment to the last and round again. Ten chords go by under it. The one it is waiting for, D, is not among them.
const KING = [[0, 62, 3], [3, 64, 1], [4, 66, 4], [8, 67, 3], [11, 66, 1], [12, 64, 4], [16, 62, 3], [19, 64, 1], [20, 66, 4], [24, 64, 3], [27, 62, 1], [28, 60, 4], [32, 65, 3], [35, 67, 1], [36, 69, 4], [40, 70, 3], [43, 69, 1], [44, 65, 4], [48, 62, 3], [51, 65, 1], [52, 67, 4], [56, 67, 3], [59, 65, 1], [60, 63, 4], [64, 64, 3], [67, 67, 1], [68, 69, 4], [72, 62, 3], [75, 64, 1], [76, 64, 3.5]];
const HELD = [[43, [59, 62, 66]], [40, [59, 62, 67]], [47, [57, 62, 66]], [48, [59, 64, 67]], [41, [57, 60, 64]], [46, [57, 62, 65]], [43, [58, 62, 65]], [51, [58, 62, 67]], [48, [57, 62, 64]], [45, [59, 62, 64]]];
const castle = () => {
  const { at, write } = score(20, 4), R = rng(1910);
  // The note. It is passed from breath to breath so that nobody hears where one ends.
  for (let q = 0; q < 80; q += 4) at(q, (d, t) => { for (const [k, g, n, pan] of [['glow', .1, 69, -.3], ['glow', .07, 81, .4], ['boys', .05, 69, .25], ['crown', .022, 69, 0]]) d.hit(k, t, g, { n, d: 8 * d.b, at: 3.9 * d.b, re: 3.9 * d.b, loop: 1, off: R() * 2, lp: 3000, pan, rv: .3 }); });
  HELD.forEach(([root, hand], c) => { const T = c * 8;
    at(T, (d, t) => { hand.forEach((n, i) => { d.hit('glow', t, .065, { n, d: 9.5 * d.b, at: 1.6 * d.b, re: 2 * d.b, loop: 1, off: R() * 2, pan: (i - 1) * .7, rv: .5 }); d.hit('men', t, .045, { n, d: 9 * d.b, at: 2 * d.b, re: 2 * d.b, loop: 1, off: R() * 2, pan: (1 - i) * .6, rv: .6 }); }); d.hit('crown', t, .05, { n: root, d: 8 * d.b, at: .9 * d.b, re: 1.2 * d.b, loop: 1, lp: 700, rv: .4 }); if (c % 2 === 0) d.hit('gong', t, .07, { n: root + (root < 46 ? 12 : 0), pan: -.3, rv: .7 }); });
    // Arms that have been up for a very long time.
    for (const q of [0, 4]) at(T + q, (d, t) => { d.hit('heart', t, .13, { rv: .4 }); d.hit('heart', t + .34, .08, { rv: .4 }); });
    at(T + 6, (d, t) => [0, 1, 2].forEach(i => d.hit('bells', t + i * d.b * .5, .028, { n: hand[2 - i] + 24, pan: .6 - i * .5, rv: .95 }))); });
  for (const [q, n, l] of KING) at(q, (d, t) => { const o = { d: l * d.b * .97, at: Math.min(.4, l * d.b * .3), re: Math.min(.6, l * d.b * .3), loop: 1, rv: .7 }; d.hit('crown', t, .1, { n, lp: 1500, pan: -.2, ...o }); d.hit('horn', t, .08, { n, pan: .2, ...o }); if (q >= 32) d.hit('viola', t, .045, { n: n + 12, lp: 2200, pan: .4, ...o }); });
  for (let q = 1; q < 80; q += 7) at(q, (d, t) => d.hit('windy', t, .05, { rate: .8 + R() * .4, pan: R() * 1.4 - .7, rv: .4 }));
  return record({ bpm: 160 / 3, bars: 20, seed: 35, echo: 1, feed: .2, room: .6, loud: .085, kit: ['glow', 'boys', 'men', 'crown', 'horn', 'viola', 'gong', 'heart', 'bells', 'windy'] }, write);
};

// "last": the last fight, laid out as "fight" is, in D. Every phrase is somewhere they have been: 1 the square, 2 the inn, 3 Cold Hollow,
// 4 the first fight, 5 the orchard, 6 the campfire, 7 Penny Row. 8 is the king, with his one note over all of it.
const lD = [38, [57, 62, 66, 69]], lBm = [47, [59, 62, 66, 69]], lG = [43, [59, 62, 67, 71]], lEm = [40, [59, 64, 67, 71]], lDm = [38, [57, 62, 65, 69]], lBb = [46, [58, 62, 65, 70]], lE0 = [40, [58, 62, 64, 67]], lGm = [43, [58, 62, 67, 70]];
const LAST = [
  { who: ['oca', 'gut'], chords: [lBm, lG, [45, [57, 61, 64, 69, 73]]], lead: [[0, 78, 1.5], [1.5, 81, .5], [2, 76, 1.5], [3.5, 81, .5], [4, 78, .75], [4.75, 76, .25], [5, 74, 1], [6, 76, 2]] },
  { who: ['shelf', 'gut'], chords: [lD, lG, [47, [57, 59, 62, 66, 69]]], lead: [[0, 78, .5], [.5, 81, .5], [1, 79, .5], [1.5, 78, 1], [2.5, 74, .5], [3, 76, .75], [3.75, 78, .25], [4, 79, 1], [5, 81, .5], [5.5, 83, .5], [6, 81, 2]] },
  { who: ['boys', 'principal'], chords: [lDm, lBb, [41, [57, 60, 65, 69, 72]]], lead: [[0, 74, 1], [1, 76, .5], [1.5, 77, .5], [2, 76, 2], [4, 74, 1], [5, 72, 1], [6, 77, 2]] },
  { who: ['brass', 'bows'], chords: [lDm, lE0, [45, [55, 57, 61, 64, 69]]], lead: [[0, 74, 1], [1, 77, .5], [1.5, 81, 1], [2.5, 79, .5], [3, 77, .5], [3.5, 74, .5], [4, 76, .5], [4.5, 79, .5], [5, 82, .5], [5.5, 79, .5], [6, 85, 2]] },
  { who: ['reed', 'tines'], chords: [lD, lEm, [43, [59, 62, 66, 67, 71]]], wide: 1, lead: [[0, 78, 1.5], [1.5, 81, .5], [2, 83, 1.5], [3.5, 78, .5], [4, 79, 1], [5, 83, 1], [6, 86, 2]] },
  { who: ['lips', 'uke'], chords: [lD, lG, [38, [57, 62, 66, 69, 74]]], wide: 1, lead: [[0, 69, 1], [1, 74, 1], [2, 73, .5], [2.5, 71, .5], [3, 69, 1], [4, 71, .5], [4.5, 74, .5], [5, 76, 1], [6, 78, 2]] },
  { who: ['squeeze', 'mando'], chords: [lD, lG, [48, [57, 62, 64, 67, 72]]], lead: [[0, 74, .5], [.5, 78, .5], [1, 81, 1], [2, 86, .5], [2.5, 85, .5], [3, 81, 1], [4, 83, .5], [4.5, 86, .5], [5, 83, .5], [5.5, 79, .5], [6, 81, 2]] },
  { who: ['crown', 'boys'], chords: [lGm, lBb, [45, [58, 61, 64, 67, 69]]], lead: [[0, 79, 1], [1, 82, .5], [1.5, 86, 1.5], [3, 82, 1], [4, 86, .5], [4.5, 84, .5], [5, 82, .5], [5.5, 86, .5], [6, 88, 2]] },
];
const HELDTONES = new Set(['oca', 'boys', 'principal', 'brass', 'bows', 'reed', 'lips', 'squeeze', 'crown']);
const last = () => {
  const { at, write } = score(16, 4), R = rng(1999), KIT = { k: ['kickoff', .29, 0], s: ['crack', .3, .05], o: ['toms', .24, 0], d: ['doors', .16, 0], h: ['tss', .1, -.35], x: ['crash', .18, .4] };
  LAST.forEach(({ chords, lead, wide, who }, p) => {
    const T = p * 8, spans = [[0, 4], [4, 2], [6, 2]], add = (q, fn) => at(T + q, fn), stop = (d, q, len) => Math.min(len, 7.9 - q) * d.b, king = p === 7;
    const lines = wide ? ['x...............', 'K.....K.K.....K.K.....K.K', '....S.......S.......S....', '........o.o.O.......o.O.O'] : ['x.......................x', p & 1 ? 'K..K..K.K..K..K.K..K..K.K' : 'K.....K.K..K..K.K.K...K.K', '....S..s....S..s....S.sSS', '..o...o...oo..o...o.OOOO.', 'hhHhhhHhhhHhhhHhhhHhhhH..', ...(king ? ['D...D...D...D...D.D.D.D.D'] : ['D.......D.......D.......D'])];
    for (const line of lines) [...line].forEach((ch, i) => { const c = ch.toLowerCase(), v = KIT[c]; if (v) add(i / 4, (d, t) => d.hit(v[0], t, v[1] * (ch === c && c !== 'x' ? .55 : 1) * (.94 + .12 * R()), { n: c === 'o' ? 60 + [0, 4, -3, 6][i & 3] : 60, d: c === 'x' ? (i ? .75 : 1.5) : Math.min(.85, (31.7 - i) / 4 * d.b), re: .06, pan: c === 'o' ? (i % 8 - 3.5) * .2 : v[2], rv: .08 })); });
    spans.forEach(([q0, len], c) => { const [root, hand] = chords[c], land = c === 2, low = root < 40 ? root + 12 : root;
      if (land) add(q0, (d, t) => { const s = stop(d, q0, 2), o = { d: s, re: .14, loop: 1, rv: .14 }; d.hit('crown', t, .1, { n: low, at: .015, ...o }); d.hit('pick', t, .14, { n: low, d: s, re: .15 }); d.hit('gong', t, .08, { n: 62, d: s, re: .2 }); hand.forEach((n, i) => { const pan = (i / 4 - .5) * 1.5; d.hit('trumpets', t, .045, { n, at: .02, off: R(), pan, ...o }); d.hit('boys', t, .06, { n: n + 12, at: .04, off: R() * 2, pan: -pan, ...o }); d.hit('men', t, .05, { n, at: .04, off: R() * 2, pan, ...o }); d.hit('bows', t, .035, { n: n + 12, at: .02, off: R() * 2, pan: -pan, ...o }); }); });
      else { for (let i = 0; i < len * 4; i++) if (wide ? i % 4 === 0 : i % 4 !== 1) add(q0 + i / 4, (d, t) => d.hit('pick', t, i % 4 ? .1 : .15, { n: low + (i % 4 === 3 ? 12 : 0), d: d.b * (wide ? .9 : .24), re: .03, lp: 2600 }));
        if (wide) add(q0, (d, t) => hand.forEach((n, i) => { const o = { d: len * d.b * .97, at: .05, re: .12, loop: 1, rv: .18, pan: (i - 1.5) * .5 }; d.hit('bows', t, .045, { n: n + 12, off: R() * 2, ...o }); d.hit('boys', t, .055, { n: n + 12, off: R() * 2, ...o }); d.hit('men', t, .045, { n, off: R() * 2, ...o }); }));
        else for (let i = 0; i < len * 4; i++) if (![1, 7, 9, 15].includes(i)) add(q0 + i / 4, (d, t) => d.hit('bows', t, i % 4 ? .07 : .1, { n: hand[[0, 1, 2, 3, 2, 3, 1, 2][i % 8]] + 12, d: d.b * .2, at: .006, re: .03, loop: 1, off: R() * 2, pan: i % 2 ? .5 : -.5, rv: .08 }));
        if (!wide) add(q0, (d, t) => hand.forEach((n, i) => d.hit('men', t, .05, { n, d: len * d.b * .95, at: .03, re: .1, loop: 1, off: R() * 2, pan: (i - 1.5) * .45, rv: .12 }))); } });
    // Whoever the tune belongs to plays it, and everybody else has learned it.
    for (const [q, n, len] of lead) add(q, (d, t) => { const s = stop(d, q, len * .93), o = { d: s, re: Math.min(.1, s * .3), rv: .12 };
      for (const [k, g, u, pan] of [[who[0], who[0] === 'shelf' ? .09 : .17, p === 5 ? 12 : 0, -.2], [who[1], .13, p === 5 || p === 1 ? 12 : 0, .35]]) HELDTONES.has(k) ? d.hit(k, t, g, { n: n + u, at: .02, loop: 1, off: .4, pan, ...o }) : d.hit(k, t, g * 1.4, { n: n + u, pan, d: Math.max(s, .16), re: .06, rv: .12 });
      if (who[0] === 'shelf') d.hit('shelf', t, .06, { n, d: Math.max(s, .2), re: .08, pan: 0 });
      d.hit('trumpets', t, wide ? .1 : .2, { n, at: .015, loop: 1, off: .3, pan: .1, ...o }); d.hit('bows', t, .09, { n: n + (n < 80 ? 12 : 0), at: .02, loop: 1, off: .9, pan: -.4, ...o }); d.hit('horn', t, .08, { n: n - 12, at: .02, loop: 1, ...o }); });
    if (king) add(0, (d, t) => { for (const [n, g, pan] of [[69, .1, -.3], [81, .09, .3], [93, .03, 0]]) d.hit('glow', t, g, { n, d: 7.85 * d.b, at: 2 * d.b, re: .12, loop: 1, pan, rv: .15 }); });
  });
  return record({ bpm: 140, bars: 16, seed: 36, echo: .5, feed: .08, room: .2, loud: .15, kit: ['trumpets', 'bows', 'men', 'boys', 'principal', 'crown', 'horn', 'glow', 'gong', 'pick', 'oca', 'gut', 'shelf', 'brass', 'reed', 'tines', 'lips', 'uke', 'squeeze', 'mando', 'kickoff', 'crack', 'toms', 'doors', 'tss', 'crash'] }, write);
};

// ---- After. "credits": once, 40 bars of three at 96, which is 75 seconds, in D. A new tune, because it is a goodbye; the square's old one comes by
// in the middle to shake hands. Bars 0 the small guitar, 4 the goodbye, 20 the square, 28 the goodbye with everybody, 36 the end, and it is one.
const gD = [50, [57, 62, 66]], gFs = [42, [57, 61, 66]], gG = [43, [59, 62, 67]], gDF = [42, [57, 62, 66]], gEm = [40, [59, 64, 67]], gA = [45, [57, 61, 64]], gA7 = [45, [55, 61, 64]], gGm = [43, [58, 62, 67]], gDA = [45, [57, 62, 66]];
const GLAD = [gD, gFs, gG, gDF, gEm, gA, gD, gA7, gD, gFs, gG, gGm, gDA, gA7, gD, gD];
const GOODBYE = [[0, 78, 2], [2, 81, 1], [3, 81, 2], [5, 76, 1], [6, 79, 1], [7, 78, 1], [8, 76, 1], [9, 78, 3], [12, 76, 1], [13, 79, 1], [14, 83, 1], [15, 81, 2], [17, 79, 1], [18, 78, 1.5], [19.5, 76, .5], [20, 74, 1], [21, 76, 3], [24, 78, 2], [26, 81, 1], [27, 81, 2], [29, 85, 1], [30, 86, 1], [31, 83, 1], [32, 79, 1], [33, 82, 2], [35, 79, 1], [36, 78, 1], [37, 81, 1], [38, 78, 1], [39, 76, 2], [41, 73, 1], [42, 74, 5]];
const BELOW = [[0, 66, 3], [3, 69, 3], [6, 71, 3], [9, 69, 3], [12, 67, 3], [15, 69, 3], [18, 69, 3], [21, 67, 3], [24, 66, 3], [27, 69, 3], [30, 71, 3], [33, 70, 3], [36, 69, 3], [39, 67, 3], [42, 66, 5]];
const LOOPED = new Set(['oca', 'reed', 'squeeze', 'horn', 'viola', 'trumpets', 'boys', 'men', 'lips', 'crown', 'glow', 'bows', 'square', 'linen', 'tinny', 'aurora', 'fiddle']);
const voice = (at, k, q0, notes, g, o = {}) => { for (const [q, n, l] of notes) at(q0 + q, (d, t) => { const s = l * d.b * .97, u = o.up || 0; LOOPED.has(k) ? d.hit(k, t, g, { at: Math.min(.06, s * .3), re: Math.min(.18, s * .35), loop: 1, off: .4, rv: .3, ...o, n: n + u, d: s }) : d.hit(k, t, g, { rv: .3, re: .4, ...o, n: n + u, d: Math.max(1, l * d.b * 1.6) }); }); };
const credits = () => {
  const { at, write } = score(40, 3), R = rng(2026);
  const strum = (bar, chords, g = 1, full = 0) => chords.forEach(([root, hand], c) => { const T = (bar + c) * 3; at(T, (d, t) => { d.hit('gut', t, .2 * g, { n: root, d: 1.6, re: .4, pan: -.2, rv: .2 }); if (full) { d.hit('tub', t, .07 * g, { n: root, d: 1, re: .3 }); d.hit('tuba', t, .045 * g, { n: root, d: d.b * 1.5, at: .03, re: .3, loop: 1, lp: 700, rv: .2 }); } });
    [[1, 0], [1.5, 2], [2, 1], [2.5, 2]].forEach(([q, i]) => at(T + q, (d, t) => d.hit('uke', t + R() * .01, .11 * g, { n: hand[i] + (i ? 0 : 12), d: .8, re: .3, pan: .3, rv: .2 }))); if (full) for (const q of [1, 2]) at(T + q, (d, t) => { hand.forEach((n, i) => d.hit('squeeze', t, .026 * g, { n, d: d.b * .5, at: .03, re: .1, loop: 1, lp: 2200, pan: .5 - i * .1, rv: .2 })); d.hit('jingle', t, .035 * g, { pan: .6, rv: .2 }); d.hit('brush', t, .04 * g, { pan: -.4, rv: .1 }); }); });
  const swell = (bar, chords, g, k) => chords.forEach(([, hand], c) => at((bar + c) * 3, (d, t) => hand.forEach((n, i) => d.hit(k, t, g, { n, d: 3.5 * d.b, at: .4, re: .6, loop: 1, off: R() * 2, pan: i - 1, rv: .4 }))));
  strum(0, [gD, gG, gD, gA7], .9); voice(at, 'shelf', 0, [[5, 78, 1], [8, 79, 1], [11, 76, 1]], .1, { up: 12 });
  strum(4, GLAD); voice(at, 'oca', 12, GOODBYE.filter(e => e[0] < 24), .085); voice(at, 'shelf', 36, GOODBYE.filter(e => e[0] >= 24).map(([q, n, l]) => [q - 24, n, l]), .16, { up: 12, pan: .2 }); voice(at, 'reed', 36, GOODBYE.filter(e => e[0] >= 24).map(([q, n, l]) => [q - 24, n, l]), .13, { pan: -.2 }); swell(8, GLAD.slice(4), .035, 'linen'); voice(at, 'horn', 36, BELOW.filter(e => e[0] >= 24).map(([q, n, l]) => [q - 24, n, l]), .07, { pan: -.4 });
  // The square, as it was, a little lower down.
  strum(20, A2.map(([r, h]) => [r - 5 < 38 ? r + 7 : r - 5, h.slice(1).map(n => n - 5)]), .95, 1); voice(at, 'fiddle', 60, AIR2, .12, { up: -5, pan: .25, lp: 3000 }); voice(at, 'squeeze', 60, AIR2, .1, { up: 7, pan: -.3 }); voice(at, 'lips', 72, AIR2.filter(e => e[0] >= 12).map(([q, n, l]) => [q - 12, n, l]), .05, { up: 7, pan: -.6, rv: .6 }); swell(20, A2.map(([r, h]) => [r, h.slice(1).map(n => n - 5)]), .035, 'linen'); at(83, (d, t) => d.hit('crash', t, .03, { pan: .3, rv: .4 }));
  // Everybody who was ever in it.
  const HOME = GOODBYE.filter(e => e[0] >= 24).map(([q, n, l]) => [q - 24, n, Math.min(l, 3)]), LOW = BELOW.filter(e => e[0] >= 24).map(([q, n, l]) => [q - 24, n, Math.min(l, 3)]);
  strum(28, GLAD.slice(8), 1.1, 1); at(84, (d, t) => { d.hit('crash', t, .11, { rv: .4 }); d.hit('doors', t, .16, { rv: .3 }); }); for (const [k, g, up, pan] of [['trumpets', .12, 0, .1], ['oca', .11, 12, -.2], ['viola', .1, 0, -.4], ['squeeze', .08, 0, .4], ['shelf', .1, 12, .3], ['boys', .09, 12, 0]]) voice(at, k, 84, HOME, g, { up, pan }); voice(at, 'horn', 84, LOW, .12, { pan: -.3 }); voice(at, 'men', 84, LOW, .09, { pan: .3 }); swell(28, GLAD.slice(8), .05, 'bows'); swell(28, GLAD.slice(8), .05, 'boys'); for (let b = 28; b < 36; b++) at(b * 3, (d, t) => d.hit('toms', t, .1, { pan: -.2, rv: .2 }));
  // The end. One more look, then the chord, all the way down, and a small bell to say so.
  at(108, (d, t) => { d.hit('gut', t, .18, { n: 43, rv: .3 }); [59, 62, 67, 71].forEach((n, i) => d.hit('uke', t + i * .04, .12, { n, d: 1.4, re: .5, pan: i * .2 - .3, rv: .3 })); }); voice(at, 'oca', 108, [[0, 79, 1], [1, 78, 1], [2, 76, 1]], .09); at(111, (d, t) => { d.hit('gut', t, .16, { n: 45, rv: .3 }); [57, 61, 64, 67].forEach((n, i) => d.hit('uke', t + i * .05, .11, { n, d: 1.4, re: .5, pan: i * .2 - .3, rv: .3 })); }); voice(at, 'oca', 111, [[0, 73, 1.5], [1.5, 76, .5], [2, 73, 1]], .085);
  at(114, (d, t) => { d.hit('gut', t, .22, { n: 50, rv: .35 }); d.hit('gut', t, .14, { n: 38, rv: .35 }); [57, 62, 66, 69, 74, 78].forEach((n, i) => { d.hit('uke', t + i * .06, .13, { n, pan: i * .15 - .4, rv: .4 }); d.hit(i % 2 ? 'boys' : 'linen', t, .05, { n, d: 3.7, at: .25, re: 2.8, loop: 1, off: R() * 2, pan: .5 - i * .2, rv: .5 }); }); }); voice(at, 'oca', 114, [[0, 74, 4]], .065, { re: 1 }); at(116.4, (d, t) => d.hit('bells', t, .07, { n: 86, pan: .3, rv: .6 }));
  return record({ bpm: 96, bars: 40, beats: 3, seed: 37, echo: 1, feed: .18, room: .4, loud: .095, once: true, kit: ['gut', 'uke', 'tub', 'tuba', 'squeeze', 'jingle', 'brush', 'shelf', 'oca', 'reed', 'linen', 'horn', 'fiddle', 'lips', 'crash', 'doors', 'trumpets', 'viola', 'boys', 'men', 'bows', 'toms', 'bells'] }, write);
};

// "beyond": once, 30 bars of four at 96, which is 75 seconds, in C, which is what blank paper would be in. It starts as one plain beep, the
// note that never loaded at the inn. Something joins every bar or two, and nothing that has joined ever leaves, until the last question.
// Bars 0 the beep, 4 the walking tune, 12 again, 20 again with everyone, 28 the band waits, and the tune asks.
const bC = [48, [60, 64, 67]], bG = [43, [59, 62, 67]], bAm = [45, [57, 60, 64]], bGs = [43, [60, 62, 67]], bEm = [40, [59, 64, 67]], bF = [41, [57, 60, 65]], NEXT = [bC, bG, bAm, bGs, bC, bEm, bF, bGs];
const WALK = [[0, 67, 1], [1, 72, 1], [2, 74, 1.5], [3.5, 72, .5], [4, 71, 1], [5, 74, 1], [6, 79, 2], [8, 76, 1], [9, 72, 1], [10, 69, 1], [11, 72, 1], [12, 74, 3], [16, 67, 1], [17, 72, 1], [18, 76, 1.5], [19.5, 74, .5], [20, 79, 1.5], [21.5, 76, .5], [22, 71, 2], [24, 69, 1], [25, 72, 1], [26, 77, 1], [27, 76, 1], [28, 74, 3]];
const beyond = () => {
  const { at, write } = score(30, 4), R = rng(2000), chord = b => b < 4 ? bC : NEXT[(b - 4) % 8], from = (b, step, fn, end = 28) => { for (let q = b * 4; q < end * 4 - .01; q += step) { const c = chord(Math.floor(q / 4)); at(q, (d, t) => fn(d, t, c, Math.round((q - b * 4) / step), q)); } };
  // 0: a beep on every beat, exactly in time. By the end it is only the metronome of something much bigger.
  from(0, 1, (d, t, c, i, q) => d.hit('blank', t, q < 16 ? .05 : .025, { n: 67, d: .09, at: .002, re: .004, loop: 1, pan: 0, rv: Math.min(.5, q / 40) }));
  from(1, 1, (d, t, c, i) => i % 2 && d.hit('washboard', t, .02, { rate: .7, pan: .6, rv: .1 }), 28);
  from(2, .5, (d, t, [, h], i) => d.hit('uke', t, i % 4 ? .07 : .1, { n: h[[0, 1, 2, 1][i % 4]], d: .8, re: .3, pan: -.35, rv: .25 }));
  from(3, 4, (d, t, [root]) => d.hit('gut', t, .2, { n: root, d: 2, re: .5, pan: .1, rv: .2 }));
  from(6, 4, (d, t, [, h]) => h.forEach((n, i) => d.hit('linen', t, .035, { n, d: 4.7 * d.b, at: .7, re: 1, loop: 1, off: R() * 2, pan: i - 1, rv: .4 })));
  from(8, 2, (d, t, c, i) => d.hit('planks', t, i % 2 ? .06 : .1, { rv: .2 }));
  from(10, .5, (d, t, [, h], i) => i % 3 === 0 && d.hit('tines', t, .06, { n: h[(i / 3) % 3] + 24, d: 1.5, re: .5, pan: .7, rv: .4 }));
  from(12, 1, (d, t, [root], i) => d.hit('tub', t, .1, { n: root + (i % 2 ? 7 : 0), d: .7, re: .2, rv: .1 }));
  from(13, 1, (d, t, [, h], i) => i % 2 && h.forEach((n, j) => d.hit('squeeze', t, .028, { n, d: d.b * .45, at: .02, re: .1, loop: 1, lp: 2400, pan: .5 - j * .1, rv: .2 })));
  from(14, .25, (d, t, [, h], i) => d.hit('quill', t, .035, { n: h[[0, 2, 1, 2][i % 4]] + 12, d: .35, re: .1, pan: i % 2 ? .4 : .7, rv: .2 }));
  from(15, 1, (d, t, c, i) => i % 2 && d.hit('spoons', t, .05, { pan: -.6, rv: .2 }));
  from(16, 4, (d, t, [, h]) => h.forEach((n, i) => d.hit('men', t, .045, { n, d: 4.4 * d.b, at: .5, re: .8, loop: 1, off: R() * 2, pan: 1 - i, rv: .4 })));
  from(18, 2, (d, t, c, i) => { d.hit('kickoff', t, .2, {}); d.hit('claps', t + d.b, .1, { pan: .1, rv: .2 }); });
  from(20, .5, (d, t, c, i) => d.hit('tss', t, i % 2 ? .06 : .035, { pan: -.3 }));
  from(20, 4, (d, t, [root, h]) => { d.hit('crown', t, .06, { n: root, d: 3.8 * d.b, at: .1, re: .4, loop: 1, rv: .3 }); h.forEach((n, i) => { d.hit('bows', t, .05, { n: n + 12, d: 4.3 * d.b, at: .3, re: .7, loop: 1, off: R() * 2, pan: (i - 1) * .8, rv: .35 }); }); });
  from(22, 4, (d, t, [, h]) => h.forEach((n, i) => d.hit('boys', t, .055, { n: n + 12, d: 4.3 * d.b, at: .4, re: .8, loop: 1, off: R() * 2, pan: 1 - i, rv: .45 })));
  from(24, .25, (d, t, [, h], i) => d.hit('mando', t, .05, { n: h[i % 3] + 12 + 12 * (i >> 2 & 1), d: .3, re: .1, pan: -.7, rv: .2 }));
  from(24, 4, (d, t, [, h]) => h.forEach((n, i) => d.hit('aurora', t, .012, { n: n + 12, d: 4.6 * d.b, at: 1, re: 1.2, loop: 1, off: R(), pan: i - 1, rv: .6 })));
  from(26, 1, (d, t, c, i) => d.hit('toms', t, .1 + .012 * i, { n: 60 + (i % 2) * 4, pan: i % 2 ? .4 : -.4, rv: .2 })); for (const [b, g] of [[12, .04], [20, .13], [24, .08]]) at(b * 4, (d, t) => d.hit('crash', t, g, { pan: .2, rv: .4 }));
  // The tune, and who has it.
  voice(at, 'lips', 16, WALK, .075, { rv: .5 }); voice(at, 'shelf', 32, WALK.filter(e => e[0] >= 16).map(([q, n, l]) => [q - 16, n, l]), .1, { up: 12, pan: .3 });
  voice(at, 'oca', 48, WALK, .08, { pan: -.1 }); voice(at, 'reed', 64, WALK.filter(e => e[0] >= 16).map(([q, n, l]) => [q - 16, n, l]), .1, { pan: .3 });
  for (const [k, g, up, pan] of [['trumpets', .16, 0, .1], ['viola', .13, 12, -.4], ['oca', .07, 12, .3], ['lips', .05, 12, -.6], ['horn', .1, 0, -.1], ['shelf', .09, 12, .5]]) voice(at, k, 80, WALK.filter(e => e[0] < 28), g, { up, pan }); voice(at, 'trumpets', 80, [[28, 74, 3.6]], .12); voice(at, 'viola', 80, [[28, 86, 3.6]], .1, { pan: -.4 }); voice(at, 'horn', 80, [[28, 74, 3.6]], .1);
  // The question. Everyone breathes in and nobody answers.
  at(112, (d, t) => [55, 60, 62, 67, 74].forEach((n, i) => { for (const [k, g] of [['linen', .05], ['boys', .03], ['glow', .03]]) d.hit(k, t, g, { n, d: 4.9, at: .3, re: 2.6, loop: 1, off: R() * 2, pan: (i - 2) * .4, rv: .6 }); })); voice(at, 'lips', 113, [[0, 67, 1], [1, 72, 1], [2, 74, 3.6]], .07, { rv: .7, re: .9 }); voice(at, 'uke', 113, [[0, 67, 1], [1, 72, 1], [2, 74, 2]], .16); for (const q of [116, 117, 118]) at(q, (d, t) => d.hit('blank', t, .03, { n: 79, d: .09, at: .002, re: .004, loop: 1, rv: .7 }));
  return record({ bpm: 96, bars: 30, seed: 38, echo: .75, feed: .2, room: .4, loud: .095, once: true, kit: ['blank', 'washboard', 'uke', 'gut', 'linen', 'planks', 'tines', 'tub', 'squeeze', 'quill', 'spoons', 'men', 'kickoff', 'claps', 'tss', 'crown', 'bows', 'boys', 'mando', 'aurora', 'toms', 'crash', 'lips', 'shelf', 'oca', 'reed', 'trumpets', 'viola', 'horn', 'glow'] }, write);
};

export const PIECES = { fight: { make: fight, loop: true }, town: { make: waltz(false), loop: true }, 'town-whole': { make: waltz(true), loop: true }, inn: { make: inn, loop: true }, hollow: { make: hollow, loop: true }, dive: { make: dive, loop: true }, orchard: { make: orchard, loop: true }, peel: { make: peel, loop: true }, row: { make: harbor(false), loop: true }, 'row-whole': { make: harbor(true), loop: true }, draft: { make: draft, loop: true }, camp: { make: camp, loop: true }, old: { make: old, loop: true }, won: { make: won, loop: false }, swarm: { make: swarm, loop: true }, castle: { make: castle, loop: true }, last: { make: last, loop: true }, credits: { make: credits, loop: false }, beyond: { make: beyond, loop: false } };
