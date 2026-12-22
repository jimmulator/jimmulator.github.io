// Plain stand-in textures. Real ones wait for a theme. Alpha: 0 = hole, 128 = lit by the world, 255 = glows.
import { rng } from './math.js';
export const S = 64, TEX = {};
const jobs = [], def = (n, f) => { TEX[n] = jobs.length; jobs.push(f); };
def('white', () => [255, 255, 255, 128]);
def('glow', () => [255, 255, 255, 255]);
def('land', (x, y, r) => { const l = x < 2 || y < 2, c = (x >> 5) + (y >> 5) & 1 ? 150 : 132; return l ? [212, 214, 206, 128] : [c + r * 14, c + 8 + r * 14, c - 10 + r * 14, 128]; });
def('way', (x, y, r) => { const l = (x < 3 || x > 60) || (Math.abs(x - 31.5) < 1.5 && y < 36); return l ? [230, 230, 224, 128] : [86 + r * 10, 88 + r * 10, 96 + r * 10, 128]; });
def('panel', (x, y) => { const c = x % 16 < 1 || y % 16 < 1 ? 150 : 206; return [c, c, c + 6, 128]; });
def('stripe', (x, y) => y >> 3 & 1 ? [236, 236, 240, 128] : [150, 154, 166, 128]);
def('puff', (x, y, r) => Math.hypot(x - 32, y - 34) < 25 + 5 * Math.sin(Math.atan2(y - 34, x - 32) * 5) ? [246 - y * .7, 246 - y * .5, 250 - y * .3, 255] : [0, 0, 0, 0]);
export async function paintAll() { const d = new Uint8Array(S * S * 4 * jobs.length), R = rng(4); jobs.forEach((f, k) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) d.set(f(x, y, R()), (k * S * S + y * S + x) * 4); }); return { data: d, layers: jobs.length }; }
