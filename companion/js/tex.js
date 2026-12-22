// Plain painted tiles, 64x64 and 16 shades each: a test yard should look like one. No game's art is in here.
// Alpha is a code: 0 hole, 128 lit by the world, 255 lit already.
import { clamp, lerp, rng } from './math.js';
export const S = 64, TEX = {}; const jobs = [], hex = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
const ramp = (c, t) => { c = c.map(hex); t = clamp(t, 0, .9999) * (c.length - 1); const i = Math.floor(t); return c[i].map((v, k) => lerp(v, c[i + 1][k], t - i)); }, def = (n, f) => { TEX[n] = jobs.length; jobs.push(f); };
def('white', () => [255, 255, 255]);
def('floor', (x, y, n) => x < 1 || y < 1 ? hex('34383e') : ramp(['484c52', '545860', '60646c'], .3 + n(x, y) * .5));
def('wall', (x, y, n) => y < 3 ? hex('d8b850') : x < 1 || y % 32 < 1 ? hex('5c6470') : ramp(['707c8c', '8490a0', '98a4b0'], .3 + n(x, y) * .5));
def('box', (x, y, n) => { const e = Math.min(x, y, 63 - x, 63 - y); return e < 6 || Math.abs(x - y) < 4 ? ramp(['a87c40', 'c89c58'], n(x, y)) : ramp(['7c5830', '94703c'], n(x, y)); });
def('skin', (x, y, n) => ramp(['c8b49c', 'dcccb4'], n(x, y))); def('coat', (x, y, n) => Math.abs(x % 32 - 16) < 2 ? hex('d8b040') : ramp(['2c7468', '3c8c7c'], n(x, y))); def('dark', (x, y, n) => ramp(['2c3038', '3c424c'], n(x, y)));
def('face', (x, y, n) => { const e = (Math.abs(x - 20) < 5 || Math.abs(x - 44) < 5) && Math.abs(y - 28) < 6; return e ? hex('20242c') : ramp(['c8b49c', 'dcccb4'], n(x, y)); });
def('red', (x, y, n) => ramp(['8c2c28', 'b83c30'], n(x, y))); def('blue', (x, y, n) => ramp(['28409c', '3858c0'], n(x, y)));
def('plate', (x, y, n) => (x - 6) ** 2 % 52 < 1 || Math.hypot(x % 20 - 10, y % 20 - 10) < 2 ? hex('5c6068') : ramp(['a0a4ac', 'c8ccd4'], n(x, y))); def('back', (x, y) => Math.hypot(x - 32, y - 32) % 16 < 8 ? [...hex('ffe070'), 255] : [...hex('d86820'), 255]);
def('battery', (x, y) => [...(y < 12 ? hex('d8dce0') : y % 26 < 8 ? hex('186030') : hex('58e070')), 255]); def('water', (x, y, n) => [...ramp(['3890d8', '90d8ff'], n(x, y)), 255]); def('cloth', (x, y) => Math.abs(x - 32) < 6 && Math.abs(y - 32) < 16 || Math.abs(y - 32) < 6 && Math.abs(x - 32) < 16 ? hex('d83030') : hex('f0ece4')); def('stone', (x, y, n) => ramp(['5c5854', '948c84'], n(x, y))); def('stick', (x, y, n) => ramp(['6c4828', '9c7040'], n(x, y)));
export async function paintAll() {
  const out = new Uint8Array(S * S * 4 * jobs.length); jobs.forEach((f, k) => { const R = rng(k + 3), P = Array.from({ length: 256 }, R), n = (x, y) => { const i = x >> 3, j = y >> 3, u = (x & 7) / 8, v = (y & 7) / 8, q = (a, b) => P[(a & 7) + (b & 7) * 8]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v) * .7 + P[(x * 7 + y * 13) & 255] * .3; }; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = f(x, y, n); out.set([c[0], c[1], c[2], c[3] ?? 128], (k * S * S + y * S + x) * 4); } }); return { data: out, layers: jobs.length };
}
