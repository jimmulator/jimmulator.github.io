// Panels hung in the world. Lettering is Overpass, drawn for road signs: made to be read at a distance and in a hurry.
import { m4, quat } from './math.js';
export const WHITE = '#ffffff', DIM = '#c2cad2', OFF = '#a6b0ba', GOLD = '#ffd060', RED = '#ff8a78', GREEN = '#84f0a0', BLUE = '#80c8ff';
const FONT = 'Overpass, Roboto, "Helvetica Neue", Arial, sans-serif', font = size => `700 ${size}px ${FONT}`;
export async function letters() { try { const f = new FontFace('Overpass', `url(${new URL('../font/overpass-700.woff2', import.meta.url)})`, { weight: '700' }); document.fonts.add(await f.load()); } catch (e) { console.warn('lettering', e); } } // without it the plain system letters do
let ruler = null;
export const textW = (s, size) => { ruler ||= document.createElement('canvas').getContext('2d'); ruler.font = font(size); return ruler.measureText(s).width; };
export function wrap(s, width, size) { const out = ['']; for (const w of String(s).split(' ')) { const l = out[out.length - 1], n = l ? l + ' ' + w : w; if (l && textW(n, size) > width) out.push(w); else out[out.length - 1] = n; } return out; }

export class Panel {
  constructor(w, h) { this.cv = document.createElement('canvas'); this.w = this.cv.width = w; this.h = this.cv.height = h; this.g = this.cv.getContext('2d'); this.p = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.width = 1; this.key = null; }
  draw(key, R, f) { if (key === this.key) return this; this.key = key; this.g.clearRect(0, 0, this.w, this.h); f(this); this.tex = R.canvasTex(this.cv, this.tex); return this; } // redrawn only when it says something new
  rect(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  frame(x, y, w, h, c, t = 4) { this.rect(x, y, w, t, c); this.rect(x, y + h - t, w, t, c); this.rect(x, y, t, h, c); this.rect(x + w - t, y, t, h, c); }
  // y is the middle of the capitals. align: 0 left, 1 centre, 2 right. fit: squeeze the size until it is no wider than this.
  t(s, x, y, c = WHITE, size = 34, align = 0, fit = 0) { const g = this.g; s = String(s); while (fit && size > 20 && textW(s, size) > fit) size--; g.font = font(size); g.textAlign = ['left', 'center', 'right'][align]; g.textBaseline = 'alphabetic'; g.fillStyle = c; g.fillText(s, x, y + size * .355); return size; }
  lines(s, x, y, width, c = WHITE, size = 34) { for (const l of wrap(s, width, size)) { this.t(l, x, y, c, size); y += size * 1.3; } return y; } // returns where the next line would go
  plate(x = 0, y = 0, w = this.w, h = this.h, edge = null) { this.rect(x, y, w, h, 'rgba(16,19,24,.95)'); if (edge) this.frame(x, y, w, h, edge, 4); }
  bar(x, y, w, k, c, h = 14) { this.rect(x, y, w, h, '#454e58'); this.rect(x, y, w * Math.max(0, Math.min(1, k)), h, c); }
  face(eye) { this.q = quat.look(this.p.map((v, i) => v - eye[i]), [0, 1, 0]); return this; }
  matrix() { const m = m4.fromQP(m4.create(), this.q, this.p), a = this.width / 2, b = a * this.h / this.w; for (let i = 0; i < 3; i++) { m[i] *= a; m[4 + i] *= b; } return m; }
  // Where a ray meets it: [across, down], 0..1, or null.
  at([u, v]) { const w = quat.rot(this.q, [(u - .5) * this.width, (.5 - v) * this.width * this.h / this.w, .01]); return this.p.map((c, i) => c + w[i]); }
  hit({ o, d }) { const a = quat.irot(this.q, o.map((v, i) => v - this.p[i])), b = quat.irot(this.q, d); if (b[2] > -.01) return null; const t = -a[2] / b[2], u = (a[0] + b[0] * t) / this.width + .5, v = .5 - (a[1] + b[1] * t) / (this.width * this.h / this.w); return t > 0 && u > 0 && u < 1 && v > 0 && v < 1 ? [u, v] : null; }
}
