// Slabs that slide out of a wall and back to a beat, a way up made of them, and a lever at the top that lifts the gate.
// Every slab keeps its own time for ever, so a flight can be watched, counted and then walked. Slowed time slows them too.
// Only numbers and rules here: land.js builds them, test/beats.mjs climbs them.
export const STEP = 3.4, DEEP = 4, RISE = .3, THICK = .35, FIRST = 2.6;
// A rhythm: a round of n beats, out for the first `out` of them, each slab `lag` beats behind the one before.
export const WAVE = { n: 4, out: 3, lag: 1 }, PASS = { n: 4, out: 2, lag: 1 }, ALL = { n: 6, out: 4, lag: 3 }, CROSS = { n: 5, out: 3, lag: 2 };
// legs: where the way starts, which way it goes (dx, dz), which way is out from the wall (nx, nz), and what it is made of.
const plan = [
  { id: 'beat1', y: 14, beat: 1.15, legs: [{ x: 692.7, z: 1157, dx: 0, dz: -1, nx: 1, nz: 0, parts: ['ramp', WAVE, 4, PASS, 6.4] }, { x: 696.7, z: 1096.3, dx: 1, dz: 0, nx: 0, nz: 1, parts: [ALL, 'top'] }], gate: { x: 740, z: 1096.5, w: 3, h: 5, side: -1 } },
  { id: 'beat2', y: 11, beat: .95, legs: [{ x: 1298, z: 759, dx: 1, dz: 0, nx: 0, nz: -1, parts: ['ramp', PASS, 4, ALL, 4, CROSS, 'top'] }], gate: { x: 1399.5, z: 752, ax: 'x', w: 4.5, h: 9, side: 1 } },
];
export const CLIMBS = plan.map(q => { let h = q.y + FIRST; const still = [], slabs = []; let ramp = null, lever = null, f = 0;
  for (const l of q.legs) { let u = 0; const piece = (len, top, o) => { const a = [l.x + l.dx * u, l.z + l.dz * u], b = [a[0] + l.dx * len + l.nx * DEEP, a[1] + l.dz * len + l.nz * DEEP]; u += len; return { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]), top, nx: l.nx, nz: l.nz, dx: l.dx, dz: l.dz, ...o }; };
    for (const p of l.parts) { if (p === 'ramp') { ramp = piece(6.5, h); still.push(piece(3, h)); } else if (p === 'top') { h += RISE; const t = piece(9, h, { lever: 1 }); still.push(t); lever = { x: (t.x0 + t.x1) / 2 + l.dx * 2 - l.nx, z: (t.z0 + t.z1) / 2 + l.dz * 2 - l.nz, y: h }; } else if (typeof p === 'number') { h += RISE; still.push(piece(p, h)); } else { for (let k = 0; k < 6; k++) { h += RISE; slabs.push(piece(STEP, h, { ...p, k, f })); } f++; } } }
  const all = [...still, ...slabs, ramp]; return { ...q, ramp, still, slabs, lever, x: all.reduce((s, p) => s + p.x0, 0) / all.length, z: all.reduce((s, p) => s + p.z0, 0) / all.length }; });
// Where a slab is at a time counted in beats: how far out, 0 to 1, and how many beats until it goes back in (0 while it is in).
export function slide(s, t) { const r = (((t - s.k * s.lag) % s.n) + s.n) % s.n, go = v => Math.max(0, Math.min(1, v / .3)); return { k: r < s.out ? go(r) : 1 - go(r - s.out), left: r < s.out ? s.out - r : 0 }; }
export const firm = k => k > .5;
