// Small plain panels of dot letters, drawn sharp and hung in the world.
import { m4, quat } from './math.js';
export const WHITE = '#f4f4f0', DIM = '#98a0a8', GOLD = '#ffd868', RED = '#ff7868', GREEN = '#7cf09c', BLUE = '#80c8ff';
// Five columns of seven dots for every character from space to z. Blank columns on either side are trimmed, so it reads like a book and not a till.
const F = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0000070000 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0050300000 0808080808 0060600000 2010080402 3E5149453E 00427F4000 4261514946 2141454B31 1814127F10 2745454539 3C4A494930 0171090503 3649494936 064949291E 0036360000 0056360000 0814224100 1414141414 0041221408 0201510906 324979413E 7E1111117E 7F49494936 3E41414122 7F4141221C 7F49494941 7F09090101 3E41415132 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F0204027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 4649494931 01017F0101 3F4040403F 1F2040201F 7F2018207F 6314081463 0304780403 6151494543 007F414100 0204081020 0041417F00 0402010204 4040404040 0001020400 2054545478 7F48444438 3844444420 384444487F 3854545418 087E090102 0C5252523E 7F08040478 00447D4000 2040443D00 7F10284400 00417F4000 7C04180478 7C08040478 3844444438 7C14141408 081414187C 7C08040408 4854545420 043F444020 3C4040207C 1C2040201C 3C4030403C 4428102844 0C5050503C 4464544C44'.split(' ').map(g => { const c = g.match(/../g).map(h => parseInt(h, 16)); while (c.length > 1 && !c[0]) c.shift(); while (c.length > 1 && !c[c.length - 1]) c.pop(); return c; }); F[0] = [0, 0, 0];
const glyph = ch => F[ch.charCodeAt(0) - 32] || F[31];
export const textW = (s, k = 1) => { let w = 0; for (const c of String(s)) w += glyph(c).length + 1; return Math.max(0, w - 1) * k; };
export function wrap(s, width) { const out = ['']; for (const w of String(s).split(' ')) { const l = out[out.length - 1], n = l ? l + ' ' + w : w; if (l && textW(n) > width) out.push(w); else out[out.length - 1] = n; } return out; }

export class Panel {
  constructor(w, h) { this.cv = document.createElement('canvas'); this.w = this.cv.width = w; this.h = this.cv.height = h; this.g = this.cv.getContext('2d'); this.p = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.width = 1; this.key = null; }
  draw(key, R, f) { if (key === this.key) return this; this.key = key; this.g.clearRect(0, 0, this.w, this.h); f(this); this.tex = R.canvasTex(this.cv, this.tex); return this; } // redrawn only when it says something new
  rect(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  // align: 0 left, 1 centre, 2 right
  t(s, x, y, c = WHITE, k = 1, align = 0, max = 1e9) { x = Math.round(x - (align === 1 ? textW(s, k) / 2 : align === 2 ? textW(s, k) : 0)); y = Math.round(y); const S = String(s).slice(0, max); for (const [d, col] of [[1, '#080818'], [0, c]]) { this.g.fillStyle = col; let X = x + d * Math.ceil(k / 2); for (const ch of S) { const g = glyph(ch); for (let i = 0; i < g.length; i++) for (let r = 0; r < 7; r++) if (g[i] >> r & 1) this.g.fillRect(X + i * k, y + d * Math.ceil(k / 2) + r * k, k, k); X += (g.length + 1) * k; } } }
  plate(x = 0, y = 0, w = this.w, h = this.h, edge = '#98a0a8') { this.rect(x, y, w, h, edge); this.rect(x + 1, y + 1, w - 2, h - 2, 'rgba(20,24,30,.92)'); }
  bar(x, y, w, k, c) { this.rect(x, y, w, 5, '#3c444c'); this.rect(x, y, w * Math.max(0, Math.min(1, k)), 5, c); }
  face(eye) { this.q = quat.look(this.p.map((v, i) => v - eye[i]), [0, 1, 0]); return this; }
  matrix() { const m = m4.fromQP(m4.create(), this.q, this.p), a = this.width / 2, b = a * this.h / this.w; for (let i = 0; i < 3; i++) { m[i] *= a; m[4 + i] *= b; } return m; }
  // Where a ray meets it: [across, down], 0..1, or null.
  at([u, v]) { const w = quat.rot(this.q, [(u - .5) * this.width, (.5 - v) * this.width * this.h / this.w, .01]); return this.p.map((c, i) => c + w[i]); }
  hit({ o, d }) { const a = quat.irot(this.q, o.map((v, i) => v - this.p[i])), b = quat.irot(this.q, d); if (b[2] > -.01) return null; const t = -a[2] / b[2], u = (a[0] + b[0] * t) / this.width + .5, v = .5 - (a[1] + b[1] * t) / (this.width * this.h / this.w); return t > 0 && u > 0 && u < 1 && v > 0 && v < 1 ? [u, v] : null; }
}
