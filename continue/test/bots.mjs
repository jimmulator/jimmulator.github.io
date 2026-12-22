// Is the fight fair? Plays it many times: someone who never touches anything, and people who try a few things and keep the best.
// usage: node test/bots.mjs
import { Fight, GEAR, PLAIN, TOUCHES } from '../js/fight.js'; import { rng } from '../js/math.js';
const score = F => { const e = F.next.end; let s = 0; for (const b of F.bodies) { const d = b.hp - e[b.id].hp; if (b.side === 'hero') s -= d * 1.0 + (b.hp > 0 && e[b.id].hp <= 0 ? 3 : 0); if (b.side === 'foe') s += d * 1.2 + (b.hp > 0 && e[b.id].hp <= 0 ? 2 : 0); } return s; };
let set = 'square', free = [], gear = PLAIN;
function play(tries, seed, touches = TOUCHES) {
  const F = new Fight(set, free, gear), R = rng(seed); let r = null, log = [], n = 0;
  while (!r && n < 40) {
    let best = null; const save = { ...F.orders };
    for (let k = 0; k <= tries; k++) { F.undo(); for (const id in F.kit) F.order(id, k ? F.kit[id][R() * 2 | 0].id : save[id]); if (k) { const T = F.things(); for (let i = 0; i < touches; i++) { const t = T[R() * T.length | 0], a = R() * 6.28, d = R() * .8; F.put(t, t.base.x + Math.cos(a) * d, t.base.z + Math.sin(a) * d, t.base.yaw + (R() * 2 - 1) * 1.57); } } const s = score(F); if (!best || s > best.s) best = { s, o: { ...F.orders }, m: F.things().map(t => [t.id, t.x, t.z, t.yaw]) }; }
    F.undo(); for (const id in best.o) F.order(id, best.o[id]); for (const [id, x, z, y] of best.m) F.put(F.get(id), x, z, y); log.push(best.s.toFixed(1)); r = F.finish(); n++; if (!r) F.setUp();
  }
  return { r, n, left: F.bodies.filter(b => b.side === 'hero').map(b => b.hp).join(''), log: log.join(' ') };
}
const show = (name, tries, touches) => { const g = Array.from({ length: tries ? 12 : 1 }, (_, i) => play(tries, i + 1, touches)), w = g.filter(x => x.r === 'win'); console.log(name.padEnd(28), `won ${w.length}/${g.length}`, `rounds ${(g.reduce((a, x) => a + x.n, 0) / g.length).toFixed(1)}`, 'hearts left', (g.reduce((a, x) => a + [...x.left].reduce((p, c) => p + +c, 0), 0) / g.length).toFixed(1), tries ? '' : g[0].log); };
// The last argument of `orchard` picks one kind of player, so that they can run side by side.
const all = () => { const only = process.argv[3]; if (only) return show(`tries ${only} things`, +only); show('touches nothing', 0); show('changes orders only', 8, 0); show('a few guesses (3)', 3); show('tries 10 things', 10); show('tries 60 things', 60); };
const which = process.argv[2];
// Every set of weapons, with no armor and with each set of it, has to be able to win every fight. usage: node test/bots.mjs gear square|inn|hollow|orchard|row [part] [of how many], so the parts can run side by side
if (which === 'gear') { set = process.argv[3]; const of = (h, slot) => Object.keys(GEAR).filter(g => GEAR[g].who === h && GEAR[g].slot === slot), H = Object.keys(PLAIN); for (let k = 0; k < 192; k++) { if (k % (+process.argv[5] || 1) !== (+process.argv[4] || 0)) continue; gear = Object.fromEntries(H.map((h, i) => [h, { weapon: of(h, 'weapon')[Math.floor(k / 4 ** i) % 4], armor: k > 63 ? of(h, 'armor')[k > 127 ? 1 : 0] : null }])); let tries = 20, g = [1, 2, 3].map(i => play(tries, i)); if (g.some(x => x.r !== 'win')) g = [1, 2, 3].map(i => play(tries = 40, i)); const n = g.filter(x => x.r === 'win').length; /* some mixes want a little more thought */ if (n < 3) process.exitCode = 1; console.log(`${set} ${Object.values(gear).map(x => x.weapon.padEnd(8)).join(' ')} ${['none ', 'first', 'later'][k / 64 | 0]} won ${n}/3 in ${g.map(x => x.n).join(' ')} rounds${tries > 20 ? ', thinking longer' : ''}`); } }
if (!which || which === 'square') { console.log('the square'); all(); } if (!which || which === 'inn') { set = 'inn'; console.log('the inn, nobody trusts you'); all(); free = ['odile', 'bram', 'wick']; console.log('the inn, everybody trusts you'); show('tries 10 things', 10); show('tries 60 things', 60); } if (!which || which === 'hollow') { set = 'hollow'; free = []; console.log('Cold Hollow, nobody trusts you'); all(); } if (!which || which === 'orchard') { set = 'orchard'; free = []; console.log('the orchard hospital, nobody trusts you'); all(); }
if (which === 'row') { set = 'row'; console.log('Penny Row, nobody trusts you'); all(); }
if (which === 'camp') { set = 'camp'; console.log('the fire on the map, nobody trusts you'); all(); }
if (which === 'castle') { set = 'castle'; console.log('the castle, nobody but Penny trusts you'); all(); }
