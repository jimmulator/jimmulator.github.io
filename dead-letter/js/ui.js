// Paper things that hang in the air: what Pim says, little cards, the letters and the menu.
import { text, textW } from './tex.js';
import { m4, quat } from './math.js';
export const INK = '#26204c', RED = '#d83048', BLUE = '#3060b8', PAPER = '#fcf4e0', SHADE = '#ecdcb8', DIM = '#8c7c90';
export const wrap = (s, n) => { const out = ['']; for (const w of String(s).split(' ')) { const l = out[out.length - 1]; if (l && l.length + w.length + 1 > n) out.push(w); else out[out.length - 1] = l ? l + ' ' + w : w; } return out; };
export class Panel {
  constructor(w, h) { this.cv = document.createElement('canvas'); this.w = this.cv.width = w; this.h = this.cv.height = h; this.g = this.cv.getContext('2d'); this.p = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.k = 1; this.on = false; this.key = null; }
  // Redraw only when what is written on it changes.
  draw(key, R, f) { if (key === this.key) return; this.key = key; this.g.clearRect(0, 0, this.w, this.h); f(this); this.tex = R.canvasTex(this.cv, this.tex); }
  rect(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  t(s, x, y, c = INK, k = 1, a = 0) { x = Math.round(x - (a === 1 ? textW(s, k) / 2 : a === 2 ? textW(s, k) : 0)); this.g.fillStyle = c; text((X, Y) => this.g.fillRect(X, Y, 1, 1), s, x, Math.round(y), 0, k); }
  sheet(x, y, w, h, air = true) { this.rect(x + 2, y + 2, w, h, 'rgba(20,12,50,.35)'); this.rect(x, y, w, h, PAPER); if (air) { this.g.save(); this.g.beginPath(); this.g.rect(x, y, w, h); this.g.rect(x + 4, y + 4, w - 8, h - 8); this.g.clip('evenodd'); for (let i = -h; i < w + h; i += 24) { for (const [o, c] of [[0, RED], [12, BLUE]]) { this.g.fillStyle = c; this.g.beginPath(); this.g.moveTo(x + i + o, y + h); this.g.lineTo(x + i + o + 6, y + h); this.g.lineTo(x + i + o + 6 + h, y); this.g.lineTo(x + i + o + h, y); this.g.fill(); } } this.g.restore(); } }
  // `width` is how wide the panel is in the world.
  matrix(width) { const m = m4.fromQP(m4.create(), this.q, this.p), a = width / 2, b = a * this.h / this.w; for (let i = 0; i < 3; i++) { m[i] *= a; m[4 + i] *= b; } this.width = width; return this.m = m; }
  face(eye) { this.q = quat.look(this.p.map((v, i) => v - eye[i]), [0, 1, 0]); }
  // Where a ray meets it: 0..1 across and down, or null.
  hit(o, d) { const iq = v => quat.irot(this.q, v), a = iq(o.map((v, i) => v - this.p[i])), b = iq(d); if (b[2] > -.01) return null; const t = -a[2] / b[2], u = (a[0] + b[0] * t) / this.width + .5, v = .5 - (a[1] + b[1] * t) / (this.width * this.h / this.w); return t > 0 && u > 0 && u < 1 && v > 0 && v < 1 ? [u, v] : null; }
}
