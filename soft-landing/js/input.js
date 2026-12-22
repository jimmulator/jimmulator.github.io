// A real stick and throttle to take hold of, or thumbsticks, keys and mouse, all turned into { pitch, roll, yaw, throttle, flaps, brake, fire }.
import { quat, clamp } from './math.js';
import { expo, steer } from './flight.js';
export const WAYS = ['STICK AND THROTTLE', 'THUMBSTICKS'], HOW = ['GRIP THE STICK WITH YOUR RIGHT HAND, THE THROTTLE WITH YOUR LEFT', 'RIGHT THUMBSTICK FLIES. LEFT ONE IS POWER AND RUDDER'];
export const STICK = [.24, -.4, -.36], LEVER = [-.31, -.4, -.34], TRAVEL = .22;    // where they sit, measured from your eyes; the lever's whole throw in metres
export const leverAt = t => [LEVER[0], LEVER[1], LEVER[2] + TRAVEL * (.5 - t)];
export class Input {
  constructor(el) {
    this.key = {}; this.hit = {}; this.prev = {}; this.ptr = { x: 0, y: 0 }; this.down = 0; this.on = false; this.way = 0; this.power = .45; this.flaps = 0; this.held = [null, null]; this.def = [0, 0, 0];
    const L = (t, n, f) => t.addEventListener(n, e => { if (this.on) f(e); }), at = e => { this.ptr.x = e.clientX / innerWidth * 2 - 1; this.ptr.y = 1 - e.clientY / innerHeight * 2; this.seen = true; };
    L(window, 'keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey) return; this.key[e.code] = this.hit[e.code] = 1; if (/Arrow|Space/.test(e.code)) e.preventDefault(); }); L(window, 'keyup', e => { this.key[e.code] = 0; }); L(window, 'blur', () => { this.key = {}; this.down = 0; });
    L(el, 'pointermove', at); L(el, 'pointerdown', e => { at(e); this.down = 1; }); L(el, 'pointerup', () => { this.down = 0; });
  }
  edge(n, v) { const p = this.prev[n]; this.prev[n] = v; return v && p === false; }
  // hands: [left, right], each { p, q, gp } measured from the seat.
  xr(hands, dt) {
    const o = { pitch: 0, roll: 0, yaw: 0, brake: 0, fire: false, buzz: [] }, [l, r] = hands, b = (h, i) => Math.max(h?.gp.buttons[i]?.value || 0, h?.gp.buttons[i]?.pressed ? 1 : 0), ax = (h, i) => h?.gp.axes[2 + i] ?? 0;
    o.fire = b(r, 0) > .4; o.brake = b(l, 0); let yaw = -expo(ax(l, 0), .2);
    if (this.way === 1) { o.roll = expo(ax(r, 0), .1); o.pitch = expo(ax(r, 1), .1); this.power = clamp(this.power - expo(ax(l, 1), .2) * dt * .7, 0, 1); this.held = [null, null]; }
    else {
      // The stick springs back when let go; the lever stays where you leave it.
      const near = (h, at) => h && Math.hypot(...h.p.map((v, i) => v - at[i])) < .24, g = [b(l, 1) > .5, b(r, 1) > .5];
      if (r && this.edge('gr', g[1]) && near(r, STICK)) { this.held[1] = { p: r.p, q: r.q }; o.buzz.push(1); } if (!r || !g[1]) this.held[1] = null; if (l && this.edge('gl', g[0]) && near(l, leverAt(this.power))) { this.held[0] = { z: l.p[2], t: this.power }; o.buzz.push(0); } if (!l || !g[0]) this.held[0] = null;
      let want = [0, 0, 0]; const H = this.held[1]; if (H) { const f = quat.mul([-H.q[0], -H.q[1], -H.q[2], H.q[3]], r.q), n = quat.rot(f, [0, 0, -1]), u = quat.rot(f, [0, 1, 0]); want = [(r.p[2] - H.p[2]) / .11 * .6 + Math.asin(clamp(n[1], -1, 1)) / .5 * .6, (r.p[0] - H.p[0]) / .11 * .6 + Math.atan2(u[0], u[1]) / .55 * .6, Math.atan2(-n[0], -n[2]) / .6].map(v => clamp(v, -1, 1)); }
      this.def = this.def.map((v, i) => v + (want[i] - v) * (1 - Math.exp(-dt * (H ? 40 : 14)))); o.pitch = expo(this.def[0], .05); o.roll = expo(this.def[1], .05); yaw = clamp(yaw + expo(this.def[2], .25), -1, 1);
      if (this.held[0]) { const was = Math.round(this.power * 10); this.power = clamp(this.held[0].t + (this.held[0].z - l.p[2]) / TRAVEL, 0, 1); if (Math.round(this.power * 10) !== was) o.buzz.push(0); }
    }
    o.yaw = yaw; o.throttle = this.power; if (this.edge('x', b(l, 4) > .5)) this.flaps = (this.flaps + .5) % 1.5; o.flaps = this.flaps; o.view = this.edge('a', b(r, 4) > .5); o.home = this.edge('b', b(r, 5) > .5); o.sit = this.edge('s', b(r, 3) > .5); o.next = this.edge('ls', b(l, 3) > .5); o.ease = this.edge('y', b(l, 5) > .5); return o;
  }
  flat(s, dt) {
    const K = this.key, H = this.hit, d = (a, b) => (K[a] ? 1 : 0) - (K[b] ? 1 : 0), o = { pitch: 0, roll: 0, yaw: d('KeyA', 'KeyD'), brake: K.KeyB ? 1 : 0, fire: !!K.Space || !!this.down, view: H.KeyV, home: H.KeyR, ease: H.KeyC }, kp = d('ArrowDown', 'ArrowUp'), kr = d('ArrowRight', 'ArrowLeft'); let pw = d('KeyW', 'KeyS');
    const g = [...(navigator.getGamepads?.() || [])].find(g => g?.connected && g.mapping === 'standard'), gx = g ? expo(g.axes[0], .12) : 0, gy = g ? expo(g.axes[1], .12) : 0; if (g) { const q = i => g.buttons[i]?.value || 0; pw += q(7) - q(6); o.yaw += q(4) - q(5); if (q(0)) o.fire = true; if (q(1)) o.brake = 1; if (this.edge('gv', q(3) > .5)) o.view = 1; if (gx || gy) this.mode = 'GAMEPAD'; }
    this.power = clamp(this.power + pw * dt * .5, 0, 1); if (H.KeyF) this.flaps = (this.flaps + .5) % 1.5; o.throttle = this.power; o.flaps = this.flaps; if (kp || kr) this.mode = 'KEYS';
    let w = [kp, kr]; if (this.mode === 'GAMEPAD') w = [gy, gx]; else if (!this.mode && this.seen && !s.down) { const h = Math.atan2(s.v[0], -s.v[2]) + this.ptr.x * .9, e = this.ptr.y * .75, c = steer(s, [Math.sin(h) * Math.cos(e), Math.sin(e), -Math.cos(h) * Math.cos(e)]); w = [c.pitch, c.roll]; } else if (!this.mode && this.seen) w = [clamp(this.ptr.y, 0, 1), 0];
    this.def = this.def.map((v, i) => v + ((w[i] || 0) - v) * (1 - Math.exp(-dt * 9))); o.pitch = this.def[0]; o.roll = this.def[1]; this.hit = {}; return o;
  }
}
