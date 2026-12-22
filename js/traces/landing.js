// Soft Landing, in the living room: a piece of that city's ground that has come loose, and something being set down very, very gently.
import { quat, TAU } from '../math.js';
import { def, hex, ramp, lit } from '../tex.js';
import { saved, ball } from '../traces.js';
export const channel = 'landing';
export const memory = () => ({ caught: saved('softlanding').caught || 0 });

def('sl_moss', (x, y, n, r) => ramp(['2c4a30', '4c7a3c', '84a84c', 'c8c870'], n(x, y, 9) * .8 + r() * .25)); def('sl_shell', (x, y, n, r) => ramp(['c89c8c', 'ecc8b0', 'fff0e0'], .55 + (n(x, y, 5) - .5) * .7 + r() * .06));
def('sl_egg', (x, y, n, r) => r() > .985 ? hex('a87c60') : ramp(['e0b89c', 'f4d8c0', 'fff4e8'], .6 + (n(x, y, 4) - .5) * .4)); def('sl_line', () => lit(hex('ffb868'))); def('sl_fall', (x, y, n) => lit(ramp(['080c10', '283c48', '7898a0'], n(x, y, 14, 3) * 1.4 - .3)));
def('sl_whale', (x, y, n) => lit(ramp(['081820', '2c6878', '90e0e0'], (y % 8 < 1 ? .7 : .12) + n(x, y, 8) * .35)));
const SPOTS = [[-.72, 2.05, -2.3], [1.0, 2.15, -2.45], [-1.75, 1.95, -1.1]], HOOK = [[1.42, -1.5], [-1.1, -1.55], [1.75, -.2]];
const isle = c => { const p = SPOTS[c.v % 3]; return [p[0], p[1] + Math.sin(c.t * .5) * .02, p[2]]; };
// The egg comes down for as long as you watch, and never arrives.
const egg = c => { const [x, z] = HOOK[c.v % 3], a = c.t * .9; return [x + Math.sin(a) * .035, .1 + .55 * Math.exp(-(c.s.seen || 0) / 9), z + Math.cos(a * .83) * .02]; };
export const traces = [
  { id: 'isle', r: .22, at: isle, parts: {
      it: { op: q => { q.set({ tex: 'sl_shell', col: [1.5, 1.4, 1.5] }); q.tube([[0, -.15, 0, .008], [0, -.1, 0, .06], [0, -.05, 0, .11], [0, -.006, 0, .15], [0, .004, 0, .15]], 9, { rep: .3 }); q.set({ tex: 'sl_moss', col: [1.6, 1.6, 1.4] }); q.tube([[0, .002, 0, .149], [0, .016, 0, .12], [0, .02, 0, .001]], 9, { rep: .2 }); for (let i = 0; i < 5; i++) { const a = i * 2.4, d = .05 + (i % 3) * .03; ball(q, Math.cos(a) * d, .045 + (i % 2) * .012, Math.sin(a) * d, .024 + (i % 3) * .005, { n: 3, sides: 5 }); } } },
      fall: { add: q => { for (let k = 0; k < 6; k++) { const d = 1 - k / 6; q.set({ tex: 'sl_fall', col: [.5 * d, .6 * d, .65 * d], fog: 0 }); q.quad([-.02, -.12 * (k + 1), .15], [.02, -.12 * (k + 1), .15], [.02, -.12 * k, .15], [-.02, -.12 * k, .15], { two: true, uv: [0, k, 1, k + 1] }); } } } },
    put(c) { const p = isle(c), a = c.t * .06; c.put('it', p, a, 1, { snap: .3, affine: 0 }); c.put('fall', p, a, 1, { snap: 0 }); c.put('fall', p, a + 2.3, .8, { snap: 0 }); } },
  { id: 'egg', r: .14, at: egg, parts: { it: { op: q => { q.set({ tex: 'sl_egg', col: [1.6, 1.5, 1.5] }); q.tube([[0, .072, 0, .002], [0, .06, 0, .024], [0, .03, 0, .043], [0, -.005, 0, .05], [0, -.035, 0, .04], [0, -.05, 0, .002]], 9, { rep: .1 }); } }, line: { op: q => { q.set({ tex: 'sl_line', col: [1, 1, 1], fog: 0 }); q.tube([[0, .07, 0, .003], [0, 4.5, 0, .003]], 4, { rep: 1 }); } } },
    step(c, dt) { if (c.away(egg(c)) < .35) c.s.seen = (c.s.seen || 0) + dt; }, put(c) { const p = egg(c), [x, z] = HOOK[c.v % 3], q = quat.axis(0, 0, 1, (p[0] - x) * .28); c.put('it', p, q, 1, { snap: .3, affine: 0 }); c.put('line', p, q, 1, { snap: 0 }); } },
  // Once you have brought somebody in. It was only ever a projection, so walls are no trouble to it.
  { id: 'whale', on: m => m.caught > 0, parts: { it: { add: q => { q.set({ tex: 'sl_whale', col: [1, 1, 1], fog: 0 }); q.tube([[0, 0, -.46, .03], [0, .01, -.4, .11], [0, .02, -.24, .16], [0, .01, 0, .15], [0, .02, .26, .08], [0, .05, .46, .03]], 9, { rep: .3 }); for (const s of [-1, 1]) q.quad([s * .13, -.04, -.16], [s * .38, -.16, .04], [s * .34, -.17, .12], [s * .12, -.04, -.02], { two: true }); } }, tail: { add: q => { q.set({ tex: 'sl_whale', col: [1, 1, 1], fog: 0 }); for (const s of [-1, 1]) q.quad([0, 0, 0], [s * .22, .02, .14], [s * .18, .02, .21], [0, 0, .09], { two: true }); } } },
    put(c) { const T = 70 - Math.min(5, c.m.caught) * 4, k = ((c.t + 18) % T) / 26; if (k > 1) return; const x = -4 + k * 8, y = 2.5 + Math.sin(c.t * .7) * .06, f = Math.sin(Math.PI * k) * .8, q = quat.mul(quat.axis(0, 1, 0, -TAU / 4), quat.axis(1, 0, 0, Math.cos(c.t * .7) * .05)), o = { snap: 0, affine: 0, tint: [f, f, f], glow: f }; c.put('it', [x, y, -2.9], q, 1, o); c.put('tail', [x - .44, y + .05, -2.9], quat.mul(q, quat.axis(1, 0, 0, Math.sin(c.t * 2) * .4)), 1, o); } },
];
