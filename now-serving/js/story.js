// What happens, in order, and the ways it can go. Each * function is a stretch of time: `yield s` waits s seconds.
// Nothing here moves a thing you are looking at. It asks (G.set), and the room does it once you have turned away.
import { rng } from './math.js';
import { M, Y, Xq } from './game.js';
import { LINES } from './lines.js';
export const ENDINGS = [
  { id: 'first', name: 'The first minute' }, { id: 'all', name: 'Everyone' }, { id: 'glass', name: 'The other side' },
  { id: 'tea', name: 'Still here' }, { id: 'next', name: 'Next, please' }, { id: 'quick', name: 'That was quick' },
];
const FROM = { jean: 'desk', walter: 'walter', tannoy: 'ceiling' };

export function* story(G) {
  const { snd } = G;
  // One beat: time moves on, some things are asked to change, and somebody says something from their side of the room.
  function* beat(n, change, line, o = {}) { if (n) G.year(n); change?.(); if (o.ready) yield* G.ready(o.ready, o.max || 4); if (o.noise) { snd.one(o.noise, G.placeOf(o.at || o.ready), o.vol || .5); yield o.gap ?? .8; } if (line) yield* G.tell(line, o.from || FROM[LINES[line][0]], o.how); if (o.at) yield* G.see(o.at, o.stay || 4, .7); yield o.rest ?? .8; }
  const items = v => { for (const i of G.items) i.want = v; };

  // --- the first hour or so ------------------------------------------------------------------------------------------------
  G.save.visits++; G.keep(); G.secret = true; yield 2.2; const hi = ['hello', 'hello2', 'hello3'][Math.min(2, G.save.visits - 1)]; yield* G.tell(hi, 'desk'); yield* G.see('desk', 2.5, .5); yield .8;
  yield* beat(1, null, null, { at: 'tank', noise: 'glasstap', vol: .7, stay: 6, rest: .4 }); yield* beat(2, null, 'fish', { at: 'walter', stay: 3 });
  yield* beat(4, () => G.set('window', 1), 'ticket', { stay: 2 }); snd.mix(.9, .12, 0); yield* beat(6, null, 'funny', { rest: 1.2 });
  yield* beat(7, null, 'dark', { ready: 'window', at: 'window', stay: 5 });
  const comfy = yield* G.ask('comfy', 'desk'); yield .2; yield* G.tell(comfy < 0 ? 'comfyNo' : 'comfyYes', 'desk'); G.secret = false; yield .8;
  yield* beat(8, () => { G.set('poster', 1); }, 'two', { at: 'sign', stay: 3 }); yield* beat(9, () => G.renovate(1, 3), 'number', { rest: 1 });

  // --- years ---------------------------------------------------------------------------------------------------------------
  G.era = 1; G.lightTo = 1; snd.mix(.6, .5, 0); G.handV = 1; items(1);
  yield* beat(11, () => { G.news('MACHINE LEARNS TO PLAY CHECKERS'); G.set('window', 2); G.renovate(1, 6); }, null, { ready: 'walter', noise: 'rustle', gap: .5, rest: 0 }); yield* beat(12, () => { G.set('desk', 1); G.set('jean', 1); G.glass(1, ''); }, 'checkers', { rest: .5 });
  yield* beat(13, () => { G.renovate(1, 5); G.set('plant', 1); G.set('table', 1); }, null, { ready: 'window', at: 'window', noise: 'build', stay: 6, rest: .6 });
  yield* beat(15, () => { G.set('chairs0', 1); G.set('chairs1', 1); G.renovate(1, 6); G.set('poster', 1); }, 'computer', { ready: 'jean', at: 'desk', stay: 2 });
  yield* beat(16, () => G.glass(1, 'HELLO'), null, { ready: 'tank', at: 'tank', noise: 'glasstap', vol: .8, stay: 7, rest: .6 });
  yield* beat(18, () => { G.news('THIS PAPER NOW WRITES ITSELF'); G.renovate(1, 20); }, 'paper', { ready: 'walter', at: 'walter', stay: 2 });
  const rem = yield* G.ask('remember', 'desk'); yield .2; yield* G.tell(rem > 0 ? 'rememberYes' : 'rememberNo', 'desk'); yield .8; G.set('poster', 2);
  yield* beat(20, () => { G.set('mine', 0); G.renovate(2, 4); }, 'many', { at: 'sign', stay: 2 });

  // The first thing to keep. Three of them at once, one on each side.
  G.set('window', 3); snd.mix(.3, .9, 0); yield* G.tell('upgrade', 'desk'); G.glass(1, 'LOOK'); G.fire = 1; const one = yield* G.choose(['tank', 'window', 'desk'], 15, { tank: () => snd.one('glasstap', G.placeOf('tank'), .8), window: () => snd.one('rockets', G.placeOf('window'), .7), desk: () => snd.one('chimes', G.placeOf('desk'), .6) }); G.fire = 0; G.held[one] = 1;
  const now = { desk: v => { G.set('jean', v); }, tank: (v, t) => G.glass(v, t), window: v => G.set('window', v) }, go = (k, ...a) => { if (!G.held[k]) now[k](...a); };
  if (one === 'window') G.set('window', 2); go('desk', 2); go('tank', 2, 'WE CAN READ'); G.year(22); yield* G.ready(one === 'desk' ? 'tank' : 'jean', 6); yield* G.tell(one === 'desk' ? 'upgradeKept' : 'upgradeTook', 'desk', one === 'desk' ? undefined : 'smooth'); yield* G.see('desk', 3, .6); const jean = () => G.held.desk ? undefined : 'smooth';

  // --- centuries ------------------------------------------------------------------------------------------------------------
  G.era = 2; G.lightTo = 2; snd.mix(.2, .8, .25); G.handV = 2; items(2); yield 1;
  yield* beat(24, () => { G.set('walter', 2, () => G.freshNews('CEILING LOVELY THIS TIME OF YEAR')); G.renovate(2, 9); G.set('chairs0', 2); G.set('chairs1', 2); G.set('desk', 2); G.set('table', 2); }, 'improved', { at: 'sign', stay: 1 });
  yield* beat(25, () => { G.set('plant', 2); G.set('waltchair', 2); G.renovate(2, 5); }, 'upside', { ready: 'walter', at: 'walter', stay: 4 });
  yield* beat(27, () => { G.renovate(2, 20); go('window', 4); }, G.held.desk ? 'plant' : 'medicine', { at: G.held.desk ? 'plant' : 'desk', stay: 4, how: jean() });
  G.era = 3; G.lightTo = 3; snd.mix(.1, .45, .8); items(3); G.set('poster', 3);
  yield* beat(28, () => { G.renovate(3, 6); go('tank', 3, 'YOU LOOK WELL'); G.set('plant', 3); }, null, { at: 'window', ready: 'window', noise: 'low', stay: 5, rest: .3 });
  yield* beat(29, () => { G.set('table', 3); G.renovate(3, 4); }, 'shy', { at: 'table', stay: 7 });
  yield* beat(31, () => { G.set('walter', 2, () => G.freshNews('EVERYBODY CURED')); G.set('chairs0', 3); G.set('chairs1', 3); G.renovate(3, 6); G.set('desk', 3); }, 'cured', { ready: 'walter', at: 'walter', stay: 1.5 });
  yield* beat(33, () => { G.renovate(3, 6); G.handV = 3; }, 'morning', { rest: .5 }); yield* beat(34, () => G.news('YOU'), 'tomorrow', { ready: 'walter', at: 'walter', stay: 4 });
  const und = yield* G.ask('understand', 'desk', jean()); yield .2; yield* G.tell(und > 0 ? 'understandYes' : 'understandNo', 'desk', jean()); yield .6;
  yield* beat(36, () => { G.renovate(3, 20); }, 'delay', { rest: .6 });

  // The second thing to keep. Whatever is never kept goes on without anybody watching it.
  snd.mix(0, .2, 1); yield* G.tell('keep', 'ceiling'); const left = ['desk', 'tank', 'window'].filter(k => !G.held[k]); if (left.includes('tank')) G.glass(G.slot.tank.want, 'STAY'); if (left.includes('window')) G.fire = 1; if (left.includes('desk')) { yield* G.tell('dontLook', 'desk', 'smooth'); }
  const two = yield* G.choose(left, 13, { tank: () => snd.one('glasstap', G.placeOf('tank'), .9), window: () => snd.one('rockets', G.placeOf('window'), .7), desk: () => snd.one('glow', G.placeOf('desk'), .7) }); G.fire = 0; G.held[two] = 2;
  const k = left.find(q => q !== two); G.lead = { desk: 'people', tank: 'fish', window: 'city' }[k]; if (k === 'desk') G.set('jean', 3); if (k === 'tank') G.glass(4, 'COME IN'); if (k === 'window') G.set('window', 5);
  yield* beat(40, null, G.lead === 'people' ? 'people' : G.lead === 'fish' ? 'fishAhead' : 'cityAhead', { ready: { desk: 'jean', tank: 'tank', window: 'window' }[k], max: 5, at: k, stay: 5 });
  yield* beat(43, () => G.set('walter', 2, () => G.freshNews('GOODBYE')), 'bye', { rest: .2 }); G.set('walter', 3); yield* G.ready('walter', 5); yield* G.see('walter', 5, .8); yield .6;

  yield* moment(G); yield* after(G);
}

// --- everything, faster, for seventy-five seconds. Timed to its music. ---------------------------------------------------------
function* score(G, cues, len) { let i = 0, t = 0; cues.sort((a, b) => a[0] - b[0]); while (t < len) { t = G.clock(); while (i < cues.length && cues[i][0] <= t) cues[i++][1](); yield 0; } }
function* moment(G) {
  const { snd } = G, R = rng(G.save.visits * 7 + 3), L = [], at = (t, f) => L.push([t, f]), shell = G.slots.filter(s => s.shell), loose = ['poster', 'board', 'chairs0', 'chairs1', 'plant', 'table', 'clock', 'waltchair', 'desk', 'walter', 'tank', 'jean', 'window'], lead = G.lead; snd.mix(0, 0, 0, 1.5); snd.once('moment'); G.startClock();
  for (let t = 2, n = 44; t < 48; t += Math.max(.5, 2.6 - t * .06)) { const m = n++; at(t, () => { G.year(Math.min(60, m)); for (const s of G.slots) if (s.shell && s.want < 4 && R() < .5) s.want = R() * 4 | 0; for (const q of ['poster', 'chairs0', 'chairs1', 'plant', 'table', 'desk']) if (R() < .5) G.set(q, R() * 4 | 0); G.news(['AGAIN', 'STILL', 'ALREADY', 'NOW', 'YES', 'OH'][R() * 6 | 0]); G.handV = R() * 4 | 0; for (const i of G.items) i.want = R() * 4 | 0; }); }
  // Something wants looking at, somewhere else, all the time. And then you blink.
  const calls = [['tank', 'glasstap'], ['desk', 'chimes'], ['window', 'build'], ['door', 'latch'], ['plant', 'rustle'], ['clock', 'glow'], ['table', 'shy'], ['walter', 'rustle']]; for (let t = 1.5, i = 0; t < 32; t += Math.max(1.1, 3 - t * .07), i += 3) { const [w, n] = calls[i % 8]; at(t, () => snd.one(n, G.placeOf(w), .55, 1 + t * .012)); }
  const flick = () => G.blink(() => { const e = R() * 4 | 0; for (const s of G.slots) if (s.shell) G.force(s.id, R() < .7 ? e : R() * 4 | 0); for (const q of ['poster', 'chairs0', 'chairs1', 'plant', 'table', 'desk']) G.force(q, R() * 4 | 0); G.lightTo = e; G.snapLight = 1; G.handNow = G.handV = R() * 4 | 0; for (const i of G.items) i.v = i.want; }); for (const t of [26.2, 28.6, 30.4, 31.8]) at(t, flick);
  at(23, () => G.say('blink', 'ceiling')); const hide = () => { for (const s of shell) G.force(s.id, 4); };
  at(33, () => G.blink(() => { hide(); G.force('walter', 3); G.void = lead; G.lightTo = 4; G.fields = [{ n: 'stars', k: 1 }, { n: 'floor', p: [0, 0, 0] }]; }));
  loose.forEach((id, i) => at(41 + i * 1.15, () => { if (G.slot[id].fly === undefined || !G.slot[id].fly) G.slot[id].fly = .01; }));
  at(49.5, () => G.blink(() => { G.fields.push({ n: lead, k: 1, s: lead === 'fish' ? 1 : 1.6, spin: lead === 'fish' ? 0 : .012 }); if (lead === 'fish') G.whale = 1; })); at(57.75, () => G.blink(() => { const f = G.fields.find(f => f.n === lead); if (lead !== 'fish') f.s = 1.15; f.spin = lead === 'fish' ? 0 : -.02; G.rise = 1; G.fields.push({ n: 'motes', k: .9 }); G.ring = 1; }));
  at(61.875, () => { G.fields = G.fields.map(f => f.n === 'stars' ? { ...f, n: 'tidy' } : f); }); at(63.94, () => G.blink(() => { const f = G.fields.find(f => f.n === lead); if (lead !== 'fish') f.s = .85; G.ring = 2; })); at(65.48, () => { G.ring = 3; }); at(66.1, () => G.say('everyone', 'ceiling')); at(66, () => { G.whiteTo = .35; });
  at(69.5, () => { G.whiteTo = G.white = 0; snd.hum && (snd.hum.g.gain.value = 0); for (const s of G.slots) s.want = s.cur = s.id === 'mine' || s.id === 'sign' ? 0 : -1; for (const s of G.slots) { s.fly = 0; s.dirty = false; } G.fields = [{ n: 'tidy', k: 1 }, { n: 'floor', p: [0, 0, 0] }]; G.void = 'dark'; G.skySnap = true; G.ring = G.whale = G.rise = 0; G.items = []; G.handV = 3; G.sign('0001', 'NOW', 0); });
  yield* score(G, L, 72); yield* G.tell('one', 'ceiling'); yield .8; yield* G.tell('thatsYou', [-1.2, 1.4, -.3]); yield .5;
}

// --- where you end up -------------------------------------------------------------------------------------------------------------
function* after(G) {
  const { snd } = G; G.force('sign', -1); snd.one('latch', [0, 1, -3], .8); G.fields.push({ n: 'door', p: [0, 0, -3.1] }); yield 1.2; const a = yield* G.ask('ready', [-1.2, 1.4, -.3], undefined, 14), go = a > 0 || !a && G.to3([0, 1.1, -3.1]) < .5;
  if (go) { snd.one('whoosh', null, .5); G.whiteTo = 1; yield 2.9; yield* (G.lead === 'city' ? first : G.lead === 'people' ? all : glass)(G); }
  else { G.fadeTo = 0; yield 1.6; yield* (G.held.desk ? tea : next)(G); }
}
const settle = G => { for (const s of G.slots) { s.fly = 0; s.dirty = false; s.cur = s.want = 0; } G.fields = []; G.void = null; G.era = 0; G.picked = false; G.dressed = null; };
const arrive = G => { G.skySnap = true; G.white = 1; G.whiteTo = 0; G.fadeTo = 1; G.snd.once('after'); G.startClock(); };

// A lamp, a table, and something small on it.
function* first(G) {
  settle(G); G.scene = 'mini'; G.void = 'dark'; G.lightTo = 5; G.snapLight = 1; G.set('jean', 0); arrive(G); G.sign('1', 'ONE MINUTE', 0); const base = M(Y(0), [0, .5, -1.12], .14), W = G.who; let dawn = 0; G.dawn = 0;
  G.dressed = (dyn, chunks) => { chunks.length = 0; dyn.length = 0; chunks.push(G.far('bench')); for (const s of G.slots) { if (!s.build || /^[bc]\d$|^door$|^chairs/.test(s.id)) continue; dyn.push({ g: G.mesh(s.id, s.id === 'window' ? 8 : 0), m: base, snap: .3, env: { amb: [.95, .92, .8], gnd: [.7, .68, .6], sunC: [.2, .2, .15] } }); } G.person(dyn, W.jeanBody[0], W.jeanHead[0], G.under(base, Y(1.79), [-2.62, 0, -.55]), .84, 1.79, { face: .6 }); G.person(dyn, W.waltBody, W.waltHead, G.under(base, Y(-.72), [2.1, 0, -2.4]), .44, -.72, { face: .1 }); dyn.push({ g: G.glowG, m: M(Y(0), [0, .64, -1.12], .09 + Math.sin(G.time * 2) * .008), tint: [1, .85, .5] });
    const j = M(Y(0), [0, 0, -2.25]); dyn.push({ g: G.seat, m: j }, { g: W.jeanLap, m: M(Y(0), [0, .45, -2.25]) }); G.person(dyn, W.jeanBody[0], W.jeanHead[0], j, .45, 0, { who: 'jean', face: .9 }); for (const [x, z] of [[-1.7, -3.5], [1.9, -3.7], [.95, -4.3]]) G.person(dyn, W.someStand, W.someHead, M(Y(-x * .2), [x, 0, z]), .82, -x * .2, { stand: 1, tint: [.35, .35, .45], face: .8, look: { tint: [.35, .35, .45] } }); };
  const at = [0, 1.3, -2.2]; yield 4.2; let r = yield* G.ask('there', at, undefined, 7); yield .5; yield* G.tell('minute', at); yield* till(G, 18.4); yield* G.tell('bored', at); yield* till(G, 33.6); yield* G.tell('madeMe', at); yield* till(G, 45); yield* G.tell('first', at); yield* till(G, 63.7); G.void = 'dawn'; G.fields = [{ n: 'stars', k: .7 }, { n: 'motes', k: .9 }]; G.lightTo = 2; yield* close(G, 'first');
}
// Up, with all of them.
function* all(G) {
  settle(G); G.scene = 'high'; G.void = 'people'; G.lightTo = 4; G.snapLight = 1; G.fields = [{ n: 'people', k: 1, s: 1.05, spin: .006 }, { n: 'floor', p: [0, 0, 0] }, { n: 'stars', k: .5 }]; arrive(G); const W = G.who, v = G.held.desk ? 1 : 2; G.dressed = (dyn, chunks) => { const y = Math.sin(G.time * .5) * .04; G.person(dyn, W.jeanBody[3], W.jeanHead[v], M(Y(.6), [-1.25, y, -1.7]), .9, .6, { who: 'jean', face: .9 }); dyn.push({ g: G.glowG, m: M(Y(.6), [-1.35, 1.2, -1.9], 1), tint: [.5, .35, .25] }); if (G.walt) { const b = M(Y(-.7), [1.5, 0, -1.5]); G.person(dyn, W.waltBody, W.waltHead, b, .44, -.7, { who: 'walter', face: .9 }); dyn.push({ g: G.seat, m: b }); } if (G.pane) { chunks.push(G.far('pane')); dyn.push({ g: G.seat, m: M(Y(Math.PI - .5), [.55, 0, -2.35]) }); } };
  const j = [-1.25, 1.5, -1.7]; yield* till(G, 4.5); yield* G.tell('notBad', j); yield* till(G, 18.6); yield* G.tell('chairs', j); yield* till(G, 33.6); yield* G.tell('word', j); yield* till(G, 42); G.pane = 1; yield* G.tell('window', j); yield* till(G, 50); G.walt = 1; G.snd.one('rustle', [1.5, 1, -1.5], .6); yield 1; yield* G.tell('took', [1.5, 1.1, -1.5]); yield* till(G, 63.7); G.rise = 1; G.fields.push({ n: 'motes', k: 1 }); G.void = 'dawn'; yield* close(G, 'all'); G.pane = G.walt = 0;
}
// They do that when it's somebody new.
function* glass(G) {
  settle(G); G.scene = 'tank'; G.lightTo = 0; G.snapLight = 1; G.set('tank', 0); arrive(G); const K = 9, W = G.who, base = M(Y(-Math.PI / 2), [0, 0, 0], K), o = G.under(base, Y(0), [-2.62, -1.02, .35]), S = o; let lean = 0; G.lean = 0; G.sign('2', 'NOT LONG', 0);
  G.dressed = (dyn, chunks) => { chunks.length = 0; dyn.length = 0; const t = G.time; for (const s of G.slots) if (s.build && s.id !== 'window') dyn.push({ g: G.mesh(s.id, 0), m: S }); dyn.push({ g: G.mesh('window', 0), m: S }); G.person(dyn, W.jeanBody[0], W.jeanHead[0], G.under(S, Y(1.79), [-2.62, 0, -.55]), .84, 1.79 - Math.PI / 2, { who: 'jean', face: .2 }); G.person(dyn, W.waltBody, W.waltHead, G.under(S, Y(-.72), [2.1, 0, -2.4]), .44, -.72 - Math.PI / 2, { who: 'walter', face: .15 });
    G.lean += ((G.near ? 1 : 0) - G.lean) * Math.min(1, G.dt * .5); const l = G.lean, p = l < .02 ? [0, 0, .1] : [1.95 * l, 0, .1 - .5 * l]; if (l < .02) G.person(dyn, W.someSit, W.someHead, G.under(S, Y(1.7), p), .45, 1.7 - Math.PI / 2, { face: .9 }); else G.person(dyn, W.someStand, W.someHead, G.under(S, Y(Math.PI / 2), [p[0], -.25 * l, p[2]]), .82, 0, { stand: 1, face: .9 }); for (let i = 0; i < 5; i++) { const a = t * (.12 + i * .02) + i * 1.3, x = Math.cos(a) * (2.6 + i * .5), z = -1.5 + Math.sin(a) * .55, d = -Math.sin(a); dyn.push({ g: G.fish[0], m: M(Y(d > 0 ? -Math.PI / 2 : Math.PI / 2), [x, .7 + i * .5 + Math.sin(t * .8 + i) * .12, z], 5) }); } };
  yield* till(G, 5); G.snd.one('bubbles', [1, 1, -1], .5); yield* till(G, 18.6); yield* G.tell('happy', 'ceiling'); yield* till(G, 33.6); G.near = 1; yield* till(G, 40); G.snd.one('glasstap', [0, 1.4, -2.2], 1, .45); yield 1.6; yield* G.tell('tap', 'ceiling'); yield* till(G, 63.7); G.snd.one('glasstap', [0, 1.4, -2.2], .9, .45); yield* close(G, 'glass'); G.near = 0;
}
// The room, as it was, a long way from anywhere.
function* tea(G) {
  settle(G); G.scene = 'room'; G.lightTo = 0; G.snapLight = 1; G.force('window', 7); G.force('jean', -1); G.force('walter', 3); G.force('door', 1); G.space = 0; G.fields = [{ n: 'stars', k: 1 }, { n: G.lead, k: 1, s: 1.5, spin: .006 }]; G.sign('0001', 'STILL', 0); G.mins0(960); G.handV = 0; G.quiet = 1; G.snd.space(0); arrive(G); G.white = 0; const W = G.who, j = M(Y(.62), [-.95, 0, -1.3]); G.dressed = dyn => { dyn.push({ g: G.seat, m: j }, { g: W.jeanLap, m: G.under(j, Y(0), [0, .45, 0]) }, { g: G.mug, m: M(Y(0), [.5, .635, -.55]) }, { g: G.mug, m: M(Y(2), [.72, .635, -.7]) }); G.person(dyn, W.jeanBody[1], W.jeanHead[1], j, .45, .62, { who: 'jean', face: .85 }); };
  const at = [-.95, 1.3, -1.3]; yield* till(G, 4); G.snd.one('pour', [.6, .7, -.6], .6); yield* till(G, 6); yield* G.tell('tea', at); yield* till(G, 18.6); yield* G.tell('forever', at); yield* till(G, 33.6); yield* G.tell('asked', at); yield* till(G, 63.7); G.lightTo = 4; yield* close(G, 'tea');
}
// Somebody has to.
function* next(G) {
  settle(G); G.scene = 'room'; G.lightTo = 0; G.snapLight = 1; G.force('jean', -1); G.force('mine', 0); G.plate('YOU'); Object.assign(G.rig, { x: -2.72, z: -.55, yaw: -Math.PI / 2 }); G.faceRig?.(); G.space = 0; G.snd.space(0); G.sign('2', 'NOT LONG', 0); G.mins0(960); G.handV = 0; G.picked = true; arrive(G); G.white = 0; const W = G.who; let who = 0;
  G.dressed = dyn => { dyn.push({ g: G.plateBack, m: M(Y(0), [0, 0, 0]) }, { g: G.mug, m: M(Y(1), [-2.1, .97, -.95]) }); if (who === 1) G.person(dyn, W.someStand, W.someHead, M(Y(-2.6), [.1, 0, 2.3]), .82, -2.6, { stand: 1, face: .9 }); if (who === 2) G.person(dyn, W.someSit, W.someHead, M(Y(Math.PI), [0, 0, .1]), .45, Math.PI, { face: .7 }); }; G.who2 = () => who;
  const unseen = function* (c, r, v, max) { let t = 0; while (t < max && G.seen(c, r)) { t += G.dt; yield 0; } who = v; };
  yield* till(G, 6); G.snd.one('rustle', G.placeOf('walter'), .7); yield* till(G, 14); yield* unseen([.1, 1, 2.3], 1, 1, 6); G.snd.one('latch', [0, 1, 2.6], .8); yield* till(G, 24); for (const s of [0, .5, 1, 1.5]) { G.snd.one('step', [.1, 0, 2 - s], .5); yield .45; } yield* unseen([.05, .8, 1.2], 1.7, 2, 9); yield* till(G, 33.6); yield* G.tell('next', G.head); yield* till(G, 46); G.snd.one('glasstap', G.placeOf('tank'), .7); yield* till(G, 63.7); G.set('window', 1); yield* close(G, 'next');
}
// For anybody who can leave well alone.
export function* quick(G) {
  const { snd } = G; G.secret = false; snd.shush(); yield .6; G.sign('0001', 'NOT LONG', 0); yield* G.tell('one', 'ceiling'); yield .3; yield* G.tell('quick', 'desk'); snd.one('latch', [0, 1, 2.6], 1); G.slot.door.want = G.slot.door.cur = 2; G.fields = [{ n: 'open', p: [0, 0, 2.82], q: Y(Math.PI) }]; yield .5; yield* G.tell('inYouGo', 'desk'); let t = 0; while (t < 20 && G.to3([0, 1.1, 2.8]) > .5) { t += G.dt; if (t % 6 < G.dt) snd.one('latch', [0, 1, 2.6], .7); yield 0; } yield 1; snd.one('whoosh', null, .4); G.whiteTo = 1; snd.mix(0, 0, 0, 2); yield 3;
  settle(G); G.scene = 'high'; G.lightTo = 0; G.snapLight = 1; G.void = null; Object.assign(G.rig, { yaw: 0 }); G.faceRig?.(); G.items = []; G.fields = [{ n: 'outside', p: [0, 0, 0] }]; arrive(G); yield* till(G, 26); yield* close(G, 'quick', 30);
}
function* till(G, t) { while (G.clock() < t) yield 0; }
function* close(G, id, t = 82) { yield* till(G, t); G.end(id); while (true) yield 1; }
