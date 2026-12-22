// The music for Now Serving, written out as notes and played on tiny samples made here from sines and noise,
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
const held = (parts, wob, breath = 0, rate = 5) => { const f = Math.round(C4 * 3) / 3; let y = 0; return sample(3, (t, R) => { const p = TAU * f * t + wob * Math.sin(TAU * rate * t); let v = 0; for (const [h, g] of parts) v += g * Math.sin(h * p); y += ((R() * 2 - 1) - y) * .35; return v + y * breath; }); };
const MAKE = {
  // The waiting room: a home organ on its flute stop, a gut-string guitar, a polite bass, a stick on a stick, an egg of rice.
  tibia: () => held([[1, 1], [2, .16], [3, .1], [4, .05]], .12, .02, 17 / 3),
  bossa: () => string(1.1, .989, .28),
  polite: () => struck(1.2, [[1, .8, 4], [2, .4, 6], [3, .2, 9], [4, .08, 14]]),
  peg: () => sample(.06, t => (Math.sin(TAU * 1420 * t) + .4 * Math.sin(TAU * 3630 * t)) * Math.exp(-t * 100)),
  egg: () => { let p = 0; return sample(.08, (t, R) => { const x = R() * 2 - 1, v = x - p; p = x; return v * Math.sin(Math.PI * t / .08) ** 3; }); },
  chime: () => struck(3, [[1, .7, 1.1], [2.01, .2, 1.9], [3.02, .12, 3], [5.4, .05, 7]]),
  // The improved one: a chip tone, an FM bell, a saw made of many saws, clean drums, and glitter.
  chip: () => held([[1, 1], [3, .33], [5, .2], [7, .14], [9, .1]], 0),
  crystal: () => sample(1.8, t => { const w = TAU * C4 * t; return Math.sin(w + 2.2 * Math.exp(-t * 6) * Math.sin(3.5 * w)) * Math.exp(-t * 2.8) * Math.min(1, t * 900); }),
  wide: () => crowd((f, h) => 1 / h ** .9, .0045, 211),
  pulse: () => sample(.26, t => Math.sin(TAU * (47 * t + 9 * (1 - Math.exp(-t * 60)) / 3)) * Math.exp(-t * 12)),
  tap: () => { let p = 0; return sample(.12, (t, R) => { const x = R() * 2 - 1, v = x - p * .7; p = x; return v * Math.exp(-t * 45); }); },
  glit: () => { let p = 0, q = 0; return sample(.03, (t, R) => { const x = R() * 2 - 1, v = x - 2 * p + q; q = p; p = x; return v * Math.exp(-t * 170); }); },
  // The last one. Metal that is sung instead of struck; the same thing arriving backwards; and a very large room.
  sung: () => { const a = held([[1, 1], [3, .1]], .02, 0, 4 / 3); return a.map((v, i) => { const t = i / SR; let w = 0; for (const [r, g] of [[2.756, .22], [5.404, .1], [8.933, .04]]) w += g * Math.sin(TAU * Math.round(C4 * r * 3) / 3 * t) * (.5 + .5 * Math.sin(TAU * (r > 5 ? 2 / 3 : 1 / 3) * t)); return v * .7 + w; }); },
  before: () => struck(2.4, [[1, .7, 1.8], [2.756, .24, 2.6], [5.404, .1, 4]]).map((v, i, a) => a[a.length - 1 - i] * Math.min(1, i / 2000)),
  vast: () => crowd((f, h) => (h === 1 ? 1 : .5 / h ** 1.3) / (1 + (f / 1600) ** 2), .0065, 223),
  many: () => crowd((f, h) => (.7 * peak(f, 380, 260) + peak(f, 820, 280) + .4 * peak(f, 2700, 600) + .06) / Math.sqrt(h), .0042, 227),
  reeds: () => held([[1, 1], [2, .7], [3, .3], [4, .4], [6, .12], [8, .16]], .01, .01, 5),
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

// ---- The tune, in E, as [beat, note, beats long]. It opens with the two notes of the bell that calls the next number.
// 28 bars at 112 is one minute exactly, and "wait", "faster" and "past" all keep to it, chord for chord.
const A1 = [[0, 80, 1], [1, 76, 1.5], [2.5, 78, .5], [3, 80, 1], [4, 85, 2], [6, 83, 1], [7, 80, 1], [8, 81, 1], [9, 78, 1.5], [10.5, 80, .5], [11, 81, 1], [12, 83, 3], [16, 80, 1], [17, 76, 1.5], [18.5, 78, .5], [19, 80, 1], [20, 87, 2], [22, 85, 1], [23, 83, 1], [24, 85, 1], [25, 83, .5], [25.5, 81, 1.5], [27, 80, 1], [28, 78, 3]];
const A2 = [...A1.filter(e => e[0] < 16), [16, 80, 1], [17, 83, 1], [18, 88, 2], [20, 87, 1.5], [21.5, 85, .5], [22, 83, 2], [24, 81, 1], [25, 80, 1], [26, 78, 1], [27, 75, 1], [28, 76, 3]];
const B1 = [[0, 85, 2], [2, 83, 1], [3, 81, 1], [4, 84, 2], [6, 81, 1], [7, 78, 1], [8, 83, 2], [10, 80, 1], [11, 78, 1], [12, 77, 3], [16, 81, 2], [18, 80, 1], [19, 78, 1], [20, 87, 1.5], [21.5, 85, .5], [22, 83, 1], [23, 81, 1], [24, 80, 1], [25, 76, 1], [26, 78, 1], [27, 80, 1], [28, 83, 3]];
const TAG = [[0, 81, 1], [1, 78, 1.5], [2.5, 80, .5], [3, 81, 1], [4, 83, 3], [8, 85, 1], [9, 81, 1.5], [10.5, 83, .5], [11, 85, 1], [12, 87, 2.5]];
const move = (notes, q0) => notes.map(([q, n, l]) => [q + q0, n, l]), TUNE = [...A1, ...move(A2, 32), ...move(B1, 64), ...move(TAG, 96)];
// Chords: bass note, then the hand above it, kept under middle C and a bit so that people can talk.
const E = [40, [56, 59, 63]], Cs = [37, [56, 59, 64]], Fs = [42, [57, 61, 64]], B7 = [35, [57, 61, 63]], Gs = [44, [54, 59, 63]], Aj = [45, [56, 61, 64]], Bs = [35, [57, 61, 64]], E6 = [40, [56, 59, 61]], Am = [45, [54, 57, 60]], C7 = [37, [53, 56, 59]], E7 = [40, [56, 59, 62]];
const CA = [E, Cs, Fs, B7, E, Gs, Aj, Bs], CA2 = [E, Cs, Fs, B7, E, Gs, B7, E6], CHORDS = [...CA, ...CA2, Aj, Am, Gs, C7, Fs, B7, E, E7, Fs, B7, Fs, Bs];

// A score is filled in by beat, then handed to the desk a bar at a time.
const score = (bars, beats) => { const plan = Array.from({ length: bars }, () => []); return { at: (q, fn) => { const k = Math.floor(q / beats + 1e-6); if (k >= 0 && k < bars) plan[k].push([q - k * beats, fn]); }, write: (d, k, t) => { for (const [q, fn] of plan[k]) fn(d, t + q * d.b); } }; };
const hold = (d, k, t, n, s, g, o = {}) => d.hit(k, t, g, { n, d: s, at: Math.min(.05, s * .3), re: Math.min(.12, s * .4), loop: 1, ...o });

// "wait": played by nobody in particular, on a tape that has been round a few thousand times.
const wait = () => {
  const { at, write } = score(28, 4), R = rng(12), sag = q => -.13 + .07 * Math.sin(q * .39) + .04 * Math.sin(q * 1.7);
  for (const [q, n, l] of TUNE) at(q, (d, t) => { hold(d, 'tibia', t, n + sag(q), l * d.b * .93, .15, { to: n + sag(q + l), pan: .12, rv: .3, lp: 3600 }); if (q % 32 < 2) d.hit('chime', t, .09, { n: n + sag(q), pan: -.3, rv: .4 }); });
  CHORDS.forEach(([root, hand], c) => { const T = c * 4; [[0, 0, 1.4], [1.5, 7, .4], [2, 7, 1.4], [3.5, 0, .4]].forEach(([q, up, l]) => at(T + q, (d, t) => d.hit('polite', t, .3, { n: root + up - (root > 43 && up ? 12 : 0) + sag(T), d: l * d.b, re: .1, lp: 900 })));
    for (const q of c & 1 ? [.5, 1.5, 3] : [0, 1, 2.5, 3.5]) at(T + q, (d, t) => hand.forEach((n, i) => d.hit('bossa', t + i * .008, .13, { n: n + sag(T + q), d: .5 * d.b, re: .12, pan: -.4 + i * .1, lp: 1100, rv: .15 })));
    for (const q of c & 1 ? [1, 2.5] : [0, 1.5, 3]) at(T + q, (d, t) => d.hit('peg', t, .05, { pan: .5, rv: .25 })); for (let i = 0; i < 8; i++) at(T + i / 2 + R() * .02, (d, t) => d.hit('egg', t, i & 1 ? .055 : .03, { pan: -.55 })); });
  return record({ bpm: 112, bars: 28, seed: 12, echo: .5, feed: .1, room: .22, loud: .07, kit: ['tibia', 'bossa', 'polite', 'peg', 'egg', 'chime'] }, write);
};

// "faster": a new and better version every four bars, each a little more pleased with itself than the last.
const faster = () => {
  const { at, write } = score(28, 4), R = rng(20);
  for (const [q, n, l] of TUNE) { const v = Math.floor(q / 16), o = { pan: 0, rv: .15 }; at(q, (d, t) => { const s = l * d.b * .9;
      if (v === 0) hold(d, 'chip', t, n, s * .8, .07, o); if (v >= 1) d.hit('crystal', t, .2, { n: n + 12, d: Math.max(s, .5), re: .3, ...o, dl: .15 }); if (v === 1) hold(d, 'chip', t, n, s * .7, .035, o);
      if (v >= 3) hold(d, 'wide', t, n + 12, s, .035 + v * .005, { off: R(), hp: 900, ...o }); if (v >= 5) d.hit('crystal', t, .08, { n: n + 24, d: .4, re: .2, pan: .6, rv: .3 }); if (v >= 6) d.hit('chime', t, .1, { n: n + 12, pan: -.6, rv: .4 }); });
    // From the fifth version on it finishes your notes for you.
    if (v >= 4 && l >= 1) for (let i = 1; i < l * 4; i++) at(q + i / 4, (d, t) => d.hit('crystal', t, .035 + .008 * v, { n: CHORDS[Math.floor(q / 4)][1][i % 3] + (i % 4 > 1 ? 48 : 36), d: .16, re: .08, pan: i & 1 ? .7 : -.7, dl: .1 })); }
  CHORDS.forEach(([root, hand], c) => { const T = c * 4, v = c >> 2, div = [2, 2, 4, 4, 8, 8, 12][v];
    for (let i = 0; i < (v < 2 ? 8 : 16); i++) { const st = v < 2 ? 2 : 4; if (v < 2 ? i % 4 !== 1 : i % 4) at(T + i / st, (d, t) => d.hit('polite', t, .13, { n: root + (i % 4 === 3 ? 12 : 0) - (root > 43 ? 12 : 0), d: d.b / st * .9, re: .03, lp: 1400 })); }
    if (v >= 1) for (let q = 0; q < 4; q++) at(T + q, (d, t) => d.hit('pulse', t, .18)); if (v >= 2) for (const q of [1, 3]) at(T + q, (d, t) => d.hit('tap', t, .12, { rv: .1, hp: 1800 }));
    for (let i = 0; i < 4 * div; i++) at(T + i / div, (d, t) => d.hit('glit', t, (i % div ? .035 : .06) * (div > 4 ? .75 : 1), { pan: Math.sin(i * 2.4) * .8 }));
    if (v >= 2) for (let i = 0; i < 16 * (v >= 5 ? 2 : 1); i++) { const s = v >= 5 ? 8 : 4; at(T + i / s, (d, t) => d.hit('crystal', t, .022 + v * .003, { n: hand[[0, 1, 2, 1][i % 4]] + 36 + (i % 8 > 3 && v > 3 ? 12 : 0), d: .12, re: .06, pan: Math.cos(i * .8) * .85 })); }
    at(T, (d, t) => hand.forEach((n, i) => d.hit('wide', t, .018 + v * .005, { n: n - (v > 2 && i ? 12 : 0), d: 4 * d.b, at: v > 2 ? .35 : .05, re: .12, loop: 1, off: R() * 2, lp: 420 + v * 25, pan: i - 1, rv: .15 }))); });
  for (let v = 1; v < 7; v++) at(v * 16 - 1, (d, t) => d.hit('glit', t, .1, { n: 48, rate: .4, d: .3, rv: .6 }));
  return record({ bpm: 112, bars: 28, seed: 20, echo: .75, feed: .28, room: .22, loud: .075, kit: ['chip', 'crystal', 'wide', 'polite', 'pulse', 'tap', 'glit', 'chime'] }, write);
};

// "past": it still has every note, and the chords are where they were. It plays them before they happen, at three
// speeds, all at once, and holds the ones it likes.
const past = () => {
  const { at, write } = score(28, 4), R = rng(33), wrap = q => ((q % 112) + 112) % 112;
  const fit = (n, q) => { const [root, hand] = CHORDS[Math.floor(wrap(q) / 4)], ok = [root, ...hand].map(x => x % 12); for (const s of [0, -1, 1, -2, 2, 3]) if (ok.includes((n + s) % 12)) return n + s; return n; };
  // Each note is heard arriving, and lands where the tune would have struck it.
  for (const [q, n, l] of TUNE) { const s = 2.4 / 2 ** ((n - 48) / 12); at(wrap(q - s * 112 / 60), (d, t) => d.hit('before', t, .14, { n: n + 12, pan: Math.sin(q * .9) * .8, rv: .5 })); if (l >= 2) at(q, (d, t) => hold(d, 'sung', t, n + 12, l * d.b * 2.2, .035, { at: .02, re: l * d.b * 1.6, pan: -Math.sin(q * .9) * .8, rv: .8 })); }
  // Half speed and very high; and quarter speed, very low, a tune the size of the building.
  for (const [q, n, l] of A1) at(q * 2 + 24, (d, t) => d.hit('chime', t, .05, { n: fit(n + 24, q * 2 + 24), pan: .8, rv: .9 })); for (const [q, n, l] of A1.filter(e => e[0] < 28 && e[2] >= 1)) at(q * 4, (d, t) => hold(d, 'reeds', t, fit(n - 36, q * 4) , l * 4 * d.b, .05, { at: .9, re: 1.1, lp: 420, pan: -.2, rv: .5 }));
  // A run of the bell's two notes that keeps shrinking and starting again. It was counting something.
  for (let k = 0; k < 7; k++) { let q = k * 16 + 1, gap = 3; for (let i = 0; i < 14 && q < (k + 1) * 16; i++) { const n = fit(i & 1 ? 100 : 104, q); at(q, (d, t) => d.hit('chime', t, .032 * (1 - i / 20), { n, d: .9, re: .5, pan: i & 1 ? -.7 : .7, rv: .7 })); q += gap; gap *= .72; } }
  CHORDS.forEach(([root, hand], c) => at(c * 4, (d, t) => { d.hit('vast', t, .06, { n: root, d: 5.6 * d.b, at: 1.2 * d.b, re: 2 * d.b, loop: 1, off: R() * 2, lp: 380, rv: .5 }); hand.forEach((n, i) => d.hit('vast', t, .03, { n: n + 36, to: n + 36 + (i - 1) * .12, d: 6 * d.b, at: 2 * d.b, re: 2.5 * d.b, loop: 1, off: R() * 2, hp: 1500, pan: i - 1, rv: .9 })); }));
  return record({ bpm: 112, bars: 28, seed: 33, echo: 1.5, feed: .4, room: .5, loud: .07, kit: ['before', 'sung', 'chime', 'reeds', 'vast'] }, write);
};

// "moment": once, 75 seconds. The first eight bars of the tune take 33 seconds, then 16.5, then 8.25, and so on, so
// that by 66 there is no time left between one and the next, and what remains is a single note.
const moment = () => {
  const { at, write } = score(25, 3), R = rng(75); let T = 0, D = 33;
  for (let k = 0; k < 9; k++, T += D, D /= 2) { const b = D / 32, t0 = T, u = k / 8, loud = 1 / (1 + k * .16);
    for (const [q, n, l] of A1) { const s = Math.max(.03, l * b * .95); at(t0 + q * b, (d, t) => { if (k < 2) hold(d, 'tibia', t, n - (k ? 0 : .06), s, .15, { rv: .4, lp: 3600 }); if (k > 0) d.hit('crystal', t, .22 * loud, { n: n + (k > 1 && k < 5 ? 12 : 0), d: Math.max(s, .09), re: Math.max(.04, s * .4), pan: Math.sin(q + k) * u, rv: .25 }); if (k > 1) hold(d, 'wide', t, n, s, .05 * loud, { off: R() * 2, rv: .3, pan: Math.cos(q) * u }); if (k > 3) hold(d, 'sung', t, n + 12, s, .05 * loud, { rv: .5 }); if (l >= 2 && k < 5) d.hit('chime', t, .08, { n: n + 12, rv: .6 }); }); }
    CA.forEach(([root, hand], c) => at(t0 + c * 4 * b, (d, t) => { const s = Math.max(.05, 4 * b); if (k < 5) { d.hit('polite', t, .2, { n: root, d: Math.min(s, 1.6), re: .2 }); if (k < 4) d.hit('polite', t + 2 * b, .2, { n: root + 7 - (root > 43 ? 12 : 0), d: Math.min(s / 2, 1.2), re: .1 }); } hand.forEach((n, i) => d.hit(k ? 'wide' : 'vast', t, k ? .03 : .05, { n, d: s * 1.05, at: Math.min(.8, s * .25), re: Math.min(.8, s * .3), loop: 1, off: R() * 2, lp: 700 + u * 4000, pan: i - 1, rv: .4 })); }));
    if (k > 0 && k < 7) for (let q = 0; q < 32; q++) at(t0 + q * b, (d, t) => { d.hit('pulse', t, .11 * Math.min(1, .4 + k * .2) * (k > 4 ? .6 : 1)); if (k < 5) d.hit('glit', t + b / 2, .06); }); }
  // Everything is on its way to the same E.
  for (const [n0, n1, g, p] of [[40, 52, .035, 0], [47, 64, .04, -.7], [56, 64, .05, .7], [63, 76, .04, -.4], [71, 76, .04, .4], [80, 88, .025, 0]]) at(52, (d, t) => d.hit('wide', t, g, { n: n0, to: n1, d: 14.05, at: 11, re: .05, loop: 1, off: R() * 2, lp: 500, cut2: 5500, pan: p, rv: .3 }));
  at(66, (d, t) => { for (const [n, g, p] of [[40, .12, 0], [52, .12, 0], [64, .12, -.3], [64.06, .1, .3], [76, .11, -.6], [75.95, .09, .6], [88, .05, 0]]) d.hit('reeds', t, g, { n, d: 3.5, at: .004, re: .012, loop: 1, lp: 5000, cut2: 2400, pan: p }); for (const n of [52, 64, 76]) d.hit('many', t, .07, { n, d: 3.5, at: .3, re: .012, loop: 1 }); });
  return record({ bpm: 60, bars: 25, beats: 3, seed: 75, echo: .3, feed: .12, room: .2, loud: .11, once: true, kit: ['tibia', 'crystal', 'wide', 'sung', 'chime', 'polite', 'vast', 'pulse', 'glit', 'reeds', 'many'] }, write);
};

// "after": once, 90 seconds. All of the tune, at the speed it was meant to go, and then up. It ends on the first of the bell's
// two notes and leaves the second to whoever is listening.
const after = () => {
  const { at, write } = score(30, 3), R = rng(90), b = .94, t0 = 3.5, w = q => t0 + q * b, SONG = [...A1.filter(e => e[0] < 28), [28, 78, 1], [29, 80, 1], [30, 81, 2], ...move(A2, 32).filter(e => e[0] < 60), [60, 76, 4]];
  at(.4, (d, t) => d.hit('chime', t, .12, { n: 80, rv: .9 })); at(1.4, (d, t) => d.hit('chime', t, .1, { n: 76, rv: .9 }));
  for (const [q, n, l] of SONG) { const u = Math.min(1, q / 50); at(w(q), (d, t) => { const s = l * b; d.hit('chime', t, .2, { n, pan: -.1, rv: .6, dl: .15 }); if (q >= 8) hold(d, 'sung', t, n, s * 1.05, .03 + u * .03, { at: .12, re: .3, pan: .3, rv: .7 }); if (q >= 16) { hold(d, 'many', t, n - 12, s * 1.08, .05 + u * .07, { at: Math.min(.2, s * .3), re: .3, off: R() * 2, pan: -.3, rv: .7 }); } if (q >= 32) hold(d, 'many', t, n, s * 1.08, .09, { at: Math.min(.18, s * .3), re: .3, off: R() * 2, pan: .4, rv: .7 }); if (q >= 40) d.hit('crystal', t, .06, { n: n + 12, pan: .6, rv: .7, dl: .2 }); }); }
  [...CA, ...CA2].forEach(([root, hand], c) => { const u = Math.min(1, c / 12), s = 4 * b; at(w(c * 4), (d, t) => { d.hit('vast', t, .1 + u * .06, { n: root, d: s * 1.3, at: .5, re: 1.2, loop: 1, off: R() * 2, lp: 700, rv: .4 }); if (c > 7) hold(d, 'reeds', t, root, s * 1.02, .05 + u * .03, { at: .3, re: .4, lp: 900, rv: .5 }); hand.forEach((n, i) => { d.hit('vast', t, .045 + u * .03, { n: n + (i ? 0 : 12), d: s * 1.35, at: .9, re: 1.4, loop: 1, off: R() * 2, pan: (i - 1) * .8, lp: 1200 + u * 1800, rv: .7 }); if (c > 7) d.hit('wide', t, .022, { n: n + 12, d: s * 1.2, at: 1, re: 1, loop: 1, off: R() * 2, lp: 2600, pan: 1 - i, rv: .6 }); }); });
    if (c > 3) for (let i = 0; i < 8; i++) at(w(c * 4 + i / 2), (d, t) => d.hit('crystal', t, .025 + u * .025, { n: hand[[0, 1, 2, 1, 2, 0, 1, 2][i]] + 24, pan: Math.sin(i * 1.3) * .8, rv: .6, dl: .2 })); });
  // Up, by thirds, through keys that nobody has been in yet. Each step has less floor under it.
  const RISE = [[0, [40, 56, 59, 64, 66]], [4, [44, 60, 63, 68, 70]], [8, [48, 64, 67, 72, 74]], [12, [52, 68, 71, 76, 78]]];
  RISE.forEach(([up, notes], k) => { const T = w(64) + k * 4.6, g = 1 - k * .17; at(T, (d, t) => { notes.forEach((n, i) => { if (!i && k > 1) return; d.hit('vast', t, .085 * g, { n, d: k === 3 ? 11 : 6.6, at: 1, re: k === 3 ? 7 : 2, loop: 1, off: R() * 2, pan: i ? (i - 2.5) * .55 : 0, lp: 2600, rv: .8 }); if (i > 1) d.hit('many', t, .04 * g, { n, d: k === 3 ? 9 : 6, at: 1.4, re: k === 3 ? 6 : 2, loop: 1, off: R() * 2, pan: (2.5 - i) * .6, rv: .9 }); }); });
    [[0, 80], [.94, 76], [2.35, 78], [2.82, 80], [3.76, 83]].forEach(([s, n]) => at(T + s, (d, t) => { d.hit('chime', t, .17 * g, { n: n + up, pan: -.1 + k * .1, rv: .8, dl: .2 }); if (k < 3) hold(d, 'sung', t, n + up, s === 3.76 ? 1.8 : .9, .035 * g, { at: .1, re: .4, rv: .9 }); })); });
  at(84, (d, t) => d.hit('chime', t, .16, { n: 80, rv: 1 }));
  return record({ bpm: 60, bars: 30, beats: 3, seed: 90, echo: .705, feed: .35, room: .5, loud: .1, once: true, kit: ['chime', 'sung', 'many', 'crystal', 'vast', 'reeds', 'wide'] }, write);
};

export const PIECES = { wait: { make: wait, loop: true }, faster: { make: faster, loop: true }, past: { make: past, loop: true }, moment: { make: moment, loop: false }, after: { make: after, loop: false } };
