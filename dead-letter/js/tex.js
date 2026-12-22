// Every surface in Goodnight, Pim is painted here at 64x64, softened and saturated the way a
// cartridge texture was, and blurred again by the renderer's three-point filter.
// Alpha is a code, not opacity: 0 = hole, 128 = lit by the world, 255 = glows.
import { clamp, lerp, rng, TAU } from './math.js';
export const S = 64;
export const hex = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
export const mix = (a, b, t) => { t = clamp(t, 0, 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
// Tileable value noise; px,py = cells across the tile.
function noiser(seed) {
  const R = rng(seed), P = Array.from({ length: 4096 }, R);
  const n = (x, y, w, h) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => P[((((a % w) + w) % w) * 57 + (((b % h) + h) % h) * 131 + w * 17) & 4095]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  return (x, y, w, h = w, o = 3) => { let s = 0, a = .55, t = 0; for (let k = 0; k < o; k++) { s += a * n(x / S * w, y / S * h, w, h); t += a; a *= .55; w *= 2; h *= 2; } return s / t; };
}
const defs = {}, order = [], marks = {}; export const TEX = {};
export const def = (name, fn, mark) => { if (name in TEX) throw Error('two textures called ' + name); TEX[name] = order.length; order.push(name); defs[name] = fn; if (mark) marks[name] = mark; };
export const ramp = (cols, t) => { const c = cols.map(hex); if (c.length < 2) return c[0]; t = clamp(t, 0, .9999) * (c.length - 1); const i = Math.floor(t); return mix(c[i], c[i + 1], t - i); };
export const HOLE = [0, 0, 0, 0], glow = c => [...(typeof c === 'string' ? hex(c) : c), 255];
export const R2 = (x, y, a, b) => Math.hypot(x - a, y - b);
export const cloth = (n, x, y, r) => .5 + (n(x, y, 6) - .5) * .5 + ((x + y) & 1 ? .07 : -.07) + (r() - .5) * .16;
export const dim = (c, k) => c.map(v => v * k);

def('plain', () => [128, 128, 128]);

// --- the quilt: eight patches, each with a running stitch round its edge ---------
const patch = (name, fn) => def(name, (x, y, n, r) => {
  const e = Math.min(x, y, 63 - x, 63 - y); if (e < 1) return hex('1e1830');
  if (e === 4 && ((x + y) % 8 < 5)) return hex('f4e6c8');
  const c = fn(x, y, n, r), k = .82 + .36 * cloth(n, x, y, r) - (e < 4 ? .16 : 0); return dim(c, k);
});
patch('q_gingham', (x, y) => { const a = (x >> 3) & 1, b = (y >> 3) & 1; return hex(a && b ? 'b83c48' : a || b ? 'd88c84' : 'f0dcc4'); });
patch('q_night', (x, y) => { const u = x % 16 - 8, v = y % 16 - 8, o = ((x >> 4) + (y >> 4)) & 1; return o && Math.abs(u) + Math.abs(v) < 4 ? hex('f8dc80') : hex('34408c'); });
patch('q_stripe', x => hex(['5c98a0', 'e8d8b8', '5c98a0', '2c6078'][(x >> 2) & 3]));
patch('q_dots', (x, y) => { const o = (y >> 4) & 1, u = (x + o * 8) % 16 - 8, v = y % 16 - 8; return Math.hypot(u, v) < 3.6 ? hex('fff0d0') : hex('c87838'); });
patch('q_rose', (x, y) => { const u = x % 32 - 16, v = y % 32 - 16, d = Math.hypot(u, v), a = Math.atan2(v, u); return d < 3 ? hex('f8d868') : d < 8 + 2 * Math.cos(a * 5) ? hex('e07898') : Math.abs(u - v) < 2 && d < 14 ? hex('508858') : hex('7a4c78'); });
patch('q_zig', (x, y) => { const z = Math.abs(x % 16 - 8), k = ((y + z) >> 3) & 3; return hex(['6c5ca0', 'b0a0d0', '483c78', 'e8d0c8'][k]); });
patch('q_check', (x, y) => hex(((x >> 4) + (y >> 4)) & 1 ? '4c7858' : 'c8c890'));
patch('q_hex', (x, y) => { const u = Math.abs(x - 32), v = Math.abs(y - 32), d = Math.max(u * .87 + v * .5, v); return hex(d < 9 ? 'f0c058' : d < 18 ? 'c04c50' : d < 26 ? 'f0e0c8' : '385890'); });
export const PATCHES = ['q_gingham', 'q_night', 'q_stripe', 'q_dots', 'q_rose', 'q_zig', 'q_check', 'q_hex'];
def('hem', (x, y, n, r) => (y > 12 && y < 16 && x % 10 < 6) ? hex('f4e6c8') : ramp(['1c2450', '2c3878', '40509c'], cloth(n, x, y, r) - (y < 5 ? -.2 : 0)));
def('blanket', (x, y, n, r) => { const k = y >> 4, f = y % 16; return dim(hex(['a84850', 'd8b070', '487080', 'c8b8a0'][k]), (.7 + .5 * Math.sin(f / 16 * Math.PI)) * (.9 + .2 * cloth(n, x, y, r))); });
def('sheet', (x, y, n, r) => ramp(['8c90b4', 'b4b4cc', 'd8d4dc', 'f0e8e0'], n(x, y, 3, 5) * .9 + r() * .06));
def('pillow', (x, y, n, r) => (x % 32 < 2) ? hex('a8a0bc') : ramp(['a8a0bc', 'd0c4d0', 'ece0dc', 'fcf0e4'], n(x, y, 3) * .9 + r() * .08));
def('hair', (x, y, n, r) => ramp(['140c14', '2c1a1c', '4c2c24', '6c4430'], n(x, y, 22, 2) * .8 + r() * .1));

// --- houses that sleep -----------------------------------------------------------
const wall = (name, c) => def(name, (x, y, n, r) => { const crack = Math.abs(n(x, y, 4, 4, 2) - .5) < .012; return y > 58 ? ramp(['3c3048', '544460'], r()) : crack ? dim(hex(c[0]), .75) : ramp(c, n(x, y, 5) * .8 + r() * .14); });
wall('w_blue', ['485880', '6078a0', '7c98b8']); wall('w_pink', ['885068', 'a86c7c', 'c89090']); wall('w_cream', ['8c7c70', 'b4a088', 'd4c4a0']); wall('w_green', ['3c6458', '548470', '78a488']);
export const WALLS = ['w_blue', 'w_pink', 'w_cream', 'w_green'];
const tiles = (name, c) => def(name, (x, y, n, r) => { const row = y >> 3, u = (x + (row & 1) * 4) % 8, v = y % 8, k = Math.hypot(u - 3.5, v - 1) > 6.2 || v === 7; return k ? dim(hex(c[0]), .6) : ramp(c, .2 + v / 14 + n(x, y, 4) * .3 + r() * .14); });
tiles('r_plum', ['3c2448', '5c3460', '7c4c78']); tiles('r_rust', ['5c2c28', '8c4034', 'b05c44']); tiles('r_slate', ['28344c', '3c5068', '587088']);
export const ROOFS = ['r_plum', 'r_rust', 'r_slate'];
def('lid', (x, y, n, r) => { // a shut eye in a window frame
  if (x < 5 || x > 58 || y < 5 || y > 58) return ramp(['5c4430', '806040'], r()); const u = (x - 32) / 24, c = 34 + 10 * (1 - u * u), d = y - c;
  if (Math.abs(d) < 2 && Math.abs(u) < 1) return hex('20141c'); if (d > 0 && d < 9 && Math.abs(u) < .95 && (Math.round(x + d * u * .8) % 7) < 2) return hex('20141c'); return ramp(['b87c74', 'd8a08c', 'ecc0a4'], .85 - Math.abs(d) / 44 + r() * .08 + (d < 0 ? .1 : -.25)); });
def('eye', (x, y) => { if (x < 5 || x > 58 || y < 5 || y > 58) return hex('806040'); const d = R2(x, y, 32, 34), l = Math.abs(y - 34) < 19 * (1 - ((x - 32) / 27) ** 2); return !l ? hex('d8a08c') : d < 5 ? hex('1c1420') : d < 12 ? glow('ffb848') : glow('fff4d8'); });
def('lit', (x, y) => (x < 5 || x > 58 || y < 5 || y > 58 || Math.abs(x - 32) < 2 || Math.abs(y - 30) < 2) ? HOLE : glow(ramp(['ffe8a0', 'ffb850'], y / 64)));
def('door', (x, y, n, r) => { if (x < 5 || x > 58 || y < 4) return hex('4c3c34'); if (R2(x, y, 50, 36) < 3) return hex('f0c860'); if (y > 24 && y < 28 && x > 20 && x < 44) return hex('181018'); return (x % 14 === 0) ? hex('2c4038') : ramp(['34584c', '487460'], n(x, y, 8, 2) + r() * .1); });
def('stackpot', (x, y, n, r) => y < 10 ? ramp(['602c28', '8c4438'], r()) : ramp(['6c3830', '94503c', 'b46c4c'], n(x, y, 5) + r() * .1));

// --- sewing box --------------------------------------------------------------------
def('spool', (x, y, n, r) => ramp(['6c4428', '94643c', 'b88854', 'd0a470'], n(x, y, 2, 14) * .8 + r() * .12));
for (const [k, c] of [['red', ['7c1c30', 'b83044', 'e05058']], ['teal', ['185058', '2c8084', '58b0a8']], ['gold', ['885818', 'c08828', 'ecbc50']]]) def('thread_' + k, (x, y, n, r) => ramp(c, .5 + .42 * Math.sin((y + x * .06) * TAU / 4) + r() * .1));
def('button', (x, y, n, r) => { const d = R2(x, y, 31.5, 31.5); for (const a of [-7, 7]) for (const b of [-7, 7]) if (R2(x, y, 31.5 + a, 31.5 + b) < 3.6) return hex('140c1c'); if ((Math.abs(x - y) < 2 || Math.abs(x + y - 63) < 2) && d < 9) return hex('f4e6c8'); return ramp(['f4ece0', 'c4b4b0', 'e4d8cc', 'a090a0'], d / 33 + r() * .06); });
def('yarn', (x, y, n, r) => { const k = (x >> 4) + (y >> 4) & 1; return ramp(['50306c', '7c4c94', 'b080c0'], .5 + .4 * Math.sin((k ? x + y : x - y) * TAU / 6) + r() * .1); });
def('yarn2', (x, y, n, r) => { const k = (x >> 4) + (y >> 4) & 1; return ramp(['1c5048', '388070', '78b890'], .5 + .4 * Math.sin((k ? x + y : x - y) * TAU / 6) + r() * .1); });
def('steel', (x, y, n, r) => ramp(['505870', '8890a8', 'd0d8e8', '788098'], x / 64 + r() * .05));
def('bedwood', (x, y, n, r) => ramp(['281418', '482420', '70382c', '885040'], n(x, y, 14, 2) * .85 + r() * .1));
def('curtain', (x, y, n, r) => ramp(['200c24', '481c3c', '783050'], .5 + .4 * Math.sin(x / 64 * TAU * 4 + n(x, y, 2) * 2) + r() * .08));

// --- the post ------------------------------------------------------------------------
const postbox = (x, y, n, r) => ramp(['1c2c60', '2c4888', '4468ac'], .4 + n(x, y, 3) * .4 + r() * .1);
def('post', postbox); def('postface', (x, y, n, r) => { if (y > 12 && y < 20 && x > 12 && x < 52) return hex('08060c'); if (y > 9 && y < 12 && x > 10 && x < 54) return hex('f0c860'); if (y > 28 && y < 48 && x > 18 && x < 46) return (x < 20 || x > 43 || y < 30 || y > 45) ? hex('f0c860') : Math.abs(x - 31.5) * .72 + 30 > y ? ramp(['e4d8bc', 'f8f0dc'], r()) : hex('fff8e8'); return postbox(x, y, n, r); });
def('air', x => hex(['c83c44', 'f8f0dc', '34589c', 'f8f0dc'][(x >> 3) & 3]));
def('paper', (x, y, n, r) => ramp(['d8c8a4', 'ece0c0', 'f8f0dc'], .4 + n(x, y, 4) * .5 + r() * .1));
def('mail', (x, y, n, r) => { // a small lost letter
  if (y < 12 || y > 51 || x < 2 || x > 61) return HOLE; if (x < 5 || x > 58 || y < 15 || y > 48) return glow(((x + y) >> 2) % 4 < 2 ? 'f06060' : '7090e0'); if (x > 44 && y < 28 && y > 17) return glow('f8b850'); return (y === 34 || y === 39) && x > 20 && x < 46 ? glow('907888') : glow('fff4d8'); });

def('lost', (x, y, n, r) => { // a page out of an exercise book, folded in four, with a crayon star on it
  const lean = (y - 32) * .08; if (x + lean < 9 || x + lean > 54 || y < 9 || y > 54) return HOLE; const d = Math.hypot(x - 32, y - 31), a = Math.atan2(y - 31, x - 32), R = 9 + 5 * Math.cos(a * 5 + 1.57); if (d < R) return glow(d > R - 2.5 ? '4078e0' : '78a8ff'); if (Math.abs(x - 32) < 1 || Math.abs(y - 32) < 1) return glow('98a8d0'); return y % 7 === 0 ? glow('a8c0f0') : glow('e8f0ff'); });

// --- Pim -----------------------------------------------------------------------------
// The back of an envelope: the flap makes a brow and the wax seal makes a nose.
const face = (name, eye) => def(name, (x, y, n, r) => {
  if (x < 2 || x > 61 || y < 2 || y > 61) return hex('b09c7c');
  const e = eye(x < 32 ? x - 16 : x - 47, y - 33, x < 32 ? -1 : 1); if (e) return e === 1 || e === true ? hex('181428') : hex(e);
  const s = R2(x, y, 31.5, 37); if (s < 8.5) return ramp(['e05050', 'c02c38', '901c2c'], s / 9 + (R2(x, y, 29, 34) < 2.5 ? -.6 : 0)); const f = 6 + (32 - Math.abs(x - 31.5)) * .86; if (Math.abs(y - f) < 1.1) return hex('a8906c');
  if (y > 40 && Math.abs(Math.abs(x - 31.5) - (y - 34) * 1.2) < 1) return hex('d0bc98'); return ramp(y < f ? ['f0e4c8', 'fcf4e0'] : ['e4d4b0', 'f4e8cc'], n(x, y, 5) * .7 + r() * .2); });
const dot = (a, b, w, h) => (u, v) => { const p = (u - a) / w, q = (v - b) / h, d = p * p + q * q; return d < 1 ? (u - a < -1 && v - b < -h * .3 && u - a > -w * .8 ? 'fcf4e0' : 1) : 0; };
face('f_open', dot(0, 0, 5, 8)); face('f_up', dot(0, -5, 5, 7.5)); face('f_wide', (u, v) => { const d = Math.hypot(u, v * .9); return d < 3 ? 1 : d < 8 ? 'fffaf0' : d < 10 ? 1 : 0; });
face('f_shut', (u, v) => Math.abs(v - 2 - (1 - (u / 7) ** 2) * 3) < 1.3 && Math.abs(u) < 7); face('f_glad', (u, v) => Math.abs(v + (1 - (u / 7) ** 2) * 6) < 1.8 && Math.abs(u) < 7); face('f_worry', (u, v, s) => dot(0, 2, 4.5, 6)(u, v) || (Math.abs(v + 9 - s * u * .45) < 1.2 && Math.abs(u) < 7 ? 1 : 0));
def('coat', (x, y, n, r) => ramp(['20387c', '3458b0', '5080d0'], cloth(n, x, y, r)));
def('coatfront', (x, y, n, r) => Math.abs(x - 31.5) < 1 ? hex('182860') : (y % 20 > 8 && y % 20 < 14 && Math.abs(Math.abs(x - 31.5) - 9) < 3) ? hex('f8cc58') : y > 57 ? hex('f0c860') : ramp(['20387c', '3458b0', '5080d0'], cloth(n, x, y, r)));
def('satchel', (x, y, n, r) => y > 26 && y < 34 && Math.abs(x - 32) < 5 ? hex('f0c860') : Math.abs(y - (20 + (32 - Math.abs(x - 32)) * .4)) < 1.4 ? hex('601820') : ramp(['8c2430', 'b83840', 'd85850'], n(x, y, 4) * .7 + r() * .2));
def('scarf', (x, y, n, r) => dim(hex((y >> 3) & 1 ? 'f8d468' : 'f4ecd4'), .8 + .3 * cloth(n, x, y, r)));
def('boot', (x, y, n, r) => ramp(['281820', '48282c', '6c4038'], n(x, y, 4) + r() * .1));
def('peak', (x, y, n, r) => R2(x, y, 31.5, 30) < 9 ? hex('f8d060') : ramp(['182c64', '284890', '3c64b0'], cloth(n, x, y, r)));

// --- you ---------------------------------------------------------------------------------
def('skin', (x, y, n, r) => ramp(['a87068', 'c89080', 'e0ac94', 'f0c4a8'], .3 + n(x, y, 4) * .6 + r() * .08));
def('pyjama', (x, y, n, r) => dim(hex(['e8e0dc', 'e8e0dc', '7c9cc8', 'e8e0dc', 'e8e0dc', 'c87c88', 'e8e0dc', '7c9cc8'][x >> 3]), .75 + .4 * cloth(n, x, y, r)));
def('redthread', (x, y, n, r) => ramp(['8c1020', 'e02838', 'ff6058'], .5 + .45 * Math.sin((y * 2 + x * .5) * TAU / 8) + r() * .1));

// --- things to take hold of ------------------------------------------------------------------
def('moon', (x, y, n) => { let c = n(x, y, 4) * .55 + .4; for (const [a, b, q] of [[18, 20, 8], [44, 14, 5], [40, 42, 10], [14, 48, 5], [56, 34, 4]]) { const d = R2(x, y, a, b); if (d < q) c -= .22 * (1 - d / q) + .05; } return glow(ramp(['a8b0d0', 'd8dcec', 'fcf8e8'], c)); });
def('halo', (x, y) => { const d = R2(x, y, 31.5, 31.5) / 32, v = Math.max(0, 1 - d) ** 2 * 200; return glow([v * .8, v * .88, v]); });
def('spark', (x, y) => { const u = Math.abs(x - 31.5), v = Math.abs(y - 31.5), k = Math.max(0, 1 - (u * v) / 40 - (u + v) / 34); return glow([k * 255, k * 235, k * 190]); });
def('brass', (x, y, n, r) => ramp(['7c5020', 'c08830', 'f8d870', 'c89038'], y / 64 + r() * .08));
def('drawer', (x, y, n, r) => { const e = Math.min(x, y, 63 - x, 63 - y); return e < 3 ? hex('4c2c24') : e < 7 ? ramp(['b87c4c', 'd09860'], r()) : e < 9 ? hex('6c4430') : ramp(['885434', 'a86c44', 'c08858'], n(x, y, 2, 10) * .8 + r() * .1); });
def('dial', (x, y, n, r) => { const u = x - 31.5, v = y - 31.5, d = Math.hypot(u, v), a = (Math.atan2(u, -v) / TAU * 12 + 12) % 12, k = Math.abs(a - Math.round(a)); if (d > 31) return hex('7c5020'); if (d > 28) return hex('d8a848'); const q = Math.round(a) % 12 === 3; if (d > 20 && d < 26 && k < (Math.round(a) % 3 ? .07 : .15)) return q ? hex('c83040') : hex('281c30'); return ramp(['c8b890', 'e8dcb8', 'f8f0d8'], n(x, y, 4) * .8 + r() * .1 - (d > 26 ? .3 : 0)); });
def('clockhand', (x, y, n, r) => ramp(['181428', '2c2844', '444068'], n(x, y, 4) + r() * .1));
def('gate', (x, y, n, r) => y % 16 < 2 ? hex('28141c') : ramp(['743444', '984c58', 'b86c6c'], n(x, y, 3, 12) * .8 + r() * .1));
def('mat', (x, y, n, r) => { const e = Math.min(x, y, 63 - x, 63 - y); return e < 5 ? hex('f0c860') : ramp(['7c2c38', 'a84048'], cloth(n, x, y, r)); }, mid => { mid('PRESS', 16, 'fff0d0'); mid('IN CASE', 28, 'fff0d0'); mid('OF SLEEP', 40, 'fff0d0'); });
def('quarter', (x, y) => { const e = Math.min(x, y, 63 - x, 63 - y); if (e < 2) return hex('281c30'); const u = x - 31.5, v = y - 40, d = Math.hypot(u, v); if (d < 15 && d > 13) return hex('281c30'); if (d < 13 && ((Math.abs(v) < 1.6 && u > -1) || (Math.abs(u - (-v) * .4) < 1.2 && v < 0 && v > -8))) return hex('c83040'); return hex('f4e8cc'); }, mid => { mid('OPENS AT', 6, '281c30'); mid('THIS', 15, '281c30'); });
def('step', (x, y, n) => { const e = Math.min(x, y, 63 - x, 63 - y); return e < 3 ? glow('fffff0') : glow(ramp(['6880c0', '98b0e0', 'd0dcf8'], n(x, y, 3) * .9 + (R2(x % 32, y % 32, 16, 16) < 2 ? .5 : 0))); });

// --- those who sleep, and those who walk ----------------------------------------------------------
def('gown', (x, y, n, r) => y > 57 ? hex((x >> 2) & 1 ? 'fff8f0' : 'b8b0c8') : ramp(['8c90b8', 'b8b8d4', 'e4dce4'], .5 + .3 * Math.sin(x / 64 * TAU * 5) + n(x, y, 4) * .3));
def('sleeper', (x, y, n, r) => { const u = Math.abs(x - 32) - 13, v = y - 30; if (Math.abs(v - (1 - (u / 7) ** 2) * 4) < 1.6 && Math.abs(u) < 7) return hex('3c2028'); if (R2(x, y, 32, 49) < 4) return hex('582430'); if (R2(Math.abs(x - 32), y, 20, 42) < 5) return hex('e89c90'); return ramp(['d8a490', 'e8bca4', 'f4d0b8'], n(x, y, 4) * .7 + r() * .1); });
def('nightcap', (x, y, n, r) => y > 54 ? hex('f8f0e8') : dim(hex((y >> 3) & 1 ? 'c85060' : 'f0dcd0'), .8 + .3 * cloth(n, x, y, r)));
def('fur', (x, y, n, r) => { const st = Math.abs(x - 32) < 1 ? 1 : 0; return st ? (y % 7 < 4 ? hex('4c3450') : hex('b08898')) : ramp(['a07c90', 'c8a4ac', 'e8ccc4'], n(x, y, 7) * .8 + n(x, y, 26, 26, 1) * .25); });
def('puff', (x, y, n) => { const d = R2(x, y, 31.5, 31.5) + n(x, y, 6) * 14; return d > 32 ? HOLE : ramp(['fcf8f0', 'd0d0e8', '9ca0c8'], (y + d * .4) / 64); });
def('zed', (x, y) => { const e = x > 12 && x < 52 && y > 8 && y < 56; if (!e) return HOLE; return y < 18 || y > 46 || Math.abs((x - 12) - (46 - y) * 1.35 - 1) < 7 ? glow('d8e0ff') : HOLE; });
def('lampglass', () => hex('302c40')); def('iron', (x, y, n, r) => ramp(['181820', '2c2c3c', '444458'], n(x, y, 5) + r() * .1));
// Flat things that always turn to face you.
def('b_tree', (x, y, n, r) => { const u = x - 31.5; if (y > 40 && Math.abs(u) < 3.4 + (y > 58 ? (y - 58) * .8 : 0)) return ramp(['5c3420', '9c6038'], .5 + u / 9); let best = -1, sh = 0; for (const [a, b, q] of [[0, 15, 14], [-13, 23, 12], [13, 24, 12], [-6, 33, 12], [8, 34, 12]]) { const d = R2(x, y, 31.5 + a, b) + (n(x, y, 9) - .5) * 5; if (d < q && 1 - d / q > best) { best = 1 - d / q; sh = (x - 31.5 - a + (y - b) * 1.4) / q; } } return best < 0 ? HOLE : ramp(['1c5c5c', '2c8c68', '6cc470', 'd4ec88'], clamp(.52 - sh * .42 + (n(x, y, 12) - .5) * .3, 0, 1)); });
def('b_fern', (x, y, n) => { const u = Math.abs(x - 31.5), v = 63 - y; for (let k = 0; k < 4; k++) { const a = .25 + k * .5, h = v - u / Math.tan(a) + u * u * .018 * (1 + k * .5); if (Math.abs(h) < 3.2 - u * .05 && u < 30 - k * 2 && v < 56) return ramp(['1c5870', '38a088', 'a0e8a0'], v / 60 + (n(x, y, 8) - .5) * .3); } return HOLE; });
def('b_tulip', (x, y, n) => { const u = x - 31.5, d = Math.hypot(u / 12, (y - 20) / 14); if (d < 1 && y > 6 + Math.abs(Math.sin(x * .39)) * 7) return ramp(['b02868', 'f05888', 'ffb0b0'], .9 - d * .5 - u / 40 + n(x, y, 6) * .2); if (Math.abs(u) < 1.8 && y > 30) return hex('48a060'); const w = Math.abs(u) - (63 - y) * .42; return y > 36 && Math.abs(w) < 3 ? hex('389068') : HOLE; });
def('b_cotton', (x, y, n) => { for (const [a, b, q] of [[20, 14, 10], [42, 20, 11], [30, 30, 9]]) { const d = R2(x, y, a, b) + (n(x, y, 8) - .5) * 5; if (d < q) return ramp(['9088d0', 'd8c8f0', 'fff8ec'], .8 - (x - a + (y - b) * 1.5) / q * .35); if (y > b && Math.abs(x - lerp(a, 32, (y - b) / (63 - b))) < 1.6) return hex('5c7898'); } return HOLE; });
def('b_wall', (x, y, n) => { // one enormous painted tree, wide as a hedge
  const u = x - 31.5; if (y > 50 && Math.abs(u) < 5) return hex('6c4028'); const top = 8 + 5 * Math.sin(x * .45) + (u / 12) ** 2; if (y < top || y > 55 || Math.abs(u) > 30.5) return HOLE; const k = n(x, y, 7, 7); if (Math.abs(Math.abs(u) - 9) < 3.4 && Math.abs(y - 27) < 2.4 - ((Math.abs(u) - 9) / 3.4) ** 2 * 1.4) return hex('102838'); return ramp(['145058', '1c8470', '58c078', 'd0ee90'], clamp(.95 - y / 62 + (k - .5) * .7, 0, 1)); });
def('stars', () => [0, 0, 0, 255]);

// 5x7 column font, ASCII 32..90.
const F = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43'.split(' ');
export const glyph = ch => { const g = F[ch.toUpperCase().charCodeAt(0) - 32] || F[0]; return [0, 1, 2, 3, 4].map(c => parseInt(g.substr(c * 2, 2), 16)); };
export function text(px, str, x, y, col, sc = 1) { // px(x, y, col)
  for (const ch of String(str).toUpperCase()) {
    const g = F[ch.charCodeAt(0) - 32]; if (g) for (let c = 0; c < 5; c++) { const b = parseInt(g.substr(c * 2, 2), 16); for (let r = 0; r < 7; r++) if (b >> r & 1) for (let i = 0; i < sc; i++) for (let j = 0; j < sc; j++) px(x + c * sc + i, y + r * sc + j, col); }
    x += 6 * sc;
  } return x;
}
export const textW = (s, sc = 1) => String(s).length * 6 * sc - sc;

// Fill the holes with the colour of whatever is beside them, so filtering never drags in black.
function bleed(img) { for (let pass = 0; pass < 6; pass++) { const src = img.slice(); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; if (src[i + 3] || src[i] + src[i + 1] + src[i + 2]) continue; let n = 0, c = [0, 0, 0]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (((y + b) & 63) * S + ((x + a) & 63)) * 4; if (src[q + 3] || src[q] + src[q + 1] + src[q + 2]) { n++; for (let k = 0; k < 3; k++) c[k] += src[q + k]; } } if (n) for (let k = 0; k < 3; k++) img[i + k] = Math.max(1, c[k] / n); } } }
function soften(img, crisp) { const src = img.slice(), a = crisp ? .06 : .13, m = 1 - 4 * a; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const at = (u, v) => (((y + v) & 63) * S + ((x + u) & 63)) * 4, i = at(0, 0); const c = [0, 1, 2].map(k => src[i + k] * m + a * (src[at(1, 0) + k] + src[at(-1, 0) + k] + src[at(0, 1) + k] + src[at(0, -1) + k])), l = c[0] * .3 + c[1] * .59 + c[2] * .11; for (let k = 0; k < 3; k++) img[i + k] = clamp(l + (c[k] - l) * 1.22, 0, 255); } }
const CRISP = /^(f_|mat|quarter|mail|lost|lid|eye|step|n\d|sf_|cf_|mf_|df_|card|loftface|slip|latch|a_pim|a_pimshut|a_night|a_boat|a_face|u_eyes|u_bunny|u_page|u_draw|u_domino$|cu\d|pic\d|marks|win)/;
export function paintAll() {
  const out = new Uint8Array(S * S * 4 * order.length);
  order.forEach((name, k) => {
    const img = out.subarray(k * S * S * 4, (k + 1) * S * S * 4), n = noiser(k * 7 + 5), r = rng(k + 29);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = defs[name](x, y, n, r), i = (y * S + x) * 4; img[i] = clamp(c[0], 0, 255); img[i + 1] = clamp(c[1], 0, 255); img[i + 2] = clamp(c[2], 0, 255); img[i + 3] = c.length > 3 ? c[3] : 128; }
    const px = (x, y, c, a = 128) => { if (x >= 0 && y >= 0 && x < S && y < S) { const i = ((y | 0) * S + (x | 0)) * 4; [img[i], img[i + 1], img[i + 2]] = c; img[i + 3] = a; } };
    marks[name]?.((s, y, c, k = 1) => text(px, s, Math.round(32 - textW(s, k) / 2), y, hex(c), k));
    if (name === 'stars') { const R = rng(9); for (let q = 0; q < 22; q++) { const v = 90 + R() * 165; px(R() * 64, R() * 64, [v * .9, v * .93, v], 255); } }
    bleed(img); soften(img, CRISP.test(name)); if (!CRISP.test(name) && name !== 'stars' && name !== 'spark') soften(img);
  });
  return { data: out, layers: order.length, names: order };
}
