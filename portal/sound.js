// Wind, soft bells and now and then the whale. From your room it is muffled, as if through a doorway.
let ctx, tone, out, nextBell = 0, nextCall = 9;

export function startSound() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 300;
      out = ctx.createGain(); out.gain.value = 0; tone.connect(out).connect(ctx.destination);
      const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0, v = 0; i < len; i++) { v = v * .98 + (Math.random() * 2 - 1) * .02; d[i] = v * 5 * Math.min(1, i / 4000, (len - i) / 4000); }
      const wind = ctx.createBufferSource(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
      wind.buffer = buf; wind.loop = true; g.gain.value = .16; lfo.frequency.value = .09; depth.gain.value = .07;
      lfo.connect(depth).connect(g.gain); wind.connect(g).connect(tone); wind.start(); lfo.start();
    }
    ctx.resume();
  } catch (e) { console.warn('No sound:', e); }
}

function note(f, f2, len, vol, type = 'sine') {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.6, len * .1)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(tone); o.start(t); o.stop(t + len);
}

export function sound(t, on, inside, distance) {
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  out.gain.setTargetAtTime(!on ? 0 : inside ? .8 : .55 / (1 + distance), now, .15);
  tone.frequency.setTargetAtTime(inside ? 9000 : 650, now, .12);
  if (t > nextBell) { nextBell = t + 1.2 + Math.random() * 3; const f = [392, 440, 523.25, 587.33, 659.25, 783.99][Math.random() * 6 | 0]; note(f, f * .999, 3.5, .07); note(f * 2.01, f * 2, 1.6, .02); }
  if (t > nextCall) { nextCall = t + 18 + Math.random() * 14; note(95, 185, 3.4, .16, 'triangle'); }
}
export const quiet = () => ctx?.suspend();
export const soundState = () => ctx?.state ?? 'not started';
