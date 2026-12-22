// The few dozen metres around you as something to think with: where you can walk, how far everything is, and what can see
// what. The valley is far too big to think about at once, so this window is remade as you move, and the real world and
// every imagined one share it. Coordinates are always the valley's own; O is where the window's corner lies in it.
import { S as LAND } from './land.js';
export const N = 48, CELLS = N * N, O = [0, 0], HOME = [0, 0];
const S2 = Math.SQRT2, D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, S2], [1, -1, S2], [-1, 1, S2], [-1, -1, S2]];
export const cell = (x, z) => { x -= O[0]; z -= O[1]; return (z < 0 ? 0 : z >= N ? N - 1 : z | 0) * N + (x < 0 ? 0 : x >= N ? N - 1 : x | 0); };
export const mid = c => [c % N + .5 + O[0], (c / N | 0) + .5 + O[1]];
export const inWindow = (x, z, m = 1) => x > O[0] + m && z > O[1] + m && x < O[0] + N - m && z < O[1] + N - m;
const SEES = [0, 1].map(() => new Uint8Array(CELLS * CELLS)), WALKS = [0, 1].map(() => new Uint8Array(CELLS * CELLS)); let turn = 0;

export class Ground {
  constructor(solid, wall = solid) { this.solid = solid; this.wall = wall; this.fields = new Map(); turn ^= 1; this.sees = SEES[turn].fill(0); this.walks = WALKS[turn].fill(0); }
  open(x, z) { return inWindow(x, z, 0) && !this.solid[cell(x, z)]; }
  fits(x, z, r = .3) { return this.open(x - r, z - r) && this.open(x + r, z - r) && this.open(x - r, z + r) && this.open(x + r, z + r); }
  // Walking distance to one cell from everywhere.
  field(to) {
    let f = this.fields.get(to); if (f) return f;
    f = new Float32Array(CELLS).fill(1e6); f[to] = 0; const ring = Array.from({ length: 5 }, () => []), { solid } = this; ring[0].push(to);
    // A bucket for each half metre is close enough to a sorted queue, and much quicker.
    for (let b = 0, idle = 0; idle < 5; b++) { const q = ring[b % 5]; if (!q.length) { idle++; continue; } idle = 0; for (let k = 0; k < q.length; k++) { const c = q[k], x = c % N, z = c / N | 0, d = f[c]; if (d < b / 2 - .5) continue; for (const [i, j, w] of D8) { const X = x + i, Z = z + j; if (X < 0 || Z < 0 || X >= N || Z >= N) continue; const n = Z * N + X; if (solid[n] || (i && j && (solid[z * N + X] || solid[Z * N + x]))) continue; const e = d + w; if (e < f[n] - 1e-4) { f[n] = e; ring[Math.max(b, Math.floor(e * 2)) % 5].push(n); } } } q.length = 0; }
    this.fields.set(to, f); return f;
  }
  dist(x, z, X, Z) { const d = Math.hypot(X - x, Z - z); return d < 1.5 ? d : Math.max(d, this.fields.has(cell(X, Z)) ? this.field(cell(X, Z))[cell(x, z)] : this.field(cell(x, z))[cell(X, Z)]); } // the walk back is as long, so a sweep from one place needs only one field
  line(a, b, memo, wide) {
    const k = a * CELLS + b; let v = memo[k]; if (v) return v === 1;
    const [x, z] = mid(a), [X, Z] = mid(b), n = Math.ceil(Math.hypot(X - x, Z - z) * (wide ? 3 : 2)) || 1; v = 1;
    for (let i = 0; i <= n && v === 1; i++) { const p = x + (X - x) * i / n, q = z + (Z - z) * i / n; if (wide ? !this.fits(p, q, .42) : this.wall[cell(p, q)]) v = 2; }
    memo[k] = memo[b * CELLS + a] = v; return v === 1;
  }
  see(x, z, X, Z) { return this.line(cell(x, z), cell(X, Z), this.sees, false); }
  // Which way to step to get there: straight if nothing is in the way, else downhill along the distances.
  way(x, z, X, Z) {
    const a = cell(x, z), b = cell(X, Z); if (a === b || this.line(a, b, this.walks, true)) { const l = Math.hypot(X - x, Z - z) || 1; return [(X - x) / l, (Z - z) / l]; }
    const f = this.field(b), i = a % N, j = a / N | 0; let best = f[a], bx = i, bz = j; for (const [u, w] of D8) { const U = i + u, W = j + w; if (U < 0 || W < 0 || U >= N || W >= N || (u && w && (this.solid[j * N + U] || this.solid[W * N + i]))) continue; const v = f[W * N + U]; if (v < best) { best = v; bx = U; bz = W; } }
    const dx = bx + .5 + O[0] - x, dz = bz + .5 + O[1] - z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l];
  }
  // The corners of a walk, for drawing it on the ground.
  route(x, z, X, Z, max = 60) { const out = [[x, z]]; let a = 0; for (let i = 0; i < max * 2 && Math.hypot(X - x, Z - z) > .6; i++) { const [u, w] = this.way(x, z, X, Z); x += u * .5; z += w * .5; const t = Math.atan2(u, w); if (i && Math.abs(t - a) > .2) out.push([x, z]); a = t; } out.push([X, Z]); return out; }
  slide(o, dx, dz) { if (this.fits(o.x + dx, o.z + dz)) { o.x += dx; o.z += dz; return true; } if (this.fits(o.x + dx, o.z)) { o.x += dx; return true; } if (this.fits(o.x, o.z + dz)) { o.z += dz; return true; } if (!this.fits(o.x, o.z)) { const [a, b] = mid(cell(o.x, o.z)); o.x += (a - o.x) * .2; o.z += (b - o.z) * .2; } return false; }
}

// Works out a new window around a place, a few cells at a time: a flood from where you stand, over anything a person could step up or drop down.
export function* survey(x, y, z) {
  const ox = Math.floor(x) - N / 2, oz = Math.floor(z) - N / 2, solid = new Uint8Array(CELLS).fill(1), wall = new Uint8Array(CELLS), high = new Float32Array(CELLS).fill(-99), start = (N / 2) * N + N / 2; high[start] = LAND.floor(ox + N / 2 + .5, oz + N / 2 + .5, y + .6); if (high[start] < -50) high[start] = y; solid[start] = 0; const q = [start]; let n = 0;
  for (let k = 0; k < q.length; k++) { const c = q[k], i = c % N, j = c / N | 0; for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + u, b = j + w; if (a < 0 || b < 0 || a >= N || b >= N) continue; const d = b * N + a; if (high[d] > -90) continue; const X = ox + a + .5, Z = oz + b + .5, h0 = high[c], mx = X - u / 2, mz = Z - w / 2, m = LAND.floor(mx, mz, h0 + .75), h = LAND.floor(X, Z, Math.max(m, h0) + .75); if (h < -8 || h < h0 - 1.2 || !LAND.room(X, Z, h + .35, h + 1.7, .3) || !LAND.room(mx, mz, Math.max(m, h) + .35, Math.max(m, h) + 1.7, .2)) continue; high[d] = h; solid[d] = 0; q.push(d); } if (++n % 60 === 0) yield; }
  for (let c = 0; c < CELLS; c++) { if (solid[c]) { let h = -99; const i = c % N, j = c / N | 0; for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + u, b = j + w; if (a >= 0 && b >= 0 && a < N && b < N) h = Math.max(h, high[b * N + a]); } if (h < -90) h = y; wall[c] = LAND.room(ox + i + .5, oz + j + .5, h + 1.3, h + 1.6, .1) ? 0 : 1; if (++n % 90 === 0) yield; } }
  return { ox, oz, solid, wall, high };
}
export const settle = r => { O[0] = r.ox; O[1] = r.oz; return new Ground(r.solid, r.wall); };
