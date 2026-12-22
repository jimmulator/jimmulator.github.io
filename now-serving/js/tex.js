// Every surface, painted in code: 64x64 tiles of 16 colours, like a PS1 texture page.
// Alpha is a code, not opacity: 0 = hole, 128 = lit by the room, 255 = gives its own light.
// `live` pictures (the sign, the newspaper, the fish tank's glass) are repainted while you wait.
import { clamp, lerp, rng, TAU } from './math.js';
export const S = 64, TEX = {}, PIC = {};
const jobs = [], hex = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
export const ramp = (cols, t) => { const c = cols.map(hex); t = clamp(t, 0, .9999) * (c.length - 1); const i = Math.floor(t); return c[i].map((v, k) => lerp(v, c[i + 1][k], t - i)); };
function noiser(seed) { // tileable value noise; w, h = cells across the tile
  const R = rng(seed), P = Array.from({ length: 4096 }, R), n = (x, y, w, h) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => P[((((a % w) + w) % w) * 71 + (((b % h) + h) % h) * 113 + w * 29) & 4095]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  return (x, y, w, h = w, o = 3) => { let s = 0, a = .55, t = 0; for (let k = 0; k < o; k++) { s += a * n(x / S * w, y / S * h, w, h); t += a; a *= .55; w *= 2; h *= 2; } return s / t; };
}
let layers = 0; const name = n => { if (n in TEX) throw Error('two textures called ' + n); TEX[n] = layers++; };
const def = (n, fn) => { name(n); jobs.push({ fn }); }, glow = c => [...c, 255], HOLE = [0, 0, 0, 0];
// A picture of cols x rows tiles drawn with canvas 2D. code: the alpha code for what is painted.
const pic = (n, cols, rows, paint, code = 128) => { PIC[n] = { cols, rows, first: layers }; if (cols * rows === 1) name(n); else for (let i = 0; i < cols * rows; i++) name(`${n}_${i}`); jobs.push({ n, cols, rows, paint, code }); };
export const LIVE = {}; const live = (n, cols, rows, code) => { pic(n, cols, rows, null, code); LIVE[n] = { cols, rows, code, first: PIC[n].first }; };

def('white', () => [255, 255, 255]); def('light', () => [255, 255, 255, 255]);
def('halo', (x, y) => { const d = Math.max(0, 1 - Math.hypot(x - 31.5, y - 31.5) / 31); return glow([255, 255, 255].map(v => v * d * d)); });
def('shade', (x, y) => Math.hypot(x - 31.5, y - 31.5) < 30 - ((x + y) & 1) * 10 && (x + y) & 1 ? [10, 12, 16] : HOLE);

// --- the room as it was: a clinic somebody chose the colours for in 1986 ---
def('paper0', (x, y, n) => { const v = x % 16, d = Math.hypot((x % 32) - 16, (y % 32) - 16); return ramp(['98a88c', 'b8c4a0', 'd4d8b8'], .55 + (v < 2 ? -.3 : v < 3 ? .2 : 0) + (d < 3.4 && d > 1.8 ? -.35 : d < 1 ? -.4 : 0) + (n(x, y, 5) - .5) * .3); });
def('panel0', (x, y, n) => { const p = x % 21; return ramp(['5c3820', '8c5c34', 'b0804c'], .5 + (n(x + (x / 21 | 0) * 17, y, 14, 2) - .5) * .9 - (p < 1 ? .6 : 0) + (p === 1 ? .2 : 0)); });
def('carpet0', (x, y, n, r) => { const k = r(); if (k < .035) return hex(['d87860', 'e0c060', '68a8a0'][k * 85 | 0]); return ramp(['343c50', '4c5870', '606c84'], .4 + (n(x, y, 16) - .5) * .8 + ((x ^ y) & 1 ? .12 : 0) - (x % 32 < 1 || y % 32 < 1 ? .25 : 0)); });
def('ceil0', (x, y, n, r) => { const e = x % 32 < 1 || y % 32 < 1; return e ? hex('989484') : r() < .07 ? hex('a8a494') : ramp(['c4c0ac', 'dcd8c4'], .5 + (n(x, y, 6) - .5) * .6); });
def('tube0', (x, y) => { const v = y % 32, l = Math.abs(v - 16) < 6; return glow(l ? hex('fcfff0') : x < 2 || x > 61 || v < 2 ? hex('908c78') : hex('dcecc8')); });
def('laminate', (x, y, n) => ramp(['c8bca0', 'dcd0b4', 'ece4cc'], .4 + n(x, y, 24, 24) * .5));
def('teak', (x, y, n) => ramp(['5c3018', '844c28', 'a86c3c'], .4 + (n(x, y, 3, 22) - .5) * 1.2));
def('chrome', (x, y, n) => ramp(['4c5460', 'a8b0b8', 'f4f8f8', '788088'], (y / 64 + n(x, y, 3) * .2) % 1));
def('orange', (x, y, n) => ramp(['a84018', 'd46020', 'f08838'], .55 + (n(x, y, 6) - .5) * .5 + (y < 6 ? .25 : 0)));
def('rubber', (x, y, n) => ramp(['181818', '34343c'], n(x, y, 8)));
def('steel', (x, y, n) => ramp(['545c5c', '7c8484', 'a0a8a4'], .5 + (n(x, y, 2, 30) - .5) * .8));

// --- improved ---
def('paper1', (x, y, n) => { const u = (x + Math.sin(y / S * TAU) * 4 + 64) % 16; return ramp(['60a0a4', '88c4c0', 'b8e0d4'], .5 + (u < 3 ? .4 : 0) + (n(x, y, 4) - .5) * .25); });
def('panel1', (x, y, n) => ramp(['b8c8cc', 'dce8e8', 'f4fcf8'], .5 + (y < 3 ? .5 : 0) - (x % 32 < 1 ? .5 : 0) + (n(x, y, 3) - .5) * .3));
def('carpet1', (x, y, n) => { const h = ((x >> 3) + (y >> 3)) & 1; return ramp(['6c78b0', '8c98cc', 'b0b8e0'], (h ? .3 : .65) + (n(x, y, 12) - .5) * .4); });
def('ceil1', (x, y, n) => Math.hypot(x % 16 - 8, y % 16 - 8) < 1.6 ? glow(hex('fcfcf0')) : ramp(['b8ccd0', 'dcecec'], .6 + (n(x, y, 3) - .5) * .4));
// --- perfected ---
def('paper2', (x, y, n) => { const s = Math.abs(((x + y * .5) % 32) - 16); return s < .9 ? glow(hex('a8f4e8')) : ramp(['d0dce8', 'f0f4f8', 'ffffff'], .5 + s / 60 + (n(x, y, 2) - .5) * .4); });
def('panel2', (x, y, n) => y < 4 ? glow(hex('b8fff0')) : ramp(['c0cce0', 'e4ecf8'], y / 64 + (n(x, y, 2) - .5) * .4));
def('carpet2', (x, y, n) => { const d = Math.hypot(x - 32, y - 32); return Math.abs(d - 27) < 1 ? glow(hex('90e0dc')) : ramp(['98a8c4', 'c8d4e4', 'e8f0f4'], n(x, y, 3) * .8 + d / 90); });
def('ceil2', (x, y, n) => glow(ramp(['d8f4f0', 'ffffff'], n(x, y, 2, 2, 2))));
// --- improved for somebody else ---
def('paper3', (x, y, n) => { const r = y >> 4, u = (x + (r & 1) * 8) % 16 - 8, v = y % 16, d = Math.hypot(u, v - 2) / 14, e = Math.hypot(u, v - 9); return e < 1.6 ? hex('100818') : e < 3.4 ? ramp(['f0d070', 'e08050'], n(x, y, 6)) : ramp(['18304c', '2c7080', '8058a0', 'f0a8b8'], d + (n(x, y, 4) - .5) * .5 - (d > .93 ? .5 : 0)); });
def('panel3', (x, y, n) => { const w = Math.sin((y + n(x, y, 3) * 40) / S * TAU * 4); return ramp(['482040', '88405c', 'd88078', 'f8d0a0'], .5 + w * .4); });
def('carpet3', (x, y, n) => { const d = Math.hypot(x - 32, y - 32) + n(x, y, 4) * 14; return Math.abs(d % 12 - 6) < 1 ? glow(hex('f8c8e0')) : ramp(['142444', '1c5060', '389078'], (d % 12) / 12 + (n(x, y, 16) - .5) * .4); });
def('ceil3', (x, y, n) => { const u = x % 16, v = y % 16, i = (x >> 4) * 5 + (y >> 4) * 3; if (u > 4 && u < 12 && v > 3 && v < 15) return u === 10 && v === 9 ? glow(hex('fff080')) : i % 7 === 3 ? glow(hex('fce8a0')) : ramp(['602c48', '8c4860'], u / 16); return ramp(['c4a8c0', 'e8d0d0'], n(x, y, 5)); });
def('beyondglass', (x, y, n, r) => { const e = x < 1 || y < 1; return e ? glow(hex('3c5890')) : r() < .012 ? glow(hex('fff8e0')) : glow(ramp(['04040c', '0c0c28'], n(x, y, 3))); });

// --- doors, notices, small things ---
const doorway = (g, w, h, wood, dark, glass) => { g.fillStyle = dark; g.fillRect(0, 0, w, h); g.fillStyle = wood; g.fillRect(4, 4, w - 8, h - 4); g.fillStyle = dark; g.globalAlpha = .25; for (let i = 0; i < 22; i++) g.fillRect(6 + i * 37 % (w - 12), 6, 1, h); g.globalAlpha = 1; g.fillStyle = dark; g.fillRect(22, 24, w - 44, 72); g.fillStyle = glass; g.fillRect(25, 27, w - 50, 66); g.fillStyle = '#e8d080'; g.fillRect(w - 18, 132, 8, 8); g.fillRect(w - 24, 134, 10, 4); };
pic('door', 2, 4, (g, w, h) => { doorway(g, w, h, '#8c6038', '#4c2c18', '#c8d8cc'); g.fillStyle = '#2c3830'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('PLEASE', w / 2, 48); g.fillText('WAIT TO', w / 2, 63); g.fillText('BE CALLED', w / 2, 78); });
pic('doorlit', 2, 4, (g, w, h) => { doorway(g, w, h, '#e8c890', '#fff4d0', '#ffffff'); g.fillStyle = '#c08838'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText('PLEASE', w / 2, 56); g.fillText('COME IN', w / 2, 74); }, 255);
pic('poster0', 1, 1, g => { g.fillStyle = '#181818'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#7098c0'; g.fillRect(6, 5, 52, 36); g.fillStyle = '#e8eef0'; g.beginPath(); g.moveTo(8, 41); g.lineTo(28, 12); g.lineTo(40, 28); g.lineTo(46, 22); g.lineTo(57, 41); g.fill(); g.fillStyle = '#f0f0e8'; g.font = 'bold 9px serif'; g.textAlign = 'center'; g.fillText('PATIENCE', 32, 54); });
pic('poster1', 1, 1, g => { g.fillStyle = '#e8f8f4'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#e06040'; g.lineWidth = 3; g.beginPath(); for (let x = 6; x < 58; x++) g.lineTo(x, 42 - Math.pow(2, (x - 6) / 10.2)); g.stroke(); g.fillStyle = '#204858'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('PROGRESS', 32, 56); });
pic('poster2', 1, 1, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#40c8c0'; g.beginPath(); g.arc(32, 26, 15, 0, TAU); g.fill(); g.fillStyle = '#486078'; g.font = '8px sans-serif'; g.textAlign = 'center'; g.fillText('no more', 32, 50); g.fillText('posters', 32, 59); }, 255);
pic('poster3', 1, 1, g => { g.fillStyle = '#301840'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f0b0a0'; for (let i = 0; i < 9; i++) { g.save(); g.translate(32, 30); g.rotate(i * .7); g.fillRect(-2, 4 + i, 4, 14); g.restore(); } g.fillStyle = '#f8f0c0'; g.font = 'bold 9px serif'; g.textAlign = 'center'; g.fillText('YOU', 32, 34); g.fillText('ARE HERE.', 32, 59); });
pic('mag0', 1, 1, g => { g.fillStyle = '#c83848'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.font = 'bold 15px serif'; g.fillText('HOME', 5, 15); g.fillStyle = '#e8c890'; g.fillRect(14, 22, 34, 30); g.fillStyle = '#704828'; g.fillRect(14, 22, 34, 9); g.fillStyle = '#fff'; g.font = '7px sans-serif'; g.fillText('24 soups', 5, 60); });
pic('mag1', 1, 1, g => { g.fillStyle = '#3058a0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.font = 'bold 15px serif'; g.fillText('HOME', 5, 15); g.fillStyle = '#90e0d8'; g.fillRect(14, 22, 34, 30); g.fillStyle = '#103050'; g.fillRect(20, 28, 22, 16); g.fillStyle = '#fff'; g.font = '7px sans-serif'; g.fillText('9,000 soups', 5, 60); });
pic('mag2', 1, 1, g => { g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#182038'; g.font = 'bold 15px serif'; g.fillText('HOME', 5, 15); g.font = '8px sans-serif'; g.fillText('WHERE', 5, 34); g.fillText('IS IT NOW?', 5, 44); g.fillStyle = '#40c8c0'; g.fillRect(5, 52, 54, 4); }, 255);
pic('mag3', 1, 1, g => { g.fillStyle = '#201030'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffd890'; g.font = 'bold 14px serif'; g.fillText('SOUP', 9, 18); g.strokeStyle = '#ff90a8'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(32, 40, 4 + i * 5, 2 + i * 3, i * .5, 0, TAU); g.stroke(); } });
def('cube0', (x, y) => x % 21 < 2 || y % 21 < 2 ? hex('101010') : hex(['d83838', 'f0f0e8', '3868c0', 'f0c030', '38a050', 'e87828'][((x / 21 | 0) * 5 + (y / 21 | 0) * 3 + (x > 40 && y < 21 ? 1 : 0)) % 6]));
def('cube1', (x, y, n) => x % 21 < 2 || y % 21 < 2 ? hex('101010') : hex('38a050'));
def('mugglaze', (x, y, n) => y > 24 && y < 36 ? hex('c84848') : ramp(['e0dcd0', 'fcf8ec'], n(x, y, 4)));
def('ticketstock', (x, y, n) => ramp(['e8a8a0', 'f8c8b8'], .5 + (n(x, y, 8) - .5) * .5));
def('potclay', (x, y, n) => ramp(['8c4428', 'b86440'], n(x, y, 8, 3) + (y < 12 ? .25 : 0)));
def('leaf0', (x, y, n) => { const w = 17 * Math.sin(Math.PI * Math.min(1, (y + 3) / 66)) ** .7; return Math.abs(x - 32) > w ? HOLE : Math.abs(x - 32) < 1 ? hex('a8c878') : ramp(['1c4c28', '3c8038', '78a850'], .35 + (n(x, y, 5) - .5) * .7 + (Math.abs((y + Math.abs(x - 32)) % 9) < 1 ? .3 : 0)); });
def('leaf3', (x, y, n) => { const w = 20 * Math.sin(Math.PI * Math.min(1, (y + 3) / 66)) ** .6, e = Math.hypot((x - 32) / 1.2, y - 24); return Math.abs(x - 32) > w ? HOLE : e < 3 ? hex('100820') : e < 7 ? glow(hex('fff0c0')) : e < 9 ? hex('b03870') : ramp(['301c60', '8838a0', 'f088b0'], y / 64 + (n(x, y, 5) - .5) * .5); });
def('corktile', (x, y, n, r) => r() < .1 ? hex('70482c') : ramp(['a87848', 'c89860'], n(x, y, 14)));

// --- people ---
const eyes = (g, x, y, iris, o = {}) => { for (const s of [-1, 1]) { const X = 32 + s * x; g.fillStyle = '#f8f4ec'; g.fillRect(X - 5, y - 3, 10, 6); g.fillStyle = iris; g.fillRect(X - 2, y - 3, 5, 6); g.fillStyle = '#100c10'; g.fillRect(X - 1, y - 1, 2, 3); g.fillStyle = o.lid || '#7c4838'; g.fillRect(X - 6, y - 5, 12, 2); if (o.brow) { g.fillStyle = o.brow; g.fillRect(X - 6, y - 10, 12, 2); } } };
const skinned = (g, base, dark, seed) => { const R = rng(seed); g.fillStyle = base; g.fillRect(0, 0, 64, 64); g.fillStyle = dark; g.globalAlpha = .13; for (let i = 0; i < 70; i++) g.fillRect(R() * 64, R() * 64, 5, 4); g.globalAlpha = .3; g.fillRect(0, 0, 7, 64); g.fillRect(57, 0, 7, 64); g.fillRect(8, 57, 48, 7); g.globalAlpha = 1; };
const jean = (g, o) => { skinned(g, o.skin, o.dark, 3); g.fillStyle = o.hair; g.fillRect(0, 0, 64, 10); for (let i = 0; i < 9; i++) g.fillRect(i * 8 - 2, 8, 7, 3 + (i * 5) % 6); eyes(g, 13, 28, '#587848', { lid: o.lid, brow: o.brow }); if (o.specs) { g.strokeStyle = '#c04050'; g.lineWidth = 2; g.strokeRect(12, 21, 15, 13); g.strokeRect(37, 21, 15, 13); g.fillStyle = '#c04050'; g.fillRect(27, 26, 10, 2); } g.fillStyle = o.dark; g.fillRect(29, 34, 2, 6); g.fillRect(30, 40, 6, 2); g.fillStyle = '#e08878'; g.globalAlpha = .5; g.fillRect(9, 38, 11, 6); g.fillRect(44, 38, 11, 6); g.globalAlpha = 1; g.fillStyle = o.lip; g.fillRect(24, 48, 16, 3); g.fillRect(22, 46, 3, 3); g.fillRect(39, 46, 3, 3); if (o.lines) { g.fillStyle = o.dark; for (const [x, y, w] of [[8, 34, 7], [49, 34, 7], [20, 14, 24], [22, 17, 20], [19, 42, 2], [43, 42, 2], [18, 45, 2], [44, 45, 2]]) g.fillRect(x, y, w, 1); } };
pic('jean0', 1, 1, g => jean(g, { skin: '#e4b898', dark: '#a87058', hair: '#a86840', lid: '#5878a0', brow: '#80502c', lip: '#c04848', specs: 1 }));
pic('jean1', 1, 1, g => jean(g, { skin: '#dcb098', dark: '#9c6854', hair: '#c4bcb4', lid: '#7890a8', brow: '#a89c90', lip: '#b05050', specs: 1, lines: 1 }));
pic('jean2', 1, 1, g => { const R = g.createLinearGradient(0, 0, 0, 64); R.addColorStop(0, '#fcf4ec'); R.addColorStop(1, '#f0d4cc'); g.fillStyle = R; g.fillRect(0, 0, 64, 64); g.fillStyle = '#f8fcfc'; g.fillRect(0, 0, 64, 8); for (const s of [-1, 1]) { const X = 32 + s * 13; g.fillStyle = '#fff'; g.fillRect(X - 6, 24, 12, 8); g.fillStyle = '#48d8d0'; g.fillRect(X - 3, 24, 6, 8); g.fillStyle = '#fff'; g.fillRect(X - 1, 26, 2, 2); } g.fillStyle = '#e0b0a8'; g.fillRect(31, 38, 2, 2); g.fillStyle = '#e07890'; g.fillRect(23, 47, 18, 2); g.fillRect(21, 46, 2, 1); g.fillRect(41, 46, 2, 1); });
pic('jean3', 1, 1, g => { g.fillStyle = '#fff0d0'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 4; i++) { g.fillStyle = ['#ffd8a8', '#ffb8a0', '#e898b8', '#fff8e8'][i]; g.fillRect(6 + i * 4, 4 + i * 6, 52 - i * 8, 56 - i * 11); } g.fillStyle = '#5c3060'; for (const [x, y] of [[17, 22], [43, 22], [30, 12]]) g.fillRect(x, y, 5, 6); g.fillRect(22, 46, 20, 2); }, 255);
pic('waltface', 1, 1, g => { skinned(g, '#d8a484', '#8c5840', 9); g.fillStyle = '#d8d4cc'; g.fillRect(0, 12, 6, 26); g.fillRect(58, 12, 6, 26); eyes(g, 12, 27, '#5878a0', { lid: '#a06c54', brow: '#e0dcd4' }); g.fillStyle = '#b87860'; g.fillRect(27, 29, 10, 13); g.fillStyle = '#e0dcd4'; g.fillRect(17, 42, 30, 6); g.fillRect(14, 45, 6, 5); g.fillRect(44, 45, 6, 5); g.fillStyle = '#80483c'; g.fillRect(25, 50, 14, 2); g.fillStyle = '#8c5840'; for (const [x, y, w] of [[10, 34, 10], [44, 34, 10], [16, 13, 32], [19, 17, 26]]) g.fillRect(x, y, w, 1); });
def('hairred', (x, y, n) => ramp(['70402c', 'a86840', 'd09060'], n(x, y, 16, 5))); def('hairgrey', (x, y, n) => ramp(['908880', 'c4bcb4', 'e8e4dc'], n(x, y, 16, 5))); def('hairlight', (x, y, n) => glow(ramp(['b8f0ec', 'ffffff'], n(x, y, 12, 3))));
def('flesh', (x, y, n) => ramp(['b88068', 'e0b494'], .4 + n(x, y, 5) * .5)); def('fleshold', (x, y, n) => ramp(['a87058', 'd8a484'], .3 + n(x, y, 9) * .6)); def('fleshnew', (x, y, n) => ramp(['f0d0c4', 'fff4ec'], n(x, y, 2))); def('fleshlight', (x, y, n) => glow(ramp(['ffb8a0', 'fff0d0', 'ffffff'], n(x, y, 3))));
def('cardigan', (x, y, n) => ramp(['702c4c', 'a04468', 'c06c88'], .4 + (x % 6 < 2 ? .25 : 0) + (n(x, y, 10) - .5) * .5)); def('blouse', (x, y, n) => Math.hypot(x % 16 - 8, y % 16 - 8) < 2.5 ? hex('d87888') : ramp(['e8e0d0', 'fcf8f0'], n(x, y, 5)));
def('smoothsuit', (x, y, n) => Math.abs(x - 32) < 1 ? glow(hex('70e8e0')) : ramp(['b0c4d8', 'f0f8fc'], n(x, y, 2) + .1)); def('tweed', (x, y, n) => ramp(['54442c', '7c6848', '9c8860'], ((x + y) % 8 < 4 ? .3 : .6) + (n(x, y, 14) - .5) * .7)); def('trousers', (x, y, n) => ramp(['343840', '505868'], n(x, y, 12)));
def('someonecoat', (x, y, n) => ramp(['2c3c5c', '486088', '6880a8'], .4 + (n(x, y, 9) - .5) * .7)); def('someoneface', (x, y, n) => { const d = Math.hypot((x - 32) / 1, (y - 30) / 1.2); return ramp(['8c6458', 'd0a48c', 'e8c4ac'], .75 - d / 60 + (n(x, y, 5) - .5) * .4); });
// Your own hands. Look at them sometimes.
def('hand0', (x, y, n) => ramp(['b07c60', 'd8a888', 'ecc4a4'], .5 + (n(x, y, 6) - .5) * .6)); def('hand1', (x, y, n) => ramp(['d8b4a4', 'f4dccc'], .5 + (n(x, y, 2) - .5) * .5)); def('hand2', (x, y, n) => Math.abs((x + y) % 32 - 16) < 1 ? glow(hex('90fff0')) : ramp(['c8d8e8', 'f8fcff'], n(x, y, 3))); def('hand3', (x, y, n) => glow(ramp(['ffa890', 'ffe8b8', 'ffffff'], n(x, y, 4))));

// --- the tank ---
def('gravel', (x, y, n, r) => { const k = (x >> 2) * 7 + (y >> 2) * 13; return ramp(['b86848', 'e8a870', 'f0d8a8', '88b8b0'], (k * 37 % 17) / 17 + r() * .1); });
def('tankwater', (x, y, n) => glow(ramp(['0c3444', '145464', '2c8088'], n(x, y, 3, 5) * .8 + (1 - y / 64) * .3)));
def('weed', (x, y, n) => Math.abs(x - 32 - Math.sin(y / 9) * 9) < 5 - (64 - y) * -.02 ? ramp(['1c6838', '58b050'], n(x, y, 5)) : HOLE);
const fish = (body, fin, o = {}) => (x, y, n) => { const u = (x - 27) / 20, v = (y - 32) / (o.fat || 13), b = u * u + v * v; const t = x > 42 && Math.abs(y - 32) < (x - 42) * .9 + 2 - Math.max(0, 58 - x) * -.02; if (b > 1 && !t && !(Math.abs(x - 28) < 9 && y < 32 - (o.fat || 13) + 3 && y > 32 - (o.fat || 13) - 6 + Math.abs(x - 26) * .5)) return HOLE; const e = Math.hypot(x - 14, y - 29); if (e < 1.8) return hex('080808'); if (e < 4) return glow(hex('fffce8')); if (o.stripe && b < 1 && Math.abs(y - 31) < 3) return glow(hex(o.stripe)); return b < 1 ? ramp(body, .8 - (v + 1) / 2 * .7 + (((x >> 2) + (y >> 2)) & 1 ? .12 : 0) + (n(x, y, 6) - .5) * .3) : ramp(fin, n(x, y, 8)); };
def('fish0', fish(['c85018', 'f08828', 'ffd070'], ['d86820', 'f8b050'])); def('fish1', fish(['101c50', '2848a0', '5088e0'], ['c83858', 'f07080'], { fat: 9, stripe: '70fff0' }));
pic('fish2', 1, 1, g => { g.clearRect(0, 0, 64, 64); g.fillStyle = '#e8b0a0'; g.beginPath(); g.ellipse(27, 32, 22, 16, 0, 0, TAU); g.fill(); g.fillStyle = '#d07888'; g.beginPath(); g.moveTo(44, 32); g.lineTo(62, 16); g.lineTo(58, 32); g.lineTo(62, 48); g.fill(); g.fillStyle = '#fff'; g.fillRect(9, 23, 9, 7); g.fillStyle = '#304060'; g.fillRect(11, 24, 4, 5); g.fillStyle = '#784050'; g.fillRect(8, 19, 11, 2); g.fillRect(6, 38, 11, 2); g.strokeStyle = '#c8c8d0'; g.lineWidth = 2; g.strokeRect(7, 21, 13, 11); });
def('castle', (x, y, n) => y % 16 < 1 || (x + (y >> 4) * 9) % 18 < 1 ? hex('604878') : ramp(['8868a0', 'b898c0', 'd8c0d8'], n(x, y, 7)));
def('scales', (x, y, n) => { const r = y >> 3, u = (x + (r & 1) * 5.33) % 10.667 - 5.33, d = Math.hypot(u, (y % 8) - 1) / 8; return ramp(['30101c', 'a83820', 'f08030', 'ffd880'], .85 - d * .8 + (n(x, y, 3) - .5) * .4); });
pic('fisheye', 2, 2, g => { g.fillStyle = '#e07828'; g.fillRect(0, 0, 128, 128); for (const [r, c] of [[62, '#803018'], [56, '#f8f0d0'], [44, '#e8c040'], [38, '#a86018'], [26, '#080410']]) { g.fillStyle = c; g.beginPath(); g.arc(64, 64, r, 0, TAU); g.fill(); } g.strokeStyle = '#ffe890'; for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(64 + Math.cos(i * .24) * 28, 64 + Math.sin(i * .24) * 28); g.lineTo(64 + Math.cos(i * .24) * 42, 64 + Math.sin(i * .24) * 42); g.stroke(); } g.fillStyle = '#fff'; g.fillRect(44, 40, 14, 12); }, 255);

// --- outside ---
def('lawn', (x, y, n) => ramp(['3c7838', '68a048', '98c060'], .4 + (n(x, y, 12) - .5) * .9)); def('street', (x, y, n) => ramp(['50505c', '6c6c74'], n(x, y, 12))); def('siding', (x, y, n) => ramp(['b8a890', 'e8dcc4'], (y % 8) / 9 + n(x, y, 4) * .2)); def('shingle', (x, y, n) => ramp(['5c3830', '8c5848'], (y % 8) / 9 + (n(x, y, 16) - .5) * .4 - ((x + (y >> 3) * 6) % 12 < 1 ? .3 : 0)));
def('housefront', (x, y, n) => { const w = x > 8 && x < 26 || x > 38 && x < 56, h = y > 16 && y < 40; if (w && h) return x === 17 || x === 47 || y === 28 ? hex('fcf4e0') : glow(ramp(['f8d880', 'fff0b8'], y / 64)); return ramp(['c08870', 'e0b098'], (y % 8) / 9 + n(x, y, 4) * .2); });
def('hedge', (x, y, n) => ramp(['1c4c28', '407838', '70a048'], n(x, y, 9))); def('towerday', (x, y, n) => x % 8 < 2 || y % 8 < 3 ? ramp(['8894a8', 'a8b4c4'], n(x, y, 4)) : ramp(['304868', '6898b8', 'c8e8f0'], n(x >> 3, y >> 3, 20) + .1)); 
def('towernight', (x, y, n) => { const k = ((x >> 3) * 31 + (y >> 3) * 57) % 13; return x % 8 < 2 || y % 8 < 3 ? hex('1c2038') : k < 7 ? glow(hex(['ffe8a0', 'ffd070', 'a8f0ff', 'ffb0c0'][k % 4])) : hex('2c3050'); });
def('towernew', (x, y, n) => { const s = Math.sin((x + n(x, y, 2) * 40) / S * TAU * 2); return Math.abs(s) < .1 ? glow(hex('b0fff0')) : ramp(['8cb0d0', 'e0f0f8', 'f8d8e8'], .5 + s * .45); });
def('towerodd', (x, y, n) => { const d = (Math.hypot(x - 32, y - 32) + n(x, y, 3) * 20) % 11; return d < 1.4 ? glow(hex('fff0a8')) : ramp(['281040', '703078', 'e07090'], d / 11); });
def('craneyellow', (x, y) => ((x + y) >> 3) & 1 ? hex('f0b820') : hex('302818')); def('cloudbit', (x, y, n) => n(x, y, 4) * Math.max(0, 1 - Math.hypot((x - 32) / 31, (y - 34) / 22)) > .2 ? ramp(['f0d8d0', 'ffffff'], 1 - y / 64) : HOLE);
// --- far too much of it ---
def('mesh0', (x, y, n) => { const k = ((x >> 3) * 17 + (y >> 3) * 29) % 23, e = x % 8 < 1 || y % 8 < 1; return glow(e ? hex('283c78') : k < 4 ? hex(['fff4c0', '80f0ff', 'ffa0d0', 'ffffff'][k]) : k < 9 ? hex('3c58a8') : ramp(['080818', '182050'], n(x, y, 4))); });
def('roomlet', (x, y, n) => { const e = Math.min(x, y, 63 - x, 63 - y); if (e < 4) return hex('c8a878'); if (e < 6) return hex('604028'); if (y > 44 && x > 22 && x < 42) return hex(y < 48 ? 'f08838' : 'a84018'); if (y > 26 && x > 26 && x < 38) return hex(y < 35 ? 'd8a888' : '486088'); return glow(ramp(['f8d890', 'fff4d0'], 1 - y / 70)); });
def('starry', (x, y) => { const d = Math.abs(x - 32) * Math.abs(y - 32), r = Math.hypot(x - 32, y - 32); return glow([255, 250, 230].map(v => v * clamp((r < 5 ? 1 : 0) + Math.max(0, 1 - d / 14) * Math.max(0, 1 - r / 30), 0, 1))); });
def('clinicboard', (x, y, n) => ramp(['b8b4a8', 'd8d4c8'], n(x, y, 3))); def('linen', (x, y, n) => ramp(['d8dce0', 'fcfcfc'], n(x, y, 7, 3)));

// --- further out ---
def('cell', (x, y, n) => { const d = Math.hypot(x - 32, y - 32); return d < 9 ? ramp(['501040', 'a83868'], n(x, y, 6)) : d > 28 + 4 * n(x, y, 3) ? ramp(['f0a088', 'ffd8b8'], n(x, y, 5)) : ramp(['b83850', 'e87870', 'f8a890'], d / 32 + (n(x, y, 5) - .5) * .5); });
def('blood', (x, y, n) => { const d = Math.hypot(x - 32, y - 32) / 32; return ramp(['901828', 'd83838', 'f07058'], .15 + d * .75 + (n(x, y, 4) - .5) * .2); });
def('earth', (x, y, n) => { const v = n(x, y, 4, 4, 4), p = Math.abs(y - 32) / 32; return p > .88 + v * .1 ? hex('f8fcff') : v > .54 ? ramp(['387830', '88a848', 'c8b078'], (v - .54) * 5) : ramp(['102868', '2060b0', '48a0d0'], v * 1.7); });
def('earthlit', (x, y, n, r) => { const v = n(x, y, 4, 4, 4); return v > .52 && r() < .4 ? glow(hex('ffd070')) : glow([0, 0, 0]); });
def('circuit', (x, y, n) => { const a = x % 16, b = y % 16, k = ((x >> 4) * 7 + (y >> 4) * 11) % 5; return (k < 2 && a === 8) || (k > 1 && k < 4 && b === 8) || (k === 4 && a + b === 16) ? hex('e8c860') : Math.hypot(a - 8, b - 8) < 2.4 ? hex('f0e8c0') : ramp(['0c3828', '18583c'], n(x, y, 6)); });
def('keycap', (x, y, n) => { const e = Math.min(x, y, 63 - x, 63 - y); return e < 5 ? hex('8c8878') : e < 8 ? hex('fcf8ec') : ramp(['d0ccb8', 'ece8d8'], .5 + (n(x, y, 4) - .5) * .5); });
def('cloudtop', (x, y, n) => ramp(['b8a0d0', 'e8c8d8', 'fff4e8'], (n(x, y, 3, 3, 4) - .2) * 1.6));
def('sunny', (x, y) => { const d = Math.hypot(x - 31.5, y - 31.5), a = Math.atan2(y - 31.5, x - 31.5); return d < 17 ? glow(hex('fff0a0')) : d < 22 + 7 * Math.cos(a * 10) ? glow(hex('f8a838')) : HOLE; });
def('moony', (x, y, n) => Math.hypot(x - 31.5, y - 31.5) < 28 ? glow(ramp(['9098b8', 'd8e0f0', 'fcfcff'], n(x, y, 5))) : HOLE);
def('ring', (x, y) => { const d = Math.hypot(x - 31.5, y - 31.5); return glow([255, 255, 255].map(v => v * Math.max(0, 1 - Math.abs(d - 27) / 3.4))); });
def('drop', (x, y) => { const w = 9 * Math.sin(Math.PI * Math.min(1, (y + 6) / 72)) ** .7 * (y / 64); return Math.abs(x - 32) > w ? HOLE : glow(Math.abs(x - 30) < 2 && y > 26 ? hex('ffffff') : hex(y > 44 ? 'a8dcff' : '5898d8')); });
def('petals', (x, y) => { const d = Math.hypot(x - 31.5, y - 31.5), a = Math.atan2(y - 31.5, x - 31.5); return d > 31 * (.62 + .38 * Math.abs(Math.cos(a * 4))) ? HOLE : ramp(['fff0a0', 'f070a0', '9030a0'], d / 32); });

live('sign', 4, 2, 255); live('clock', 2, 2, 128); live('news', 3, 2, 128); live('glass', 4, 2, 255); live('ticket', 1, 1, 128); live('board', 3, 2, 128); live('plate', 2, 1, 128);

function quantise(img) { // median cut to 16 colours, alpha codes untouched
  const all = []; for (let i = 0; i < img.length; i += 4) if (img[i + 3]) all.push([img[i], img[i + 1], img[i + 2], i]); if (!all.length) return; const boxes = [all];
  while (boxes.length < 16) { let bi = -1, bs = 0, bc = 0; boxes.forEach((b, i) => { if (b.length > 1) for (let c = 0; c < 3; c++) { let lo = 255, hi = 0; for (const p of b) { if (p[c] < lo) lo = p[c]; if (p[c] > hi) hi = p[c]; } const s = (hi - lo) * Math.sqrt(b.length); if (s > bs) bs = s, bi = i, bc = c; } }); if (bi < 0) break; const b = boxes[bi].sort((a, c) => a[bc] - c[bc]), m = b.length >> 1; boxes.splice(bi, 1, b.slice(0, m), b.slice(m)); }
  for (const b of boxes) for (let c = 0; c < 3; c++) { let a = 0; for (const p of b) a += p[c] / b.length; for (const p of b) img[p[3] + c] = Math.round(a / 8.226) * 8.226; }
}
// Cut a painted canvas into tiles. put(k, tile) receives each.
export function tiles(img, cols, rows, code, put) { const W = cols * S; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const o = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = ((r * S + y) * W + c * S + x) * 4, q = (y * S + x) * 4; if (img[i + 3] < 128) continue; o[q] = img[i]; o[q + 1] = img[i + 1]; o[q + 2] = img[i + 2]; o[q + 3] = code; } put(r * cols + c, o); } }
// Paints everything, a little at a time so the loading screen keeps moving.
export async function paintAll(rest) {
  const out = new Uint8Array(S * S * 4 * layers); let k = 0, t = performance.now(); const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
  for (const J of jobs) {
    if (J.fn) { const o = out.subarray(k * S * S * 4, (k + 1) * S * S * 4), n = noiser(k * 13 + 41), r = rng(k + 733); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = J.fn(x, y, n, r); o.set([c[0], c[1], c[2], c[3] ?? 128], (y * S + x) * 4); } if (!['white', 'light', 'halo', 'shade', 'starry', 'ring'].some(q => TEX[q] === k)) quantise(o); k++; }
    else { if (J.paint) { cv.width = J.cols * S; cv.height = J.rows * S; J.paint(g, cv.width, cv.height); tiles(g.getImageData(0, 0, cv.width, cv.height).data, J.cols, J.rows, J.code, (i, o) => { quantise(o); out.set(o, (k + i) * S * S * 4); }); } k += J.cols * J.rows; }
    if (performance.now() - t > 60) { await rest(k / layers); t = performance.now(); }
  }
  return { data: out, layers };
}
export const count = () => layers;
