// Stills of every channel, and a look round the room.  usage: node test/look.mjs [folder]
import { open } from './shot.mjs'; const out = process.argv[2] || '/tmp', { p, done } = await open('?hold'); await p.waitForTimeout(1500);
const run = (sec, f = 1) => p.evaluate(([sec, f]) => { window.T0 ||= 1000; const n = Math.ceil(sec * 10); for (let i = 0; i < n; i++) { T0 += 100; MENU.draw(T0); } }, [sec, f]);
await run(1.2); for (let i = 0; i < 4; i++) { await run(3); await p.screenshot({ path: `${out}/ch${i + 1}.png` }); await p.evaluate(() => MENU.turn(1)); await run(.1); if (i === 0) await p.screenshot({ path: `${out}/turning.png` }); }
await p.evaluate(() => MENU.turn(3)); for (const s of [13, 9, 9]) { await run(s); await p.screenshot({ path: `${out}/watch${s}${await p.evaluate(() => MENU.S.since | 0)}.png` }); }
await p.evaluate(() => MENU.turn(1)); await run(2); for (const [n, l] of [['left', [.75, .15]], ['right', [-.75, .1]], ['up', [0, .95]], ['behind', [3.1, 0]], ['down', [.45, -.55]]]) { await p.evaluate(l => { MENU.mouse.look = l; }, l); await run(.2); await p.screenshot({ path: `${out}/${n}.png` }); }
await done();
