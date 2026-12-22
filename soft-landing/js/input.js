// A stick and a throttle to take hold of, or thumbsticks, keys, mouse, gamepad and glass, all turned into the same few wishes:
// { pitch, roll, yaw, lift, throttle, brake, fire, scan, act, ok, nav, view, menu, sit }.
import { quat, clamp } from './math.js';
import { PHONE } from './phone.js';
import { expo } from './flight.js';
import { head } from './ship.js';
export const WAYS = ['STICK AND THROTTLE', 'THUMBSTICKS'], STICK = [.24, -.42, -.38], LEVER = [-.31, -.42, -.36], TRAVEL = .22;    // where they sit, measured from your eyes, and the lever's whole throw in metres
export const leverAt = t => [LEVER[0], LEVER[1], LEVER[2] + TRAVEL * (.5 - t)];
const blank = () => ({ pitch: 0, roll: 0, yaw: 0, lift: 0, throttle: 0, brake: 0, fire: false, scan: false, act: false, ok: false, nav: 0, view: false, menu: false, sit: false, buzz: [] });
export class Input {
  constructor(el) {
    this.on = false; this.way = 0; this.touch = !!globalThis.matchMedia?.('(pointer: coarse)').matches; this.ptr = { x: 0, y: 0 }; this.pad = {}; this.clear();
    const L = (t, n, f) => t.addEventListener(n, e => { if (this.on) f(e); }), at = e => { const r = el.getBoundingClientRect(); this.ptr.x = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); this.ptr.y = clamp(1 - (e.clientY - r.top) / r.height * 2, -1, 1); this.touch = e.pointerType === 'touch'; };
    L(window, 'keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey) return; if (/BUTTON|^A$/.test(e.target.tagName) && /Enter|Space/.test(e.code)) return; this.key[e.code] = this.hit[e.code] = 1; this.touch = false; if (/Arrow|Space/.test(e.code)) e.preventDefault(); }); L(window, 'keyup', e => { this.key[e.code] = 0; }); L(window, 'blur', () => { this.key = {}; this.down = 0; });
    if (PHONE) L(el, 'pointerup', e => { const r = el.getBoundingClientRect(); this.tapAt = [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; this.hit.Tap = 1; }); // the stick steers there, so the picture is only for tapping
    const F = PHONE ? () => {} : L; F(el, 'pointermove', at); F(el, 'pointerdown', e => { at(e); if (e.pointerType === 'touch') { this.finger = e.pointerId; this.hit.Tap = 1; } else { this.down |= e.button === 2 ? 2 : 1; this.hit.Click = e.button === 0 ? 1 : 0; } }); for (const n of ['pointerup', 'pointercancel']) F(el, n, e => { if (e.pointerType === 'touch') { this.ptr.x = this.ptr.y = 0; } else this.down &= e.button === 2 ? 1 : 2; }); L(el, 'contextmenu', e => e.preventDefault()); el.addEventListener('wheel', e => { if (!this.on) return; e.preventDefault(); this.power = clamp(this.power - Math.sign(e.deltaY) * .06, 0, 1); }, { passive: false });
  }
  clear() { this.key = {}; this.hit = {}; this.prev = {}; this.down = 0; this.power = 0; this.held = [null, null]; this.def = [0, 0, 0]; this.pad = {}; }
  // A button already down when we arrived does not count until it has been let go.
  edge(n, v) { const p = this.prev[n]; this.prev[n] = v; return v && p === false; }
  // hands: [left, right], each { p, q, gp } measured from the seat.
  xr(hands, dt) {
    const o = blank(), [l, r] = hands, b = (h, i) => Math.max(h?.gp.buttons[i]?.value || 0, h?.gp.buttons[i]?.pressed ? 1 : 0), ax = (h, i) => h?.gp.axes[2 + i] ?? 0; o.fire = b(r, 0) > .4; o.ok = this.edge('rt', o.fire); o.scan = b(l, 0) > .3; o.act = this.edge('a', b(r, 4) > .5); if (o.act) o.okA = true;
    o.lift = -expo(ax(l, 1), .18); let yaw = -expo(ax(l, 0), .18); const ny = [ax(l, 1), ax(r, 1)].map(v => Math.abs(v) > .6 ? Math.sign(v) : 0), n = ny[0] || ny[1]; if (n && this.prev.ny !== n) o.nav = n; this.prev.ny = n;
    if (this.way === 1) { o.roll = expo(ax(r, 0), .1); o.pitch = expo(ax(r, 1), .1); this.power = expo(b(r, 1), .05, 0); o.brake = b(l, 1); this.held = [null, null]; }
    else {
      // The stick springs back when you let go; the lever stays where you leave it. All the way back is the brake.
      const near = (h, at) => h && Math.hypot(...h.p.map((v, i) => v - at[i])) < .26, g = [b(l, 1) > .5, b(r, 1) > .5]; if (r && this.edge('gr', g[1]) && near(r, STICK)) { this.held[1] = { p: r.p, q: r.q }; o.buzz.push(1); } if (!r || !g[1]) this.held[1] = null; if (l && this.edge('gl', g[0]) && near(l, leverAt(this.power))) { this.held[0] = { z: l.p[2], t: this.power }; o.buzz.push(0); } if (!l || !g[0]) this.held[0] = null;
      let want = [0, 0, 0]; const H = this.held[1]; if (H) { const f = quat.mul([-H.q[0], -H.q[1], -H.q[2], H.q[3]], r.q), n = quat.rot(f, [0, 0, -1]), u = quat.rot(f, [0, 1, 0]); want = [(r.p[2] - H.p[2]) / .11 * .6 + Math.asin(clamp(n[1], -1, 1)) / .5 * .6, (r.p[0] - H.p[0]) / .11 * .6 + Math.atan2(u[0], u[1]) / .55 * .6, Math.atan2(-n[0], -n[2]) / .6].map(v => clamp(v, -1, 1)); }
      this.def = this.def.map((v, i) => v + (want[i] - v) * (1 - Math.exp(-dt * (H ? 40 : 14)))); o.pitch = expo(this.def[0], .05); o.roll = expo(this.def[1], .05); yaw = clamp(yaw + expo(this.def[2], .25), -1, 1); if (this.held[0]) { const was = Math.round(this.power * 10); this.power = clamp(this.held[0].t + (this.held[0].z - l.p[2]) / TRAVEL, 0, 1); if (Math.round(this.power * 10) !== was) o.buzz.push(0); } o.brake = this.power < .02 ? 1 : 0;
    }
    o.yaw = yaw; o.throttle = this.power; o.view = this.edge('b', b(r, 5) > .5); o.gear = this.edge('x', b(l, 4) > .5); o.sing = b(l, 4) > .5; o.menu = this.edge('y', b(l, 5) > .5); o.sit = this.edge('s', b(r, 3) > .5) || this.edge('s2', b(l, 3) > .5); return o;
  }
  // On a screen: the pointer picks a heading and a climb, and the ship works out how to get there.
  flat(s, dt) {
    const K = this.key, H = this.hit, P = this.pad, d = (a, b) => (K[a] ? 1 : 0) - (K[b] ? 1 : 0), o = blank(), dz = v => Math.abs(v) < .06 ? 0 : (Math.abs(v) - .06) / .94 * Math.sign(v); let x = dz(this.ptr.x), y = dz(this.ptr.y), pw = d('KeyW', 'KeyS') || d('ArrowUp', 'ArrowDown'); const kx = d('KeyD', 'KeyA') || d('ArrowRight', 'ArrowLeft'), ky = d('Space', 'KeyC');
    o.fire = !!(this.down & 1) || !!K.KeyF || !!P.fire; o.scan = !!(this.down & 2) || !!K.ShiftLeft || !!K.ShiftRight || !!P.scan; o.act = !!H.KeyE; o.ok = !!(H.Enter || H.Click || H.Tap); o.nav = (H.ArrowDown || H.KeyS ? 1 : 0) - (H.ArrowUp || H.KeyW ? 1 : 0); o.view = !!H.KeyV; o.ease = !!H.KeyB; o.gear = !!(H.KeyQ || H.Gear); o.sing = !!(K.KeyQ || P.sing); o.menu = !!(H.Escape || H.KeyP); if (P.up) pw = 1; if (P.down) pw = -1;
    const g = [...(navigator.getGamepads?.() || [])].find(g => g?.connected && g.mapping === 'standard'); let stick = false; if (g) { const q = i => g.buttons[i]?.value || 0, a = g.axes.map(v => expo(v, .14)); if (Math.hypot(a[0], a[1]) > .02) { this.padded = true; } if (this.padded) { x = a[0]; y = a[1]; stick = true; } if (q(7) > .3) o.fire = true; if (q(6) > .3) o.scan = true; if (this.edge('p0', q(0) > .5)) o.act = o.ok = true; if (this.edge('p2', q(2) > .5)) o.gear = true; if (q(2) > .5) o.sing = true; if (this.edge('p3', q(3) > .5)) o.view = true; if (this.edge('p9', q(9) > .5)) o.menu = true; const n = q(13) > .5 ? 1 : q(12) > .5 ? -1 : 0; if (n && this.prev.pn !== n) o.nav = n; this.prev.pn = n; pw = pw || (q(5) > .5 ? 1 : 0) - (q(4) > .5 ? 1 : 0); o.lift = -a[3] || 0; }
    this.power = clamp(this.power + pw * dt * .75, 0, 1); const go = Math.atan2(s.v[0], -s.v[2]), nose = quat.rot(s.q, [0, 0, -1]), h = (s.speed > 12 ? go : Math.atan2(nose[0], -nose[2])) + x * 1.05, e = y * (stick ? -.8 : .8), c = head(s, [Math.sin(h) * Math.cos(e), Math.sin(e), -Math.cos(h) * Math.cos(e)], this.power * 98);
    o.pitch = c.pitch; o.yaw = clamp(c.yaw * 1.2, -1, 1); o.roll = clamp(c.roll + kx * s.hover, -1, 1); o.lift = clamp((o.lift || 0) + ky + (s.hover > .5 && s.speed < 12 ? e * 1.3 : c.lift), -1, 1); o.throttle = this.power < .02 ? 0 : c.throttle; o.brake = this.power < .02 ? 1 : c.brake; o.lever = this.power; this.hit = {}; return o;
  }
}
