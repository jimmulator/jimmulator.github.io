// Gates that hang from a pan. A pan wants exactly as much as it has marks: each weight is worth its own marks, and you are
// worth two. Too much is as bad as too little. When every pan of a set is right the gate goes up and stays up.
import { S, DOORS } from './land.js';
import { SITES } from './height.js';
import { LEVELS } from './giants.js';
export const YOU = 2, PAN = 1.25, RISE = .16;
const F = LEVELS.weight;
// pans: [x, z, marks]. loads: [worth, x, z]. All from the middle of the Weight.
export const WEIGHS = [
  { id: 'weigh1', level: 1, pans: [[-6.5, -4, 3]], loads: [[2, 7, 4], [2, -8, 7], [1, 7.5, -4]] },
  { id: 'weigh3', level: 3, pans: [[-14, 21.4, 3], [-18.5, 21.4, 4]], loads: [[1, 21, 17], [3, 12, 20.6], [1, -21, 4], [2, -21, -10]] },
  { id: 'weigh5', level: 5, pans: [[-15.5, -36, 5]], loads: [[1, -36, -24], [2, 6, -34.6]] },
  { id: 'weigh7', level: 7, pans: [[-14.5, 50.6, 4], [-19, 50.6, 4], [-23.5, 50.6, 3]], loads: [[1, 50, 30], [2, 30, 49.6], [3, -34, 50], [1, -50, 38], [2, -50, 14]] },
  // The Foundry, before the Weight: from the middle of the room.
  { id: 'foundry', mid: [840, 628, 11], pans: [[30, 28, 5], [25, 28, 4]], loads: [[3, 0, -28], [2, -25, 28], [1, 26, -18], [1, -12, 34]] },
].map(q => { const [X, Z, y] = q.mid || [SITES.weight.x, SITES.weight.z, F(q.level)]; return { ...q, y, pans: q.pans.map(([x, z, want]) => ({ x: X + x, z: Z + z, y, want })), loads: q.loads.map(([n, x, z]) => ({ n, x: X + x, z: Z + z, y })), gate: DOORS.find(d => d.id === q.id) }; });
for (const q of WEIGHS) for (const p of q.pans) { S.put({ x0: p.x - PAN, x1: p.x + PAN, z0: p.z - PAN, z1: p.z + PAN, y0: p.y, y1: p.y + RISE }); S.put({ x0: p.x - .9, x1: p.x + .9, z0: p.z - PAN - .5, z1: p.z - PAN - .2, y0: p.y, y1: p.y + 2 }); }
const on = (p, q) => Math.abs(q.x - p.x) < PAN && Math.abs(q.z - p.z) < PAN && q.y > p.y - .1 && q.y < p.y + 1.6;
// What is on a pan now. Nothing counts while it is in somebody's hand.
export const load = (p, G) => { let n = on(p, G.p) && !G.p.air ? YOU : 0; for (const q of G.props) { const w = /^load(\d)/.exec(q.kind); if (w && !G.held.includes(q) && on(p, q)) n += +w[1]; } return n; };
