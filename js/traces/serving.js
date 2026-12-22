// Now Serving, in the living room. Nothing here says how the wait ends: a ticket, and chairs for whoever is before you.
import { quat, TAU } from '../math.js';
import { def, hex, ramp } from '../tex.js';
import { saved } from '../traces.js';
export const channel = 'serving';
export const memory = () => ({ visits: saved('nowserving').visits || 0 });

def('ns_ticket', (x, y, n) => y > 60 && x % 4 < 2 ? hex('b87870') : ramp(['e0a098', 'f8c8b8'], .5 + (n(x, y, 8) - .5) * .6), (px, text) => { const c = hex('802820'); text('YOUR', 20, 6, c); text('0001', 8, 22, c, 2); text('NUMBER', 14, 46, c); });
def('ns_orange', (x, y, n, r) => ramp(['943414', 'cc5a1c', 'f08838'], .5 + (n(x, y, 6) - .5) * .6 + (y < 6 ? .25 : 0) + r() * .06)); def('ns_chrome', (x, y, n) => ramp(['4c5460', 'a8b0b8', 'f4f8f8', '788088'], (y / 64 + n(x, y, 3) * .2) % 1));
const SHELL = [[.23, .43], [.1, .415], [-.12, .41], [-.2, .47], [-.24, .62], [-.27, .84]];
// Bolted down properly, only not to the floor.
const side = quat.axis(0, 1, 0, TAU / 4), other = quat.axis(0, 1, 0, -TAU / 4), hung = (a, y) => quat.mul(quat.axis(0, 0, 1, a), y), ROWS = [[[1.2, 2.72, -2.45], hung(TAU / 2, side)], [[2.46, 1.75, -2.35], hung(TAU / 4, side)], [[-1.35, 2.72, -2.3], hung(TAU / 2, other)], [[-2.46, 1.95, 1.25], hung(-TAU / 4, other)], [[2.46, 1.95, 1.3], hung(TAU / 4, side)]];
const middle = i => { const [p, q] = ROWS[i], u = quat.rot(q, [0, .5, 0]); return p.map((v, k) => v + u[k]); };
export const traces = [
  { id: 'ticket', r: .09, at: [-.05, .12, -1.79], parts: { it: { op: q => { q.set({ tex: 'ns_ticket', col: [1.5, 1.4, 1.4] }); const P = [[.165, -1.812], [.158, -1.79], [.12, -1.776], [.075, -1.772]]; for (let i = 0; i < 3; i++) q.quad([-.04, P[i + 1][0], P[i + 1][1]], [.04, P[i + 1][0], P[i + 1][1]], [.04, P[i][0], P[i][1]], [-.04, P[i][0], P[i][1]], { two: true, uv: [0, i / 3, 1, (i + 1) / 3] }); } } },
    put(c) { const out = (c.t % 23) < .5 ? Math.abs(Math.sin(c.t * 25)) * .006 : 0; c.put('it', [-.05, -out, out], 0, 1, { snap: .3, affine: 0 }); } },
  { id: 'waiting', r: .4, at: c => middle(c.s.on?.[0] ?? c.v % ROWS.length), parts: { chair: { op: q => { q.set({ tex: 'ns_chrome', col: [1.2, 1.2, 1.2] }); for (const s of [-.21, .21]) { q.tube([[s, .43, .19, .012], [s, 0, .22, .012]], 4, { rep: .3 }); q.tube([[s, .8, -.25, .012], [s, .43, -.2, .012], [s, 0, -.24, .012]], 4, { rep: .3 }); } q.set({ tex: 'ns_orange', col: [1.6, 1.5, 1.5] }); for (let i = 0; i < 5; i++) { const [z0, y0] = SHELL[i], [z1, y1] = SHELL[i + 1]; q.quad([-.23, y0, z0], [.23, y0, z0], [.23, y1, z1], [-.23, y1, z1], { two: true, uv: [0, i / 5, 1, (i + 1) / 5] }); } } } },
    // As in there: never while you can see it.
    step(c) { const s = c.s, n = 1 + Math.min(2, c.m.visits); s.on ??= Array.from({ length: n }, (_, i) => (c.v + i * 2) % ROWS.length); s.seen ??= s.on.map(() => false); const far = i => c.away(middle(i)) > c.wide + .15; s.on.forEach((i, k) => { if (!far(i)) s.seen[k] = true; else if (s.seen[k]) { const to = ROWS.map((_, j) => j).filter(j => !s.on.includes(j) && far(j)); if (to.length) { s.on[k] = to[Math.floor(c.t * 5) % to.length]; s.seen[k] = false; } } }); },
    put(c) { for (const i of c.s.on || [c.v % ROWS.length]) c.put('chair', ROWS[i][0], ROWS[i][1]); } },
];
