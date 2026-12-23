// All the noises, made on the spot: hammers, tiny shouts, splashes, a bell, birds by day and crickets by night.
let ctx, out, hiss, quietUntil = 0;
export function startSound() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ctx.resume();
  } catch (e) { console.warn('No sound:', e); }
}
export const quiet = () => ctx?.suspend();
export const soundState = () => ctx?.state ?? 'not started';
const on = () => ctx?.state === 'running';

function tone(f, f2, len, vol, type = 'sine', wait = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + wait;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.02, len * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
function noise(f, f2, len, vol, type = 'bandpass', wait = 0) {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + wait;
  s.buffer = hiss; s.loop = true; b.type = type; b.Q.value = 1; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len);
}
const r = (a, b) => a + Math.random() * (b - a);
export const noises = {
  build() { if (ctx.currentTime < quietUntil) return; quietUntil = ctx.currentTime + .35; for (let i = 0; i < 3; i++) tone(r(900, 1200), 500, .05, .07, 'square', i * .11); },
  poke() { tone(170, 60, .16, .5); noise(500, 120, .1, .15); },
  shout(n = 4) { for (let i = 0; i < n; i++) { const f = r(620, 1150); tone(f, f * r(1.15, 1.6), r(.09, .2), .05, 'triangle', r(0, .5)); } },
  cheer() { for (let i = 0; i < 9; i++) { const f = r(500, 900); tone(f, f * 1.5, .22, .035, 'triangle', r(0, .4)); } },
  crash() { noise(900, 90, .8, .45, 'lowpass'); tone(90, 35, .5, .4); for (let i = 0; i < 5; i++) noise(r(400, 1600), 200, .07, .2, 'bandpass', r(.05, .5)); },
  splash() { noise(1800, 500, .35, .3); for (let i = 0; i < 4; i++) tone(r(500, 900), r(1000, 1600), .06, .06, 'sine', .08 + i * .06); },
  rumble() { noise(140, 50, 2.6, .9, 'lowpass'); tone(55, 28, 2.2, .4); },
  rain() { noise(5200, 4200, 5, .07); },
  whee() { tone(500, 1500, .5, .06, 'triangle'); },
  age() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .7, .08, 'triangle', i * .11)); },
  bell() { for (const k of [1, 2.76, 5.4]) tone(620 * k, 618 * k, 1.8 / k, .06 / k); },
  launch() { noise(200, 2200, 4.5, .5, 'lowpass'); },
  bird() { const f = r(2300, 3300); for (let i = 0; i < 3; i++) tone(f, f * r(.8, 1.25), .07, .018, 'sine', i * .1); },
  cricket() { for (let i = 0; i < 4; i++) tone(4300, 4250, .03, .012, 'square', i * .05); },
};
for (const k in noises) { const f = noises[k]; noises[k] = (...a) => { if (on()) try { f(...a); } catch {} }; }
