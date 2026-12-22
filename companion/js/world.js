// The rules. One class runs the real yard and also every yard the companion imagines, so when it is wrong about
// what will happen it is because it was wrong about the world, not because it plays by other rules.
// No drawing, no sound, no clock of its own. Distances in metres, times in seconds, yaw 0 looks along -z.
import { HOME } from './ground.js';
export const WALK = 2.3, RUN = 3.5, REACH = 1.45, HP = 5, HOMER = 2.3, WIND = .75, THROW = 11, GET = .95;
// What the two breeds are really like. The companion is not told: it starts from GUESS and finds out.
export const TRUE = { ear: { hear: 1.8, sight: 6 }, eye: { hear: .6, sight: 13 } }, GUESS = { ear: { hear: 1, sight: 9 }, eye: { hear: 1, sight: 9 } };
export const turnTo = (a, b, m) => { let d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + (d > m ? m : d < -m ? -m : d); };
export const yawTo = (o, x, z) => Math.atan2(o.x - x, o.z - z);
export const facing = (o, x, z) => { const l = Math.hypot(x - o.x, z - o.z) || 1; return (-Math.sin(o.yaw) * (x - o.x) - Math.cos(o.yaw) * (z - o.z)) / l; };
const body = (id, x, z) => ({ id, x, z, yaw: 0, hp: HP, dry: .25, down: 0, up: 0, cell: null, bag: { water: 0, cloth: 0, stone: 1 }, busy: 0, on: null, cool: 0, step: 0, hurt: 0, v: 0 });
const copyBody = b => ({ ...b, bag: { ...b.bag } });

export class World {
  static start(L) {
    const w = new World(); w.G = L.G; w.kinds = TRUE; w.t = 0; w.home = 0; w.real = true; w.P = body('P', HOME[0] - .8, HOME[1]); w.C = body('C', HOME[0] + .9, HOME[1] - .3); w.items = L.items.map(i => ({ ...i })); w.need = w.items.filter(i => i.kind === 'cell').length;
    w.foes = L.foes.map((f, i) => ({ id: i, kind: f.kind, x: f.way[0][0], z: f.way[0][1], yaw: 0, way: f.way, at: 1, mode: 'walk', aware: 0, who: null, tx: 0, tz: 0, t: 0, lost: 0, hits: 0, stand: 0 })); w.log = []; w.noise = []; return w;
  }
  // A copy to try things in. `kinds` is how the thinker believes the foes to be.
  copy(kinds) { const w = new World(); w.G = this.G; w.kinds = kinds; w.t = this.t; w.home = this.home; w.need = this.need; w.real = false; w.P = copyBody(this.P); w.C = copyBody(this.C); w.items = this.items.map(i => ({ ...i })); w.foes = this.foes.map(f => ({ ...f })); w.log = []; w.noise = []; return w; }
  say(e, o) { this.log.push({ e, t: this.t, ...o }); }
  sound(x, z, r, by) { this.noise.push({ x, z, r, by }); }
  get over() { return this.home >= this.need ? 'won' : this.P.down && this.C.down ? 'lost' : null; }

  // cmd: { vx, vz, yaw, do, id, x, z }. do: strike, open, throw, drink, bind, give, lift, drop, call. give carries a kind.
  step(dt, p, c) {
    this.t += dt; this.noise.length = 0; this.log.length = 0; this.person(this.P, p, dt); this.person(this.C, c, dt); for (const f of this.foes) this.foe(f, dt);
  }
  person(a, m, dt) {
    a.hurt = Math.max(0, a.hurt - dt); a.cool = Math.max(0, a.cool - dt); if (a.down) { a.v = 0; return; } const other = a === this.P ? this.C : this.P;
    a.dry += dt / 170; if (a.dry >= 1) { a.dry = 1; a.parch = (a.parch || 0) + dt; if (a.parch > 9) { a.parch = 0; this.harm(a, null); } if (a.down) return; } else a.parch = 0;
    let vx = m.vx || 0, vz = m.vz || 0; const top = a.cell !== null ? .8 : 1; if (m.do === 'open' || m.do === 'bind' || m.do === 'lift') vx = vz = 0; const ox = a.x, oz = a.z; if (m.at) { a.x = m.at[0]; a.z = m.at[1]; a.v = Math.hypot(vx, vz); } else { if (vx || vz) this.G.slide(a, vx * dt * top, vz * dt * top); a.v = Math.hypot(a.x - ox, a.z - oz) / dt; } if (m.yaw !== undefined) a.yaw = m.yaw;
    if (a.v > 2.7) { a.step += dt; if (a.step > .5) { a.step = 0; this.sound(a.x, a.z, 5, a.id); } } else if (a.v > .5) { a.step += dt; if (a.step > .5) { a.step = 0; this.sound(a.x, a.z, 1.8, a.id); } }
    // Loose things come to hand as you pass; boxes have to be opened, which takes a moment and creaks.
    for (const i of this.items) { if (i.gone || i.by || i.box || m.skip?.(i.id)) continue; if (Math.hypot(i.x - a.x, i.z - a.z) > GET || (i.t && this.t < i.t)) continue; if (i.kind === 'cell') { if (a.cell !== null) continue; a.cell = i.id; i.by = a.id; } else { i.gone = true; a.bag[i.kind]++; } this.say('got', { who: a.id, kind: i.kind, id: i.id }); }
    if (a.cell !== null) { const i = this.items[a.cell]; i.x = a.x; i.z = a.z; if (Math.hypot(a.x - HOME[0], a.z - HOME[1]) < HOMER) { i.gone = true; i.by = null; a.cell = null; this.home++; this.say('home', { who: a.id, id: i.id }); } }
    if (m.do !== a.on && a.busy) { a.busy = 0; } a.on = m.do || null;
    switch (m.do) {
      case 'open': { const i = this.items[m.id]; if (!i || !i.box || i.gone || Math.hypot(i.x - a.x, i.z - a.z) > 1.3) break; if (!a.busy) this.sound(a.x, a.z, 3.5, a.id); a.busy += dt; if (a.busy >= 1.2) { a.busy = 0; i.box = false; if (i.kind === 'empty' || i.kind === '?') i.gone = true; this.say('open', { who: a.id, kind: i.kind, id: i.id }); } break; }
      case 'strike': if (!a.cool) { a.cool = .8; this.strike(a, m.id); } break;
      case 'throw': if (!a.cool && a.bag.stone > 0) { a.cool = .8; a.bag.stone--; this.sound(m.x, m.z, 9, a.id); this.say('land', { who: a.id, x: m.x, z: m.z }); } break;
      case 'call': if (!a.cool) { a.cool = 1.2; this.sound(a.x, a.z, 8, a.id); this.say('call', { who: a.id }); } break;
      case 'drink': if (a.bag.water > 0 && !a.cool) { a.cool = .8; a.bag.water--; a.dry = Math.max(0, a.dry - .6); this.say('drink', { who: a.id }); } break;
      case 'bind': { const b = m.id === other.id ? other : a; if (!a.bag.cloth || b.down || b.hp >= HP || (b !== a && Math.hypot(b.x - a.x, b.z - a.z) > REACH + .3)) break; a.busy += dt; if (a.busy >= 1.5) { a.busy = 0; a.bag.cloth--; b.hp = Math.min(HP, b.hp + 2); this.say('bind', { who: a.id, to: b.id }); } break; }
      case 'give': if (!a.cool && a.bag[m.kind] > 0 && !other.down && Math.hypot(other.x - a.x, other.z - a.z) < REACH + .4) { a.cool = .8; a.bag[m.kind]--; other.bag[m.kind]++; this.say('give', { who: a.id, kind: m.kind }); } break;
      case 'lift': if (other.down && Math.hypot(other.x - a.x, other.z - a.z) < REACH + .2) { a.busy += dt; if (a.busy >= 2) { a.busy = 0; other.down = 0; other.hp = 2; this.say('lift', { who: a.id }); } } break;
      case 'drop': if (a.cell !== null) { const i = this.items[a.cell]; i.by = null; i.t = this.t + 1.5; a.cell = null; this.say('drop', { who: a.id }); } break;
    }
  }
  // Blows only count on the back. That one rule is why two are better than one.
  strike(a, id) {
    let f = null, best = REACH + .15; for (const g of this.foes) { if (g.mode === 'out' || (id !== undefined && g.id !== id)) continue; const d = Math.hypot(g.x - a.x, g.z - a.z); if (d < best && (facing(a, g.x, g.z) > .3 || d < .6)) { best = d; f = g; } } if (!f) { this.say('miss', { who: a.id }); return; }
    if (facing(f, a.x, a.z) > .15) { this.sound(f.x, f.z, 7, a.id); f.aware = 1; if (f.mode !== 'wind' && f.mode !== 'rest') { f.mode = 'chase'; f.who = a.id; f.lost = 0; } this.say('clang', { who: a.id, id: f.id }); return; }
    const quiet = f.mode === 'walk' || f.mode === 'look'; f.hits += quiet ? 2 : 1; if (f.hits >= 2) { f.mode = 'out'; this.sound(f.x, f.z, 2, a.id); this.say('out', { who: a.id, id: f.id, quiet }); } else { f.mode = 'rest'; f.t = .55; f.who = a.id; f.lost = 0; this.sound(f.x, f.z, 5, a.id); this.say('hit', { who: a.id, id: f.id }); }
  }
  harm(a, f) { a.hp--; a.hurt = 1; a.busy = 0; this.say('hurt', { who: a.id, id: f?.id }); if (a.hp <= 0) { a.hp = 0; a.down = 1; if (a.cell !== null) { const i = this.items[a.cell]; i.by = null; a.cell = null; } this.say('down', { who: a.id }); } }
  foe(f, dt) {
    if (f.mode === 'out') return; const K = this.kinds[f.kind], G = this.G; let seen = null, sd = 1e9;
    for (const a of [this.P, this.C]) { if (a.down) continue; const d = Math.hypot(a.x - f.x, a.z - f.z); if (d > K.sight || (d > 1.5 && facing(f, a.x, a.z) < .62) || !G.see(f.x, f.z, a.x, a.z)) continue; const k = f.who === a.id && f.mode === 'chase' ? d - 2 : d; if (k < sd) { sd = k; seen = a; } }
    const go = (x, z, v) => { const [u, w] = G.way(f.x, f.z, x, z); f.yaw = turnTo(f.yaw, Math.atan2(-u, -w), 2.6 * dt); if (Math.cos(f.yaw - Math.atan2(-u, -w)) > .5) G.slide(f, u * v * dt, w * v * dt); };
    if (f.mode === 'wind') { f.t -= dt; G.slide(f, -Math.sin(f.yaw) * 1.3 * dt, -Math.cos(f.yaw) * 1.3 * dt); if (f.t <= 0) { const a = this[f.who]; f.mode = 'rest'; f.t = .95; if (a && !a.down && Math.hypot(a.x - f.x, a.z - f.z) < 1.65 && facing(f, a.x, a.z) > .5) this.harm(a, f); else this.say('swing', { id: f.id }); } return; }
    if (f.mode === 'rest') { f.t -= dt; const a = this[f.who]; if (a) f.yaw = turnTo(f.yaw, yawTo(f, a.x, a.z), 1.3 * dt); if (f.t <= 0) { f.mode = 'chase'; f.lost = 0; if (a?.down) { f.mode = 'look'; f.t = 2; f.tx = f.x; f.tz = f.z; } } return; }
    // A noise turns its head. It walks over to look, and only what it sees makes it run.
    if (f.mode !== 'chase') for (const n of this.noise) { const d = Math.hypot(n.x - f.x, n.z - f.z); if (d < n.r * K.hear) { if (f.mode === 'walk') this.say('heard', { id: f.id, d, r: n.r, by: n.by }); f.mode = 'look'; f.tx = n.x; f.tz = n.z; f.t = 3.2; f.by = n.by; } }
    if (seen) { f.aware = Math.min(1, f.aware + dt / (.25 + .9 * Math.max(0, sd) / K.sight)); if (f.aware >= 1) { if (f.mode !== 'chase') this.say('spot', { id: f.id, who: seen.id, d: Math.hypot(seen.x - f.x, seen.z - f.z) }); f.mode = 'chase'; f.who = seen.id; f.lost = 0; f.tx = seen.x; f.tz = seen.z; } } else f.aware = Math.max(f.mode === 'chase' ? 1 : 0, f.aware - dt * .5);
    if (f.mode === 'chase') {
      const a = this[f.who]; if (!a || a.down) { f.mode = 'look'; f.t = 2; f.aware = 0; return; } if (seen !== a) { f.lost += dt; if (f.lost < .8) { f.tx = a.x; f.tz = a.z; } if (f.lost > 4) { f.mode = 'look'; f.t = 3; f.aware = .3; this.say('lost', { id: f.id }); return; } }
      const d = Math.hypot(a.x - f.x, a.z - f.z); if (seen === a && d < 1.35 && facing(f, a.x, a.z) > .7) { f.mode = 'wind'; f.t = WIND; this.say('wind', { id: f.id, who: a.id }); return; } if (Math.hypot(f.tx - f.x, f.tz - f.z) > .5) go(f.tx, f.tz, d < 1.2 ? .6 : 2.9); else f.yaw += dt * 1.5;
    } else if (f.mode === 'look') { const d = Math.hypot(f.tx - f.x, f.tz - f.z); if (d > 1) go(f.tx, f.tz, 1.7); else { f.t -= dt; f.yaw += Math.sin(f.t * 2.2) * dt * 1.6; if (f.t <= 0) { f.mode = 'walk'; f.aware = 0; } } }
    else { const [x, z] = f.way[f.at]; if (f.stand > 0) { f.stand -= dt; return; } if (Math.hypot(x - f.x, z - f.z) > .7) go(x, z, 1.15); else { f.at = (f.at + 1) % f.way.length; f.stand = 1.2; } }
  }
}
