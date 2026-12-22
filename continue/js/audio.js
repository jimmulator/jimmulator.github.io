// Sound. Two baked songs (see music/), and everything else made from sums when the game starts.
import { clamp, rng, TAU } from './math.js';
const SR = 22050, sin = Math.sin, PHRASE = 24 / 7;                         // a phrase is two bars at 140 beats a minute: one turn of the fight
// The chord each phrase of the battle song lands on. It hangs in the air for as long as time is stopped.
const HOLD = [[38, 57, 62, 64, 66, 69], [47, 59, 62, 66, 69], [43, 59, 62, 67, 71], [35, 57, 59, 63, 66], [40, 55, 59, 62, 66], [40, 56, 59, 64, 71], [36, 59, 62, 64, 67], [35, 57, 60, 63, 66]], END = [40, 56, 59, 64, 68, 71];
const VOICE = { odile: [178, .5, 1], bram: [104, .25, .8], wick: [318, .5, 1.25] };
export class Sound {
  constructor() { this.songs = {}; this.want = null; }
  start() {
    if (this.cx) { if (this.cx.state !== 'running') this.cx.resume().catch(() => {}); return; } const cx = this.cx = new (window.AudioContext || window.webkitAudioContext)(); cx.resume().catch(() => {});
    const c = cx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; this.out = cx.createGain(); this.out.connect(c).connect(cx.destination); this.mus = cx.createGain(); this.mus.gain.value = .62; this.mus.connect(this.out);
    const sr = cx.sampleRate, ir = cx.createBuffer(2, sr * 1.3 | 0, sr), R = rng(8); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * Math.exp(-i / sr * 4.5); } this.verb = cx.createConvolver(); this.verb.buffer = ir; const w = cx.createGain(); w.gain.value = .22; this.verb.connect(w).connect(this.out);
    this.sfx = this.make(); for (const n of ['fight', 'town']) this.fetch(n).then(() => { const f = this.want; if (f && f.name === n && this.cx === cx) f.go(); }).catch(e => console.warn('music', n, e));
  }
  async fetch(n) { const r = await fetch(new URL(`../music/${n}.mp3`, import.meta.url)); if (!r.ok) throw Error(r.status); this.songs[n] = await this.cx.decodeAudioData(await r.arrayBuffer()); }
  stop() { this.cx?.close().catch(() => {}); this.cx = null; this.songs = {}; this.now = this.pad = this.want = null; }
  hush(on) { if (this.cx) (on ? this.cx.suspend() : this.cx.resume()).catch(() => {}); }
  quiet(sec = .08) { const k = this.now; if (k && this.cx) { k.g.gain.setTargetAtTime(0, this.cx.currentTime, sec); k.s.stop(this.cx.currentTime + sec * 6); } this.now = null; }
  play(name, from, len, loop, vol = 1) { const cx = this.cx, b = this.songs[name]; if (!cx || !b) return; this.quiet(loop ? .5 : .02); const s = cx.createBufferSource(), g = cx.createGain(); s.buffer = b; s.connect(g).connect(this.mus); g.gain.value = vol; if (loop) { s.loop = true; s.loopStart = .5; s.loopEnd = .5 + loop; } s.start(cx.currentTime + .01, from, loop ? undefined : len); this.now = { s, g }; }
  town() { this.want = { name: 'town', go: () => this.play('town', .5, 0, 60) }; this.letGo(); this.want.go(); }
  // Turn n of the fight: its phrase, then nothing but the chord it ended on.
  turn(n, late = 0) { this.want = null; this.letGo(); this.play('fight', .5 + n % 8 * PHRASE + late, PHRASE - late); }
  hold(n) { this.want = null; this.chord(HOLD[n % 8], .055); }
  whole() { this.want = null; this.letGo(); this.play('fight', .5, 8 * PHRASE - .05); if (this.cx) { const at = this.cx.currentTime + 8 * PHRASE; this.last = setTimeout(() => this.chord(END, .07, 5), (at - this.cx.currentTime) * 1000); } }
  chord(notes, vol, dies) { const cx = this.cx; if (!cx) return; this.letGo(); const t = cx.currentTime, g = cx.createGain(), f = cx.createBiquadFilter(), lfo = cx.createOscillator(), lg = cx.createGain(); f.type = 'lowpass'; f.frequency.value = 900; lfo.frequency.value = .13; lg.gain.value = 420; lfo.connect(lg).connect(f.frequency); g.gain.value = 0; g.gain.setTargetAtTime(1, t, dies ? .05 : .5); if (dies) g.gain.setTargetAtTime(0, t + 1, dies / 3); const os = [lfo]; notes.forEach((m, i) => { for (const d of [-5, 6]) { const o = cx.createOscillator(), v = cx.createGain(); o.type = i ? 'sawtooth' : 'triangle'; o.frequency.value = 440 * 2 ** ((m - 69) / 12); o.detune.value = d; v.gain.value = vol * (i ? .5 : 1.3); o.connect(v).connect(f); os.push(o); } }); f.connect(g); g.connect(this.out); g.connect(this.verb); os.forEach(o => o.start(t)); this.pad = { g, os }; }
  letGo() { clearTimeout(this.last); const p = this.pad; if (!p || !this.cx) return; const t = this.cx.currentTime; p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(0, t, .06); p.os.forEach(o => o.stop(t + .5)); this.pad = null; }
  buf(sec, fn) { const n = Math.round(sec * SR), b = this.cx.createBuffer(1, n, SR), d = b.getChannelData(0), R = rng(n + 3); for (let i = 0; i < n; i++) d[i] = clamp(fn(i / SR, R), -1, 1); return b; }
  make() {
    let a = 0, ph = 0; const B = (s, f) => { a = ph = 0; return this.buf(s, f); }, W = R => R() * 2 - 1, lp = (v, k) => a += (v - a) * k, e = (t, k) => Math.exp(-t * k), sw = (f, k = 1) => { ph += f / SR; return k === 1 ? sin(TAU * ph) : (ph % 1 < k ? .6 : -.6); }, bell = (t, f, k) => (sin(TAU * f * t) + .4 * sin(TAU * f * 3.01 * t) * e(t, k * 2)) * e(t, k) * Math.min(1, t * 500);
    return {
      move: B(.05, t => sw(880, .5) * e(t, 60) * .5), ok: B(.16, t => sw(t < .05 ? 660 : 990, .5) * e(t, 18) * .5), take: B(.12, t => bell(t, 1170, 30) * .5), tick: B(.02, (t, R) => W(R) * e(t, 260) * .5), set: B(.12, t => bell(t, 780, 34) * .5), back: B(.16, t => sw(500 - t * 1600, .5) * e(t, 20) * .4),
      freeze: B(1.5, (t, R) => sin(TAU * (90 * t - 24 * t * t)) * e(t, 3) * .8 + bell(t, 1864, 5) * .2 + W(R) * e(t, 40) * .4), thaw: B(.5, (t, R) => lp(W(R), .1 + t * .8) * Math.min(1, t * 5) * (1 - t * 2) * 1.2 + sw(80 + t * 500) * t * .7),
      shoot: B(.25, (t, R) => (W(R) - lp(W(R), .4)) * e(t, 16) * .5 + sw(700 - t * 1600) * e(t, 22) * .3), fire: B(.8, (t, R) => lp(W(R), .16) * sin(Math.PI * Math.min(1, t / .8)) * 1.6), throw: B(.22, (t, R) => (W(R) - lp(W(R), .25)) * sin(Math.PI * t / .22) * .5), spark: B(.6, (t, R) => sw(900 + 500 * sin(t * 60), .3) * e(t, 6) * .3 + bell(t, 1318, 7) * .3), swing: B(.3, (t, R) => lp(W(R), .1 + t * 1.6) * sin(Math.PI * t / .3) * 1.1),
      hit: B(.35, (t, R) => lp(W(R), .35) * e(t, 15) * 1.2 + sin(TAU * (150 * t - 140 * t * t)) * e(t, 11) * .8), back2: B(.7, (t, R) => lp(W(R), .5) * e(t, 14) + sin(TAU * (190 * t - 120 * t * t)) * e(t, 7) * .7 + bell(t, 1568, 6) * .3), ow: B(.4, (t, R) => sw(330 - t * 420, .4) * e(t, 7) * .4 + lp(W(R), .2) * e(t, 18)), bounce: B(.6, (t, R) => bell(t, 1046, 6) * .5 + bell(t, 1575, 8) * .3 + W(R) * e(t, 70) * .5), thud: B(.25, (t, R) => lp(W(R), .12) * e(t, 20) * 2),
      heal: B(1.2, t => [659, 831, 988, 1319].reduce((s, f, i) => t > i * .09 ? s + bell(t - i * .09, f, 4) * .2 : s, 0)), fall: B(1.1, (t, R) => lp(W(R), .3) * e(t, 5) * (.5 + .5 * sin(t * 90)) + (t > .5 ? lp(W(R), .1) * e(t - .5, 12) * 2 : 0)), land: B(.3, (t, R) => sin(TAU * (70 * t - 50 * t * t)) * e(t, 12) + lp(W(R), .1) * e(t, 20)), roar: B(1.1, (t, R) => (sw(78 + 26 * sin(t * 21) - t * 20, .35) * .5 + lp(W(R), .25) * .9) * sin(Math.PI * Math.min(1, t / 1.1)) * .7), clash: B(.4, (t, R) => bell(t, 2093, 10) * .4 + W(R) * e(t, 40) * .5), count: B(.5, t => bell(t, 392, 7) * .7), step: B(.06, (t, R) => lp(W(R), .3) * e(t, 70)),
      ...Object.fromEntries(Object.entries(VOICE).map(([k, [f, d, v]]) => ['say_' + k, B(.075, t => { ph += f * (1 + .15 * sin(t * 80)) / SR; return (ph % 1 < d ? .5 : -.5) * sin(Math.PI * t / .075) * .5 * v; })])),
    };
  }
  one(name, vol = .5, rate = 1, pan = 0) { if (!this.sfx?.[name] || !this.cx) return; const cx = this.cx, s = cx.createBufferSource(), g = cx.createGain(), p = cx.createStereoPanner(); s.buffer = this.sfx[name]; s.playbackRate.value = rate; g.gain.value = vol; p.pan.value = clamp(pan, -.9, .9); s.connect(g).connect(p); p.connect(this.out); p.connect(this.verb); s.start(); }
  // Each hero mumbles in their own pitch, one blip every other letter.
  say(who, ch) { const c = ch.toLowerCase().charCodeAt(0); if (VOICE[who] && c > 96 && c < 123) this.one('say_' + who, .26, 1 + ((c * 7) % 13 - 6) * .025); }
}
