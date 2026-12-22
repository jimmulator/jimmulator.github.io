// The music for the Dead Air menu, written out as notes: a station that signed off years ago and is
// still playing something. Made the same way as the games' songs. After a change here, run
// `node bake.mjs` to make menu.mp3 again.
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
  organ: () => { const d = held([[1, .8], [2, .45], [3, .3], [4, .08], [6, .1], [8, .04]], .03, .02); return d.map((v, i) => v * (.86 + .14 * Math.sin(TAU * 5 * i / SR))); },
  steel: () => held([[1, 1], [2, .4], [3, .22], [4, .16], [5, .06], [6, .04]], .1, 0),
  glow: () => crowd((f, h) => 1 / h ** 1.7 / (1 + (f / 1300) ** 2), .0045, 31),
  nylon: () => string(1.8, .992, .22),
  valve: () => struck(2.8, [[1, .7, 1.3], [2.42, .14, 3], [3.01, .2, 3.4], [5.93, .05, 8]]),
  static: () => { let y = 0; return sample(3, (t, R) => { const x = R() * 2 - 1; y += (x - y) * .5; return y * .5 + (R() < .0009 ? x * 1.5 : 0); }); },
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
const score = bars => { const plan = Array.from({ length: bars }, () => []); return { at: (q, fn) => { const k = Math.floor(q / 4 + 1e-6); if (k >= 0 && k < bars) plan[k].push([q - k * 4, fn]); }, write: (d, k, t) => { for (const [q, fn] of plan[k]) fn(d, t + q * d.b); } }; };

// 20 bars at 64: 75 seconds. It stays inside C minor's notes, because the racer's own song comes out
// of the television over it, except for one chord with a flat sixth in it that nobody corrected.
// Everything drifts a little in pitch, as a tired tape does, and in the fourth phrase the tune drops out.
const Eb = [39, [58, 62, 65, 67]], Cm = [36, [58, 62, 63, 67]], Ab = [44, [55, 60, 63, 67]], Bs = [34, [56, 60, 63, 65]], Gm = [43, [58, 62, 65, 67]], Am6 = [44, [59, 63, 65, 68]], Fm = [41, [56, 60, 63, 67]];
const CHORDS = [Eb, Cm, Ab, Bs, Eb, Gm, Ab, Am6, Cm, Gm, Ab, Fm, Eb, Cm, Ab, Am6, Eb, Eb, Ab, Bs];
const FIRST = [[1, 79, 2], [3, 77, 1], [4, 75, 3], [9, 72, 1], [10, 75, 1], [11, 77, 1], [12, 77, 3], [17, 79, 2], [19, 82, 1], [20, 74, 3], [25, 72, 1], [26, 75, 1], [27, 79, 1], [28, 77, 2], [30, 75, 2], [49, 79, 2], [51, 77, 1], [52, 75, 2], [60.3, 71, 3]];
const SECOND = [[33, 75, 2], [35, 74, 1], [36, 70, 3], [41, 72, 1], [42, 75, 1], [43, 79, 1], [44, 80, 3]];
const menu = () => {
  const { at, write } = score(20), R = rng(219), off = a => (R() * 2 - 1) * a;
  // The set, left on. Its hiss is the only thing that never stops, so it is laid down in overlapping lengths.
  for (let q = 0; q < 80; q += 4) at(q, (d, t) => d.hit('static', t, .016, { d: 6 * d.b, at: 2 * d.b, re: 2 * d.b, loop: 1, off: R() * 2, hp: 900, lp: 3600, pan: off(.3) }));
  CHORDS.forEach(([root, hand], c) => { const T = c * 4, sag = c === 7 || c === 15 ? -.35 : c % 5 === 3 ? -.14 : off(.07);
    at(T, (d, t) => { hand.forEach((n, i) => d.hit('glow', t, .07, { n: n + off(.05), to: n + sag, d: 5.4 * d.b, at: 1.4 * d.b, re: 1.7 * d.b, loop: 1, off: R() * 2, lp: 1500, pan: (i - 1.5) * .45, rv: .6 })); d.hit('nylon', t, .3, { n: root + (root < 38 ? 12 : 0), rv: .4, lp: 900 }); });
    [[1, 0], [2, 2], [3, 1]].forEach(([q, i]) => { if (R() < .8) at(T + q + .02 + R() * .06, (d, t) => d.hit('nylon', t, .11, { n: hand[i] + off(.06), pan: (i - 1) * .5, rv: .5 })); }); });
  for (const [q, n, l] of FIRST) at(q + R() * .05, (d, t) => { d.hit('organ', t, .1, { n: n - 12 + off(.05), to: n - 12 + off(.1), d: l * d.b * .97, at: .06, re: .25, loop: 1, hp: 260, lp: 2100, pan: -.12, rv: .5, dl: .15 }); });
  for (const [q, n, l] of SECOND) at(q + R() * .05, (d, t) => { d.hit('steel', t, .12, { n: n - 12.7, to: n - 12, d: .22, at: .06, re: .05, loop: 1, lp: 1700, pan: .15, rv: .6 }); d.hit('steel', t + .18, .12, { n: n - 12, to: n - 12 + off(.12), d: l * d.b * .97, at: .04, re: .4, loop: 1, lp: 1700, pan: .15, rv: .6, dl: .15 }); });
  // The station's own call sign, four notes, sent out to whoever is left. Nobody answers, so it tries once more, lower.
  for (const [q, n, g] of [[65, 75, 1], [66, 70, .9], [67, 77, 1], [68.5, 72, .8], [73, 63, .5], [74, 58, .45], [75, 65, .5], [76.6, 60, .4], [14.5, 82, .3], [38.5, 74, .3], [57, 75, .3], [58, 70, .3]]) at(q, (d, t) => d.hit('valve', t, .16 * g, { n: n + off(.04), pan: .35, rv: .8, dl: .35 }));
  return record({ bpm: 64, bars: 20, seed: 4, echo: .75, feed: .35, room: .45, loud: .06, kit: ['organ', 'steel', 'glow', 'nylon', 'valve', 'static'] }, write);
};

export const PIECES = { menu: { make: menu, loop: true } };
