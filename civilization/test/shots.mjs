// Opens the page in Chrome and checks it: node test/shots.mjs <folder for pictures> <iwer.min.js> <playwright-core folder> [flat|ar]
// flat: lets the town grow, pokes one of everything. ar: the same page as a camera session in Meta's WebXR emulator.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const [out, iwer, pw, part] = process.argv.slice(2), root = path.resolve(import.meta.dirname, '..');
const { chromium } = createRequire(import.meta.url)(path.resolve(pw));
const type = { '.html': 'text/html', '.js': 'text/javascript' };
const server = http.createServer((q, r) => { const f = path.join(root, new URL(q.url, 'http://x').pathname.replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] ?? 'text/plain' }); r.end(d); }); }).listen(0);
const url = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
let bad = 0; const check = (name, ok, got = '') => { console.log(ok ? 'ok  ' : 'BAD ', name, got); if (!ok) bad++; };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
const open = async (opts, init) => {
  const c = await browser.newContext({ viewport: { width: 402, height: 780 }, deviceScaleFactor: 1, ...opts }), p = await c.newPage(); p.setDefaultTimeout(60000);
  p.on('pageerror', e => check('no page error', false, e.message)); p.on('console', m => { if (m.type() === 'error') check('no console error', false, m.text()); });
  if (init) await p.addInitScript(init); await p.goto(url); await p.waitForFunction(() => window.civ?.loop); return p;
};
const shot = (p, n) => p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 88 });

if (part !== 'ar') {
  const p = await open({ userAgent: IPHONE, deviceScaleFactor: 2 }); await p.evaluate(() => { civ.loop(false); window.ms = 1e4; window.run = n => { for (let i = 0; i < n; i++) civ.draw(ms += 33); }; });
  const run = n => p.evaluate(n => run(n), n), get = f => p.evaluate(f);
  check('iPhone gets the link to the table', (await p.getAttribute('#open', 'href')).endsWith(encodeURIComponent(url)) && await p.locator('#open').isVisible());
  await run(3); await shot(p, '1-page'); await p.click('#look'); check('playing starts from empty land', await get(() => civ.town.age === 0));
  for (const [i, s] of [14, 50, 55, 60, 90].entries()) { await p.evaluate(s => { civ.town.skip(s); civ.town.day = .16; }, s); await run(3); await shot(p, `2-age${i + 1}`); check(`age ${i + 1}`, await p.evaluate(i => civ.town.age === i, i + 1), await get(() => civ.town.pop)); }
  // Tap a point on the land through the real screen, whatever is there
  await p.evaluate(() => { window.screenOf = (x, y, z) => { const v = civ.world.position.clone().set(x, y, z); civ.world.updateMatrixWorld(true); v.applyMatrix4(civ.world.matrixWorld).project(civ.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }; });
  const tap = async (n, x, y, z, want, frames = 9) => { const [a, b] = await p.evaluate(a => screenOf(...a), [x, y, z]); await p.waitForTimeout(100); await p.mouse.click(a, b); const got = await get(() => civ.lastPoke); check(`tap ${n}`, !want || got === want, got); await run(frames); await shot(p, `3-${n}`); };
  await get(() => { civ.town.clouds.forEach((c, i) => { c.a = 1.5 + i; }); });
  await tap('hill', -.5, .33, -.38, 'hill', 2); await tap('hill2', -.5, .33, -.38, 'hill', 2); await tap('volcano', -.5, .33, -.38, 'hill', 40); check('three pokes wake the volcano', await get(() => civ.town.state().erupt > 0));
  await tap('river', -.17, .09, .8, 'water', 6);
  const q = await get(() => { const q = civ.town.plots.filter(q => q.kind && q.s > .9 && !q.kind.startsWith('field') && q.z > .45).sort((a, b) => b.z - a.z)[0]; window.target = q; return [q.x, q.y + .03, q.z]; });
  for (let i = 0; i < 3; i++) await tap('building' + i, ...q, 'building', i < 2 ? 4 : 14); await run(50); check('three pokes knock it down', await get(() => !target.kind || target.fall > 0)); await run(190); check('and it is built again', await get(() => !!target.kind), await get(() => target.kind));
  const lookers = await get(() => civ.town.people.filter(p => p.mode === 'road').map(p => [p.x, p.y + .015, p.z])); let flew = false;
  for (const w of lookers.sort((a, b) => b[2] - a[2]).slice(0, 8)) { const [a, b] = await p.evaluate(a => screenOf(...a), w); await p.waitForTimeout(100); await p.mouse.click(a, b); if (await get(() => civ.lastPoke === 'person')) { flew = true; break; } } check('tap a person', flew); await run(22); await shot(p, '3-person');
  await run(120); check('they land again', await get(() => civ.town.people.every(p => p.mode !== 'fly')), await get(() => civ.town.people.filter(p => p.mode === 'fly').length));
  check('everyone is still on the land', await get(() => civ.town.people.every(p => Number.isFinite(p.x) && Math.hypot(p.x, p.z) < 1)));
  check('a statue of the hand', await get(() => { civ.town.skip(5); return civ.town.heart.kind.startsWith('hand'); }), await get(() => civ.town.heart.kind));
  await p.evaluate(() => { civ.town.pokes = 31; civ.town.skip(4); civ.town.day = .62; }); await run(3); await shot(p, '4-night');
  await p.mouse.move(100, 400); await p.mouse.down(); await p.mouse.move(200, 400, { steps: 4 }); await p.mouse.up(); check('a drag turns and does not poke', await get(() => civ.world.rotation.y > .5 && civ.town.pokes === 31));
  await p.context().close();
}
if (part !== 'flat') {
  // The emulator lays its canvas over the page, so press buttons from inside
  const p = await open({}, fs.readFileSync(iwer, 'utf8') + `;window.dev=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:false});dev.installRuntime({forceInstall:true});dev.position.set(0,1.2,0);dev.quaternion.set(-.38,0,0,.925);
    // The emulator cannot find surfaces by itself: no answer for a moment, then a wall, then a table 48 cm below the phone
    window.surfaces=[];XRSession.prototype.requestHitTestSource=async()=>({});XRFrame.prototype.getHitTestResults=()=>surfaces.map(t=>({getPose:()=>({transform:t})}));`);
  const press = id => p.evaluate(id => document.getElementById(id).click(), id);
  await p.waitForSelector('#enter:not([hidden])'); await press('enter'); await p.waitForFunction(() => civ.mode === 'ar');
  check('asks to look for the table first', await p.evaluate(() => document.getElementById('place').hidden)); const up = { x: 0, y: 0, z: 0, w: 1 }, side = { x: .707, y: 0, z: 0, w: .707 };
  await p.evaluate(o => { surfaces = [{ position: { x: 0, y: .9, z: -.6 }, orientation: o }]; }, side); await p.waitForTimeout(1200); check('a wall is not a table', await p.evaluate(() => document.getElementById('place').hidden));
  await p.evaluate(o => { surfaces.push({ position: { x: .05, y: .72, z: -.5 }, orientation: o }); }, up);
  await p.waitForSelector('#place:not([hidden])'); await p.waitForTimeout(1500); await shot(p, '5-aim'); await press('place'); await p.waitForFunction(() => civ.rise === 1);
  const d = await p.evaluate(() => civ.world.position.toArray()); check('stands on the table', Math.abs(d[1] - .72) < .01 && Math.abs(d[2] + .5) < .02, d.map(n => n.toFixed(2)).join());
  await p.evaluate(() => { civ.town.skip(230); civ.town.day = .16; }); await press('info'); await p.waitForTimeout(2500); await shot(p, '6-ar');
  await p.evaluate(() => { dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, clientX: 201, clientY: 400 })); dispatchEvent(new PointerEvent('pointerup', { pointerId: 9, clientX: 201, clientY: 400 })); }); check('a tap on the picture pokes the town', await p.evaluate(() => !!civ.lastPoke), await p.evaluate(() => civ.lastPoke));
  await press('info'); await p.evaluate(d => { dev.position.set(d[0], d[1] + .2, d[2] + .27); }, d); await p.waitForTimeout(3500); await shot(p, '7-close');
  await press('move'); check('can be moved', await p.evaluate(() => !civ.placed)); await p.evaluate(() => civ.session.end()); await p.waitForSelector('#title:not([hidden])'); check('back on the page', true);
}
await browser.close(); server.close(); console.log(bad ? bad + ' BAD' : 'all good'); process.exit(bad ? 1 : 0);
