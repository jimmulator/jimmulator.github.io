// The yard as something to think with: where you can walk, how far everything is, and what can see what.
// It never changes while a yard is being played, so the real yard and every imagined one share it, and every answer is kept.
import { rng } from './math.js';
export const N = 36, CELLS = N * N;
const S2 = Math.SQRT2, D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, S2], [1, -1, S2], [-1, 1, S2], [-1, -1, S2]];
export const cell = (x, z) => (z < 0 ? 0 : z >= N ? N - 1 : z | 0) * N + (x < 0 ? 0 : x >= N ? N - 1 : x | 0);
export const mid = c => [c % N + .5, (c / N | 0) + .5];

export class Ground {
  constructor(solid) { this.solid = solid; this.fields = new Map(); this.sees = new Uint8Array(CELLS * CELLS); this.walks = new Uint8Array(CELLS * CELLS); }
  open(x, z) { return x > 0 && z > 0 && x < N && z < N && !this.solid[cell(x, z)]; }
  fits(x, z, r = .3) { return this.open(x - r, z - r) && this.open(x + r, z - r) && this.open(x - r, z + r) && this.open(x + r, z + r); }
  // Walking distance to one cell from everywhere.
  field(to) {
    let f = this.fields.get(to); if (f) return f;
    f = new Float32Array(CELLS).fill(1e6); f[to] = 0; const ring = Array.from({ length: 5 }, () => []), { solid } = this; ring[0].push(to);
    // A bucket for each half metre is close enough to a sorted queue, and much quicker.
    for (let b = 0, idle = 0; idle < 5; b++) { const q = ring[b % 5]; if (!q.length) { idle++; continue; } idle = 0; for (let k = 0; k < q.length; k++) { const c = q[k], x = c % N, z = c / N | 0, d = f[c]; if (d < b / 2 - .5) continue; for (const [i, j, w] of D8) { const X = x + i, Z = z + j; if (X < 0 || Z < 0 || X >= N || Z >= N) continue; const n = Z * N + X; if (solid[n] || (i && j && (solid[z * N + X] || solid[Z * N + x]))) continue; const e = d + w; if (e < f[n] - 1e-4) { f[n] = e; ring[Math.max(b, Math.floor(e * 2)) % 5].push(n); } } } q.length = 0; }
    this.fields.set(to, f); return f;
  }
  dist(x, z, X, Z) { const d = Math.hypot(X - x, Z - z); return d < 1.5 ? d : Math.max(d, this.field(cell(X, Z))[cell(x, z)]); }
  line(a, b, memo, wide) {
    const k = a * CELLS + b; let v = memo[k]; if (v) return v === 1;
    const [x, z] = mid(a), [X, Z] = mid(b), n = Math.ceil(Math.hypot(X - x, Z - z) * 4) || 1; v = 1;
    for (let i = 0; i <= n && v === 1; i++) { const p = x + (X - x) * i / n, q = z + (Z - z) * i / n; if (wide ? !this.fits(p, q, .42) : this.solid[cell(p, q)]) v = 2; }
    memo[k] = memo[b * CELLS + a] = v; return v === 1;
  }
  see(x, z, X, Z) { return this.line(cell(x, z), cell(X, Z), this.sees, false); }
  // Which way to step to get there: straight if nothing is in the way, else downhill along the distances.
  way(x, z, X, Z) {
    const a = cell(x, z), b = cell(X, Z); if (a === b || this.line(a, b, this.walks, true)) { const l = Math.hypot(X - x, Z - z) || 1; return [(X - x) / l, (Z - z) / l]; }
    const f = this.field(b), i = a % N, j = a / N | 0; let best = f[a], bx = i, bz = j; for (const [u, w] of D8) { const U = i + u, W = j + w; if (U < 0 || W < 0 || U >= N || W >= N || (u && w && (this.solid[j * N + U] || this.solid[W * N + i]))) continue; const v = f[W * N + U]; if (v < best) { best = v; bx = U; bz = W; } }
    const dx = bx + .5 - x, dz = bz + .5 - z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l];
  }
  // The corners of a walk, for drawing it on the ground.
  route(x, z, X, Z, max = 60) { const out = [[x, z]]; let a = 0; for (let i = 0; i < max * 2 && Math.hypot(X - x, Z - z) > .6; i++) { const [u, w] = this.way(x, z, X, Z); x += u * .5; z += w * .5; const t = Math.atan2(u, w); if (i && Math.abs(t - a) > .2) out.push([x, z]); a = t; } out.push([X, Z]); return out; }
  slide(o, dx, dz) { if (this.fits(o.x + dx, o.z + dz)) { o.x += dx; o.z += dz; return true; } if (this.fits(o.x + dx, o.z)) { o.x += dx; return true; } if (this.fits(o.x, o.z + dz)) { o.z += dz; return true; } if (!this.fits(o.x, o.z)) { const [a, b] = mid(cell(o.x, o.z)); o.x += (a - o.x) * .2; o.z += (b - o.z) * .2; } return false; }
}

export const HOME = [18, 32.5];
// A yard: walls and sheds, always joined up, with things to carry home in the far corners.
export function layout(seed) {
  const R = rng(seed * 7919 + 13);
  for (let go = 0; go < 60; go++) {
    const s = new Uint8Array(CELLS), put = (x, z, w, d) => { for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) if (i > 0 && j > 0 && i < N - 1 && j < N - 1) s[j * N + i] = 1; };
    for (let i = 0; i < N; i++) s[i] = s[(N - 1) * N + i] = s[i * N] = s[i * N + N - 1] = 1;
    for (let gz = 0; gz < 4; gz++) for (let gx = 0; gx < 4; gx++) { const x = 2 + gx * 8 + (R() * 3 | 0), z = 2 + gz * 7 + (R() * 2 | 0), k = R(); if (k < .3) put(x, z, 4 + (R() * 2 | 0), 3); else if (k < .55) { put(x, z, 6, 1); put(x + (R() < .5 ? 0 : 5), z, 1, 4); } else if (k < .8) { put(x, z, 1, 5); put(x + 3, z + 1, 2, 2); } else put(x, z, 2, 2); }
    for (let j = 28; j < 35; j++) for (let i = 13; i < 23; i++) s[j * N + i] = 0;
    const G = new Ground(s), f = G.field(cell(...HOME)), free = []; let shut = 0; for (let c = 0; c < CELLS; c++) if (!s[c]) { if (f[c] < 1e5) free.push(c); else { s[c] = 1; shut++; } } if (shut > 60) continue;
    if (shut) { G.fields.clear(); G.sees.fill(0); G.walks.fill(0); }
    const used = [], pick = (lo, hi, gap) => { for (let t = 0; t < 400; t++) { const c = free[R() * free.length | 0], d = f[c], [x, z] = mid(c); if (d < lo || d > hi || !G.fits(x, z, .45) || used.some(u => Math.hypot(u[0] - x, u[1] - z) < gap)) continue; used.push([x, z]); return [x, z]; } return null; };
    const items = [], add = (kind, box, ...a) => { const p = pick(...a); if (p) items.push({ id: items.length, kind, box, x: p[0], z: p[1], by: null, gone: false, t: 0 }); return p; };
    const cells = [add('cell', false, 20, 60, 9), add('cell', false, 20, 60, 9), add('cell', false, 14, 60, 9)]; if (cells.some(c => !c)) continue;
    add('water', true, 8, 50, 4); add('water', true, 16, 60, 4); add('cloth', true, 8, 60, 4); for (let i = 0; i < 5; i++) add('stone', false, 4, 60, 3); add('empty', true, 8, 50, 4);
    const foes = cells.map(([x, z], i) => { const near = free.filter(c => { const [a, b] = mid(c), d = G.dist(a, b, x, z); return d > 2 && d < 9 && f[c] > 12 && G.fits(a, b, .45); }), way = []; for (let k = 0; k < 3; k++) way.push(mid(near[R() * near.length | 0] ?? cell(x, z))); return { kind: ['ear', 'eye', R() < .5 ? 'ear' : 'eye'][i], way }; });
    return { seed, G, items, foes };
  }
  throw Error('no yard from seed ' + seed);
}
