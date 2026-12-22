// The room, and whatever comes out of the television's one small speaker. Everything but the songs is made here.
import { clamp, rng, TAU } from './math.js';
const SR = 22050, MENU = { src: new URL('../music/menu.mp3', import.meta.url).href, from: .5, to: 75.5 };
export class Sound {
  constructor() { this.want = null; this.tapes = new Map(); }
  start() {
    if (this.cx) { if (!this.off) this.cx.resume(); return; } const cx = this.cx = new (window.AudioContext || window.webkitAudioContext)(); this.out = cx.createGain(); const comp = cx.createDynamicsCompressor(); comp.threshold.value = -16; this.out.connect(comp).connect(cx.destination); this.out.gain.value = 0; this.out.gain.setTargetAtTime(1, cx.currentTime, .4);
    // The television: narrow, boxy, and over there.
    const pan = this.pan = cx.createPanner(); pan.panningModel = 'HRTF'; pan.refDistance = 1.6; pan.rolloffFactor = .8; this.place(pan, [.53, .73, -1.7]); this.tv = cx.createBiquadFilter(); this.tv.type = 'bandpass'; this.tv.frequency.value = 1050; this.tv.Q.value = .45; this.tv.connect(pan).connect(this.out);
    const noise = this.buf(2, (t, R) => R() * 2 - 1); this.noise = noise; const loop = (b, to, vol, type, f, q = .7) => { const s = cx.createBufferSource(), g = cx.createGain(), l = cx.createBiquadFilter(); s.buffer = b; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; g.gain.value = vol; s.connect(l).connect(g).connect(to); s.start(); return g; };
    this.hiss = loop(noise, this.tv, 0, 'highpass', 500); loop(this.buf(1, t => Math.sin(TAU * 60 * t) * .6 + Math.sin(TAU * 120 * t) * .4 + Math.sin(TAU * 180 * t) * .2), pan, .035, 'lowpass', 400);
    const win = cx.createPanner(); win.panningModel = 'HRTF'; win.refDistance = 2; this.place(win, [-1.6, 1.6, -3.1]); win.connect(this.out); loop(noise, win, .06, 'lowpass', 900); loop(this.buf(3, (t, R) => R() > .9985 ? (R() * 2 - 1) : 0), win, .5, 'bandpass', 2400, 1.2);
    this.song = cx.createGain(); this.song.gain.value = 1; this.song.connect(this.out); this.roll(MENU).then(g => g?.connect(this.song)).catch(console.warn); if (this.want) this.show(this.want);
  }
  place(p, [x, y, z]) { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); }
  hear(p, f, u) { const l = this.cx?.listener; if (!l) return; if (l.positionX) { const t = this.cx.currentTime; [['positionX', p[0]], ['positionY', p[1]], ['positionZ', p[2]], ['forwardX', f[0]], ['forwardY', f[1]], ['forwardZ', f[2]], ['upX', u[0]], ['upY', u[1]], ['upZ', u[2]]].forEach(([k, v]) => l[k].setTargetAtTime(v, t, .02)); } else { l.setPosition(...p); l.setOrientation(...f, ...u); } }
  buf(sec, fn) { const n = Math.round(sec * SR), b = this.cx.createBuffer(1, n, SR), d = b.getChannelData(0), R = rng(n); for (let i = 0; i < n; i++) d[i] = Math.round(clamp(fn(i / SR, R), -1, 1) * 100) / 100; return b; }
  async roll({ src, from, to }) { const r = await fetch(src); if (!r.ok) throw Error(src + ' ' + r.status); const b = await this.cx.decodeAudioData(await r.arrayBuffer()), s = this.cx.createBufferSource(), g = this.cx.createGain(); s.buffer = b; s.loop = true; s.loopStart = from; s.loopEnd = to ?? b.duration - .5; s.connect(g); s.start(0, from); return g; }
  // Which channel the speaker is on. Its song keeps running while you are elsewhere, as a broadcast does.
  show(ch) {
    this.want = ch; if (!this.cx) return; const t = this.cx.currentTime; for (const [id, g] of this.tapes) g.gain?.setTargetAtTime(id === ch.id ? 3 : 0, t, .06); this.song.gain.setTargetAtTime(ch.song ? .3 : 1, t, .6);
    if (ch.song && !this.tapes.has(ch.id)) { this.tapes.set(ch.id, {}); this.roll({ src: ch.song, from: .5 }).then(g => { g.gain.value = 0; g.connect(this.tv); this.tapes.set(ch.id, g); if (this.want) this.show(this.want); }).catch(e => console.warn(e)); }
  }
  fuzz(v) { if (this.cx) this.hiss.gain.setTargetAtTime(v * .4, this.cx.currentTime, .015); }
  hit(sec, vol, fn, to) { if (!this.cx) return; const s = this.cx.createBufferSource(), g = this.cx.createGain(); s.buffer = this.buf(sec, fn); g.gain.value = vol; s.connect(g).connect(to || this.pan); s.start(); }
  clunk() { this.hit(.14, .9, (t, R) => (R() * 2 - 1) * Math.exp(-t * 130) + Math.sin(TAU * 170 * t) * Math.exp(-t * 45) * .7 + (t > .045 ? (R() * 2 - 1) * Math.exp(-(t - .045) * 190) * .6 : 0)); }
  press() { this.hit(.06, .35, (t, R) => (R() * 2 - 1) * Math.exp(-t * 260), this.out); }
  chime() { const f = [523, 659, 784, 880][Math.random() * 4 | 0]; this.hit(1.4, .22, t => (Math.sin(TAU * f * t) + Math.sin(TAU * f * 2.76 * t) * .35 * Math.exp(-t * 9) + Math.sin(TAU * f * 1.006 * t) * .5) * Math.exp(-t * 4) * .5, this.out); } // a music box, one tooth of it
  thump() { this.hit(1.1, .8, (t, R) => Math.sin(TAU * (62 - 14 * t) * t) * Math.exp(-t * 5) * .8 + Math.sin(TAU * 2900 * t * (1 + t * .4)) * Math.exp(-t * 7) * .07 + (R() * 2 - 1) * Math.exp(-t * 26) * .4); }
  hush() { this.off = true; const cx = this.cx; if (!cx) return; this.out.gain.setTargetAtTime(0, cx.currentTime, .08); setTimeout(() => { if (this.off) cx.suspend(); }, 400); }
  wake() { this.off = false; const cx = this.cx; if (!cx) return; cx.resume(); this.out.gain.setTargetAtTime(1, cx.currentTime, .3); }
}
