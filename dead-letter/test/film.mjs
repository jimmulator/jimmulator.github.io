// Films real play for the menu's television: a row of 14 small stills from each street.  usage: node test/film.mjs   writes ../img/letter.jpg
import fs from 'fs'; import path from 'path'; import { open } from './shot.mjs'; const N = 14, W = 160, H = 120;
const { p, done } = await open('index.html?hold&street=0', { viewport: { width: 640, height: 480 }, deviceScaleFactor: 1 }); await p.waitForFunction('window.READY', null, { timeout: 60000 });
// Per street: where Pim starts, which way the thumb points, when to jump, and what a hand is doing.
const jpg = await p.evaluate(async ([N, W, H]) => {
  const G = DL.G, P = G.pim, cv = document.querySelector('canvas'), pic = document.createElement('canvas'), g = pic.getContext('2d'), takes = [[0, [4.4, 0, .1], [-1, 0], 14], [1, [8.2, 0, .3], [-1, 0], 40, s => s.d1], [2, [8.6, 0, .4], [-1, 0], 90, () => 'moon'], [3, [-1.5, 0, 0], [0, 0], 999, s => s.dial], [4, [8.2, 0, .8], [-.6, .3], 60, () => 'moon']]; pic.width = W * N; pic.height = H * takes.length; g.imageSmoothingQuality = 'high'; G.panels = () => []; G.opt.pix = 0; DL.R.opt.crt = 0;
  for (const [row, [n, at, go, hop, grab]] of takes.entries()) {
    G.play(n); let hand = null, from = null; const F = (x, z, jump) => { G.lines = []; const g0 = grab?.(G.s); if (g0) { const a = g0 === 'moon' ? G.moon.p : g0.at(); hand ||= [...a]; } G.tick(1 / 60, { x, z, jump, held: 1, hands: [null, hand && { p: hand, raw: hand, q: [0, 0, 0, 1], grip: !!from, edge: from === 1, ray: null }], dev: 'key' }); if (from) from = 2; DL.view(1 / 60); };
    for (let i = 0; i < 100; i++) F(0, 0, 0); if (n !== 3) { P.p = [...at]; P.v = [0, 0, 0]; } P.busy = false; P.pose = 'stand'; G.fade = 1; for (let i = 0; i < 90; i++) F(0, 0, 0); from = hand ? 1 : null; let k = 0; const dial = G.s.dial, a0 = dial?.a;
    for (let f = 0; f < N; f++) { for (let i = 0; i < 6; i++, k++) { if (from) { if (n === 1) hand[2] += .035; else if (n === 3) { const a = a0 - k * .012; hand = [dial.C[0] + Math.sin(a) * 3.8, dial.C[1] + Math.cos(a) * 3.8, dial.C[2] + .5]; } else { hand[0] -= .05; hand[1] += Math.sin(k * .05) * .015; } } F(go[0], go[1], k === hop); } DL.flatDraw(1 / 10); const m = 14; g.drawImage(cv, m, m, 640 - 2 * m, 480 - 2 * m, f * W, row * H, W, H); }
  }
  return pic.toDataURL('image/jpeg', .84);
}, [N, W, H]); fs.writeFileSync(path.join(import.meta.dirname, '../../img/letter.jpg'), Buffer.from(jpg.split(',')[1], 'base64')); await done();
