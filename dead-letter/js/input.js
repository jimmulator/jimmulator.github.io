// Thumbs, hands, keys, mouse or glass: all of it turned into where Pim should go and where your hands are.
import { clamp } from './math.js';
import { PHONE } from './phone.js';
export class Input {
  constructor(el) {
    this.key = {}; this.edge = {}; this.prev = {}; this.device = matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'key'; this.ptr = { x: 0, y: 0, on: false, down: false, id: null }; this.stick = { id: null, x: 0, y: 0 }; this.lean = 0; this.enabled = true;
    const on = (t, n, f, o) => t.addEventListener(n, e => { if (this.enabled) f(e); }, o);
    on(window, 'keydown', e => { if (e.repeat) return; this.key[e.code] = 1; this.edge[e.code] = 1; this.device = 'key'; if (/Arrow|Space/.test(e.code)) e.preventDefault(); }); on(window, 'keyup', e => this.key[e.code] = 0); on(window, 'blur', () => { this.key = {}; this.ptr.on = false; });
    const at = e => { const r = el.getBoundingClientRect(); this.ptr.x = (e.clientX - r.left) / r.width * 2 - 1; this.ptr.y = 1 - (e.clientY - r.top) / r.height * 2; };
    // On glass the left third is a stick unless a finger lands on something that can be moved.
    on(el, 'pointerdown', e => { if (e.pointerType === 'touch') { this.device = 'touch'; const hit = PHONE || this.wants?.(e); if (e.clientX < innerWidth * .42 && !hit && this.stick.id === null) { this.stick = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: 0, y: 0 }; return; } if (!hit) { this.tap = e.pointerId; this.edge.Tap = 1; } } at(e); this.ptr.on = true; this.ptr.down = !(PHONE && this.menu?.()); this.ptr.id = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch {} });
    on(el, 'pointermove', e => { const s = this.stick; if (e.pointerId === s.id) { const k = Math.min(innerWidth, innerHeight) * .13; s.x = clamp((e.clientX - s.sx) / k, -1, 1); s.y = clamp((e.clientY - s.sy) / k, -1, 1); } else if (e.pointerType !== 'touch' || e.pointerId === this.ptr.id) at(e); });
    for (const n of ['pointerup', 'pointercancel']) on(el, n, e => { if (e.pointerId === this.stick.id) this.stick = { id: null, x: 0, y: 0 }; if (e.pointerId === this.tap) this.tap = null; if (e.pointerId === this.ptr.id) { if (PHONE && n === 'pointerup' && this.menu?.()) this.ptr.down = true; /* in a menu a thumb slides to the right line, and lifting it chooses */ this.ptr.on = false; this.ptr.id = null; } });
  }
  // Let go of everything: another channel is on, or this one has only just come on.
  clear() { this.key = {}; this.edge = {}; this.ptr.on = this.ptr.down = false; this.ptr.id = null; this.tap = null; this.stick = { id: null, x: 0, y: 0 }; this.lean = this.push = 0; }
  hit(n, v) { const p = this.prev[n]; this.prev[n] = v; return v && !p; }
  read(dt, xr) {
    const o = { x: 0, z: 0, jump: 0, held: 0, ok: 0, menuX: 0, menuY: 0, pause: 0, recentre: 0, yes: 0, no: 0, hands: [null, null] }, K = this.key, E = this.edge; const tilt = (n, x, y) => { const my = Math.abs(y) > .6 ? Math.sign(y) : 0, mx = Math.abs(x) > .6 ? Math.sign(x) : 0; if (my && this.prev[n + 'y'] !== my) o.menuY = my; if (mx && this.prev[n + 'x'] !== mx) o.menuX = mx; this.prev[n + 'y'] = my; this.prev[n + 'x'] = mx; };
    if (xr) { this.device = 'xr'; for (const c of xr) { const b = c.gp?.buttons || [], ax = c.gp?.axes || [], n = c.hand, pr = i => !!b[i]?.pressed, q = i => b[i]?.value || 0, x = ax[2] ?? ax[0] ?? 0, y = ax[3] ?? ax[1] ?? 0; if (Math.hypot(x, y) > Math.hypot(o.x, o.z)) { o.x = x; o.z = y; } if (this.hit(n + 'a', pr(4))) o.jump = o.ok = 1; if (pr(4)) o.held = 1; if (this.hit(n + 'b', pr(5))) o.pause = 1; if (this.hit(n + 's', pr(3))) o.recentre = 1; tilt(n, x, y); const grip = q(1) > .5 || q(0) > .5, i = n === 'left' ? 0 : 1; if (this.hit(n + 't', q(0) > .5)) o.ok = 1; if (c.p) o.hands[i] = { ...c, grip, edge: this.hit(n + 'g', grip) }; } }
    else {
      o.x = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + this.stick.x; o.z = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0) + this.stick.y; if (E.Space || E.Tap) o.jump = 1; if (K.Space || this.tap != null) o.held = 1; if (E.Enter || E.Space) o.ok = 1; if (E.Escape || E.KeyP) o.pause = 1; if (E.KeyY) o.yes = 1; if (E.KeyN) o.no = 1;
      if (E.ArrowUp || E.KeyW) o.menuY = -1; if (E.ArrowDown || E.KeyS) o.menuY = 1; if (E.ArrowLeft || E.KeyA) o.menuX = -1; if (E.ArrowRight || E.KeyD) o.menuX = 1; this.lean += ((K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0) + (this.push || 0) - this.lean) * Math.min(1, dt * 5);
      for (const g of navigator.getGamepads?.() || []) { if (!g?.connected || g.mapping !== 'standard') continue; const b = i => !!g.buttons[i]?.pressed, [x, y, rx] = g.axes; if (Math.hypot(x, y) > .15) { o.x += x; o.z += y; this.device = 'pad'; } if (Math.abs(rx) > .2) this.lean += (rx - this.lean) * Math.min(1, dt * 5); if (this.hit('pa', b(0))) o.jump = o.ok = 1; if (b(0)) o.held = 1; if (this.hit('ps', b(9))) o.pause = 1; if (this.hit('py', b(3))) o.yes = 1; if (this.hit('pb', b(1))) o.no = 1; tilt('p', b(15) ? 1 : b(14) ? -1 : 0, b(13) ? 1 : b(12) ? -1 : 0); }
      o.ptr = { ...this.ptr }; o.click = this.ptr.down; this.ptr.down = false;
    }
    this.edge = {}; const l = Math.hypot(o.x, o.z); if (l < .18) o.x = o.z = 0; else if (l > 1) { o.x /= l; o.z /= l; } return o;
  }
}
