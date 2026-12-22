// A still of every world, and what each costs to draw.  usage: node test/worlds.mjs <out folder> [ids, by commas] [yaws, by commas] [seconds after arriving]
import fs from 'fs'; import { open } from './shot.mjs'; const [out = '/tmp/w', only = '', yaws = '0', secs = '5'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const { p, done } = await open('index.html?hold', { viewport: { width: 640, height: 480 } }); await p.waitForFunction('window.READY', null, { timeout: 25000 }); const ids = await p.evaluate(async () => { window.WW = await import('./js/worlds.js'); return WW.WORLDS.map(w => w.id); });
for (const id of ids) if (!only || only.split(',').includes(id)) for (const y of yaws.split(',').map(Number)) {
  const [jpg, s, err] = await p.evaluate(([id, y, T]) => {
    const G = NS.G, w = WW.BY[id]; Object.assign(G, { fast: true, begun: true, fade: 1, wait: 1e9, place: G.W.enter(id, 0), scene: 'away', caption: null, holdS: 1e9 }); G.place.who = ['jean', 'walter'][w.step % 2]; NS.cam.yaw = y; NS.cam.pitch = 0;
    G.things = G.spots(WW.WORLDS.filter(q => q.step === w.step % 4 + 1).slice(0, 3).map(q => q.id), [.42, -.42, 1.02], 0).map(t => ({ k: 0, on: 0, a: 1, ...t })); for (let i = 0; i < T * 20; i++) { NS.input.turn = [0, 0]; NS.flatTick(.05); G.scene3(); } const S = NS.R.stats; S.tris = S.draws = 0; NS.flatDraw(); return [document.getElementById('c').toDataURL('image/jpeg', .9), { ...S }, NS.R.gl.getError()];
  }, [id, y, +secs]); fs.writeFileSync(`${out}/${id}${y || ''}.jpg`, Buffer.from(jpg.split(',')[1], 'base64')); console.log(s.tris < 45000 && s.draws < 210 && !err ? 'ok  ' : 'FAIL', id, Math.round(s.tris), 'triangles', s.draws, 'draws', err || '');
}
await done();
