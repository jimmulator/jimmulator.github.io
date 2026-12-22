// The music for Goodnight, Pim's first world, "Everyone Is Asleep", written out as notes. A handful of tiny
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
const held = (parts, wob, breath) => { const f = Math.round(C4 * 3) / 3; let y = 0; const a = sample(3, (t, R) => { const p = TAU * f * t + wob * Math.sin(TAU * 14 / 3 * t); let v = 0; for (const [h, g] of parts) v += g * Math.sin(h * p); y += ((R() * 2 - 1) - y) * .3; return v + y * breath; }); return a; };
const MAKE = {
  // The music box: steel teeth, each with the click of the pin letting go.
  comb: () => { const d = struck(2, [[1, .7, 2.4], [2.005, .12, 5], [6.27, .2, 11], [17.55, .05, 40]]), R = rng(3); for (let i = 0; i < 90; i++) d[i] += (R() - .5) * .22 * (1 - i / 90); return d; },
  felt: () => struck(3, [[1, .8, 1.5], [2.001, .3, 2.4], [3.004, .16, 3.6], [4.01, .07, 5], [5.02, .04, 8], [7.05, .02, 14]]),
  reed: () => held([[1, 1], [2, .05], [3, .3], [4, .03], [5, .11], [7, .04]], .035, .05),
  moon: () => { const d = held([[1, 1], [2, .12], [3, .03]], .02, 0), e = Math.round(C4 * 3 + 2) / 3; return d.map((v, i) => v * .6 + .4 * Math.sin(TAU * e * i / SR)); },
  hum: () => crowd((f, h) => (peak(f, 230, 170) + .16 * peak(f, 900, 300)) / h ** .7, .003, 9),
  bow: () => crowd((f, h) => (.5 + peak(f, 280, 160) + .7 * peak(f, 620, 200)) / h ** 1.15 / (1 + (f / 1700) ** 2), .0018, 23),
  // The band. Tight drums, a fingered bass, a clean guitar, and small tuned drums that answer.
  kik: () => sample(.28, t => Math.sin(TAU * (52 * t + 5 * (1 - Math.exp(-t * 55)) / 3)) * Math.exp(-t * 13) + .3 * Math.exp(-t * 400)),
  snap: () => { let p = 0; return sample(.2, (t, R) => { const x = R() * 2 - 1, v = x - p * .6; p = x; return v * Math.exp(-t * 30) * .6 + Math.sin(TAU * (232 * t + .9 * (1 - Math.exp(-t * 70)))) * Math.exp(-t * 36) * .7; }); },
  stick: () => sample(.07, t => (Math.sin(TAU * 1180 * t) + .7 * Math.sin(TAU * 1930 * t) + .3 * Math.sin(TAU * 3100 * t)) * Math.exp(-t * 80)),
  hh: () => { let p = 0, q = 0; return sample(.05, (t, R) => { const x = R() * 2 - 1, v = x - 2 * p + q; q = p; p = x; return v * Math.exp(-t * 95); }); },
  splash: () => { let p = 0; return sample(1.1, (t, R) => { const x = R() * 2 - 1, v = x - p; p = x; let m = 0; for (const f of [2710, 3890, 5230, 6890]) m += Math.sin(TAU * f * t + 1.7 * Math.sin(TAU * f * .43 * t)); return (v * .6 + m * .12) * Math.exp(-t * 5.5); }); },
  octo: () => sample(.5, t => Math.sin(TAU * (C4 * t + 1.1 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 11) + .25 * Math.sin(TAU * C4 * 1.59 * t) * Math.exp(-t * 20)),
  finger: () => { const d = string(1.4, .994, .3); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); return d.map((v, i) => { const t = i / SR; return v / m * .7 + Math.sin(TAU * C4 * t) * Math.exp(-t * 3) * .35 + Math.sin(TAU * C4 * 2 * t) * Math.exp(-t * 4) * .2; }); },
  strat: () => string(1.6, .996, .95),
  // A bell played backwards, and a bedside clock, which is the only thing here that is awake.
  rev: () => struck(2, [[1, .7, 2], [2.76, .3, 3], [5.4, .15, 5]]).map((v, i, a) => a[a.length - 1 - i] * Math.min(1, i / 800)),
  clock: () => sample(.09, (t, R) => (Math.sin(TAU * 2050 * t) * .5 + Math.sin(TAU * 830 * t) * .5 + (R() - .5) * .5) * Math.exp(-t * 110) + .5 * Math.sin(TAU * 1500 * t) * Math.exp(-(((t - .028) / .004) ** 2))),
  // A house asleep: a rattle going in, a small whistle coming out.
  snore: () => { let y = 0, z = 0; return sample(2.4, (t, R) => { const x = R() * 2 - 1; y += (x - y) * .16; z += (y - z) * .03; if (t < 1.1) return (y - z) * 1.6 * Math.sin(Math.PI * t / 1.1) * (.35 + .65 * Math.max(0, Math.sin(TAU * (25 * t + 3 * t * t)))); const u = (t - 1.1) / 1.3, e = Math.sin(Math.PI * u); return e * ((y - z) * .4 + .11 * Math.sin(TAU * (940 * (t - 1.1) - 130 * (t - 1.1) ** 2) + .8 * Math.sin(TAU * 6 * t))); }); },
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

// ---- The hook, as [beat, note, beats long], and its answer, which starts the same way in the wrong key.
const HOOK = [[0, 69, .75], [.75, 72, .5], [1.5, 69, .5], [2.25, 74, 1.25], [3.5, 72, .5], [4, 69, .75], [4.75, 71, .5], [5.5, 67, 1.5], [8, 69, .75], [8.75, 72, .5], [9.5, 74, .5], [10.25, 79, 1.25], [11.5, 76, .5], [12, 77, .75], [12.75, 76, .5], [13.5, 72, 2]];
const ANSWER = [[16, 68, .75], [16.75, 72, .5], [17.5, 68, .5], [18.25, 77, 1.25], [19.5, 75, .5], [20, 74, .75], [20.75, 70, .5], [21.5, 67, 1.5], [24, 69, 3]], TUNE = [...HOOK, ...ANSWER];
const OVER = [[.5, 81, 1.5], [2, 79, .5], [2.75, 77, 1.25], [4.5, 76, 1], [5.5, 74, 2], [8.5, 77, 1.5], [10, 74, .5], [10.75, 72, 1.25], [12.5, 79, 2.5], [16.5, 81, 1.5], [18, 79, .5], [18.75, 77, 1.25], [20.5, 76, 1], [21.5, 74, 2], [24.5, 77, 1.5], [26, 73, .5], [26.75, 70, 1.25], [28.5, 72, 2.5]];
const HELD = [[0, 77, 3], [3, 75, 1], [4, 72, 4], [8, 81, 3], [11, 79, 1], [12, 72, 4], [16, 73, 3], [19, 77, 1], [20, 84, 4], [24, 81, 3], [27, 77, 1], [28, 79, 4], [32, 77, 3], [35, 73, 1], [36, 82, 4], [40, 79, 2], [42, 77, 1], [43, 74, 1], [44, 76, 3.5]];
// Chords: bass note, then the hand above it.
const F = [41, [57, 60, 64, 67]], GF = [41, [55, 59, 62, 67]], Dm = [38, [57, 60, 64, 65]], Db = [37, [56, 60, 63, 65]], Eb = [39, [55, 58, 62, 67]], Bb = [34, [57, 62, 65, 69]], C6 = [36, [55, 60, 64, 69]], Gb = [42, [53, 58, 61, 65]], SUS = [36, [58, 60, 65, 67]], C7 = [36, [58, 62, 64, 67]], F9 = [41, [57, 60, 67, 69]], Bbm = [34, [55, 58, 61, 65]];
const A = [F, GF, F, Dm, Db, Eb, F, GF], B = [Dm, Dm, Bb, C6, Dm, Dm, Gb, SUS], VAMP = [F, GF, F, GF], MOON = [Db, Db, F9, F9, Bbm, Bbm, F9, F9, Gb, Gb, SUS, C7];

// A score is filled in by beat, then handed to the desk a bar at a time.
const score = bars => { const plan = Array.from({ length: bars }, () => []); return { at: (q, fn) => { const k = Math.floor(q / 4 + 1e-6); if (k >= 0 && k < bars) plan[k].push([q - k * 4, fn]); }, write: (d, k, t) => { for (const [q, fn] of plan[k]) fn(d, t + q * d.b); } }; };

// "asleep": the town. 64 bars at 100, so 153.6 seconds. A groove with a lot of air in it, and something
// not quite right underneath: a second music box, flat and late, that joins once you have stopped listening.
// Bars 0 groove, 4 music box, 12 full band, 20 other tune, 28 nearly awake, 32 holding the moon,
// 44 other tune, hummed, 52 everyone, 60 groove again.
const asleep = () => {
  const { at, write } = score(64), R = rng(77), lean = q => q + (Math.abs(q * 4 % 2 - 1) < .01 ? .035 : 0);
  const play = (bar, notes, fn) => { for (const [q, n, l] of notes) at(bar * 4 + lean(q), (d, t) => fn(d, t, n, l * d.b, q)); };
  const box = (d, t, n, g = .3, pan = .1) => d.hit('comb', t, g * (.9 + .2 * R()), { n: n + 12, pan, rv: .35, dl: .22 });
  const ghost = (bar, notes, g = .1) => play(bar, notes, (d, t, n) => d.hit('comb', t + d.b * .27, g, { n: n + 11.7, pan: .85, rv: .9, lp: 2600 }));
  const reed = (d, t, n, l, g = .15, pan = -.15) => d.hit('reed', t, g, { n, d: l * .96, at: .04, re: Math.min(.16, l * .4), loop: 1, lp: 2100, pan, rv: .45, dl: .15 });
  const hum = (d, t, n, l, g = .2, pan = 0) => d.hit('hum', t, g, { n, d: l * 1.1, at: Math.min(.12, l * .3), re: Math.min(.3, l * .4), loop: 1, off: R() * 2, pan, rv: .6 });
  // Bass: a two-bar figure that leaves the third beat open.
  const RIFF = [[[0, 0, .6], [.75, 12, .2], [1.75, 7, .3], [2.5, 0, .55], [3.25, -5, .2], [3.5, 0, .3]], [[0, 0, .9], [1.5, 7, .2], [1.75, 12, .5], [2.75, 0, .25], [3.25, 5, .2], [3.5, 7, .35]]];
  const bass = (bar, chords, g = 1) => chords.forEach(([root], c) => { for (const [q, up, l] of RIFF[c & 1]) at((bar + c) * 4 + lean(q), (d, t) => d.hit('finger', t, (q ? .3 : .38) * g, { n: root + up, d: l * d.b, re: .06, lp: 1500 })); });
  // Drums from a line of text, sixteen steps a bar. Capitals are loud.
  const KIT = { k: ['kik', .5, 0, 0], s: ['snap', .36, .05, .15], r: ['stick', .2, .25, .3], h: ['hh', .15, -.3, 0], x: ['splash', .16, -.5, .2] };
  const beat = (bar, bars, lines, g = 1) => { for (let k = 0; k < bars; k++) for (const line of lines) { const s = Array.isArray(line) ? line[k % line.length] : line; [...s].forEach((ch, i) => { const v = KIT[ch.toLowerCase()]; if (v) at((bar + k) * 4 + lean(i / 4), (d, t) => d.hit(v[0], t, v[1] * g * (ch === ch.toLowerCase() ? .36 : 1) * (.9 + .2 * R()), { pan: v[2], rv: v[3] })); }); } };
  const HATS = 'H.hhH.hhh.hhH.hh', LIGHT = [['K......k..K.....', 'K..k......K....k'], ['....R.....r.R...', '....R..r....R..r'], HATS], FULL = [['K..K..k...K.....', 'K.....kK..K..k..'], ['....S..s.s..S..s', '....S..s.s..S.s.'], ['H.hhHhh.H.hhHh.h', 'H.hhHhh.HhhhH.hh'], ['................', '..........X.....', '................', '...............X']];
  // Small tuned drums, thrown into the echo at the ends of phrases.
  const fill = (bar, notes, g = .22) => { for (const [q, n] of notes) at(bar * 4 + q, (d, t) => d.hit('octo', t, g, { n, pan: (n - 62) / 12, dl: .5, rv: .3 })); };
  // Guitar: one note at a time, the same broken pattern over whatever the chord is, doubled a hair sharp on the other side.
  const guitar = (bar, chords, g = .13) => chords.forEach(([, hand], c) => { for (const [q, i] of c & 1 ? [[.5, 0], [1.25, 2], [2, 3], [2.75, 1]] : [[.5, 3], [1.25, 1], [2, 2], [2.75, 3], [3.5, 0]]) at((bar + c) * 4 + lean(q), (d, t) => { d.hit('strat', t, g, { n: hand[i] + 12, d: 1.1, re: .5, pan: -.55, dl: .35, rv: .25, lp: 3800 }); d.hit('strat', t + .013, g * .7, { n: hand[i] + 12.09, d: 1, re: .5, pan: .55, rv: .25, lp: 3000 }); }); });
  const air = (bar, chords, g = .045, k = 'hum') => chords.forEach(([, hand], c) => at((bar + c) * 4, (d, t) => d.pad(k, t, 4.7 * d.b, hand, g, { lp: 1500 })));
  const back = (bar, n, g = .12) => at(bar * 4 - 2.6, (d, t) => d.hit('rev', t + 2.6 * d.b - 2 / 2 ** ((n - 60) / 12), g, { n, re: .03, pan: -.3, rv: .7 }));
  const snores = (bar, bars, g = 1) => { for (let k = 0; k < bars; k += 2) at((bar + k) * 4 + 2, (d, t) => { const far = k >> 1 & 1; d.hit('snore', t, (far ? .045 : .07) * g, { rate: far ? 1.35 : 1, pan: far ? .75 : -.75, rv: .3 }); }); };

  bass(0, VAMP); beat(0, 4, LIGHT, .9); guitar(0, VAMP, .11); air(0, VAMP, .035); snores(0, 4); fill(3, [[2.5, 69], [3.25, 64]]); back(4, 69);
  bass(4, A); beat(4, 8, LIGHT); guitar(4, A, .09); air(4, A, .03); play(4, TUNE, (d, t, n) => box(d, t, n)); fill(11, [[1.5, 72], [2.25, 67], [2.75, 64], [3.5, 60]]); back(12, 72);
  bass(12, A, 1.05); beat(12, 8, FULL); guitar(12, A, .12); air(12, A, .05); play(12, TUNE, (d, t, n, l) => { reed(d, t, n, l); box(d, t, n, .16, .4); }); ghost(14, HOOK.filter(e => e[0] >= 8).map(([q, ...x]) => [q - 8, ...x])); ghost(17, [[4, 69, 1], [4.75, 72, 1], [5.5, 69, 1], [6.25, 73, 1]], .13); fill(15, [[3.25, 67], [3.5, 64]]); fill(19, [[1.5, 74], [2, 71], [2.75, 67], [3.25, 64], [3.5, 60]]);
  bass(20, B); beat(20, 8, FULL, .95); guitar(20, B, .13); air(20, B, .05); play(20, OVER, (d, t, n, l) => { reed(d, t, n - 12, l, .16); d.hit('moon', t, .05, { n, d: l, at: .08, re: .2, loop: 1, pan: .4, rv: .8 }); }); fill(23, [[2.75, 72], [3.5, 67]]);
  // Nearly awake. The band is gone, and so is the room: a clock, close and dry, and somebody at a piano
  // trying to remember how it went. The hum behind it slides off its note and lands somewhere lower.
  at(112, (d, t) => d.hit('splash', t, .14, { pan: .3, rv: .8 })); for (let i = 0; i < 15; i++) at(112 + i, (d, t) => d.hit('clock', t, i & 1 ? .1 : .14, { n: i & 1 ? 58 : 60, pan: -.25 })); play(28, [[1, 69, 0], [1.75, 72, 0], [2.5, 69, 0], [3.5, 73, 0], [7, 69, 0], [7.75, 72, 0], [8.5, 69, 0], [10, 74, 0]], (d, t, n) => d.hit('felt', t, .2, { n, d: 1.3, re: .5, pan: .15 }));
  [57, 60, 64].forEach((n, i) => at(116, (d, t) => d.hit('hum', t, .06, { n, to: n - 1, d: 11.5 * d.b, at: 3 * d.b, re: 3 * d.b, loop: 1, off: i * .7, pan: (i - 1) * .7, rv: .9 }))); back(32, 77, .16);
  // Holding the moon: no drums, and the notes take as long as they like.
  MOON.forEach(([root, hand], c) => { const T = (32 + c) * 4; if (!(c & 1) || c > 9) at(T, (d, t) => { const l = (c > 9 ? 4 : 8) * d.b; d.hit('finger', t, .3, { n: root < 36 ? root + 12 : root, rv: .4, dl: .2 }); d.pad('bow', t, l * 1.1, [root + 12, ...hand], .028, { lp: 900 }); d.pad('hum', t, l * 1.15, hand, .045); }); if (c & 1) [3, 2, 1, 2].forEach((i, j) => at(T + j * .5 + 1.5, (d, t) => d.hit('comb', t, .1 - j * .012, { n: hand[i] + 24, pan: .7 - j * .4, rv: .8, dl: .3 }))); });
  play(32, HELD, (d, t, n, l) => { d.hit('moon', t, .16, { n, d: l * 1.08, at: Math.min(.22, l * .35), re: Math.min(.5, l * .4), loop: 1, rv: .8, pan: .1 }); d.hit('felt', t, .12, { n: n - 12, rv: .6, pan: -.3 }); }); snores(34, 6, .5); beat(42, 2, [HATS], .6); fill(35, [[2.5, 65], [3.25, 60]], .12); fill(39, [[1.5, 67], [2.25, 72], [3, 60]], .12); fill(43, [[1.5, 60], [2, 64], [2.5, 67], [3, 71], [3.5, 74]], .2); ghost(36, HOOK.slice(0, 8), .06);
  bass(44, B); beat(44, 8, LIGHT, 1); guitar(44, B, .13); air(44, B, .035, 'bow'); play(44, OVER, (d, t, n, l) => { hum(d, t, n - 12, l, .2); hum(d, t + .02, n - 12.07, l, .1, .5); hum(d, t + .02, n - 11.93, l, .1, -.5); d.hit('felt', t, .1, { n, rv: .5, dl: .3, pan: .3 }); }); fill(47, [[2.75, 72], [3.5, 67]]); fill(51, [[1.5, 74], [2.25, 71], [2.75, 67], [3.5, 60]]); back(52, 69, .15);
  bass(52, A, 1.05); beat(52, 8, FULL, 1.05); at(208, (d, t) => d.hit('splash', t, .2, { pan: -.4, rv: .5 })); guitar(52, A, .13); air(52, A, .06); play(52, TUNE, (d, t, n, l) => { box(d, t, n, .27); reed(d, t, n, l, .12, -.3); hum(d, t, n - 12, l, .13, .2); }); ghost(52, TUNE, .13); fill(55, [[3.25, 67], [3.5, 64]]); fill(59, [[1.5, 74], [2, 71], [2.75, 67], [3.25, 64], [3.5, 60]]);
  bass(60, VAMP); beat(60, 4, LIGHT, .95); guitar(60, VAMP, .12); air(60, VAMP, .035); snores(60, 4); ghost(60, [[4, 69, 0], [4.75, 72, 0], [5.5, 69, 0], [6.25, 73, 0]], .1); fill(63, [[2.5, 64], [3.25, 69]]);
  return record({ bpm: 100, bars: 64, seed: 31, echo: .75, feed: .42, room: .34, loud: .12, kit: ['comb', 'finger', 'strat', 'felt', 'reed', 'moon', 'hum', 'bow', 'kik', 'snap', 'stick', 'hh', 'splash', 'octo', 'rev', 'clock', 'snore'] }, write);
};

// "letter": the same tune on the hand, played once. One note at a time on a felt piano, with the
// bedside clock going, until bar six. There the strange chord stays, the clock stops, and it opens into home.
const letter = () => {
  const { at, write } = score(13), R = rng(5);
  const felt = (q, n, g = .34, o = {}) => at(q, (d, t) => d.hit('felt', t + R() * .012, g, { n, rv: .55, ...o })), box = (q, n, g = .12) => at(q, (d, t) => d.hit('comb', t, g, { n: n + 12, pan: .35, rv: .7, dl: .2 }));
  const low = (q, notes, g = .16) => notes.forEach((n, i) => felt(q + i * .04, n, g, { pan: -.25 }));
  felt(1, 72, .16); for (const [q, n] of [...HOOK, [16, 69], [17, 72], [17.5, 76], [18, 79], [19.5, 76]]) felt(3 + q, n, q < 16 ? .32 : .36);
  for (let q = 0; q < 23; q++) at(q, (d, t) => d.hit('clock', t, q & 1 ? .05 : .065, { n: q & 1 ? 58 : 60, pan: -.6 }));
  // The music box remembers it too, a little flat and a little late, from somewhere else in the house.
  for (const [q, n] of HOOK) if (q >= 4) at(3.5 + q, (d, t) => d.hit('comb', t, .055, { n: n + 11.72, pan: .75, rv: 1, dl: .3, lp: 2200 }));
  low(3, [41, 57]); low(7, [41, 59], .14); low(11, [41, 57]); low(15, [38, 57, 60], .13); low(19, [45, 60, 64]);
  at(11, (d, t) => d.pad('hum', t, 8.6 * d.b, [57, 60], .035)); at(19, (d, t) => d.pad('hum', t, 4.6 * d.b, [55, 60, 64], .05));
  // The strange chord, held. Somebody has just understood something.
  low(23, [37, 56, 60, 63], .16); felt(23, 77, .36); felt(25, 75, .26); felt(26, 72, .28); at(23, (d, t) => { d.pad('hum', t, 5.2 * d.b, [49, 56, 60, 63, 65], .06); d.hit('moon', t + d.b, .09, { n: 77, d: 3.6 * d.b, at: 1.2, re: 1.4, loop: 1, rv: .9 }); });
  // And it opens.
  const swell = (q, l, notes, g, cut) => at(q, (d, t) => { d.pad('bow', t, l * d.b, notes, g, { lp: 1100, cut2: cut, at: .9, re: 1.1 }); d.pad('hum', t, l * d.b, notes.slice(1), g * 1.1, { at: .8, re: 1.1 }); });
  swell(27.5, 4.6, [46, 58, 62, 65, 69], .06, 2000); low(27.5, [34, 46, 58, 62, 65], .14); for (const [q, n] of [[27.5, 74], [28.5, 77], [29.5, 81], [31, 79]]) { felt(q, n, .38); felt(q, n - 12, .2); box(q, n, .08); }
  swell(31.5, 4.4, [48, 58, 62, 65, 67], .07, 2600); low(31.5, [36, 48, 58, 62], .15); for (const [q, n] of [[32, 77], [33, 79], [34, 76], [35, 72]]) { felt(q, n, .38); felt(q, n - 12, .2); box(q, n, .08); }
  at(35.6, (d, t) => { d.hit('finger', t, .4, { n: 41, rv: .4 }); d.pad('bow', t, 15 * d.b, [41, 53, 60, 65, 67, 69, 72], .062, { lp: 2600, cut2: 700, at: .8, re: 9 }); d.pad('hum', t, 15 * d.b, [57, 60, 65, 69], .075, { at: 1, re: 9 }); }); low(35.6, [29, 41, 53, 57, 60], .16); felt(35.6, 77, .42); felt(35.6, 65, .25);
  for (const [q, n] of [[38, 69], [39, 72], [39.5, 69], [40, 74], [41.5, 72], [42.5, 77]]) box(q, n, .15);
  low(43.5, [41, 57, 60, 67, 69], .15);
  return record({ bpm: 58, bars: 13, seed: 8, echo: 1, feed: .28, room: .42, loud: .1, once: true, kit: ['comb', 'felt', 'finger', 'clock', 'moon', 'hum', 'bow'] }, write);
};

export const PIECES = { asleep: { make: asleep, loop: true }, letter: { make: letter, loop: false } };
