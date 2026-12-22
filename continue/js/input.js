// Controllers, keys, mouse and glass, all turned into the same few wishes.
import { clamp } from './math.js';
import { PHONE } from './phone.js';
export class Input {
  constructor(el) {
    this.key = {}; this.hit = {}; this.prev = {}; this.enabled = false; this.device = matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'key'; this.ptr = { x: 0, y: 0, on: false, edge: false, id: null, slide: false, seen: false }; this.turn = [0, 0]; this.wheel = 0; this.slide = false; this.runBtn = false; this.stick = [0, 0];
    const on = (t, n, f, o) => t.addEventListener(n, e => { if (this.enabled) f(e); }, o), at = e => { const r = el.getBoundingClientRect(); this.ptr.x = (e.clientX - r.left) / r.width * 2 - 1; this.ptr.y = 1 - (e.clientY - r.top) / r.height * 2; this.ptr.seen = true; };
    on(window, 'keydown', e => { if (e.repeat || /^(Meta|Control|Alt|Tab|F\d)/.test(e.code)) return; if (/BUTTON|A/.test(e.target.tagName) && /Enter|Space/.test(e.code)) return; this.key[e.code] = 1; this.hit[e.code] = 1; this.device = 'key'; if (/Arrow|Space/.test(e.code)) e.preventDefault(); }); on(window, 'keyup', e => { this.key[e.code] = 0; }); on(window, 'blur', () => { this.key = {}; this.ptr.on = false; });
    // Press on a thing to take hold of it; press on nothing to look around.
    on(el, 'pointerdown', e => { at(e); if (this.ptr.id !== null) return; this.device = e.pointerType === 'touch' ? 'touch' : 'key'; this.ptr.id = e.pointerId; this.ptr.lx = e.clientX; this.ptr.ly = e.clientY; this.ptr.right = e.button === 2; this.ptr.far = 0; this.ptr.on = this.wants?.(this.ptr) || false; if (!PHONE || this.ptr.on) this.hit.Click = 1; this.ptr.edge = this.ptr.on; this.ptr.look = !this.ptr.on; try { el.setPointerCapture(e.pointerId); } catch {} });
    on(el, 'pointermove', e => { if (this.ptr.id !== null && e.pointerId !== this.ptr.id) return; at(e); if (this.ptr.look && this.ptr.id !== null) { this.ptr.far += Math.hypot(e.clientX - this.ptr.lx, e.clientY - this.ptr.ly); this.turn[0] += (e.clientX - this.ptr.lx) / innerHeight * 2; this.turn[1] += (e.clientY - this.ptr.ly) / innerHeight * 1.6; this.ptr.lx = e.clientX; this.ptr.ly = e.clientY; } });
    for (const n of ['pointerup', 'pointercancel']) on(el, n, e => { if (e.pointerId === this.ptr.id) { if (PHONE && this.ptr.look && n === 'pointerup' && this.ptr.far < 12) this.hit.Click = 1; /* a thumb that only looked round has not picked anything */ this.ptr.id = null; this.ptr.on = this.ptr.look = false; } }); on(el, 'contextmenu', e => e.preventDefault()); on(el, 'wheel', e => { e.preventDefault(); this.wheel += clamp(e.deltaY, -60, 60) * .004; }, { passive: false });
  }
  clear() { this.key = {}; this.hit = {}; this.ptr.on = this.ptr.edge = this.ptr.look = false; this.ptr.id = null; this.turn = [0, 0]; this.wheel = 0; this.runBtn = false; this.stick = [0, 0]; this.prev = {}; }
  // A button that was already down when we arrived does not count until it has been let go.
  edge(n, v) { const p = this.prev[n]; this.prev[n] = v; return v && p === false; }
  // src: for a headset, [{ i, p, q, raw, ray, gp }]; for a screen, null.
  read(src) {
    const K = this.key, H = this.hit, o = { dev: this.device, move: [0, 0], snap: 0, navY: 0, ok: false, undo: false, menu: false, run: false, recentre: false, spin: 0, hands: [], rays: [], turn: this.turn };
    if (src) {
      o.dev = 'xr'; for (const s of src) {
        const b = s.gp?.buttons || [], a = s.gp?.axes || [], n = 'h' + s.i, val = i => Math.max(b[i]?.value || 0, b[i]?.pressed ? 1 : 0), x = a[2] ?? a[0] ?? 0, y = a[3] ?? a[1] ?? 0, trig = val(0) > .55, grip = val(1) > .55;
        if (this.edge(n + 't', trig)) { o.ok = true; o.by = s.i; } if (this.edge(n + 'a', val(4) > .5)) { o.ok = true; o.by ??= s.i; } if (val(4) > .5) o.run = true; if (this.edge(n + 'b', val(5) > .5)) s.i ? o.undo = true : o.menu = true; if (this.edge(n + 's', val(3) > .5)) o.recentre = true; const ny = Math.abs(y) > .6 ? Math.sign(y) : 0; if (ny && this.prev[n + 'y'] !== ny) o.navY = ny; this.prev[n + 'y'] = ny;
        if (s.i === 0) { if (Math.hypot(x, y) > .15) o.move = [x, y]; } else { const nx = Math.abs(x) > .65 ? Math.sign(x) : 0; if (nx && this.prev.snap !== nx) o.snap = nx; if (Math.abs(x) < .4 || nx) this.prev.snap = nx; }
        if (s.p) { const g = trig || grip; o.hands.push({ i: s.i, p: s.p, q: s.q, raw: s.raw, ray: s.ray, grab: g, edge: this.edge(n + 'g', g), stick: Math.abs(x) > .2 ? x : 0 }); if (s.ray) o.rays.push(s.ray); }
      }
    } else {
      o.move = [(K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), (K.KeyS ? 1 : 0) - (K.KeyW ? 1 : 0)]; if (this.stick[0] || this.stick[1]) o.move = this.stick; o.navY = (H.ArrowDown ? 1 : 0) - (H.ArrowUp ? 1 : 0); o.ok = !!(H.Enter || H.Space || H.Click); o.click = !!H.Click; o.run = !!K.Space || !!K.Enter || this.runBtn; o.undo = !!(H.KeyZ || H.Backspace); o.menu = !!(H.Escape || H.KeyP); o.spin = this.wheel + ((K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0)) * .03; this.wheel = 0;
      for (const g of navigator.getGamepads?.() || []) { if (!g?.connected || g.mapping !== 'standard') continue; const b = i => !!g.buttons[i]?.pressed, [x, y, rx, ry] = g.axes; if (Math.hypot(x, y) > .2) o.move = [x, y]; if (Math.hypot(rx, ry) > .2) { this.turn[0] -= rx * .03; this.turn[1] -= ry * .02; } if (this.edge('pa', b(0))) o.ok = true; if (b(0)) o.run = true; if (this.edge('pb', b(1))) o.undo = true; if (this.edge('ps', b(9))) o.menu = true; if (this.edge('pd', b(13))) o.navY = 1; if (this.edge('pu', b(12))) o.navY = -1; }
    }
    this.hit = {}; return o;
  }
}
