// A horn that calls and stones that answer. The horn shows and sounds a few notes; strike the stones that gave them, in the
// same order (or the other way round, where it says so), and it calls again with one more. After the last call the gate goes up.
// Every note has a colour, a pitch and a number of marks, so it can be read by eye or by ear alone.
export const GAP = .62, WAIT = 7;
// zone: where you have to be for it to call: x0, z0, x1, z1.
export const CALLS = [
  // On the first floor of the wall. Here the stones light up by themselves while the horn calls.
  { id: 'call1', zone: [1044, 1603, 1070, 1627], y: 28, self: true, horn: { x: 1063, z: 1608, face: 1 }, bells: [[1060, 1610.6], [1063, 1610.6], [1066, 1610.6]].map(([x, z]) => ({ x, z, look: 'post' })), tune: [1, 2, 0, 1], from: 2, gate: { x: 1071, z: 1618, ax: 'x', w: 2, h: 3.4, side: 1 } },
  // The room of hanging weights: four of them ring.
  { id: 'call2', zone: [1072, 1603, 1130, 1627], y: 28, horn: { x: 1104, z: 1622.6, face: -1 }, bells: [[1078, 1607], [1118, 1611.6], [1102, 1616.2], [1086, 1620.8]].map(([x, z]) => ({ x, z, look: 'weight' })), tune: [2, 0, 3, 1, 2], from: 3, gate: { x: 1110, z: 1625.3, y: 32.9, ax: 'x', w: 1.7, h: 8.6, side: -1 } },
  // The Choir: it wants its own notes back to front.
  { id: 'call3', zone: [764, 1360, 804, 1400], y: 12, back: true, horn: { x: 791.5, z: 1362, face: 1 }, bells: [[770, 1377.6], [778.6, 1377.6], [787.2, 1389], [795.8, 1377.6]].map(([x, z]) => ({ x, z, look: 'stone' })), tune: [1, 3, 0, 2, 0], from: 3, gate: { x: 784, z: 1360.5, w: 5, h: 7, side: -1 } },
];
export const rounds = q => q.tune.length - q.from + 1;
export const wanted = (q, round) => { const t = q.tune.slice(0, q.from + round); return q.back ? t.reverse() : t; };
// Strike stone n: changes s = { round, got } and says 'on', 'round', 'done' or 'no'.
export function answer(q, s, n) { const w = wanted(q, s.round); if (w[s.got] !== n) { s.got = 0; return 'no'; } if (++s.got < w.length) return 'on'; s.got = 0; return ++s.round >= rounds(q) ? 'done' : 'round'; }
