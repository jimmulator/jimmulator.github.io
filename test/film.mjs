// Films the racer for its channel: a strip of small stills from every circuit, played back on the menu's television.
// usage: node test/film.mjs <ps1-vr-racer folder>      writes img/racer.jpg, a row of 14 frames of 160x120 per circuit
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const { open } = await import(pathToFileURL(path.resolve(process.argv[2], 'test/shot.mjs'))), N = 14, W = 160, H = 120;
const at = [.3, .32, .55, .2, .3, .22, .45, .5, .1, .86], view = [1, 0, 1, 1, 1, 1, 1, 1, 0, 1]; // where on each lap, and from which seat (0 = cockpit)
const rows = [];
for (const n of at.keys()) {
  const { p, done } = await open('index.html?hold&track=' + n); await p.waitForFunction('window.READY', null, { timeout: 120000 });
  rows.push(await p.evaluate(async ([n, s, view, N, W, H]) => {
    const G = GAME, T = G.T, me = G.me.car, cv = document.getElementById('c'), { Driver } = await import('./js/driver.js'), pic = document.createElement('canvas'), g = pic.getContext('2d'); cv.width = 640; cv.height = 480; pic.width = W * N; pic.height = H;
    G.hud.t = G.hud.rect = G.hud.line = () => {}; G.snd.scare = () => {}; if (n === 2) G.W.tv = null; G.opt.pix = 0; G.begin('race'); G.R.opt.crt = 0; G.state = 'race'; G.count = 0;
    const d = new Driver(me, .9, .3), read = G.input.read.bind(G.input); G.input.read = (dt, c, x) => { const o = read(dt, c, x), keep = c.in; c.in = { ...keep }; d.update(dt, []); Object.assign(o, { throttle: c.in.throttle, brake: c.in.brake, steer: c.in.steer }); c.in = keep; return o; };
    const i = Math.round(s * T.N); G.cars.forEach((r, k) => { const c = r.car, j = k ? i + 3 + k * 4 : i, v = Math.min(30, T.lineV[j % T.N]); c.place(j % T.N, T.line[j % T.N] + (k & 1 ? 1.2 : -.6)); c.v = [T.tx[j % T.N] * v, T.grade[j % T.N] * v, T.tz[j % T.N] * v]; c.wheels.forEach(w => { w.om = v / .31; }); c.gear = 3; r.lap = 1; r.prev = G.sIdx(c); }); G.view = view; G.camY = undefined;
    for (let t = 0; t < 40; t++) { STEP.flat(1 / 60); if (t % 4 === 0) STEP.render(1 / 60); }
    for (let f = 0; f < N; f++) { for (let k = 0; k < 6; k++) STEP.flat(1 / 60); STEP.render(1 / 10); g.imageSmoothingQuality = 'high'; const m = 14; g.drawImage(cv, m, m, 640 - 2 * m, 480 - 2 * m, f * W, 0, W, H); }
    return pic.toDataURL('image/png');
  }, [n, at[n], view[n], N, W, H])); console.log('circuit', n + 1); await done();
}
const { p, done } = await open('test/view.html?track=0'); const jpg = await p.evaluate(async ([rows, N, W, H]) => { const c = document.createElement('canvas'); c.width = W * N; c.height = H * rows.length; const g = c.getContext('2d'); for (const [i, r] of rows.entries()) { const m = new Image(); m.src = r; await m.decode(); g.drawImage(m, 0, i * H); } return c.toDataURL('image/jpeg', .8); }, [rows, N, W, H]); await done();
fs.writeFileSync(path.join(import.meta.dirname, '../img/racer.jpg'), Buffer.from(jpg.split(',')[1], 'base64'));
