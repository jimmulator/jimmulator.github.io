// The shape of the land: one table of heights, a point every four metres, two kilometres on a side. North is toward smaller z.
import { clamp, lerp, smooth, rng } from './math.js';
export const W = 2048, HN = W / 4 + 1, H = new Float32Array(HN * HN), WATER = 4;
const R = rng(1999), T = Array.from({ length: 65536 }, R);
export const noise = (x, z, s) => { x = x / s + 100; z = z / s + 100; const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (m, n) => T[((m & 255) + (n & 255) * 256 + s * 131) & 65535]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); };
// Where the giants stand. y is the height of the ground they stand on; r is how far it has been levelled; soft is how gently that ends.
export const SITES = {
  wall: { x: 1060, z: 1612, y: 12, r: 100, soft: 60, name: 'THE LONG WALL' }, stair: { x: 740, z: 1160, y: 14, r: 72, soft: 60, name: 'THE STAIR' }, cube: { x: 1330, z: 1120, y: 16, r: 42, soft: 50, name: 'THE WARM CUBE' },
  ring: { x: 480, z: 640, y: 14, r: 46, soft: 60, name: 'THE EYE' }, weight: { x: 1090, z: 700, y: 11, r: 52, soft: 80, name: 'THE WEIGHT' }, comb: { x: 1660, z: 800, y: 18, r: 90, soft: 60, name: 'THE COMB' }, low: { x: 1180, z: 1400, y: 13, r: 36, soft: 40, name: 'LOWFOLD' },
};
export const LAKE = { x: 965, z: 985, r: 105 }, TOWER = { x: 1024, z: -1700, h: 980 }, CAMPS = [[880, 1450], [610, 1330], [1500, 1330], [1210, 905], [640, 860], [880, 560], [1420, 560], [330, 1010], [1010, 1730], [1130, 1240]];
export const TRAILS = [[[1010, 1722], [1000, 1640], [1000, 1590], [1090, 1500], [1180, 1430]], [[1010, 1722], [1080, 1690], [1118, 1645]], [[1180, 1390], [1150, 1260], [1250, 1160], [1330, 1158]], [[1000, 1590], [890, 1450], [780, 1330], [742, 1222]], [[1330, 1158], [1260, 1000], [1210, 905], [1100, 770]], [[742, 1222], [640, 1240], [560, 1060], [640, 860], [520, 830], [430, 850]], [[1330, 1158], [1480, 1060], [1560, 900], [1600, 830]], [[1100, 770], [980, 660], [880, 560], [700, 600], [500, 660]]];
export const offTrail = (x, z) => { let d = 1e9; for (const t of TRAILS) for (let i = 0; i + 1 < t.length; i++) { const [a, b] = t[i], [c, e] = t[i + 1], u = c - a, v = e - b, k = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1); d = Math.min(d, Math.hypot(x - a - u * k, z - b - v * k)); } return d + noise(x, z, 14) * 3 - 1.5; };
const raw = (x, z) => {
  let y = 6 + noise(x, z, 260) * 26 + (noise(x, z, 90) - .5) * 14 + (noise(x, z, 28) - .5) * 3.2; const l = Math.hypot(x - LAKE.x, (z - LAKE.z) * 1.25) / LAKE.r + (noise(x, z, 50) - .5) * .5; y = lerp(WATER - 5, y, smooth(.55, 1.35, l));
  const e = Math.max(0, 150 - x, x - (W - 150)) / 150; y += e * e * 120 + smooth(1800, 2040, z) * 50; const c = smooth(210, 90, z + (noise(x, z, 60) - .5) * 70); y = lerp(y, -90, c); // the valley ends in the north at a drop full of cloud
  return y;
};
for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) { const x = i * 4, z = j * 4; let y = raw(x, z); for (const k in SITES) { const s = SITES[k], d = Math.hypot(x - s.x, z - s.z); if (d < s.r + s.soft) y = lerp(s.y, y, smooth(s.r, s.r + s.soft, d)); } H[j * HN + i] = y; }
for (const [x, z] of CAMPS) { const y = Math.max(WATER + 1.5, H[(z >> 2) * HN + (x >> 2)]); for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const k = ((z >> 2) + j) * HN + (x >> 2) + i; H[k] = lerp(y, H[k], smooth(9, 24, Math.hypot(i, j) * 4)); } }
