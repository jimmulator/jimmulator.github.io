// Reading you. A running guess at what you are after, made only from what a person beside you could see: which way
// you walk, what you look at, and what you have gone for before. It is never told what you will do.
import { cell, HOME, N } from './ground.js';
export const blank = () => ({ habit: {}, strike: [1, 1], });
export class Reading {
  constructor(memory) { this.m = memory; this.w = new Map(); this.list = []; this.t = 0; this.last = null; }
  reset() { this.w.clear(); this.list = []; this.last = null; }
  mood(p) { return p.dry > .6 ? 'dry' : p.hp < 3 ? 'hurt' : 'well'; }
  // How often you go for this sort of thing when you feel like this.
  habit(kind, mood) { const h = this.m.habit[mood] || {}; let n = 4; for (const k in h) n += h[k]; return ((h[kind] || 0) + .8) / n; }
  chose(kind, mood) { const h = this.m.habit[mood] ||= {}; h[kind] = (h[kind] || 0) + 1; let n = 0; for (const k in h) n += h[k]; if (n > 40) for (const k in h) h[k] *= .7; }
  goals(b) { // everything the companion knows about that you might be after
    const out = []; for (const i of b.items) if (!i.gone && !i.by) out.push({ key: 'i' + i.id, kind: 'item', what: i.box ? 'box' : i.kind, id: i.id, x: i.x, z: i.z }); for (const f of b.foes) if (f.mode !== 'out') out.push({ key: 'f' + f.id, kind: 'foe', what: 'foe', id: f.id, x: f.x, z: f.z });
    out.push({ key: 'home', kind: 'home', what: 'home', x: HOME[0], z: HOME[1] }, { key: 'you', kind: 'you', what: 'me', x: b.C.x, z: b.C.z }, { key: 'still', kind: 'still', what: 'nothing' });
    const L = this.last; if (L && L.v > .5) { let x = b.P.x, z = b.P.z, r = 0; while (r < 12 && b.G.fits(x + L.dx, z + L.dz)) { x += L.dx; z += L.dz; r++; } if (r > 2) out.push({ key: 'look', kind: 'look', what: 'around', x, z }); } return out;
  }
  tick(dt, b, look) { // look: unit [x, z] of where your head points
    this.t += dt; if (this.t < .1) return; const T = this.t, p = b.P; this.t = 0; const L = this.last || { x: p.x, z: p.z, v: 0, dx: 0, dz: 0 }, mx = p.x - L.x, mz = p.z - L.z, go = Math.hypot(mx, mz), v = L.v + (go / T - L.v) * .35; if (go > 3) { this.last = { x: p.x, z: p.z, v: 0, dx: 0, dz: 0 }; return; }
    this.last = { x: p.x, z: p.z, v, dx: go > .02 ? mx / go : L.dx, dz: go > .02 ? mz / go : L.dz }; const G = b.G, from = cell(L.x, L.z), mood = this.mood(p), list = this.goals(b), next = new Map(); let top = -1e9;
    for (const g of list) {
      // Every tenth of a second the old guess fades a little toward habit, then walking and looking push it.
      const d = g.x === undefined ? 0 : G.dist(p.x, p.z, g.x, g.z), prior = Math.log(this.habit(g.what, mood)) * .8 - d * .045 + (g.kind === 'home' ? p.cell !== null ? 3 : -2.2 : 0) + (g.kind === 'you' ? b.C.down ? 2.5 : -1 : 0) + (g.what === 'cell' && p.cell !== null ? -3 : 0) + (g.kind === 'look' ? -1 : 0); let e = this.w.get(g.key) ?? prior; e += (prior - e) * .035;
      if (g.kind === 'still') e += v < .3 ? .16 : -.45; else if (v > .5) { const [a, c] = G.way(L.x, L.z, g.x, g.z), k = a * this.last.dx + c * this.last.dz; e += g.kind === 'look' ? .02 : d < 1 ? 0 : (k - .55) * .42; } else if (d > 1.5) e -= .05;
      if (look && g.x !== undefined && g.kind !== 'look' && d < 22) { const dx = g.x - p.x, dz = g.z - p.z, l = Math.hypot(dx, dz) || 1, k = (dx * look[0] + dz * look[1]) / l; if (k > .966 && G.see(p.x, p.z, g.x, g.z)) e += .07; else if (k < .3) e -= .03; } next.set(g.key, e); g.e = e; if (e > top) top = e;
    }
    let sum = 0; for (const g of list) { if (g.e < top - 7) { g.e = top - 7; } next.set(g.key, g.e - top); g.p = Math.exp(g.e - top); sum += g.p; } for (const g of list) g.p /= sum; this.w = next; this.list = list.sort((a, b) => b.p - a.p);
  }
  get top() { return this.list[0] || { key: 'still', kind: 'still', what: 'nothing', p: 1 }; }
}
