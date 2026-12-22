// Words that hang in front of you: the card at the start, what somebody just said, a question, the menu.
import { m4, quat } from './math.js';
const FONT = 'Verdana, "DejaVu Sans", sans-serif';
export const WHO = { jean: ['JEAN', '#ff9c80'], walter: ['MAN WITH THE PAPER', '#e8c878'], tannoy: ['LOUDSPEAKER', '#90d8d0'] };
export class Panel {
  constructor(w, h, width) { this.cv = document.createElement('canvas'); this.w = this.cv.width = w; this.h = this.cv.height = h; this.g = this.cv.getContext('2d'); this.p = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.width = width; this.key = null; }
  draw(key, R, f) { if (key === this.key) return this; this.key = key; this.g.clearRect(0, 0, this.w, this.h); f(this, this.g); this.tex = R.canvasTex(this.cv, this.tex); return this; } // redrawn only when it says something new
  rect(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(x, y, w, h); }
  t(s, x, y, size, c, o = {}) { const g = this.g; g.font = `${o.bold === false ? '' : 'bold '}${size}px ${o.mono ? 'monospace' : FONT}`; g.textAlign = o.align || 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = c; g.fillText(s, x, y); }
  wrap(s, size, width, bold = true) { this.g.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`; const out = ['']; for (const w of s.split(' ')) { const l = out[out.length - 1], n = l ? l + ' ' + w : w; if (l && this.g.measureText(n).width > width) out.push(w); else out[out.length - 1] = n; } return out; }
  // A numbered slip, torn along the top.
  slip(c = '#f8d0c0') { const { w, h, g } = this; this.rect(0, 8, w, h - 8, '#200c0c'); this.rect(4, 8, w - 8, h - 12, c); g.fillStyle = c; for (let x = 4; x < w - 8; x += 16) { g.beginPath(); g.moveTo(x, 9); g.lineTo(x + 8, 0); g.lineTo(x + 16, 9); g.fill(); } this.rect(18, 24, w - 36, 3, '#883028'); this.rect(18, h - 22, w - 36, 3, '#883028'); }
  face(eye) { this.q = quat.look(this.p.map((v, i) => v - eye[i]), [0, 1, 0]); return this; }
  matrix() { const m = m4.fromQP(m4.create(), this.q, this.p), a = this.width / 2, b = a * this.h / this.w; for (let i = 0; i < 3; i++) { m[i] *= a; m[4 + i] *= b; } return m; }
  // Where a ray meets it: [across, down], 0..1, or null.
  hit({ o, d }) { const a = quat.irot(this.q, o.map((v, i) => v - this.p[i])), b = quat.irot(this.q, d); if (b[2] > -.01) return null; const t = -a[2] / b[2], u = (a[0] + b[0] * t) / this.width + .5, v = .5 - (a[1] + b[1] * t) / (this.width * this.h / this.w); return t > 0 && u > 0 && u < 1 && v > 0 && v < 1 ? [u, v] : null; }
}
const INK = '#40100c', FAINT = '#a04838';
export class Words {
  constructor(R) { this.R = R; this.card = new Panel(720, 520, 1.25); this.cap = new Panel(960, 190, 1.5); this.ask = new Panel(620, 74, .8); this.list = new Panel(560, 420, .95); this.last = new Panel(640, 440, 1.05); this.tag = new Panel(520, 96, .92); }
  // place(r, up): a spot r metres ahead and `up` from eye height, where words should be. dev: 'xr', 'key' or 'touch'.
  all(G, dev, eye, place) {
    const { R } = this, out = [], put = (P, r, u) => { P.p = place(r, u); P.face(eye); P.shown = true; out.push([P, P.matrix()]); }; for (const P of [this.card, this.cap, this.ask, this.list, this.last, this.tag]) P.shown = false;
    if (!G.begun) {
      const go = G.loaded === false ? 'One moment, please' : { xr: 'Pull the trigger to begin', key: 'Click, or press Enter, to begin', touch: 'Tap to begin' }[dev], how = { xr: ['Look at anything you like.', 'Keep looking, and that is where you go.', 'Look away, and nothing happens.'], key: ['Drag, or use the arrow keys, to look around.', 'Keep looking at something, and that is where you go.', 'Best in a headset, and with sound.'], touch: ['Drag to look around.', 'Keep looking at something, and that is where you go.', 'Best in a headset, and with sound.'] }[dev];
      this.card.draw(dev + go, R, (P) => { P.slip(); P.t('NOW SERVING', 360, 100, 64, INK); P.t('0001', 360, 226, 128, '#c83828', { mono: 1 }); P.t('Please take a seat.', 360, 280, 26, FAINT); how.forEach((l, i) => P.t(l, 360, 336 + i * 32, 20, INK, { bold: false })); P.t(go, 360, 466, 28, INK); }); put(this.card, 1.75, .04); return out;
    }
    if (G.menu) { const L = G.lines(); this.list.draw(L.map(l => l[0]).join() + G.menu.sel, R, P => { P.slip('#f8ecd8'); P.t('PLEASE WAIT', 280, 76, 34, INK); L.forEach((l, i) => { const y = 108 + i * 68; if (i === G.menu.sel) P.rect(32, y, 496, 58, '#c83828'); P.t(l[0], 280, y + 39, 27, i === G.menu.sel ? '#fff4e8' : INK); }); }); put(this.list, 1.4, 0); return out; }
    if (G.over && G.over.t > .6) { const E = G.endings, i = E.findIndex(e => e.id === G.over.id), n = G.save.seen.length; const road = G.road(); this.last.draw(G.over.id + n + dev + !!G.leave + road, R, P => { P.slip(['#f8d0c0', '#dcecc0', '#c0e0f0', '#f8ecb0', '#ecd0ec', '#ffffff'][i]); P.t(E[i].name, 320, 130, Math.min(52, 900 / E[i].name.length * 1.05), INK); P.t(`${n} of ${E.length} ways this ends`, 320, 182, 24, FAINT); const way = P.wrap(road, 22, 570, false).slice(0, 4); way.forEach((l, k) => P.t(l, 320, 224 + k * 28, 22, INK, { bold: false })); P.t({ xr: 'Trigger: wait again', key: 'Enter: wait again', touch: 'Tap: wait again' }[dev], 320, 356, 25, INK); if (G.leave) P.t({ xr: 'B: leave', key: 'N: leave', touch: 'Leave is in the corner' }[dev], 320, 392, 22, FAINT); }); put(this.last, 1.6, .02); return out; }
    // What you are looking at, and what will happen if you keep on.
    const w = G.watched; if (w && !G.quick && !G.port) { const d = w.p.map((v, i) => v - eye[i]), l = Math.hypot(...d), k = 1.9 / l; this.tag.draw(w.name + (w.does || ''), R, P => { P.g.globalAlpha = .82; P.rect(0, 0, 520, 96, '#0c0808'); P.g.globalAlpha = 1; P.rect(0, 0, 520, 5, '#f8b840'); P.t(w.name.toUpperCase(), 260, 45, Math.min(33, 780 / w.name.length * 1.05), '#fff8ec'); P.t(w.does || 'keep looking to go in', 260, 77, 22, '#f8c860', { bold: false }); }); const P = this.tag; P.p = [eye[0] + d[0] * k, eye[1] + d[1] * k + (w.r * 1.12 * k + .16) * (G.captions && G.caption ? 1 : -1), eye[2] + d[2] * k]; P.face(eye); P.shown = true; out.push([P, P.matrix()]); }
    if (G.captions && G.caption) { const [n, c] = WHO[G.caption.who]; this.cap.draw(G.caption.text, R, P => { let s = 33, L; do L = P.wrap(G.caption.text, s, 880); while (L.length > 3 && s-- > 20); const h = 42 + L.length * (s + 9), y = 190 - h; P.g.globalAlpha = .8; P.rect(0, y, 960, h, '#0c0808'); P.g.globalAlpha = 1; P.rect(0, y, 6, h, c); P.t(n, 480, y + 24, 18, c); L.forEach((l, i) => P.t(l, 480, y + 24 + (i + 1) * (s + 8), s, '#fff8ec')); }); put(this.cap, 1.9, -.62); }
    if (G.asking && G.asking.t > 1.2 && dev !== 'touch') { this.ask.draw(dev, R, P => { P.g.globalAlpha = .8; P.rect(0, 0, 620, 74, '#0c0808'); P.g.globalAlpha = 1; P.t(dev === 'xr' ? 'Nod, or shake your head  (or A / B)' : 'Y for yes, N for no', 310, 47, 27, '#ffe0a0'); }); put(this.ask, 1.85, G.captions && G.caption ? -.3 : -.5); }
    return out;
  }
}
