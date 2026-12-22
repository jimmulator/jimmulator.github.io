// The music for the platformer's fourth world, "Something Is Wrong", written out as notes. A handful of tiny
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
const held = (parts, wob, breath = 0) => { const f = Math.round(C4 * 3) / 3; let y = 0; return sample(3, (t, R) => { const p = TAU * f * t + wob * Math.sin(TAU * 14 / 3 * t); let v = 0; for (const [h, g] of parts) v += g * Math.sin(h * p); y += ((R() * 2 - 1) - y) * .35; return v + y * breath; }); };
const MAKE = {
  // A toy piano: little rods, and the knock of the wooden key.
  rods: () => { const d = struck(3, [[1, .6, 1.8], [2.92, .28, 3.4], [5.71, .13, 7], [9.3, .05, 15]]), R = rng(13); for (let i = 0; i < 200; i++) d[i] += (R() - .5) * .2 * Math.exp(-i / 50); return d; },
  // A thumb piano, with something loose on it.
  thumb: () => sample(1.6, t => { const w = TAU * C4 * t, e = Math.exp(-t * 4); return (Math.sin(w) * e + .22 * Math.sin(5.4 * w) * Math.exp(-t * 22) + .1 * Math.tanh(6 * Math.sin(2 * w)) * Math.exp(-t * 8)) * Math.min(1, t * 600); }),
  // A bowed saw blade, and one person humming with their mouth shut.
  blade: () => held([[1, 1], [2, .03], [3, .05]], .22, .015),
  croon: () => held([[1, 1], [2, .5], [3, .16], [4, .07], [5, .03]], .07, .07),
  lyre: () => string(2, .997, .45),
  dust: () => crowd((f, h) => 1 / h ** 1.9 / (1 + (f / 900) ** 2), .0075, 97),
  under: () => crowd((f, h) => 1 / h ** 1.2 / (1 + (f / 700) ** 2), .005, 101),
  // Bare feet on a floor with dust on it, a bed spring, a heart, and breath with a chest around it.
  foot: () => { let y = 0; return sample(.34, (t, R) => { y += ((R() * 2 - 1) - y) * .2; return Math.sin(TAU * (68 * t + .5 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 15) * Math.min(1, t * 90) + y * .9 * Math.exp(-(((t - .05) / .035) ** 2)); }); },
  spring: () => sample(.9, t => { let v = 0; for (const [f, g, k] of [[310, .5, 6], [487, .4, 7], [823, .25, 9], [1390, .12, 13]]) v += g * Math.sin(TAU * f * t + 3 * Math.sin(TAU * 7 * t) * Math.exp(-t * 4)) * Math.exp(-t * k); return v * Math.min(1, t * 40); }),
  heart: () => sample(.5, t => { const b = u => u < 0 ? 0 : Math.sin(TAU * 58 * u) * Math.exp(-u * 18) * Math.min(1, u * 80); return b(t) + .7 * b(t - .2); }),
  lung: () => { let a = 0, b = 0, c = 0, e = 0; return sample(4.6, (t, R) => { const inn = t < 1.9, u = inn ? t / 1.9 : (t - 2.15) / 2.35, x = R() * 2 - 1, f = inn ? 620 + 250 * u : 520 - 190 * u, w = 2 * Math.sin(Math.PI * f / SR), z = 2 * Math.sin(Math.PI * f * 2.6 / SR); let q = x - b - a * .5; a += w * q; b += w * a; q = x - e - c * .5; c += z * q; e += z * c; return u < 0 || u > 1 ? 0 : (a + c * .35) * Math.sin(Math.PI * u) ** (inn ? 1.3 : .8) * (inn ? .65 : 1); }); },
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

// ---- One lullaby, in G, three beats to the bar, as [beat, note, beats long]. In "wrong" every bar has four, the
// chords underneath belong to E minor, and it knows when it is being listened to. "kept" plays it properly.
const LULL = [[0, 71, 1], [1, 74, 1], [2, 71, 1], [3, 76, 2], [5, 74, 1], [6, 71, 1], [7, 69, 1], [8, 67, 1], [9, 69, 2.5], [12, 71, 1], [13, 74, 1], [14, 71, 1], [15, 79, 2], [17, 76, 1], [18, 74, 1], [19, 71, 1], [20, 69, 1], [21, 67, 2.5]];
const OTHER = [[0, 79, 2], [2, 78, 1], [3, 74, 2.5], [6, 76, 1], [7, 72, 1], [8, 71, 1], [9, 67, 2.5], [12, 79, 2], [14, 83, 1], [15, 81, 1], [16, 78, 1], [17, 74, 1], [18, 75, 2], [20, 72, 1], [21, 71, 2.5]];
const four = notes => notes.map(([q, n, l]) => [Math.floor(q / 3) * 4 + q % 3, n, l]);
// Chords: bass note, then the hand above it.
const Em = [40, [55, 59, 62, 66]], C = [36, [55, 59, 64, 67]], Am = [33, [55, 60, 64, 71]], F = [41, [57, 60, 64, 67]], Bm = [35, [57, 59, 62, 66]], Eb = [39, [55, 58, 62, 67]], DF = [42, [57, 62, 64, 69]], Cm = [36, [55, 60, 63, 67]];
const L = [Em, C, Am, F, Em, C, Bm, Eb], O = [C, DF, Am, Em, C, DF, Cm, Bm];

// A score is filled in by beat, then handed to the desk a bar at a time.
const score = (bars, beats) => { const plan = Array.from({ length: bars }, () => []); return { at: (q, fn) => { const k = Math.floor(q / beats + 1e-6); if (k >= 0 && k < bars) plan[k].push([q - k * beats, fn]); }, write: (d, k, t) => { for (const [q, fn] of plan[k]) fn(d, t + q * d.b); } }; };

// "wrong": 60 bars at 96, which is 150 seconds. Bars 0 rocking, 4 the lullaby far off, 12 again, until it stops,
// 19 nearer, 24 the other tune, 32 only breathing, 36 the lullaby nearer still, 44 the other tune, 52 lullaby, leaving.
const wrong = () => {
  const { at, write } = score(60, 4), R = rng(66);
  // `near` runs from 0, the far end of the dark, to 1, beside your ear.
  const say = (bar, notes, near, k = 'rods', g = 1) => { for (const [q, n, l] of notes) at(bar * 4 + q, (d, t) => d.hit(k, t + R() * .02, (.17 + near * .17) * g, { n: n + (k === 'rods' ? 12 : 0), pan: -.6 + near * .6, lp: 1500 + near * 5000, rv: 1 - near * .85 })); };
  const sing = (bar, notes, g = .11, up = 0) => { let last = null; for (const [q, n, l] of notes) { const from = last === null ? n - 1 : last; last = n; at(bar * 4 + q, (d, t) => { const s = l * d.b, u = Math.min(.17, s * .3); d.hit('blade', t, g, { n: from + up, to: n + up, d: u + .03, at: .05, re: .03, loop: 1, pan: .35, rv: .7 }); d.hit('blade', t + u, g, { n: n + up, d: s - u + .1, at: .03, re: Math.min(.3, s * .4), loop: 1, pan: .35, rv: .7 }); }); } };
  // The cradle. Three strings and then the beat that should not be there, which has one low key in it, or a bed spring.
  const rock = (bar, chords, g = 1, fourth = 1) => chords.forEach(([root, hand], c) => { const T = (bar + c) * 4; [[0, 0], [1, 2], [2, 3]].forEach(([q, i]) => at(T + q, (d, t) => { d.hit('lyre', t, .15 * g, { n: hand[i], pan: -.3 + q * .2, rv: .35 }); if (!q) d.hit('lyre', t, .26 * g, { n: root + (root < 37 ? 12 : 0), rv: .3 }); })); if (fourth) at(T + 3, (d, t) => (bar + c) % 4 === 3 ? d.hit('spring', t, .045 * g, { pan: .6, rv: .6 }) : d.hit('rods', t, .06 * g, { n: hand[1], pan: .5, rv: .8, lp: 1400 })); });
  const haze = (bar, chords, g = .06) => chords.forEach(([, hand], c) => at((bar + c) * 4, (d, t) => hand.forEach((n, i) => d.hit('dust', t, g, { n, to: n + (i === 2 ? -.35 : .06), d: 4.9 * d.b, at: 1.3 * d.b, re: 1.6 * d.b, loop: 1, off: R() * 2, pan: (i / 3 - .5) * 1.5, rv: .7 }))));
  // Somebody walking who is trying to keep time with it, and is not very good at it.
  const walk = (bar, bars, g = .3) => { for (let k = 0; k < bars; k++) for (const q of [0, 2]) { const T = (bar + k) * 4 + q + .12 + R() * .34; at(T, (d, t) => d.hit('foot', t, g * (.8 + .3 * R()), { n: 66 + (q ? 1 : 0), pan: -.5 + ((bar + k) % 8) / 8, rv: .25 })); } };

  rock(0, [Em, C, Em, C], .8); haze(0, [Em, C, Em, C], .05); walk(2, 2, .2);
  rock(4, L); haze(4, L); walk(4, 8, .24); say(4, four(LULL), 0);
  const cut = 21; rock(12, L.slice(0, 5)); haze(12, L.slice(0, 5)); walk(12, 5, .28); say(12, four(LULL).filter(e => e[0] < cut), .25); sing(12, four(LULL).filter(e => e[0] < cut), .05);
  // It stops. One more footstep, because whoever it is did not notice in time.
  at(17 * 4, (d, t) => d.hit('lyre', t, .12, { n: 48, d: .5, re: .2 })); at(17 * 4 + 1.9, (d, t) => d.hit('foot', t, .4, { pan: -.2, rv: .1 }));
  say(19, four(LULL).filter(e => e[0] >= 20).map(([q, ...r]) => [q - 20, ...r]), .7); rock(19, L.slice(5), .9); haze(19, L.slice(5)); walk(20, 3, .3); rock(22, [Em, C], .8); haze(22, [Em, C]);
  rock(24, O); haze(24, O, .07); walk(24, 7, .26); sing(24, four(OTHER), .13); say(24, four(OTHER).filter(e => e[0] % 4 === 0), .2, 'thumb', 1.1);
  // Bars 32 to 36, 80 to 90 seconds. Slow breathing. It is on your left, and it is not you.
  at(128, (d, t) => d.hit('lyre', t, .14, { n: 47, d: .4, re: .2 })); for (const [s, g] of [[.7, .24], [5.3, .28]]) at(128, (d, t) => d.hit('lung', t + s, g * 1.5, { pan: -.75, rv: .12, lp: 1700 }));
  rock(36, L); haze(36, L, .07); walk(36, 8, .32); const hush = e => e[0] < 13 || e[0] >= 16; say(36, four(LULL).filter(hush), .85); say(36, four(LULL).filter(hush), 0, 'thumb', .6); sing(36, four(LULL).filter(e => e[0] >= 16), .1, 0);
  rock(44, O, 1.05); haze(44, O, .08); walk(44, 8, .28); sing(44, four(OTHER), .13); sing(44, four(OTHER).filter(e => e[0] < 28), .04, -12.2); say(44, four(OTHER), .4, 'thumb', .9);
  // Leaving, or seeming to. The last line is missing its last note.
  rock(52, L, .95); haze(52, L); walk(52, 7, .26); say(52, four(LULL).filter(e => e[0] < 28), .35); say(52, four(LULL).filter(e => e[0] < 20).map(([q, ...r]) => [q + 1, ...r]), 0, 'thumb', .5);
  return record({ bpm: 96, bars: 60, beats: 4, seed: 19, echo: 1, feed: .25, room: .38, loud: .095, kit: ['rods', 'thumb', 'blade', 'lyre', 'dust', 'foot', 'spring', 'lung'] }, write);
};

// "kept": once, 58 seconds. Beats here are seconds. Afraid until 12, nothing, and at 16 two notes of something you know.
const kept = () => {
  const { at, write } = score(29, 2), R = rng(3), when = q => 19 + q * .75;
  at(0, (d, t) => { for (const [n, to, g, p] of [[28, 27.6, .1, 0], [40, 40.3, .08, -.6], [47, 46.2, .07, .6], [48, 48.4, .05, -.2]]) d.hit('under', t, g, { n, to, d: 12, at: 3, re: .06, loop: 1, lp: 700, cut2: 1700, pan: p, rv: .1 }); });
  for (let T = 1, i = 0; T < 11.7; i++) { at(T, (d, t) => d.hit('heart', t, .12 + i * .008, { rv: .05 })); T += 1.05 - i * .035; }
  for (const [T, g] of [[2.2, .16], [4.3, .2], [5.9, .25], [7.6, .3], [8.7, .36], [9.6, .42], [10.4, .48], [11.1, .55], [11.7, .62]]) at(T, (d, t) => d.hit('foot', t, g * .65, { n: 64, pan: -.7 + T * .06, rv: .2 }));
  for (const [T, n] of [[3, 47], [4.4, 50], [5.8, 47], [7.6, 52], [10, 50]]) at(T, (d, t) => d.hit('rods', t, .14, { n: n - .3, lp: 700, pan: .4, rv: .5, d: 1.8, re: .4 })); at(9.2, (d, t) => d.hit('spring', t, .06, { n: 53, pan: .5, rv: .2, d: 1.5 }));
  // It stops at 12. One breath, and it is a small one.
  at(13.1, (d, t) => d.hit('lung', t, .16, { n: 67, lp: 2400, pan: .1, rv: .1 }));
  const toy = (T, n, g = .24, o = {}) => at(T, (d, t) => d.hit('rods', t, g, { n: n + 12, pan: .05, rv: .3, ...o })); toy(16, 71, .2); toy(16.75, 74, .22);
  // The right chords, and the right number of beats.
  const G = [43, [55, 59, 62]], CG = [36, [55, 60, 64]], GD = [38, [55, 59, 62]], D = [38, [54, 57, 62]], Am7 = [45, [55, 60, 64]], C9 = [36, [55, 62, 64, 69]], RIGHT = [G, CG, GD, D, G, CG, D, G, G, CG, GD, D];
  RIGHT.forEach(([root, hand], c) => { const u = Math.min(1, c / 8), T = when(c * 3); [[0, 0], [1, 1], [2, 2]].forEach(([q, i]) => at(T + q * .75, (d, t) => { d.hit('lyre', t + R() * .01, .14 + u * .03, { n: hand[i], pan: -.3 + q * .2, rv: .3 }); if (!q) d.hit('lyre', t, .2 + u * .05, { n: root, rv: .25 }); })); at(T, (d, t) => d.pad('dust', t, 2.7, hand, .04 + u * .04, { at: .5, re: .8, lp: 1300 })); });
  for (const [q, n, l] of LULL) { toy(when(q), n, .24); if (q >= 12) at(when(q), (d, t) => d.hit('croon', t, .13, { n: n - 12, d: l * .74, at: .08, re: .16, loop: 1, lp: 1300, pan: 0, rv: .2 })); }
  // Again, hummed close to you. It gets as far as the end of the first line, and is content to stay there.
  for (const [q, n, l] of LULL.filter(e => e[0] < 12)) at(when(24 + q), (d, t) => { const s = l * .74 + (q === 9 ? 1.4 : 0); d.hit('croon', t, .2, { n: n - 12, d: s, at: .08, re: q === 9 ? 1.6 : .18, loop: 1, lp: 1500, pan: 0, rv: .2 }); d.hit('croon', t + .015, .06, { n: n - ({ 69: 15, 74: 15, 67: 17 }[n] || 16), d: s, at: .15, re: .3, loop: 1, lp: 1100, pan: -.4, rv: .3 }); d.hit('rods', t, .09, { n: n + 12, pan: .3, rv: .5 }); });
  at(46, (d, t) => { d.hit('lyre', t, .24, { n: 36 + 12, rv: .3 }); C9[1].forEach((n, i) => d.hit('lyre', t + .12 * (i + 1), .14, { n, pan: -.4 + i * .25, rv: .4 })); d.pad('dust', t, 11, C9[1], .075, { at: 1.2, re: 7, lp: 1200 }); });
  toy(50.5, 71, .15, { rv: .5 }); toy(51.6, 74, .16, { rv: .6 });
  return record({ bpm: 60, bars: 29, beats: 2, seed: 2, echo: .75, feed: .18, room: .3, loud: .085, once: true, kit: ['rods', 'croon', 'lyre', 'dust', 'under', 'foot', 'spring', 'heart', 'lung'] }, write);
};

export const PIECES = { wrong: { make: wrong, loop: true }, kept: { make: kept, loop: false } };
