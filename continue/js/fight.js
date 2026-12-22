// The rules of a frozen fight, with nothing in here about drawing or sound.
// simulate() plays the next few seconds from exactly what is standing where. The lines you see while time is
// stopped are that simulation, and so is what happens when time runs, so a line can never be wrong.
import { clamp } from './math.js';

export const RESOLVE = 2.4, REGROUP = 1.03, HZ = 60, STEPS = Math.round(RESOLVE * HZ);
export const MEND = 1.8, TOUCHES = 3, SLIDE = .8, TURN = Math.PI / 2, SLAM = .78, HIGH = 1.95;
export const heading = yaw => [Math.sin(yaw), Math.cos(yaw)];           // yaw 0 looks along +z, towards the audience
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const LEFT = -Math.PI / 2;

export const ORDERS = {
  odile: [{ id: 'slash', name: 'Slash', note: 'Steps in and cuts wide. 2 damage.' }, { id: 'guard', name: 'Guard', note: 'Bounces back whatever hits her front.' }],
  bram: [{ id: 'spark', name: 'Spark', note: 'A slow bolt, straight ahead. 2 damage.' }, { id: 'mend', name: 'Mend', note: 'Heals 2 to friends inside the ring.' }],
  wick: [{ id: 'knife', name: 'Knife', note: 'A quick throw, straight ahead. 1 damage.' }, { id: 'dash', name: 'Dash', note: 'Runs through and cuts whoever is passed.' }],
};
const SHOT = { quill: { v: 4.6, dmg: 1, r: .1, y: 1.15 }, fire: { v: 2.4, dmg: 2, r: .24, y: 1.1 }, knife: { v: 7, dmg: 1, r: .08, y: 1.05 }, spark: { v: 5, dmg: 2, r: .16, y: 1.2 }, glint: { v: 3.4, dmg: 1, r: .14, y: 1.15 } };
const THROWS = { quill: 'quill', tallow: 'fire', glass: 'glint' };
export const shotInfo = SHOT;

// Where each fight happens. plan: what the enemies do each round, who each one goes for, and how far along their attack is when time stops.
// join: who turns up after which round. rock: the one thing that cannot be moved (low: things in the air pass over it).
const HERO = { odile: { x: 1.7, z: .1, r: .36, max: 5 }, bram: { x: 3.1, z: 1.35, r: .34, max: 4 }, wick: { x: 2.7, z: -1.25, r: .3, max: 4 } };
export const SETS = {
  square: { hero: HERO, foe: { gape: { x: -2.3, z: .45, r: .62, max: 6 }, quill: { x: -3.7, z: -1.75, r: .36, max: 3 }, tallow: { x: -3.5, z: 1.9, r: .42, max: 4 } }, join: { 0: ['quill'], 1: ['gape'], 2: ['tallow'] },
    prop: { crate: { x: -1.9, z: 2.5, yaw: .3, r: .38 } }, rock: { x: 0, z: -2.3, r: .72 }, floor: { x: 5.4, z0: -3.6, z1: 3.4 }, loop: 3,
    plan: [{ quill: ['odile', .36] }, { quill: ['wick', .45], gape: ['odile', .3] }, { quill: ['odile', .5], gape: ['wick', .28], tallow: ['bram', .32] }, { quill: ['wick', .4], gape: ['bram', .3], tallow: ['odile', .35] }, { quill: ['bram', .35], gape: ['odile', .25], tallow: ['wick', .4] }] },
  inn: { hero: { ...HERO, bram: { ...HERO.bram, z: 1.5 } }, foe: { glass: { x: -2.2, z: .3, r: .42, max: 3 }, quill: { x: -3.9, z: 1.9, r: .36, max: 3 }, tallow: { x: -3.7, z: -1.3, r: .42, max: 4 }, hand: { x: -1, z: .2, r: .6, max: 6 } }, join: { 0: ['glass'], 1: ['quill'] },
    prop: { keg: { x: -.6, z: 2.6, yaw: .3, r: .4 }, chair: { x: .5, z: -1.5, yaw: .4, r: .3 } }, rock: { x: 0, z: -3.05, r: .9, low: true }, floor: { x: 5.4, z0: -2.2, z1: 3.2 }, loop: 3,
    plan: [{ glass: ['odile', .4] }, { glass: ['wick', .35], quill: ['odile', .45] }, { glass: ['bram', .3], quill: ['wick', .4] }, { glass: ['odile', .4], quill: ['bram', .45] }],
    // When they have all fallen the room falls down too, and somebody else reaches in. touch: what the Other Hand has already moved by the time you can look: who, x, z, turn.
    last: { join: { 0: ['hand'], 1: ['tallow'] }, loop: 3, plan: [{ hand: ['odile'] }, { hand: ['wick'], tallow: ['bram', .35], touch: ['odile', 0, 0, 1.3] }, { hand: ['bram'], tallow: ['odile', .4], touch: ['wick', .1, .6, 0] }, { hand: ['odile'], tallow: ['wick', .33], touch: ['bram', 0, 0, -1.2] }] } },
};
const SHIFT = [[0, 0], [.2, -.25], [-.1, .3], [.3, .1], [-.2, -.2]];    // nobody comes back to quite the same spot

export class Fight {
  // free: heroes who trust you. Moving them never costs a touch.
  constructor(set = 'square', free = []) {
    this.set = SETS[set]; this.free = new Set(free); this.rock = this.set.rock; this.n = 0; this.bodies = []; this.shots = []; this.orders = { odile: 'slash', bram: 'spark', wick: 'knife' };
    for (const [id, o] of Object.entries(this.set.hero)) this.bodies.push({ id, side: 'hero', hp: o.max, max: o.max, r: o.r, x: o.x, z: o.z, yaw: LEFT });
    for (const [id, o] of Object.entries(this.set.prop)) this.bodies.push({ id, side: 'prop', hp: 1, max: 1, ...o });
    this.arrive(); this.setUp();
  }
  get(id) { return this.bodies.find(b => b.id === id) || this.shots.find(s => s.id === id); }
  get act() { return this.last ? this.set.last : this.set; }
  arrive() { for (const id of this.act.join[this.n] || []) this.join(id); }
  // On to the second half. Everyone gets their breath back a little.
  turn() { this.last = true; this.n = 0; this.bodies = this.bodies.filter(b => b.side !== 'foe'); for (const b of this.bodies) if (b.side === 'hero') b.hp = Math.min(b.max, b.hp + 2); this.arrive(); }
  join(id) { const o = this.set.foe[id]; if (!this.get(id)) this.bodies.push({ id, side: 'foe', hp: o.max, max: o.max, r: o.r, x: o.x, z: o.z, yaw: -LEFT }); }
  slot(b, n = this.n) { if (b.side === 'prop') return { x: b.x, z: b.z, yaw: b.yaw }; const o = this.set.hero[b.id] || this.set.foe[b.id], s = SHIFT[(n + (b.side === 'foe' ? 0 : 2)) % SHIFT.length], k = n ? 1 : 0; return { x: o.x + s[0] * k, z: o.z + s[1] * k, yaw: b.side === 'foe' ? -LEFT : LEFT }; }
  // Everyone to their places, with this round's attacks already in the air.
  setUp() {
    const { plan: P, loop } = this.act, plan = P[this.n < P.length ? this.n : P.length - loop + (this.n - P.length) % loop]; this.shots = []; this.touched = new Map(); this.meddled = null;
    for (const b of this.bodies) { Object.assign(b, this.slot(b)); b.start = { x: b.x, z: b.z, yaw: b.yaw }; b.act = b.side === 'hero' ? this.orders[b.id] : null; }
    if (plan.touch && this.get('hand')?.hp > 0) { const [id, x, z, a] = plan.touch, b = this.get(id); if (b.hp > 0) { b.x += x; b.z += z; b.yaw += a; b.start = { x: b.x, z: b.z, yaw: b.yaw }; this.meddled = id; } }
    for (const [id, [want, k]] of Object.entries(plan)) {
      if (id === 'touch') continue;
      const b = this.get(id); if (!b || b.hp <= 0) continue; const to = this.target(want); if (!to) continue;
      const dx = to.x - b.x, dz = to.z - b.z, d = Math.hypot(dx, dz); b.yaw = b.start.yaw = Math.atan2(dx, dz); b.at = to.id;
      if (id === 'hand') { b.act = 'slam'; b.x = to.x; b.z = to.z; b.yaw = Math.PI; b.start = { x: b.x, z: b.z, yaw: b.yaw }; }
      else if (id === 'gape') { b.act = 'lunge'; b.x += dx * k; b.z += dz * k; b.run = d * (1 - k) + .5; b.done = d * k; b.leap = d + .5; }
      else { const kind = THROWS[id], o = SHOT[kind]; b.act = 'shoot'; this.shots.push({ id: kind + 'Shot', shot: true, kind, side: 'foe', owner: id, x: b.x + dx * k, z: b.z + dz * k, y: o.y, yaw: b.yaw, r: o.r, start: { x: b.x, z: b.z, yaw: b.yaw } }); }
    }
    for (const t of this.things()) t.base = { x: t.x, z: t.z, yaw: t.yaw };
    this.look();
  }
  target(want) { const up = this.bodies.filter(b => b.side === 'hero' && b.hp > 0); return up.find(b => b.id === want) || up[0]; }
  things() { return [...this.bodies.filter(b => b.hp > 0), ...this.shots]; }
  order(id, o) { const b = this.get(id); if (b.hp <= 0) return; this.orders[id] = b.act = o || ORDERS[id][(ORDERS[id].findIndex(q => q.id === b.act) + 1) % ORDERS[id].length].id; this.look(); }
  // Counts the different things you have changed. Putting something back where it was gives the touch back.
  used() { let n = 0; for (const id of this.touched.keys()) if (!this.free.has(id)) n++; return n; }
  can(t) { return t.hp !== 0 && (this.touched.has(t.id) || this.free.has(t.id) || this.used() < TOUCHES); }
  // Move something to x, z and turn it to yaw, inside the limits of one touch.
  put(t, x, z, yaw) {
    if (!this.can(t)) return false; const B = t.base; let dx = x - B.x, dz = z - B.z; const d = Math.hypot(dx, dz), a = clamp(wrap(yaw - B.yaw), -TURN, TURN); if (d > SLIDE) { dx *= SLIDE / d; dz *= SLIDE / d; }
    t.x = clamp(B.x + dx, -this.set.floor.x, this.set.floor.x); t.z = clamp(B.z + dz, this.set.floor.z0, this.set.floor.z1); t.yaw = B.yaw + a;
    if (!t.shot && t.id !== 'hand') for (const o of [...this.bodies.filter(o => o !== t && o.hp > 0 && o.id !== 'hand'), this.rock]) { const ex = t.x - o.x, ez = t.z - o.z, e = Math.hypot(ex, ez) || .01, m = (t.r + o.r) * .95; if (e < m) { t.x = o.x + ex / e * m; t.z = o.z + ez / e * m; } }
    if (Math.hypot(t.x - B.x, t.z - B.z) < .04 && Math.abs(a) < .035) this.touched.delete(t.id); else this.touched.set(t.id, true); this.look(); return true;
  }
  undo(t) { for (const q of t ? [t] : this.things()) { Object.assign(q, q.base); this.touched.delete(q.id); } this.look(); }
  look() { return this.next = simulate(this); }
  // Time ran: take the result, and see who is left.
  finish() {
    const end = this.next.end; for (const b of this.bodies) { const e = end[b.id]; b.x = e.x; b.z = e.z; b.yaw = e.yaw; b.hp = e.hp; } this.shots = []; this.n++;
    this.arrive(); this.turned = false; const up = s => this.bodies.some(b => b.side === s && b.hp > 0); if (up('hero') && !up('foe') && this.set.last && !this.last) { this.turn(); this.turned = true; } return !up('hero') ? 'lose' : !up('foe') ? 'win' : null;
  }
}

export function simulate(F) {
  const B = F.bodies.map(b => ({ ...b, y: 0, t0: 0 })), S = F.shots.map(s => ({ ...s, v: SHOT[s.kind].v, dmg: SHOT[s.kind].dmg, t0: -9 })), all = {}, events = []; let t = 0;
  const live = b => b.hp > 0, near = b => live(b) && !(b.act === 'slam' && b.y > .9), say = (type, o) => events.push({ t, type, ...o });
  const fire = (kind, b) => { const o = SHOT[kind], [x, z] = heading(b.yaw); S.push({ id: kind + 'Shot', shot: true, kind, side: 'hero', owner: b.id, x: b.x + x * (b.r + .1), z: b.z + z * (b.r + .1), y: o.y, yaw: b.yaw, r: o.r, v: o.v, dmg: o.dmg, t0: t }); say('throw', { who: b.id, kind }); };
  // A looking glass takes nothing from the front. Shots come back out of it.
  const mirror = (b, d) => b.id === 'glass' && live(b) && (f => d[0] * f[0] + d[1] * f[1] < -.5)(heading(b.yaw));
  // d is the way the blow is travelling.
  const hurt = (b, dmg, d, src, kind) => { const f = heading(b.yaw), back = b.side === 'foe' && b.id !== 'hand' && d[0] * f[0] + d[1] * f[1] > .35; if (b.side === 'prop') { say('thud', { who: b.id, x: b.x, z: b.z, kind }); return; } if (mirror(b, d)) { say('block', { who: b.id, x: b.x, z: b.z }); return; } const n = Math.min(b.hp, dmg * (back ? 2 : 1)); b.hp -= n; say('hit', { who: b.id, dmg: n, back, src, kind, x: b.x, z: b.z, d }); if (b.hp <= 0) say('fall', { who: b.id, x: b.x, z: b.z }); };
  const track = (o, i) => { const a = all[o.id] ||= { from: i, p: [] }; a.p.push([o.x, o.y || 0, o.z, o.yaw]); };
  const guards = (b, d) => (b.act === 'guard' && live(b) || mirror(b, d)) && (f => d[0] * f[0] + d[1] * f[1] < -.2)(heading(b.yaw));
  const blocked = (b, x, z) => B.find(o => o !== b && near(o) && Math.hypot(o.x - x, o.z - z) < (o.r + b.r) * .92 && Math.hypot(o.x - x, o.z - z) < Math.hypot(o.x - b.x, o.z - b.z));
  const W = F.rock, inWell = (x, z, r) => Math.hypot(x - W.x, z - W.z) < W.r + r;
  for (let i = 0; i <= STEPS; i++) {
    t = i / HZ; const at = q => Math.abs(t - q) < .5 / HZ, dt = 1 / HZ;
    for (const b of B) {
      const f = heading(b.yaw); if (!live(b)) { track(b, i); continue; }
      if (b.act === 'slash') { if (t > .2 && t <= .6) { const x = b.x + f[0] * 3.2 * dt, z = b.z + f[1] * 3.2 * dt; if (!blocked(b, x, z) && !inWell(x, z, b.r)) { b.x = x; b.z = z; } }
        if (at(.75)) { say('swing', { who: b.id }); for (const o of B) if (o.side === 'foe' && near(o)) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz); if (d < 1.35 + o.r && (dx * f[0] + dz * f[1]) / d > .45) hurt(o, 2, [dx / d, dz / d], b.id, 'slash'); } } }
      else if (b.act === 'knife' && at(.3)) fire('knife', b); else if (b.act === 'spark' && at(.5)) fire('spark', b);
      else if (b.act === 'mend' && at(1.1)) { say('mend', { who: b.id, x: b.x, z: b.z }); for (const o of B) if (o.side === 'hero' && o.hp < o.max && Math.hypot(o.x - b.x, o.z - b.z) < MEND) { const n = Math.min(2, o.max - o.hp); o.hp += n; say('heal', { who: o.id, dmg: n, x: o.x, z: o.z }); } }
      else if (b.act === 'dash' && t > .2 && t <= .8) { b.cut ||= new Set(); const x = b.x + f[0] * 7 * dt, z = b.z + f[1] * 7 * dt; if (!inWell(x, z, b.r) && Math.abs(x) < 6 && z > -4 && z < 4) { b.x = x; b.z = z; } for (const o of B) if (o.side === 'foe' && near(o) && !b.cut.has(o.id) && Math.hypot(o.x - b.x, o.z - b.z) < o.r + b.r + .12) { b.cut.add(o.id); hurt(o, 1, f, b.id, 'dash'); } }
      else if (b.act === 'lunge' && b.run > 0) {
        const s = 4.2 * dt; b.x += f[0] * s; b.z += f[1] * s; b.run -= s; const k = clamp((b.leap - b.run) / b.leap, 0, 1); b.y = Math.max(0, Math.sin(k * Math.PI)) * .75;
        const o = B.find(o => o !== b && near(o) && Math.hypot(o.x - b.x, o.z - b.z) < o.r + b.r - .08); if (o) { const d = heading(b.yaw); if (guards(o, d)) { say('block', { who: o.id, x: o.x, z: o.z }); hurt(b, 1, [-d[0], -d[1]], o.id, 'guard'); } else hurt(o, 3, d, b.id, 'bite'); b.run = 0; }
        else if (inWell(b.x, b.z, b.r - .1)) { b.run = 0; hurt(b, 1, [-f[0], -f[1]], 'well', 'crash'); } if (b.run <= 0) b.landed = t;
      } else if (b.act === 'slam') {
        // Up out of reach, straight down on whatever is underneath, and a long moment on the floor where it can be hit.
        b.y = t < .5 ? HIGH : t < .7 ? HIGH * (1 - ((t - .5) / .2) ** 2) : t < 1.8 ? 0 : HIGH * clamp((t - 1.8) / .5, 0, 1); if (at(.7)) { say('slam', { who: b.id, x: b.x, z: b.z }); for (const o of B) if (o !== b && live(o) && Math.hypot(o.x - b.x, o.z - b.z) < SLAM) { if (o.act === 'guard') { say('block', { who: o.id, x: o.x, z: o.z }); hurt(b, 1, [0, 1], o.id, 'guard'); } else hurt(o, 3, [0, 1], b.id, 'slam'); } }
      } else if (b.id === 'gape') b.y = Math.max(0, b.y - 3 * dt);
      track(b, i);
    }
    for (const s of S) {
      if (s.gone) continue; const d = heading(s.yaw); s.x += d[0] * s.v * dt; s.z += d[1] * s.v * dt; track(s, i);
      const o = B.find(b => near(b) && !(s.owner === b.id && t - s.t0 < .4) && s.skip !== b.id && Math.hypot(b.x - s.x, b.z - s.z) < b.r + s.r && (b.x - s.x) * d[0] + (b.z - s.z) * d[1] > -.1);
      if (o) { if (guards(o, d)) { const f = heading(o.yaw), k = 2 * (d[0] * f[0] + d[1] * f[1]), x = d[0] - k * f[0], z = d[1] - k * f[1]; s.yaw = Math.atan2(x, z); s.skip = o.id; s.owner = o.id; say('bounce', { who: o.id, x: s.x, z: s.z, y: s.y }); } else { s.gone = true; hurt(o, s.dmg, d, s.owner, s.kind); if (o.act === 'lunge' && o.run > 0) { o.run = 0; o.landed = t; } } }
      else if (!W.low && inWell(s.x, s.z, s.r)) { s.gone = true; say('thud', { x: s.x, z: s.z, kind: s.kind }); }
      else { const q = S.find(q => q !== s && !q.gone && Math.hypot(q.x - s.x, q.z - s.z) < q.r + s.r + .06); if (q) { s.gone = q.gone = true; say('clash', { x: s.x, z: s.z, y: s.y }); } }
    }
  }
  const end = {}; for (const b of B) end[b.id] = { x: b.x, y: b.y, z: b.z, yaw: b.yaw, hp: b.hp }; return { tracks: all, events, end };
}
