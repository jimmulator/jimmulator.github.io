// The slabs that slide to a beat: can each way be climbed by somebody who watches first, and can it not just be run? node test/beats.mjs
import { CLIMBS, slide, firm, STEP } from '../js/beats.js'; import { Game } from '../js/game.js'; import { S, DOORS } from '../js/land.js';
let bad = 0; const ok = (v, t) => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', t); }, dt = 1 / 36;
for (const q of CLIMBS) {
  const g = new Game(), p = g.p, d = DOORS.find(d => d.id === q.id), mid = s => [(s.x0 + s.x1) / 2 + s.nx * .4, (s.z0 + s.z1) / 2 + s.nz * .4], r = q.ramp, way = []; ok(d?.by === 'beat' && !d.open, `${q.id}: a gate, shut`);
  for (const s of [...q.still, ...q.slabs]) way.push(s); way.sort((a, b) => a.top - b.top || (a.k ?? 0) - (b.k ?? 0)); for (const s of way) { const [x, z] = mid(s); ok(S.room(x, z, s.top + .3, s.top + 1.8), `${q.id}: head room at ${x | 0},${z | 0}`); }
  const reset = t => { const [x, z] = mid(r); Object.assign(p, { x: x - r.dx * 4.4, z: z - r.dz * 4.4, vy: 0, air: 0 }); p.y = S.floor(p.x, p.z, q.y + 1); g.pulse[q.id] = t; }, step = (x, z, v) => { g.beats(dt); const l = Math.hypot(x - p.x, z - p.z), k = l < .05 ? 0 : Math.min(l, v * dt) / l; S.walk(p, (x - p.x) * k, (z - p.z) * k, dt); return l; };
  // A runner who looks at nothing, from sixteen different moments.
  let lucky = 0; for (let i = 0; i < 16; i++) { reset(i * .75); let i2 = 0; for (; i2 < way.length; i2++) { let n = 0; while (step(...mid(way[i2]), 6.5) > .4 && n++ < 90); if (p.y < way[i2].top - .6) break; } if (i2 === way.length) lucky++; } ok(lucky <= 3, `${q.id}: a blind run gets up ${lucky} times in 16`);
  // Somebody careful: goes on only when the next slab is out and has a while to go, at an ordinary walk.
  let worst = 0; for (let i = 0; i < 4; i++) { reset(i * 1.3); let at = 0, t = 0; const [x, z] = mid(way[0]); while (step(x, z, 5) > .3 && t < 9) t += dt; for (at = 1; at < way.length && t < 240;) { const s = way[at], need = STEP * 1.1 / 5 / q.beat; if (s.box && !(firm(s.now) && s.left > need)) { step(...mid(way[at - 1]), 5); t += dt; } else { let n = 0; while (step(...mid(s), 5) > .35 && n++ < 80) t += dt; if (p.y >= s.top - .1) at++; else break; } if (p.y < way[at - 1].top - .6) break; } ok(at === way.length, `${q.id}: climbed with care in ${t | 0} s`); worst = Math.max(worst, t); }
  const l = q.lever, h = g.reach([p.x, p.y + 1.6, p.z], (v => v.map(c => c / Math.hypot(...v)))([l.x - p.x, l.y + 1.1 - p.y - 1.6, l.z - p.z])); ok(h?.kind === 'heave', `${q.id}: the lever is in reach`); g.act(h); ok(d.open && d.box.off, `${q.id}: the gate goes up`); new Game(JSON.parse(JSON.stringify(g.save()))); ok(d.open, `${q.id}: still up after a load`); new Game();
}
console.log(bad ? bad + ' failed' : 'all beats ok'); process.exit(bad ? 1 : 0);
