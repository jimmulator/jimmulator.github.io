// Opens the page in Chrome and checks the door: node test/shots.mjs <folder for pictures> <iwer.min.js> <playwright-core folder> [flat|ar]
// 1. On a flat screen: walk in, look back, walk out, walk round the outside.
// 2. In Meta's WebXR emulator: the same page as a camera session, placed and walked through.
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
  const c = await browser.newContext({ viewport: { width: 402, height: 780 }, deviceScaleFactor: 1, hasTouch: true, ...opts }), p = await c.newPage(); p.setDefaultTimeout(25000);
  p.on('pageerror', e => check('no page error', false, e.message)); p.on('console', m => { if (m.type() === 'error') check('no console error', false, m.text()); });
  if (init) await p.addInitScript(init); await p.goto(url); await p.waitForFunction(() => window.door?.opened === 1); return p;
};
const visible = (p, id) => p.locator('#' + id).isVisible();

if (part !== 'ar') {
  const p = await open({ userAgent: IPHONE });
  check('iPhone gets the link into the room', await visible(p, 'open'));
  check('and it names this page', (await p.getAttribute('#open', 'href')).endsWith(encodeURIComponent(url)), await p.getAttribute('#open', 'href'));
  await p.screenshot({ path: `${out}/1-page.jpg`, type: 'jpeg' });
  await p.click('#look');
  await p.keyboard.down('KeyW'); await p.waitForFunction(() => door.eye.z < .5); await p.keyboard.up('KeyW');
  check('still in the room before the door', !await p.evaluate(() => door.inside)); await p.screenshot({ path: `${out}/2-close.jpg`, type: 'jpeg' });
  await p.keyboard.down('KeyW'); await p.waitForFunction(() => door.eye.z < -1.6); await p.keyboard.up('KeyW');
  check('walked in', await p.evaluate(() => door.inside)); await p.screenshot({ path: `${out}/3-inside.jpg`, type: 'jpeg' });
  await p.mouse.move(50, 300); await p.mouse.down(); await p.mouse.move(50 + Math.PI / .005 / 2, 300); await p.mouse.move(50 + Math.PI / .005, 300); await p.mouse.up();
  await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/4-lookback.jpg`, type: 'jpeg' });
  await p.keyboard.down('KeyW'); await p.waitForFunction(() => door.eye.z > 1); await p.keyboard.up('KeyW');
  check('walked out', await p.evaluate(() => !door.inside && door.crossings === 2));
  await p.keyboard.down('KeyD'); await p.waitForFunction(() => Math.abs(door.eye.x) > 1.2); await p.keyboard.up('KeyD');
  await p.keyboard.down('KeyS'); await p.waitForFunction(() => door.eye.z < -1); await p.keyboard.up('KeyS');
  check('walking round the outside does not take you in', await p.evaluate(() => door.crossings === 2));
  await p.context().close();
}
if (part !== 'flat') {
  // The emulator lays its canvas over the page's buttons, so press them from inside
  const p = await open({}, fs.readFileSync(iwer, 'utf8') + `;window.dev=new IWER.XRDevice(IWER.metaQuest3,{stereoEnabled:false});dev.installRuntime({forceInstall:true});dev.position.set(0,1.5,0);dev.quaternion.set(-.2,0,0,.98);`);
  const press = id => p.evaluate(id => document.getElementById(id).click(), id);
  await p.waitForSelector('#enter:not([hidden])'); await press('enter');
  await p.waitForSelector('#place:not([hidden])'); await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/5-aim.jpg`, type: 'jpeg' });
  await press('place'); await p.waitForFunction(() => door.opened === 1);
  const d = await p.evaluate(() => door.door.position.toArray()); check('door stands ahead on the floor', d[2] < -1 && Math.abs(d[1]) < .01, d.map(n => n.toFixed(2)).join());
  await press('info'); await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/6-ar.jpg`, type: 'jpeg' });
  const walk = async z => { const from = await p.evaluate(() => door.eye.z); for (let i = 1; i <= 12; i++) { const n = await p.evaluate(() => door.shared.uTime.value); await p.evaluate(z => { dev.position.z = z; }, from + (z - from) * i / 12); await p.waitForFunction(n => door.shared.uTime.value > n + .01, n); } await p.waitForTimeout(600); };
  await walk(d[2] - 1); check('walked in', await p.evaluate(() => door.inside)); await p.screenshot({ path: `${out}/7-ar-inside.jpg`, type: 'jpeg' });
  await walk(0); check('walked out', await p.evaluate(() => !door.inside));
  await press('move'); check('can be moved', await visible(p, 'place'));
  await p.evaluate(() => door.session.end()); await p.waitForSelector('#enter:not([hidden])'); check('back on the page after the session', await visible(p, 'title'));
}
await browser.close(); server.close(); console.log(bad ? bad + ' BAD' : 'all good'); process.exit(bad ? 1 : 0);
