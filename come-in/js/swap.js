// The slabs: eight shutters and a few levers. Pulling a lever moves every shutter of its colour, so the open ones shut and
// the shut ones open. A board over each lever shows all eight. The last lever holds the whole way open for good.
import { S } from './land.js';
import { SITES } from './height.js';
import { SLABS } from './giants.js';
// Slab by slab, from the second to the ninth: colour (0, 1, 2) and whether it starts open. Then the lever that stands in
// front of each one, or null. test/panels.mjs proves that nobody can ever be shut in.
export const PANELS = [[0, 0], [0, 1], [1, 1], [0, 1], [1, 0], [0, 0], [2, 1], [1, 1]], PULLS = [0, 0, 1, 1, 0, 1, 2, null];
const { x: X, y: Y, z: Z } = SITES.comb, D = i => (i & 1 ? -1 : 1) * 15;
export const SHUTTERS = PANELS.map(([c, open], k) => { const i = k + 1, z = Z + D(i), x = (SLABS[i][0] + SLABS[i][1]) / 2; return { i, c, first: !!open, x, z, y: Y - .2, k: open, box: S.put({ x0: x - .25, x1: x + .25, z0: z - 2.6, z1: z + 2.6, y0: Y - .5, y1: Y + 6.5 }) }; });
export const LEVERS = [...PULLS.map((c, k) => c === null ? null : ({ c, x: SLABS[k + 1][0] - .5, z: Z + D(k + 1) - Math.sign(D(k + 1)) * 4.6, y: Y })).filter(Boolean), { c: 3, x: SLABS[9][0] - .5, z: Z + D(9) - Math.sign(D(9)) * 4.6, y: Y }];
for (const l of LEVERS) S.put({ x0: l.x - .25, x1: l.x + .5, z0: l.z - .25, z1: l.z + .25, y0: l.y - .5, y1: l.y + .9 });
export const isOpen = (s, flips, held) => held || s.first !== !!flips[s.c];
