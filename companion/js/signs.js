// What your hands and head are saying. Works from positions alone, measured from your body, so it can be tested without a headset.
//   point   grip held with the finger off the trigger, kept on one thing for half a second
//   up      a hand raised beside your head, palm or controller up: hold it there to hold the companion still
//   go      the raised hand chopped down; a hand lowered gently is just "down"
//   come    a raised-forearm wave toward yourself, twice
//   yes/no  nodding or shaking your head
// Everything has to be done clearly. A missed nod can be repeated; an imagined one starts a fight.
import { quat } from './math.js';
// Remembers where a number turned round, ignoring wobbles smaller than `least`.
class Swings {
  constructor(least, keep) { this.least = least; this.keep = keep; this.t = 0; this.turns = []; this.dir = 0; this.ext = null; }
  add(v, dt) { this.t += dt; if (this.ext === null) { this.ext = v; return; } if (this.dir >= 0 ? v > this.ext : v < this.ext) { this.ext = v; if (!this.dir) this.dir = 1; } else if (Math.abs(v - this.ext) > this.least) { this.turns.push({ v: this.ext, t: this.t }); this.dir = this.dir >= 0 ? -1 : 1; this.ext = v; } while (this.turns.length && this.t - this.turns[0].t > this.keep) this.turns.shift(); }
  clear() { this.turns = []; }
  get n() { return this.turns.length; }
}
export class Signs {
  constructor() { this.pitch = new Swings(.075, 1.1); this.yaw = new Swings(.1, 1.2); this.pull = [new Swings(.09, 1.3), new Swings(.09, 1.3)]; this.raise = [0, 0]; this.up = [false, false]; this.top = [[], []]; this.aim = { key: null, t: 0, sent: null }; this.calm = 0; this.yaw0 = null; this.turn = 0; }
  // head { p, q }, hands [left, right] each null or { p, q, grip, trig, touch }, seek(ray) -> what is being pointed at, or null.
  tick(dt, head, hands, seek) {
    const o = {}, f = quat.rot(head.q, [0, 0, -1]), y = Math.atan2(-f[0], -f[2]); if (this.yaw0 === null) this.yaw0 = y; this.turn += Math.atan2(Math.sin(y - this.yaw0), Math.cos(y - this.yaw0)); this.yaw0 = y; this.pitch.add(Math.asin(Math.max(-1, Math.min(1, f[1]))), dt); this.yaw.add(this.turn, dt); this.calm -= dt;
    // A nod is up and down with little sideways, a shake the other way about.
    if (this.calm <= 0) { if (this.yaw.n >= 3 && this.pitch.n < 3) o.no = true; else if (this.pitch.n >= 2 && this.yaw.n < 2) o.yes = true; if (o.yes || o.no) { this.calm = 1; this.pitch.clear(); this.yaw.clear(); } }
    let aim = null; hands.forEach((h, i) => {
      if (!h) { this.raise[i] = 0; if (this.up[i]) { this.up[i] = false; o.down = true; } return; } const d = quat.rot(h.q, [0, 0, -1]), y = h.p[1] - head.p[1], tall = d[1] > .55, high = y > -.12;
      const T = this.top[i]; T.push([y, dt]); if (T.length > 24) T.shift();
      if (!this.up[i]) { this.raise[i] = high && tall ? this.raise[i] + dt : 0; if (this.raise[i] > .25) { this.up[i] = true; o.up = true; } } else if (y < -.28) { this.up[i] = false; this.raise[i] = 0; let t = 0; for (let k = T.length - 1; k >= 0 && T[k][0] < -.14; k--) t += T[k][1]; if (t < .1) o.go = true; else o.down = true; }
      // Come here: the forearm is up and the hand goes to and fro in front of the chest.
      const near = Math.hypot(h.p[0] - head.p[0], h.p[2] - head.p[2]); this.pull[i].add(near, dt); if (!this.up[i] && d[1] > .35 && y < -.1 && y > -.6 && this.pull[i].n >= 3) { o.come = true; this.pull[i].clear(); } else if (d[1] < .2) this.pull[i].clear();
      if (h.grip && !h.trig && !h.touch && d[1] < .5 && !this.up[i]) aim = aim || { i, o: h.p, d };
    });
    this.held = this.up[0] || this.up[1]; if (this.held && !o.up) { delete o.go; delete o.down; } this.ray = aim; const s = aim && seek ? seek(aim) : null, key = s && (s.kind === 'spot' ? 'spot' : s.kind + s.id), A = this.aim; this.at = s;
    if (!s) { A.key = null; A.t = 0; if (!aim) A.sent = null; } else { const moved = s.kind === 'spot' && A.at && Math.hypot(s.x - A.at.x, s.z - A.at.z) > 1.2; if (key !== A.key || moved) { A.key = key; A.t = 0; A.at = s; } else A.t += dt; if (A.t > .5 && A.sent !== key + (s.kind === 'spot' ? `${A.at.x | 0},${A.at.z | 0}` : '')) { A.sent = key + (s.kind === 'spot' ? `${A.at.x | 0},${A.at.z | 0}` : ''); o.point = s; o.hand = aim.i; } } this.fill = s && !o.point ? Math.min(1, A.t / .5) : 0; return o;
  }
}
// What a ray means in the yard: a thing near the line first, else the ground it meets. `see(x, z)` keeps it to what you could really be pointing at.
export function aimAt(ray, w, see) {
  const { o, d } = ray, l = Math.hypot(d[0], d[2]) || 1e-6; let best = .09, out = null; const test = (kind, id, x, y, z, slack = 0) => { const v = [x - o[0], y - o[1], z - o[2]], r = Math.hypot(...v), k = (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / r, a = Math.acos(Math.min(1, k)) - slack / r; if (r < 26 && a < best && see(x, z)) { best = a; out = { kind, id, x, z }; } };
  for (const f of w.foes) if (f.mode !== 'out') test('foe', f.id, f.x, 1, f.z, .5); for (const i of w.items) if (!i.gone && !i.by) test('item', i.id, i.x, .3, i.z, .35); if (!w.C.down) test('me', 0, w.C.x, 1.1, w.C.z, .4); if (out) return out;
  if (d[1] < -.02) { const t = -o[1] / d[1], x = o[0] + d[0] * t, z = o[2] + d[2] * t; if (t * l < 20 && w.G.fits(x, z) && see(x, z)) return { kind: 'spot', x, z }; } return null;
}
