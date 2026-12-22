// The floors that want one line: how many answers has each, and does walking one lift the gate? node test/tiles.mjs
import { FLOORS, under, tread, beside, due } from '../js/tiles.js'; import { Game } from '../js/game.js'; import { S, DOORS } from '../js/land.js';
let bad = 0; const ok = (v, t) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', t); };
for (const f of FLOORS) {
  const N = f.tiles.map((t, i) => f.tiles.map((_, j) => j).filter(j => beside(t, f.tiles[j]))), found = [], line = [f.start], seen = new Set(line), go = () => { if (found.length > 50) return; if (line.length === f.tiles.length) { found.push([...line]); return; } for (const n of N[line.at(-1)]) { if (seen.has(n) || (f.tiles[n].mark && f.tiles[n].mark !== due(f, line))) continue; seen.add(n); line.push(n); go(); line.pop(); seen.delete(n); } }; go();
  ok(found.length > 0 && (f.id === 'walk1' || found.length < 4), `${f.id}: ${f.tiles.length} tiles, ${found.length} answers`); const d = DOORS.find(d => d.id === f.id), y = f.y; ok(d?.by === 'walk', `${f.id}: has a gate`);
  for (const t of f.tiles) { const g = S.floor(t.x, t.z, y + .5); ok(Math.abs(g - y) < .2 && S.room(t.x, t.z, y + .4, y + 1.7, .28 + .6), `${f.id}: room to stand at ${t.i},${t.j}`); }
  // Walked for real: a wrong turn first and back again, then the answer, tile by tile at a run.
  const g = new Game(), p = g.p, to = t => { for (let i = 0; i < 400 && Math.hypot(t.x - p.x, t.z - p.z) > .15; i++) { const l = Math.hypot(t.x - p.x, t.z - p.z), k = Math.min(l, .1) / l; S.walk(p, (t.x - p.x) * k, (t.z - p.z) * k, 1 / 72); g.tiles(1 / 72); } }, L = g.paths[f.id].line, A = found[0], T = f.tiles, s = T[f.start]; Object.assign(p, { x: s.x, z: s.z + f.size * .8, y: S.floor(s.x, s.z + f.size * .8, y + .5), air: 0, vy: 0 });
  to(s); ok(L.length === 1, `${f.id}: the line starts`); for (const i of A.slice(1, 5)) to(T[i]); ok(L.length === 5, `${f.id}: it grows`); for (const i of A.slice(1, 4).reverse()) to(T[i]); ok(L.length === 2, `${f.id}: walking back winds it in`);
  for (const i of A.slice(2)) to(T[i]); ok(d.open && d.box.off, `${f.id}: the gate goes up`); new Game(JSON.parse(JSON.stringify(g.save()))); ok(d.open, `${f.id}: still up after a load`); new Game(); ok(!d.open, `${f.id}: shut in a new game`);
  const q = T.findIndex(t => t.mark === 2); if (q >= 0) { const n = N[q].find(n => n !== f.start), l = [f.start, n]; ok(tread(f, l, q) === 'no' && l.length === 2, `${f.id}: a mark out of turn is refused`); }
}
console.log(bad ? bad + ' failed' : 'all floors ok'); process.exit(bad ? 1 : 0);
