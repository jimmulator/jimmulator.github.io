// The rules of a frozen fight, with nothing in here about drawing or sound.
// simulate() plays the next few seconds from exactly what is standing where. The lines you see while time is
// stopped are that simulation, and so is what happens when time runs, so a line can never be wrong.
import { clamp } from './math.js';

export const RESOLVE = 2.4, REGROUP = 1.03, HZ = 60, STEPS = Math.round(RESOLVE * HZ);
export const MEND = 1.8, TOUCHES = 3, SLIDE = .8, TURN = Math.PI / 2, SLAM = .78, HIGH = 1.95;
export const heading = yaw => [Math.sin(yaw), Math.cos(yaw)];           // yaw 0 looks along +z, towards the audience
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const LEFT = -Math.PI / 2;

export const TOLL = 2, HUSH = { r: 1.5, at: 1.7, k: .2 }, PULL = 2.6, LAG = .7, SING = 2.2, LEAP = { r: 1.15, d: 2.3, at: .95 }, LANE = .8, DIVE = .5, FAR = 3.6; // how far the bell reaches; the slow bubble; the magnet; how late yesterday's cloak is; how far the choir carries; the umbrella; half the width of the fish, and when it lands
const ORDER = {
  slash: ['Slash', 'Steps in and cuts wide. 2 damage.'], guard: ['Guard', 'Bounces back whatever hits her front.'], toll: ['Toll', 'Rings, and shoves everything near her away.'],
  spark: ['Spark', 'A slow bolt, straight ahead. 2 damage.'], mend: ['Mend', 'Heals 2 to friends inside the ring.'], hush: ['Hush', 'A bubble in front of him where all is slow.'],
  knife: ['Knife', 'A quick throw, straight ahead. 1 damage.'], dash: ['Dash', 'Runs through and cuts whoever is passed.'], skip: ['Skip', 'A ball that bounces. 1 damage a hit.'],
  leap: ['Leap', 'Floats over everything, lands hard. 2 damage.'], shine: ['Shine', 'Light. Goes through everybody, bounces off glass.'], hook: ['Hook', 'Catches whatever it hits and pulls it to him.'],
};
// Gear never adds a number. It changes what the lines do. A weapon brings its own two orders; armor changes what happens to whoever wears it.
export const GEAR = {
  sword: { who: 'odile', slot: 'weapon', name: 'Sword and shield', orders: ['slash', 'guard'] }, bell: { who: 'odile', slot: 'weapon', name: 'The Bell', orders: ['toll', 'guard'], note: 'Toll shoves enemies and shots away from her. 1 damage.' },
  staff: { who: 'bram', slot: 'weapon', name: 'Lantern staff', orders: ['spark', 'mend'] }, minute: { who: 'bram', slot: 'weapon', name: 'The Minute Hand', orders: ['hush', 'spark'], note: 'Hush makes a bubble where shots and lunges crawl.' },
  knives: { who: 'wick', slot: 'weapon', name: 'Knives', orders: ['knife', 'dash'] }, ball: { who: 'wick', slot: 'weapon', name: 'The Rubber Ball', orders: ['skip', 'dash'], note: 'Skip bounces off everything, and never hurts a friend.' },
  umbrella: { who: 'odile', slot: 'weapon', name: 'The Umbrella', orders: ['leap', 'guard'], note: 'Leap carries her over anything and lands on whoever is there.' }, lens: { who: 'bram', slot: 'weapon', name: 'The Window Staff', orders: ['shine', 'mend'], note: 'Shine goes through everyone, friends too. 2 damage.' }, rod: { who: 'wick', slot: 'weapon', name: 'The Fishing Rod', orders: ['hook', 'knife'], note: 'Hook pulls friends out of trouble and enemies into it.' },
  magnet: { who: 'odile', slot: 'armor', name: 'Magnet Plate', note: 'Enemy shots near her bend towards her.' }, robe: { who: 'bram', slot: 'armor', name: 'Robe of Mirrors', note: 'Shots that hit his front bounce off.' }, cloak: { who: 'wick', slot: 'armor', name: 'Yesterday\'s Cloak', note: 'Move him, and the Wick from before acts too, a moment later.' },
};
export const PLAIN = { odile: { weapon: 'sword', armor: null }, bram: { weapon: 'staff', armor: null }, wick: { weapon: 'knives', armor: null } };
export const kitOf = (gear, id) => GEAR[gear[id].weapon].orders.map(o => ({ id: o, name: ORDER[o][0], note: ORDER[o][1] }));
const SHOT = { quill: { v: 4.6, dmg: 1, r: .1, y: 1.15 }, fire: { v: 2.4, dmg: 2, r: .24, y: 1.1 }, knife: { v: 7, dmg: 1, r: .08, y: 1.05 }, spark: { v: 5, dmg: 2, r: .16, y: 1.2 }, glint: { v: 3.4, dmg: 1, r: .14, y: 1.15 }, hook: { v: 8, dmg: 1, r: .1, y: 1.05 }, ball: { v: 6, dmg: 1, r: .13, y: 1.0, hops: 7 } };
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
  hollow: { hero: { ...HERO, wick: { ...HERO.wick, z: -1.1 } }, foe: { saint: { x: -3.6, z: 1.3, r: .4, max: 3 }, choir: { x: -2.4, z: -.9, r: .6, max: 3 }, bishop: { x: -4, z: -1.6, r: .4, max: 3 }, fish: { x: -1, z: .2, r: .85, max: 8 } }, join: { 0: ['saint'], 1: ['choir'], 2: ['bishop'] },
    prop: { pane: { x: -1.6, z: -2.4, yaw: .5, r: .42 }, pew: { x: -1.8, z: 2.5, yaw: .5, r: .45 } }, rock: { x: 0, z: -2.5, r: .66 }, floor: { x: 5.4, z0: -3.4, z1: 3.2 }, loop: 3,
    plan: [{ saint: ['odile'] }, { saint: ['bram'], choir: ['odile', .45] }, { saint: ['wick'], choir: ['bram', .5], bishop: ['odile'] }, { saint: ['odile'], choir: ['wick', .5], bishop: ['bram'] }, { saint: ['bram'], choir: ['odile', .5], bishop: ['wick'] }],
    // Then the river comes down, and so does what lives in it.
    last: { join: { 0: ['fish'], 1: ['saint'], 3: ['bishop'] }, loop: 3, plan: [{ fish: ['odile'] }, { fish: ['wick'], saint: ['bram'] }, { fish: ['bram'], saint: ['odile'] }, { fish: ['odile'], saint: ['wick'], bishop: ['bram'] }, { fish: ['wick'], saint: ['bram'], bishop: ['odile'] }] } },
};
const BIG = id => id === 'hand' || id === 'fish';                      // too big to be in anybody's way
const SHIFT = [[0, 0], [.2, -.25], [-.1, .3], [.3, .1], [-.2, -.2]];    // nobody comes back to quite the same spot

export class Fight {
  // free: heroes who trust you. Moving them never costs a touch.
  constructor(set = 'square', free = [], gear = PLAIN) {
    this.gear = gear; this.kit = Object.fromEntries(Object.keys(PLAIN).map(id => [id, kitOf(gear, id)]));
    this.set = SETS[set]; this.free = new Set(free); this.rock = this.set.rock; this.n = 0; this.bodies = []; this.shots = []; this.orders = Object.fromEntries(Object.entries(this.kit).map(([id, k]) => [id, k[0].id]));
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
      if (id === 'saint' || id === 'bishop') b.act = 'ray'; else if (id === 'choir') { b.act = 'sing'; b.x += dx * k; b.z += dz * k; }
      else if (id === 'fish') { const q = this.get('saint') ? .25 : -.3; b.act = 'dive'; b.x = to.x; b.z = to.z; b.yaw = Math.atan2(to.x + 4.6, to.z - (to.z > 0 ? -2.6 : 2.6) * (q < 0 ? .7 : 1)); b.start = { x: b.x, z: b.z, yaw: b.yaw }; }
      else if (id === 'hand') { b.act = 'slam'; b.x = to.x; b.z = to.z; b.yaw = Math.PI; b.start = { x: b.x, z: b.z, yaw: b.yaw }; }
      else if (id === 'gape') { b.act = 'lunge'; b.x += dx * k; b.z += dz * k; b.run = d * (1 - k) + .5; b.done = d * k; b.leap = d + .5; }
      else { const kind = THROWS[id], o = SHOT[kind]; b.act = 'shoot'; this.shots.push({ id: kind + 'Shot', shot: true, kind, side: 'foe', owner: id, x: b.x + dx * k, z: b.z + dz * k, y: o.y, yaw: b.yaw, r: o.r, start: { x: b.x, z: b.z, yaw: b.yaw } }); }
    }
    for (const t of this.things()) t.base = { x: t.x, z: t.z, yaw: t.yaw };
    this.look();
  }
  target(want) { const up = this.bodies.filter(b => b.side === 'hero' && b.hp > 0); return up.find(b => b.id === want) || up[0]; }
  things() { return [...this.bodies.filter(b => b.hp > 0), ...this.shots]; }
  order(id, o) { const b = this.get(id); if (b.hp <= 0) return; this.orders[id] = b.act = o || this.kit[id][(this.kit[id].findIndex(q => q.id === b.act) + 1) % 2].id; this.look(); }
  // Counts the different things you have changed. Putting something back where it was gives the touch back.
  used() { let n = 0; for (const id of this.touched.keys()) if (!this.free.has(id)) n++; return n; }
  can(t) { return t.hp !== 0 && (this.touched.has(t.id) || this.free.has(t.id) || this.used() < TOUCHES); }
  // Move something to x, z and turn it to yaw, inside the limits of one touch.
  put(t, x, z, yaw) {
    if (!this.can(t)) return false; const B = t.base; let dx = x - B.x, dz = z - B.z; const d = Math.hypot(dx, dz), a = clamp(wrap(yaw - B.yaw), -TURN, TURN); if (d > SLIDE) { dx *= SLIDE / d; dz *= SLIDE / d; }
    t.x = clamp(B.x + dx, -this.set.floor.x, this.set.floor.x); t.z = clamp(B.z + dz, this.set.floor.z0, this.set.floor.z1); t.yaw = B.yaw + a;
    if (!t.shot && !BIG(t.id)) for (const o of [...this.bodies.filter(o => o !== t && o.hp > 0 && !BIG(o.id)), this.rock]) { const ex = t.x - o.x, ez = t.z - o.z, e = Math.hypot(ex, ez) || .01, m = (t.r + o.r) * .95; if (e < m) { t.x = o.x + ex / e * m; t.z = o.z + ez / e * m; } }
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
  const worn = id => F.gear[id].armor, odile = B.find(b => b.id === 'odile'), bram = B.find(b => b.id === 'bram'), wick = B.find(b => b.id === 'wick');
  // Yesterday's cloak: if Wick was moved this turn, the Wick who was not is still standing there.
  if (worn('wick') === 'cloak' && wick.hp > 0 && wick.base && F.touched.has('wick')) B.push({ ...wick, id: 'echo', side: 'echo', ...wick.base, lag: LAG });
  const hush = bram.hp > 0 && bram.act === 'hush' ? (([x, z]) => ({ x: bram.x + x * HUSH.at, z: bram.z + z * HUSH.at }))(heading(bram.yaw)) : null, slow = (x, z) => hush && t > .15 && Math.hypot(x - hush.x, z - hush.z) < HUSH.r ? HUSH.k : 1;
  const live = b => b.hp > 0, near = b => live(b) && b.side !== 'echo' && b.y <= .9, say = (type, o) => events.push({ t, type, ...o });
  const fire = (kind, b) => { const o = SHOT[kind], [x, z] = heading(b.yaw); S.push({ id: (b.lag ? 'echo_' : '') + kind + 'Shot', shot: true, kind, side: 'hero', hops: o.hops, owner: b.id, x: b.x + x * (b.r + .1), z: b.z + z * (b.r + .1), y: o.y, yaw: b.yaw, r: o.r, v: o.v, dmg: o.dmg, t0: t }); say('throw', { who: b.id, kind }); };
  // A looking glass takes nothing from the front. Shots come back out of it.
  const mirror = (b, d) => b.id === 'glass' && live(b) && (f => d[0] * f[0] + d[1] * f[1] < -.5)(heading(b.yaw));
  // d is the way the blow is travelling.
  const hurt = (b, dmg, d, src, kind) => { const f = heading(b.yaw), back = b.side === 'foe' && b.id !== 'hand' && src !== 'wash' && d[0] * f[0] + d[1] * f[1] > .35; if (b.side === 'prop') { say('thud', { who: b.id, x: b.x, z: b.z, kind }); return; } if (mirror(b, d)) { say('block', { who: b.id, x: b.x, z: b.z }); return; } const n = Math.min(b.hp, dmg * (back ? 2 : 1)); b.hp -= n; say('hit', { who: b.id, dmg: n, back, src, kind, x: b.x, z: b.z, d }); if (b.hp <= 0) say('fall', { who: b.id, x: b.x, z: b.z }); };
  const track = (o, i) => { const a = all[o.id] ||= { from: i, p: [], kind: o.kind, foe: o.side === 'foe' }; a.p.push([o.x, o.y || 0, o.z, o.yaw]); };
  const guards = (b, d, shot) => shot && b.id === 'pane' ? Math.abs((f => d[0] * f[0] + d[1] * f[1])(heading(b.yaw))) > .15 : (b.act === 'guard' && live(b) || shot && b.id === 'bram' && live(b) && worn('bram') === 'robe' || mirror(b, d)) && (f => d[0] * f[0] + d[1] * f[1] < -.2)(heading(b.yaw));
  const blocked = (b, x, z) => B.find(o => o !== b && near(o) && Math.hypot(o.x - x, o.z - z) < (o.r + b.r) * .92 && Math.hypot(o.x - x, o.z - z) < Math.hypot(o.x - b.x, o.z - b.z));
  // Light: there at once, through everybody, off anything that shines.
  const ray = b => { let x = b.x, z = b.z, d = heading(b.yaw), from = b; const pts = [[x, z]], hit = new Set(), L = F.set.floor; for (let n = 0; n < 7; n++) { let far = 12, stop = null; for (const [p, v, lo, hi] of [[x, d[0], -L.x - 1.4, L.x + 1.4], [z, d[1], L.z0 - 1.2, L.z1 + 1.2]]) if (Math.abs(v) > 1e-6) far = Math.min(far, ((v > 0 ? hi : lo) - p) / v); const along = (q, r) => { const dx = q.x - x, dz = q.z - z, l = dx * d[0] + dz * d[1], w = dx * d[1] - dz * d[0]; return l > 0 && Math.abs(w) < r ? l : null; }; if (!W.low) { const l = along(W, W.r); if (l !== null) far = Math.min(far, l - W.r * .7); }
    for (const [o, l] of B.filter(o => o !== from && near(o)).map(o => [o, along(o, o.r * .85 + .06)]).filter(q => q[1] !== null && q[1] < far).sort((a, b) => a[1] - b[1])) { if (guards(o, d, true)) { stop = o; far = l; break; } if (o.side === 'prop') { far = l; hurt(o, 2, d, b.id, 'ray'); break; } if (!hit.has(o.id)) { hit.add(o.id); hurt(o, 2, d, b.id, 'ray'); } }
    x += d[0] * far; z += d[1] * far; pts.push([x, z]); if (!stop) break; say('bounce', { who: stop.id, x, z, y: 1.15 }); const f = heading(stop.yaw), k = 2 * (d[0] * f[0] + d[1] * f[1]); d = [d[0] - k * f[0], d[1] - k * f[1]]; from = stop; } say('ray', { who: b.id, foe: b.side === 'foe', pts, x: b.x, z: b.z }); };
  const W = F.rock, inWell = (x, z, r) => Math.hypot(x - W.x, z - W.z) < W.r + r;
  for (let i = 0; i <= STEPS; i++) {
    t = i / HZ; const dt = 1 / HZ;
    for (const b of B) {
      const T = t - (b.lag || 0), at = q => Math.abs(T - q) < .5 / HZ;
      if (b.push && t < b.push.end) { const x = b.x + b.push.x * dt, z = b.z + b.push.z * dt; if (!blocked(b, x, z) && !inWell(x, z, b.r)) { b.x = clamp(x, -F.set.floor.x, F.set.floor.x); b.z = clamp(z, F.set.floor.z0, F.set.floor.z1); } }
      const f = heading(b.yaw); if (!live(b)) { track(b, i); continue; }
      if (b.act === 'slash') { if (T > .2 && T <= .6) { const x = b.x + f[0] * 3.2 * dt, z = b.z + f[1] * 3.2 * dt; if (!blocked(b, x, z) && !inWell(x, z, b.r)) { b.x = x; b.z = z; } }
        if (at(.75)) { say('swing', { who: b.id }); for (const o of B) if (o.side === 'foe' && near(o)) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz); if (d < 1.35 + o.r && (dx * f[0] + dz * f[1]) / d > .45) hurt(o, 2, [dx / d, dz / d], b.id, 'slash'); } } }
      else if (b.act === 'toll' && at(.9)) {
        say('toll', { who: b.id, x: b.x, z: b.z }); for (const o of B) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz) || .01; if (o === b || o.side === 'hero' || !near(o) || d > TOLL + o.r) continue; if (!BIG(o.id)) { o.push = { x: dx / d * 4, z: dz / d * 4, end: t + .3 }; if (o.act === 'lunge') o.run = 0; } if (o.side === 'foe') hurt(o, 1, [dx / d, dz / d], b.id, 'toll'); }
        for (const s of S) { const dx = s.x - b.x, dz = s.z - b.z; if (!s.gone && Math.hypot(dx, dz) < TOLL) { s.yaw = Math.atan2(dx, dz); s.skip = b.id; s.owner = b.id; } }
      }
      else if (b.act === 'knife' && at(.3)) fire('knife', b); else if (b.act === 'skip' && at(.35)) fire('ball', b); else if (b.act === 'hush' && at(.15)) say('hush', { who: b.id, ...hush }); else if (b.act === 'spark' && at(.5)) fire('spark', b); else if (b.act === 'hook' && at(.3)) fire('hook', b); else if (b.act === 'shine' && at(.5) || b.act === 'ray' && at(1)) ray(b);
      else if (b.act === 'leap') { if (T > .15 && T <= LEAP.at) { const v = LEAP.d / (LEAP.at - .15) * dt; b.x = clamp(b.x + f[0] * v, -F.set.floor.x, F.set.floor.x); b.z = clamp(b.z + f[1] * v, F.set.floor.z0, F.set.floor.z1); b.y = Math.sin(clamp((T - .15) / (LEAP.at - .15), 0, 1) * Math.PI) * 1.7; } else b.y = 0;
        if (at(LEAP.at)) { b.y = 0; say('land', { who: b.id, x: b.x, z: b.z }); for (const o of B) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz) || .01; if (o.side === 'foe' && near(o) && d < LEAP.r + o.r) hurt(o, 2, [dx / d, dz / d], b.id, 'land'); } } }
      else if (b.act === 'sing' && at(.65)) { say('sing', { who: b.id, x: b.x, z: b.z }); for (const o of B) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz) || .01, n = [dx / d, dz / d]; if (o === b || BIG(o.id) || !near(o) || d > SING + o.r) continue; if (guards(o, n)) { say('block', { who: o.id, x: o.x, z: o.z }); continue; } o.push = { x: n[0] * 4, z: n[1] * 4, end: t + .3 }; if (o.side === 'hero') hurt(o, 1, n, b.id, 'sing'); } }
      else if (b.act === 'dive') {
        // Down a lane, from the river to the spot it wants, and a long moment on the floor. Anything solid in the lane stops it early.
        const X = b.x0 ??= b.x, Z = b.z0 ??= b.z, was = b.s ?? -FAR; b.stop ??= 0; b.s = t < DIVE ? Math.min(b.stop, -FAR + FAR * t / DIVE) : t < 1.75 ? Math.min(b.stop, b.s) : b.s + 9 * dt; b.y = t < .3 ? 2.1 * (1 - t / .3) ** 1.5 : t < 1.75 ? 0 : 9 * (t - 1.75) ** 1.4; b.x = X + f[0] * b.s; b.z = Z + f[1] * b.s; b.done ||= new Set();
        if (b.y < 1 && t < DIVE + .02 && !b.hit) for (const o of B) { if (o === b || !near(o) || b.done.has(o.id)) continue; const dx = o.x - X, dz = o.z - Z, l = dx * f[0] + dz * f[1], w = Math.abs(dx * f[1] - dz * f[0]); if (w > LANE + o.r * .5 || l < was - .5 || l > b.s + 1.2 + o.r * .5) continue; b.done.add(o.id); if (o.side === 'prop' || guards(o, f)) { say(o.side === 'prop' ? 'crash' : 'block', { who: o.id, x: o.x, z: o.z }); b.hit = true; b.stop = b.s; hurt(b, o.side === 'prop' ? 2 : 1, [-f[0], -f[1]], 'wash', 'crash'); break; } hurt(o, 3, f, b.id, 'dive'); }
        if (at(DIVE)) say('splash', { who: b.id, x: b.x, z: b.z });
      }
      else if (b.act === 'mend' && at(1.1)) { say('mend', { who: b.id, x: b.x, z: b.z }); for (const o of B) if (o.side === 'hero' && o.hp < o.max && Math.hypot(o.x - b.x, o.z - b.z) < MEND) { const n = Math.min(2, o.max - o.hp); o.hp += n; say('heal', { who: o.id, dmg: n, x: o.x, z: o.z }); } }
      else if (b.act === 'dash' && T > .2 && T <= .8) { b.cut ||= new Set(); const x = b.x + f[0] * 7 * dt, z = b.z + f[1] * 7 * dt; if (!inWell(x, z, b.r) && Math.abs(x) < 6 && z > -4 && z < 4) { b.x = x; b.z = z; } for (const o of B) if (o.side === 'foe' && near(o) && !b.cut.has(o.id) && Math.hypot(o.x - b.x, o.z - b.z) < o.r + b.r + .12) { b.cut.add(o.id); hurt(o, 1, f, b.id, 'dash'); } }
      else if (b.act === 'lunge' && b.run > 0) {
        const s = 4.2 * dt * slow(b.x, b.z); b.x += f[0] * s; b.z += f[1] * s; b.run -= s; const k = clamp((b.leap - b.run) / b.leap, 0, 1); b.y = Math.max(0, Math.sin(k * Math.PI)) * .75;
        const o = B.find(o => o !== b && near(o) && Math.hypot(o.x - b.x, o.z - b.z) < o.r + b.r - .08); if (o) { const d = heading(b.yaw); if (guards(o, d)) { say('block', { who: o.id, x: o.x, z: o.z }); hurt(b, 1, [-d[0], -d[1]], o.id, 'guard'); } else hurt(o, 3, d, b.id, 'bite'); b.run = 0; }
        else if (inWell(b.x, b.z, b.r - .1)) { b.run = 0; hurt(b, 1, [-f[0], -f[1]], 'well', 'crash'); } if (b.run <= 0) b.landed = t;
      } else if (b.act === 'slam') {
        // Up out of reach, straight down on whatever is underneath, and a long moment on the floor where it can be hit.
        b.y = t < .5 ? HIGH : t < .7 ? HIGH * (1 - ((t - .5) / .2) ** 2) : t < 1.8 ? 0 : HIGH * clamp((t - 1.8) / .5, 0, 1); if (at(.7)) { say('slam', { who: b.id, x: b.x, z: b.z }); for (const o of B) if (o !== b && near(o) && Math.hypot(o.x - b.x, o.z - b.z) < SLAM) { if (o.act === 'guard') { say('block', { who: o.id, x: o.x, z: o.z }); hurt(b, 1, [0, 1], o.id, 'guard'); } else hurt(o, 3, [0, 1], b.id, 'slam'); } }
      } else if (b.id === 'gape') b.y = Math.max(0, b.y - 3 * dt);
      track(b, i);
    }
    for (const s of S) {
      if (s.gone) continue;
      if (s.side === 'foe' && worn('odile') === 'magnet' && live(odile) && s.skip !== 'odile') { const dx = odile.x - s.x, dz = odile.z - s.z; if (Math.hypot(dx, dz) < PULL) s.yaw += clamp(wrap(Math.atan2(dx, dz) - s.yaw), -2.4 * dt, 2.4 * dt); }
      const d = heading(s.yaw), v = s.v * dt * slow(s.x, s.z); s.x += d[0] * v; s.z += d[1] * v; track(s, i);
      // The ball: off people, off walls, off everything. Wick catches it if it comes home.
      const hop = (nx, nz) => { const k = 2 * (d[0] * nx + d[1] * nz); if (k < 0) s.yaw = Math.atan2(d[0] - k * nx, d[1] - k * nz); if (--s.hops < 0) s.gone = true; else say('hop', { x: s.x, z: s.z }); };
      if (s.kind === 'ball') { const L = F.set.floor, w = Math.abs(s.x) > L.x + .5 ? [-Math.sign(s.x), 0] : s.z < L.z0 - .5 ? [0, 1] : s.z > L.z1 + .5 ? [0, -1] : null; if (w && d[0] * w[0] + d[1] * w[1] < 0) { hop(...w); continue; } }
      const o = B.find(b => near(b) && !(s.owner === b.id && t - s.t0 < .4) && s.skip !== b.id && Math.hypot(b.x - s.x, b.z - s.z) < b.r + s.r && (b.x - s.x) * d[0] + (b.z - s.z) * d[1] > -.1);
      if (o && s.kind === 'ball') { const n = Math.hypot(s.x - o.x, s.z - o.z) || .01, nx = (s.x - o.x) / n, nz = (s.z - o.z) / n; if (o.id === 'wick') { s.gone = true; say('catch', { who: 'wick', x: s.x, z: s.z }); continue; } if (o.side === 'foe') hurt(o, s.dmg, d, s.owner, 'ball'); s.skip = o.id; hop(nx, nz); continue; }
      if (o && s.kind === 'hook' && !guards(o, d, true)) { s.gone = true; if (o.side === 'foe') hurt(o, 1, d, s.owner, 'hook'); const w = B.find(b => b.id === s.owner) || wick, dx = w.x - o.x, dz = w.z - o.z, l = Math.hypot(dx, dz) || .01; if (!BIG(o.id) && o.hp > 0 && l > 1) { o.push = { x: dx / l * 6, z: dz / l * 6, end: t + (l - .95) / 6 }; if (o.act === 'lunge') o.run = 0; } say('hook', { who: o.id, x: o.x, z: o.z }); continue; }
      if (o) { if (guards(o, d, true)) { const f = heading(o.yaw), k = 2 * (d[0] * f[0] + d[1] * f[1]), x = d[0] - k * f[0], z = d[1] - k * f[1]; s.yaw = Math.atan2(x, z); s.skip = o.id; s.owner = o.id; say('bounce', { who: o.id, x: s.x, z: s.z, y: s.y }); } else { s.gone = true; hurt(o, s.dmg, d, s.owner, s.kind); if (o.act === 'lunge' && o.run > 0) { o.run = 0; o.landed = t; } } }
      else if (!W.low && inWell(s.x, s.z, s.r)) { if (s.kind === 'ball') { const n = Math.hypot(s.x - W.x, s.z - W.z) || .01; hop((s.x - W.x) / n, (s.z - W.z) / n); continue; } s.gone = true; say('thud', { x: s.x, z: s.z, kind: s.kind }); }
      else { const q = S.find(q => q !== s && !q.gone && Math.hypot(q.x - s.x, q.z - s.z) < q.r + s.r + .06); if (q) { s.gone = q.gone = true; say('clash', { x: s.x, z: s.z, y: s.y }); } }
    }
  }
  const end = {}; for (const b of B) end[b.id] = { x: b.x, y: b.y, z: b.z, yaw: b.yaw, hp: b.hp }; return { tracks: all, events, end, hush };
}
