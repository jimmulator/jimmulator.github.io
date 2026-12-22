// Come In, in the living room: a pocket radio that somebody left switched on, and what drifts in after it.
import { quat, TAU } from '../math.js';
import { def, hex, ramp, lit, HOLE } from '../tex.js';
import { saved, yaw } from '../traces.js';
export const channel = 'comein';
export const memory = () => { const s = saved('come-in'); return { name: String(s.name || '').toUpperCase(), met: !!s.met, heard: s.words?.length || 0 }; };

const MORSE = '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..'.split(' ');
const code = w => { const on = []; for (const c of w) { for (const d of MORSE[c.charCodeAt(0) - 65] || '.') on.push(...(d === '-' ? [1, 1, 1] : [1]), 0); on.push(0, 0); } on.push(0, 0, 0, 0, 0, 0); return on; };
def('ci_case', (x, y, n, r) => ramp(['1c1e22', '30343a', '444a52'], n(x, y, 5) * .8 + r() * .12)); def('ci_steel', (x, y, n) => ramp(['68707a', 'a8b0b8'], n(x, y, 3))); def('ci_grille', (x, y, n) => x % 8 < 4 && y % 8 < 4 ? hex('101214') : hex('4c5058'));
def('ci_on', (x, y) => lit(hex(y % 8 < 4 ? 'ffc070' : 'f08830'))); def('ci_off', () => hex('3c2014')); def('ci_tube', (x, y) => lit(hex(x % 21 < 4 ? 'b8f0e4' : 'f0fff8')));
def('ci_ivy', (x, y, n, r) => { const e = (n(x, y, 7) - .3) * 1.7 - Math.max(0, y - 26) / 52 - (x < 3 || x > 60 ? .5 : 0); return e < .02 || r() > .93 ? HOLE : ramp(['244820', '48742c', '709838', 'c45828'], n(y, x, 6)); });
const SPOTS = [[[-1.02, 0, -1.72], .5], [[1.12, 0, -2.1], -.4], [[-1.3, 0, -.75], .9]], spot = c => SPOTS[c.v % 3], RING = [[.62, 2.12, -2.2], [-1.35, 2.05, -2.0], [1.35, 2.1, -1.3]];
export const traces = [
  { id: 'station', r: .12, at: c => { const p = spot(c)[0]; return [p[0], .1, p[2]]; }, parts: {
      it: { op: q => { q.set({ tex: 'ci_case', col: [1.5, 1.5, 1.6] }); q.box(0, 0, 0, .12, .18, .055, { rep: .1 }); q.set({ tex: 'ci_grille', col: [1.5, 1.5, 1.6] }); q.quad([-.045, .02, .0285], [.045, .02, .0285], [.045, .09, .0285], [-.045, .09, .0285], { out: [0, 0, 1] }); q.set({ tex: 'ci_steel', col: [1.6, 1.6, 1.6] }); q.box(.045, .18, 0, .007, .3, .007, { rep: .1 }); } },
      on: { op: q => { q.set({ tex: 'ci_on', col: [1, 1, 1] }); q.box(0, .11, .026, .085, .045, .008, { rep: .1 }); } }, off: { op: q => { q.set({ tex: 'ci_off', col: [1.4, 1.4, 1.4] }); q.box(0, .11, .026, .085, .045, .008, { rep: .1 }); } } },
    // Its little screen is saying something, to anyone who knows how to listen with their eyes.
    put(c) { const [p, a] = spot(c), w = c.m.name || 'YOU'; if (c.s.w !== w) { c.s.w = w; c.s.code = code(w); } const o = { snap: .3, affine: 0 }; c.put('it', p, yaw(a), 1, o); c.put(c.s.code[(c.t / .24 | 0) % c.s.code.length] ? 'on' : 'off', p, yaw(a), 1, o); } },
  // Nothing holds it up. It has the look of something that was here before the house.
  { id: 'halo', on: m => !!m.name, r: .2, at: c => RING[c.v % 3], parts: { it: { op: q => { q.set({ tex: 'ci_tube', col: [1, 1, 1], fog: 0 }); const n = 26; for (let i = 0; i < n; i++) { if (i === 7 || i === 8) continue; const p = t => [Math.cos(t) * .2, 0, Math.sin(t) * .2, .0055]; q.tube([p((i + .97) / n * TAU), p(i / n * TAU)], 4, { rep: .1 }); } } } },
    put(c) { const p = RING[c.v % 3]; c.put('it', [p[0], p[1] + Math.sin(c.t * .31) * .018, p[2]], quat.mul(quat.axis(0, 1, 0, c.t * .06), quat.axis(1, 0, 0, .1)), 1, { snap: 0, affine: 0 }); } },
  // It gets further in each time.
  { id: 'ivy', on: m => m.met, parts: { it: { cut: q => { q.set({ tex: 'ci_ivy', col: [.75, .85, .75], fog: 1 }); q.quad([-.4, -.9, 0], [.4, -.9, 0], [.4, 0, 0], [-.4, 0, 0], { two: true }); } } },
    put(c) { const n = 1 + Math.min(5, c.m.heard); for (let i = 0; i < n; i++) c.put('it', [2.15 - i * .46, 2.7, -3.06 + i * .005], 0, .62 + (i * 7 % 4) * .11, { snap: .4, affine: 0 }); } },
];
