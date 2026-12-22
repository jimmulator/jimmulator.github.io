// A street of the town: its scenery, the shapes Pim can stand on, and the things you can move.
// Everything in a street is measured from the street's own middle: x right, y up, z towards you.
// One unit is about Pim's height, and one twelfth of a metre in your room.
import { m4, quat, clamp, lerp, smooth, TAU } from './math.js';
import { Mesh } from './mesh.js';
import { PATCHES, WALLS, ROOFS } from './tex.js';

// A movable piece: some geometry, and where it is just now.
export class Part {
  constructor(o = {}) { this.op = new Mesh(); this.cut = new Mesh(); this.add = new Mesh(); this.mul = new Mesh(); this.p = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.k = [1, 1, 1]; this.m = m4.create(); this.w = m4.create(); Object.assign(this, o); }
  upload(R) { this.g = {}; for (const k of ['op', 'cut', 'add', 'mul']) { const g = R.upload(this[k]); if (g) this.g[k] = g; this[k] = null; } return this; }
  place(parent) { const m = m4.fromQP(this.m, this.q, this.p); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) m[c * 4 + r] *= this.k[c]; return parent ? m4.mul(this.w, parent, m) : (this.w.set(m), this.w); }
  item(parent) { return { g: this.g, m: this.place(parent), tint: this.tint, ghost: this.ghost, glow: this.glow, always: this.always, alpha: this.alpha }; }
}

export function disc(m, x, y, z, r, sides = 12, yaw = 0) { // a round face, looking up, with the whole texture on it
  const P = i => { const a = i / sides * TAU + yaw; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }, U = i => { const a = i / sides * TAU; return [.5 + Math.cos(a) * .49, .5 + Math.sin(a) * .49]; };
  for (let i = 0; i < sides; i++) m.tri([x, y, z], P(i), P(i + 1), { out: [0, 1, 0], uv: [[.5, .5], U(i), U(i + 1)] });
}

export class Stage {
  constructor(def, i) {
    Object.assign(this, { def, i, name: def.name, solids: [], parts: [], grabs: [], letters: [], drafts: [], walkers: [], ghosts: [], breathers: [], lamps: [], done: {} });
    this.yaw = def.yaw || 0; this.yq = quat.axis(0, 1, 0, this.yaw); this.m = m4.fromQP(m4.create(), this.yq, def.at); this.inv = m4.invRigid(m4.create(), this.m);
    this.still = this.part(); this.op = this.still.op; this.cut = this.still.cut; this.add = this.still.add; def.build(this);
  }
  upload(R) { for (const p of this.parts) p.upload(R); }
  part(o) { const p = new Part(o); this.parts.push(p); return p; }
  toWorld(p) { return m4.pt(this.m, p); }
  toLocal(p) { return m4.pt(this.inv, p); }
  // `top` may be a height, or a function of x and z for a sloping roof.
  solid(x0, x1, z0, z1, y0, top, o = {}) { const s = { x0, x1, z0, z1, y0, top, o: [0, 0, 0], d: [0, 0, 0], on: true, ...o }; this.solids.push(s); return s; }

  // --- things to stand on ---------------------------------------------------------
  // A stack of folded blankets with a quilt patch on top.
  ledge(x0, x1, z0, z1, top, o = {}) {
    const m = o.mesh || this.op, w = x1 - x0, d = z1 - z0, h = o.h || 7, x = (x0 + x1) / 2, z = (z0 + z1) / 2; m.reset().set({ tex: o.side || 'blanket', col: [.95, .95, .95] }); m.box(x, top - h, z, w, h, d, { rep: 4, noTop: true, ao: .4, bands: 3 });
    const nx = Math.max(1, Math.round(w / 2.6)), nz = Math.max(1, Math.round(d / 2.6)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { m.set({ tex: o.cap || PATCHES[(i * 3 + j * 5 + (o.seed || 0)) % 8], col: [1.28, 1.26, 1.26] }); const a = x0 + w * i / nx, b = z0 + d * j / nz, c = w / nx, e = d / nz; m.quad([a, top, b + e], [a + c, top, b + e], [a + c, top, b], [a, top, b], { out: [0, 1, 0] }); }
    m.set({ tex: 'hem', col: [1.15, 1.15, 1.15] }); m.box(x, top - .42, z, w + .16, .36, d + .16, { rep: 2.2 }); return o.free ? null : this.solid(x0, x1, z0, z1, top - h, top);
  }
  spool(x, z, r, top, h, thread = 'thread_red') {
    const m = this.op; m.reset(); m.set({ tex: thread }); m.cyl(x, top - h + .3, z, r * .72, r * .72, h - .6, 10, { rep: 1.6 }); m.set({ tex: 'spool', col: [1.1, 1.1, 1.1] }); for (const y of [top - h, top - .35]) { m.cyl(x, y, z, r, r, .35, 10, { rep: 2 }); disc(m, x, y + .35, z, r, 10); } m.set({ tex: 'plain', col: [.12, .08, .1] }); disc(m, x, top + .015, z, r * .2, 8);
    m.set({ tex: 'steel', col: [1, 1, 1] }); m.cyl(x, top - h - 7, z, .16, .16, 7, 5, { rep: 2 }); return this.solid(x - r * .88, x + r * .88, z - r * .88, z + r * .88, top - h, top);
  }
  button(x, z, r, top, col = [1, 1, 1]) { const m = this.op; m.reset().set({ tex: 'plain', col: col.map(v => v * .8) }); m.cyl(x, top - .3, z, r * .94, r, .3, 12, { rep: 2 }); m.set({ tex: 'button', col }); disc(m, x, top, z, r, 12); m.set({ tex: 'yarn', col: [1, 1, 1] }); m.cyl(x, top - 7, z, .1, .1, 6.8, 4, { rep: 1 }); return this.solid(x - r * .86, x + r * .86, z - r * .86, z + r * .86, top - .3, top); }
  // A house, asleep. Its windows are shut eyes and its door is a mouth. `breathe` makes the whole of it rise and fall.
  house(x0, x1, z0, z1, top, o = {}) {
    const base = o.base ?? top - 5.5, w = x1 - x0, d = z1 - z0, h = top - base, x = (x0 + x1) / 2, z = (z0 + z1) / 2, P = this.part({ p: [x, base, z] }), m = P.op, wall = o.wall || WALLS[(this.solids.length * 3) % 4];
    m.set({ tex: wall, col: [1.05, 1.05, 1.05] }); m.box(0, 0, 0, w - .3, h - .3, d - .3, { rep: 4, noTop: true, ao: .5, bands: 2 }); m.set({ tex: o.roof || ROOFS[this.solids.length % 3], col: [1.1, 1.1, 1.1] }); m.box(0, h - .38, 0, w, .38, d, { rep: 2.6, bottom: 1 });
    if (!o.blank) { const s = Math.min(.95, w * .3), y = h - 1.55 - s * .2, f = d / 2 - .14; m.set({ tex: 'lid', col: [1.15, 1.15, 1.15] }); for (const k of [-1, 1]) m.quad([k * w * .24 - s / 2, y - s / 2, f], [k * w * .24 + s / 2, y - s / 2, f], [k * w * .24 + s / 2, y + s / 2, f], [k * w * .24 - s / 2, y + s / 2, f], { out: [0, 0, 1] }); if (h > 3.4) { m.set({ tex: 'door' }); m.quad([-.42, y - 2.3, f], [.42, y - 2.3, f], [.42, y - .85, f], [-.42, y - .85, f], { out: [0, 0, 1] }); } }
    const S = this.solid(x0, x1, z0, z1, base, top); if (o.breathe) this.breathers.push({ P, S, h, a: o.breathe, ph: o.ph || 0, sp: o.sp || 1.5 }); P.h = h; P.S = S;
    if (o.peek) { const E = this.part({ hide: true }), s = Math.min(.95, w * .3), y = h - 1.55 - s * .2, f = d / 2 - .1; E.cut.set({ tex: 'eye', col: [1.15, 1.15, 1.15] }); for (const k of [-1, 1]) E.cut.quad([k * w * .24 - s / 2, y - s / 2, f], [k * w * .24 + s / 2, y - s / 2, f], [k * w * .24 + s / 2, y + s / 2, f], [k * w * .24 - s / 2, y + s / 2, f], { out: [0, 0, 1] }); (this.peeks ||= []).push({ E, P, at: [x, base + y, z + d / 2] }); } return P;
  }
  // A chimney that snores. While it breathes out, anything made of paper goes up.
  chimney(x, z, y, o = {}) { const m = this.op; m.reset().set({ tex: 'stackpot' }); m.box(x, y, z, .95, .7, .95, { rep: 1.4, top: .86 }); m.set({ tex: 'plain', col: [.06, .05, .08] }); m.quad([x - .3, y + .715, z + .3], [x + .3, y + .715, z + .3], [x + .3, y + .715, z - .3], [x - .3, y + .715, z - .3], { out: [0, 1, 0] }); const S = this.solid(x - .45, x + .45, z - .45, z + .45, y, y + .7), D = { x, z, r: 1.0, y0: y + .5, y1: y + (o.lift || 5.4), per: o.per || 3.6, len: o.len || 1.9, ph: o.ph || 0, on: false }; this.drafts.push(D); return D; }
  lamp(x, z, y) { const m = this.op; m.reset().set({ tex: 'iron', col: [1.2, 1.2, 1.3] }); m.cyl(x, y, z, .16, .08, 2.7, 5, { rep: 1 }); m.box(x, y, z, .5, .22, .5, { rep: 1, top: .7 }); m.tube([[x, y + 2.7, z, .07], [x + .22, y + 3.1, z, .06], [x + .55, y + 3.05, z, .06], [x + .62, y + 2.75, z, .05]], 5, { rep: 1 }); m.set({ tex: 'lampglass' }); m.box(x + .62, y + 2.3, z, .3, .45, .3, { top: 1.4, bottom: 1 }); this.lamps.push([x + .62, y + 2.45, z]); }
  // Pim travels by post.
  postbox(x, z, y, way) {
    const P = this.part({ p: [x, y, z] }), m = P.op; m.set({ tex: 'post', col: [1.15, 1.15, 1.15] }); m.cyl(0, 0, 0, .72, .72, .25, 10, { rep: 2 }); m.cyl(0, .2, 0, .62, .62, 1.75, 10, { rep: 2.4 }); m.tube([[0, 2.42, 0, .02], [0, 2.36, 0, .4], [0, 2.12, 0, .74], [0, 1.95, 0, .74]], 10, { rep: 2 }); m.set({ tex: 'postface', col: [1.2, 1.2, 1.2] }); m.quad([-.48, .72, .64], [.48, .72, .64], [.48, 1.84, .64], [-.48, 1.84, .64], { out: [0, 0, 1] });
    if (way) this[way] = { x, y, z, P }; this.solid(x - .55, x + .55, z - .55, z + .55, y, y + 2.3); return P;
  }
  // Real only by moonlight.
  step(x, z, top, w = 1.75, d = 1.75) { const P = this.part({ p: [x, top, z], ghost: .1 }), m = P.op; m.set({ tex: 'step', col: [1, 1, 1] }); m.box(0, -.26, 0, w, .26, d, { fit: true, bottom: 1 }); const S = this.solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2, top - .26, top, { on: false }); this.ghosts.push({ P, S, x, y: top, z, k: 0 }); }
  letter(x, y, z, to, words) { const P = this.part({ p: [x, y, z] }), m = P.cut; m.set({ tex: 'mail', col: [1, 1, 1] }); m.quad([-.42, -.42, 0], [.42, -.42, 0], [.42, .42, 0], [-.42, .42, 0], { two: true }); this.letters.push({ P, x, y, z, to, words, id: `${this.i}.${this.letters.length}` }); }
  // A painted tree with no sides. It always turns its face to you, so where you lean decides where it stands.
  flat(x, z, y, half, h) { const P = this.part({ p: [x, y, z] }), m = P.cut; m.set({ tex: 'b_wall', col: [1.15, 1.15, 1.15] }); m.quad([-half, 0, 0], [half, 0, 0], [half, h, 0], [-half, h, 0], { n: [[0, .6, .7], [0, .6, .7], [0, .9, .4], [0, .9, .4]] }); const n = 14, S = []; for (let i = 0; i < n; i++) S.push(this.solid(-.1, .1, -.1, .1, y, y + h)); this.flats = [...(this.flats || []), { P, S, x, z, half, a: 0 }]; }
  plant(tex, x, z, y, w, h) { const m = this.cut; m.reset().set({ tex, col: [1.1, 1.1, 1.1], sway: .06 }); m.bill(x, y, z, w, h); m.sway = 0; }
  // --- things to take hold of --------------------------------------------------------
  // Slides along one line. `s` is how far it has come, from 0 to `max`.
  slider(P, S, dir, max, handle, o = {}) {
    const home = [...P.p], G = { kind: 'slide', s: 0, max, r: o.r || 2, P, S, at: () => handle.map((v, i) => v + dir[i] * G.s), take: h => { G.from = G.s - h.reduce((a, v, i) => a + v * dir[i], 0); }, pull: (h, dt) => { const w = clamp(G.from + h.reduce((a, v, i) => a + v * dir[i], 0), 0, max), was = G.s; G.s += clamp(w - G.s, -dt * (o.speed || 6), dt * (o.speed || 6)); return Math.abs(G.s - was) / dt; }, tick: () => { for (let i = 0; i < 3; i++) { P.p[i] = home[i] + dir[i] * G.s; const n = dir[i] * G.s; S.d[i] = n - S.o[i]; S.o[i] = n; } } }; this.grabs.push(G); return G;
  }
  drawer(x0, x1, y0, top, z, out) { // a drawer in the front of a tall house
    const w = x1 - x0, h = top - y0, P = this.part({ p: [(x0 + x1) / 2, y0, z] }), m = P.op, d = out; m.set({ tex: 'drawer', col: [1.15, 1.15, 1.15] }); m.quad([-w / 2, 0, .1], [w / 2, 0, .1], [w / 2, h, .1], [-w / 2, h, .1], { out: [0, 0, 1] }); m.set({ tex: 'spool' }); m.box(0, .02, -d / 2 + .05, w - .12, h - .06, d, { rep: 3, bottom: 1, topTex: 'sheet', skip: [0] }); m.set({ tex: 'brass', col: [1.3, 1.3, 1.3] }); m.tube([[-.5, h * .5, .08, .09], [-.42, h * .5, .42, .1], [.42, h * .5, .42, .1], [.5, h * .5, .08, .09]], 5, { rep: .8 });
    const S = this.solid(x0, x1, z - d, z + .1, y0, top); return this.slider(P, S, [0, 0, 1], out - .1, [(x0 + x1) / 2, y0 + h / 2, z + .45]);
  }
  // A blanket you can hold in the air. A light sleeper: stand on it for long and it wakes, and nothing awake can be held.
  blanket(x, y, z, B) {
    const P = this.part({ p: [x, y, z] }), E = this.part({ p: [x, y, z], hide: true }), home = [x, y, z], r = 1.25; for (const [Q, eye] of [[P, 'lid'], [E, 'eye']]) { const m = Q.op; m.set({ tex: 'q_hex', col: [1.25, 1.25, 1.25] }); m.grid(4, 4, (i, j) => { const u = i / 2 - 1, v = j / 2 - 1, k = Math.max(Math.abs(u), Math.abs(v)); return { p: [u * r, -(k ** 3) * .28 - .02, v * r], uv: [i / 4, j / 4] }; }, { flip: true }); m.set({ tex: 'sheet' }); m.grid(4, 4, (i, j) => { const u = i / 2 - 1, v = j / 2 - 1, k = Math.max(Math.abs(u), Math.abs(v)); return { p: [u * r, -(k ** 3) * .28 - .16, v * r], uv: [i / 4, j / 4] }; }); m.set({ tex: 'hem' }); m.box(0, -.42, 0, r * 2.02, .16, r * 2.02, { rep: 1.6, bottom: 1 }); m.set({ tex: eye, col: [1.25, 1.25, 1.25] }); for (const s of [-1, 1]) m.quad([s * .5 - .3, -.62, r * 1.03], [s * .5 + .3, -.62, r * 1.03], [s * .5 + .3, -.1, r * 1.03], [s * .5 - .3, -.1, r * 1.03], { two: true }); }
    const S = this.solid(-r, r, -r, r, -.4, 0, { o: [x, y, z] }), G = { kind: 'free', P, S, t: 0, awake: 0, r: 2.6, at: () => [P.p[0], P.p[1] - .2, P.p[2] + r], take: h => { G.goal = h; }, pull: (h, dt) => { G.goal = h; return 1; }, reset: () => { P.p = [...home]; G.t = G.awake = 0; G.goal = null; S.o = [...home]; }, tick: (dt, held, on, drop) => {
      G.t = on && !G.awake ? G.t + dt : Math.max(0, G.t - dt * 1.5); if (G.t > 2.4) { G.awake = 1; G.t = 0; drop(); } const to = G.awake || !held || !G.goal ? home : [clamp(G.goal[0], B[0], B[1]), clamp(G.goal[1] + .2, B[2], B[3]), clamp(G.goal[2] - r, B[4], B[5])], v = G.awake ? 7 : on ? 3.4 : held ? 16 : 3; const d = to.map((q, i) => q - P.p[i]), l = Math.hypot(...d), k = l > .001 ? Math.min(1, v * dt / l, held ? 14 * dt : 1) : 0; P.p = P.p.map((q, i) => q + d[i] * k); if (G.awake && l < .1) G.awake = 0; S.on = !G.awake; for (let i = 0; i < 3; i++) { S.d[i] = P.p[i] - S.o[i]; S.o[i] = P.p[i]; } E.p = P.p; E.hide = !G.awake && !(G.t > 1.4 && Math.sin(G.t * 26) > 0); P.hide = !E.hide; } }; this.grabs.push(G); return this.rug = G;
  }
  gate(x, z, y, w, h) { const P = this.part({ p: [x, y, z] }), m = P.op; m.set({ tex: 'gate', col: [1.1, 1.1, 1.1] }); m.box(0, 0, 0, .35, h, w, { rep: 2.4 }); const S = this.solid(x - .3, x + .3, z - w / 2, z + w / 2, y, y + h); const G = { P, S, k: 0, want: 0, h, tick: dt => { G.k += clamp(G.want - G.k, -dt * 1.2, dt * 1.6); P.p[1] = y - G.k * (h + .1); S.o[1] = -G.k * (h + .1); } }; this.gates = [...(this.gates || []), G]; return G; }
  walker(x, z, y, path) { const P = this.part({ p: [x, y, z] }), m = P.op, c = P.cut; m.set({ tex: 'gown', col: [1.15, 1.15, 1.15] }); m.tube([[0, 2.0, 0, .3], [0, 1.4, 0, .46], [0, .1, 0, .72]], 7, { rep: 1.4, around: 1 }); m.box(-.32, 1.5, .5, .22, .22, 1.0, { rep: 1 }); m.box(.32, 1.5, .5, .22, .22, 1.0, { rep: 1 }); m.set({ tex: 'skin' }); m.box(-.32, 1.5, 1.08, .2, .18, .22, { rep: 1 }); m.box(.32, 1.5, 1.08, .2, .18, .22, { rep: 1 }); m.set({ tex: 'boot' }); for (const k of [-1, 1]) m.box(k * .25, 0, .22, .28, .16, .5, { rep: 1 }); m.set({ tex: 'skin', col: [1.05, 1.05, 1.05] }); m.box(0, 1.95, 0, .74, .74, .68, { rep: 2 }); m.set({ tex: 'sleeper', col: [1.15, 1.15, 1.15] }); m.quad([-.37, 1.95, .35], [.37, 1.95, .35], [.37, 2.69, .35], [-.37, 2.69, .35], { out: [0, 0, 1] }); m.set({ tex: 'nightcap' }); m.tube([[.1, 3.05, -1.0, .04], [.06, 3.3, -.62, .14], [0, 3.1, -.2, .32], [0, 2.62, 0, .5]], 7, { rep: 1.2, around: 1 }); m.set({ tex: 'plain', col: [1.9, 1.85, 1.8] }); m.box(.1, 2.9, -1.05, .24, .24, .24); P.mul.set({ tex: 'halo' }); P.mul.quad([-1.1, .04, 1.1], [1.1, .04, 1.1], [1.1, .04, -1.1], [-1.1, .04, -1.1], { out: [0, 1, 0] }); const W = { P, x, y, z, path, n: 0, a: 0, t: Math.random() * 9, cool: 0 }; this.walkers.push(W); return W; }

  // --- one frame -------------------------------------------------------------------------
  tick(dt, t, G) {
    for (const s of this.solids) s.d[0] = s.d[1] = s.d[2] = 0;
    for (const b of this.breathers) { const k = 1 + Math.sin(t * b.sp + b.ph) * b.a / b.h, w = 1 - (k - 1) * .5; b.P.k = [w, k, w]; const o = b.h * (k - 1); b.S.d[1] = o - b.S.o[1]; b.S.o[1] = o; }
    for (const g of this.grabs) g.tick?.(dt, G.hands.some(h => h.held?.g === g), !G.pim.air && G.pim.floor === g.S, () => G.drop(g)); for (const g of this.gates || []) g.tick(dt);
    for (const d of this.drafts) { const u = (t + d.ph) % d.per, on = u < d.len; if (on && !d.on) G.sfx('snore', this.toWorld([d.x, d.y0, d.z])); d.on = on; d.k = on ? smooth(0, .25, u) * smooth(d.len, d.len - .3, u) : 0; if (on && Math.random() < dt * 16) G.puff([d.x + (Math.random() - .5) * .5, d.y0 + .2, d.z + (Math.random() - .5) * .5], [0, 4.2, 0], .55 + Math.random() * .5, 1.2); }
    // Everything you can move is asleep, and shows it: it breathes, it glows, and it dreams out loud.
    const br = .5 + .5 * Math.sin(t * 1.7), z = (p, k = 1) => { if (Math.random() < dt * .55 * k) G.zed(p); }; for (const g of this.grabs) { const b = 1 + br * .16; if (g.P) g.P.tint = [b * 1.02, b, b * 1.06]; if (!g.awake) z(g.at()); } for (const w of this.walkers) z([w.x, w.y + 3, w.z]); for (const h of this.breathers) z([h.P.p[0], h.P.p[1] + h.h + .4, h.P.p[2] + .4], .5); if (G.moon.on) z([G.moon.p[0], G.moon.p[1] + .8, G.moon.p[2]]);
    const M = G.moon; for (const g of this.ghosts) { let k = 0; if (M.on) { const dx = Math.max(0, Math.abs(M.p[0] - g.x) - .8), dy = M.p[1] - g.y, dz = Math.max(0, Math.abs(M.p[2] - g.z) - .8); k = 1 - smooth(3.6, 5, Math.hypot(dx, dy, dz)); } g.k += clamp(k - g.k, -dt * 2.2, dt * 4); g.S.on = g.k > .45; g.P.ghost = .07 + .93 * g.k; g.P.glow = .55 + .6 * g.k; }
    for (const l of this.letters) if (!l.got) { l.P.p[1] = l.y + Math.sin(t * 2 + l.x) * .12; l.P.q = quat.axis(0, 1, 0, Math.sin(t * 1.3 + l.x) * .7); }
    for (const f of this.flats || []) { const a = Math.atan2(G.head[0] - f.x, G.head[2] - f.z); f.a = a; f.P.q = quat.axis(0, 1, 0, a); f.S.forEach((s, i) => { const u = (i / (f.S.length - 1) * 2 - 1) * (f.half - .48); s.o[0] = f.x + Math.cos(a) * u; s.o[2] = f.z - Math.sin(a) * u; }); }
    for (const e of this.peeks || []) { const v = e.at.map((q, i) => q - G.head[i]), l = Math.hypot(...v), c = v.reduce((a, q, i) => a + q * G.headF[i], 0) / l; e.E.p = e.P.p; e.E.k = e.P.k; e.t = c < .93 ? (e.t || 0) + dt : 0; e.E.hide = e.t < 1.2 || t - G.t0 < 14; } // they only look when you don't
    for (const w of this.walkers) this.walk(w, dt, G);
  }
  walk(w, dt, G) {
    const M = G.moon, B = this.def.yard; w.t += dt; w.cool -= dt; let tx, tz, lured = false; if (M.on && Math.hypot(M.p[0] - w.x, M.p[2] - w.z) < 9 && M.p[1] < 9) { tx = M.p[0]; tz = M.p[2]; lured = true; } else { const p = w.path[w.n % w.path.length]; tx = p[0]; tz = p[1]; if (Math.hypot(tx - w.x, tz - w.z) < .4) w.n++; }
    let dx = clamp(tx, B[0], B[1]) - w.x, dz = clamp(tz, B[2], B[3]) - w.z; const d = Math.hypot(dx, dz), v = Math.min(1, d) * (lured ? 1.7 : 1.0); if (d > .1) { dx /= d; dz /= d; w.x += dx * v * dt; w.z += dz * v * dt; let a = Math.atan2(dx, dz) - w.a; a -= Math.round(a / TAU) * TAU; if (d > .3) w.a += clamp(a, -dt * 2.4, dt * 2.4); }
    for (const o of this.walkers) if (o !== w) { const ex = w.x - o.x, ez = w.z - o.z, e = Math.hypot(ex, ez) || .01; if (e < 1.5) { w.x += ex / e * dt * 2; w.z += ez / e * dt * 2; } }
    const go = Math.min(1, d) * .5 + .15; w.P.p = [w.x, w.y + Math.abs(Math.sin(w.t * 3.2)) * .1 * go, w.z]; w.P.q = quat.mul(quat.axis(0, 1, 0, w.a), quat.axis(0, 0, 1, Math.sin(w.t * 3.2) * .09 * go));
    const p = G.pim, ex = p.p[0] - w.x, ez = p.p[2] - w.z, e = Math.hypot(ex, ez); if (w.cool < 0 && e < .95 && Math.abs(p.p[1] - w.y) < 2.4 && !p.busy) { w.cool = 1; p.v = [ex / (e || 1) * 6.5, 5, ez / (e || 1) * 6.5]; p.knock = .45; p.air = true; G.sfx('bump'); G.bumped(); }
  }
  // Is something standing on this patch of floor?
  walkerOn(x, z, r) { return this.walkers.some(w => Math.abs(w.x - x) < r && Math.abs(w.z - z) < r); }
}
