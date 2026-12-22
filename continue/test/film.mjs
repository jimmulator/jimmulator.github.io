// Films real play for the menu's television: a row of 14 small stills from each of eight moments.  usage: node test/film.mjs   writes ../img/continue.jpg
import fs from 'fs'; import path from 'path'; import { open } from './shot.mjs'; const N = 14, W = 160, H = 120;
const { p, done } = await open('index.html?hold', { viewport: { width: 640, height: 480 }, deviceScaleFactor: 1 }); await p.waitForFunction('window.CQ && window.READY !== false', null, { timeout: 60000 });
const jpg = await p.evaluate(async ([N, W, H]) => {
  const { G, cam, R } = CQ, cv = document.querySelector('canvas'), pic = document.createElement('canvas'), g = pic.getContext('2d'), rows = 8; pic.width = W * N; pic.height = H * rows; g.imageSmoothingQuality = 'high'; if (R.opt) R.opt.crt = 0; G.panels = () => [];
  const look = (x, z, yaw, pitch) => { G.rig.x = x; G.rig.z = z; cam.yaw = yaw; cam.pitch = pitch; }, step = n => { for (let i = 0; i < n; i++) CQ.flatTick(1 / 60); }, shoot = (row, at, each) => { for (let f = 0; f < N; f++) { look(...at(f / N)); step(6); each?.(f); CQ.flatDraw(); const m = 14; g.drawImage(cv, m, m, 640 - 2 * m, 480 - 2 * m, f * W, row * H, W, H); } };
  const rest = () => { for (let i = 0; i < 900 && G.state !== 'freeze'; i++) step(1); }, best = seed => { const F = G.fight, s = () => F.bodies.reduce((a, b) => { const d = b.hp - F.next.end[b.id].hp; return a + (b.side === 'foe' ? d * 1.2 : -d); }, 0); let top = null, r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 60; k++) { F.undo(); if (k) for (let i = 0; i < 3; i++) { const T = F.things(), t = T[rnd() * T.length | 0], a = rnd() * 6.28, d = rnd() * .8; F.put(t, t.base.x + Math.cos(a) * d, t.base.z + Math.sin(a) * d, t.base.yaw + (rnd() * 2 - 1) * 1.57); } const v = s(); if (!top || v > top.v) top = { v, m: F.things().map(t => [t.id, t.x, t.z, t.yaw]) }; } F.undo(); return top.m; };
  G.menu = null; G.meet(); step(100);
  const aim = (x, z, tx, tz, p = -.12) => [x, z, Math.atan2(x - tx, z - tz), p]; // stand here, look there
  shoot(0, u => aim(.6 - u * .4, 4.3, .4, 0, -.1)); step(60); shoot(1, u => aim(-.6 + u * 1.9, 3.35, -.7 + u * 2, 1.6, -.02)); G.talk = null; G.kept = 'quiet'; G.begin(); rest();
  shoot(2, u => aim(-1.2 + u * 1.6, 5.6, 0, 0, -.14));
  // In time and out of it by turns: three turns run, three stopped moments walked round.
  const from = [[u => aim(.3, 5.4, 0, 0), null], [u => aim(-1.2 + u * .6, 5.2, -.4, 0), u => aim(-5.4 + u * .8, -2.4, 1, 1, -.1)], [u => aim(.6, 4.6, -.4, 0), u => aim(4.6 - u * .7, 3.6, -1, 0, -.12)]]; let row = 3;
  for (const [run, stopped] of from) { for (const [id, x, z, y] of best(row * 77 + 5)) G.fight.put(G.fight.get(id), x, z, y); if (stopped) shoot(row++, stopped); G.go(); step(14); shoot(row++, run); rest(); if (G.state !== 'freeze') break; }
  console.log('rows', row);
  return pic.toDataURL('image/jpeg', .84);
}, [N, W, H]); fs.writeFileSync(path.join(import.meta.dirname, '../../img/continue.jpg'), Buffer.from(jpg.split(',')[1], 'base64')); await done();
