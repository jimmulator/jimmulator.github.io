// The painted sky: one long panorama, the way a cartridge would have carried it. It is a night sky
// at first glance. Look longer and it is the far side of somebody's bedroom.
import { clamp, lerp, smooth, rng, TAU } from './math.js';
export const SKY_W = 512, SKY_H = 192;
const hex = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
export function paintSky() {
  const W = SKY_W, H = SKY_H, R = rng(77), P = Array.from({ length: 4096 }, R), o = new Float32Array(W * H * 3);
  const n = (x, y, w) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => P[((((a % w) + w) % w) * 57 + (b & 63) * 131) & 4095]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  const f = (x, y, w, h, k = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < k; i++) { s += a * n(x / W * w, y / H * h, w); t += a; a *= .5; w *= 2; h *= 2; } return s / t; };
  const G = [[0, '0c1048'], [.3, '20288c'], [.55, '5444b0'], [.75, 'a860b8'], [.9, 'f090a8'], [1, 'ffc8a0']].map(([a, c]) => [a, hex(c)]), grad = v => { let i = 0; while (i < G.length - 2 && v > G[i + 1][0]) i++; const [a, c] = G[i], [b, d] = G[i + 1], t = clamp((v - a) / (b - a), 0, 1); return c.map((q, k) => lerp(q, d[k], t)); };
  const over = (i, c, a) => { a = clamp(a, 0, 1); for (let k = 0; k < 3; k++) o[i + k] = lerp(o[i + k], c[k], a); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3, warp = (f(x, y, 6, 4) - .5) * 34, v = y / H, c = grad(clamp(v + (f(x, y, 10, 20, 2) - .5) * .12, 0, 1)); o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2];
    // Big slow clouds, laid on in three passes: shadow, body, lit edge.
    for (const [w, h, lo, hi, a, d, b, l] of [[5, 5, .1, .5, .7, '2c2c7c', '6858b8', 'b898e0'], [8, 9, .42, .86, .85, '5c3c98', 'b070c0', 'ffc0c8']]) { const band = smooth(lo, lo + .16, v) * smooth(hi, hi - .14, v), q = f(x + warp, y * 1.7 + warp * .4, w, h) + band * .16 - .16, q2 = f(x + warp + 5, y * 1.7 + warp * .4 + 9, w, h) + band * .16 - .16, m = smooth(.48, .6, q) * band; const t = clamp((q - q2) * 7 + .45, 0, 1); const A = hex(d), B = hex(b), L = hex(l); over(i, t < .5 ? A.map((z, k) => lerp(z, B[k], t * 2)) : B.map((z, k) => lerp(z, L[k], t * 2 - 1)), m * a); }
  }
  // Furniture on the horizon, blue with distance. u is a fraction of the way round; 0.5 is straight ahead.
  const col = hex('6c4ca4'), col2 = hex('8460b4'), box = (u0, u1, top, c, a = .8) => { for (let y = Math.floor(H * top); y < H; y++) for (let x = Math.floor(u0 * W); x < u1 * W; x++) { const i = (y * W + ((x % W) + W) % W) * 3, e = Math.min(x - u0 * W, u1 * W - x, y - H * top); over(i, c.map(v => v * (.85 + .3 * f(x, y, 24, 30, 2))), a * smooth(-.5, 2.5, e) * smooth(1.05, .78, y / H) + 0); } };
  box(.60, .685, .40, col); box(.594, .691, .385, col2); box(.645, .649, .44, hex('4c3484'), .5); box(.12, .3, .66, col); box(.112, .308, .645, col2); box(.17, .185, .5, col); box(.235, .25, .5, col); box(.17, .25, .485, col2, .7);
  // A window as tall as the weather, with a paler night behind it.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = x / W, v = y / H, a = (u - .415) / .038, b = (v - .5) / .27; if (Math.abs(a) > 1.5 || Math.abs(b) > 1.25) continue; const arch = b < -.4 ? Math.hypot(a, (b + .4) / .6) : Math.max(Math.abs(a), b), i = (y * W + x) * 3; if (arch < 1) { const bar = Math.abs(a) < .05 || Math.abs(b - .05) < .035; over(i, bar ? hex('58409c') : hex('a8e0f0').map((q, k) => lerp(q, [255, 240, 200][k], smooth(-.6, 1, b))), .82); } else if (arch < 1.13) over(i, hex('58409c'), .85); }
  const im = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { for (let k = 0; k < 3; k++) im[i * 4 + k] = clamp(o[i * 3 + k], 0, 255); im[i * 4 + 3] = 255; } return im;
}

// The sky over world two: evening that never quite gets on with being night, clouds like furniture under sheets,
// and, very faint, the bars of something it is all inside.
export function paintEvening() {
  const W = SKY_W, H = SKY_H, R = rng(301), P = Array.from({ length: 4096 }, R), o = new Float32Array(W * H * 3);
  const n = (x, y, w) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => P[((((a % w) + w) % w) * 57 + (b & 63) * 131) & 4095]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  const f = (x, y, w, h, k = 3) => { let s = 0, a = .5, t = 0; for (let i = 0; i < k; i++) { s += a * n(x / W * w, y / H * h, w); t += a; a *= .5; w *= 2; h *= 2; } return s / t; };
  const G = [[0, '2c5cb4'], [.3, '5c94dc'], [.52, '98b8f0'], [.7, 'd8b8f0'], [.84, 'ffc4d4'], [.94, 'ffe0b0'], [1, 'fff4c8']].map(([a, c]) => [a, hex(c)]), grad = v => { let i = 0; while (i < G.length - 2 && v > G[i + 1][0]) i++; const [a, c] = G[i], [b, d] = G[i + 1], t = clamp((v - a) / (b - a), 0, 1); return c.map((q, k) => lerp(q, d[k], t)); };
  const over = (i, c, a) => { a = clamp(a, 0, 1); for (let k = 0; k < 3; k++) o[i + k] = lerp(o[i + k], c[k], a); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 3, c = grad(clamp(y / H + (f(x, y, 7, 14, 2) - .5) * .08, 0, 1)); o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; const u = (x / W * 26) % 1, bar = smooth(.09, .05, Math.abs(u - .5)); if (bar) over(i, hex('ffffff'), bar * .13 * smooth(.02, .3, y / H)); }
  // Heaped clouds: round lumps stacked into towers, each lit from the upper left, nearer rows over farther ones.
  for (const [row, N, base, tall, a, lo, mid, hi] of [[0, 15, .80, .30, .75, 'a8a0e0', 'd8c0f0', 'ffe0e4'], [1, 13, .92, .30, .9, '9c98dc', 'e4c4ec', 'fff0dc'], [2, 18, 1.0, .20, 1, 'b8a4e0', 'f8d0dc', 'fffae8']]) for (let c = 0; c < N; c++) {
    const cx = (c + R() * .7) / N * W, h = tall * (.45 + R() * .6), A = hex(lo), B = hex(mid), C = hex(hi); for (let b = 0; b < 16; b++) { const t = b / 15, r = (1 - t * .62) * (9 + R() * 9) * (1 + row * .12), px = cx + (R() - .5) * 46 * (1 - t * .8), py = (base - h * t) * H; for (let y = Math.max(0, Math.floor(py - r)); y < Math.min(H, py + r); y++) for (let x = Math.floor(px - r); x < px + r; x++) { const u = (x - px) / r, v = (y - py) / r, d = u * u + v * v; if (d > 1) continue; const l = clamp(.55 - u * .3 - v * .55 + (f(((x % W) + W) % W, y, 20, 16, 2) - .5) * .5, 0, 1), i = (y * W + ((x % W) + W) % W) * 3; over(i, l < .5 ? A.map((q, k) => lerp(q, B[k], l * 2)) : B.map((q, k) => lerp(q, C[k], l * 2 - 1)), a * smooth(1, .72, d)); } }
  }
  const im = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { for (let k = 0; k < 3; k++) im[i * 4 + k] = clamp(o[i * 3 + k], 0, 255); im[i * 4 + 3] = 255; } return im;
}
// World three: rain coming in from the west, and the glow of a town that has gone to bed.
export function paintRainy() {
  const W = SKY_W, H = SKY_H, R = rng(911), P = Array.from({ length: 4096 }, R), im = new Uint8Array(W * H * 4);
  const n = (x, y, w) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => P[((((a % w) + w) % w) * 57 + (b & 63) * 131) & 4095]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); }, f = (x, y, w, h, k = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < k; i++) { s += a * n(x / W * w, y / H * h, w); t += a; a *= .5; w *= 2; h *= 2; } return s / t; };
  const G = [[0, '101c48'], [.35, '1c3c70'], [.6, '386890'], [.78, '7c7c98'], [.9, 'd89870'], [1, 'ffc880']].map(([a, c]) => [a, hex(c)]), grad = v => { let i = 0; while (i < G.length - 2 && v > G[i + 1][0]) i++; const [a, c] = G[i], [b, d] = G[i + 1], t = clamp((v - a) / (b - a), 0, 1); return c.map((q, k) => lerp(q, d[k], t)); }, dark = hex('141c40'), pale = hex('8c94b8');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = y / H, d = f(x, y, 5, 9), e = f(x, y + 9, 5, 9), k = smooth(.44, .68, d) * smooth(1.02, .6, v), l = clamp((d - e) * 5 + .35, 0, 1), c = grad(clamp(v + (d - .5) * .1, 0, 1)), i = (y * W + x) * 4, veil = smooth(.56, .74, f(x + y * .5, y * .3, 24, 6, 2)) * smooth(.35, .8, v) * .22; for (let q = 0; q < 3; q++) im[i + q] = clamp(lerp(lerp(c[q], lerp(dark[q], pale[q], l), k * .8), pale[q], veil), 0, 255); im[i + 3] = 255; } return im;
}
// World four: there is no sky under a bed. There is dark, and a strip of light where the floor ends.
export function paintUnder() {
  const W = SKY_W, H = SKY_H, R = rng(77), P = Array.from({ length: 4096 }, R), im = new Uint8Array(W * H * 4), n = (x, y, w) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => P[((((a % w) + w) % w) * 57 + (b & 63) * 131) & 4095]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  const G = [[0, '180c38'], [.45, '341850'], [.7, '5c2c70'], [.86, '6c4c98'], [.95, '58a0b0'], [1, 'a0f0e0']].map(([a, c]) => [a, hex(c)]); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = clamp(y / H + (n(x / W * 12, y / H * 7, 12) - .5) * .08, 0, 1); let i = 0; while (i < G.length - 2 && v > G[i + 1][0]) i++; const [a, c] = G[i], [b, d] = G[i + 1], t = clamp((v - a) / (b - a), 0, 1), k = .86 + n(x / W * 26, y / H * 14, 26) * .28, q = (y * W + x) * 4; for (let z = 0; z < 3; z++) im[q + z] = clamp(lerp(c[z], d[z], t) * k, 0, 255); im[q + 3] = 255; } return im;
}
// World five: the inside of an eyelid with the morning behind it.
export function paintAlmost() {
  const W = SKY_W, H = SKY_H, R = rng(91), P = Array.from({ length: 4096 }, R), im = new Uint8Array(W * H * 4), n = (x, y, w) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => P[((((a % w) + w) % w) * 57 + (b & 63) * 131) & 4095]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  const G = [[0, '4c3c84'], [.35, '7858a0'], [.62, 'b078ac'], [.82, 'e8a4a4'], [.94, 'ffd0a0'], [1, 'fff0c8']].map(([a, c]) => [a, hex(c)]); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = clamp(y / H + (n(x / W * 10, y / H * 5, 10) - .5) * .12, 0, 1); let i = 0; while (i < G.length - 2 && v > G[i + 1][0]) i++; const [a, c] = G[i], [b, d] = G[i + 1], t = clamp((v - a) / (b - a), 0, 1), k = .9 + n(x / W * 20, y / H * 12, 20) * .2, q = (y * W + x) * 4; for (let z = 0; z < 3; z++) im[q + z] = clamp(lerp(c[z], d[z], t) * k, 0, 255); im[q + 3] = 255; } return im;
}
