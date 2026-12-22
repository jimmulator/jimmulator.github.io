// The rules of a frozen fight, with nothing in here about drawing or sound.
// simulate() plays the next few seconds from exactly what is standing where. The lines you see while time is
// stopped are that simulation, and so is what happens when time runs, so a line can never be wrong.
import { clamp } from './math.js';

export const RESOLVE = 2.4, REGROUP = 1.03, HZ = 60, STEPS = Math.round(RESOLVE * HZ);
export const MEND = 1.8, TOUCHES = 3, SLIDE = .8, TURN = Math.PI / 2, SLAM = .78, HIGH = 1.95;
export const heading = yaw => [Math.sin(yaw), Math.cos(yaw)];           // yaw 0 looks along +z, towards the audience
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const LEFT = -Math.PI / 2, TURNS = Math.PI * 2;

export const TOLL = 2, HUSH = { r: 1.5, at: 1.7, k: .2 }, PULL = 2.6, LAG = .7, SING = 2.2, LEAP = { r: 1.15, d: 2.3, at: .95 }, LANE = .8, DIVE = .5, FAR = 3.6, REACH = 4.5, SWEEP = { a: 2.7, t0: .35, t1: 1.6 }, FAN = [-.3, 0, .3], SNIP = { a: .42, r: 3.4, at: .95 }, WAVE = { w: 1.7, v: 5.6, t0: .45 }, BLOTS = [[1.5, .7], [2.9, 1.0], [4.3, 1.3]], BLOT = .72, HEAVE = { d: 2.5, r: .85, at: .6 }, WALL = [[-.52, 1.0], [0, 1.08], [.52, 1.0]], GHOST = .45, BOOM = { r: 1.35, wait: .22 }, HOP = { lump: 3.4, red: 2.7, t0: .35, t1: 2.1 }, TOPPLE = { w: .5, at: 1.15, reach: hp => .9 + hp * .36 }, BARS = [-.62, 0, .62], ZIG = { a: .8, v: 4.4, t0: .4, leg: .4 }, WHEEL = { v: 3.5, curl: .8, t0: .35, t1: 1.95 }, ROLL = { from: -3.3, step: 1.15, back: .22, t0: 1.3, t1: 2.0, reach: 2.9 }, SHOVE = { d: 1.7, at: .6 }; // how far the bell reaches; the slow bubble; the magnet; how late yesterday's cloak is; how far the choir carries; the umbrella; half the width of the fish, and when it lands
const ORDER = {
  slash: ['Slash', 'Steps in and cuts wide. 2 damage.'], guard: ['Guard', 'Bounces back whatever hits her front.'], toll: ['Toll', 'Rings, and shoves everything near her away.'],
  spark: ['Spark', 'A slow bolt, straight ahead. 2 damage.'], mend: ['Mend', 'Heals 2 to friends inside the ring.'], hush: ['Hush', 'A bubble in front of him where all is slow.'],
  knife: ['Knife', 'A quick throw, straight ahead. 1 damage.'], dash: ['Dash', 'Runs through and cuts whoever is passed.'], skip: ['Skip', 'A ball that bounces. 1 damage a hit.'],
  heave: ['Heave', 'Drops an anchor over there, and drags them back.'], paint: ['Paint', 'A wall of ink in front of him. Stops everything.'], fold: ['Fold', 'A paper plane: out, round and home. 1 damage.'],
  shove: ['Shove', 'Sends whatever is in front of her a long way off.'], brace: ['Hold', 'Nothing gets past her front. Not even that.'],
  leap: ['Leap', 'Floats over everything, lands hard. 2 damage.'], shine: ['Shine', 'Light. Goes through everybody, bounces off glass.'], hook: ['Hook', 'Catches whatever it hits and pulls it to him.'],
};
// Gear never adds a number. It changes what the lines do. A weapon brings its own two orders; armor changes what happens to whoever wears it.
export const GEAR = {
  sword: { who: 'odile', slot: 'weapon', name: 'Sword and shield', orders: ['slash', 'guard'] }, bell: { who: 'odile', slot: 'weapon', name: 'The Bell', orders: ['toll', 'guard'], note: 'Toll shoves enemies and shots away from her. 1 damage.' },
  staff: { who: 'bram', slot: 'weapon', name: 'Lantern staff', orders: ['spark', 'mend'] }, minute: { who: 'bram', slot: 'weapon', name: 'The Minute Hand', orders: ['hush', 'spark'], note: 'Hush makes a bubble where shots and lunges crawl.' },
  knives: { who: 'wick', slot: 'weapon', name: 'Knives', orders: ['knife', 'dash'] }, ball: { who: 'wick', slot: 'weapon', name: 'The Rubber Ball', orders: ['skip', 'dash'], note: 'Skip bounces off everything, and never hurts a friend.' },
  umbrella: { who: 'odile', slot: 'weapon', name: 'The Umbrella', orders: ['leap', 'guard'], note: 'Leap carries her over anything and lands on whoever is there.' }, lens: { who: 'bram', slot: 'weapon', name: 'The Window Staff', orders: ['shine', 'mend'], note: 'Shine goes through everyone, friends too. 2 damage.' }, rod: { who: 'wick', slot: 'weapon', name: 'The Fishing Rod', orders: ['hook', 'knife'], note: 'Hook pulls friends out of trouble and enemies into it.' },
  anchor: { who: 'odile', slot: 'weapon', name: 'The Anchor', orders: ['heave', 'guard'], note: 'Heave lands on whoever is there and pulls them to her. 2 damage.' }, brush: { who: 'bram', slot: 'weapon', name: 'The Ink Brush', orders: ['paint', 'spark'], note: 'Paint makes a wall that stops everything, for one turn.' }, plane: { who: 'wick', slot: 'weapon', name: 'The Paper Plane', orders: ['fold', 'dash'], note: 'Fold goes round through everybody and hurts only enemies.' },
  magnet: { who: 'odile', slot: 'armor', name: 'Magnet Plate', note: 'Enemy shots near her bend towards her.' }, robe: { who: 'bram', slot: 'armor', name: 'Robe of Mirrors', note: 'Shots that hit his front bounce off.' }, cloak: { who: 'wick', slot: 'armor', name: 'Yesterday\'s Cloak', note: 'Move him, and the Wick from before acts too, a moment later.' },
  bramble: { who: 'odile', slot: 'armor', name: 'Bramble Coat', note: 'Whatever runs into her takes 2 damage.' }, blossom: { who: 'bram', slot: 'armor', name: 'Blossom Coat', note: 'The first thing to hit him each turn goes through.' }, slippers: { who: 'wick', slot: 'armor', name: 'Sleepwalking Slippers', note: 'Whatever he throws goes out both ways at once.' },
};
export const PLAIN = { odile: { weapon: 'sword', armor: null }, bram: { weapon: 'staff', armor: null }, wick: { weapon: 'knives', armor: null } };
export const kitOf = (gear, id) => GEAR[gear[id].weapon].orders.map(o => ({ id: o, name: ORDER[o][0], note: ORDER[o][1] }));
const SHOT = { quill: { v: 4.6, dmg: 1, r: .1, y: 1.15 }, fire: { v: 2.4, dmg: 2, r: .24, y: 1.1 }, knife: { v: 7, dmg: 1, r: .08, y: 1.05 }, spark: { v: 5, dmg: 2, r: .16, y: 1.2 }, glint: { v: 3.4, dmg: 1, r: .14, y: 1.15 }, hook: { v: 8, dmg: 1, r: .1, y: 1.05 }, ball: { v: 6, dmg: 1, r: .13, y: 1.0, hops: 7 } };
SHOT.needle = { v: 4, dmg: 1, r: .09, y: 1.2 }; SHOT.paper = { v: 4.8, dmg: 2, r: .15, y: 1.15, curl: 1.35 }; SHOT.plane = { v: 10.5, dmg: 1, r: .14, y: 1.25, curl: 4.6, straight: .32, through: true };
SHOT.bar = { v: 4.2, dmg: 1, r: .12, y: 1.1 }; SHOT.line = { v: 2.5, dmg: 1, r: .16, y: 1.2, wide: .85 };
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
  // The orchard hospital. back: a turn that runs backward. Everybody is on the other side, and everything goes out of the back of whoever does it.
  // ward: patients walking in their sleep. Hurting one hurts Bram.
  orchard: { hero: { odile: { x: 1.7, z: .2, r: .36, max: 5 }, bram: { x: 3.2, z: 1.5, r: .34, max: 5 }, wick: { x: 2.6, z: -1.3, r: .3, max: 4 } }, foe: { sister: { x: -3.6, z: -.9, r: .4, max: 3 }, gurney: { x: -3.9, z: 1.5, r: .5, max: 4 }, matron: { x: -4.1, z: .4, r: .44, max: 3 }, peel: { x: -1.5, z: .1, r: .62, max: 8 } },
    ward: { nana: { x: -1.3, z: -2.2, r: .3 }, sam: { x: -.5, z: 1.7, r: .3 } }, join: { 0: ['sister'], 1: ['gurney'], 3: ['matron'] },
    prop: { cot: { x: -3.7, z: 2.8, yaw: .4, r: .45 }, screen: { x: .4, z: -2.7, yaw: .2, r: .4 } }, rock: { x: 0, z: -3.6, r: .5 }, floor: { x: 5.4, z0: -3.3, z1: 3.2 }, loop: 4,
    plan: [{ sister: ['odile'] }, { sister: ['wick'], gurney: ['odile'] }, { back: true, sister: ['odile'], gurney: ['bram'] }, { sister: ['bram'], gurney: ['wick'], matron: ['odile'] }, { sister: ['odile'], gurney: ['bram'], matron: ['wick'] }, { back: true, sister: ['wick'], gurney: ['odile'], matron: ['bram'] }, { sister: ['wick'], gurney: ['odile'], matron: ['bram'] }],
    // Somebody has been peeling an apple, all in one piece, since 1999.
    last: { join: { 0: ['peel'], 2: ['sister'] }, loop: 4, plan: [{ peel: ['odile'] }, { back: true, peel: ['wick'] }, { peel: ['bram'], sister: ['odile'] }, { peel: ['odile'], sister: ['wick'] }, { back: true, peel: ['bram'], sister: ['odile'] }, { peel: ['wick'], sister: ['bram'] }] } },
  // Penny Row, which nobody finished. again: whatever everybody did last turn, they do again on top of this one. form: they trade places every turn, so it happens somewhere else.
  row: { hero: { odile: { x: 1.7, z: .1, r: .36, max: 5 }, bram: { x: 3.1, z: 1.5, r: .34, max: 4 }, wick: { x: 2.7, z: -1.3, r: .3, max: 4 } }, again: true, form: [[1.7, .1], [3.1, 1.5], [2.7, -1.3]],
    foe: { paperboy: { x: -3.3, z: -1.7, r: .36, max: 4 }, snips: { x: -3.5, z: .4, r: .42, max: 5 }, papergirl: { x: -3.7, z: 2.1, r: .36, max: 4 }, draft: { x: -2.6, z: .1, r: .8, max: 12 } }, join: { 0: ['paperboy'], 1: ['snips'], 3: ['papergirl'] },
    prop: { crab: { x: .3, z: 2.5, yaw: .3, r: .42 }, bollard: { x: -.4, z: -2.2, yaw: 0, r: .34 } }, rock: { x: 0, z: -3.7, r: .4 }, floor: { x: 5.4, z0: -3.2, z1: 3.2 }, loop: 3,
    plan: [{ paperboy: ['odile'] }, { paperboy: ['wick'], snips: ['odile', .45] }, { paperboy: ['bram'], snips: ['wick', .5] }, { paperboy: ['odile'], snips: ['bram', .45], papergirl: ['wick'] }, { paperboy: ['wick'], snips: ['odile', .5], papergirl: ['bram'] }, { paperboy: ['bram'], snips: ['wick', .45], papergirl: ['odile'] }],
    // And then what was never finished at all.
    last: { join: { 0: ['draft'], 2: ['paperboy'] }, at: { paperboy: { x: -1.7, z: -2.7 } }, loop: 4, plan: [{ draft: ['odile', 'wave'] }, { draft: ['wick', 'blots'] }, { draft: ['bram', 'wave'], paperboy: ['odile'] }, { draft: ['odile', 'blots'], paperboy: ['wick'] }, { draft: ['wick', 'wave'], paperboy: ['bram'] }, { draft: ['bram', 'blots'], paperboy: ['odile'] }] } },
};
// The fire on the map. swarm: whoever is left goes for somebody, a different one each turn. every: who turns up again each turn once they are gone.
// Lumps are only one hit each. Red ones go off when anything touches them, and set off whatever is near.
{ const at = (x, z, r = .34) => ({ x, z, r, max: 1 }), foe = { lump1: at(-3.1, -1.5), lump2: at(-3.4, 1.4), lump3: at(-3.3, 0), lump4: at(-4.3, -2.3), lump5: at(-4.4, .7), lump6: at(-4.2, 2.4), lump7: at(-4.7, -1), lump8: at(-3.1, 2.7), red1: at(-3.9, -.7), red2: at(-4.0, 1.9), stack: { x: -2.5, z: .1, r: .5, max: 14 } };
  SETS.camp = { hero: { odile: { x: 1.7, z: .1, r: .36, max: 5 }, bram: { x: 3.1, z: 1.5, r: .34, max: 5 }, wick: { x: 2.7, z: -1.3, r: .3, max: 4 } }, foe, swarm: true, join: { 0: ['lump1', 'lump2', 'lump3', 'red1'], 1: ['lump4', 'lump5', 'lump8', 'red2'], 2: ['lump1', 'lump2', 'lump6', 'lump7', 'red1'], 3: ['lump3', 'lump4', 'lump5', 'lump8', 'red1', 'red2'] },
    prop: { log: { x: -.7, z: -2.3, yaw: .5, r: .36 }, pack: { x: -.3, z: 2.4, yaw: .3, r: .4 } }, rock: { x: 0, z: -3.6, r: .5, low: true }, floor: { x: 5.4, z0: -3.2, z1: 3.2 },
    // All of them, one on top of another.
    last: { swarm: true, join: { 0: ['stack'], 1: ['red1'] }, at: { red1: { x: -3.7, z: -1.9 }, red2: { x: -3.7, z: 2.1 }, lump1: { x: -4.4, z: .2 } }, every: { 2: ['red1', 'red2'], 3: ['lump1', 'lump2'] } } }; }
// The top of the castle, and what is behind the last door. letters: E throws its three bars, N goes the way it is written, D rolls.
// Then the credits: a wall that comes a step nearer every turn, unless it is hurt, or held. helps: somebody who trusts you touches one thing for you first.
SETS.castle = { hero: { odile: { x: 1.9, z: 1.0, r: .36, max: 5 }, bram: { x: 3.4, z: 1.3, r: .34, max: 5 }, wick: { x: 3.0, z: -1.6, r: .3, max: 4 }, pen: { x: 1.5, z: -.6, r: .36, max: 6 } }, helps: true, boss: 'credits',
  foe: { ee: { x: -3.0, z: 1.5, r: .46, max: 4 }, en: { x: -2.8, z: -.2, r: .46, max: 4 }, dee: { x: -3.1, z: -1.9, r: .48, max: 4 }, credits: { x: ROLL.from, z: 0, r: .75, max: 14 } }, join: { 0: ['ee'], 1: ['en'], 2: ['dee'] },
  prop: { throne: { x: -.9, z: 2.6, yaw: 1.2, r: .45 }, bell: { x: -.6, z: -2.6, yaw: 0, r: .42 } }, rock: { x: .3, z: -3.7, r: .4 }, floor: { x: 5.4, z0: -3.2, z1: 3.2 }, loop: 3,
  plan: [{ ee: ['odile'] }, { ee: ['pen'], en: ['odile', .3] }, { ee: ['bram'], en: ['wick', .35], dee: ['pen'] }, { ee: ['wick'], en: ['pen', .3], dee: ['odile'] }, { ee: ['odile'], en: ['bram', .4], dee: ['wick'] }],
  last: { join: { 0: ['credits'], 3: ['en'], 5: ['dee'] }, loop: 4, plan: [{ credits: [0], lines: ['odile'] }, { credits: [1.4], lines: ['pen', 'bram'] }, { credits: [-1.4], lines: ['wick', 'odile'] }, { credits: [.3], lines: ['pen', 'bram'], en: ['odile', .2] }, { credits: [1.6], lines: ['odile', 'wick'], en: ['pen', .2] }, { credits: [-1.2], lines: ['bram', 'pen'], en: ['wick', .2], dee: ['odile'] }, { credits: [0], lines: ['wick', 'odile'], en: ['bram', .2], dee: ['pen'] }] } };
// lump3 is a lump.
export const kin = id => id.replace(/\d+$/, '');
const CURL = { paperboy: 1, papergirl: -1 }, TEAM = ['odile', 'bram', 'wick'];
const BIG = id => id === 'hand' || id === 'fish' || id === 'peel' || id === 'draft' || id === 'stack' || id === 'credits';                     // too big to be in anybody's way
const SHIFT = [[0, 0], [.2, -.25], [-.1, .3], [.3, .1], [-.2, -.2]];    // nobody comes back to quite the same spot

export class Fight {
  // free: heroes who trust you. Moving them never costs a touch.
  constructor(set = 'square', free = [], gear = PLAIN) {
    this.gear = gear; this.kit = Object.fromEntries(Object.keys(PLAIN).map(id => [id, kitOf(gear, id)])); if (SETS[set].hero.pen) this.kit.pen = ['shove', 'brace'].map(o => ({ id: o, name: ORDER[o][0], note: ORDER[o][1] }));
    this.set = SETS[set]; this.free = new Set(this.kit.pen ? [...free, 'pen'] : free); this.rock = this.set.rock; this.n = 0; this.bodies = []; this.shots = []; this.orders = Object.fromEntries(Object.entries(this.kit).map(([id, k]) => [id, k[0].id]));
    for (const [id, o] of Object.entries(this.set.hero)) this.bodies.push({ id, side: 'hero', hp: o.max, max: o.max, r: o.r, x: o.x, z: o.z, yaw: LEFT });
    for (const [id, o] of Object.entries(this.set.prop)) this.bodies.push({ id, side: 'prop', hp: 1, max: 1, ...o });
    for (const [id, o] of Object.entries(this.set.ward || {})) this.bodies.push({ id, side: 'ward', hp: 1, max: 1, ...o, yaw: 0 });
    this.arrive(); this.setUp();
  }
  get(id) { return this.bodies.find(b => b.id === id) || this.shots.find(s => s.id === id); }
  get act() { return this.last ? this.set.last : this.set; }
  arrive() { for (const id of this.act.join[this.n] || []) this.join(id); for (const [k, ids] of Object.entries(this.act.every || {})) if (this.n >= k) ids.forEach(id => this.join(id)); }
  // On to the second half. Everyone gets their breath back a little.
  turn() { this.last = true; this.n = 0; this.past = []; if (this.set.boss) this.front = ROLL.from; this.bodies = this.bodies.filter(b => b.side !== 'foe'); for (const b of this.bodies) if (b.side === 'hero') b.hp = Math.min(b.max, b.hp + 2); this.arrive(); }
  join(id) { const o = this.set.foe[id]; if (this.set.swarm) this.bodies = this.bodies.filter(b => b.id !== id || b.hp > 0); if (!this.get(id)) this.bodies.push({ id, side: 'foe', hp: o.max, max: o.max, r: o.r, x: o.x, z: o.z, yaw: -LEFT }); }
  slot(b, n = this.n) { if (b.side === 'prop') return { x: this.front === undefined ? b.x : Math.min(this.set.floor.x, Math.max(b.x, this.front + b.r + .1)), z: b.z, yaw: b.yaw }; const m = this.back ? -1 : 1, o = this.set.hero[b.id] || this.act.at?.[b.id] || this.set.foe[b.id] || this.set.ward[b.id], s = SHIFT[(n + (b.side === 'foe' ? 0 : 2)) % SHIFT.length], k = n ? 1 : 0; if (this.front !== undefined) { if (b.id === 'credits') return { x: this.front, z: 0, yaw: -LEFT }; const x = Math.max(b.side === 'hero' ? o.x + s[0] * k : -9, this.front + (b.side === 'hero' ? .75 : .9)); return { x: Math.min(x, this.set.floor.x), z: o.z + s[1] * k, yaw: b.side === 'foe' ? -LEFT : LEFT }; } if (b.side === 'hero' && this.set.form) { const f = this.set.form[(TEAM.indexOf(b.id) + n) % 3]; return { x: f[0], z: f[1], yaw: LEFT }; } if (b.side === 'ward') return { x: (o.x + s[0] * 2 * k) * m, z: o.z + s[1] * k, yaw: n * 1.9 + o.x * 2 + (this.back ? Math.PI : 0) }; return { x: (o.x + s[0] * k) * m, z: o.z + s[1] * k, yaw: b.side === 'foe' ? -LEFT : LEFT }; }
  // Everyone to their places, with this round's attacks already in the air.
  setUp() {
    const { plan: P, loop } = this.act, plan = this.act.swarm ? Object.fromEntries(this.bodies.filter(b => b.side === 'foe' && b.hp > 0).map((b, i) => [b.id, [TEAM[(i + this.n) % 3], [.34, .4, .3][(i + this.n) % 3]]])) : P[this.n < P.length ? this.n : P.length - loop + (this.n - P.length) % loop]; this.shots = []; this.touched = new Map(); this.meddled = null; this.back = !!plan.back;
    for (const b of this.bodies) { Object.assign(b, this.slot(b)); b.start = { x: b.x, z: b.z, yaw: b.yaw }; b.act = b.side === 'hero' ? this.orders[b.id] : b.side === 'ward' ? 'stroll' : null; }
    if (plan.touch && this.get('hand')?.hp > 0) { const [id, x, z, a] = plan.touch, b = this.get(id); if (b.hp > 0) { b.x += x; b.z += z; b.yaw += a; b.start = { x: b.x, z: b.z, yaw: b.yaw }; this.meddled = id; } }
    for (const [id, how] of Object.entries(plan)) {
      if (id === 'touch' || id === 'back' || id === 'lines') continue; if (id === 'credits') { const b = this.get(id); if (!(b?.hp > 0)) continue; b.z = b.start.z = how[0]; b.act = 'credits'; plan.lines.forEach((w, i) => { const to = this.target(w); if (!to) return; const x = Math.min(this.front + 1.1 + i * .7, to.x - 1), o = SHOT.line; this.shots.push({ id: `line${i + 1}Shot`, shot: true, kind: 'line', side: 'foe', owner: id, x, z: to.z, y: o.y, yaw: -LEFT, r: o.r, start: { x, z: to.z, yaw: -LEFT } }); }); continue; } const [want, k] = how;
      const b = this.get(id); if (!b || b.hp <= 0) continue; const to = this.target(want); if (!to) continue;
      const dx = to.x - b.x, dz = to.z - b.z, d = Math.hypot(dx, dz); b.yaw = b.start.yaw = wrap(Math.atan2(dx, dz) + (this.back ? Math.PI : 0)); b.at = to.id;
      if (id === 'saint' || id === 'bishop') b.act = 'ray'; else if (id === 'sister' || id === 'matron') b.act = 'fan'; else if (id === 'gurney') b.act = 'roll'; else if (id === 'peel') { b.act = 'sweep'; b.yaw = b.start.yaw = wrap(Math.atan2(dx, dz) - SWEEP.a * .55 * (this.back ? -1 : 1)); }
      else if (CURL[id]) { b.act = 'paper'; b.yaw = b.start.yaw = wrap(Math.atan2(dx, dz) - CURL[id] * Math.asin(clamp(d * SHOT.paper.curl / 2 / SHOT.paper.v, -1, 1))); } else if (id === 'draft') b.act = k; else if (id === 'stack') b.act = 'topple'; else if (this.set.swarm) { b.act = 'hop'; b.x += dx * k; b.z += dz * k; } else if (id === 'snips') { b.act = 'snip'; b.x += dx * k; b.z += dz * k; }
      else if (id === 'ee') b.act = 'comb'; else if (id === 'en') { b.act = 'zig'; b.x += dx * k; b.z += dz * k; } else if (id === 'dee') { b.act = 'wheel'; b.yaw = b.start.yaw = wrap(b.yaw - Math.asin(clamp(d * WHEEL.curl / 2 / WHEEL.v, -1, 1))); }
      else if (id === 'choir') { b.act = 'sing'; b.x += dx * k; b.z += dz * k; }
      else if (id === 'fish') { const q = this.get('saint') ? .25 : -.3; b.act = 'dive'; b.x = to.x; b.z = to.z; b.yaw = Math.atan2(to.x + 4.6, to.z - (to.z > 0 ? -2.6 : 2.6) * (q < 0 ? .7 : 1)); b.start = { x: b.x, z: b.z, yaw: b.yaw }; }
      else if (id === 'hand') { b.act = 'slam'; b.x = to.x; b.z = to.z; b.yaw = Math.PI; b.start = { x: b.x, z: b.z, yaw: b.yaw }; }
      else if (id === 'gape') { b.act = 'lunge'; b.x += dx * k; b.z += dz * k; b.run = d * (1 - k) + .5; b.done = d * k; b.leap = d + .5; }
      else { const kind = THROWS[id], o = SHOT[kind]; b.act = 'shoot'; this.shots.push({ id: kind + 'Shot', shot: true, kind, side: 'foe', owner: id, x: b.x + dx * k, z: b.z + dz * k, y: o.y, yaw: b.yaw, r: o.r, start: { x: b.x, z: b.z, yaw: b.yaw } }); }
    }
    for (const t of this.things()) t.base = { x: t.x, z: t.z, yaw: t.yaw };
    this.look(); this.helped = null; if (this.set.helps) this.help();
  }
  // Somebody who trusts you has been watching how you do it. They turn the one thing that helps the most, before you have even looked.
  help() {
    const who = this.bodies.filter(b => b.side === 'hero' && b.hp > 0 && this.free.has(b.id)); if (!who.length || this.n === 0 && !this.last || who.length === 1 && this.n % 2 === 0) return; const worth = () => { let v = 0; for (const b of this.bodies) { const d = b.hp - this.next.end[b.id].hp; v += b.side === 'hero' ? -d - (this.next.end[b.id].hp <= 0 ? 3 : 0) : b.side === 'foe' ? d * .8 : 0; } return v; }; let best = null; const was = worth();
    for (const t of this.things()) { if (t.side !== 'foe' || t.id === 'credits' || this.target() === t) continue; for (const a of [-1.2, 1.2]) { this.put(t, t.base.x, t.base.z, t.base.yaw + a); const v = worth(); if (v > was + .5 && (!best || v > best.v)) best = { v, t, a }; this.undo(t); } }
    if (!best) return; const { t, a } = best; t.yaw = t.base.yaw = wrap(t.base.yaw + a); this.touched.clear(); this.helped = { who: who[(this.n + (this.last ? 1 : 0)) % who.length].id, id: t.id }; this.look();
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
    if (this.set.again) this.past = this.bodies.filter(b => b.hp > 0 && b.act && b.side !== 'prop').map(b => ({ id: 'e_' + b.id, of: b.id, side: 'echo', team: b.side, x: b.x, z: b.z, yaw: b.yaw, r: b.r, act: b.act, hp: 1, max: 1, lag: GHOST }));
    const end = this.next.end; for (const b of this.bodies) { const e = end[b.id]; b.x = e.x; b.z = e.z; b.yaw = e.yaw; b.hp = e.hp; } this.shots = []; this.n++; if (this.next.front !== undefined) this.front = this.next.front; const boss = this.set.boss || 'stack'; if (this.last && (this.set.swarm || this.set.boss) && !(this.get(boss)?.hp > 0)) for (const b of this.bodies) if (b.side === 'foe') b.hp = 0;
    if (!this.last || !(this.set.swarm || this.set.boss) || this.get(boss)?.hp > 0) this.arrive(); this.turned = false; const up = s => this.bodies.some(b => b.side === s && b.hp > 0); if (up('hero') && !up('foe') && this.set.last && !this.last) { this.turn(); this.turned = true; } return !up('hero') ? 'lose' : !up('foe') ? 'win' : null;
  }
}

export function simulate(F) {
  const B = F.bodies.map(b => ({ ...b, y: 0, t0: 0 })), S = F.shots.map(s => ({ ...s, v: SHOT[s.kind].v, dmg: SHOT[s.kind].dmg, t0: -9 })), all = {}, events = []; let t = 0;
  // On a turn that runs backward, what leaves somebody leaves by the back. Which way they face, and what a shield covers, is as it was.
  const out = yaw => heading(F.back ? yaw + Math.PI : yaw);
  const worn = id => F.gear[id].armor, odile = B.find(b => b.id === 'odile'), bram = B.find(b => b.id === 'bram'), wick = B.find(b => b.id === 'wick');
  // Yesterday's cloak: if Wick was moved this turn, the Wick who was not is still standing there.
  if (worn('wick') === 'cloak' && wick.hp > 0 && wick.base && F.touched.has('wick')) B.push({ ...wick, id: 'echo', side: 'echo', ...wick.base, lag: LAG });
  // Penny Row: last turn, again. Nothing can touch them, but a shield they are holding still counts.
  for (const g of F.past || []) B.push({ ...g, y: 0 });
  const hush = bram.hp > 0 && bram.act === 'hush' ? (([x, z]) => ({ x: bram.x + x * HUSH.at, z: bram.z + z * HUSH.at }))(out(bram.yaw)) : null, hushes = [hush, ...B.filter(b => b.team && b.act === 'hush').map(b => (([x, z]) => ({ x: b.x + x * HUSH.at, z: b.z + z * HUSH.at, ghost: true }))(heading(b.yaw)))].filter(Boolean), slow = (x, z) => t > .15 && hushes.some(h => Math.hypot(x - h.x, z - h.z) < HUSH.r) ? HUSH.k : 1;
  const live = b => b.hp > 0, near = b => live(b) && (b.side !== 'echo' || !!b.team && b.act === 'guard') && b.y <= .9, say = (type, o) => events.push({ t, type, ...o });
  const fire = (kind, b, turn = 0, n = '', off = 0) => { const o = SHOT[kind], yaw = b.yaw + turn + (F.back ? Math.PI : 0), [x, z] = heading(yaw); S.push({ id: (b.team ? b.id + '_' : b.lag ? 'echo_' : '') + (b.id === 'matron' ? 'm_' : '') + kind + n + 'Shot', shot: true, kind, side: (b.team || b.side) === 'foe' ? 'foe' : 'hero', ghost: !!b.team, curl: (o.curl || 0) * (CURL[b.of || b.id] || 1), through: o.through, hops: o.hops, owner: b.id, x: b.x + x * (b.r + .1) + z * off, z: b.z + z * (b.r + .1) - x * off, y: o.y, yaw, r: o.r, v: o.v, dmg: o.dmg, t0: t }); if (!n) say('throw', { who: b.id, kind }); };
  const toss = (kind, b) => { fire(kind, b); if (b.id === 'wick' && worn('wick') === 'slippers') fire(kind, b, Math.PI, 'Back'); };
  // A looking glass takes nothing from the front. Shots come back out of it.
  const mirror = (b, d) => b.id === 'glass' && live(b) && (f => d[0] * f[0] + d[1] * f[1] < -.5)(heading(b.yaw));
  // d is the way the blow is travelling.
  // Close enough to get caught on the brambles.
  const CLOSE = { snip: 1, bite: 1, dive: 1, slam: 1, crush: 1, sweep: 1, bump: 1, topple: 1, zig: 1, wheel: 1 };
  const hurt = (b, dmg, d, src, kind) => { if (b.side === 'echo' || src === 'e_' + b.id) return 'through'; if (b.side === 'ward') { if (b.woke) return; b.woke = true; say('wake', { who: b.id, x: b.x, z: b.z }); if (live(bram)) { bram.hp--; say('hit', { who: 'bram', dmg: 1, src, kind: 'wake', x: bram.x, z: bram.z, d }); if (bram.hp <= 0) say('fall', { who: 'bram', x: bram.x, z: bram.z }); } return; }
    if (b.id === 'bram' && worn('bram') === 'blossom' && !b.spent) { b.spent = true; say('petals', { who: 'bram', x: b.x, z: b.z }); return 'through'; }
    const f = heading(b.yaw), back = b.side === 'foe' && b.id !== 'hand' && b.id !== 'peel' && b.id !== 'draft' && b.id !== 'credits' && !F.set.swarm && src !== 'wash' && d[0] * f[0] + d[1] * f[1] > .35; if (b.side === 'prop') { say('thud', { who: b.id, x: b.x, z: b.z, kind }); return; } if (mirror(b, d)) { say('block', { who: b.id, x: b.x, z: b.z }); return; } const n = Math.min(b.hp, dmg * (back ? 2 : 1)); b.hp -= n; say('hit', { who: b.id, dmg: n, back, src, kind, x: b.x, z: b.z, d }); if (b.hp <= 0) { say('fall', { who: b.id, x: b.x, z: b.z }); if (kin(b.id) === 'red') b.fuse = t + BOOM.wait; } if (b.id === 'odile' && worn('odile') === 'bramble' && CLOSE[kind]) { const o = B.find(o => o.id === src && o.side === 'foe' && live(o)); if (o) hurt(o, 2, [-d[0], -d[1]], 'wash', 'thorn'); } };
  const track = (o, i) => { if (o.ink) return; const a = all[o.id] ||= { from: i, p: [], kind: o.kind, foe: o.side === 'foe', ghost: o.ghost || !!o.team }; a.p.push([o.x, o.y || 0, o.z, o.yaw]); };
  const guards = (b, d, shot) => shot && b.id === 'pane' ? Math.abs((f => d[0] * f[0] + d[1] * f[1])(heading(b.yaw))) > .15 : ((b.act === 'guard' || b.act === 'brace') && live(b) || shot && b.id === 'bram' && live(b) && worn('bram') === 'robe' || mirror(b, d)) && (f => d[0] * f[0] + d[1] * f[1] < -.2)(heading(b.yaw));
  const blocked = (b, x, z) => B.find(o => o !== b && near(o) && Math.hypot(o.x - x, o.z - z) < (o.r + b.r) * .92 && Math.hypot(o.x - x, o.z - z) < Math.hypot(o.x - b.x, o.z - b.z));
  // Whether something solid stands between whoever is at (x, z) and what comes at them along d. It has to be as far to the side as they are, give or take its own width.
  const cover = (o, d, l, w, X, Z, wide) => B.find(q => q !== o && near(q) && (q.side === 'prop' || guards(q, d)) && (dx => dz => { const m = dx * d[0] + dz * d[1]; return m > .2 && m < l - .1 && Math.abs(dx * d[1] - dz * d[0] - w * (wide ? 1 : m / l)) < q.r + .12; })(q.x - X)(q.z - Z));
  // Light: there at once, through everybody, off anything that shines.
  const ray = b => { let x = b.x, z = b.z, d = out(b.yaw), from = b; const pts = [[x, z]], hit = new Set(), L = F.set.floor; for (let n = 0; n < 7; n++) { let far = 12, stop = null; for (const [p, v, lo, hi] of [[x, d[0], -L.x - 1.4, L.x + 1.4], [z, d[1], L.z0 - 1.2, L.z1 + 1.2]]) if (Math.abs(v) > 1e-6) far = Math.min(far, ((v > 0 ? hi : lo) - p) / v); const along = (q, r) => { const dx = q.x - x, dz = q.z - z, l = dx * d[0] + dz * d[1], w = dx * d[1] - dz * d[0]; return l > 0 && Math.abs(w) < r ? l : null; }; if (!W.low) { const l = along(W, W.r); if (l !== null) far = Math.min(far, l - W.r * .7); }
    for (const [o, l] of B.filter(o => o !== from && near(o)).map(o => [o, along(o, o.r * .85 + .06)]).filter(q => q[1] !== null && q[1] < far).sort((a, b) => a[1] - b[1])) { if (guards(o, d, true)) { stop = o; far = l; break; } if (o.side === 'prop') { far = l; hurt(o, 2, d, b.id, 'ray'); break; } if (!hit.has(o.id)) { hit.add(o.id); hurt(o, 2, d, b.id, 'ray'); } }
    x += d[0] * far; z += d[1] * far; pts.push([x, z]); if (!stop) break; say('bounce', { who: stop.id, x, z, y: 1.15 }); const f = heading(stop.yaw), k = 2 * (d[0] * f[0] + d[1] * f[1]); d = [d[0] - k * f[0], d[1] - k * f[1]]; from = stop; } say('ray', { who: b.id, foe: b.side === 'foe', pts, x: b.x, z: b.z }); };
  // The credits. Whatever they reach, they roll over. Penny can put her back against them, if they are near enough.
  let front = F.front; const boss = front === undefined ? null : B.find(b => b.id === 'credits'), hp0 = boss?.hp, pen = B.find(b => b.id === 'pen');
  const W = F.rock, inWell = (x, z, r) => Math.hypot(x - W.x, z - W.z) < W.r + r;
  for (let i = 0; i <= STEPS; i++) {
    t = i / HZ; const dt = 1 / HZ;
    if (boss && live(boss)) { const lost = hp0 - boss.hp, held = pen && live(pen) && pen.act === 'brace' && pen.x > front && pen.x - front < ROLL.reach && Math.sin(pen.yaw) < -.5; if (held && Math.abs(t - ROLL.t0) < .5 / HZ) say('hold', { who: 'pen', x: pen.x, z: pen.z }); const u = clamp((t - ROLL.t0) / (ROLL.t1 - ROLL.t0), 0, 1); front = Math.max(ROLL.from - .4, F.front - lost * ROLL.back * clamp(t * 1.2, 0, 1) + (held ? 0 : ROLL.step * u)); boss.x = front;
      for (const o of B) if (o !== boss && o.hp > 0 && !o.ink && o.x - o.r < front) { o.x = Math.min(front + o.r, F.set.floor.x + .6); if (o.side === 'hero' && !o.rolled) { o.rolled = true; hurt(o, 2, [1, 0], 'credits', 'credits'); if (live(o)) o.push = { x: 3, z: 0, end: t + .25 }; } } }
    for (const b of B) {
      const T = t - (b.lag || 0), at = q => Math.abs(T - q) < .5 / HZ;
      if (b.push && t < b.push.end) { const x = b.x + b.push.x * dt, z = b.z + b.push.z * dt; if (!blocked(b, x, z) && !inWell(x, z, b.r)) { b.x = clamp(x, -F.set.floor.x, F.set.floor.x); b.z = clamp(z, F.set.floor.z0, F.set.floor.z1); } }
      if (b.fuse && t >= b.fuse) { b.fuse = 0; say('boom', { who: b.id, x: b.x, z: b.z }); for (const o of B) { const dx = o.x - b.x, dz = o.z - b.z, l = Math.hypot(dx, dz) || .01, d = [dx / l, dz / l]; if (o === b || !near(o) || l > BOOM.r + o.r * .6) continue; if (o.side === 'prop') continue; if (guards(o, d)) { say('block', { who: o.id, x: o.x, z: o.z }); continue; } hurt(o, o.id === 'stack' ? 3 : 2, d, 'wash', 'boom'); if (!BIG(o.id) && live(o)) o.push = { x: d[0] * 3, z: d[1] * 3, end: t + .2 }; } }
      const f = out(b.yaw); if (!live(b)) { track(b, i); continue; }
      if (b.act === 'slash') { if (T > .2 && T <= .6) { const x = b.x + f[0] * 3.2 * dt, z = b.z + f[1] * 3.2 * dt; if (!blocked(b, x, z) && !inWell(x, z, b.r)) { b.x = x; b.z = z; } }
        if (at(.75)) { say('swing', { who: b.id }); for (const o of B) if (o.side === 'foe' && near(o)) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz); if (d < 1.35 + o.r && (dx * f[0] + dz * f[1]) / d > .45) hurt(o, 2, [dx / d, dz / d], b.id, 'slash'); } } }
      else if (b.act === 'toll' && at(.9)) {
        say('toll', { who: b.id, x: b.x, z: b.z }); for (const o of B) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz) || .01; if (o === b || o.side === 'hero' || !near(o) || d > TOLL + o.r) continue; if (!BIG(o.id)) { o.push = { x: dx / d * 4, z: dz / d * 4, end: t + .3 }; if (o.act === 'lunge') o.run = 0; } if (o.side === 'foe') hurt(o, 1, [dx / d, dz / d], b.id, 'toll'); }
        for (const s of S) { const dx = s.x - b.x, dz = s.z - b.z; if (!s.gone && Math.hypot(dx, dz) < TOLL) { s.yaw = Math.atan2(dx, dz); s.skip = b.id; s.owner = b.id; } }
      }
      else if (b.act === 'knife' && at(.3)) toss('knife', b); else if (b.act === 'skip' && at(.35)) toss('ball', b); else if (b.act === 'hush' && at(.15)) say('hush', { who: b.id, ...hush }); else if (b.act === 'spark' && at(.5)) fire('spark', b); else if (b.act === 'hook' && at(.3)) toss('hook', b); else if (b.act === 'shine' && at(.5) || b.act === 'ray' && at(1)) ray(b);
      else if (b.act === 'leap') { if (T > .15 && T <= LEAP.at) { const v = LEAP.d / (LEAP.at - .15) * dt; b.x = clamp(b.x + f[0] * v, -F.set.floor.x, F.set.floor.x); b.z = clamp(b.z + f[1] * v, F.set.floor.z0, F.set.floor.z1); b.y = Math.sin(clamp((T - .15) / (LEAP.at - .15), 0, 1) * Math.PI) * 1.7; } else b.y = 0;
        if (at(LEAP.at)) { b.y = 0; say('land', { who: b.id, x: b.x, z: b.z }); for (const o of B) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz) || .01; if (o.side === 'foe' && near(o) && d < LEAP.r + o.r) hurt(o, 2, [dx / d, dz / d], b.id, 'land'); } } }
      else if (b.act === 'sing' && at(.65)) { say('sing', { who: b.id, x: b.x, z: b.z }); for (const o of B) { const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz) || .01, n = [dx / d, dz / d]; if (o === b || BIG(o.id) || !near(o) || d > SING + o.r) continue; if (guards(o, n)) { say('block', { who: o.id, x: o.x, z: o.z }); continue; } o.push = { x: n[0] * 4, z: n[1] * 4, end: t + .3 }; if (o.side === 'hero') hurt(o, 1, n, b.id, 'sing'); } }
      else if (b.act === 'dive') {
        // Down a lane, from the river to the spot it wants, and a long moment on the floor. Anything solid in the lane stops it early.
        const X = b.x0 ??= b.x, Z = b.z0 ??= b.z, was = b.s ?? -FAR; b.stop ??= 0; b.s = t < DIVE ? Math.min(b.stop, -FAR + FAR * t / DIVE) : t < 1.75 ? Math.min(b.stop, b.s) : b.s + 9 * dt; b.y = t < .3 ? 2.1 * (1 - t / .3) ** 1.5 : t < 1.75 ? 0 : 9 * (t - 1.75) ** 1.4; b.x = X + f[0] * b.s; b.z = Z + f[1] * b.s; b.done ||= new Set();
        if (b.y < 1 && t < DIVE + .02 && !b.hit) for (const o of B) { if (o === b || !near(o) || b.done.has(o.id)) continue; const dx = o.x - X, dz = o.z - Z, l = dx * f[0] + dz * f[1], w = Math.abs(dx * f[1] - dz * f[0]); if (w > LANE + o.r * .5 || l < was - .5 || l > b.s + 1.2 + o.r * .5) continue; b.done.add(o.id); if (o.side === 'prop' || guards(o, f)) { say(o.side === 'prop' ? 'crash' : 'block', { who: o.id, x: o.x, z: o.z }); b.hit = true; b.stop = b.s; hurt(b, o.side === 'prop' ? 2 : 1, [-f[0], -f[1]], 'wash', 'crash'); break; } hurt(o, 3, f, b.id, 'dive'); }
        if (at(DIVE)) say('splash', { who: b.id, x: b.x, z: b.z });
      }
      else if (b.act === 'hop') {
        // Straight on until it meets somebody. A shield sends it back the way it came, and then it is everybody else's problem.
        const red = kin(b.id) === 'red', T0 = T - HOP.t0; b.y = 0; if (T0 > 0 && T < HOP.t1 && !b.done && !b.push) { b.y = Math.abs(Math.sin(T0 * 7.5)) * .32; const q = HOP[kin(b.id)] * slow(b.x, b.z) * dt, x = b.x + f[0] * q, z = b.z + f[1] * q, o = B.find(o => o !== b && near(o) && Math.hypot(o.x - x, o.z - z) < (o.r + b.r) * .92 && Math.hypot(o.x - x, o.z - z) < Math.hypot(o.x - b.x, o.z - b.z));
          if (o && o.side !== 'prop' && guards(o, f)) { b.yaw = wrap(b.yaw + Math.PI); b.sent = true; say('bounce', { who: o.id, x: b.x, z: b.z, y: .6 }); }
          else if (o || inWell(x, z, b.r)) { b.done = true; b.y = 0; if (red) { b.hp = 0; b.fuse = t + .02; say('fall', { who: b.id, x: b.x, z: b.z }); } else if (o && (o.side === 'hero' || b.sent)) hurt(o, 1, f, b.id, 'bump'); else if (o) say('thud', { who: o.id, x: o.x, z: o.z, kind: 'bump' }); }
          else { b.x = clamp(x, -F.set.floor.x, F.set.floor.x); b.z = clamp(z, F.set.floor.z0, F.set.floor.z1); } } }
      else if (b.act === 'topple' && at(TOPPLE.at)) {
        // As long as it is tall, and it is as tall as it has hearts. The first solid thing in the way breaks its fall.
        const L = TOPPLE.reach(b.hp), row = B.filter(o => o !== b && near(o)).map(o => { const dx = o.x - b.x, dz = o.z - b.z; return { o, l: dx * f[0] + dz * f[1], w: Math.abs(dx * f[1] - dz * f[0]) }; }).filter(q => q.l > .3 && q.l < L + q.o.r * .5 && q.w < TOPPLE.w + q.o.r * .6).sort((p, q) => p.l - q.l); let end = L;
        for (const { o, l } of row) { if (o.side === 'prop' || guards(o, f)) { end = l; say(o.side === 'prop' ? 'crash' : 'block', { who: o.id, x: o.x, z: o.z }); hurt(b, o.side === 'prop' ? 2 : 1, [-f[0], -f[1]], 'wash', 'crash'); break; } hurt(o, 3, f, b.id, 'topple'); }
        say('topple', { who: b.id, x: b.x, z: b.z, yaw: b.yaw, l: end }); }
      else if (b.act === 'comb' && at(.4)) BARS.forEach((w, n) => fire('bar', b, 0, n || '', w));
      else if (b.act === 'zig' && T > ZIG.t0 && T <= ZIG.t0 + ZIG.leg * 3 && !b.done) {
        const leg = Math.min(2, Math.floor((T - ZIG.t0) / ZIG.leg)), d = heading(b.yaw + (leg % 2 ? -ZIG.a : ZIG.a)), v = ZIG.v * dt * slow(b.x, b.z), x = b.x + d[0] * v, z = b.z + d[1] * v, o = B.find(o => o !== b && near(o) && o !== boss && Math.hypot(o.x - x, o.z - z) < (o.r + b.r) * .92 && Math.hypot(o.x - x, o.z - z) < Math.hypot(o.x - b.x, o.z - b.z));
        if (o || inWell(x, z, b.r)) { b.done = true; if (o && o.side !== 'prop' && !guards(o, d)) hurt(o, 2, d, b.id, 'zig'); else { say(o && o.side !== 'prop' ? 'block' : 'crash', { who: (o || b).id, x: (o || b).x, z: (o || b).z }); hurt(b, o && o.side !== 'prop' ? 1 : 2, [-d[0], -d[1]], 'wash', 'crash'); } } else { b.x = clamp(x, -F.set.floor.x, F.set.floor.x); b.z = clamp(z, F.set.floor.z0, F.set.floor.z1); } }
      else if (b.act === 'wheel' && T > WHEEL.t0 && T < WHEEL.t1 && !b.done) {
        b.yaw += WHEEL.curl * dt * slow(b.x, b.z); const d = heading(b.yaw), v = WHEEL.v * dt * slow(b.x, b.z), x = b.x + d[0] * v, z = b.z + d[1] * v; b.over ||= new Set();
        const o = B.find(o => o !== b && near(o) && o !== boss && !b.over.has(o.id) && Math.hypot(o.x - x, o.z - z) < (o.r + b.r) * .92), wall = z < F.set.floor.z0 - .3 || z > F.set.floor.z1 + .3 || Math.abs(x) > F.set.floor.x + .3; if (o && o.side !== 'prop' && !guards(o, d)) { b.over.add(o.id); hurt(o, 2, d, b.id, 'wheel'); if (live(o)) o.push = { x: d[1] * 3, z: -d[0] * 3, end: t + .2 }; }
        if (wall || inWell(x, z, b.r) || o && (o.side === 'prop' || guards(o, d))) { b.done = true; say(o && o.side !== 'prop' ? 'block' : 'crash', { who: (o || b).id, x: (o || b).x, z: (o || b).z }); hurt(b, o && o.side !== 'prop' ? 1 : 2, [-d[0], -d[1]], 'wash', 'crash'); } else { b.x = x; b.z = z; } }
      else if (b.act === 'shove' && at(SHOVE.at)) {
        say('shove', { who: b.id, x: b.x, z: b.z }); for (const o of B) { const dx = o.x - b.x, dz = o.z - b.z, l = Math.hypot(dx, dz) || .01; if (o === b || !near(o) || l > SHOVE.d + o.r || (dx * f[0] + dz * f[1]) / l < .45) continue; if (!BIG(o.id)) o.push = { x: f[0] * 5.5, z: f[1] * 5.5, end: t + .42 }; if (o.act === 'zig' || o.act === 'wheel') o.done = true; if (o.side === 'foe') hurt(o, 1, f, b.id, 'shove'); }
        for (const q of S) { const dx = q.x - b.x, dz = q.z - b.z, l = Math.hypot(dx, dz) || .01; if (!q.gone && l < SHOVE.d + .3 && (dx * f[0] + dz * f[1]) / l > .2) { q.yaw = b.yaw; q.owner = b.id; q.skip = b.id; q.met = null; } } }
      else if (b.act === 'stroll') { if (T > .3 && T < 1.8 && !b.held) { const x = b.x + f[0] * .55 * dt, z = b.z + f[1] * .55 * dt; if (!blocked(b, x, z) && !inWell(x, z, b.r)) { b.x = clamp(x, -F.set.floor.x, F.set.floor.x); b.z = clamp(z, F.set.floor.z0, F.set.floor.z1); } } }
      else if (b.act === 'paper' && at(.4)) fire('paper', b); else if (b.act === 'fold' && at(.35)) toss('plane', b);
      else if (b.act === 'paint' && at(.2)) { const pts = WALL.map(([w, l]) => [b.x + f[0] * l + f[1] * w, b.z + f[1] * l - f[0] * w]); pts.forEach(([x, z], n) => B.push({ id: b.id + 'ink' + n, ink: true, side: 'prop', hp: 1, max: 1, r: .3, x, z, yaw: b.yaw, y: 0 })); say('paint', { who: b.id, x: pts[1][0], z: pts[1][1], yaw: b.yaw, ghost: !!b.team }); }
      else if (b.act === 'heave' && at(HEAVE.at)) { const x = b.x + f[0] * HEAVE.d, z = b.z + f[1] * HEAVE.d; say('heave', { who: b.id, x, z, ghost: !!b.team }); for (const o of B) if (o.side === 'foe' && near(o) && Math.hypot(o.x - x, o.z - z) < HEAVE.r + o.r) { hurt(o, 2, f, b.id, 'heave'); const dx = b.x - o.x, dz = b.z - o.z, l = Math.hypot(dx, dz) || .01; if (!BIG(o.id) && live(o) && l > 1.1) o.push = { x: dx / l * 6, z: dz / l * 6, end: t + (l - 1) / 6 }; } }
      else if (b.act === 'snip' && at(SNIP.at)) {
        // Two blades, and everything between them, unless there is something solid in the way.
        say('snip', { who: b.id, x: b.x, z: b.z, yaw: b.yaw, ghost: !!b.team }); let blunt = null; for (const o of B.filter(o => o !== b && near(o)).map(o => ({ o, dx: o.x - b.x, dz: o.z - b.z }))) { const l = Math.hypot(o.dx, o.dz) || .01, d = [o.dx / l, o.dz / l], a = Math.abs(wrap(Math.atan2(o.dx, o.dz) - b.yaw)); if (l > SNIP.r + o.o.r || a > SNIP.a + Math.asin(Math.min(1, o.o.r * .6 / l))) continue; if (cover(o.o, d, l, 0, b.x, b.z)) continue; if (o.o.side === 'prop' || guards(o.o, d)) { if (!blunt || l < blunt.l) blunt = { o: o.o, l, d }; if (guards(o.o, d)) say('block', { who: o.o.id, x: o.o.x, z: o.o.z }); continue; } hurt(o.o, 2, d, b.id, 'snip'); }
        if (blunt && !b.team) { if (blunt.o.side === 'prop') say('crash', { who: b.id, x: blunt.o.x, z: blunt.o.z }); hurt(b, blunt.o.side === 'prop' ? 2 : 1, [-blunt.d[0], -blunt.d[1]], 'wash', 'crash'); }
      }
      else if (b.act === 'wave') {
        // A wave with a front as wide as the pier. Whoever has something solid between them and it stays dry.
        const s = (T - WAVE.t0) * WAVE.v, X = b.wx ??= b.x, Z = b.wz ??= b.z; b.wet ||= new Set(); if (at(WAVE.t0)) say('wave', { who: b.id, x: X, z: Z, yaw: b.yaw, ghost: !!b.team });
        if (T > WAVE.t0) for (const o of B) { if (o === b || !near(o) || b.wet.has(o.id)) continue; const dx = o.x - X, dz = o.z - Z, l = dx * f[0] + dz * f[1], w = dx * f[1] - dz * f[0]; if (l < .2 || l > s || Math.abs(w) > WAVE.w + o.r * .4) continue; b.wet.add(o.id); if (o.side === 'prop') { if (!o.ink) say('thud', { who: o.id, x: o.x, z: o.z, kind: 'wave' }); continue; } if (guards(o, f)) { say('block', { who: o.id, x: o.x, z: o.z }); if (!b.team) hurt(b, 1, [-f[0], -f[1]], 'wash', 'guard'); continue; } if (cover(o, f, l, w, X, Z, true)) { say('dry', { who: o.id, x: o.x, z: o.z }); continue; } hurt(o, 2, f, b.id, 'wave'); if (!BIG(o.id) && live(o)) o.push = { x: f[0] * 3.4, z: f[1] * 3.4, end: t + .3 }; }
      }
      else if (b.act === 'blots') for (const [l, q] of BLOTS) { if (!at(q)) continue; const x = b.x + f[0] * l, z = b.z + f[1] * l; say('blot', { who: b.id, x, z, ghost: !!b.team }); for (const o of B) if (o !== b && near(o) && Math.hypot(o.x - x, o.z - z) < BLOT + o.r * .3) { if (o.act === 'guard') { say('block', { who: o.id, x: o.x, z: o.z }); continue; } hurt(o, 2, f, b.id, 'blot'); } }
      else if (b.act === 'fan' && at(.45)) FAN.forEach((a, n) => fire('needle', b, a, n ? n + 1 : ''));
      else if (b.act === 'roll') {
        // A bed that does not stop. Whoever it meets goes with it, as far as the first wall.
        if (T > .5 && !b.done) { const v = 5.4 * dt * slow(b.x, b.z), x = b.x + f[0] * v, z = b.z + f[1] * v, L = F.set.floor, o = b.load, lead = o ? o.r * 2 + b.r : b.r, tx = b.x + f[0] * lead, tz = b.z + f[1] * lead, wall = Math.abs(tx) > L.x + .3 && tx * f[0] > 0 || tz > L.z1 + .3 && f[1] > 0 || tz < L.z0 - .3 && f[1] < 0 || !W.low && inWell(o ? o.x : b.x, o ? o.z : b.z, o ? o.r : b.r), hit = B.find(q => q !== b && q !== o && near(q) && Math.hypot(q.x - (o || b).x, q.z - (o || b).z) < q.r + (o || b).r && (q.x - b.x) * f[0] + (q.z - b.z) * f[1] > 0);
          if (hit && !o && guards(hit, f)) { say('block', { who: hit.id, x: hit.x, z: hit.z }); hurt(b, 1, [-f[0], -f[1]], 'wash', 'guard'); b.done = true; } else if (hit && !o && hit.side !== 'prop' && !BIG(hit.id)) { b.load = hit; hit.held = true; hit.push = null; if (hit.act === 'lunge') hit.run = 0; say('scoop', { who: hit.id, x: hit.x, z: hit.z }); }
          else if (hit || wall) { b.done = true; say('crash', { who: b.id, x: (o || b).x, z: (o || b).z }); hurt(b, hit?.side === 'prop' ? 2 : 1, [-f[0], -f[1]], 'wash', 'crash'); if (o) { o.held = false; hurt(o, 2, f, b.id, 'crush'); } if (hit && hit.side !== 'prop') hurt(hit, 1, f, b.id, 'crush'); }
          else { b.x = x; b.z = z; if (o) { o.x = clamp(x + f[0] * (b.r + o.r), -L.x, L.x); o.z = clamp(z + f[1] * (b.r + o.r), L.z0, L.z1); } } }
      } else if (b.act === 'sweep') {
        // One long arm of peel, round from where it points. A backward turn winds it the other way. Anything solid stops it.
        const way = F.back ? -1 : 1, k = clamp((t - SWEEP.t0) / (SWEEP.t1 - SWEEP.t0), 0, 1), A0 = b.a0 ??= b.yaw, was = b.arc || 0; b.done ||= new Set(); if (!b.stop) { b.arc = SWEEP.a * k * k * (3 - 2 * k); for (const o of B.filter(o => o !== b && near(o) && !b.done.has(o.id)).map(o => [o, wrap(Math.atan2(o.x - b.x, o.z - b.z) - A0) * way]).map(([o, a]) => [o, a < -.3 ? a + TURNS : a]).sort((p, q) => p[1] - q[1])) { const [q, a] = o, l = Math.hypot(q.x - b.x, q.z - b.z); if (l > REACH + q.r * .5 || k <= 0 || a > b.arc + q.r * .6 / Math.max(l, .7) || a < was - .12) continue; b.done.add(q.id); const g = A0 + a * way, d = [Math.cos(g) * way, -Math.sin(g) * way]; if (q.side === 'prop' || guards(q, d)) { b.stop = true; b.arc = Math.max(0, a - .1); say(q.side === 'prop' ? 'crash' : 'block', { who: q.id, x: q.x, z: q.z }); hurt(b, q.side === 'prop' ? 2 : 1, [-d[0], -d[1]], 'wash', 'crash'); break; } hurt(q, 2, d, b.id, 'sweep'); if (!BIG(q.id) && live(q)) q.push = { x: d[0] * 3, z: d[1] * 3, end: t + .25 }; } } b.yaw = A0 + b.arc * way; if (at(SWEEP.t0)) say('sweep', { who: b.id, x: b.x, z: b.z });
      }
      else if (b.act === 'mend' && at(1.1)) { say('mend', { who: b.id, x: b.x, z: b.z }); for (const o of B) if (o.side === 'hero' && o.hp < o.max && Math.hypot(o.x - b.x, o.z - b.z) < MEND) { const n = Math.min(2, o.max - o.hp); o.hp += n; say('heal', { who: o.id, dmg: n, x: o.x, z: o.z }); } for (const o of B) if (o.side === 'ward' && live(o) && !o.woke && Math.hypot(o.x - b.x, o.z - b.z) < MEND) { o.hp = 0; say('rest', { who: o.id, x: o.x, z: o.z }); } }
      else if (b.act === 'dash' && T > .2 && T <= .8) { b.cut ||= new Set(); const x = b.x + f[0] * 7 * dt, z = b.z + f[1] * 7 * dt; if (!inWell(x, z, b.r) && Math.abs(x) < 6 && z > -4 && z < 4) { b.x = x; b.z = z; } for (const o of B) if (o.side === 'foe' && near(o) && !b.cut.has(o.id) && Math.hypot(o.x - b.x, o.z - b.z) < o.r + b.r + .12) { b.cut.add(o.id); hurt(o, 1, f, b.id, 'dash'); } }
      else if (b.act === 'lunge' && b.run > 0) {
        const s = 4.2 * dt * slow(b.x, b.z); b.x += f[0] * s; b.z += f[1] * s; b.run -= s; const k = clamp((b.leap - b.run) / b.leap, 0, 1); b.y = Math.max(0, Math.sin(k * Math.PI)) * .75;
        const o = B.find(o => o !== b && near(o) && Math.hypot(o.x - b.x, o.z - b.z) < o.r + b.r - .08); if (o) { const d = f; if (guards(o, d)) { say('block', { who: o.id, x: o.x, z: o.z }); hurt(b, 1, [-d[0], -d[1]], o.id, 'guard'); } else hurt(o, 3, d, b.id, 'bite'); b.run = 0; }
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
      if (s.curl) { const o = SHOT[s.kind].straight || 0, u = (s.flown = (s.flown || 0) + dt * slow(s.x, s.z)) % (o + Math.PI / Math.abs(s.curl)); if (u >= o) s.yaw += s.curl * dt * slow(s.x, s.z); } // a paper plane goes straight, round, straight back and round
      const d = heading(s.yaw), v = s.v * dt * slow(s.x, s.z); s.x += d[0] * v; s.z += d[1] * v; track(s, i);
      // The ball: off people, off walls, off everything. Wick catches it if it comes home.
      const hop = (nx, nz) => { const k = 2 * (d[0] * nx + d[1] * nz); if (k < 0) s.yaw = Math.atan2(d[0] - k * nx, d[1] - k * nz); if (--s.hops < 0) s.gone = true; else say('hop', { x: s.x, z: s.z }); };
      if (s.kind === 'ball') { const L = F.set.floor, w = Math.abs(s.x) > L.x + .5 ? [-Math.sign(s.x), 0] : s.z < L.z0 - .5 ? [0, 1] : s.z > L.z1 + .5 ? [0, -1] : null; if (w && d[0] * w[0] + d[1] * w[1] < 0) { hop(...w); continue; } }
      if (s.kind === 'plane') { const w = B.find(b => b.id === s.owner); if (w && t - s.t0 > 1 && Math.hypot(w.x - s.x, w.z - s.z) < .5) { s.gone = true; say('catch', { who: w.id, x: s.x, z: s.z }); continue; } s.done ||= new Set(); for (const o of B) if (o.side === 'foe' && near(o) && !s.done.has(o.id) && Math.hypot(o.x - s.x, o.z - s.z) < o.r + s.r) { s.done.add(o.id); hurt(o, s.dmg, d, s.owner, 'plane'); } continue; }
      // A line of somebody's name, as wide as it is long. It goes through everybody, and only a shield or something solid stops it.
      if (boss && s.x < front + .05 && d[0] < 0) { s.gone = true; if (live(boss) && (s.kind === 'line' || Math.abs(s.z - boss.z) < boss.r + s.r)) hurt(boss, s.dmg, d, s.owner, s.kind); continue; }
      if (s.kind === 'line') { s.met ||= new Set(); const wide = SHOT.line.wide; if (Math.abs(s.x) > 8 || Math.abs(s.z) > 7) { s.gone = true; continue; }
        for (const o of B) { if (o === boss || !near(o) || s.met.has(o.id) || s.skip === o.id || o.id === s.owner) continue; const dx = o.x - s.x, dz = o.z - s.z, l = dx * d[0] + dz * d[1], w = Math.abs(dx * d[1] - dz * d[0]); if (Math.abs(l) > o.r * .7 + .1 || w > wide + o.r * .5) continue; s.met.add(o.id); if (o.side === 'prop') { s.gone = true; say('thud', { who: o.id, x: o.x, z: o.z, kind: 'line' }); break; } if (guards(o, d, true)) { const f = heading(o.yaw), k = 2 * (d[0] * f[0] + d[1] * f[1]); s.yaw = Math.atan2(d[0] - k * f[0], d[1] - k * f[1]); s.skip = o.id; s.owner = o.id; s.met = new Set([o.id]); say('bounce', { who: o.id, x: s.x, z: s.z, y: s.y }); break; } if (s.owner !== 'credits' && o.side === 'hero') continue; hurt(o, 1, d, s.owner, 'line'); }
        if (s.gone) continue; const q = S.find(q => q !== s && !q.gone && q.owner !== s.owner && q.kind !== 'line' && Math.abs((q.x - s.x) * d[0] + (q.z - s.z) * d[1]) < .2 && Math.abs((q.x - s.x) * d[1] - (q.z - s.z) * d[0]) < wide); if (q && q.kind !== 'plane') { s.gone = q.gone = true; say('clash', { x: q.x, z: q.z, y: s.y }); } continue; }
      const o = B.find(b => near(b) && !(s.owner === b.id && t - s.t0 < .4) && s.skip !== b.id && Math.hypot(b.x - s.x, b.z - s.z) < b.r + s.r && (b.x - s.x) * d[0] + (b.z - s.z) * d[1] > -.1);
      if (o && s.kind === 'ball') { const n = Math.hypot(s.x - o.x, s.z - o.z) || .01, nx = (s.x - o.x) / n, nz = (s.z - o.z) / n; if (o.id === 'wick') { s.gone = true; say('catch', { who: 'wick', x: s.x, z: s.z }); continue; } if (o.side === 'foe') hurt(o, s.dmg, d, s.owner, 'ball'); s.skip = o.id; hop(nx, nz); continue; }
      if (o && s.kind === 'hook' && !guards(o, d, true)) { s.gone = true; if (o.side === 'foe') hurt(o, 1, d, s.owner, 'hook'); const w = B.find(b => b.id === s.owner) || wick, dx = w.x - o.x, dz = w.z - o.z, l = Math.hypot(dx, dz) || .01; if (!BIG(o.id) && o.hp > 0 && l > 1) { o.push = { x: dx / l * 6, z: dz / l * 6, end: t + (l - .95) / 6 }; if (o.act === 'lunge') o.run = 0; } say('hook', { who: o.id, x: o.x, z: o.z }); continue; }
      if (o) { if (guards(o, d, true)) { const f = heading(o.yaw), k = 2 * (d[0] * f[0] + d[1] * f[1]), x = d[0] - k * f[0], z = d[1] - k * f[1]; s.yaw = Math.atan2(x, z); s.skip = o.id; s.owner = o.id; say('bounce', { who: o.id, x: s.x, z: s.z, y: s.y }); } else { if (hurt(o, s.dmg, d, s.owner, s.kind) === 'through') { s.skip = o.id; continue; } s.gone = true; if (o.act === 'lunge' && o.run > 0) { o.run = 0; o.landed = t; } } }
      else if (!W.low && inWell(s.x, s.z, s.r)) { if (s.kind === 'ball') { const n = Math.hypot(s.x - W.x, s.z - W.z) || .01; hop((s.x - W.x) / n, (s.z - W.z) / n); continue; } s.gone = true; say('thud', { x: s.x, z: s.z, kind: s.kind }); }
      else { const q = S.find(q => q !== s && !q.gone && q.owner !== s.owner && Math.hypot(q.x - s.x, q.z - s.z) < q.r + s.r + .06); if (q) { s.gone = q.gone = true; say('clash', { x: s.x, z: s.z, y: s.y }); } }
    }
  }
  const end = {}; for (const b of B) end[b.id] = { x: b.x, y: b.y, z: b.z, yaw: b.yaw, hp: b.hp }; return { tracks: all, events, end, hush, hushes, front };
}
