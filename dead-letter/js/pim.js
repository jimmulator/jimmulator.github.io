// Pim: a small courier made mostly of paper. Runs, jumps, and floats under an open envelope.
import { m4, quat, clamp, lerp, smooth, TAU } from './math.js';
import { Part } from './stage.js';
import { Mesh } from './mesh.js';
export const RUN = 4.2, JUMP = 9.2, GRAV = 22, R = .24, TALL = 1.25, STEP = .38;
const qx = a => quat.axis(1, 0, 0, a), qy = a => quat.axis(0, 1, 0, a), qz = a => quat.axis(0, 0, 1, a);

export class Pim {
  constructor() { this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.a = 0; this.air = false; this.coy = 0; this.buf = 0; this.t = 0; this.walk = 0; this.mood = 'f_open'; this.pose = 'stand'; this.look = null; this.hy = this.hp = 0; this.squash = 0; this.blink = 2; this.knock = 0; this.tail = [0, 0, 0, 0]; this.tails = [0, 0, 0, 0]; this.k = 1; this.glideK = 0; this.poseK = 0; this.build(); }
  build() {
    const B = this.b = {}, P = (n, f) => { const p = B[n] = new Part(); f(p.op, p.cut); };
    P('body', m => { m.set({ tex: 'coat', col: [1.2, 1.2, 1.2] }); m.box(0, 0, 0, .52, .5, .4, { top: .7, rep: 1, noTop: true, bottom: 1, skip: [0] }); m.set({ tex: 'coatfront' }); m.quad([-.26, 0, .2], [.26, 0, .2], [.182, .5, .14], [-.182, .5, .14], { out: [0, 0, 1] }); m.set({ tex: 'scarf', col: [1.15, 1.15, 1.15] }); m.cyl(0, .43, 0, .23, .19, .14, 7, { rep: .6 }); m.set({ tex: 'plain', col: [.7, .2, .22] }); m.tube([[-.17, .5, .13, .025], [.05, .25, .215, .025], [.27, .06, .12, .025]], 4); });
    P('bag', m => { m.set({ tex: 'satchel', col: [1.25, 1.25, 1.25] }); m.box(0, -.3, 0, .17, .3, .4, { fit: true, bottom: 1 }); m.set({ tex: 'paper' }); m.quad([-.05, -.02, .1], [-.05, -.02, -.12], [-.03, .13, -.1], [-.03, .1, .14], { two: true }); });
    for (const n of ['armL', 'armR']) P(n, m => { m.set({ tex: 'coat', col: [1.1, 1.1, 1.1] }); m.box(0, -.32, 0, .15, .34, .16, { rep: 1, bottom: 1, top: .85 }); m.set({ tex: 'paper' }); m.box(0, -.41, 0, .12, .1, .12, { rep: 1, bottom: 1 }); });
    for (const n of ['legL', 'legR']) P(n, m => { m.set({ tex: 'boot', col: [1.3, 1.3, 1.3] }); m.box(0, -.24, 0, .15, .24, .15, { rep: 1 }); m.box(0, -.26, .05, .18, .12, .28, { rep: 1, bottom: 1 }); });
    P('head', m => { m.set({ tex: 'paper', col: [1.1, 1.1, 1.1] }); m.box(0, 0, 0, .74, .54, .2, { rep: 1, bottom: 1, skip: [0] }); m.set({ tex: 'air', col: [1.1, 1.1, 1.1] }); m.box(0, -.012, 0, .75, .035, .21, { rep: 1 }); });
    P('cap', m => { m.set({ tex: 'peak', col: [1.2, 1.2, 1.2] }); m.box(0, 0, -.02, .6, .2, .42, { fit: true, top: 1.12 }); m.set({ tex: 'boot', col: [1, 1, 1.2] }); m.quad([-.29, .02, .18], [.29, .02, .18], [.24, -.03, .42], [-.24, -.03, .42], { two: true }); });
    for (const f of ['f_open', 'f_up', 'f_wide', 'f_shut', 'f_glad', 'f_worry']) P(f, m => { m.set({ tex: f, col: [1.2, 1.2, 1.2] }); m.quad([-.37, 0, .104], [.37, 0, .104], [.37, .54, .104], [-.37, .54, .104], { out: [0, 0, 1] }); });
    for (let i = 0; i < 4; i++) P('tail' + i, m => { m.set({ tex: 'scarf', col: [1.15, 1.15, 1.15] }); m.quad([-.08, 0, 0], [.08, 0, 0], [.08, 0, -.22], [-.08, 0, -.22], { two: true, uv: [0, i / 4, 1, i / 4 + .3] }); });
    P('chute', m => { m.set({ tex: 'paper', col: [1.15, 1.15, 1.15] }); const w = .85, d = .6; m.quad([-w, 0, d], [0, .3, d], [0, .3, -d], [-w, 0, -d], { two: true }); m.quad([0, .3, d], [w, 0, d], [w, 0, -d], [0, .3, -d], { two: true }); m.set({ tex: 'air' }); for (const s of [-1, 1]) m.quad([-w, -.1, s * d], [w, -.1, s * d], [w, 0, s * d], [-w, 0, s * d], { two: true, uv: [0, 0, 3, .1] }); });
    P('note', m => { m.set({ tex: 'mail', col: [1, 1, 1] }); m.quad([-.3, -.3, 0], [.3, -.3, 0], [.3, .3, 0], [-.3, .3, 0], { two: true }); }); B.note.cut = B.note.op; B.note.op = new Mesh();
const s = this.shadow = new Part({ glow: .95 }); s.mul.set({ tex: 'halo' }); s.mul.quad([-.75, 0, .75], [.75, 0, .75], [.75, 0, -.75], [-.75, 0, -.75], { out: [0, 1, 0] });
  }
  upload(Rn) { for (const k in this.b) this.b[k].upload(Rn); this.shadow.upload(Rn); }
  put(p, a = 0) { this.p = [...p]; this.v = [0, 0, 0]; this.a = a; this.air = false; this.floor = null; this.safe = [...p]; this.busy = false; this.knock = 0; this.k = 1; this.pose = 'stand'; this.chuting = false; }

  static top(s, x, z) { return (typeof s.top === 'number' ? s.top : s.top(clamp(x - s.o[0], s.x0, s.x1), clamp(z - s.o[2], s.z0, s.z1))) + s.o[1]; }
  static over(s, x, z, r) { return s.on && x > s.x0 + s.o[0] - r && x < s.x1 + s.o[0] + r && z > s.z0 + s.o[2] - r && z < s.z1 + s.o[2] + r; }
  blocked(solids, x, z, y) { for (const s of solids) if (!s.soft && Pim.over(s, x, z, R + .04) && y < Pim.top(s, x, z) - STEP && y + TALL * .9 > s.y0 + s.o[1]) return s; return null; }
  // in: { x, z } wanted direction (length 0..1), jump (pressed this frame), held
  step(dt, i, stage) {
    const S = stage.solids, p = this.p, v = this.v; this.t += dt; this.knock -= dt; this.buf = i.jump ? .13 : this.buf - dt; const ev = {};
    if (this.floor && !this.air) { const d = this.floor.d; p[0] += d[0]; p[1] += d[1]; p[2] += d[2]; if (!this.floor.on) this.floor = null; } // carried by whatever is underfoot
    const want = this.knock > 0 ? null : [i.x * RUN, i.z * RUN], acc = this.air ? 16 : 34; if (want) for (const [k, w] of [[0, want[0]], [2, want[1]]]) v[k] += clamp(w - v[k], -acc * dt, acc * dt);
    const inside = this.blocked(S, p[0], p[2], p[1]); // something slid into us: be pushed out of its nearest side
    if (inside) { const s = inside, a = [[0, s.x0 + s.o[0] - R - .05], [0, s.x1 + s.o[0] + R + .05], [2, s.z0 + s.o[2] - R - .05], [2, s.z1 + s.o[2] + R + .05]].sort((q, w) => Math.abs(q[1] - p[q[0]]) - Math.abs(w[1] - p[w[0]]))[0]; p[a[0]] += clamp(a[1] - p[a[0]], -10 * dt, 10 * dt); }
    const nx = p[0] + v[0] * dt; if (inside || !this.blocked(S, nx, p[2], p[1])) p[0] = nx; else v[0] = 0;
    const nz = p[2] + v[2] * dt; if (inside || !this.blocked(S, p[0], nz, p[1])) p[2] = nz; else v[2] = 0;
    let g = -1e9, on = null; for (const s of S) if (Pim.over(s, p[0], p[2], R * .8)) { const t = Pim.top(s, p[0], p[2]); if (t <= p[1] + STEP + .02 && t > g) { g = t; on = s; } } this.ground = g;
    if (!this.air) { if (g > p[1] - .32) { p[1] = g; this.floor = on; this.coy = .11; v[1] = 0; } else { this.air = true; this.floor = null; } } else this.coy -= dt;
    if (this.buf > 0 && (!this.air || this.coy > 0) && this.knock <= 0) { v[1] = JUMP + Math.max(0, (this.floor?.d[1] || 0) / dt) * .5; this.air = true; this.floor = null; this.coy = 0; this.buf = 0; this.squash = -.22; ev.jump = 1; this.cutoff = true; }
    if (this.air) {
      if (!i.held && v[1] > 3.5 && this.cutoff) v[1] = Math.max(3.5, v[1] - 60 * dt); v[1] -= GRAV * dt; const was = this.chuting; this.chuting = i.held && v[1] < 0; let lift = 0;
      for (const d of stage.drafts) if (d.k > 0 && Math.hypot(p[0] - d.x, p[2] - d.z) < d.r && p[1] > d.y0 - .3 && p[1] < d.y1) { lift = 1; v[1] = Math.min(8.5, v[1] + (GRAV + 40) * dt * d.k); this.cutoff = false; this.chuting = true; }
      if (this.chuting && !lift) v[1] = Math.max(v[1], -1.7); v[1] = Math.max(v[1], -17); if (this.chuting && !was) ev.open = 1;
      const y = p[1] + v[1] * dt; if (v[1] > 0) for (const s of S) if (!s.soft && Pim.over(s, p[0], p[2], R * .7)) { const b = s.y0 + s.o[1]; if (p[1] + TALL <= b + .05 && y + TALL > b) { v[1] = 0; } }
      if (v[1] <= 0 && y <= g) { p[1] = g; ev.land = -v[1]; this.squash = clamp(-v[1] * .03, .06, .3); v[1] = 0; this.air = false; this.floor = on; this.chuting = false; if (on?.bounce) this.boing(on, ev); } else p[1] += v[1] * dt;
    } else if (this.floor?.bounce) this.boing(this.floor, ev); else { this.chuting = false; for (const d of stage.drafts) if (d.k > .3 && Math.hypot(p[0] - d.x, p[2] - d.z) < .75 && Math.abs(p[1] - d.y0 - .2) < .5) { this.air = true; this.floor = null; v[1] = 5; this.cutoff = false; } }
    // Somewhere to come back to: solid, still, and well away from an edge.
    if (!this.air && this.floor && !this.floor.loose && !stage.ghosts.some(q => q.S === this.floor) && !stage.grabs.some(q => q.S === this.floor)) { const s = this.floor; if (p[0] > s.x0 + s.o[0] + .3 && p[0] < s.x1 + s.o[0] - .3 && p[2] > s.z0 + s.o[2] + .3 && p[2] < s.z1 + s.o[2] - .3) this.safe = [p[0], p[1], p[2]]; }
    const sp = Math.hypot(i.x, i.z); if (sp > .1) this.turn(Math.atan2(i.x, i.z), dt * 13); const gs = Math.hypot(v[0], v[2]); if (!this.air) { const w = this.walk; this.walk += gs * dt * 3.1; if (gs > 1 && Math.floor(w / Math.PI) !== Math.floor(this.walk / Math.PI)) ev.step = 1; } this.speed = gs; this.idle = sp > .1 || this.air ? 0 : (this.idle || 0) + dt; return ev;
  }
  boing(s, ev) { this.v[1] = s.bounce; this.air = true; this.floor = null; this.coy = 0; this.buf = 0; this.cutoff = false; this.squash = -.3; ev.boing = s; ev.land = 0; }
  turn(to, k) { let d = to - this.a; d -= Math.round(d / TAU) * TAU; this.a += d * Math.min(1, k); }

  // Work out every joint. `eye` and `hand` are where to look, in the street's own space.
  draw(out, parent, dt, t) {
    const { b, p } = this, run = clamp((this.speed || 0) / RUN, 0, 1) * (this.air ? 0 : 1), s = Math.sin(this.walk), c = this.pose; this.squash += -this.squash * Math.min(1, dt * 11); this.poseK += ((c === 'stand' ? 0 : 1) - this.poseK) * Math.min(1, dt * 9); if (c !== 'stand') this.last = c; const K = this.poseK, L = this.last;
    this.glideK += ((this.chuting ? 1 : 0) - this.glideK) * Math.min(1, dt * 14); const sit = L === 'sleep' ? K : 0, cower = L === 'cower' ? K : 0, offer = L === 'offer' ? K : 0, wave = L === 'wave' ? K : 0, reach = L === 'reach' ? K : 0;
    const sq = 1 - this.squash, k = this.k, y0 = .26 * (1 - sit * .75 - cower * .35) + Math.abs(s) * .05 * run + Math.sin(t * 2.2) * .008, lean = run * .16 + cower * .35 + sit * .12, W = m4.fromQP(m4.create(), qy(this.a), p); for (let i = 0; i < 12; i++) W[i] *= k * (i >= 4 && i < 8 ? sq : 1 / Math.sqrt(sq)); const root = m4.mul(m4.create(), parent, W);
    const at = (n, pos, q, par = root) => { const P = b[n]; P.p = pos; P.q = q; out.push(P.item(par)); return P.w; }, body = at('body', [0, y0, 0], quat.mul(qx(lean), qz(s * .05 * run)));
    const sw = s * .95 * run, fly = this.air ? 1 : 0, gl = this.glideK; at('legL', [-.13, y0 + .02, 0], qx(sw - fly * .35 - sit * 1.45)); at('legR', [.13, y0 + .02, 0], qx(-sw + fly * .5 * (1 - gl) - fly * gl * .2 - sit * 1.45));
    const up = Math.max(gl, fly * .35), w = Math.sin(t * 11) * .35; at('armL', [-.24, .42, 0], quat.mul(qz(-.18 - up * .5 - cower * .3), qx(-sw * .8 - up * 2.5 - cower * 2.6 - offer * 1.5 - reach * 2.4 - sit * .5)), body); at('armR', [.24, .42, 0], quat.mul(qz(.18 + up * .5 + cower * .3 + wave * (.5 + w)), qx(sw * .8 - up * 2.5 - cower * 2.6 - offer * 1.5 - wave * 2.7 - reach * 2.4 - sit * .5)), body);
    at('bag', [.3, .2, -.02], quat.mul(qx(sw * .3), qz(.12 + fly * .25)), body);
    // The head turns to whatever it is looking at, as far as a neck allows.
    let hy = 0, hp = sit * .5 + cower * .5; if (this.look && !sit) { const d = this.look.map((v, i) => v - p[i] - (i === 1 ? 1 : 0)), h = Math.hypot(d[0], d[2]); let a = Math.atan2(d[0], d[2]) - this.a; a -= Math.round(a / TAU) * TAU; if (Math.abs(a) < 2.2) { hy = clamp(a, -1.2, 1.2); hp = -clamp(Math.atan2(d[1], h), -.5, .85); } } this.hy += (hy - this.hy) * Math.min(1, dt * 8); this.hp += (hp - this.hp) * Math.min(1, dt * 8);
    const head = at('head', [0, .56, 0], quat.mul(qy(this.hy), quat.mul(qx(this.hp - lean * .6), qz(-s * .06 * run + Math.sin(t * 1.1) * .03))), body); at('cap', [0, .5, 0], qx(-.08 + (this.air ? -this.v[1] * .012 : 0)), head);
    this.blink -= dt; if (this.blink < -.12) this.blink = 1.5 + Math.random() * 3.5; const f = this.blink < 0 && this.mood !== 'f_shut' && this.mood !== 'f_glad' ? 'f_shut' : this.mood; at(f, [0, 0, 0], [0, 0, 0, 1], head);
    let par = body, pos = [-.1, .5, -.17]; const drive = -.95 + run * .75 + (this.air ? clamp(-this.v[1] * .12, -.7, 1.3) + .4 : 0); for (let i = 0; i < 4; i++) { const goal = (i ? 0 : drive) + Math.sin(t * (4 + run * 7) - i * 1.1) * (.07 + run * .16); this.tails[i] += (goal - this.tails[i]) * 60 * dt; this.tails[i] *= Math.exp(-9 * dt); this.tail[i] = clamp(this.tail[i] + this.tails[i] * dt * 6, -1.5, 1.5); par = at('tail' + i, pos, qx(this.tail[i]), par); pos = [0, 0, -.21]; }
    if (gl > .05) { b.chute.k = [gl, gl, gl]; at('chute', [0, y0 + 1.42, 0], quat.mul(qx(-run * .1), qz(Math.sin(t * 3) * .06))); }
    if (this.holding) at('note', [0, y0 + .5, .5], qx(-.3), root);
    if (this.ground > -50 && this.ground < p[1] + .5 && !this.noShadow) { const h = clamp(1 - (p[1] - this.ground) / 7, .35, 1); this.shadow.p = [p[0], this.ground + .05, p[2]]; this.shadow.k = [h * k, 1, h * k]; out.push(this.shadow.item(parent)); }
  }
}
