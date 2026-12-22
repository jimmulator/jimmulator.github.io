// The rules of a fight and of helping each other. One class runs the real thing and also everything the companion imagines, so when it is wrong about
// what will happen it is because it was wrong about the world, not because it plays by other rules.
// No drawing, no sound, no clock of its own. Distances in metres, times in seconds, yaw 0 looks along -z.
import { HOME } from './ground.js';
export const WALK = 3.4, RUN = 6.2, LOUD = 4.7, REACH = 1.45, HP = 5, HOMER = 2.3, THROW = 11, GET = .95, SLOTS = 20;
// ear: the pale hunters, blind or nearly, who live by sound. eye: the caretakers, who let you be until you take or break something.
// What the two are really like. The companion is not told: it starts from GUESS and finds out.
// How each one comes at you: how fast, how near before it winds up, how long that takes, how far it lunges and how far it reaches.
// wind is the whole of a blow: it gathers itself, turning with you, and for the last `dash` seconds it comes, straight, at `leap` metres a second. So step aside, not back.
// firm: once staggered, how long before it can be again. need: how much it takes. far: a caretaker's third way, a bolt down the line its eye has drawn.
export const WAY = { ear: { run: 7.6, look: 3.6, from: 4.1, wind: .8, dash: .3, leap: 16, reach: 1.15, turn: 5, rest: .8, harm: 1, need: 3, firm: 1.6, keen: 6 }, eye: { run: 4.3, look: 2.2, from: 2.3, wind: .95, dash: .22, leap: 6, reach: 2.05, turn: 3, rest: .9, harm: 2, need: 3.5, firm: 2.4, keen: 7, far: [4.5, 16], aim: 1.25, load: 3.2 } };
export const need = f => f.big ? 6 : WAY[f.kind].need, STARE = 4;
export const TRUE = { ear: { hear: 2.5, sight: 5 }, eye: { hear: .8, sight: 15 } }, GUESS = { ear: { hear: 1, sight: 8 }, eye: { hear: 1, sight: 9 } };
export const turnTo = (a, b, m) => { let d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + (d > m ? m : d < -m ? -m : d); };
export const yawTo = (o, x, z) => Math.atan2(o.x - x, o.z - z);
export const facing = (o, x, z) => { const l = Math.hypot(x - o.x, z - o.z) || 1; return (-Math.sin(o.yaw) * (x - o.x) - Math.cos(o.yaw) * (z - o.z)) / l; };
const body = (id, x, z) => ({ id, x, z, yaw: 0, hp: HP, dry: .25, down: 0, up: 0, cell: null, bag: { water: 0, cloth: 0, stone: 1, scrap: 0 }, max: HP, quiet: 1, arms: { reach: 1.45, hit: 1, plate: 0, stun: 0 }, busy: 0, on: null, cool: 0, step: 0, hurt: 0, v: 0 });
const copyBody = b => ({ ...b, bag: { ...b.bag } });

export class World {
  static start(G) { const w = new World(); w.G = G; w.kinds = TRUE; w.t = 0; w.home = 0; w.need = 1e9; w.hush = 0; w.real = true; w.P = body('P', 0, 0); w.C = body('C', 0, 0); w.C.down = 1; w.items = Array.from({ length: SLOTS }, (_, id) => ({ id, kind: 'stone', box: false, x: 0, z: 0, by: null, gone: true, t: 0 })); w.foes = []; w.bolts = []; w.log = []; w.noise = []; return w; }
  // A copy to try things in. `kinds` is how the thinker believes the foes to be.
  copy(kinds) { const w = new World(); w.G = this.G; w.kinds = kinds; w.t = this.t; w.home = this.home; w.need = this.need; w.hush = this.hush; w.real = false; w.P = copyBody(this.P); w.C = copyBody(this.C); w.items = this.items.map(i => ({ ...i })); w.foes = this.foes.map(f => ({ ...f })); w.bolts = (this.bolts || []).map(b => ({ ...b })); w.log = []; w.noise = []; return w; }
  say(e, o) { this.log.push({ e, t: this.t, ...o }); }
  sound(x, z, r, by) { this.noise.push({ x, z, r, by }); }
  get over() { return null; }

  // cmd: { vx, vz, yaw, do, id, x, z }. do: strike, open, throw, drink, bind, give, lift, drop, call. give carries a kind.
  step(dt, p, c) {
    this.t += dt; this.hush = Math.max(0, this.hush - dt); this.log.length = 0; this.person(this.P, p, dt); this.person(this.C, c, dt); for (const f of this.foes) this.foe(f, dt); if (this.bolts.length) this.fly(dt); this.noise.length = 0;
  }
  person(a, m, dt) {
    a.hurt = Math.max(0, a.hurt - dt); a.cool = Math.max(0, a.cool - dt); if (a.down) { a.v = 0; return; } const other = a === this.P ? this.C : this.P;
    a.dry = Math.min(1, a.dry + dt / 1100); // thirst slows you down; it does not kill you
    let vx = m.vx || 0, vz = m.vz || 0; const top = a.cell !== null ? .8 : 1; if (m.do === 'open' || m.do === 'bind' || m.do === 'lift') vx = vz = 0; const ox = a.x, oz = a.z; if (m.at) { a.x = m.at[0]; a.z = m.at[1]; a.v = Math.hypot(vx, vz); } else { if (vx || vz) this.G.slide(a, vx * dt * top, vz * dt * top); a.v = Math.hypot(a.x - ox, a.z - oz) / dt; } if (m.yaw !== undefined) a.yaw = m.yaw;
    if (a.v > LOUD) { a.step += dt; if (a.step > .4) { a.step = 0; this.sound(a.x, a.z, 6 * a.quiet, a.id); } } else if (a.v > .5) { a.step += dt; if (a.step > .5) { a.step = 0; this.sound(a.x, a.z, 1.8 * a.quiet, a.id); } }
    // Loose things come to hand as you pass; boxes have to be opened, which takes a moment and creaks.
    for (const i of this.items) { if (i.gone || i.by || i.box || m.skip?.(i.id)) continue; if (Math.hypot(i.x - a.x, i.z - a.z) > GET || (i.t && this.t < i.t)) continue; if (i.kind === 'cell') { if (a.cell !== null) continue; a.cell = i.id; i.by = a.id; } else { i.gone = true; a.bag[i.kind]++; } this.say('got', { who: a.id, kind: i.kind, id: i.id }); }
    if (a.cell !== null) { const i = this.items[a.cell]; i.x = a.x; i.z = a.z; if (Math.hypot(a.x - HOME[0], a.z - HOME[1]) < HOMER) { i.gone = true; i.by = null; a.cell = null; this.home++; a.fed = true; this.say('home', { who: a.id, id: i.id }); } }
    if (m.do !== a.on && a.busy) { a.busy = 0; } a.on = m.do || null;
    switch (m.do) {
      case 'open': { const i = this.items[m.id]; if (!i || !i.box || i.gone || Math.hypot(i.x - a.x, i.z - a.z) > 1.3) break; if (!a.busy) this.sound(a.x, a.z, 3.5, a.id); a.busy += dt; if (a.busy >= 1.2) { a.busy = 0; i.box = false; if (i.kind === 'empty' || i.kind === '?') i.gone = true; this.say('open', { who: a.id, kind: i.kind, id: i.id }); } break; }
      case 'strike': if (!a.cool) { a.cool = .8; this.strike(a, m.id, m.part); } break;
      case 'throw': if (!a.cool && a.bag.stone > 0) { a.cool = .8; a.bag.stone--; this.sound(m.x, m.z, 9, a.id); this.say('land', { who: a.id, x: m.x, z: m.z }); } break;
      case 'call': if (!a.cool) { a.cool = 1.2; this.sound(a.x, a.z, 8, a.id); this.say('call', { who: a.id }); } break;
      case 'drink': if (a.bag.water > 0 && !a.cool) { a.cool = .8; a.bag.water--; a.dry = Math.max(0, a.dry - .6); this.say('drink', { who: a.id }); } break;
      case 'bind': { const b = m.id === other.id ? other : a; if (!a.bag.cloth || b.down || b.hp >= b.max || (b !== a && Math.hypot(b.x - a.x, b.z - a.z) > REACH + .3)) break; a.busy += dt; if (a.busy >= 1.5) { a.busy = 0; a.bag.cloth--; b.hp = Math.min(b.max, b.hp + 2); this.say('bind', { who: a.id, to: b.id }); } break; }
      case 'give': if (!a.cool && a.bag[m.kind] > 0 && !other.down && Math.hypot(other.x - a.x, other.z - a.z) < REACH + .4) { a.cool = .8; a.bag[m.kind]--; other.bag[m.kind]++; this.say('give', { who: a.id, kind: m.kind }); } break;
      case 'lift': if (other.down && Math.hypot(other.x - a.x, other.z - a.z) < REACH + .2) { a.busy += dt; if (a.busy >= 2) { a.busy = 0; other.down = 0; other.hp = 2; this.say('lift', { who: a.id }); } } break;
      case 'drop': if (a.cell !== null) { const i = this.items[a.cell]; i.by = null; i.t = this.t + 1.5; a.cell = null; this.say('drop', { who: a.id }); } break;
    }
  }
  // What a caretaker's eye throws. It is slow enough to step out of, and a pillar stops it.
  fly(dt) { for (const b of this.bolts) { const n = Math.ceil(b.v * dt / .4); for (let i = 0; i < n && !b.end; i++) { const x = b.x + b.dx * b.v * dt / n, z = b.z + b.dz * b.v * dt / n; b.t += dt / n; if (b.t > 1.6 || !this.G.see(b.x, b.z, x, z)) { b.end = true; this.say('fizz', { x, y: b.y, z }); break; } b.x = x; b.z = z; for (const a of [this.P, this.C]) if (!a.down && Math.hypot(a.x - x, a.z - z) < .5) { b.end = true; this.harm(a, { id: b.by }); break; } } } this.bolts = this.bolts.filter(b => !b.end); }
  // A front like a wall and a lit seam down the back. That is why two are better than one, and why it matters where you hit.
  // part: seam, plate, head, arm, leg. Left out, it is whatever that side of it offers.
  strike(a, id, part, reach = a.arms.reach, arms = a.arms, free) {
    let f = null, best = reach + .15; for (const g of this.foes) { if (g.mode === 'out' || (id !== undefined && g.id !== id)) continue; const d = Math.hypot(g.x - a.x, g.z - a.z); if (d < best && (free || facing(a, g.x, g.z) > .3 || d < .6)) { best = d; f = g; } } if (!f) { this.say('miss', { who: a.id }); return null; }
    const front = facing(f, a.x, a.z) > .15; if (!part || (part === 'seam' && front) || (part === 'plate' && !front)) part = front ? 'plate' : 'seam'; f.calm = false; const quiet = f.mode === 'walk' || f.mode === 'look' || f.mode === 'still', wake = () => { f.aware = 1; if (f.mode !== 'wind' && f.mode !== 'rest') { f.mode = 'chase'; f.who = a.id; f.lost = 0; } };
    const reel = t => { f.who = a.id; f.lost = 0; if (f.firm > 0 && !arms.stun) { if (f.mode !== 'wind' && f.mode !== 'rest') f.mode = 'chase'; return; } f.mode = 'rest'; f.far = 0; f.t = Math.max(t, arms.stun || 0); f.firm = f.t + WAY[f.kind].firm; }; if (arms.stun) { f.far = 0; f.mode = 'rest'; f.t = Math.max(f.t, arms.stun); f.who = a.id; }
    if (part === 'plate' && f.plate > 0) { f.plate -= arms.plate; this.sound(f.x, f.z, 7, a.id); wake(); this.say(f.plate <= 0 ? 'crack' : 'clang', { who: a.id, id: f.id, part }); return f; }
    // A blow to a limb does its own harm and counts a little towards the end as well.
    const some = k => { f.hits += k * arms.hit; if (f.hits < need(f)) return false; f.mode = 'out'; this.sound(f.x, f.z, 2, a.id); this.say('out', { who: a.id, id: f.id, quiet, part }); return true; };
    if (part === 'head') { f.dull = 1; if (some(.7)) return f; reel(1.2); this.sound(f.x, f.z, 5, a.id); this.say('dull', { who: a.id, id: f.id, part }); return f; }
    if (part === 'arm') { f.slack = 9; if (some(.35)) return f; if (f.mode === 'wind') { f.mode = 'rest'; f.far = 0; f.t = 1.2; } wake(); this.sound(f.x, f.z, 5, a.id); this.say('slack', { who: a.id, id: f.id, part }); return f; } if (part === 'leg') { f.lame = 1; if (some(.4)) return f; wake(); this.sound(f.x, f.z, 5, a.id); this.say('lame', { who: a.id, id: f.id, part }); return f; }
    f.hits += (quiet && !front ? f.kind === 'ear' && !f.big ? 9 : 2 : 1) * arms.hit * (front && f.kind === 'eye' ? .5 : 1); if (f.hits >= need(f)) { f.mode = 'out'; this.sound(f.x, f.z, 2, a.id); this.say('out', { who: a.id, id: f.id, quiet, part }); } else { reel(.6); this.sound(f.x, f.z, 5, a.id); this.say('hit', { who: a.id, id: f.id, part }); } return f;
  }
  harm(a, f, n = 1) { if (a.hurt > .6) return; a.hp -= n; a.hurt = 1; a.busy = 0; this.say('hurt', { who: a.id, id: f?.id }); if (a.hp <= 0) { a.hp = 0; a.down = 1; if (a.cell !== null) { const i = this.items[a.cell]; i.by = null; a.cell = null; } this.say('down', { who: a.id }); } }
  foe(f, dt) {
    if (f.mode === 'out') return; const K = f.dull ? { hear: f.kind === 'ear' ? .15 : this.kinds.eye.hear, sight: f.kind === 'eye' ? 2.5 : this.kinds.ear.sight } : this.kinds[f.kind], G = this.G, B = WAY[f.kind], V = f.lame ? .45 : 1; f.slack = Math.max(0, (f.slack || 0) - dt); f.firm = Math.max(0, (f.firm || 0) - dt); f.load = Math.max(0, (f.load || 0) - dt);
    // A calm caretaker will not have you standing about in front of it. It stops, turns and looks at you, and that is the warning.
    if (f.calm && this.real && f.mode === 'walk') { const a = this.P, d = Math.hypot(a.x - f.x, a.z - f.z), on = !a.down && d < 4.5 && (f.stare > .5 || d < 3.2 || facing(f, a.x, a.z) > .2) && G.see(f.x, f.z, a.x, a.z); f.stare = Math.max(0, Math.min(STARE, (f.stare || 0) + (on ? dt : -dt * 1.5))); if (f.stare > .6) { if (on) f.yaw = turnTo(f.yaw, yawTo(f, a.x, a.z), 2.4 * dt); if (!f.warned) { f.warned = 1; this.say('warn', { id: f.id }); } if (f.stare >= STARE) { f.calm = false; f.stare = 0; f.mode = 'chase'; f.who = 'P'; f.lost = 0; f.aware = 1; f.tx = a.x; f.tz = a.z; this.say('anger', { x: f.x, y: f.y, z: f.z }); } return; } f.warned = 0; }
    // A hunter on your heels follows your footsteps: running is heard at fifteen metres, walking at four, standing still not at all.
    // While the tower speaks everything stops, wherever it is, and turns to it.
    if (this.hush > 0 && f.mode !== 'wind' && f.mode !== 'rest') { f.yaw = turnTo(f.yaw, 0, 2 * dt); f.aware = 0; f.mode = 'still'; return; } if (f.mode === 'still') { f.mode = f.who && f.lost < 4 ? 'look' : 'walk'; f.t = 1.5; f.tx = f.x; f.tz = f.z; f.lost = 9; } let seen = null, sd = 1e9;
    if (!f.calm) for (const a of [this.P, this.C]) { if (a.down) continue; const d = Math.hypot(a.x - f.x, a.z - f.z), run = f.kind === 'ear' && f.mode === 'chase' ? (a.v > LOUD ? 6 : a.v > .5 ? 1.8 : 0) * a.quiet * K.hear : 0; if (d > Math.max(K.sight, run) || (d > 1.5 && d > run && facing(f, a.x, a.z) < .62) || !G.see(f.x, f.z, a.x, a.z)) continue; const k = f.who === a.id && f.mode === 'chase' ? d - 2 : d; if (k < sd) { sd = k; seen = a; } }
    const go = (x, z, v) => { const [u, w] = G.way(f.x, f.z, x, z); f.yaw = turnTo(f.yaw, Math.atan2(-u, -w), B.turn * dt); if (Math.cos(f.yaw - Math.atan2(-u, -w)) > .5) G.slide(f, u * v * V * dt, w * v * V * dt); };
    if (f.mode === 'wind') {
      f.t -= dt; const a = this[f.who], d = a ? Math.hypot(a.x - f.x, a.z - f.z) : 99, R = B.reach + (f.big ? .35 : 0), end = () => { f.mode = 'rest'; f.t = B.rest; f.far = 0; };
      if (f.far) { if (a && f.t > .3) f.yaw = turnTo(f.yaw, yawTo(f, a.x, a.z), 2.6 * dt); if (f.t <= 0) { const x = -Math.sin(f.yaw), z = -Math.cos(f.yaw); this.bolts.push({ x: f.x + x * .5, z: f.z + z * .5, y: (f.y || 0) + 1.35, dx: x, dz: z, v: 17, t: 0, by: f.id }); this.say('bolt', { id: f.id }); end(); f.t = .5; f.load = B.load; } return; }
      if (f.t > B.dash) { if (a) f.yaw = turnTo(f.yaw, yawTo(f, a.x, a.z), 3.4 * dt); if (f.kind === 'ear' && d > 2.8) G.slide(f, -Math.sin(f.yaw) * B.run * V * dt, -Math.cos(f.yaw) * B.run * V * dt); return; } // it gathers itself at a run if you are running
      if (d > .8) G.slide(f, -Math.sin(f.yaw) * B.leap * V * dt, -Math.cos(f.yaw) * B.leap * V * dt); const hit = a && !a.down && Math.hypot(a.x - f.x, a.z - f.z) < R && facing(f, a.x, a.z) > .4;
      if (hit && (f.kind === 'ear' || f.t <= 0)) { this.harm(a, f, f.big ? 2 : B.harm); end(); } else if (f.t <= 0) { this.say('swing', { id: f.id }); end(); } return;
    }
    if (f.mode === 'rest') { f.t -= dt; const a = this[f.who]; if (a) f.yaw = turnTo(f.yaw, yawTo(f, a.x, a.z), 1.3 * dt); if (f.t <= 0) { f.mode = 'chase'; f.lost = 0; if (a?.down) { f.mode = 'look'; f.t = 2; f.tx = f.x; f.tz = f.z; } } return; }
    // A noise turns its head. It walks over to look, and only what it sees makes it run.
    if (f.mode !== 'chase' && !f.calm) for (const n of this.noise) { const d = Math.hypot(n.x - f.x, n.z - f.z); if (d < n.r * K.hear) { if (f.mode === 'walk') this.say('heard', { id: f.id, d, r: n.r, by: n.by }); f.mode = 'look'; f.tx = n.x; f.tz = n.z; f.t = 3.2; f.by = n.by; } }
    if (seen && !f.calm) { f.aware = Math.min(1, f.aware + dt / (.25 + .9 * Math.max(0, sd) / K.sight)); if (f.aware >= 1) { if (f.mode !== 'chase') { this.say('spot', { id: f.id, who: seen.id, d: Math.hypot(seen.x - f.x, seen.z - f.z) }); if (f.kind === 'ear') for (const g of this.foes) if (g !== f && g.kind === 'ear' && ['walk', 'look'].includes(g.mode) && Math.hypot(g.x - f.x, g.z - f.z) < 18) Object.assign(g, { mode: 'chase', who: seen.id, lost: 0, aware: 1, tx: seen.x, tz: seen.z }); } f.mode = 'chase'; f.who = seen.id; f.lost = 0; f.tx = seen.x; f.tz = seen.z; } } else f.aware = Math.max(f.mode === 'chase' ? 1 : 0, f.aware - dt * .5);
    if (f.mode === 'chase') {
      const a = this[f.who]; if (!a || a.down) { f.mode = 'look'; f.t = 2; f.aware = 0; return; } if (seen !== a) { f.lost += dt; if (f.lost < .8) { f.tx = a.x; f.tz = a.z; } if (f.lost > B.keen) { f.mode = 'look'; f.t = 3; f.aware = .3; this.say('lost', { id: f.id }); return; } }
      const d = Math.hypot(a.x - f.x, a.z - f.z), other = g => g !== f && g.kind === 'ear' && g.who === f.who && g.mode !== 'out';
      if (seen === a && d < B.from) { f.yaw = turnTo(f.yaw, yawTo(f, a.x, a.z), B.turn * dt); if (!f.slack && facing(f, a.x, a.z) > .9 && !this.foes.some(g => other(g) && g.mode === 'wind' && g.t > .1)) { f.mode = 'wind'; f.far = 0; f.t = B.wind; this.say('wind', { id: f.id, who: a.id }); } else if (d > 1) { const s = f.id & 1 ? 1 : -1, v = 2.8 * V * dt; G.slide(f, Math.cos(f.yaw) * s * v, -Math.sin(f.yaw) * s * v); } return; } // they take turns, and the one waiting goes round
      if (B.far && seen === a && !f.load && !f.slack && !f.dull && d > B.far[0] && d < B.far[1]) { f.mode = 'wind'; f.far = 1; f.t = B.aim; this.say('aim', { id: f.id, who: a.id }); return; }
      if (seen === a && f.kind === 'ear' && d < 11 && a.v < LOUD && this.foes.some(other)) { const t = Math.atan2(f.x - a.x, f.z - a.z) + (f.id & 1 ? .9 : -.9), x = a.x + Math.sin(t) * 3.4, z = a.z + Math.cos(t) * 3.4; if (G.fits(x, z)) { go(x, z, B.run); return; } }
      if (Math.hypot(f.tx - f.x, f.tz - f.z) > .5) go(f.tx, f.tz, B.run); else f.yaw += dt * 1.5;
    } else if (f.mode === 'look') { const d = Math.hypot(f.tx - f.x, f.tz - f.z); if (d > 1) go(f.tx, f.tz, B.look); else { f.t -= dt; f.yaw += Math.sin(f.t * 2.2) * dt * 1.6; if (f.t <= 0) { f.mode = 'walk'; f.aware = 0; } } }
    else { const [x, z] = f.way[f.at]; if (f.stand > 0) { f.stand -= dt; return; } if (Math.hypot(x - f.x, z - f.z) > .7) go(x, z, 1.15); else { f.at = (f.at + 1) % f.way.length; f.stand = 1.2; } }
  }
}
