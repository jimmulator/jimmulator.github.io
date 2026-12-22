// Floors that want one unbroken line. Every tile you step on lights and joins the line, if it lies beside the last one.
// Step back onto the line and it winds back to there. Marked tiles have to be met in the order of their marks. When every
// tile is lit the gate goes up. Only numbers and rules here: land.js lays the tiles, test/tiles.mjs counts the answers.
// rows run from north to south: S is where the line starts, a figure is a mark, a dot is no tile at all.
export const FLOORS = [
  { id: 'walk1', x: 1100, z: 1403.6, y: 8, size: 3.2, rows: ['ooo', 'o.o', 'ooo', 'Soo'], gate: { x: 1100, z: 1388.5, w: 4.5, h: 5, side: -1 } },
  { id: 'walk2', x: 1330, z: 1181.5, y: 16, size: 3, rows: ['2oooo', 'ooo1o', 'oo.oo', 'oo3oo', 'ooSoo'], gate: { x: 1330, z: 1172.5, w: 5, h: 14, side: -1 } },
  { id: 'cube', x: 1330, z: 1160.5, y: 16, size: 3, rows: ['4ooooo', 'o1o.oo', 'oooooo', 'oo.o2o', 'oooooo', '3oSooo'] }, // the cube's own door, which was there already
  { id: 'walk4', x: 678, z: 945.9, y: 10, size: 2.9, rows: ['ooo2oo', 'oooooo', 'ooo...', 'o1o...', '3oo...', 'Soo...'], gate: { x: 676, z: 936.5, w: 4.5, h: 5, side: -1 } },
].map(f => { const W = f.rows[0].length, H = f.rows.length, tiles = []; f.rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') tiles.push({ i, j, x: f.x + (i - (W - 1) / 2) * f.size, z: f.z + (j - (H - 1) / 2) * f.size, mark: +c || 0 }); })); return { ...f, tiles, start: tiles.findIndex(t => f.rows[t.j][t.i] === 'S'), r: Math.hypot(W, H) * f.size / 2 }; });
export const EDGE = .3, beside = (a, b) => Math.abs(a.i - b.i) + Math.abs(a.j - b.j) === 1;
// Which tile somebody stands on. The rim of a tile is nobody's, so cutting a corner never counts by accident.
export const under = (f, x, z) => f.tiles.findIndex(t => Math.abs(t.x - x) < f.size / 2 - EDGE && Math.abs(t.z - z) < f.size / 2 - EDGE);
// The next mark the line has to meet.
export const due = (f, line) => 1 + line.filter(i => f.tiles[i].mark).length;
// Step on tile n: changes the line and says what happened: 'on', 'back', 'no' or nothing.
export function tread(f, line, n) {
  if (n < 0 || line.at(-1) === n) return null; const k = line.indexOf(n); if (k >= 0) { line.length = k + 1; return 'back'; }
  if (!line.length) { if (n !== f.start) return null; line.push(n); return 'on'; } const t = f.tiles[n]; if (!beside(t, f.tiles[line.at(-1)])) return null;
  if (t.mark && t.mark !== due(f, line)) return 'no'; line.push(n); return 'on';
}
// Nothing grows between the tiles that lie under the sky.
export const paved = (x, z) => FLOORS.some(f => !f.gate && Math.abs(x - f.x) < f.rows[0].length * f.size / 2 + .3 && Math.abs(z - f.z) < f.rows.length * f.size / 2 + .3);
