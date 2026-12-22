// The battle that is nothing but menus, the way it was before you. Your hands are gone; there is a list, and a cursor.
// It wins itself every time and starts again. The way out is the line at the bottom with nothing on it.
import { BLANK, LOOSE, DISHES } from './camp.js';
import { clamp, smooth } from './math.js';
const HERO = ['odile', 'bram', 'wick'], SECOND = { odile: 'Guard', bram: 'Heal', wick: 'Steal' }, FULL = { odile: 412, bram: 256, wick: 180 }, AT = { odile: [1.9, -1.7], bram: [2.45, -.55], wick: [3.0, .6] }, SPOTS = [[-1.7, -1.5], [-2.7, -.2], [-2.0, 1.0], [-3.5, -1.6]], LETTER = 'ABCD', HUES = ['lump', 'dusk0', 'dusk1', 'dusk2'];
export class Old {
  constructor(G, done) { this.G = G; this.done = done; this.t = 0; this.wave = 0; this.count = 9113; this.hp = { ...FULL }; this.free = {}; this.foes = []; this.beats = []; this.line = ''; this.lineT = 0; this.hop = null; this.used = {}; this.turn = 0; this.spawn(); }
  // One line of the window at the top, and what happens while it is up.
  beat(text, go, len = 1.15) { this.beats.push({ text, go, len }); }
  spawn() {
    this.wave++; this.count++; const n = Math.min(4, this.wave + 1); this.foes = SPOTS.slice(0, n).map(([x, z], i) => ({ id: 'LUMP ' + LETTER[i], x, z, hp: 26 + this.wave * 3, hue: HUES[(i + this.wave - 1) % 4], hurt: 0, down: 0 })); this.turn = 0; this.G.snd.old(); this.G.snd.one('swirl', .6); this.G.fade = 0;
    this.beat(n === 2 ? 'LUMP A and LUMP B appear!' : `${n} LUMPS appear!`, null, 1.5); if (this.wave === 1) this.beat('What will ODILE do?', null, .9); if (this.wave === 2) this.beat('Another battle! They come from nowhere.', null, 1.6); if (this.wave === 3) this.beat('The last line on the menu has nothing on it.', null, 1.9); if (this.wave > 3) this.beat('Somebody could say something. On the last line.', null, 1.9);
  }
  get left() { return this.foes.filter(f => f.hp > 0); }
  name(h) { return this.free[h] ? h[0].toUpperCase() + h.slice(1) : h.toUpperCase(); }
  strike(h, dmg) { const f = this.left[0]; if (!f) return; this.hop = { who: h, t: 0, to: f }; f.due = { dmg, t: .34 }; }
  tick(dt) {
    const G = this.G; this.t += dt; this.lineT += dt; if (this.hop && (this.hop.t += dt) > .8) this.hop = null;
    for (const f of this.foes) { f.hurt = Math.max(0, f.hurt - dt * 2.4); if (f.due && (f.due.t -= dt) <= 0) { f.hp -= f.due.dmg; f.hurt = 1; G.pop(String(f.due.dmg), '#f4f4ff', [f.x, 1.2, f.z], 1.1); G.snd.one('hit', .45); f.due = null; } if (f.hp <= 0 && !f.due) { if (!f.down) G.snd.one('fall', .4); f.down = Math.min(1, f.down + dt * 1.6); } }
    if (G.menu || G.talk) return; if (this.now) { if ((this.now.len -= dt) > 0) return; this.now = null; }
    const b = this.beats.shift(); if (b) { this.now = b; this.line = b.text; this.lineT = 0; b.go?.(); return; } this.next();
  }
  next() {
    if (HERO.every(h => this.free[h])) return this.done(); if (this.foes.some(f => f.due)) return; if (!this.left.length) return this.won(); if (this.turn < 3) return this.act(HERO[this.turn++]);
    // Their turn. They have never once meant it.
    this.turn = 0; this.left.forEach((f, i) => { const h = HERO[(i + this.wave + (this.k = (this.k || 0) + 1)) % 3]; this.beat(`${f.id} bounces into ${this.name(h)}.`, () => { const d = 1 + (i + this.wave) % 3; f.go = this.t; this.hp[h] = Math.max(1, this.hp[h] - d); this.G.pop(String(d), '#f4f4ff', [AT[h][0], 1.5, AT[h][1]], 1); this.G.snd.one('ow', .3); }, .85); });
  }
  won() { if (this.told) { this.told = false; return this.spawn(); } this.told = true; this.G.snd.won(); this.beat('Victory!', null, 1.3); this.beat(`Won ${this.wave + 1} EXP. Won 1 G.`, null, 1.2); this.beat(`Battles won: ${this.count.toLocaleString('en-US')}`, null, 1.5); }
  act(h) {
    if (this.free[h]) { const L = LOOSE[h], i = this.used[h] = ((this.used[h] ?? -1) + 1) % L.length; this.beat(L[i], () => { if (h !== 'bram') this.strike(h, h === 'odile' ? 12 : 9); }, 1.6); return; }
    const G = this.G, N = h.toUpperCase(), shut = f => () => { G.menu = null; f(); }, own = Object.keys(DISHES).filter(k => G.mem.heard['f_' + k] && !this.used[k]), items = [{ label: this.free.wick ? 'Att ck' : 'Attack', go: shut(() => { this.beat(this.free.wick ? `${N} att cks!` : `${N} attacks!`, () => this.strike(h, 11 + (this.t * 7 | 0) % 6)); }) },
      { label: SECOND[h], go: shut(() => { if (h === 'odile') this.beat('ODILE guards. Nothing was coming.'); else if (h === 'bram') { this.beat('BRAM heals. HP +12.', () => { for (const k of HERO) this.hp[k] = Math.min(FULL[k], this.hp[k] + 12); G.snd.one('heal', .4); }); } else this.beat('WICK steals 1 G from LUMP A.', () => G.snd.one('take', .4)); }) },
      ...(own.length ? [{ label: 'Item', go: () => G.open(N, [...own.map(k => ({ label: DISHES[k][0], go: shut(() => { this.used[k] = true; this.beat(DISHES[k][1], () => { this.hp[h] = Math.min(FULL[h], this.hp[h] + 1); G.snd.one('take', .4); }, 1.8); }) })), { label: 'Back', go: shut(() => this.act(h)) }], { old: true }) }] : []),
      ...(this.wave > 1 ? [{ label: '', go: shut(() => { const was = G.mem.said['old_' + h]; delete G.mem.said['old_' + h]; G.say(BLANK[h], () => { if (G.mem.said['old_' + h]) { this.free[h] = true; G.snd.one('thaw', .5); G.save(); } else { if (was) G.mem.said['old_' + h] = was; this.beat(`${N} attacks!`, () => this.strike(h, 12)); } }); }) }] : [])];
    G.open(N, items, { old: true });
  }
  // Where everybody stands: in a line, facing left, with their backs straight.
  cast(c) { return HERO.map((id, i) => { const free = this.free[id], H = this.hop?.who === id ? this.hop : null, k = H ? smooth(0, .3, H.t) * (1 - smooth(.45, .8, H.t)) : 0, [x, z] = AT[id], look = free ? clamp(Math.atan2(this.G.head[0] - x, this.G.head[2] - z) + Math.PI / 2, -1.2, 1.2) : 0; return { id, x: x + (H ? (H.to.x + .9 - x) * k : 0) - (free ? .3 : 0), y: Math.sin(k * Math.PI) * .25, z: z + (H ? (H.to.z - z) * k : 0), yaw: -Math.PI / 2 + (free ? look * .6 : 0), c: { ...c, clock: free ? c.clock : 0, live: free ? 1 : 0, easy: free, look: free ? look * .4 : 0, talk: this.G.vis(id).talk, act: H && !free ? id === 'odile' ? 'slash' : id === 'wick' ? 'knife' : 'spark' : null, t: H ? H.t : 0 } }; }); }
}
