// Plays whole yards without pictures: a made-up player with a mind of its own, beside a companion that thinks, one that only follows, or nobody.
// The player never tells the companion what it is after. usage: node test/play.mjs [yards] [thinks|follows|alone|all] [player]
import { layout, HOME, cell } from '../js/ground.js'; import { World, HP, facing } from '../js/world.js'; import { yours, after } from '../js/acts.js'; import { Mind } from '../js/mind.js'; import { rng } from '../js/math.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Three ways to play. They see only what is in front of them, pick something, walk to it, and change their mind now and then.
export const PLAYERS = { careful: { strike: .1, foe: 0, nod: .9 }, bold: { strike: 1, foe: .5, nod: .9 }, magpie: { strike: .8, foe: .1, nod: .5, box: 2 } };
export class Bot {
  constructor(kind, seed) { this.k = PLAYERS[kind]; this.R = rng(seed + 5); this.goal = { kind: 'still' }; this.t = 0; this.known = new Set(); this.seen = new Uint8Array(1296); }
  tick(dt, w, mind) {
    const p = w.P; this.t -= dt; for (const i of w.items) if (!i.gone && far(i, p) < 13 && facing(p, i.x, i.z) > .2 && w.G.see(p.x, p.z, i.x, i.z)) this.known.add(i.id); for (const m of mind?.marks || []) for (const i of w.items) if (Math.hypot(i.x - m.x, i.z - m.z) < .1) this.known.add(i.id);
    for (let i = 0; i < 6; i++) { const x = p.x + (this.R() - .5) * 16, z = p.z + (this.R() - .5) * 16; if (w.G.open(x, z) && w.G.see(p.x, p.z, x, z)) this.seen[cell(x, z)] = 1; }
    const g = this.goal, gone = (g.kind === 'item' && (w.items[g.id].gone || w.items[g.id].by)) || (g.kind === 'look' && Math.hypot(g.x - p.x, g.z - p.z) < 1.2) || (g.kind === 'foe' && w.foes[g.id].mode === 'out'); if (gone || this.t < 0) {
      this.t = 9 + this.R() * 10; const o = []; for (const i of this.known) { const q = w.items[i]; if (q.gone || q.by) continue; o.push([{ kind: 'item', id: i, x: q.x, z: q.z }, (q.box ? 2.5 * (this.k.box || 1) : q.kind === 'cell' ? 6 : 1.5) / (4 + w.G.dist(p.x, p.z, q.x, q.z))]); } for (const f of w.foes) if (f.mode !== 'out' && far(f, p) < 12 && w.G.see(p.x, p.z, f.x, f.z)) o.push([{ kind: 'foe', id: f.id }, this.k.foe * .5]); for (let i = 0; i < 12; i++) { const x = 1.5 + this.R() * 33, z = 1.5 + this.R() * 33; if (w.G.fits(x, z) && !this.seen[cell(x, z)] && w.G.field(cell(x, z))[cell(p.x, p.z)] < 40) { o.push([{ kind: 'look', x, z }, .16]); break; } }
      let r = this.R() * o.reduce((s, q) => s + q[1], 0); this.goal = { kind: 'still' }; for (const [q, v] of o) if ((r -= v) < 0) { this.goal = q; break; } if (this.goal.kind === 'still') this.t = 1;
    }
    const m = yours(w, this.goal, { strike: this.k.strike }); if (p.dry > .7 && p.bag.water) m.do = 'drink'; if (mind?.plan.kind === 'ask' && far(p, w.C) < 1.8 && p.bag.water && p.dry < .6) { m.do = 'give'; m.kind = 'water'; } return m;
  }
}
export function yard(seed, who, player, memory, o = {}) {
  const w = World.start(layout(seed)), bot = new Bot(player, seed), mind = who === 'thinks' || who === 'follows' ? new Mind(memory) : null; if (mind) { let n = 0; mind.now = () => n++ * .06; mind.budget = o.budget ?? .6; mind.begin(w); } if (who === 'alone') { w.C.down = 1; w.C.x = w.C.z = -50; }
  const s = { hurt: 0, hurtC: 0, downs: 0, outs: 0, t: 0, right: 0, reads: 0, kinds: {}, says: [], plans: 0, ms: 0, n: 0 }; let last = null, nodAt = 0; const dt = 1 / 30; let c = {};
  while (s.t < (o.limit || 420) && !w.over) {
    const p = bot.tick(dt, w, mind), look = [-Math.sin(w.P.yaw), -Math.cos(w.P.yaw)]; if (mind) { const g = {}; if (mind.phase === 'ask' && mind.pt > .8 && nodAt !== mind.plan) { nodAt = mind.plan; bot.R() < bot.k.nod ? g.yes = true : g.no = true; } const t0 = performance.now(); c = mind.tick(dt, w, look, g); s.ms += performance.now() - t0; s.n++; if (who === 'follows') { mind.plan = { kind: 'follow' }; mind.phase = 'do'; c = { ...c }; } if (mind.plan !== last) { last = mind.plan; s.kinds[last.kind] = (s.kinds[last.kind] || 0) + 1; s.plans++; } if (['item', 'foe'].includes(bot.goal.kind) && w.P.v > 1 && w.P.cell === null && !after(w, w.P)) { s.reads++; if (mind.read.top.key === (bot.goal.kind === 'item' ? 'i' : 'f') + bot.goal.id) s.right++; } }
    if (o.each) o.each(w, mind, bot, c); w.step(dt, p, c); if (who === 'alone') w.C.x = w.C.z = -50; s.t += dt; for (const e of w.log) { if (e.e === 'hurt') e.who === 'P' ? s.hurt++ : s.hurtC++; if (e.e === 'down') s.downs++; if (e.e === 'out') s.outs++; } if (w.P.down && who === 'alone') break;
  }
  s.home = w.home; s.over = w.over; if (mind) { mind.m.yards++; s.memory = mind.save(); s.says = mind.lines; s.mind = mind; } s.w = w; return s;
}

if (process.argv[1] === import.meta.filename) {
  const n = +process.argv[2] || 12, whos = !process.argv[3] || process.argv[3] === 'all' ? ['alone', 'follows', 'thinks'] : [process.argv[3]], ps = process.argv[4] ? [process.argv[4]] : Object.keys(PLAYERS);
  for (const pl of ps) for (const who of whos) { const a = { won: 0, home: 0, t: 0, hurt: 0, hurtC: 0, downs: 0, outs: 0, right: 0, reads: 0, ms: 0, n: 0 }, kinds = {}; let memory; for (let i = 1; i <= n; i++) { const s = yard(i, who, pl, memory); memory = s.memory; if (s.over === 'won') a.won++; for (const k in a) if (k in s) a[k] += s[k]; for (const k in s.kinds) kinds[k] = (kinds[k] || 0) + s.kinds[k]; } console.log(pl.padEnd(8), who.padEnd(8), `won ${a.won}/${n}`, `batteries ${(a.home / n).toFixed(2)}`, `time ${(a.t / n).toFixed(0)}s`, `you hurt ${(a.hurt / n).toFixed(2)}`, who === 'alone' ? '' : `it hurt ${(a.hurtC / n).toFixed(2)} downs ${(a.downs / n).toFixed(2)}`, `outs ${(a.outs / n).toFixed(2)}`, a.reads ? `reads you right ${(100 * a.right / a.reads).toFixed(0)}% ${(a.ms / a.n).toFixed(2)}ms/tick` : '', who === 'thinks' ? JSON.stringify(kinds) : ''); if (who === 'thinks') console.log('   ', JSON.stringify(memory.kinds), JSON.stringify(memory.nerve), JSON.stringify(memory.like)); }
}
