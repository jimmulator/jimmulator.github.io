// Sound: two baked pieces of music, and everything else made from sums as it is needed.
import { clamp, rng, TAU, smooth } from './math.js';
const SR = 22050, sin = Math.sin;
const SONGS = { asleep: { from: .5, to: 154.1, loop: true }, letter: { from: 0, loop: false } };
export class Sound {
  constructor() { this.mus = .7; this.made = {}; this.want = null; }
  async start() {
    if (this.cx) { if (this.cx.state !== 'running') this.cx.resume().catch(() => {}); return; } const cx = this.cx = new (window.AudioContext || window.webkitAudioContext)(); cx.resume().catch(() => {}); const comp = cx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4; this.out = cx.createGain(); this.out.connect(comp).connect(cx.destination); this.mg = cx.createGain(); this.mg.gain.value = this.mus; this.mg.connect(this.out);
    const ir = cx.createBuffer(2, cx.sampleRate * 1.6 | 0, cx.sampleRate), R = rng(5); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * Math.exp(-i / cx.sampleRate * 3.6); } this.verb = cx.createConvolver(); this.verb.buffer = ir; const w = cx.createGain(); w.gain.value = .3; this.verb.connect(w).connect(this.out); this.sfx = this.make(); if (this.want) this.play(this.want);
    this.air = this.one('air', .0, 1, true); // the sleeper, breathing underneath everything
  }
  stop() { this.cx?.close().catch(() => {}); this.cx = null; this.tape = null; this.sfx = null; this.cur = null; }
  hush(on) { if (this.cx) (on ? this.cx.suspend() : this.cx.resume()).catch(() => {}); }
  buf(sec, fn) { const n = Math.round(sec * SR), b = this.cx.createBuffer(1, n, SR), d = b.getChannelData(0), R = rng(n + 7); for (let i = 0; i < n; i++) d[i] = clamp(fn(i / SR, R), -1, 1); return b; }
  make() {
    let a = 0, ph = 0; const B = (s, f) => { a = ph = 0; return this.buf(s, f); }, W = R => R() * 2 - 1, lp = (v, k) => a += (v - a) * k, e = (t, k) => Math.exp(-t * k), bell = (t, f, k = 5) => (sin(TAU * f * t) + .5 * sin(TAU * f * 2.76 * t) * e(t, k) + .25 * sin(TAU * f * 5.4 * t) * e(t, k * 2)) * e(t, k) * Math.min(1, t * 400);
    return {
      step: B(.09, (t, R) => lp(W(R), .5) * e(t, 60) * .8), jump: B(.22, (t, R) => { ph += (320 + 900 * t) / SR; return sin(TAU * ph) * e(t, 12) * .35 + (W(R) - lp(W(R), .3)) * e(t, 25) * .25; }), land: B(.2, (t, R) => lp(W(R), .18) * e(t, 24) * 1.6), open: B(.3, (t, R) => lp(W(R), .6) * (sin(t * 90) * .3 + .7) * e(t, 11) * .7), snore: B(1.8, (t, R) => { ph += (54 + 10 * sin(t * 2)) / SR; const p = ph % 1; return (lp(W(R), .1) * 1.6 * (p < .5 ? 1 : .35) + sin(TAU * ph) * .25) * sin(Math.PI * t / 1.8) * .55; }),
      take: B(.16, t => bell(t, 520, 22) * .4), drag: B(.12, (t, R) => lp(W(R), .22) * sin(Math.PI * t / .12) * .7), snap: B(.5, (t, R) => W(R) * e(t, 90) * .6 + bell(t, 1240, 8) * .3), bell: B(3, t => bell(t, 262, 1.6) * .5 + bell(t, 392, 2) * .25), press: B(.3, (t, R) => sin(TAU * 90 * t) * e(t, 14) * .8 + lp(W(R), .3) * e(t, 40) * .5), release: B(.25, (t, R) => sin(TAU * 130 * t) * e(t, 18) * .5), bump: B(.4, (t, R) => { ph += (260 - 380 * t) / SR; return sin(TAU * ph) * e(t, 8) * .5 + lp(W(R), .3) * e(t, 20) * .5; }), fall: B(.9, t => { ph += (900 - 780 * t) / SR; return sin(TAU * ph) * .22 * sin(Math.PI * t / .9); }), post: B(.6, (t, R) => lp(W(R), .4) * e(t, 14) * .7 + bell(Math.max(0, t - .1), 330, 9) * (t > .1 ? .5 : 0)), pop: B(.25, t => { ph += (180 + 1500 * t) / SR; return sin(TAU * ph) * e(t, 14) * .6; }),
      letter: B(1.3, t => [784, 988, 1175, 1568].reduce((s, f, i) => t > i * .08 ? s + bell(t - i * .08, f, 5) * .2 : s, 0)), catch: B(1.1, t => [392, 523, 659, 784].reduce((s, f, i) => t > i * .06 ? s + bell(t - i * .06, f, 4) * .22 : s, 0)), hum: B(.7, t => { ph += (420 + 60 * sin(t * 9)) / SR; return sin(TAU * ph) * sin(Math.PI * t / .7) * .3; }), fear: B(.35, t => { ph += (760 + 200 * sin(t * 60)) / SR; return sin(TAU * ph) * e(t, 9) * .3; }), move: B(.05, t => sin(TAU * 700 * t) * e(t, 70) * .5), ok: B(.25, t => bell(t, 660, 14) * .5), light: B(2.4, t => [523, 659, 784, 1047, 1319].reduce((s, f, i) => t > i * .14 ? s + bell(t - i * .14, f, 2.4) * .16 : s, 0)),
      talk: B(.075, t => { ph += 330 / SR; return (sin(TAU * ph) + .4 * sin(TAU * ph * 2) + .3 * sin(TAU * ph * 3)) * sin(Math.PI * t / .075) * .3; }), air: B(7, (t, R) => { const inn = t < 3 ? sin(Math.PI * t / 3) : 0, o = t > 3.4 ? sin(Math.PI * (t - 3.4) / 3.6) : 0; return lp(W(R), .02 + .025 * inn) * (inn * 3 + o * 4.4); }),
    };
  }
  one(name, vol = .5, rate = 1, loop = false) { if (!this.sfx?.[name]) return null; const cx = this.cx, s = cx.createBufferSource(), g = cx.createGain(); s.buffer = this.sfx[name]; s.playbackRate.value = rate; s.loop = loop; g.gain.value = vol; s.connect(g); g.connect(this.out); if (!loop) g.connect(this.verb); s.start(); return g; }
  breath(v) { this.air?.gain.setTargetAtTime(v, this.cx.currentTime, 1.2); }
  async play(name) {
    this.want = name; if (!this.cx || this.cur === name) return; const cx = this.cx; let b = this.made[name]; if (!b) { try { const r = await fetch(new URL(`../music/${name}.mp3`, import.meta.url)); if (!r.ok) throw Error(r.status); b = this.made[name] = await cx.decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('music', name, e); return; } } if (this.want !== name || this.cx !== cx || this.cur === name) return;
    this.cur = name; const o = SONGS[name], t = cx.currentTime, s = cx.createBufferSource(), g = cx.createGain(), old = this.tape; if (old) { old.g.gain.setTargetAtTime(0, t, .6); old.s.stop(t + 4); } s.buffer = b; if (o.loop) { s.loop = true; s.loopStart = o.from; s.loopEnd = o.to; } g.gain.setValueAtTime(old ? 0 : 1, t); g.gain.setTargetAtTime(1, t, .3); s.connect(g).connect(this.mg); s.start(0, o.from); this.tape = { s, g, t, from: o.from, len: o.loop ? o.to - o.from : 1e9 };
  }
  // How far into the piece we are, in its own seconds.
  clock() { const k = this.tape; return k && this.cx ? k.from + (this.cx.currentTime - k.t) % k.len : 0; }
  fetchAhead(name) { if (this.cx && !this.made[name]) fetch(new URL(`../music/${name}.mp3`, import.meta.url)).then(r => r.arrayBuffer()).then(b => this.cx.decodeAudioData(b)).then(b => this.made[name] = b).catch(() => {}); }
  volume(v) { this.mus = v; this.mg?.gain.setTargetAtTime(v * 1.1, this.cx.currentTime, .1); }
}
