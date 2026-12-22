// What happens, in order, and the ways it can go. Each * function is a stretch of time: `yield s` waits s seconds.
// Nothing here ever calls for your attention. It offers places (G.offer) and waits for your eyes to pick one (G.go).
import { rng } from './math.js';
import { M, Y, Xq } from './game.js';
import { WORLDS, BY, KINDS, at } from './worlds.js';
import { LINES } from './lines.js';
export const ENDINGS = [
  { id: 'first', name: 'The first minute' }, { id: 'all', name: 'Everyone' }, { id: 'glass', name: 'The other side' },
  { id: 'tea', name: 'Still here' }, { id: 'next', name: 'Next, please' }, { id: 'quick', name: 'That was quick' },
];

const mixed = (R, L) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; };
// What can be looked at in the waiting room, where it leads, and what stays put while the rest of the room runs on.
const ROOM = [{ to: 'tank', name: 'the fish tank', p: [2.36, 1.24, -.35], r: .52, keep: ['tank'] }, { to: 'crowd', name: 'Jean', p: [-2.02, 1.36, -.42], r: .42, keep: ['jean', 'desk'] }, { to: 'city', name: 'the window', p: [0, 1.46, -3.2], r: .52, keep: ['window'] }, { to: 'days', name: 'the clock', p: [2.05, 2.2, -3.2], r: .34, keep: ['clock'] }];

export function* story(G) {
  const { snd } = G, R = rng(G.save.visits * 7919 + (Date.now() & 4095));
  G.save.visits++; G.keep(); G.run = 1; yield 1.8; yield* G.tell(['hello', 'hello2', 'hello3'][Math.min(2, G.save.visits - 1)], 'desk'); yield .5; G.say('invite', 'desk');
  // The waiting room. It goes as soon as you want anything in it. If you never do, that counts too.
  const said = {}, once = (k, f) => { if (!said[k]) { said[k] = 1; f(); } }, idle = () => !G.speaking && !G.things.some(t => t.k > 0);
  const first = yield* G.offer(ROOM, { hold: 5, each: t => { if (t > 24 && idle()) once('a', () => G.say('looking', 'desk')); if (t > 40 && idle()) once('b', () => G.say('funny', 'walter')); return t > 74 && idle() ? 'nothing' : null; } });
  if (first === 'nothing') { G.things = []; return yield* quick(G); }
  snd.mix(.1, .8, 0, 2); yield* G.go(first.to, first, 2.6);

  // Three places in your own time. What you choose leads to more of the same, or to something else entirely.
  let now = BY[first.to]; for (const [hold, grace, max] of [[3, 9, 60], [2.6, 8, 46], [2.3, 7, 34]]) {
    snd.mix(...[[.1, .8, 0], [0, .6, .5], [0, .2, 1]][now.step - 1]); yield* arrived(G, now); const others = mixed(R, KINDS.filter(k => k !== now.kind)).slice(0, 2), next = mixed(R, [now.kind, ...others]).map(k => WORLDS.find(w => w.kind === k && w.step === now.step + 1).id), s = R() < .5 ? 1 : -1;
    while (G.place.t < grace) yield 0; const got = yield* G.offer(G.spots(next, [.42 * s, -.42 * s, -1.02 * s], G.place.yaw), { hold, max, each: t => { if (now.step === 1 && t > 3 && idle()) once('c', () => G.say('thereYouGo', at(G.place.yaw + 1.32, 2.6, 1.3))); } });
    now = BY[got.em]; if (now.step < 4) yield* G.go(now.id, got, 2); else yield* flood(G, R, got);
  }
  yield* choose(G);
}
// Somebody who came along says one thing about where you are.
function* arrived(G, w) { yield .5; const who = LINES[w.line][0]; if (who !== 'tannoy') G.place.who = who; yield .3; G.say(w.line, who === 'tannoy' ? 'ceiling' : at(G.place.yaw + (who === 'jean' ? 1.32 : -1.32), 2.5, 1.35), w.id === 'face' ? 'smooth' : undefined); }

// --- faster than you can keep up with, for seventy-five seconds. Timed to its music. ----------------------------------------------
// You are still the one choosing. There is only less and less time to do it in, and then whatever you are looking at will do.
const BEATS = [16.5, 28.9, 37.1, 43.3, 47.4, 49.5, 51.56, 53.6, 55.7, 57.75, 58.78, 59.81, 60.84, 61.875, 62.39, 62.9, 63.42, 63.94, 64.45, 64.97, 65.48];
function* flood(G, R, got) {
  const { snd } = G; snd.mix(0, 0, 0, 1.2); snd.once('moment'); G.startClock(); yield* G.go(got.em, got, 1.8); G.quick = true; const been = [...G.route], last = [got.em], said = {}, once = (k, f) => { if (!said[k]) { said[k] = 1; f(); } }; yield* arrived(G, BY[got.em]);
  for (let i = 0; i < BEATS.length; i++) {
    const beat = BEATS[i], gap = beat - (i ? BEATS[i - 1] : 0), secs = Math.min(1.1, gap * .58), hold = Math.max(.24, Math.min(2.1, gap * .2)); if (G.clock() > beat - .1) continue;
    if (!i) while (G.clock() < 8.5) yield 0; let more = true; while (more) {
      more = false; if (i && gap > 3) yield Math.min(2.2, gap * .17); const fresh = mixed(R, WORLDS.filter(w => !been.includes(w.id) && !last.includes(w.id)).map(w => w.id)), old = mixed(R, WORLDS.filter(w => been.includes(w.id) && !last.includes(w.id)).map(w => w.id)), three = [...fresh, ...old].slice(0, 3), yaw = Math.atan2(-G.look[0], -G.look[2]);
      const pick = yield* G.offer(G.spots(three, mixed(R, [-.6, 0, .6]), i ? yaw : G.place.yaw, .02), { hold, wait: () => beat - G.clock() < 2.6 && G.clock() < beat, each: () => { const c = G.clock(); if (c > 11.5) once('go', () => G.say('goOn', at(G.place.yaw + 1.32, 2.5, 1.3))); if (c > 30) once('keep', () => G.say('keepLooking', 'ceiling')); return c >= beat ? 'now' : null; } });
      const own = pick !== 'now' || G.things.some(t => t.k > .5), th = pick === 'now' ? G.nearest() : pick, left = beat - G.clock(); been.push(th.em); last.push(th.em); if (last.length > 5) last.shift(); yield* G.go(th.em, th, secs, own); if (left > 6) more = true;
    }
  }
  while (G.clock() < 66) yield 0; G.say('everyone', 'ceiling'); G.whiteTo = .3; while (G.clock() < 69.5) yield 0;
}
// Then nothing at all. A door, and a chair.
function* choose(G) {
  const { snd } = G; G.quick = false; G.place = G.next = G.port = null; G.things = []; G.whiteTo = G.white = 0; if (snd.hum) snd.hum.g.gain.value = 0; for (const s of G.slots) { s.want = s.cur = s.id === 'mine' || s.id === 'sign' ? 0 : -1; s.fly = 0; s.dirty = false; } G.scene = 'room'; G.fields = [{ n: 'tidy', k: 1 }, { n: 'floor', p: [0, 0, 0] }]; G.void = 'dark'; G.lightTo = 4; G.snapLight = 1; G.skySnap = true; G.items = []; G.handV = 3; G.sign('0001', 'NOW', 0); ahead(G); const jean = [-1.2, 1.4, -.3];
  while (G.clock() < 72) yield 0; yield* G.tell('one', 'ceiling'); yield .6; yield* G.tell('thatsYou', jean); yield .4; G.force('sign', -1); const door = at(-.42, 3.1), chair = at(.42, 2.9); snd.one('latch', door, .6); G.fields.push({ n: 'door', p: door, q: Y(-.42) }); G.dressed = dyn => dyn.push({ g: G.seat, m: M(Y(.42), chair) }); G.say('ready', jean);
  const pick = yield* G.offer([{ id: 'go', name: 'the door', does: 'keep looking to go through', p: [door[0] * .97, 1.12, door[2] * .97], r: 1.14 }, { id: 'stay', name: 'the other chair', does: 'keep looking to stay a while', p: [chair[0] * .97, .55, chair[2] * .97], r: .62 }], { hold: 3, max: 45 }), lead = G.leaning(); G.lead = { life: 'fish', people: 'people', machine: 'city', time: 'city' }[lead]; G.things = [];
  if (pick.id === 'go') { snd.one('whoosh', null, .5); G.whiteTo = 1; yield 2.9; yield* ({ life: glass, people: all, machine: first, time: next }[lead])(G); } else { G.fadeTo = 0; yield 1.6; yield* tea(G); }
}
// Whichever way you ended up turned, this is now straight ahead.
const ahead = G => { Object.assign(G.rig, { x: 0, z: 0, yaw: 0, y: 0 }); G.faceRig?.(); };

// --- where you end up -------------------------------------------------------------------------------------------------------------
const settle = G => { for (const s of G.slots) { s.fly = 0; s.dirty = false; s.cur = s.want = 0; } G.fields = []; G.void = null; G.era = 0; G.picked = false; G.dressed = null; G.place = G.next = G.port = null; G.things = []; G.bag = []; G.run = 0; G.dim = 1; ahead(G); };
const arrive = G => { G.skySnap = true; G.white = 1; G.whiteTo = 0; G.fadeTo = 1; G.snd.once('after'); G.startClock(); };

// A lamp, a table, and something small on it.
function* first(G) {
  settle(G); G.scene = 'mini'; G.void = 'dark'; G.lightTo = 5; G.snapLight = 1; G.set('jean', 0); arrive(G); G.sign('1', 'ONE MINUTE', 0); const base = M(Y(0), [0, .5, -1.12], .14), W = G.who; let dawn = 0; G.dawn = 0;
  G.dressed = (dyn, chunks) => { chunks.length = 0; dyn.length = 0; chunks.push(G.far('bench')); for (const s of G.slots) { if (!s.build || /^[bc]\d$|^door$|^chairs/.test(s.id)) continue; dyn.push({ g: G.mesh(s.id, s.id === 'window' ? 8 : 0), m: base, snap: .3 }); } G.person(dyn, W.jeanBody[0], W.jeanHead[0], G.under(base, Y(1.79), [-2.62, 0, -.55]), .84, 1.79, { face: .6 }); G.person(dyn, W.waltBody, W.waltHead, G.under(base, Y(-.72), [2.1, 0, -2.4]), .44, -.72, { face: .1 }); dyn.push({ g: G.glowG, m: M(Y(0), [0, .64, -1.12], .09 + Math.sin(G.time * 2) * .008), tint: [1, .85, .5] });
    const j = M(Y(0), [0, 0, -2.25]); dyn.push({ g: G.seat, m: j }, { g: W.jeanLap, m: M(Y(0), [0, .45, -2.25]) }); G.person(dyn, W.jeanBody[0], W.jeanHead[0], j, .45, 0, { who: 'jean', face: .9 }); for (const [x, z] of [[-1.7, -3.5], [1.9, -3.7], [.95, -4.3]]) G.person(dyn, W.someStand, W.someHead, M(Y(-x * .2), [x, 0, z]), .82, -x * .2, { stand: 1, tint: [.35, .35, .45], face: .8, look: { tint: [.35, .35, .45] } }); };
  const at = [0, 1.3, -2.2]; yield 4.2; let r = yield* G.ask('there', at, undefined, 7); yield .5; yield* G.tell('minute', at); yield* till(G, 18.4); yield* G.tell('bored', at); yield* till(G, 33.6); yield* G.tell('madeMe', at); yield* till(G, 41); yield* G.tell('first', at); yield* till(G, 48.6); G.void = 'dawn'; G.fields = [{ n: 'stars', k: .7 }, { n: 'motes', k: .9 }]; G.lightTo = 2; yield* close(G, 'first');
}
// Up, with all of them.
function* all(G) {
  settle(G); G.scene = 'high'; G.void = 'people'; G.lightTo = 4; G.snapLight = 1; G.fields = [{ n: 'people', k: 1, s: 1.05, spin: .006 }, { n: 'floor', p: [0, 0, 0] }, { n: 'stars', k: .5 }]; arrive(G); const W = G.who, v = 1; G.dressed = (dyn, chunks) => { const y = Math.sin(G.time * .5) * .04; G.person(dyn, W.jeanBody[3], W.jeanHead[v], M(Y(.6), [-1.25, y, -1.7]), .9, .6, { who: 'jean', face: .9 }); dyn.push({ g: G.glowG, m: M(Y(.6), [-1.35, 1.2, -1.9], 1), tint: [.5, .35, .25] }); if (G.walt) { const b = M(Y(-.7), [1.5, 0, -1.5]); G.person(dyn, W.waltBody, W.waltHead, b, .44, -.7, { who: 'walter', face: .9 }); dyn.push({ g: G.seat, m: b }); } if (G.pane) { chunks.push(G.far('pane')); dyn.push({ g: G.seat, m: M(Y(Math.PI - .5), [.55, 0, -2.35]) }); } };
  const j = [-1.25, 1.5, -1.7]; yield* till(G, 4.5); yield* G.tell('notBad', j); yield* till(G, 18.6); yield* G.tell('chairs', j); yield* till(G, 33.6); yield* G.tell('word', j); yield* till(G, 38.4); G.pane = 1; yield* G.tell('window', j); yield* till(G, 42.5); G.walt = 1; G.snd.one('rustle', [1.5, 1, -1.5], .6); yield 1; yield* G.tell('took', [1.5, 1.1, -1.5]); yield* till(G, 48.6); G.rise = 1; G.fields.push({ n: 'motes', k: 1 }); G.void = 'dawn'; yield* close(G, 'all'); G.pane = G.walt = 0;
}
// They do that when it's somebody new.
function* glass(G) {
  settle(G); G.scene = 'tank'; G.lightTo = 0; G.snapLight = 1; G.set('tank', 0); arrive(G); const K = 9, W = G.who, base = M(Y(-Math.PI / 2), [0, 0, 0], K), o = G.under(base, Y(0), [-2.62, -1.02, .35]), S = o; let lean = 0; G.lean = 0; G.sign('2', 'NOT LONG', 0);
  G.dressed = (dyn, chunks) => { chunks.length = 0; dyn.length = 0; const t = G.time; for (const s of G.slots) if (s.build && s.id !== 'window') dyn.push({ g: G.mesh(s.id, 0), m: S }); dyn.push({ g: G.mesh('window', 0), m: S }); G.person(dyn, W.jeanBody[0], W.jeanHead[0], G.under(S, Y(1.79), [-2.62, 0, -.55]), .84, 1.79 - Math.PI / 2, { who: 'jean', face: .2 }); G.person(dyn, W.waltBody, W.waltHead, G.under(S, Y(-.72), [2.1, 0, -2.4]), .44, -.72 - Math.PI / 2, { who: 'walter', face: .15 });
    G.lean += ((G.near ? 1 : 0) - G.lean) * Math.min(1, G.dt * .5); const l = G.lean, p = l < .02 ? [0, 0, .1] : [1.95 * l, 0, .1 - .5 * l]; if (l < .02) G.person(dyn, W.someSit, W.someHead, G.under(S, Y(1.7), p), .45, 1.7 - Math.PI / 2, { face: .9 }); else G.person(dyn, W.someStand, W.someHead, G.under(S, Y(Math.PI / 2), [p[0], -.25 * l, p[2]]), .82, 0, { stand: 1, face: .9 }); for (let i = 0; i < 5; i++) { const a = t * (.12 + i * .02) + i * 1.3, x = Math.cos(a) * (2.6 + i * .5), z = -1.5 + Math.sin(a) * .55, d = -Math.sin(a); dyn.push({ g: G.fish[0], m: M(Y(d > 0 ? -Math.PI / 2 : Math.PI / 2), [x, .7 + i * .5 + Math.sin(t * .8 + i) * .12, z], 5) }); } };
  yield* till(G, 5); G.snd.one('bubbles', [1, 1, -1], .5); yield* till(G, 18.6); yield* G.tell('happy', 'ceiling'); yield* till(G, 33.6); G.near = 1; yield* till(G, 40); G.snd.one('glasstap', [0, 1.4, -2.2], 1, .45); yield 1.6; yield* G.tell('tap', 'ceiling'); yield* till(G, 48.6); G.snd.one('glasstap', [0, 1.4, -2.2], .9, .45); yield* close(G, 'glass'); G.near = 0;
}
// The room, as it was, a long way from anywhere.
function* tea(G) {
  settle(G); G.scene = 'room'; G.lightTo = 0; G.snapLight = 1; G.force('window', 7); G.force('jean', -1); G.force('walter', 3); G.force('door', 1); G.space = 0; G.fields = [{ n: 'stars', k: 1 }, { n: G.lead, k: 1, s: 1.5, spin: .006 }]; G.sign('0001', 'STILL', 0); G.mins0(960); G.handV = 0; G.snd.space(0); arrive(G); G.white = 0; const W = G.who, j = M(Y(.62), [-.95, 0, -1.3]); G.dressed = dyn => { dyn.push({ g: G.seat, m: j }, { g: W.jeanLap, m: G.under(j, Y(0), [0, .45, 0]) }, { g: G.mug, m: M(Y(0), [.5, .635, -.55]) }, { g: G.mug, m: M(Y(2), [.72, .635, -.7]) }); G.person(dyn, W.jeanBody[1], W.jeanHead[1], j, .45, .62, { who: 'jean', face: .85 }); };
  const at = [-.95, 1.3, -1.3]; yield* till(G, 4); G.snd.one('pour', [.6, .7, -.6], .6); yield* till(G, 6); yield* G.tell('tea', at); yield* till(G, 18.6); yield* G.tell('forever', at); yield* till(G, 33.6); yield* G.tell('asked', at); yield* till(G, 48.6); G.lightTo = 4; yield* close(G, 'tea');
}
// Somebody has to.
function* next(G) {
  settle(G); G.scene = 'room'; G.lightTo = 0; G.snapLight = 1; G.force('jean', -1); G.force('mine', 0); G.plate('YOU'); Object.assign(G.rig, { x: -2.72, z: -.55, yaw: -Math.PI / 2 }); G.faceRig?.(); G.space = 0; G.snd.space(0); G.sign('2', 'NOT LONG', 0); G.mins0(960); G.handV = 0; G.picked = true; arrive(G); const W = G.who; let who = 0;
  G.dressed = dyn => { dyn.push({ g: G.plateBack, m: M(Y(0), [0, 0, 0]) }, { g: G.mug, m: M(Y(1), [-2.1, .97, -.95]) }); if (who === 1) G.person(dyn, W.someStand, W.someHead, M(Y(-2.6), [.1, 0, 2.3]), .82, -2.6, { stand: 1, face: .9 }); if (who === 2) G.person(dyn, W.someSit, W.someHead, M(Y(Math.PI), [0, 0, .1]), .45, Math.PI, { face: .7 }); }; G.who2 = () => who;
  const unseen = function* (c, r, v, max) { let t = 0; while (t < max && G.seen(c, r)) { t += G.dt; yield 0; } who = v; };
  yield* till(G, 6); G.snd.one('rustle', G.placeOf('walter'), .7); yield* till(G, 14); yield* unseen([.1, 1, 2.3], 1, 1, 6); G.snd.one('latch', [0, 1, 2.6], .8); yield* till(G, 24); for (const s of [0, .5, 1, 1.5]) { G.snd.one('step', [.1, 0, 2 - s], .5); yield .45; } yield* unseen([.05, .8, 1.2], 1.7, 2, 9); yield* till(G, 33.6); yield* G.tell('next', G.head); yield* till(G, 41); G.snd.one('glasstap', G.placeOf('tank'), .7); yield* till(G, 48.6); G.set('window', 1); yield* close(G, 'next');
}
// For anybody who wants nothing.
function* quick(G) {
  const { snd } = G; G.run = 0; snd.shush(); yield .4; yield* G.tell('nothing', 'desk'); G.sign('0001', 'NOT LONG', 0); yield* G.tell('one', 'ceiling'); yield .2; const yaw = Math.atan2(-G.look[0], -G.look[2]), d = at(yaw, 1.9); snd.one('latch', d, .8); G.fields = [{ n: 'open', p: d, q: Y(yaw) }]; G.say('inYouGo', 'desk'); yield* G.offer([{ id: 'in', name: 'in you go', does: 'keep looking', p: [d[0], 1.1, d[2]], r: 1.1 }], { hold: 2, max: 14 }); snd.one('whoosh', null, .4); G.whiteTo = 1; snd.mix(0, 0, 0, 2); yield 3;
  settle(G); G.scene = 'high'; G.lightTo = 0; G.snapLight = 1; G.void = null; G.items = []; G.fields = [{ n: 'outside', p: [0, 0, 0] }]; arrive(G); yield* till(G, 26); yield* close(G, 'quick', 30);
}
function* till(G, t) { while (G.clock() < t) yield 0; }
function* close(G, id, t = 66) { yield* till(G, t); G.end(id); while (true) yield 1; }
