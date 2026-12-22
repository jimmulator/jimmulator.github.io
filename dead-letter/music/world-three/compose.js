// The music for the platformer's third world, "Somebody Is Late", written out as notes. A handful of tiny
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
const held = (parts, wob, breath = 0) => { const f = Math.round(C4 * 3) / 3; let y = 0; return sample(3, (t, R) => { const p = TAU * f * t + wob * Math.sin(TAU * 16 / 3 * t); let v = 0; for (const [h, g] of parts) v += g * Math.sin(h * p); y += ((R() * 2 - 1) - y) * .35; return v + y * breath; }); };
const MAKE = {
  // The parlour piano. Three strings to a note, and it has been a long time since anyone tuned it.
  parlour: () => { const P = [[1, .7, 1.7], [2.002, .4, 2.3], [3.008, .24, 3], [4.02, .13, 4], [5.04, .08, 5.5], [6.07, .05, 7], [8.15, .025, 10]]; return struck(2.8, P.flatMap(([r, g, k]) => [[r, g * .5, k], [r * 1.0032, g * .3, k * .9], [r * .9975, g * .25, k * .8]])); },
  viol: () => held([[1, .8], [2, .6], [3, .5], [4, .22], [5, .24], [6, .12], [7, .07], [8, .05]], .13, .06),
  upright: () => { const d = string(1.6, .996, .22); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); return d.map((v, i) => { const t = i / SR, w = TAU * C4 * t; return v / m * .55 + (Math.sin(w) + .35 * Math.sin(2 * w)) * Math.exp(-t * 2.2) * .4 * Math.min(1, t * 90); }); },
  motor: () => sample(2.4, t => { const w = TAU * C4 * t; return (Math.sin(w) * Math.exp(-t * 1.6) + .2 * Math.sin(3.98 * w) * Math.exp(-t * 7)) * (.75 + .25 * Math.sin(TAU * 4.2 * t)) * Math.min(1, t * 400); }),
  // A smaller, plainer music box than the one in the town.
  tine: () => struck(7, [[1, .8, .62], [3.01, .16, 2], [5.02, .1, 5], [11.2, .05, 28]]),
  mantel: () => sample(.12, (t, R) => (Math.sin(TAU * 620 * t) * .8 + Math.sin(TAU * 1310 * t) * .4 + (R() - .5) * .3) * Math.exp(-t * 75) + .3 * Math.sin(TAU * 210 * t) * Math.exp(-t * 45)),
  // Outside and downstairs: rain, a car, two small bells with a hammer between them, shoes, a key, a door.
  rain: () => { let y = 0; const d = sample(3, (t, R) => { const x = R() * 2 - 1; y += (x - y) * .6; return y * .35; }), R = rng(71); for (let k = 0; k < 420; k++) { const o = Math.floor(R() * d.length), g = R() ** 3 * .8, f = 1400 + R() * 3600; for (let i = 0; i < 160; i++) d[(o + i) % d.length] += g * Math.sin(TAU * f * i / SR) * Math.exp(-i / 28); } return d; },
  tyres: () => { let y = 0, z = 0; return sample(3, (t, R) => { const x = R() * 2 - 1; y += (x - y) * .28; z += (y - z) * .04; return y - z; }); },
  engine: () => held([[.25, .8], [.5, 1], [.75, .5], [1, .6], [1.5, .3], [2, .2]].map(([a, g]) => [Math.round(a * 4), g]), .4, .15),
  ring: () => sample(1.9, t => { let v = 0; const on = t < 1.25 ? Math.floor(t * 19) : 23; for (let k = Math.max(0, on - 7); k <= on; k++) { const u = t - k / 19, f = k & 1 ? 1475 : 1240; v += (Math.sin(TAU * f * u) + .5 * Math.sin(TAU * f * 2.71 * u) * Math.exp(-u * 9)) * Math.exp(-u * 6); } return v; }),
  shoe: () => sample(.22, (t, R) => Math.sin(TAU * 96 * t) * Math.exp(-t * 32) + (R() - .5) * .8 * Math.exp(-t * 85) + (R() - .5) * .35 * Math.exp(-(((t - .06) / .02) ** 2))),
  key: () => { const hits = [0, .07, .16, .3, .345, .52]; return sample(.8, (t, R) => { let v = 0; for (const [i, o] of hits.entries()) if (t > o) { const u = t - o; v += (Math.sin(TAU * (2900 + i * 430) * u) * .5 + Math.sin(TAU * (4700 + i * 210) * u) * .3 + (R() - .5) * .6) * Math.exp(-u * (i === 5 ? 60 : 95)) * (i === 5 ? 1.2 : .5); if (i === 5) v += Math.sin(TAU * 240 * u) * Math.exp(-u * 40); } return v; }); },
  door: () => { let ph = 0; return sample(1.5, (t, R) => { ph += (24 + 26 * t) / SR; const s = ph % 1, e = t < 1 ? Math.sin(Math.PI * t) : 0; return Math.sin(TAU * (430 + 130 * t) * s / 26) * Math.exp(-s * 5) * e * .3 + (t > 1.05 ? (Math.sin(TAU * 78 * (t - 1.05)) + (R() - .5) * .5) * Math.exp(-(t - 1.05) * 22) : 0); }); },
  // Lamplight: reeds breathing under everything.
  lamp: () => crowd((f, h) => (h & 1 ? 1 : .45) / h ** 1.5 / (1 + (f / 1500) ** 2), .0024, 83),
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

// ---- The tune, in A flat, as [beat, note, beats long], three beats to the bar. It climbs to G, the note under
// home, and waits there. In "late" it never gets the A flat it is asking for. In "home" it does.
const ASK = [[0, 75, 2], [2, 72, 1], [3, 73, 1.5], [4.5, 72, .5], [5, 70, 1], [6, 72, 2], [8, 65, 1], [9, 70, 2.5], [12, 72, 1], [13, 73, 1], [14, 75, 1], [15, 77, 2], [17, 75, 1], [18, 73, 1], [19, 72, 1], [20, 70, 1], [21, 67, 2.5]];
const AGAIN = [...ASK.filter(e => e[0] < 12), [12, 72, 1], [13, 75, 1], [14, 77, 1], [15, 79, 2.6], [18, 76, 1.5], [19.5, 75, .5], [20, 73, 1], [21, 70, 1.6]].map(([q, ...r]) => [q + 24, ...r]);
const LAMP = [[0, 77, 1.5], [1.5, 75, .5], [2, 73, 1], [3, 75, 2], [5, 70, 1], [6, 75, 1.5], [7.5, 74, .5], [8, 72, 1], [9, 72, 2.5], [12, 77, 1.5], [13.5, 79, .5], [14, 77, 1], [15, 75, 2], [17, 79, 1], [18, 75, 2], [20, 71, 1], [21, 70, 2]];
// Chords: bass note, then the hand above it. The plain chord of A flat is kept out of "late" altogether.
const AbC = [36, [60, 63, 67, 70]], Bbm = [34, [61, 65, 68, 72]], Fm = [41, [60, 63, 65, 68]], Es = [39, [61, 65, 68, 70]], E7 = [39, [61, 63, 67, 70]], Db = [37, [60, 63, 65, 68]], Dbm = [37, [59, 61, 64, 68]], EbDb = [37, [58, 63, 67, 70]], Cm = [36, [58, 62, 63, 67]], EbG = [43, [58, 61, 63, 67]], Fb = [40, [59, 63, 64, 68]];
const A = [AbC, Bbm, Fm, Es, Db, Fm, Bbm, E7], A2 = [AbC, Bbm, Fm, Es, Db, EbDb, Dbm, Es], B = [Db, EbG, Cm, Fm, Db, EbG, Fb, Es];

// A score is filled in by beat, then handed to the desk a bar at a time.
const score = (bars, beats) => { const plan = Array.from({ length: bars }, () => []); return { at: (q, fn) => { const k = Math.floor(q / beats + 1e-6); if (k >= 0 && k < bars) plan[k].push([q - k * beats, fn]); }, write: (d, k, t) => { for (const [q, fn] of plan[k]) fn(d, t + q * d.b); } }; };
const viol = (d, t, n, s, g = .12, pan = .2, o = {}) => d.hit('viol', t, g, { n, d: s * .98, at: Math.min(.14, s * .3), re: Math.min(.22, s * .4), loop: 1, lp: 2300, pan, rv: .5, ...o });

// "late": 70 bars of three at 84, which is 150 seconds. Bars 0 lamps on, 6 piano, 14 violin joins, 22 the other
// tune, 30 listening, 34 a car outside, 38 everyone, 54 the other tune, 62 the tune again, from upstairs.
const late = () => {
  const { at, write } = score(70, 3), R = rng(41);
  const play = (bar, notes, fn) => { for (const [q, n, l] of notes) at(bar * 3 + q, (d, t) => fn(d, t, n, l * d.b, q)); };
  const piano = (d, t, n, g = .3, o = {}) => d.hit('parlour', t + R() * .014, g * (.9 + .2 * R()), { n, pan: -.12, rv: .3, ...o });
  // One, and then two smaller steps that lean into each other. On a waiting bar the last step is left out.
  const sway = (bar, chords, g = 1) => chords.forEach(([root, hand], c) => { const T = (bar + c) * 3, waits = c % 4 === 3; at(T, (d, t) => d.hit('upright', t, .27 * g, { n: root + (root < 36 ? 12 : 0), d: 2.4 * d.b, re: .4, rv: .15 })); if (!waits && c & 1) at(T + 2.5, (d, t) => d.hit('upright', t, .13 * g, { n: root + (root < 36 ? 19 : 7), d: .4 * d.b, re: .1 }));
    for (const q of waits ? [1.04] : [1.04, 2.08]) at(T + q, (d, t) => hand.forEach((n, i) => piano(d, t + i * .011, n, .075 * g * (q > 2 ? .8 : 1), { pan: -.3 + i * .15, d: 1.1 * d.b, re: .3 }))); });
  const lamps = (bar, chords, g = .045) => chords.forEach(([, hand], c) => at((bar + c) * 3, (d, t) => d.pad('lamp', t, 3.7 * d.b, hand, g, { lp: 1400 })));
  const glints = (bar, chords, g = .1) => chords.forEach(([, hand], c) => { if (c % 4 !== 3) [[.5, 2], [1.5, 3], [2.5, 1]].forEach(([q, i]) => at((bar + c) * 3 + q, (d, t) => d.hit('motor', t, g, { n: hand[i] + 12, pan: .55 - q * .15, rv: .5, dl: .15 }))); });
  // The clock on the mantelpiece. Now and then it loses the thread, and then picks it up as if nothing happened.
  const FORGETS = [[33, 37], [62, 65], [95, 101], [102, 113.5], [146, 149], [171, 176], [199, 206]];
  for (let q = 0; q < 210; q++) if (!FORGETS.some(([a, b]) => q >= a && q < b)) at(q, (d, t) => d.hit('mantel', t, q & 1 ? .075 : .1, { n: q & 1 ? 57 : 60, pan: -.7, rv: .12 }));

  const ON = [Db, Es, Db, Es, Bbm, E7]; lamps(0, ON, .05); sway(2, ON.slice(2), .8); play(0, [[2, 75, 1], [8, 75, 1], [9, 77, 2], [15, 73, 1], [16, 72, 1], [17, 70, 1]], (d, t, n) => d.hit('motor', t, .13, { n, pan: .3, rv: .6, dl: .2 }));
  sway(6, [...A, ...A2]); lamps(6, [...A, ...A2], .032); play(6, [...ASK, ...AGAIN], (d, t, n, s, q) => { piano(d, t, n, .33); if (q >= 24) viol(d, t, n - 12, s, .1); }); glints(14, A2, .05);
  sway(22, B); lamps(22, B, .05); glints(22, B, .085); play(22, LAMP, (d, t, n, s) => { viol(d, t, n, s, .13); piano(d, t, n - 12, .12); });
  // Listening. Was that something?
  const EAR = [Db, Es, Dbm, Es]; lamps(30, EAR, .05); sway(30, EAR.slice(0, 2), .7); play(30, [[0, 72, 1], [1, 73, 1], [2, 75, 1], [3, 79, 2.5], [6, 76, 1], [7, 75, 1], [8, 73, 1], [9, 67, 2]], (d, t, n) => piano(d, t, n, .24));
  // Bar 34, 72.857 seconds in: lights cross the ceiling. The band stops, the telephone rings twice, and nobody comes.
  at(102, (d, t) => { for (const [s, g, l, from, to, p] of [[0, .16, 2.6, 60, 60, -.8], [1.5, .16, 3.4, 60, 55, .8]]) d.hit('tyres', t + s, g, { n: from, to, d: l, at: s ? .9 : 1.9, re: s ? 2.4 : .7, loop: 1, lp: 900, cut2: s ? 350 : 1500, pan: p, rv: .3 }); d.hit('engine', t + .3, .05, { n: 36, to: 34, d: 4, at: 1.8, re: 2, loop: 1, lp: 420, rv: .3 }); for (const s of [3.643, 6.143]) d.hit('ring', t + s, .095, { pan: .65, rv: .9, lp: 2600 }); });
  sway(38, [...A, ...A2], 1.05); lamps(38, [...A, ...A2], .05); glints(38, [...A, ...A2], .07); play(38, [...ASK, ...AGAIN], (d, t, n, s, q) => { piano(d, t, n, .27); viol(d, t, n, s, .1); if (q >= 24) viol(d, t, n - 12, s, .08, -.4); });
  sway(54, B, .95); lamps(54, B, .06); glints(54, B, .09); play(54, LAMP, (d, t, n, s) => { viol(d, t, n, s, .13); viol(d, t, n - 12, s, .07, -.4); d.hit('motor', t, .1, { n, pan: .4, rv: .5 }); });
  // The same tune through a ceiling: flat, a little behind, and it stops before the end.
  lamps(62, A, .055); sway(62, A.slice(0, 4), .7); play(62, ASK.filter(e => e[0] < 18), (d, t, n) => d.hit('parlour', t + .09 * d.b + R() * .05, .3, { n: n - .28, lp: 750, pan: .5, rv: .9 })); play(68, [[0, 73, 1], [1, 72, 1], [2, 70, 1], [3, 67, 2]], (d, t, n) => d.hit('motor', t, .12, { n, pan: .3, rv: .6, dl: .2 }));
  return record({ bpm: 84, bars: 70, beats: 3, seed: 14, echo: 1.5, feed: .28, room: .34, loud: .11, kit: ['parlour', 'viol', 'upright', 'motor', 'mantel', 'tyres', 'engine', 'ring', 'lamp'] }, write);
};

// "home": once, 58 seconds. Beats here are seconds. The tune comes in at 22, at the same tempo as "late".
const home = () => {
  const { at, write } = score(29, 2), R = rng(6), s = 60 / 84, when = q => 22 + q * s;
  // Rain, in overlapping lengths, thinning out from the moment the door is shut and gone by 55.
  for (let q = 0; q < 54; q += 2) { const g = q < 18 ? 1 : q < 40 ? .4 : .4 * Math.max(0, (54 - q) / 14); at(q, (d, t) => { for (const p of [-.7, .7]) d.hit('rain', t, .2 * g, { d: q ? 4 : 3.9, at: q ? 2 : 1, re: 1.95, loop: 1, off: R() * 2.9, hp: 350, lp: q < 18 ? 5200 : 2600, pan: p }); }); }
  // The car slows, and this one stops.
  at(2.4, (d, t) => { d.hit('tyres', t, .2, { n: 62, to: 52, d: 5.5, at: 3, re: 1.6, loop: 1, lp: 700, cut2: 900, pan: -.4, rv: .15 }); d.hit('engine', t + .6, .13, { n: 40, to: 31, d: 5, at: 2.6, re: .5, loop: 1, lp: 500, pan: -.3, rv: .1 }); d.hit('engine', t + 5.3, .09, { n: 31, d: 1.6, at: .2, re: .25, loop: 1, lp: 380, pan: -.2, rv: .1 }); }); at(10.6, (d, t) => d.hit('shoe', t, .3, { n: 53, lp: 900, pan: -.2, rv: .5 }));
  [13.9, 14.5, 15.1, 15.68, 16.2].forEach((T, i) => at(T, (d, t) => d.hit('shoe', t, .16 + i * .035, { n: 60 + (i & 1), lp: 1300 + i * 400, pan: -.3 + i * .06, rv: .3 }))); at(16.8, (d, t) => d.hit('key', t, .24, { pan: 0, rv: .25 })); at(17.7, (d, t) => d.hit('door', t, .3, { pan: 0, rv: .35 }));
  // The last bar of the question, as it has always been. And then, for once, the next note.
  const piano = (T, n, g = .3, o = {}) => at(T, (d, t) => d.hit('parlour', t + R() * .012, g, { n, pan: -.1, rv: .4, ...o })); for (const [T, n] of [[19.1, 73], [19.8, 72], [20.5, 70], [21.2, 67]]) piano(T, n, .24);
  const CH = [[32, [56, 60, 63, 68]], [36, [56, 60, 63, 68]], [37, [56, 61, 65, 68]], [41, [56, 60, 63, 65]], [37, [56, 60, 65, 68]], [39, [58, 61, 63, 67]], [39, [60, 63, 68, 72]], [37, [61, 65, 68, 72]], [39, [58, 61, 65, 67]], [32, [56, 60, 63, 68, 72]]];
  const TUNE = [[0, 68, 3], [3, 75, 2], [5, 72, 1], [6, 73, 1.5], [7.5, 72, .5], [8, 70, 1], [9, 72, 2], [11, 68, 1], [12, 72, 1], [13, 75, 1], [14, 77, 1], [15, 79, 2], [17, 77, 1], [18, 80, 3], [21, 84, 1.5], [22.5, 82, .5], [23, 80, 1], [24, 79, 1], [25, 77, 1], [26, 75, 1], [27, 80, 4]];
  CH.forEach(([root, hand], c) => { const u = Math.min(1, c / 7), long = c === 9; at(when(c * 3), (d, t) => { d.hit('upright', t, .2 + u * .12, { n: root + (root < 33 ? 12 : 0), rv: .2 }); if (c > 5) d.hit('upright', t, .14, { n: root + 12, rv: .2 }); d.pad('lamp', t, (long ? 6.5 : 3.7) * s, hand, .035 + u * .04, { lp: 1200 + u * 1400, ...(long ? { at: .2, re: 3 } : {}) }); if (c > 3) d.pad('viol', t, (long ? 5.5 : 3.5) * s, hand.slice(0, 4), .012 + u * .03, { lp: 1900, at: .4, re: long ? 2.6 : .7 }); }); if (!long) for (const q of [1.03, 2.05]) hand.forEach((n, i) => piano(when(c * 3 + q) + i * .011, n, .07 + u * .035, { pan: -.3 + i * .15 })); if (c > 2 && !long) [[.5, 2], [1.5, 3], [2.5, 1]].forEach(([q, i]) => at(when(c * 3 + q), (d, t) => d.hit('motor', t, .05 + u * .05, { n: hand[i] + 12, pan: .5, rv: .5 }))); });
  for (const [q, n, l] of TUNE) { const u = Math.min(1, q / 21); piano(when(q), n, .32 + u * .06); if (q >= 17) piano(when(q), n - 12, .2); if (q >= 5) at(when(q), (d, t) => { viol(d, t, n, l * s, .07 + u * .09, .25, { lp: 2600 }); if (q >= 12) viol(d, t, n - 12, l * s, .05 + u * .07, -.4, { lp: 2200 }); }); }
  // The clock has remembered how.
  for (let q = 0; q < 30; q++) at(when(q), (d, t) => d.hit('mantel', t, (q & 1 ? .05 : .07) * (q > 24 ? .8 : 1), { n: q & 1 ? 57 : 60, pan: -.7, rv: .12 }));
  // One small voice, the whole tune over again as far as it needs to go, slowing down.
  for (const [T, n, g] of [[43.6, 75, 1], [45.05, 72, .9], [45.8, 73, .95], [46.9, 72, .8], [47.3, 70, .85], [48.1, 72, .95], [49.7, 73, .85], [50.55, 72, .8], [51.4, 70, .8], [52.3, 67, .9], [54, 68, 1]]) at(T, (d, t) => d.hit('tine', t, .2 * g, { n: n + 12, pan: .1, rv: .6 })); at(54, (d, t) => d.hit('tine', t, .09, { n: 68, pan: -.1, rv: .7 }));
  return record({ bpm: 60, bars: 29, beats: 2, seed: 2, echo: 1, feed: .25, room: .38, loud: .095, once: true, kit: ['parlour', 'viol', 'upright', 'motor', 'tine', 'mantel', 'rain', 'tyres', 'engine', 'shoe', 'key', 'door', 'lamp'] }, write);
};

export const PIECES = { late: { make: late, loop: true }, home: { make: home, loop: false } };
