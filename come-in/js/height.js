// The shape of the land: one table of heights, a point every four metres, two kilometres on a side. North is toward smaller z.
import { clamp, lerp, smooth, rng } from './math.js';
import { ROOMS, HOLES, floorAt, roof, key } from './plan.js';
export const W = 2048, HN = W / 4 + 1, H = new Float32Array(HN * HN), WATER = 4;
const R = rng(1999), T = Array.from({ length: 65536 }, R);
export const noise = (x, z, s) => { x = x / s + 100; z = z / s + 100; const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (m, n) => T[((m & 255) + (n & 255) * 256 + s * 131) & 65535]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); };
// Where the giants stand. y is the height of the ground they stand on; r is how far it has been levelled; soft is how gently that ends.
export const SITES = {
  wall: { x: 1060, z: 1612, y: 12, r: 100, soft: 60, name: 'THE LONG WALL' }, stair: { x: 740, z: 1160, y: 14, r: 72, soft: 60, name: 'THE STAIR' }, cube: { x: 1330, z: 1120, y: 16, r: 42, soft: 50, name: 'THE WARM CUBE' },
  ring: { x: 480, z: 640, y: 14, r: 46, soft: 60, name: 'THE EYE' }, weight: { x: 1090, z: 700, y: 11, r: 52, soft: 80, name: 'THE WEIGHT' }, comb: { x: 1660, z: 800, y: 18, r: 90, soft: 60, name: 'THE COMB' }, low: { x: 1180, z: 1400, y: 13, r: 36, soft: 40, name: 'LOWFOLD' },
};
export const LAKE = { x: 965, z: 985, r: 105 }, TOWER = { x: 1024, z: -1700, h: 980 }, CAMPS = [[924, 1500], [610, 1330], [1500, 1330], [1192, 868], [640, 860], [828, 604], [1376, 684], [330, 1010], [1010, 1730], [1132, 1270]];
export const TRAILS = [[[1010, 1722], [1000, 1640], [1000, 1590], [1024, 1544], [1058, 1528]], [[1010, 1722], [1080, 1690], [1118, 1645]], [[1000, 1590], [950, 1556], [924, 1540]], [[1180, 1390], [1164, 1410], [1146, 1414]], [[1330, 1166], [1318, 1155], [1284, 1162]], [[1330, 1166], [1364, 1140], [1362, 1108], [1362, 1096]], [[1208, 918], [1180, 896], [1144, 886]], [[1144, 758], [1120, 744], [1080, 728], [1030, 640]], [[1120, 744], [1090, 757]], [[1120, 744], [1154, 712]],
  [[784, 1234], [774, 1222], [768, 1214]], [[784, 1234], [690, 1280], [610, 1330]], [[676, 878], [664, 849], [626, 844]], [[534, 844], [500, 832], [430, 850]], [[554, 640], [506, 668], [480, 656]], [[1340, 658], [1352, 610], [1420, 560]], [[1554, 752], [1556, 790], [1561, 815]], [[1512, 878], [1536, 840], [1561, 815]], [[1512, 1126], [1498, 1220], [1500, 1330]]];
export const offTrail = (x, z) => { let d = 1e9; for (const t of TRAILS) for (let i = 0; i + 1 < t.length; i++) { const [a, b] = t[i], [c, e] = t[i + 1], u = c - a, v = e - b, k = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1); d = Math.min(d, Math.hypot(x - a - u * k, z - b - v * k)); } return d + noise(x, z, 14) * 3 - 1.5; };
// The country between: a gorge from the lake out to the east, high woods in the west, a marsh below the stair, and stepped hills beyond the cube.
const GORGE = [[1050, 1000], [1130, 1100], [1212, 1172], [1238, 1262], [1292, 1342], [1430, 1392], [1700, 1400], [1960, 1440]];
const along = (x, z, P) => { let d = 1e9; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], u = P[i + 1][0] - a, v = P[i + 1][1] - b, k = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1); d = Math.min(d, Math.hypot(x - a - u * k, z - b - v * k)); } return d; };
const country = (x, z, y) => {
  const w = noise(x, z, 40) * 18; y += 24 * smooth(210, 90, Math.hypot(x - 590, (z - 1340) * 1.1) + w) + 15 * smooth(170, 60, Math.hypot(x - 330, z - 860) + w);
  const e = smooth(1380, 1460, x) * smooth(860, 920, z) * smooth(1480, 1400, z) * .85; if (e > 0) { const t = y / 7, f = Math.floor(t); y = lerp(y, (f + smooth(.35, .95, t - f)) * 7 + 2, e); }
  y = lerp(WATER - .7 + noise(x, z, 17) * 2.3, y, smooth(70, 125, Math.hypot(x - 862, z - 1090) + w)); return lerp(WATER - .5, y, smooth(7, 40, along(x, z, GORGE) + w * .5));
};
const raw = (x, z) => {
  let y = 6 + noise(x, z, 260) * 26 + (noise(x, z, 90) - .5) * 14 + (noise(x, z, 28) - .5) * 3.2; y = country(x, z, y); const l = Math.hypot(x - LAKE.x, (z - LAKE.z) * 1.25) / LAKE.r + (noise(x, z, 50) - .5) * .5; y = lerp(WATER - 5, y, smooth(.55, 1.35, l));
  const e = Math.max(0, 150 - x, x - (W - 150)) / 150; y += e * e * 120 + smooth(1800, 2040, z) * 50; const c = smooth(210, 90, z + (noise(x, z, 60) - .5) * 70); y = lerp(y, -90, c); // the valley ends in the north at a drop full of cloud
  return y;
};
for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) { const x = i * 4, z = j * 4; let y = raw(x, z); for (const k in SITES) { const s = SITES[k], d = Math.hypot(x - s.x, z - s.z); if (d < s.r + s.soft) y = lerp(s.y, y, smooth(s.r, s.r + s.soft, d)); } H[j * HN + i] = y; }
for (const [x, z] of CAMPS) { const y = Math.max(WATER + 1.5, H[(z >> 2) * HN + (x >> 2)]); for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const k = ((z >> 2) + j) * HN + (x >> 2) + i; H[k] = lerp(y, H[k], smooth(9, 24, Math.hypot(i, j) * 4)); } }
// The halls: hills go over the buried ones, the ground is levelled for those that stand on it and kept clear of those on legs.
const off = (q, x, z) => Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1)), each = (how, reach, f) => { for (const q of ROOMS) if (q.how === how) { const R = q.soft || reach; for (let j = Math.floor((q.z0 - R) / 4); j <= (q.z1 + R) / 4; j++) for (let i = Math.floor((q.x0 - R) / 4); i <= (q.x1 + R) / 4; i++) { const d = off(q, i * 4, j * 4); if (d <= R && i >= 0 && j >= 0 && i < HN && j < HN) f(q, i * 4, j * 4, j * HN + i, smooth(0, R, d)); } } };
each('under', 36, (q, x, z, k, t) => { H[k] = Math.max(H[k], lerp(roof(q) + 3.5 + noise(x, z, 20) * 3, H[k], t)); });
each('air', 20, (q, x, z, k, t) => { const y = floorAt(q, x, z) - (q.id === 'span' ? 1.6 : 4.5); if (H[k] > y) H[k] = lerp(y, H[k], t); });
each('up', 26, (q, x, z, k, t) => { H[k] = lerp(floorAt(q, x, z) - (q.open || q.glass ? 0 : .08), H[k], t); });
for (const q of ROOMS) if (off(q, 0, 0) >= 0) for (let z = q.z0; z < q.z1; z += 4) for (let x = q.x0; x < q.x1; x += 4) { const c = [[0, 0], [4, 0], [0, 4], [4, 4]].map(([a, b]) => H[((z + b) >> 2) * HN + ((x + a) >> 2)]), lo = Math.min(...c), hi = Math.max(...c), top = roof(q) + 1, f = floorAt(q, x + 2, z + 2); if (hi > f + .3 && !q.open && !q.glass) HOLES.set(key(x, z), lo >= top ? top : 1e9); }
