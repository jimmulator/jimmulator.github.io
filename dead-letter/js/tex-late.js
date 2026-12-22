// The surfaces of world three, "Somebody Is Late": one tall house at night, with a single lamp in it. None of them appear in any other world.
import { def, ramp, hex, R2, HOLE, dim, mix } from './tex.js';
import { clamp, TAU } from './math.js';
const glow = c => [...hex(c), 255], A = Math.abs;

// --- twelve wallpapers, each older than the last ------------------------------------------
const paper = (name, base, fn) => def(name, (x, y, n, r) => { const stain = n(x, y, 2, 2, 2), c = fn(x, y, n) || hex(base); return dim(c, .8 + n(x, y, 7) * .22 + (r() - .5) * .05 - (stain > .66 ? .1 : 0)); });
paper('wp_ivy', '4c8884', (x, y) => { const u = (x % 32) - 16 - 6 * Math.sin(y / 64 * TAU), v = y % 16 - 8, l = R2(A(u), v, 6, 0); return A(u) < 1.2 ? hex('9cd0a8') : l < 4.2 ? hex(v > 0 ? '88c8a4' : 'a8e0b0') : null; });
paper('wp_coat', '80486c', (x, y) => { const u = x % 16 - 8, v = (y + (x >> 4 & 1) * 16) % 32 - 16, d = A(u) / 6 + A(v) / 12; return d < .5 ? hex('f0b0b8') : d < 1 ? hex('b06c88') : null; });
paper('wp_dine', 'd08c50', (x, y) => { const u = x % 32 - 16, v = y % 32 - 16, d = Math.hypot(u, v), a = Math.atan2(v, u); return d < 3 ? hex('fff0b0') : d < 9 + 2.4 * Math.cos(a * 6) ? hex('f0c070') : x % 32 < 1 || y % 32 < 1 ? hex('b87044') : null; });
paper('wp_stair', '4c5c9c', x => { const k = x % 32; return k < 3 ? hex('b8c8f0') : k < 6 ? hex('6c80c0') : k > 16 && k < 19 ? hex('8494d4') : null; });
paper('wp_moth', '64704c', (x, y) => { const u = A(x % 32 - 16), v = (y + (x >> 5) * 16) % 32 - 14, w = u < 12 && v < 6 - u * .3 && v > -7 + u * .25; return u < 1.3 && A(v) < 7 ? hex('d8d0a0') : w ? hex(R2(u, v, 7, -1) < 2 ? 'f0e0a8' : '94a06c') : null; });
paper('wp_line', '6c4c90', (x, y) => { const v = y % 16 - 8 - 4 * Math.sin(x / 64 * TAU * 2); return A(v) < 1.1 ? hex('d0a0e0') : R2(x % 32, y % 16, 16, 12) < 2 ? hex('f0c8d8') : null; });
paper('wp_child', '447098', (x, y) => { const u = x % 32 - 16, v = y % 32 - 16, d = Math.hypot(u, v); if ((x >> 5) === (y >> 5)) return d < 9 && Math.hypot(u - 4, v - 2) > 8 ? hex('ffe8a0') : null; const a = Math.atan2(v, u); return d < 4 + 3 * Math.cos(a * 5) ? hex('c8e0f8') : null; });
paper('wp_key', '3c7078', (x, y) => { const u = x % 32 - 16, v = (y + (x >> 5) * 32) % 64 - 32, d = R2(u, v, 0, -14); return d < 8 && d > 4.5 || A(u) < 1.6 && v > -7 && v < 14 || u > 0 && u < 6 && (A(v - 12) < 1.6 || A(v - 6) < 1.6) ? hex('a0d8c8') : null; });
paper('wp_cuck', '946838', (x, y) => { const u = x % 32 - 16, v = y % 64 - 32, k = A(u) + A(v) * .45; return k > 13 && k < 15 ? hex('f0d088') : R2(u, v * .6, 0, 0) < 5 ? hex(v < 0 ? 'e8b0a0' : 'c87860') : null; });
paper('wp_wind', '586ca8', (x, y) => { const v = (y + 7 * Math.sin(x / 64 * TAU)) % 16, k = (x + (y >> 4) * 23) % 64; return v > 6 && v < 8.4 && k < 46 ? hex(k > 38 ? 'f0f0ff' : 'a8b8ec') : null; });
paper('wp_bulb', '703c4c', (x, y) => { const u = x % 16 - 8, v = (y + (x >> 4) * 8) % 32 - 12; return A(u) < 1 && v > 6 ? hex('b0785c') : R2(u, v, 0, 0) < 4.5 - Math.max(0, v) * .3 ? hex('e8a870') : null; });
paper('wp_toys', '5c9c68', (x, y) => { const u = x % 32 - 16, v = y % 32 - 16, k = (x >> 5) + (y >> 5) & 1; return (k ? Math.max(A(u), A(v)) < 7 : Math.hypot(u, v) < 7.5) ? hex(k ? (A(u) < 4.5 && A(v) < 4.5 ? 'f8d070' : 'e87860') : 'a8e0e8') : null; });
// What is left on a wall when something has been lifted down after years. And the bird in the clock.
def('dust', (x, y, n, r) => dim(hex('f0e0b8'), .82 + n(x, y, 6) * .2 + r() * .1)); def('dustlit', () => glow('ffc860'));
[0, 1, 2].forEach(k => def('cu' + k, (x, y) => { const u = A(x - 32), d = R2(u, y, 13, 26); if (R2(x, y * 1.15, 32, 50) < 7) return hex('f8a038'); if (d < 9) return k === 2 ? (A(y - 28) < 1.6 ? hex('382838') : hex('78b8c8')) : k === 1 && y < 26 ? hex('78b8c8') : R2(u, y, 11, 27) < 4.5 ? hex('201828') : hex('ffffff'); return HOLE; }));
def('cubird', (x, y, n, r) => ramp(['306878', '58a8b8', 'a0e0e0'], n(x, y, 7) * .8 + r() * .12));

// --- the house -------------------------------------------------------------------------
def('oak', (x, y, n, r) => ramp(['583028', '8c5438', 'b87c4c'], n(x, y, 3, 14) * .85 + r() * .08 + (y % 32 < 2 ? -.4 : 0)));
def('oaktop', (x, y, n, r) => ramp(['905c3c', 'c08850', 'e8b878'], n(x, y, 2, 12) * .9 + r() * .06));
def('panel', (x, y, n, r) => { const e = Math.min(x, y, 63 - x, 63 - y), k = e > 9 && e < 13; return ramp(['482838', '704454', '986870'], n(x, y, 3, 12) * .7 + (k ? (y < 32 ? -.25 : .3) : .1) + r() * .06); });
def('runner', (x, y, n, r) => { const e = Math.min(y, 63 - y), u = x % 16 - 8, v = y % 16 - 8; return dim(hex(e < 4 ? 'f0c868' : e < 7 ? '702840' : A(u) + A(v) < 5 ? 'f0a878' : 'b84458'), .8 + n(x, y, 9) * .3 + r() * .06); });
def('drape', (x, y, n) => ramp(['502048', '943860', 'd06078'], .5 + .42 * Math.sin(x / 64 * TAU * 4 + n(x, y, 2, 3) * 2)));
def('frame', (x, y, n, r) => ramp(['785028', 'c89848', 'f8e090'], .4 + .3 * Math.sin((x + y) * .8) + r() * .1));
def('cord', (x, y, n, r) => ramp(['58484c', 'a89080'], ((x + y) >> 2 & 1) * .6 + r() * .3));
def('shade', (x, y, n) => ramp(['0c0820', '181034', '281c4c'], n(x, y, 4))); def('rim', () => glow('ffb868'));
def('latch', (x, y, n, r) => { const e = Math.min(x, 63 - x, 63 - y), top = y < 32 && R2(x, y, 31.5, 32) > 31.5; if (top) return HOLE; if (y < 32 ? R2(x, y, 31.5, 32) > 26 : e < 5) return hex('f0c878'); if (x < 22) return glow(x < 10 ? 'fff4c8' : 'ffd078'); if (R2(x, y, 28, 40) < 2.6) return hex('ffe898'); return ramp(['883838', 'b85048', 'd87860'], n(x, y, 3, 10) * .8 + r() * .08 + (A((y % 26) - 13) > 11 ? -.3 : 0)); });
def('slip', (x, y) => { if (x < 12 || x > 51 || y < 4 || y > 59) return HOLE; if (y < 14) return glow('ff7890'); return glow(y % 8 < 2 && x > 17 && x < 40 + (y * 7) % 11 && y > 20 ? 'c86080' : 'ffd8dc'); });
def('glassamber', (x, y, n) => glow(['ffb040', 'ffd880', 'fff8d8'][clamp(Math.floor(n(x, y, 3) * 1.4 + 1.6 - A(y - 34) / 22), 0, 2)])); def('lbrass', (x, y, n) => ramp(['805020', 'd89c40', 'fff0a0'], .2 + n(x, y, 3) * .9));

// --- things on threads, fast asleep --------------------------------------------------------
def('rulewood', (x, y, n, r) => y > 40 && x % 8 < 1.5 && (x % 32 < 2 || y > 50) ? hex('604030') : ramp(['e0b058', 'f8d888'], n(x, y, 2, 10) + r() * .06));
def('irn', (x, y, n, r) => ramp(['606c98', '98a8d0', 'd8e4f8'], n(x, y, 4) * .9 + r() * .06)); def('silver', (x, y, n) => ramp(['7888b8', 'c8d4f0', 'ffffff'], .5 + .45 * Math.sin(y / 64 * TAU + n(x, y, 3))));
def('tooth', (x, y, n, r) => ramp(['b83c60', 'e8708c', 'ffb0b0'], n(x, y, 4) * .8 + r() * .05)); def('bookred', (x, y, n, r) => y > 26 && y < 30 || y > 36 && y < 40 ? hex('ffe090') : ramp(['284880', '3c68b0', '6498d8'], n(x, y, 5) * .9 + r() * .06)); def('pages', (x, y, n, r) => dim(hex('fff0d0'), y % 4 < 1.5 ? .78 : 1));
def('toyr', (x, y, n) => ramp(['b82838', 'e84c48', 'ff9070'], n(x, y, 3))); def('toyg', (x, y, n) => ramp(['289068', '50c890', 'a0f0b8'], n(x, y, 3))); def('toyy', (x, y, n) => ramp(['e09028', 'ffc848', 'fff0a0'], n(x, y, 3)));
def('mwing', (x, y, n, r) => { const e = R2(x, y, 34, 30); return e < 5 ? hex('282038') : e < 9 ? hex('ffe0a0') : e < 12 ? hex('8c5870') : ramp(['806870', 'b89c98', 'e8d4c0'], n(x, y, 7, 3) * .8 + (x > 54 ? -.3 : .1) + r() * .05); }); def('mfur', (x, y, n, r) => ramp(['a08078', 'e0c8b0', 'fff4e0'], n(x, y, 9) * .8 + r() * .2));
// Pictures up the wall. The same two people, and then the one.
const child = (x, y, k, gone) => { const s = 1 + k * .16, cx = gone > 1 ? 32 : 40, hy = 46 - 20 * s; if (R2(x, y, cx, hy) < 7) return y < hy - 2 ? hex(['c87838', 'b06830', '885028', '684024', '583820', '503420'][k]) : A(A(x - cx) - 2.5) < 1 && A(y - hy - 1) < 1.2 ? hex('302028') : hex('f8c8a8'); if (y > hy + 6 && A(x - cx) < 5 + (y - hy) * .12) return hex(['f05858', 'f0a040', '58a868', '4878b8', '505880', '404458'][k]); return null; };
for (let k = 0; k < 6; k++) def('pic' + k, (x, y, n) => { const e = Math.min(x, y, 63 - x, 63 - y); if (e < 5) return ramp(['785028', 'c89848', 'f8e090'], .3 + n(x, y, 6) * .7); const c = child(x, y, k, k > 3 ? 2 : 0); if (c) return c; if (k < 4) { const u = A(x - 21), top = 36; if (u < 6 && y > top && y < top + 7) return k === 3 ? mix(hex('e8dcc0'), hex('fff8f0'), .6) : A(u - 2.4) < 1 && A(y - top - 3) < 1.2 ? hex('302840') : hex('fffaf0'); if (u < 4 && y >= top + 7 && y < 53) return k === 3 ? hex('d8d0c0') : hex(k === 2 ? '8098c0' : '3860b8'); } return y > 52 ? hex(['88b858', '98a860', 'a89868', 'a89078', '988880', '888088'][k]) : ramp([['a8d8f0', 'f8f0d8'], ['b0d0e0', 'f0e8d0'], ['b8c8d0', 'e8e0d0'], ['c0c0c4', 'e8dcc8'], ['b0a8b0', 'd8d0c8'], ['98909c', 'c8c0bc']][k], y / 60 + n(x, y, 4) * .2); });
def('marks', (x, y, n, r) => { const m = [58, 50, 43, 37, 32, 28, 25].some((q, i) => A(y - q) < .8 && x < 40 - i * 2), p = [57, 56, 56, 57].some((q, i) => A(y - q + 6) < .7 && x > 46); return m || p ? hex(p ? 'c04858' : '483848') : ramp(['d0c0a8', 'f0e4c8'], n(x, y, 2, 9) + r() * .05); });

// --- out there ---------------------------------------------------------------------------
def('moor', (x, y, n, r) => ramp(['101c38', '1c3850', '30586c'], n(x, y, 5) * .9 + r() * .1)); def('wetroad', (x, y, n, r) => A(x - 32) < 2 && y % 32 < 18 ? hex('f0d8a0') : A(x - 32) > 28 ? hex('6878a0') : ramp(['18203c', '344468', '6c80a8'], n(x, y, 3, 9) * .9 + r() * .06));
def('slatewall', (x, y, n, r) => ramp(['283050', '445078', '6474a0'], n(x, y, 5) * .7 + r() * .1 + (y % 16 < 1.5 ? -.3 : 0))); def('winon', (x, y) => A(x - 31.5) < 2 || A(y - 31.5) < 2 || Math.min(x, y, 63 - x, 63 - y) < 5 ? hex('303858') : glow(y < 30 ? 'ffe8a0' : 'ffb850')); def('winoff', (x, y, n) => A(x - 31.5) < 2 || A(y - 31.5) < 2 || Math.min(x, y, 63 - x, 63 - y) < 5 ? hex('303858') : ramp(['0c1430', '243058'], n(x, y, 3)));
def('greatdoor', (x, y, n, r) => { const u = x % 32, v = y % 32, e = Math.min(u, v, 31 - u, 31 - v), k = e > 4 && e < 7; return ramp(['200c28', '40203c', '703858'], n(x, y, 3, 9) * .5 + (k ? (v < 16 ? -.2 : .45) : .2) + r() * .05); }); def('doorlight', (x, y) => glow(x < 20 ? 'fff8d8' : 'ffd078'));
def('rain', (x, y) => { let v = 0; for (const [a, b, k] of [[7, 3, 1], [14, 44, .6], [19, 30, .9], [31, 12, .7], [37, 52, .6], [42, 46, 1], [54, 20, .8], [60, 55, .7]]) { const u = (y - b + 64) % 64; if (A(x - a - u * .06) < .8 && u < 20) v = Math.max(v, k * (u / 20)); } return [v * 105, v * 125, v * 160, 255]; });
def('beam', (x, y) => { const e = Math.min(x, 63 - x) / 12, f = Math.min(y, 63 - y) / 10; return dim([255, 220, 150], clamp(e, 0, 1) * clamp(f, 0, 1) * (A(x - 31.5) < 2.5 || A(y - 31.5) < 2.5 ? .25 : 1) * .5).concat(255); });
def('pyshade', () => [40, 26, 70]);
