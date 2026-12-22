// How it ends. Three ways, each a list of beats set to a piece of music, and nobody has to press anything.
import { FINISH, SAVED, HANDED } from './crown.js';
import { clamp, smooth } from './math.js';
const LEN = { finish: 76, save: 57, hands: 77 }, LINES = { finish: FINISH, save: SAVED, hands: HANDED }, ALL = ['odile', 'bram', 'wick', 'pen'], PI = Math.PI;
// Where people go: [when, x, z, which way they look once they are there].
const PATHS = {
  finish: { odile: [[1, 1.5, -7.0, PI]], bram: [[1.5, 2.5, -6.8, PI]], wick: [[0, -1.35, -7.1, PI]], pen: [[2, -2.3, -6.9, PI]] },
  save: { pen: [[.5, -1.9, -6.3, PI]], wick: [[.5, -2.4, -4.0, PI], [4, 1.7, -7.0, PI], [9, -2.4, -4.2, PI], [16, .4, -7.0, PI], [44, .9, -4.2, 0]], odile: [[1, 1.0, -6.4, PI], [37, 1.9, -5.4, .2]], bram: [[1.5, 2.4, -5.6, PI], [38, 3.0, -3.8, -.4]] },
  hands: { odile: [[1, -4.5, -1.2, .9], [21, -9.6, -1.0, -PI / 2], [31, -12.4, -1.6, -PI / 2], [44, -14.8, -1.7, -PI / 2], [62, -14.2, -1.3, PI / 2]], bram: [[1, -4.8, 1.4, 2.2], [23, -9.0, 1.2, -PI / 2], [34, -11.6, 1.7, -PI / 2], [46, -14.6, 2.2, -PI / 2], [62, -14.3, 1.9, PI / 2]], wick: [[0, -4.0, .0, PI / 2], [20.6, -10.4, .1, -PI / 2], [27, -13.6, -.4, -PI / 2], [40, -16.2, .4, -PI / 2], [57, -13.4, .1, PI / 2]], pen: [[1, -5.3, .3, PI / 2], [21.6, -9.6, .6, -PI / 2], [32, -13, .9, -PI / 2], [45, -15.4, .9, -PI / 2], [62, -14.0, .9, PI / 2]] },
};
export class Ending {
  constructor(G, kind, done) {
    this.G = G; this.kind = kind; this.done = done; this.t = 0; this.len = LEN[kind]; this.lines = [...LINES[kind]]; this.over = false; this.at = {}; for (const id of ALL) { const m = G.meetAt[id], a = G.now?.find(q => q.id === id); this.at[id] = { x: a?.x ?? m.x, z: a?.z ?? m.z, yaw: a?.yaw ?? m.yaw, v: 0 }; } this.caption = null;
    const [x, z, yaw] = { finish: [0, -4.9, 0], save: [-.7, -.6, 0], hands: [-1.7, .05, PI / 2] }[kind]; G.tilt = { finish: .12, save: .14, hands: .04 }[kind]; Object.assign(G.rig, { x, z, yaw }); G.moved = true; G.fade = 0; G.bubbles = []; G.snd.finale(kind);
  }
  tick(dt) {
    if (this.over) return; const G = this.G, was = this.t; this.t += dt; const t = this.t, past = s => was < s && t >= s;
    while (this.lines[0]?.[0] <= t) { const { who, text } = this.lines.shift()[1]; if (who) { G.bubbles = G.bubbles.filter(b => b.who !== who); G.bubbles.push({ who, text, t: 0, n: 0 }); } else this.caption = { text, t }; }
    if (this.caption && t > this.caption.t + 3.5) this.caption = null;
    for (const id of ALL) this.walk(id, dt);
    if (this.kind === 'save') for (const s of [3, 5, 7, 9, 11]) if (past(s + 1.2)) G.snd.one('set', .8, 1 - s * .03);
    if (this.kind === 'save' && past(19.5)) { G.snd.one('slam', .5, .7); G.buzz(0, .6, 200); G.buzz(1, .6, 200); } if (this.kind === 'save' && past(52)) G.snd.settle();
    // They have the controller now. The cursor is theirs.
    if (this.kind === 'hands') { if (past(70.6)) { G.open('Continue?', [{ label: 'No', go() {} }, { label: 'Yes', go() {} }], { auto: true }); } if (past(73.1) && G.menu?.auto) G.menu.sel = 1; if (past(74.6) && G.menu?.auto) G.menu = null; }
    if (t >= this.len) this.end();
  }
  end() { if (this.over) return; this.t = this.len; this.over = true; this.caption = null; if (this.G.menu?.auto) this.G.menu = null; this.G.bubbles = []; this.done(); }
  walk(id, dt) {
    const a = this.at[id]; let to = null; for (const p of PATHS[this.kind][id]) if (p[0] <= this.t) to = p; if (!to) return; const dx = to[1] - a.x, dz = to[2] - a.z, l = Math.hypot(dx, dz), v = Math.min(1.5, l * 2.5), turn = y => { let d = y - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); a.yaw += d * Math.min(1, dt * 5); };
    if (l > .03) { a.x += dx / l * v * dt; a.z += dz / l * v * dt; turn(l > .4 ? Math.atan2(dx, dz) : to[3]); } else turn(to[3]); a.v = clamp(l * 2, 0, 1);
  }
  cast(c) {
    const { G, t, kind } = this; return ALL.map(id => { const a = this.at[id], here = G.bubbles.some(b => b.who === id && b.t > 0 && b.n < b.text.length), d = Math.atan2(G.head[0] - a.x, G.head[2] - a.z) - a.yaw, f = Math.atan2(Math.sin(d), Math.cos(d)), glance = kind === 'finish' && (t > 60 || here && id !== 'bram') ? clamp(f, -1.1, 1.1) : Math.abs(f) < 1.4 ? f * .7 : 0, wave = kind === 'hands' && (t > 59 && t < 70 || t > 20.4 && t < 21.4) || kind === 'finish' && t > 63 && t < 67 && id !== 'bram' || kind === 'save' && t > 19.6 && t < 22; const V = G.vis(id); V.look += (glance - V.look) * .07;
      return { id, x: a.x, y: 0, z: a.z, yaw: a.yaw, c: { ...c, easy: true, look: V.look, talk: here ? 1 : 0, cheer: wave && (id !== 'bram' || kind === 'save'), walk: a.v, stride: G.clock * 10 } }; });
  }
  // What the sky, the king and the last door are doing.
  get look() { return LOOK[this.kind](this.over ? this.len : this.t); }
}
// The same sums give every place its look afterwards, by asking for the last moment of it.
export const LOOK = {
  finish: t => ({ sink: smooth(6, 62, t), night: smooth(46, 69, t), wall: smooth(0, 5, t), door: 1 - smooth(1, 4, t), end: smooth(71.2, 72.4, t), roll: t }),
  save: t => ({ shelf: t, side: smooth(12, 19.5, t), arms: smooth(20, 25, t), seated: smooth(24, 28, t), wall: smooth(0, 4, t), door: 1 - smooth(1, 4, t) }),
  hands: t => ({ beyond: t, wall: smooth(0, 6, t), door: 1, king: smooth(53, 72, t), arms: smooth(40, 48, t), night: smooth(59, 66, t) * .2 }),
};
export const STAY = { finish: LOOK.finish(70), save: LOOK.save(99), hands: { ...LOOK.hands(99), king: 0, night: 0, away: 1 } };
