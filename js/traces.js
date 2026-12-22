// What each game has left behind in the room. One file per game in js/traces/, listed here; README says how to add one.
// A trace is { id, parts, at, r, on, put, step }. All but `parts` and `put` may be left out:
//   parts  { name: { op | cut | add: mesh => { draw it } } }, uploaded once. Its textures are painted with def() in the same file.
//   on     m => is it here at all? `m` is what the game's own save remembers, from the `memory` its file exports.
//   put    c => puts it in the room for this frame, with c.put(part, [x, y, z], turn, size, how).
//   step   (c, dt) => for things with a life of their own, kept in c.s. Runs once a frame.
//   at, r  where a hand can point at it, and how near is near enough. `at` may be a function of c. Picking it turns to its channel.
import { m4, quat, TAU } from './math.js';
import { Mesh } from './mesh.js';
import * as racer from './traces/racer.js';
import * as letter from './traces/letter.js';
import * as cont from './traces/continue.js';
import * as serving from './traces/serving.js';
import * as landing from './traces/landing.js';
import * as comein from './traces/comein.js';
const GAMES = [racer, letter, cont, serving, landing, comein];

const KEEP = 'deadairRoom', load = () => { try { return JSON.parse(localStorage[KEEP] || '{}'); } catch { return {}; } };
export const saved = k => { try { return JSON.parse(localStorage[k] || '{}') || {}; } catch { return {}; } };
export const yaw = a => quat.axis(0, 1, 0, a), facing = (p, to) => Math.atan2(to[0] - p[0], to[2] - p[2]); // turns +z towards something
const ID = [0, 0, 0, 1];

export class Traces {
  constructor(upload) {
    this.v = load().v || 0; this.list = [];
    for (const g of GAMES) for (const t of g.traces) { const parts = {}; for (const n in t.parts) { const o = {}; for (const kind in t.parts[n]) { const q = new Mesh(); t.parts[n][kind](q); o[kind] = q; } parts[n] = upload(o); } this.list.push({ ...t, ch: g.channel, memory: g.memory, parts, s: {}, k: 0 }); }
    this.pool = Array.from({ length: 800 }, () => m4.create());
  }
  // You have sat down, or come back. The room rearranges itself between visits, never while you watch.
  visit(played) { const o = load(); o.v = this.v = (o.v || 0) + 1; if (played) (o.played ||= {})[played] = (o.played[played] || 0) + 1; try { localStorage[KEEP] = JSON.stringify(o); } catch {} const M = new Map(); for (const t of this.list) { if (!M.has(t.memory)) M.set(t.memory, { ...t.memory(), played: o.played?.[t.ch] || 0 }); t.m = M.get(t.memory); t.here = !t.on || !!t.on(t.m); t.s = {}; t.k = 0; } this.born = null; }
  ctx(t, w) { const h = w.head, f = w.fwd ||= quat.rot(h.q, [0, 0, -1]); return { ...w, m: t.m, s: t.s, v: this.v, near: t === this.hover, away: p => { const d = p.map((v, i) => v - h.p[i]), l = Math.hypot(...d) || 1; return Math.acos(Math.max(-1, Math.min(1, (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / l))); } }; }
  // w: { t, head, cam, xr }. `cam` when it is the camera in the corner that is looking. Returns { snow, moon, clock }: what a trace has taken over from the room.
  tick(w, dt) { this.born ??= w.t; w.age = w.t - this.born; w.wide = w.xr ? 1.15 : .9; for (const t of this.list) if (t.here) { t.k = Math.max(0, t.k - dt * 1.4); t.step?.(this.ctx(t, w), dt); } }
  place(w, draw) {
    let n = w.cam ? 400 : 0; const took = {}; w.age = w.t - (this.born ?? w.t); w.wide = w.xr ? 1.15 : .9;
    for (const t of this.list) if (t.here) { const c = this.ctx(t, w), b = 1 + (c.near ? .5 : 0) + t.k * 1.6; c.took = took; c.put = (part, p, q = ID, k = 1, o = {}) => { const g = t.parts[part]; if (!g) throw Error(t.id + ' has no part ' + part); draw(g, m4.fromQP(this.pool[n++ % 800], typeof q === 'number' ? yaw(q) : q, p, k), b === 1 ? o : { ...o, tint: (o.tint || [1, 1, 1]).map(v => v * b), glow: (o.glow ?? 1) * Math.min(b, 1.5) }); }; t.put(c); } return took;
  }
  // The trace a ray passes closest to, if any.
  find(o, d, w) { let best = null, bd = 1; const l = Math.hypot(...d); for (const t of this.list) { if (!t.here || !t.at) continue; const p = typeof t.at === 'function' ? t.at(this.ctx(t, w)) : t.at; if (!p) continue; const e = p.map((v, i) => v - o[i]), s = (e[0] * d[0] + e[1] * d[1] + e[2] * d[2]) / l; if (s <= 0) continue; const q = Math.sqrt(Math.max(0, e[0] ** 2 + e[1] ** 2 + e[2] ** 2 - s * s)) / t.r; if (q < bd) bd = q, best = t; } return best; }
}
export const ball = (q, x, y, z, r, o = {}) => { const n = o.n || 5, P = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU / 2; P.push([x, y + Math.cos(a) * r * (o.tall || 1), z, Math.max(.001, Math.sin(a) * r)]); } q.tube(P, o.sides || 8, { rep: o.rep || r * 2, around: 2 }); };
