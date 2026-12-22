// The music for the platformer's second world, "Nobody Can Sleep", written out as notes. A handful of tiny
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
const held = (parts, wob, breath) => { const f = Math.round(C4 * 3) / 3; let y = 0; return sample(3, (t, R) => { const p = TAU * f * t + wob * Math.sin(TAU * 16 / 3 * t); let v = 0; for (const [h, g] of parts) v += g * Math.sin(h * p); y += ((R() * 2 - 1) - y) * .4; return v + y * breath; }); };
const MAKE = {
  // Whoever is counting: a pop of the lips, tuned.
  pop: () => sample(.32, t => { const p = TAU * (C4 * t - 3.2 * Math.exp(-t * 55) / 1); return (Math.sin(p) + .25 * Math.sin(2 * p)) * Math.exp(-t * 13) * Math.min(1, t * 500); }),
  // Steel pan: the octave blooms a moment after the note.
  pan: () => sample(1.6, t => { const w = TAU * C4 * t; return (Math.sin(w + .5 * Math.exp(-t * 9) * Math.sin(w)) * .7 * Math.exp(-t * 3.4) + .42 * Math.sin(2.004 * w) * Math.exp(-t * 4.2) * (1 - Math.exp(-t * 60)) + .16 * Math.sin(3.01 * w) * Math.exp(-t * 7) + .07 * Math.sin(4.9 * w) * Math.exp(-t * 16)) * Math.min(1, t * 600); }),
  // Hammered dulcimer: two strings to a note, not quite agreeing.
  dulc: () => { const a = string(1.8, .998, 1), n = a.length; return a.map((v, i) => { const j = i * 1.0035, k = Math.floor(j); return v + (k + 1 < n ? a[k] + (a[k + 1] - a[k]) * (j - k) : 0) * .8; }); },
  whistle: () => held([[1, 1], [2, .06], [3, .015]], .1, .16),
  squeeze: () => held([[1, .6], [2, .55], [3, .4], [4, .3], [5, .2], [6, .12], [7, .1], [8, .05]], .03, .02),
  cloud: () => crowd((f, h) => (h === 1 ? 1 : h === 2 ? .3 : h === 3 ? .16 : .05 / h) , .0055, 41),
  slide: () => sample(1.5, t => { const w = TAU * C4 * t, g = 1.1 + 1.4 * Math.exp(-((t - .12) ** 2) / .01); return Math.sin(w + g * .5 * Math.sin(w)) * Math.exp(-t * 2.4) * Math.min(1, t * 160); }),
  // Hands: a skin drum, a clap from a few people, seeds in a gourd, and the bell round somebody's neck.
  skin: () => sample(.4, (t, R) => Math.sin(TAU * (74 * t + 1.3 * (1 - Math.exp(-t * 35)))) * Math.exp(-t * 9) + .25 * Math.sin(TAU * 171 * t) * Math.exp(-t * 22) + (R() - .5) * .35 * Math.exp(-t * 130)),
  clap: () => { let y = 0, z = 0; return sample(.18, (t, R) => { const x = R() * 2 - 1; y += (x - y) * .45; z += (y - z) * .15; let e = 0; for (const o of [0, .009, .021]) if (t >= o) e += Math.exp(-(t - o) * (o > .02 ? 32 : 160)); return (y - z) * e; }); },
  seeds: () => { let p = 0; return sample(.09, (t, R) => { const x = R() * 2 - 1, v = x - p * .8; p = x; return v * Math.sin(Math.PI * t / .09) ** 2; }); },
  neck: () => struck(.7, [[1, .5, 9], [1.47, .45, 10], [2.09, .3, 13], [2.93, .22, 18], [4.31, .14, 26]]),
  baa: () => { const f = Math.round(C4 * 1.2); return sample(.9, t => { const p = TAU * f * t, e = Math.sin(Math.PI * Math.min(1, t / .9)) ** .6 * (.62 + .38 * Math.sin(TAU * 11 * t)); let v = 0; for (let h = 1; h < 14; h++) v += Math.sin(h * p + .5 * Math.sin(TAU * 11 * t)) * (peak(h * f, 750, 330) + .7 * peak(h * f, 1750, 380) + .15); return v * e; }); },
  // For later, from above.
  deep: () => crowd((f, h) => (1 + peak(f, 520, 300)) / h ** 1.35 / (1 + (f / 1500) ** 2), .0035, 53),
  horn: () => held([[1, 1], [2, .6], [3, .34], [4, .16], [5, .08], [6, .03]], .015, .01),
  breath: () => { let y = 0, z = 0; return sample(5.4, (t, R) => { const x = R() * 2 - 1, inn = t < 2.2, u = inn ? t / 2.2 : (t - 2.5) / 2.9, c = inn ? .1 + .12 * u : .16 - .11 * u; y += (x - y) * c; z += (y - z) * .02; return u < 0 ? 0 : (y - z) * Math.sin(Math.PI * Math.min(1, u)) ** (inn ? 1.4 : .9) * (inn ? .7 : 1); }); },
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

// ---- Somebody is counting to eight, up a scale of D, and never says seven. The whole band leaves a hole there,
// and the seventh note of the scale, C sharp, is not played by anybody in "count" at all.
// Tunes are [beat, note, beats long]; the lilt comes from thirds of a beat.
const h = 1 / 3, l = 2 / 3;
const TUNE = [[0, 74, l], [l, 78, h], [1, 81, 1], [2 + l, 78, h], [3, 76, l], [3 + l, 78, h], [4, 79, 1], [5, 76, l], [5 + l, 74, h], [7, 71, 1], [8, 76, l], [8 + l, 79, h], [9, 83, 1], [10 + l, 79, h], [11, 78, l], [11 + l, 79, h], [12, 81, 1], [13, 79, l], [13 + l, 76, h], [15, 76, 1],
  [16, 74, l], [16 + l, 78, h], [17, 81, 1], [18 + l, 83, h], [19, 86, 1], [20, 83, l], [20 + l, 81, h], [21, 79, 1], [23, 76, 1], [24, 79, 1], [25, 76, l], [25 + l, 72, h], [26, 74, 1.6], [28, 76, 1], [29, 74, l], [29 + l, 71, h], [31, 69, 1]];
const DUSK = [[0, 78, 2], [2, 76, l], [2 + l, 74, 1 + h], [4, 81, 2], [7, 78, l], [7 + l, 74, h], [8, 76, 2], [10, 72, l], [10 + l, 69, 1 + h], [12, 74, 2], [15, 72, 1], [16, 78, 2], [18, 79, l], [18 + l, 83, 1 + h], [20, 81, 2], [23, 78, 1], [24, 79, 2], [26, 77, l], [26 + l, 74, 1 + h], [28, 76, 2]];
// Chords: bass note, then the hand above it.
const D = [38, [57, 62, 64, 66]], G = [43, [59, 62, 64, 67]], Em = [40, [55, 59, 62, 66]], As = [45, [57, 62, 64, 67]], Bm = [35, [57, 59, 62, 66]], C = [36, [57, 60, 62, 64]], Gj = [43, [59, 62, 66, 69]], DF = [42, [57, 62, 64, 69]], Fj = [41, [57, 60, 64, 67]], Ej = [39, [55, 58, 62, 65]];
const A = [D, G, Em, As, Bm, G, C, As], B = [Gj, DF, Fj, C, Gj, DF, Ej, As], VAMP = [D, G, D, As];
const COUNT = [62, 64, 66, 67, 69, 71, 0, 74], fit = (n, hand) => { const has = p => hand.some(x => x % 12 === p); return n % 12 === 6 && (has(5) || has(0)) ? n - 1 : has(3) && (n % 12 === 4 || n % 12 === 11) ? n - 1 : n; };

// A score is filled in by beat, then handed to the desk a bar at a time.
const score = bars => { const plan = Array.from({ length: bars }, () => []); return { at: (q, fn) => { const k = Math.floor(q / 4 + 1e-6); if (k >= 0 && k < bars) plan[k].push([q - k * 4, fn]); }, write: (d, k, t) => { for (const [q, fn] of plan[k]) fn(d, t + q * d.b); } }; };
const whistle = (d, t, n, s, g = .17, pan = .1) => d.hit('whistle', t, g, { n, d: s * .97, at: Math.min(.07, s * .3), re: Math.min(.14, s * .4), loop: 1, pan, rv: .5, dl: .15 });
const PERC = { k: ['skin', .32, 0, .05], c: ['clap', .3, .1, .2], s: ['seeds', .13, -.4, 0], n: ['neck', .1, .55, .35] };

// "count": the meadow. 64 bars at 102.4, which is 150 seconds. Bars 0 counting and hands, 4 steel pan,
// 12 whistle, 20 dusk tune, 28 everyone, 36 nobody but the one who counts, 40 dusk again, floating,
// 48 everyone, 56 the tune chasing itself, 60 counting and hands.
const count = () => {
  const { at, write } = score(64), R = rng(100);
  const play = (bar, notes, fn) => { for (const [q, n, s] of notes) at(bar * 4 + q, (d, t) => fn(d, t, n, s * d.b, q)); };
  const pan = (d, t, n, g = .3, p = -.1) => d.hit('pan', t, g * (.9 + .2 * R()), { n, pan: p, rv: .3, dl: .12 });
  const counting = (bar, chords, g = .2, o = {}) => { for (let q = 0; q < chords.length * 4; q++) { const n = COUNT[q % 8]; if (n) at(bar * 4 + q, (d, t) => d.hit('pop', t, g * (q % 8 ? .9 : 1.1), { n: fit(n, chords[q >> 2][1]), pan: -.35 + (q % 8) * .1, rv: .2, ...o })); } };
  // Twelve steps a bar. Bars come in pairs, and the third beat of the second one is always empty.
  const hands = (bar, bars, lines, g = 1) => { for (let k = 0; k < bars; k++) for (const pair of lines) [...pair[k & 1]].forEach((ch, i) => { const v = PERC[ch.toLowerCase()]; if (v) at((bar + k) * 4 + i / 3, (d, t) => d.hit(v[0], t, v[1] * g * (ch === ch.toLowerCase() ? .4 : 1) * (.9 + .2 * R()), { pan: v[2], rv: v[3], n: ch === 'n' ? 57 : 60 })); }); };
  const LIGHT = [['K....kK.....', 'K....k...K.k'], ['s.sS.ss.sS.s', 's.sS.s...S.s']], FULL = [['K.k..kK..k.k', 'K.k..k...K.k'], ['...C.....C..', '...C.....C.c'], ['S.sS.sS.sS.s', 'S.sS.s...S.s'], ['..N.......n.', '..n.........']];
  const bass = (bar, chords, g = 1) => chords.forEach(([root], c) => { for (const [q, up, s] of c & 1 ? [[0, 0, 1], [1 + l, 7, h], [3, 0, l], [3 + l, 7, h]] : [[0, 0, 1], [1 + l, 12, h], [2, 7, l], [2 + l, 0, h], [3, 0, .9]]) at((bar + c) * 4 + q, (d, t) => d.hit('slide', t, (q ? .17 : .23) * g, { n: root + up, d: s * d.b, re: .07 })); });
  // Dulcimer in running thirds, leaving the hole.
  const strings = (bar, chords, g = .09) => chords.forEach(([, hand], c) => { for (let i = 0; i < 12; i++) if (i % 3 !== 0 && !(c & 1 && i > 5 && i < 9)) at((bar + c) * 4 + i / 3, (d, t) => d.hit('dulc', t, g * (i % 3 === 2 ? 1 : .7), { n: hand[[0, 1, 3, 2, 3, 1, 0, 2, 3, 1, 2, 3][i]] + 12, d: .9, re: .4, pan: .6 - (i % 4) * .12, rv: .3, dl: .1 })); });
  const sky = (bar, chords, g = .045) => chords.forEach(([, hand], c) => at((bar + c) * 4, (d, t) => d.pad('cloud', t, 4.8 * d.b, hand.map(n => n + (n < 60 ? 12 : 0)), g)));
  // Far away, somebody answers. It is nearly a sheep.
  const far = (q, n, g = .03, p = .8) => at(q, (d, t) => d.hit('baa', t, g, { n: n - 3.16, pan: p, rv: .9, lp: 1700 }));

  // Behind the full band somebody else is counting as well, at their own speed, and agrees with nobody.
  const other = bar => { for (let i = 0; i < 24; i++) { const n = COUNT[i % 8]; if (n) at(bar * 4 + i * 4 / 3, (d, t) => d.hit('pop', t, .05, { n: fit(n, A[Math.floor(i / 3)][1]) + 11.85, pan: .85, rv: 1, lp: 2200 })); } };
  // While everything floats, the air itself sinks a little and comes back.
  const sinking = (bar, chords, g) => chords.forEach(([, hand], c) => at((bar + c) * 4, (d, t) => hand.forEach((n, i) => { const m = n + (n < 60 ? 12 : 0); d.hit('cloud', t, g, { n: m, to: m - (c % 2 ? .1 : .3) * (1 + i % 2), d: 4.8 * d.b, at: 1.2 * d.b, re: 1.5 * d.b, loop: 1, off: R() * 2, pan: (i / 3 - .5) * 1.5, rv: .8 }); })));
  other(28); other(48);
  counting(0, VAMP, .24); hands(0, 4, LIGHT); bass(0, VAMP, .9); sky(0, VAMP, .03); far(15, 69);
  counting(4, A, .17); hands(4, 8, LIGHT); bass(4, A); sky(4, A, .035); play(4, TUNE, (d, t, n) => pan(d, t, n)); far(35, 66, .025, -.8);
  counting(12, A, .12); hands(12, 8, FULL); bass(12, A); strings(12, A, .08); sky(12, A); play(12, TUNE, (d, t, n, s) => { whistle(d, t, n, s); pan(d, t, n - 12, .15, -.4); });
  counting(20, B, .1); hands(20, 8, FULL, .9); bass(20, B); strings(20, B, .1); sky(20, B, .05); play(20, DUSK, (d, t, n, s) => { d.hit('squeeze', t, .1, { n: n - 12, d: s * .96, at: .05, re: .12, loop: 1, lp: 2300, pan: -.2, rv: .45 }); whistle(d, t, n, s, .07, .5); });
  counting(28, A, .12); hands(28, 8, FULL, 1.05); bass(28, A, 1.05); strings(28, A, .11); sky(28, A, .055); play(28, TUNE, (d, t, n, s) => { pan(d, t, n, .26); whistle(d, t, n, s, .12, .3); d.hit('squeeze', t, .055, { n: n - 12, d: s * .9, at: .04, re: .1, loop: 1, lp: 1800, pan: -.5, rv: .4 }); }); far(131, 69); far(139.5, 71, .025, -.7);
  // Everyone stops. The counting does not. It is further away the second time, and it still has not said it.
  for (let q = 0; q < 16; q++) { const n = COUNT[q % 8], b2 = q > 7; if (n) at(144 + q, (d, t) => d.hit('pop', t, b2 ? .3 : .42, { n: b2 ? n - .02 * q : n, pan: b2 ? .45 : 0, rv: b2 ? 1 : .08, lp: b2 ? 1500 : 6000 })); }
  // Dusk again, with nothing under it but air. The hands find their way back halfway through.
  counting(40, B, .1, { rv: .7 }); sinking(40, B, .075); play(40, DUSK, (d, t, n, s) => { whistle(d, t, n - 12, s * 1.05, .2, 0); whistle(d, t + 1.5 * d.b, n - .12, s * .8, .035, .8); }); B.forEach(([root], c) => c < 4 && at((40 + c) * 4, (d, t) => d.hit('slide', t, .26, { n: root, rv: .4 }))); hands(44, 4, LIGHT, .85); bass(44, B.slice(4), .95); strings(44, B.slice(4), .08); far(175, 65, .03, -.8);
  counting(48, A, .14); hands(48, 8, FULL, 1.05); bass(48, A, 1.05); strings(48, A, .12); sky(48, A, .06); play(48, TUNE, (d, t, n, s) => { pan(d, t, n, .27); whistle(d, t, n, s, .13, .3); pan(d, t, n - 12, .13, -.5); if (n - 5 > 60) d.hit('squeeze', t, .05, { n: n - 12, d: s * .9, at: .04, re: .1, loop: 1, lp: 2000, pan: -.5, rv: .4 }); });
  // One pan sets off; another follows a beat late, and slightly under it.
  counting(56, A.slice(0, 4), .16); hands(56, 4, LIGHT, 1.1); bass(56, A.slice(0, 4)); sky(56, A.slice(0, 4), .045); const run = TUNE.filter(e => e[0] < 15); play(56, run, (d, t, n) => pan(d, t, n, .24, -.6)); play(56, run.filter(e => e[0] < 13), (d, t, n) => pan(d, t + 2 * d.b, n - .22, .1, .75));
  counting(60, VAMP, .22); hands(60, 4, LIGHT); bass(60, VAMP, .9); sky(60, VAMP, .035); far(246, 69, .03, -.8);
  return record({ bpm: 102.4, bars: 64, seed: 9, echo: l, feed: .32, room: .34, loud: .12, kit: ['pop', 'pan', 'dulc', 'whistle', 'squeeze', 'cloud', 'slide', 'skin', 'clap', 'seeds', 'neck', 'baa'] }, write);
};

// "hush": the ending, once, 56 seconds. Beats here are seconds. The groove tires out over three counts and is
// gone by 20. From 20 one small voice counts as far as it can. From 32 something comes down, and arrives
// at 42 with the missing number.
const hush = () => {
  const { at, write } = score(14), R = rng(8), T = [0]; for (let i = 0; i < 24; i++) T.push(T[i] + .58 * 1.0305 ** i); const when = q => { const i = Math.floor(q); return (T[i] + (T[i + 1] - T[i]) * (q - i)) * 19.4 / T[24]; };
  for (let q = 0; q < 24; q++) { const n = COUNT[q % 8], w = q / 24; if (n) at(when(q), (d, t) => d.hit('pop', t, .24 * (1 - w * .5), { n, pan: -.35 + (q % 8) * .1, rv: .2 + w * .6 })); }
  const chords = [D, G, Em, As, D, G]; chords.forEach(([root, hand], c) => { const q = c * 4, w = c / 6, len = when(q + 4 - 1e-6) - when(q); at(when(q), (d, t) => { d.pad('cloud', t, len * 1.25, hand.map(n => n + (n < 60 ? 12 : 0)), .05); if (c < 5) d.hit('slide', t, .2 * (1 - w * .4), { n: root }); }); if (c < 3) at(when(q + 1 + l), (d, t) => d.hit('slide', t, .14, { n: root + 7, d: .3, re: .1 }));
    for (let i = 0; i < 12; i++) if (i % 3 && !(c & 1 && i > 5 && i < 9) && c < 5 && i % (c + 2) < 2) at(when(q + i / 3), (d, t) => d.hit('dulc', t, .1 * (1 - w * .6), { n: hand[i % 4] + 12, pan: .5, rv: .3 + w * .5 })); });
  [['K....kK.....', 'K....k...K..', 'K.....K.....', 'K........K..', 'k...........'], ['...C.....C..', '...C.....C..', '...C.....c..', '...c........'], ['S.sS.sS.sS.s', 'S.sS.s...S.s', 's..s..s..s..', 's..s.....s..', 's.....s.....']].forEach(line => line.forEach((bar, c) => [...bar].forEach((ch, i) => { const v = PERC[ch.toLowerCase()]; if (v) at(when(c * 4 + i / 3), (d, t) => d.hit(v[0], t, v[1] * (ch === ch.toLowerCase() ? .4 : 1), { pan: v[2], rv: v[3] + .1 })); })));
  for (const [q, n, s] of TUNE) if (q < 16) at(when(q), (d, t) => d.hit('pan', t, .27 * (1 - q / 30), { n, rv: .3 + q / 30 }));
  // Each one that lies down lets a note go.
  [[7.6, 78, -.7], [10.4, 74, .6], [12.6, 81, -.3], [14.5, 71, .8], [16.2, 76, -.8], [17.9, 69, .2]].forEach(([s, n, p], i) => at(s, (d, t) => { d.hit('whistle', t, .06, { n, to: n - 5, d: .8, at: .1, re: .5, loop: 1, pan: p, rv: .8 }); d.hit('baa', t, .022, { n: n - 15, pan: p, rv: .9, lp: 1300 }); d.hit('neck', t + .5, .05, { n: 55 + i, pan: p, rv: .7 }); }));
  // The question.
  for (const [s, n, len] of [[21, 74, .5], [21.7, 76, .5], [22.4, 78, .5], [23.1, 79, .5], [23.8, 81, .6], [24.6, 83, 1.7], [28, 79, .55], [28.75, 81, .6], [29.6, 83, 1.9]]) at(s, (d, t) => d.hit('whistle', t, .15, { n, to: len > 1.5 ? n + .25 : n, d: len, at: .06, re: len * .5, loop: 1, rv: .6 }));
  // It comes down slowly. Every voice in it starts somewhere else and they all arrive together.
  [[62, 26, -.1, 1], [69, 38, .1, 1], [74, 45, -.5, .8], [78, 50, .5, .7], [81, 54, -.8, .6], [86, 57, .8, .5]].forEach(([from, to, p, g], i) => at(32 + i * .25, (d, t) => { const s = 10 - i * .25; d.hit('deep', t, .13 * g, { n: from, to, d: s + .25, at: 6.5, re: .5, loop: 1, off: i * .4, pan: p, lp: 500, cut2: 1300, rv: .7 }); }));
  at(41.75, (d, t) => { for (const [n, g, p] of [[26, .15, 0], [38, .16, 0], [45, .11, -.5], [50, .1, .5], [54, .09, -.8], [57, .08, .8]]) d.hit('deep', t, g, { n, d: 5.2, at: .4, re: 4, loop: 1, pan: p, lp: 1400, cut2: 300, rv: .8 }); });
  at(36, (d, t) => { for (const [n, p] of [[38, -.3], [45, .3]]) d.hit('horn', t, .06, { n, d: 6.2, at: 5, re: .7, loop: 1, lp: 700, pan: p, rv: .7 }); });
  for (const [s, n, len] of [[42, 61, 1.5], [43.5, 62, 3]]) at(s, (d, t) => { d.hit('horn', t, .17, { n, d: len, at: .25, re: len * .6, loop: 1, lp: 1000, rv: .8 }); d.hit('horn', t, .1, { n: n - 12, d: len, at: .25, re: len * .6, loop: 1, lp: 700, rv: .8 }); d.hit('cloud', t, .06, { n: n + 12, d: len, at: .4, re: len * .5, loop: 1, rv: .9 }); });
  at(44.9, (d, t) => d.hit('breath', t, .16, { pan: 0, rv: .25, lp: 1500 })); at(50.4, (d, t) => d.hit('breath', t, .13, { pan: 0, rv: .25, lp: 1500 }));
  return record({ bpm: 60, bars: 14, seed: 6, echo: .6, feed: .3, room: .42, loud: .09, once: true, kit: ['pop', 'pan', 'dulc', 'whistle', 'cloud', 'slide', 'skin', 'clap', 'seeds', 'neck', 'baa', 'deep', 'horn', 'breath'] }, write);
};

export const PIECES = { count: { make: count, loop: true }, hush: { make: hush, loop: false } };
