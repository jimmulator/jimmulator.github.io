// Can every set of lamps and glasses be solved, does it start unsolved, and how many answers are there? node test/light.mjs
import { LIGHTS, shine } from '../js/light.js'; import { Game } from '../js/game.js'; import { S } from '../js/land.js';
let bad = 0; const ok = (v, t) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', t); };
for (const p of LIGHTS) {
  const n = p.glass.length, all = []; for (let i = 0; i < 8 ** n; i++) { const t = p.glass.map((_, k) => (i >> (3 * k)) & 7); if (shine(p, t).done) all.push(t); }
  const start = p.glass.map(g => g.d), need = Math.min(...all.map(t => t.reduce((s, v, k) => s + ((v - start[k]) & 7), 0)));
  ok(!shine(p, start).done, `${p.id} starts dark`); ok(all.length > 0, `${p.id} can be solved: ${all.length} of ${8 ** n}, ${need} turns at the least, ${JSON.stringify(all.slice(0, 4))}`); ok(p.gate, `${p.id} has a gate`);
  for (const o of [...p.lamps, ...p.glass, ...p.eyes]) ok(S.floor(o.x, o.z, p.y + .5) === p.y + .02 || Math.abs(S.floor(o.x + .6, o.z, p.y + .5) - p.y) < .1, `${p.id}: something to stand on at ${o.x},${o.z}`);
  for (const [i, q] of p.glass.entries()) { const g = new Game(), n = Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4, x = q.x + Math.cos(a) * 1.3, z = q.z + Math.sin(a) * 1.3; if (!S.room(x, z, p.y + .4, p.y + 1.7)) return null; Object.assign(g.p, { x, y: p.y, z }); return g.reach([x, p.y + 1.6, z], [-Math.cos(a) * .97, -.23, -Math.sin(a) * .97])?.kind === 'turn'; }).filter(v => v !== null); ok(n.length > 5 && n.every(Boolean), `${p.id}: glass ${i} can be turned from ${n.length} sides`); }
  // Played through the game: turn each glass until it is right, and the gate goes up and stays up in the save.
  const g = new Game(); ok(!p.gate.open && !p.gate.box.off, `${p.id}: gate shut at first`); all[0].forEach((v, k) => { while (g.turns[p.id][k] !== v) g.turn(p, k); }); ok(p.gate.open && p.gate.box.off, `${p.id}: gate up`); const h = new Game(JSON.parse(JSON.stringify(g.save()))); ok(p.gate.open && h.shone[p.id].done, `${p.id}: still up after a load`); new Game();
}
console.log(bad ? bad + ' failed' : 'all lights ok'); process.exit(bad ? 1 : 0);
