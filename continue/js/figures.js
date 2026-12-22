// The heroes and the things they fight: stiff little puppets made of a few boxes and tubes each, posed by hand.
import { Mesh } from './mesh.js';
import { PIC } from './tex.js';
import { m4, quat, lerp, clamp, smooth, TAU } from './math.js';
import { TEX } from './tex.js';

export class Part { constructor() { this.op = new Mesh(64); this.cut = new Mesh(16); this.add = new Mesh(16); } }
// Lay a painting across a surface: at(u, v) gives the point for u across and v down, both 0..1.
export function lay(m, n, at, o = {}) {
  const P = o.back ? PIC[n].back : PIC[n], sub = o.sub || 1, fx = P.fx || 1, fy = P.fy || 1;
  for (let r = 0; r < P.rows; r++) for (let c = 0; c < P.cols; c++) { m.tex = P.first + r * P.cols + c; for (let j = 0; j < sub; j++) for (let i = 0; i < sub; i++) { const q = (a, b) => at((c + (i + a) / sub) / P.cols / fx, (r + (j + b) / sub) / P.rows / fy); if ((c + i / sub) / P.cols / fx >= 1 || (r + j / sub) / P.rows / fy >= 1) continue; m.quad(q(0, 1), q(1, 1), q(1, 0), q(0, 0), { uv: [i / sub, j / sub, (i + 1) / sub, (j + 1) / sub], out: o.out || [0, 0, 1], two: o.two }); } }
}
// A painted board standing up, with its bare back.
export function board(P, n, w, h, o = {}) { const b = o.bend || 0, at = z => (u, v) => [(u - .5) * w, h * (1 - v), z - b * (2 * u - 1) ** 2]; lay(P.cut, n, at(0), { sub: o.sub }); lay(P.cut, n, at(-.03), { back: 1, sub: o.sub, out: [0, 0, -1] }); }
// A front with nothing behind it: painted outside, bare boards inside.
function shell(P, n, prof, o = {}) {
  const span = o.span || 1.75, at = k => (u, v) => { const [y, rx, rz] = prof(v), a = (u - .5) * 2 * span; return [Math.sin(a) * rx * k, y, Math.cos(a) * rz * k]; }, pic = PIC[n], sub = o.sub || 2, M = P.op;
  for (let r = 0; r < pic.rows; r++) for (let c = 0; c < pic.cols; c++) for (let j = 0; j < sub; j++) for (let i = 0; i < sub; i++) { const q = (f, a, b) => f((c + (i + a) / sub) / pic.cols, (r + (j + b) / sub) / pic.rows), uv = [i / sub, j / sub, (i + 1) / sub, (j + 1) / sub], f = at(1), g = at(.93), mid = q(f, .5, .5), out = [mid[0], 0, mid[2]]; M.tex = pic.first + r * pic.cols + c; M.col = [1, 1, 1]; M.quad(q(f, 0, 1), q(f, 1, 1), q(f, 1, 0), q(f, 0, 0), { uv, out }); M.set({ tex: 'boards', col: [.5, .46, .5] }); M.quad(q(g, 0, 1), q(g, 1, 1), q(g, 1, 0), q(g, 0, 0), { uv, out: out.map(v => -v) }); }
  // The struts holding the smile up.
  M.set({ tex: 'boards', col: [.9, .8, .75] }); for (const [a, b] of o.struts || []) M.tube([[...a, .025], [...b, .025]], 4, { rep: .5 });
}

const I = [0, 0, 0, 1], X = a => quat.axis(1, 0, 0, a), Y = a => quat.axis(0, 1, 0, a), Z = a => quat.axis(0, 0, 1, a), mul = (...q) => q.reduce(quat.mul);
class Rig {
  constructor() { this.parts = {}; this.list = []; }
  part(name, parent, at, build) { const P = new Part(); build(P.op, P); this.parts[name] = { name, parent, at, P }; this.list.push(this.parts[name]); return this; }
  upload(R) { for (const p of this.list) { p.g = {}; for (const k of ['op', 'cut', 'add']) { const g = R.upload(p.P[k]); if (g) p.g[k] = g; } p.m = m4.create(); p.P = null; } return this; }
  // pose: { partName: quaternion }, move: { partName: [x, y, z] }
  draw(out, base, pose, move = {}, o = {}) { const L = m4.create(); for (const p of this.list) { const d = move[p.name], at = d ? p.at.map((v, i) => v + d[i]) : p.at; m4.mul(p.m, p.parent ? this.parts[p.parent].m : base, m4.fromQP(L, pose[p.name] || I, at)); if (!o.hide?.includes(p.name)) out.push({ g: p.g, m: p.m, ...o.look }); } }
}

const head = (m, face, hair, o) => { // a face on the front, hair everywhere else
  const { w = .34, h = .36, d = .32 } = o, W = w / 2, D = d / 2, y = .04, c = .82; m.set({ tex: face, col: [1.06, 1.06, 1.06] }); m.quad([-W * c, y, D], [W * c, y, D], [W, y + h, D], [-W, y + h, D], { out: [0, 0, 1] }); m.set({ tex: hair }); m.quad([W * c, y, D], [W * c, y, -D], [W, y + h, -D], [W, y + h, D], { out: [1, 0, 0] }); m.quad([-W * c, y, D], [-W * c, y, -D], [-W, y + h, -D], [-W, y + h, D], { out: [-1, 0, 0] }); m.quad([W * c, y, -D], [-W * c, y, -D], [-W, y + h, -D], [W, y + h, -D], { out: [0, 0, -1] }); m.set({ tex: o.skin }); m.quad([-W * c, y, D], [W * c, y, D], [W * c, y, -D], [-W * c, y, -D], { out: [0, -1, 0] }); m.tube([[0, .1, 0, .075], [0, -.06, 0, .08]], 6, { rep: .4 });
};
const limb = (m, tex, len, r0, r1, col = [1, 1, 1]) => { m.set({ tex, col }); m.tube([[0, .03, 0, r0 * .7], [0, 0, 0, r0], [0, -len, 0, r1], [0, -len - .02, 0, r1 * .6]], 6, { rep: .4 }); };
const fist = (m, tex, len) => { m.set({ tex, col: [1, 1, 1] }); m.box(0, -len - .1, 0, .1, .12, .1, { rep: .3, bottom: 1 }); };
const boot = (m, tex, len) => { m.set({ tex, col: [1, 1, 1] }); m.box(0, -len - .02, .05, .15, .13, .28, { rep: .4, top: .8, shz: -.03, bottom: 1 }); };

export function buildFigures(R) {
  const F = {};
  // Odile: broad, upright, copper, and a cape that has seen weather.
  F.odile = new Rig().part('hips', null, [0, .82, 0], m => { m.set({ tex: 'leather' }); m.box(0, -.08, 0, .34, .16, .24, { rep: .4, bottom: 1 }); m.set({ tex: 'copper' }); for (const a of [-1, 1]) m.box(a * .13, -.24, 0, .17, .22, .3, { rep: .5, top: .85 }); })
    .part('chest', 'hips', [0, .08, 0], m => { m.set({ tex: 'copper', col: [1.1, 1.1, 1.1] }); m.box(0, 0, 0, .34, .46, .26, { rep: .5, top: 1.3, bands: 2 }); m.box(0, .4, 0, .2, .08, .2, { rep: .4 }); m.set({ tex: 'teal' }); m.box(0, .02, .005, .36, .07, .28, { rep: .4 }); })
    .part('cape', 'chest', [0, .44, -.15], m => { m.set({ tex: 'teal' }); m.grid(4, 4, (i, j) => ({ p: [(i / 4 - .5) * (.46 + j * .07), -j * .27, -.04 * j - (i & 1 ? .04 : 0)], uv: [i / 4, j / 4] }), {}); m.grid(4, 4, (i, j) => ({ p: [(i / 4 - .5) * (.46 + j * .07), -j * .27, -.04 * j - (i & 1 ? .04 : 0) + .012], uv: [i / 4, j / 4], col: [.6, .6, .7] }), { flip: true }); })
    .part('head', 'chest', [0, .5, .01], m => head(m, 'odileface', 'odilehair', { skin: 'darkskin' })).part('top', 'head', [0, .38, 0], m => { m.set({ tex: 'odilehair', col: [1.05, 1.05, 1.05] }); m.box(0, 0, -.01, .37, .09, .35, { rep: .4, top: .7 }); for (let i = 0; i < 4; i++) m.box(-.12 + i * .08, .05, .1 - i * .05, .09, .09, .12, { rep: .3, top: .3, shx: .03 }); })
    .part('armR', 'chest', [-.27, .38, 0], m => { m.set({ tex: 'copper', col: [1.15, 1.1, 1.1] }); m.box(-.03, -.08, 0, .22, .18, .25, { rep: .4, top: .7, bottom: 1 }); limb(m, 'darkskin', .24, .07, .06); }).part('handR', 'armR', [0, -.25, 0], m => { limb(m, 'copper', .2, .07, .085); fist(m, 'leather', .2); })
    .part('sword', 'handR', [0, -.25, 0], m => { m.set({ tex: 'leather' }); m.box(0, -.03, -.12, .045, .045, .26, { rep: .3 }); m.set({ tex: 'copper', col: [1.2, 1.1, 1] }); m.box(0, -.04, .13, .3, .06, .06, { rep: .3, bottom: 1 }); m.set({ tex: 'blade', col: [1.2, 1.2, 1.25] }); const L = 1.12, z = .16; for (const s of [1, -1]) { m.quad([-.06, -.01, z], [.06, -.01, z], [.045, -.01 + s * .008, z + L], [-.045, -.01 + s * .008, z + L], { out: [0, s, 0] }); m.tri([-.045, -.01, z + L], [.045, -.01, z + L], [0, -.01, z + L + .13], { out: [0, s, 0] }); } })
    .part('armL', 'chest', [.27, .38, 0], m => { m.set({ tex: 'copper', col: [1.15, 1.1, 1.1] }); m.box(.03, -.08, 0, .22, .18, .25, { rep: .4, top: .7, bottom: 1 }); limb(m, 'darkskin', .24, .07, .06); }).part('handL', 'armL', [0, -.25, 0], (m, P) => { limb(m, 'copper', .2, .07, .085); fist(m, 'leather', .2); for (const [z, k, o] of [[.13, 1.1, 1], [.115, .5, -1]]) { P.cut.set({ tex: 'shield', col: [k, k, k] }); P.cut.quad([-.31, -.43, z], [.31, -.43, z], [.31, .19, z], [-.31, .19, z], { out: [0, 0, o] }); } });
  for (const [s, x] of [['R', -.11], ['L', .11]]) F.odile.part('leg' + s, 'hips', [x, -.06, 0], m => limb(m, 'leather', .36, .1, .08)).part('shin' + s, 'leg' + s, [0, -.36, 0], m => { limb(m, 'copper', .3, .085, .075); boot(m, 'copper', .34); });

  // Bram: long, stooped, mostly robe and beard, with a lantern on a stick.
  F.bram = new Rig().part('hips', null, [0, .84, 0], m => { m.set({ tex: 'moss' }); m.tube([[0, .06, 0, .17], [0, -.2, .01, .24], [0, -.5, 0, .3], [0, -.8, 0, .36]], 9, { around: 2, rep: .87 }); })
    .part('chest', 'hips', [0, .02, 0], m => { m.set({ tex: 'moss', col: [1.08, 1.08, 1.08] }); m.tube([[0, .52, 0, .1], [0, .46, 0, .21], [0, .2, 0, .2], [0, 0, 0, .19]], 8, { around: 2, rep: .6 }); m.set({ tex: 'oak' }); m.tube([[0, .06, 0, .2], [0, .02, 0, .2]], 8, { rep: .3 }); })
    .part('head', 'chest', [0, .5, .04], m => { head(m, 'bramface', 'paleskin', { skin: 'paleskin', w: .3, h: .38, d: .3 }); m.set({ tex: 'paleskin' }); m.box(0, .42, 0, .3, .06, .3, { rep: .4, top: .6 }); for (const s of [-1, 1]) m.box(s * .155, .17, 0, .05, .11, .07, { rep: .3 }); m.set({ tex: 'beard' }); for (const s of [-1, 1]) m.box(s * .15, .1, -.03, .06, .2, .2, { rep: .3 }); })
    .part('beard', 'head', [0, .1, .14], m => { m.set({ tex: 'beard', col: [1.1, 1.1, 1.1] }); m.box(0, -.34, .02, .1, .36, .05, { rep: .4, top: 2.4, bottom: 1 }); })
    .part('armR', 'chest', [-.2, .42, 0], m => limb(m, 'moss', .26, .09, .1)).part('handR', 'armR', [0, -.26, 0], m => { limb(m, 'moss', .2, .09, .13); fist(m, 'paleskin', .22); })
    .part('staff', 'handR', [0, -.28, 0], (m, P) => { m.set({ tex: 'oak', col: [1.1, 1.1, 1.1] }); m.tube([[0, .95, .02, .02], [0, .86, .13, .025], [0, .98, .06, .03], [0, .8, 0, .03], [0, -.74, 0, .028]], 5, { rep: .4 }); m.set({ tex: 'copper' }); m.box(0, .72, .13, .13, .02, .13, { rep: .3, bottom: 1 }); m.box(0, .5, .13, .13, .02, .13, { rep: .3, bottom: 1 }); lay(P.cut, 'flame', (u, v) => [(u - .5) * .13, .51 + .2 * (1 - v), .13], { two: 1 }); lay(P.cut, 'flame', (u, v) => [0, .51 + .2 * (1 - v), .13 + (u - .5) * .13], { two: 1, out: [1, 0, 0] }); })
    .part('armL', 'chest', [.2, .42, 0], m => limb(m, 'moss', .26, .09, .1)).part('handL', 'armL', [0, -.26, 0], m => { limb(m, 'moss', .2, .09, .13); fist(m, 'paleskin', .22); });
  for (const [s, x] of [['R', -.1], ['L', .1]]) F.bram.part('leg' + s, 'hips', [x, -.4, .04], m => { limb(m, 'oak', .36, .06, .05); boot(m, 'leather', .38); });

  // Wick: all scarf and elbows. His left arm never loaded.
  const bits = (m, n, k) => { m.set({ tex: 'missing', col: [1, 1, 1] }); for (let i = 0; i < n; i++) m.box(Math.sin(i * 2.4) * .03, -.06 - i * k, Math.cos(i * 3.1) * .03, .085 - i * .006, .07, .085, { fit: 1, bottom: 1 }); };
  F.wick = new Rig().part('hips', null, [0, .62, 0], m => { m.set({ tex: 'leather' }); m.box(0, -.07, 0, .25, .14, .19, { rep: .4, bottom: 1 }); }).part('chest', 'hips', [0, .06, 0], m => { m.set({ tex: 'jacket', col: [1.1, 1.1, 1.1] }); m.box(0, 0, 0, .25, .36, .2, { fit: 1, top: 1.15 }); })
    .part('scarf', 'chest', [0, .34, 0], m => { m.set({ tex: 'scarf', col: [1.15, 1.15, 1.15] }); m.tube([[0, .1, 0, .15], [0, .04, 0, .2], [0, -.04, 0, .17]], 8, { rep: .3 }); }).part('tail', 'scarf', [.05, .02, -.14], m => { m.set({ tex: 'scarf', col: [1.1, 1.1, 1.1] }); m.box(0, -.03, -.36, .12, .035, .74, { rep: .3, bottom: 1 }); })
    .part('head', 'chest', [0, .4, .01], m => head(m, 'wickface', 'wickhair', { skin: 'paleskin', w: .36, h: .34, d: .32 })).part('top', 'head', [0, .34, 0], m => { m.set({ tex: 'wickhair', col: [1.1, 1.1, 1.1] }); m.box(0, 0, 0, .39, .09, .35, { rep: .4, top: .75 }); for (let i = 0; i < 6; i++) m.box(Math.sin(i * 1.1) * .13, .03, Math.cos(i * 1.1) * .11, .12, .15, .12, { rep: .3, top: .1, shx: Math.sin(i * 1.1) * .1, shz: Math.cos(i * 1.1) * .09 }); m.set({ tex: 'missing', col: [1, 1, 1] }); m.box(.17, .06, .1, .09, .09, .09, { fit: 1, bottom: 1 }); m.box(.24, .15, .04, .06, .06, .06, { fit: 1, bottom: 1 }); })
    .part('armR', 'chest', [-.17, .32, 0], m => limb(m, 'jacket', .19, .06, .055)).part('handR', 'armR', [0, -.19, 0], m => { limb(m, 'jacket', .15, .055, .06); fist(m, 'paleskin', .15); }).part('dagger', 'handR', [0, -.2, 0], m => { m.set({ tex: 'blade', col: [1.2, 1.2, 1.2] }); for (const s of [1, -1]) m.quad([-.025, 0, .05], [.025, 0, .05], [.004, 0, .32], [-.004, 0, .32], { out: [0, s, 0] }); m.set({ tex: 'oak' }); m.box(0, -.02, 0, .035, .035, .12, { rep: .2 }); })
    .part('armL', 'chest', [.17, .32, 0], m => bits(m, 2, .11)).part('handL', 'armL', [0, -.24, 0], m => bits(m, 2, .1));
  for (const [s, x] of [['R', -.08], ['L', .08]]) F.wick.part('leg' + s, 'hips', [x, -.04, 0], m => limb(m, 'leather', .26, .075, .06, [1.1, 1, 1])).part('shin' + s, 'leg' + s, [0, -.26, 0], m => { limb(m, 'jacket', .22, .06, .06); boot(m, 'leather', .28); });

  // The enemies.
  F.gape = new Rig().part('body', null, [0, .42, 0], (m, P) => { const prof = v => { const a = (v * .86 + .07) * Math.PI; return [.62 + Math.cos(a) * .62, .74 * Math.sin(a) ** .7, .52 * Math.sin(a) ** .7]; }; shell(P, 'gape', prof, { sub: 3, struts: [[[-.6, .6, .1], [.6, .6, .1]], [[0, 1.12, .1], [0, .1, .1]], [[-.4, .2, .1], [.4, 1, .1]]] }); });
  for (const [s, x] of [['R', -.3], ['L', .3]]) F.gape.part('leg' + s, 'body', [x, .1, .1], m => { limb(m, 'scarf', .3, .13, .1, [.9, .8, 1.1]); boot(m, 'copper', .38); });
  F.quill = new Rig().part('body', null, [0, .12, 0], (m, P) => { board(P, 'quill', 1.24, 1.86, { bend: .12, sub: 2 }); m.set({ tex: 'boards', col: [.9, .85, .8] }); m.box(0, -.1, -.1, .07, 1.5, .07, { rep: .5 }); m.box(0, -.12, -.12, .5, .06, .4, { rep: .5 }); }).part('bow', 'body', [-.42, .98, .16], m => { m.set({ tex: 'oak', col: [1.2, 1.1, 1.1] }); m.tube([[0, -.55, -.08, .015], [0, -.3, .1, .03], [0, 0, .15, .035], [0, .3, .1, .03], [0, .55, -.08, .015]], 5, { rep: .4 }); m.set({ tex: 'glove' }); m.tube([[0, -.55, -.08, .006], [0, .55, -.08, .006]], 3); });
  F.tallow = new Rig().part('body', null, [0, .02, 0], (m, P) => { shell(P, 'tallow', v => [1.42 * (1 - v), .3 + .2 * v ** 3 + (v < .06 ? -.05 : 0), .3 + .2 * v ** 3], { sub: 2, struts: [[[-.3, .3, .02], [.3, .3, .02]], [[0, 1.35, .06], [0, .05, .06]]] }); m.set({ tex: 'leather' }); m.tube([[0, 1.56, .02, .015], [0, 1.36, .02, .025]], 4); }).part('flame', 'body', [0, 1.48, .02], (m, P) => { lay(P.cut, 'flame', (u, v) => [(u - .5) * .34, .5 * (1 - v), 0], { two: 1 }); lay(P.cut, 'flame', (u, v) => [0, .5 * (1 - v), (u - .5) * .34], { two: 1, out: [1, 0, 0] }); });
  F.glass = new Rig().part('body', null, [0, .1, 0], (m, P) => { board(P, 'mirror', 1.16, 1.74, { sub: 2 }); m.set({ tex: 'boards', col: [.9, .85, .8] }); m.box(0, .1, -.08, .07, 1.4, .06, { rep: .5 }); m.box(0, .7, -.08, .8, .07, .06, { rep: .5, bottom: 1 }); });
  for (const [s, x] of [['R', -.26], ['L', .26]]) F.glass.part('leg' + s, 'body', [x, .22, -.04], m => { limb(m, 'copper', .2, .05, .04, [1.2, 1.1, .8]); m.box(0, -.32, .06, .13, .1, .2, { rep: .3, top: .7, bottom: 1 }); });
  for (const k in F) F[k].upload(R); return F;
}

// --- how they stand and move --------------------------------------------------------------------
// c: { act, t (seconds into the turn, or < 0 while frozen), clock, walk (0..1), hurt, down, sad, talk }
export function pose(id, c) {
  const p = {}, mv = {}, br = Math.sin(c.clock * 1.9 + id.length) * .03 * (c.live ?? 1), w = Math.sin(c.stride || 0) * (c.walk || 0), t = c.t, set = (n, ...q) => { p[n] = mul(...q); };
  if (id === 'gape') { const air = clamp((c.air || 0) * 2.2, 0, 1), chew = Math.sin(c.clock * 3) * .03 * (c.live ?? 1); set('body', X(-air * .38 + chew + (c.hurt || 0) * -.5), Z(w * .2)); set('legR', X(w * .8 + air * .9)); set('legL', X(-w * .8 + air * .6)); if (c.down) set('body', X(-1.45 * c.down)); return [p, mv]; }
  if (id === 'quill') { set('body', X((c.hurt || 0) * -.35 + br * .6 - (c.down || 0) * 1.5), Z(w * .1 + br)); set('bow', Y(.2), X(c.act === 'shoot' && t < .4 ? -.1 : .5)); return [p, mv]; }
  if (id === 'tallow') { set('body', X((c.hurt || 0) * -.4 - (c.down || 0) * 1.5), Z(Math.sin(c.clock * 1.2) * .06 * (c.live ?? 1) + w * .12)); set('flame', Y(c.clock * 2 * (c.live ?? 1)), Z(Math.sin(c.clock * 7) * .15 * (c.live ?? 1))); return [p, mv]; }
  if (id === 'glass') { set('body', X((c.hurt || 0) * -.3 - (c.down || 0) * 1.5), Z(w * .16 + br * .7), Y(Math.sin(c.clock * .7) * .05 * (c.live ?? 1))); set('legR', X(w * .7)); set('legL', X(-w * .7)); return [p, mv]; }
  // People: battle stance first, then whatever they are doing.
  const guard = id === 'odile', old = id === 'bram'; set('chest', X((old ? .22 : .06) + br), Y(.12)); set('head', X((old ? -.18 : -.02) - br + (c.nod || 0)), Y(c.look || 0), Z(c.tilt || 0));
  if (!old) { set('legR', X(-.32 - w * .9), Z(-.1)); set('legL', X(.2 + w * .9), Z(.1)); set('shinR', X(.45 + Math.max(0, w) * .8)); set('shinL', X(.25 + Math.max(0, -w) * .8)); } else { set('legR', X(-w * .5)); set('legL', X(w * .5)); }
  if (guard) { set('armR', X(-.55 + br), Z(-.35)); set('handR', X(-.9)); set('sword', X(.55)); set('armL', X(-.5), Z(.25)); set('handL', X(-.75), Y(-.2)); set('cape', X(.12 + br * 2 + (c.walk || 0) * .5)); }
  if (old) { set('armR', X(-.75), Z(-.2)); set('handR', X(-.45)); set('staff', X(1.05)); set('armL', X(-.15 + w * .4), Z(.12)); set('handL', X(-.5)); set('beard', X(-.05 - br * 2)); }
  if (id === 'wick') { set('armR', X(-.6 + br * 2), Z(-.4)); set('handR', X(-1.1)); set('dagger', X(.4)); set('armL', X(-.3 + Math.sin(c.clock * 1.3) * .1), Z(.3)); set('handL', X(-.7)); set('tail', X(.75 - (c.walk || 0) * .6 + Math.sin(c.clock * 2.2) * .12 * (c.live ?? 1)), Y(Math.sin(c.clock * 1.7) * .2 * (c.live ?? 1))); }
  if (c.easy) { // out of the fight: arms down, weight on one leg
    if (guard) { set('armR', X(.05 + br), Z(-.16)); set('handR', X(-.15)); set('sword', X(1.35)); set('armL', X(.05), Z(.16)); set('handL', X(-.3)); } if (id === 'wick') { set('armR', X(-.1), Z(-.5)); set('handR', X(-1.5), Y(.5)); } if (!old) { set('legR', X(-.05 - w * .7)); set('legL', X(.04 + w * .7), Z(.06)); set('shinR', X(.06 + Math.max(0, w) * .7)); set('shinL', X(.04 + Math.max(0, -w) * .7)); }
  }
  if (c.sit) { mv.hips = [0, guard ? -.3 : -.1, 0]; const kick = guard ? 0 : Math.sin(c.clock * 2.6) * .25 * (c.live ?? 1); set('legR', X(-1.5), Z(-.08)); set('legL', X(-1.45), Z(.1)); set('shinR', X(1.45 + kick)); set('shinL', X(1.4 - kick)); if (guard) { set('sword', X(1.15), Z(.5)); set('armL', X(-.5), Z(.2)); set('handL', X(-.7)); set('cape', X(.06)); } else set('tail', X(-1.05), Y(Math.sin(c.clock * 1.1) * .1 * (c.live ?? 1))); }
  if (c.talk) { const k = c.talk * Math.sin(c.clock * 9), g = c.talk * Math.sin(c.clock * 3.1); p.head = mul(p.head, X(k * .07)); p.armL = mul(p.armL || I, X(-.5 * c.talk + g * .25), Z(.15 * c.talk)); }
  // Attacks. While time is stopped t is 0, so everyone holds the first moment of it.
  if (c.act === 'slash') { const up = 1 - smooth(.5, .7, t), cut = smooth(.62, .8, t) * (1 - smooth(1.3, 1.9, t)); set('armR', X(lerp(-.55, -2.5, up) - cut * .9), Z(-.35 - cut * .5), Y(cut * 1.4)); set('handR', X(-.5 * (1 - cut))); set('sword', X(lerp(.55, -.5, up) + cut * 1.2)); set('chest', X(.05 + cut * .35 - up * .1), Y(up * .55 - cut * .8)); }
  if (c.act === 'guard') { set('armL', X(-1.25), Y(-.5)); set('handL', X(-.3), Y(-.15)); set('chest', X(.18), Y(-.1)); set('legR', X(-.6), Z(-.12)); set('shinR', X(.85)); set('legL', X(.35), Z(.12)); set('shinL', X(.5)); mv.hips = [0, -.12, 0]; }
  if (c.act === 'spark' || c.act === 'mend') { const k = c.act === 'spark' ? smooth(.3, .5, t) * (1 - smooth(1, 1.6, t)) : smooth(.7, 1.1, t) * (1 - smooth(1.7, 2.2, t)); set('armR', X(c.act === 'mend' ? lerp(-1.4, -2.6, k) : lerp(-1.1, -1.5, k)), Z(-.1)); set('handR', X(-.25)); set('staff', X(lerp(1.35, c.act === 'mend' ? 2.8 : .7, k))); set('armL', X(c.act === 'mend' ? lerp(-.8, -2.4, k) : -1.1), Z(.3)); }
  if (c.act === 'knife') { const back = 1 - smooth(.15, .3, t), th = smooth(.2, .34, t) * (1 - smooth(.9, 1.5, t)); set('armR', X(lerp(-.6, -2.7, back) - th * .8), Z(-.35)); set('handR', X(-.9 * back - .2)); set('chest', X(.05 + th * .4), Y(back * .5 - th * .5)); }
  if (c.act === 'dash') { const k = t < .85 ? 1 : 1 - smooth(.85, 1.3, t); set('chest', X(.7 * k)); set('head', X(-.5 * k)); set('armR', X(.9 * k), Z(-.5)); set('handR', X(-.3)); const s = Math.sin(t * 26) * (t > .2 && t < .85 ? 1 : .4); set('legR', X(-.5 - s)); set('legL', X(.4 + s)); set('shinR', X(.9)); set('shinL', X(.7)); mv.hips = [0, -.08 * k, 0]; }
  if (c.cheer) { const k = Math.abs(Math.sin(c.clock * 5)); p.armR = mul(X(-2.7), Z(-.2 + k * .2)); p.handR = X(-.2); mv.hips = [0, k * .08, 0]; if (guard) p.sword = X(0); }
  if (c.hurt) { p.chest = mul(p.chest, X(-.5 * c.hurt)); p.head = mul(p.head, X(-.4 * c.hurt)); }
  if (c.down) { const k = c.down; mv.hips = [0, -(old ? .4 : .36) * k * (id === 'wick' ? .75 : 1), 0]; p.legR = X(-1.5 * k); p.shinR = X(1.6 * k); p.legL = X(.15 * k); p.shinL = X(1.5 * k); p.chest = X(.5 * k); p.head = X(.45 * k); p.armR = mul(X(-.7 * k), Z(-.1)); p.armL = X(-.6 * k); }
  return [p, mv];
}
