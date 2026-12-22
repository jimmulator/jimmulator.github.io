// Every surface in the room, painted here: 64x64 texels in 16 colours, like a PS1 texture page.
// Alpha is a code, not opacity: 0 = hole, 128 = lit by the room, 255 = glows.
import { clamp, lerp, rng, TAU } from './math.js';
export const S = 64;
export const hex = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
export const ramp = (cols, t) => { const c = cols.map(hex); t = clamp(t, 0, .9999) * (c.length - 1); const i = Math.floor(t); return c[i].map((v, k) => lerp(v, c[i + 1][k], t - i)); };
export const lit = c => [...c, 255], HOLE = [0, 0, 0, 0], inside = (x, y, a, b, c, d) => x >= a && x < c && y >= b && y < d;
// Tileable value noise; w, h = cells across the tile.
function noiser(seed) {
  const R = rng(seed), P = Array.from({ length: 4096 }, R), n = (x, y, w, h) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => P[((((a % w) + w) % w) * 57 + (((b % h) + h) % h) * 131 + w * 17) & 4095]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  return (x, y, w, h = w, o = 3) => { let s = 0, a = .55, t = 0; for (let k = 0; k < o; k++) { s += a * n(x / S * w, y / S * h, w, h); t += a; a *= .55; w *= 2; h *= 2; } return s / t; };
}
const defs = [], names = []; export const TEX = {};
export const paint = name => defs[TEX[name]][0], def = (name, fn, after) => { if (name in TEX) throw Error('two textures called ' + name); TEX[name] = defs.length; defs.push([fn, after]); names.push(name); };

def('plain', () => [128, 128, 128]);
def('moths', (x, y, n, r) => { // wallpaper: rows of moths, wings folded or open
  const row = y >> 5, u = ((x + row * 16) % 32) - 15.5, v = (y % 32) - 15, a = Math.abs(u), stripe = (x >> 3) & 1 ? .06 : 0, base = ramp(['4a3a44', '62505a', '7a6468'], n(x, y, 6) * .7 + r() * .12 + stripe);
  const up = a > .5 && a < 14 && v > -2 - a * .55 && v < 3 - a * .22 + Math.sin(a * 1.3) * .5, low = Math.hypot((a - 5) / 4.6, (v - 6) / 5) < 1 && v > 1.5, feeler = v < -4 && v > -10 && Math.abs(a + v * .62 + 1) < .7;
  if (a < 1.3 && v > -5 && v < 9) return ramp(['5a4438', 'a48464'], .5 + .4 * Math.sin(v * 2)); if (feeler) return hex('a48464'); if (!up && !low) return base; const spot = Math.hypot(a - (up ? 8.5 : 5), v - (up ? -2.5 : 6.5)); if (spot < 1.1) return hex('2c2430'); if (spot < 2) return hex('c8a470'); return ramp(['6c5450', '8c6c5c', 'a88468'], n(x, y, 12) * .7 + (up && Math.abs(v + 2 + a * .55) < 1.4 ? -.3 : .15)); });
def('panelling', (x, y, n, r) => { const e = x % 16; return ramp(['2a1a18', '4a2e24', '6a4430', '845a3c'], n(x, y, 14, 2) * .8 + r() * .1 - (e < 1 ? .6 : e < 2 ? -.15 : 0) - (y < 2 ? -.3 : 0)); });
def('shag', (x, y, n, r) => { const d = Math.abs((x + 32) % 64 - 32) + Math.abs(y - 32), ring = d % 32 < 5; return ramp(ring ? ['8a4a2c', 'b8683c', 'd48c50'] : ['3c2830', '5a3a3c', '744c44'], n(x, y, 20) * .6 + r() * .5 - .05); });
def('veneer', (x, y, n, r) => ramp(['3c2014', '64381e', '8a5430', 'a46c40'], .5 + .35 * Math.sin((y + 14 * n(x, y, 2, 3, 2)) * .55) * n(x, y, 3) + (n(x, y, 3, 20) - .5) * .7 + r() * .06));
def('grille', (x, y, n, r) => { const v = ((x + y) & 3) < 2 !== ((x - y) & 3) < 2; return ramp(['241c18', '5c4a34', '9a8058'], (v ? .75 : .2) + r() * .15); });
def('faceplate', (x, y, n, r) => ramp(['5c564c', '8c8474', 'b0a894'], .5 + (n(x, y, 2, 40) - .5) * .8 + r() * .05));
def('dial', (x, y, n, r) => { const d = Math.hypot(x - 31.5, y - 31.5); if (d > 31) return HOLE; if (d > 28) return hex('c8c0ac'); if (d < 15) return ramp(['3a3432', '6a6258', '9a9080'], .5 + .4 * Math.sin(Math.atan2(y - 31.5, x - 31.5) * 14)); return hex('1c181c'); }, (px, text) => { for (let i = 0; i < 12; i++) { const a = (i / 12 - .25) * TAU, on = i < 5; if (on) text(i + 1, 29 + Math.cos(a) * 21.5, 28 + Math.sin(a) * 21.5, lit(hex('f4c878'))); else px(31.5 + Math.cos(a) * 21.5, 31.5 + Math.sin(a) * 21.5, hex('887c68')); } });
def('knob', (x, y, n, r) => { const d = Math.hypot(x - 31.5, y - 31.5) / 32, a = Math.atan2(y - 31.5, x - 31.5); if (d > 1) return HOLE; if (Math.abs(x - 31.5) < 3 && y < 26) return hex('f0dca8'); return ramp(['26201e', '544a42', '8c8070', 'c4b8a0'], (d > .8 ? .35 + .3 * Math.sin(a * 20) : .5 + .35 * Math.sin(a * 2 + .8)) + r() * .08); });
def('recorder', (x, y, n, r) => { if (y < 3 || y > 60) return hex('17151a'); if (inside(x, y, 5, 12, 40, 30)) return ramp(['08080c', '1c1a22', '3a3844'], y < 14 ? .9 : .15 + n(x, y, 4, 2) * .3); if (inside(x, y, 44, 12, 60, 28)) return hex('0c0c0c'); if (y > 38 && y < 50 && x > 5 && x < 58) return x % 9 < 7 ? ramp(['4a4850', '706c74'], y < 40 ? 1 : .3) : hex('17151a'); return ramp(['26242c', '34323c'], n(x, y, 3, 30) + r() * .1); });
def('digits', () => hex('0c0c0c'), (px, text) => { for (const [i, c] of [...'12:00'].entries()) text(c, 3 + i * 12, 24, lit(hex('60ffb0')), 2); });
def('drape', (x, y, n, r) => ramp(['2c1820', '4c2430', '743440', '94484c'], .5 + .42 * Math.sin(x / S * TAU * 5 + n(x, y, 3, 2) * 2) + (n(x, y, 12, 4) - .5) * .3));
def('outside', (x, y, n, r) => { // hills, one lit window a long way off, and cloud
  const h = 44 + Math.sin(x * .11) * 5 + Math.sin(x * .27 + 1) * 2; if (Math.abs(x - 41) < 1.5 && Math.abs(y - 50) < 1.5) return lit(hex('ffc868')); if (y > h) return lit(ramp(['06070e', '0c0f1a'], n(x, y, 10))); return lit(ramp(['0c1020', '16203a', '283858', '3c5070'], n(x, y, 3, 5) * .6 + y / 110 - .05)); });
def('rain', (x, y, n, r) => { const c = Math.floor(x / 4), R = rng(c * 13 + 5), at = R() * 64, len = 5 + R() * 9; return x % 4 === 1 && (y + 64 - at) % 64 < len ? lit(hex('3c5478')) : HOLE; });
def('paintwork', (x, y, n, r) => { const px = x % 32, py = y % 32, edge = px < 4 || py < 4 || px > 27 || py > 27; return ramp(['5a544c', '847a6c', 'a89c88'], n(x, y, 9, 3) * .5 + (edge ? .4 : .22) + (px === 4 || py === 4 ? -.35 : 0) + r() * .06); });
def('trim', (x, y, n, r) => ramp(['4c443c', '7c7060', '9c907c'], .25 + n(x, y, 16, 3) * .4 + (y % 32 < 3 ? -.3 : y % 32 < 8 ? .35 : 0)));
def('underdoor', (x, y) => lit(ramp(['5a2c10', 'c87830', 'ffd890'], 1 - Math.abs(y - 40) / 36)));
def('onair', (x, y) => inside(x, y, 2, 16, 62, 48) ? lit(hex('d42820')) : hex('2a2024'), (px, text) => { text('ON', 21, 19, lit(hex('ffe8d0')), 2); text('AIR', 16, 34, lit(hex('ffe8d0')), 2); });
def('offair', (x, y) => hex(inside(x, y, 2, 16, 62, 48) ? '3c1818' : '2a2024'), (px, text) => { text('ON', 21, 19, hex('6c3c34'), 2); text('AIR', 16, 34, hex('6c3c34'), 2); });
def('corduroy', (x, y, n, r) => ramp(['2c2c24', '4a4a38', '66644a', '7e7a58'], .5 + .28 * Math.sin(x / S * TAU * 16) + (n(x, y, 5) - .5) * .5 + r() * .08));
def('family', (x, y, n, r) => { // everybody is here, and nobody has a face
  if (x < 4 || y < 4 || x > 59 || y > 59) return ramp(['6a4c24', 'a8843c', 'd8b860'], n(x, y, 10) + (x < 2 || y < 2 ? .2 : -.1)); for (const [a, b, s, c] of [[31, 38, .72, '8a7a40'], [20, 26, 1, '4a5870'], [42, 24, 1.05, '7a4a44']]) { const dx = (x - a) / s, dy = (y - b) / s; if (Math.hypot(dx, dy * .85) < 6.5) return dy < -3 ? hex('3a2820') : ramp(['c89878', 'e4bc98'], .7 - dy * .06 + r() * .1); if (dy > 6 && Math.abs(dx) < 4 + Math.min(6, dy - 6)) return hex(c); } return ramp(['5c6c64', '8c9884'], y / 64 + n(x, y, 3) * .3); });
def('seaside', (x, y, n, r) => { if (x < 4 || y < 4 || x > 59 || y > 59) return hex(x < 2 || y < 2 ? '5c5048' : '3a322e'); if (inside(x, y, 29, 20, 35, 41)) return hex((y >> 2) & 1 ? 'b84838' : 'e0d4bc'); if (inside(x, y, 28, 15, 36, 20)) return lit(hex('ffe49c')); if (y > 40) return ramp(['24485c', '38708c', '84a8a4'], n(x, y, 4, 12)); return ramp(['d08c68', 'e0b088', '88889c'], 1 - y / 44 + n(x, y, 3) * .2); });
def('console', (x, y, n, r) => { const d = Math.hypot(x - 24, y - 32); if (Math.abs(d - 20) < 1) return hex('5c5c60'); if (d < 4) return hex('74747a'); for (const yy of [16, 46]) if (Math.hypot(x - 54, y - yy) < 5) return ramp(['58585e', '9c9ca2'], .5 + (x - 54 + y - yy) / 14); return ramp(['84848a', '9a9a9e', 'aaaaae'], n(x, y, 8) * .4 + .3 + r() * .1); });
def('cases', (x, y, n, r) => { const k = y >> 4, c = [['1c1c24', '34343e'], ['5c2024', '8c3430'], ['203c50', '34607c'], ['544420', '8c7434']][k]; if (y % 16 === 0) return hex('08080a'); return ramp(c, .4 + n(x, y, 10, 4) * .3 + (y % 16 === 1 ? .4 : 0)); }, (px, text) => { ['LAST LAP', 'SLEEPER', 'TIDEWAY', 'HOLLOW'].forEach((s, i) => text(s, 6, i * 16 + 5, hex('d8ccb0'))); });
def('china', (x, y, n, r) => y > 26 && y < 36 ? ramp(['34586c', '4c7c90'], (x >> 2) & 1) : ramp(['988c7c', 'c8bca8', 'e4dcc8'], .6 + Math.sin(x / S * TAU) * .3 + r() * .08));
def('foil', (x, y, n, r) => ramp(['4c5058', '949ca8', 'd8e0e8'], n(x, y, 9) * 1.3 - .15 + r() * .1));
def('remote', (x, y, n, r) => { const c = x % 21, d = y % 11, k = inside(c, d, 5, 3, 16, 9) && y > 14; if (inside(x, y, 24, 4, 40, 10)) return hex('b83028'); return k ? ramp(['7c7868', 'c4bca4'], d < 5 ? 1 : .5) : ramp(['1c1a1e', '2e2c32'], n(x, y, 12) + r() * .1); });
def('palm', (x, y, n, r) => ramp(['7c5440', 'a87858', 'c89874'], n(x, y, 6) * .7 + .15 + r() * .1));
def('sleeve', (x, y, n, r) => ramp(['24303c', '3a4c5c', '506474'], .4 + n(x, y, 24, 6) * .5 + (y % 8 === 0 ? -.3 : 0)));
def('hair', (x, y, n, r) => ramp(['140e10', '2c2020', '4a3630'], n(x, y, 18, 3) + r() * .1));
def('visitor', (x, y, n, r) => { // too tall for the doorway
  const a = Math.abs(x - 32); if (Math.hypot((x - 34) / 4.6, (y - 8) / 6.5) < 1) return ramp(['1a1a20', '3a3a44'], n(x, y, 8) * .8); if (y < 13 || y > 63) return HOLE; if (a < 3 && y < 17) return hex('16161c'); const w = y < 20 ? (y - 13) * 1.7 : y < 38 ? 11 - (y - 20) * .16 : 7; if (a < w && !(y > 40 && a < 1)) return ramp(['0c0c10', '1c1c24'], n(x, y, 6)); return Math.abs(a - 12 + (y - 20) * .03) < 1.6 && y > 18 && y < 50 ? hex('121218') : HOLE; });
def('moon', (x, y, n, r) => { const dx = (x - 31.5) / 30, dy = (y - 31.5) / 30, d = Math.hypot(dx, dy); if (d > 1) return HOLE; return lit(ramp(['4c5478', '8c98b8', 'd0d8e0', 'f4f8f4'], .95 - (n(x, y, 4) - .3) * .9 - Math.max(0, dx * .7 + .2) - ((y >> 1) & 1 ? .07 : 0))); }); // with scan lines, like something received
def('glow', (x, y) => { const v = Math.max(0, 1 - Math.hypot(x - 31.5, y - 31.5) / 31); return [v, v, v].map(c => c * v * 255); });

// 5x7 column font, ASCII 32..90.
const F = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43'.split(' ');
export function text(px, str, x, y, col, sc = 1) { for (const ch of String(str).toUpperCase()) { const g = F[ch.charCodeAt(0) - 32]; if (g) for (let c = 0; c < 5; c++) { const b = parseInt(g.substr(c * 2, 2), 16); for (let r = 0; r < 7; r++) if (b >> r & 1) for (let i = 0; i < sc; i++) for (let j = 0; j < sc; j++) px(x + c * sc + i, y + r * sc + j, col); } x += 6 * sc; } }
export const textW = (s, sc = 1) => String(s).length * 6 * sc - sc;

function quantise(img) { // median cut to 16 colours, alpha codes untouched
  const all = []; for (let i = 0; i < img.length; i += 4) if (img[i + 3]) all.push([img[i], img[i + 1], img[i + 2], i]); const boxes = [all];
  while (boxes.length < 16) { let bi = -1, bs = 0, bc = 0; boxes.forEach((b, i) => { if (b.length > 1) for (let c = 0; c < 3; c++) { let lo = 255, hi = 0; for (const p of b) { lo = Math.min(lo, p[c]); hi = Math.max(hi, p[c]); } const s = (hi - lo) * Math.sqrt(b.length); if (s > bs) bs = s, bi = i, bc = c; } }); if (bi < 0) break; const b = boxes[bi].sort((a, c) => a[bc] - c[bc]), m = b.length >> 1; boxes.splice(bi, 1, b.slice(0, m), b.slice(m)); }
  for (const b of boxes) for (let c = 0; c < 3; c++) { let a = 0; for (const p of b) a += p[c] / b.length; for (const p of b) img[p[3] + c] = Math.round(a / 8.226) * 8.226; }
}
export function paintAll() {
  const out = new Uint8Array(S * S * 4 * defs.length);
  defs.forEach(([fn, after], k) => {
    const img = out.subarray(k * S * S * 4, (k + 1) * S * S * 4), n = noiser(k * 7 + 1009), r = rng(k + 501); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = fn(x, y, n, r); img.set([c[0], c[1], c[2], c[3] ?? 128], (y * S + x) * 4); }
    const px = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < S && y < S) img.set([c[0], c[1], c[2], c[3] ?? 128], (y * S + x) * 4); }; after?.(px, (s, x, y, c, sc) => text(px, s, Math.round(x), Math.round(y), c, sc)); quantise(img);
  });
  return { data: out, layers: defs.length, names };
}
