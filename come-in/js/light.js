// Light you can turn. A lamp throws a beam, a glass on a stand throws whatever reaches it the way its mouth points, and
// an eye that gets the light it wants opens. When every eye of a set is open, so is the gate. Walls stop a beam.
import { S, DOORS } from './land.js';
import { SITES } from './height.js';
// Eight ways to point, an eighth of a turn apart: 0 east, 2 south, 4 west, 6 north.
export const WAYS = Array.from({ length: 8 }, (_, i) => [Math.round(Math.cos(i * Math.PI / 4)), Math.round(Math.sin(i * Math.PI / 4))]).map(([a, b]) => { const l = Math.hypot(a, b); return [a / l, b / l]; });
export const HIGH = 1.3, WARM = 0, COLD = 1; // how far above the floor every beam runs, and the two colours of light
const { x: X, y: Y, z: Z } = SITES.ring, at = m => o => ({ ...o, x: (m ? m[0] : X) + o.x, z: (m ? m[1] : Z) + o.z });
// lamps: d is where they throw, c the colour. glass: d is where it points at first; split throws a second beam a quarter turn on.
export const LIGHTS = [
  { id: 'eye1', y: Y, lamps: [{ x: -14.6, z: 3, d: 0, c: WARM }], glass: [{ x: 5, z: 3, d: 1 }], eyes: [{ x: 5, z: -8, c: WARM }] },
  { id: 'eye2', y: Y + 10, lamps: [{ x: 36.5, z: -4, d: 4, c: WARM }], glass: [{ x: 24, z: -4, d: 4 }, { x: 24, z: 4, d: 6 }, { x: -22, z: 4, d: 0 }], eyes: [{ x: -30, z: -4, c: WARM }], walls: [[11.6, -6.6, 12.4, -1.8]] },
  { id: 'eye3', y: Y + 30, lamps: [{ x: 36, z: -3, d: 4, c: WARM }], glass: [{ x: 24, z: -3, d: 5, split: 1 }, { x: 8, z: -3, d: 4 }, { x: 24, z: 5, d: 4 }], eyes: [{ x: 0, z: 5, c: WARM }, { x: 30, z: -1, c: WARM }] },
  { id: 'eye4', y: Y + 40, lamps: [{ x: 30, z: -4, d: 4, c: WARM }, { x: 30, z: 4, d: 4, c: COLD }], glass: [{ x: 20, z: -4, d: 4 }, { x: 20, z: 4, d: 4 }, { x: 12, z: -4, d: 4 }, { x: 12, z: 4, d: 4 }], eyes: [{ x: 2, z: 4, c: WARM }, { x: 2, z: -4, c: COLD }] },
  // The Lens House, on the way in: two colours that have to cross under the great ring. From the middle of the room.
  { id: 'lens', y: 14, mid: [600, 640], lamps: [{ x: 32, z: -28, d: 4, c: WARM }, { x: 32, z: 28, d: 4, c: COLD }], glass: [{ x: -16, z: -28, d: 3 }, { x: -8, z: 28, d: 5 }, { x: -16, z: 8, d: 1 }, { x: -8, z: -8, d: 0 }], eyes: [{ x: -36, z: 8, c: WARM }, { x: -36, z: -8, c: COLD }] },
].map(p => ({ ...p, lamps: p.lamps.map(at(p.mid)), glass: p.glass.map(at(p.mid)), eyes: p.eyes.map(at(p.mid)), walls: (p.walls || []).map(([a, b, c, d]) => [X + a, Z + b, X + c, Z + d]), gate: DOORS.find(d => d.id === p.id) }));
for (const p of LIGHTS) for (const o of [...p.lamps, ...p.glass, ...p.eyes]) S.put({ x0: o.x - .24, x1: o.x + .24, z0: o.z - .24, z1: o.z + .24, y0: p.y, y1: p.y + .95 });
// Follow every beam to where it ends. turns: which way each glass points. Answers with the beams and what each eye sees.
export function shine(p, turns) {
  const y = p.y + HIGH, beams = [], seen = p.eyes.map(() => new Set()), lit = p.glass.map(() => null), todo = p.lamps.map(l => [l, l.d, l.c]);
  while (todo.length) {
    const [o, way, c] = todo.shift(), [u, v] = WAYS[way & 7]; let end = S.ray([o.x + u * .3, y, o.z + v * .3], [u, 0, v], 90) + .3, hit = null;
    const meet = (q, f) => { if (q === o) return; const a = q.x - o.x, b = q.z - o.z, t = a * u + b * v; if (t > .4 && t < end && Math.abs(a * v - b * u) < .3) { end = t; hit = f; } };
    p.glass.forEach((q, i) => meet(q, () => { if (lit[i] !== null) return; lit[i] = c; todo.push([q, turns[i], c]); if (q.split) todo.push([q, turns[i] + 2, c]); })); p.eyes.forEach((q, i) => meet(q, () => seen[i].add(c))); p.lamps.forEach(q => meet(q, () => {}));
    beams.push({ a: [o.x, y, o.z], b: [o.x + u * end, y, o.z + v * end], c }); hit?.();
  }
  const open = p.eyes.map((e, i) => seen[i].size === 1 && seen[i].has(e.c)); return { beams, lit, seen, open, done: open.every(Boolean) };
}
