// What is solid. Everything you can stand on, walk into or hide behind is a box or a slope, kept in a grid so that asking is quick.
// The land itself is a table of heights every four metres, folded the same way it is drawn.
import { H, W, HN } from './height.js';
import { HOLES, key } from './plan.js';
const C = 16, K = W / C;
export class Solid {
  constructor() { this.box = []; this.grid = Array.from({ length: K * K }, () => []); this.mark = null; this.tick = 0; }
  put(o) { const id = this.box.push(o) - 1; const a = Math.max(0, Math.floor(o.x0 / C)), b = Math.min(K - 1, Math.floor(o.x1 / C)), c = Math.max(0, Math.floor(o.z0 / C)), d = Math.min(K - 1, Math.floor(o.z1 / C)); for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) this.grid[z * K + x].push(id); return o; }
  // axis 'x' or 'z': the side along which it climbs from y0 at the low end to y1 at the high end. up: +1 if the high end is at the larger coordinate.
  slope(x0, y0, z0, x1, y1, z1, axis, up) { return this.put({ x0, y0, z0, x1, y1, z1, axis, up }); }
  top(b, x, z) { if (!b.axis) return b.y1; let k = b.axis === 'x' ? (x - b.x0) / (b.x1 - b.x0) : (z - b.z0) / (b.z1 - b.z0); k = k < 0 ? 0 : k > 1 ? 1 : k; if (b.up < 0) k = 1 - k; return b.y0 + (b.y1 - b.y0) * k; }
  base(x, z) { const u = x / 4, v = z / 4, i = u < 0 ? 0 : u >= HN - 1 ? HN - 2 : u | 0, j = v < 0 ? 0 : v >= HN - 1 ? HN - 2 : v | 0, a = u - i, b = v - j, k = j * HN + i, p = H[k], q = H[k + 1], r = H[k + HN], s = H[k + HN + 1]; return a > b ? p + (q - p) * a + (s - q) * b : p + (r - p) * b + (s - r) * a; }
  // The same, but not where a hall runs through the hill: from inside there is no land there, and from on top there is.
  land(x, z, y) { const t = HOLES.get(key(x, z)); return t !== undefined && y < t - .6 ? -99 : this.base(x, z); }
  at(x, z) { return x < 0 || z < 0 || x >= W || z >= W ? null : this.grid[(z / C | 0) * K + (x / C | 0)]; }
  // The highest thing to stand on at or below y.
  floor(x, z, y) { let f = this.land(x, z, y); if (f > y) f = -99; const g = this.at(x, z); if (g) for (const i of g) { const b = this.box[i]; if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || b.off) continue; const t = this.top(b, x, z); if (t <= y && t > f) f = t; } return f; }
  // Is there room for a body r wide between two heights?
  room(x, z, y0, y1, r = .28) {
    if (x < 1 || z < 1 || x > W - 1 || z > W - 1) return false; if (this.land(x, z, y0) > y0 + .01) return false;
    for (let k = 0; k < 4; k++) { const g = this.at(x + (k & 1 ? r : -r), z + (k & 2 ? r : -r)); if (!g || (k && g === this.last)) continue; this.last = g; for (const i of g) { const b = this.box[i]; if (x + r < b.x0 || x - r > b.x1 || z + r < b.z0 || z - r > b.z1 || b.y0 > y1 || b.off) continue; if (this.top(b, Math.max(b.x0, Math.min(b.x1, x)), Math.max(b.z0, Math.min(b.z1, z))) > y0 && (!b.axis || b.y0 < y1)) { if (b.axis && this.top(b, x, z) <= y0 + .05) continue; this.last = null; return false; } } } this.last = null; return true;
  }
  // How far along a ray before something is in the way. d is a unit vector.
  ray(o, d, max = 60) {
    let best = max; const base = this.box, seen = this.tick = this.tick + 1; if (!this.mark || this.mark.length < base.length) this.mark = new Uint32Array(base.length + 64); const M = this.mark;
    if (o[1] < 90 || d[1] < 0) { let t = 0, p = 0; for (let n = 0; n < 200 && t < best; n++) { const h = o[1] + d[1] * t, y = h - this.land(o[0] + d[0] * t, o[2] + d[2] * t, h); if (y < 0) { let lo = p, hi = t; for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; if (o[1] + d[1] * m < this.land(o[0] + d[0] * m, o[2] + d[2] * m, o[1] + d[1] * m)) hi = m; else lo = m; } best = lo; break; } p = t; t += Math.max(.4, Math.min(y, 12) * .6); } }
    let X = Math.floor(o[0] / C), Z = Math.floor(o[2] / C); const sx = d[0] > 0 ? 1 : -1, sz = d[2] > 0 ? 1 : -1, ix = Math.abs(d[0]) < 1e-9 ? 1e9 : 1 / d[0], iz = Math.abs(d[2]) < 1e-9 ? 1e9 : 1 / d[2], iy = Math.abs(d[1]) < 1e-9 ? 1e9 : 1 / d[1]; let tx = ((X + (sx > 0 ? 1 : 0)) * C - o[0]) * ix, tz = ((Z + (sz > 0 ? 1 : 0)) * C - o[2]) * iz, t = 0; if (tx < 0) tx = 1e9; if (tz < 0) tz = 1e9; const dx = Math.abs(ix) * C, dz = Math.abs(iz) * C;
    while (t < best && X >= 0 && Z >= 0 && X < K && Z < K) {
      for (const i of this.grid[Z * K + X]) { if (M[i] === seen) continue; M[i] = seen; const b = base[i]; if (b.off) continue; let a = (b.x0 - o[0]) * ix, c = (b.x1 - o[0]) * ix; if (a > c) { const q = a; a = c; c = q; } let lo = a, hi = c; a = (b.z0 - o[2]) * iz; c = (b.z1 - o[2]) * iz; if (a > c) { const q = a; a = c; c = q; } if (a > lo) lo = a; if (c < hi) hi = c; if (lo > hi) continue; a = (b.y0 - (b.axis ? .3 : 0) - o[1]) * iy; c = (b.y1 - o[1]) * iy; if (a > c) { const q = a; a = c; c = q; } if (a > lo) lo = a; if (c < hi) hi = c; if (lo > hi || hi < 0) continue; if (lo < 0) lo = 0;
        if (b.axis) { let q = -1; for (let s = 0; s <= 6; s++) { const u = lo + (hi - lo) * s / 6; const px = o[0] + d[0] * u, pz = o[2] + d[2] * u, py = o[1] + d[1] * u, h = this.top(b, px, pz); if (py < h && py > h - .5) { q = u; break; } } if (q < 0) continue; lo = q; } if (lo < best) best = lo; }
      if (tx < tz) { t = tx; tx += dx; X += sx; } else { t = tz; tz += dz; Z += sz; }
    } return best;
  }
  clear(a, b) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return l < .05 || this.ray(a, d.map(v => v / l), l) > l - .05; }
  // Walk: slide along walls, climb small steps, fall off edges. o has x, y, z, vy.
  walk(o, dx, dz, dt, tall = 1.7) {
    const UP = .5, go = (x, z) => { const f = this.floor(x, z, o.y + UP), g = this.land(x, z, o.y); if ((g < -8 && g > -98) || (f === g && g - o.y > Math.hypot(x - o.x, z - o.z) * 1.15 + .02)) return false; return f > -90 && this.room(x, z, Math.max(o.y, f) + .32, Math.max(o.y, f) + tall); }, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .2)); dx /= n; dz /= n;
    for (let i = 0; i < n; i++) { if (go(o.x + dx, o.z + dz)) { o.x += dx; o.z += dz; } else if (go(o.x + dx, o.z)) o.x += dx; else if (go(o.x, o.z + dz)) o.z += dz; const f = this.floor(o.x, o.z, o.y + UP); if (f >= o.y - .02 || (o.vy <= 0 && f > o.y - .35 && o.vy > -1)) { o.fell = o.vy < -9 ? -o.vy : 0; o.y = f; o.vy = 0; } }
    const f = this.floor(o.x, o.z, o.y + UP); if (o.y > f + .001) { o.vy = (o.vy || 0) - 9.8 * dt; o.y += o.vy * dt; if (o.y <= f) { o.fell = o.vy < -9 ? -o.vy : 0; o.y = f; o.vy = 0; } }
  }
}
