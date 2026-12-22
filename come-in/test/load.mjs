// The pans in the Weight: can each set be filled, does it start wrong, and does it work when played? node test/load.mjs
import { WEIGHS, YOU } from '../js/weigh.js'; import { Game } from '../js/game.js'; import { S } from '../js/land.js';
let bad = 0; const ok = (v, t) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', t); };
for (const q of WEIGHS) {
  const n = q.pans.length, L = [...q.loads.map(l => l.n), YOU], fit = []; for (let i = 0; i < (n + 1) ** L.length; i++) { const at = L.map((_, k) => Math.floor(i / (n + 1) ** k) % (n + 1)), s = q.pans.map(() => 0); at.forEach((a, k) => { if (a) s[a - 1] += L[k]; }); if (s.every((v, k) => v === q.pans[k].want)) fit.push(at); }
  ok(fit.length > 0, `${q.id}: ${fit.length} ways to fill it, ${fit.filter(a => a.at(-1) === 0).length} without standing on it, ${JSON.stringify(fit[0])}`); ok(q.gate, `${q.id} has a gate`);
  for (const l of q.loads) ok(Math.abs(S.floor(l.x, l.z, l.y + .5) - l.y) < .05 && S.room(l.x, l.z, l.y + .3, l.y + 1.7), `${q.id}: weight ${l.n} lies on the floor at ${l.x},${l.z}`);
  for (const p of q.pans) ok(S.room(p.x, p.z, p.y + .5, p.y + 1.9, .3) && S.room(p.x, p.z + 2, p.y + .4, p.y + 1.7), `${q.id}: a pan can be reached`);
  const g = new Game(), own = q.loads.map(l => g.props.find(o => o.home && o.home[0] === l.x && o.home[2] === l.z)), tick = () => { g.weighed = 0; g.weights(.2); }; Object.assign(g.p, { x: q.pans[0].x, y: q.y, z: q.pans[0].z + 4, air: 0 }); tick(); ok(!q.gate.open, `${q.id}: shut at first`);
  const put = (o, p) => Object.assign(o, { x: p.x, y: p.y + .16, z: p.z, still: true }); fit[0].forEach((a, k) => { if (a && k < own.length) put(own[k], q.pans[a - 1]); }); if (fit[0].at(-1)) { tick(); ok(!q.gate.open, `${q.id}: not without you`); const p = q.pans[fit[0].at(-1) - 1]; Object.assign(g.p, { x: p.x, y: p.y + .16, z: p.z }); } tick(); ok(q.gate.open, `${q.id}: opens`);
  const h = new Game(JSON.parse(JSON.stringify(g.save()))); ok(q.gate.open, `${q.id}: still up after a load`); const o = h.props.find(o => o.home && o.home[0] === q.loads[0].x); o.y = q.y - 9; o.still = true; h.p.x = q.pans[0].x; h.p.z = q.pans[0].z; h.p.y = q.y; h.weighed = 0; h.weights(.2); ok(o.y === q.y, `${q.id}: a weight that falls comes back`); new Game();
}
console.log(bad ? bad + ' failed' : 'all weights ok'); process.exit(bad ? 1 : 0);
