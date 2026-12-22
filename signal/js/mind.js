// The companion's mind.
//   1. It knows only what it has seen, heard or been shown (this.b, a world of its own).
//   2. It guesses what you are after (reading.js).
//   3. It lists everything it could usefully do, plays each one forward ten seconds in a copy of what it knows, with
//      you doing what it thinks you will do, and adds up how well things stand at the end.
//   4. It shows what it means to do before it does it, says why, and asks first when it is dangerous.
//   5. What you allow, forbid and order, and where the world surprised it, changes the next choice.
import { World, GUESS, HP, REACH, facing, yawTo, turnTo } from './world.js';
import { HOME, CELLS, N, O, cell, mid, inWindow } from './ground.js';
import { mine, yours, after } from './acts.js';
import { Reading, blank } from './reading.js';
import { clamp } from './math.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), STEP = .2, AHEAD = 10, sq = x => x * x;
export const NAMES = { cell: 'the cell', water: 'the water', cloth: 'the bandage', stone: 'the stone', scrap: 'that', box: 'that box', foe: 'that one' }, BREED = { ear: 'pale', eye: 'tall' };
export const fresh = () => ({ v: 1, you: blank(), kinds: JSON.parse(JSON.stringify(GUESS)), like: {}, nerve: {}, sure: {}, yards: 0 });

export class Mind {
  constructor(memory) { this.m = { ...fresh(), ...memory }; this.read = new Reading(this.m.you); this.budget = 1.5; this.now = () => performance.now(); this.lines = []; this.known = {}; }
  begin(w) { // a new yard: nothing seen yet, but nothing learned is lost
    this.b = w.copy(this.m.kinds); this.b.items.forEach(i => { i.gone = true; i.unseen = true; }); this.b.foes = []; this.seen = new Uint8Array(CELLS); this.read.reset(); this.plan = { kind: 'follow' }; this.s = {}; this.phase = 'do'; this.pt = 0; this.job = null; this.best = []; this.order = null; this.held = false; this.rest = 0; this.quiet = 0; this.look = 0; this.waits = 0; this.told = new Set(); this.no = new Map(); this.line = null; this.hurtAt = { P: -99, C: -99 }; this.surprise = null; this.marks = []; this.t = 0; this.idle = {}; this.op = new Map(); this.fresh = true; this.saidAt = -9; }
  // The window has moved: keep what was seen where the old one and the new one overlap.
  shift(G, ox, oz) { const old = this.seen, s = new Uint8Array(CELLS), dx = O[0] - ox, dz = O[1] - oz; for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const a = x + dx, b = z + dz; if (a >= 0 && b >= 0 && a < N && b < N) s[z * N + x] = old[b * N + a]; } this.seen = s; this.b.G = G; this.fr = null; this.job = null; const p = this.plan; if (p.x !== undefined && !inWindow(p.x, p.z, 2)) { this.close(p); this.plan = { kind: 'follow' }; this.phase = 'do'; this.order = null; } }
  speak(text, kind = 'say') { if (this.line?.text === text && this.t - this.saidAt < 6) return; this.saidAt = this.t; this.line = { text, t: 0, kind }; this.lines.push({ text, at: this.t, kind }); if (this.lines.length > 60) this.lines.shift(); }

  // --- what it knows ----------------------------------------------------------------------------------------
  sees(w, x, z, r = 16) { const c = w.C, d = Math.hypot(x - c.x, z - c.z); return !c.down && d < r && (d < 3 || facing(c, x, z) > -.1) && w.G.see(c.x, c.z, x, z); }
  perceive(w, dt) {
    const b = this.b, { P, C } = w; b.t = w.t; b.home = w.home; b.P = { ...P, bag: { ...P.bag } }; b.C = { ...C, bag: { ...C.bag } };
    for (const i of w.items) { const k = b.items[i.id]; if (i.by) { if (!k.unseen || this.sees(w, i.x, i.z)) Object.assign(k, i, { unseen: false }); continue; } if (this.sees(w, i.x, i.z, 13)) { const news = k.unseen && !i.gone; Object.assign(k, i, { unseen: false, kind: i.box ? '?' : i.kind }); if (news) this.news(w, i); } }
    for (const f of w.foes) { const k = b.foes.find(q => q.id === f.id), see = this.sees(w, f.x, f.z) || (after(w, C) === f); if (see) { if (!k) { b.foes.push({ ...f, way: this.guessWay(f), at: 0, seen: this.t, trail: [[f.x, f.z]] }); this.news(w, f, true); } else { const T = k.trail; if (Math.hypot(T[T.length - 1][0] - f.x, T[T.length - 1][1] - f.z) > 1.5) { T.push([f.x, f.z]); if (T.length > 14) T.shift(); } Object.assign(k, f, { seen: this.t, trail: T, way: this.guessWay(f, T), at: 0 }); } } else if (k) { if (this.t - k.seen > 1 && this.sees(w, k.x, k.z, 12)) b.foes = b.foes.filter(q => q !== k); else if (this.t - k.seen > 25) k.mode = k.mode === 'out' ? 'out' : 'walk'; } }
    this.look -= dt; if (this.look < 0) { this.look = .3; const eye = a => { const x0 = Math.floor(a.x - O[0]), z0 = Math.floor(a.z - O[1]); for (let z = Math.max(0, z0 - 10); z < Math.min(N, z0 + 11); z++) for (let x = Math.max(0, x0 - 10); x < Math.min(N, x0 + 11); x++) { const c = z * N + x; if (this.seen[c] || w.G.solid[c] || sq(x - x0) + sq(z - z0) > 100) continue; if ((facing(a, x + .5 + O[0], z + .5 + O[1]) > .1 || sq(x - x0) + sq(z - z0) < 5) && w.G.see(a.x, a.z, x + .5 + O[0], z + .5 + O[1])) this.seen[c] = 1; } }; if (!C.down) eye(C); eye(P); }
    b.kinds = this.m.kinds;
  }
  guessWay(f, trail) { let x = f.x, z = f.z, r = 0; const dx = -Math.sin(f.yaw), dz = -Math.cos(f.yaw); while (r < 6 && this.b.G.fits(x + dx * .7, z + dz * .7)) { x += dx * .7; z += dz * .7; r += .7; } return [[x, z], trail?.[0] || [f.x, f.z]]; }
  news(w, o, foe) { // what it has found and you may not have
    if (this.t < 2 || (w.G.see(w.P.x, w.P.z, o.x, o.z) && far(w.P, o) < 14 && facing(w.P, o.x, o.z) > .5)) return; const key = (foe ? 'f' : 'i') + o.id; if (this.told.has(key)) return; if (!foe && !['cell'].includes(o.kind) && !o.box) return; this.told.add(key); this.marks.push({ x: o.x, z: o.z, foe, t: 0 }); if (this.line && this.line.t < 1.5) return; this.speak(foe ? `${o.kind === 'ear' ? 'A pale one, over there. Keep quiet.' : o.calm ? 'A caretaker. It won\'t mind us, as long as we take nothing.' : 'A caretaker, and it\'s angry.'}` : o.kind === 'cell' ? 'There\'s a cell here.' : 'Something to search over here.', 'news');
  }

  // --- learning from being surprised ------------------------------------------------------------------------
  notice(w, dt) {
    const K = this.m.kinds, lesson = (k, what, to) => { const was = K[k][what]; K[k][what] = to; const r = to / was; if (r > 1.25 || r < .8) { const more = r > 1, key = k + what + more; this.surprise = { k, what, more, t: this.t }; if (!this.known[key]) { this.known[key] = 1; const s = `The ${BREED[k]} ones ${what === 'hear' ? more ? 'hear further than I thought' : 'hardly hear a thing' : more ? 'see further than I thought' : 'don\'t see far'}.`; if (this.t - this.hurtAt.C > 3 && this.t - this.hurtAt.P > 3) this.speak(s + ' I\'ll remember.', 'learn'); this.lessonText = s; } } };
    for (const e of w.log) {
      const f = w.foes.find(f => f.id === e.id); if (e.e === 'heard' && this.sees(w, f.x, f.z) && e.d / e.r > K[f.kind].hear) lesson(f.kind, 'hear', e.d / e.r * 1.06); if (e.e === 'spot' && this.sees(w, f.x, f.z) && e.d > K[f.kind].sight) lesson(f.kind, 'sight', e.d * 1.04);
      if (e.e === 'hurt') { this.hurtAt[e.who] = this.t; if (this.plan) this.plan.blood = (this.plan.blood || 0) + 1; } if (e.e === 'got' && e.who === 'P') this.read.chose(e.kind, this.read.mood(w.P)); if (e.e === 'open' && e.who === 'P') this.read.chose('box', this.read.mood(w.P));
      if (e.who === 'P' && (e.e === 'hit' || e.e === 'out')) { this.m.you.strike[0]++; this.read.chose('foe', this.read.mood(w.P)); } if (e.e === 'out' || e.e === 'open') this.job = null;
      if (e.e === 'spot' || e.e === 'wind' || e.e === 'down' || e.e === 'hurt') { this.job = null; this.rest = 0; } if (e.e === 'give' && e.who === 'P') this.speak('Thank you.'); if (e.e === 'lift' && e.who === 'P') this.speak('I owe you one.'); 
      // The hand that finished it was yours, but the plan that turned its back to you was shared.
      if (e.e === 'out' && e.who === 'P' && this.plan.kind === 'draw' && this.plan.foe === e.id) { this.liked('draw', .5); this.speak('Good. That worked.'); }
    }
    // Things that did not happen teach as well: it should have heard that, and it did not.
    for (const n of w.noise) for (const f of w.foes) if (f.mode === 'walk' && !f.calm && this.sees(w, f.x, f.z)) { const r = far(f, n) / n.r; if (r > .3 && r < K[f.kind].hear) lesson(f.kind, 'hear', K[f.kind].hear + (r * .95 - K[f.kind].hear) * .5); }
    for (const f of w.foes) { const near = [w.P, w.C].filter(a => !a.down && facing(f, a.x, a.z) > .7 && w.G.see(f.x, f.z, a.x, a.z)).map(a => far(a, f)).sort((a, b) => a - b)[0]; if (f.mode === 'walk' && !f.calm && f.aware === 0 && near < K[f.kind].sight && near > 2 && this.sees(w, f.x, f.z)) { this.idle[f.id] = (this.idle[f.id] || 0) + dt; if (this.idle[f.id] > .6) { this.idle[f.id] = 0; lesson(f.kind, 'sight', K[f.kind].sight + (near * .97 - K[f.kind].sight) * .5); } } else this.idle[f.id] = 0; }
    for (const f of w.foes) if (f.mode !== 'out' && far(f, w.P) < REACH && facing(f, w.P.x, w.P.z) < 0) { this.missed = (this.missed || 0) + dt; if (this.missed > 1.6) { this.missed = 0; this.m.you.strike[1]++; } }
  }
  get style() { const [a, b] = this.m.you.strike; return { strike: a / (a + b) }; }
  liked(kind, by) { this.m.like[kind] = clamp((this.m.like[kind] || 0) + by, -4, 3); }
  nerve(kind) { const [y, n] = this.m.nerve[kind] || [0, 0]; return (y + 1) / (y + n + 2.4); }
  answered(kind, yes) { const v = this.m.nerve[kind] ||= [0, 0]; v[yes ? 0 : 1]++; this.liked(kind, yes ? .4 : -1.2); }

  // --- what it could do -------------------------------------------------------------------------------------
  options() {
    const b = this.b, { P, C, G } = b, hunted = [after(b, P), after(b, C)].filter(Boolean), out = [{ kind: 'follow' }], add = o => { if (!(this.no.get(id(o)) > this.t)) out.push(o); }; if (C.down) return out; if (P.down) return [{ kind: 'lift' }, { kind: 'follow' }, ...b.foes.filter(f => f.mode !== 'out' && far(f, P) < 8).flatMap(f => [{ kind: 'strike', foe: f.id }, { kind: 'draw', foe: f.id, ...this.away(f) }])];
    // With something on either of you, nothing else is worth talking about.
    if (hunted.length) { for (const f of new Set(hunted)) { out.push({ kind: 'strike', foe: f.id }, { kind: 'draw', foe: f.id, ...this.away(f) }); } if (C.cell !== null) add({ kind: 'home' }); return out; }
    if (C.cell !== null) add({ kind: 'home' }); else for (const i of b.items.filter(i => !i.gone && !i.by).map(i => ({ i, d: G.dist(C.x, C.z, i.x, i.z) - (i.kind === 'cell' ? 14 : 0) })).sort((a, b) => a.d - b.d).slice(0, 6)) add({ kind: 'fetch', item: i.i.id, what: i.i.box ? 'box' : i.i.kind });
    for (const f of b.foes) { if (f.mode === 'out' || f.calm || far(f, C) > 18) continue; add({ kind: 'strike', foe: f.id }); if (far(f, P) < 14) add({ kind: 'draw', foe: f.id, ...this.away(f) }); if (C.bag.stone && far(f, C) < 15 && (f.mode === 'walk' || f.mode === 'look')) { const s = this.toss(f); if (s) add({ kind: 'lure', foe: f.id, ...s }); } }
    for (const s of this.frontier()) add({ kind: 'scout', ...s }); if (C.bag.water && C.dry > .4) add({ kind: 'drink' }); if (C.bag.water && P.dry > .4 && !P.bag.water) add({ kind: 'give', what: 'water' }); if (C.bag.cloth && C.hp < HP - 1) add({ kind: 'bind', who: 'C' }); if (C.bag.cloth && P.hp < P.max - 1) add({ kind: 'bind', who: 'P' }); if (!C.bag.water && P.bag.water && C.dry > .55) add({ kind: 'ask', what: 'water' }); if (C.hp < 3 && C.cell === null) add({ kind: 'home' }); return out;
  }
  away(f) { const g = this.read.top, p = g.x !== undefined && g.kind !== 'you' ? g : this.b.P, G = this.b.G; let best = null, s = -1; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = f.x + Math.sin(a) * 9, z = f.z + Math.cos(a) * 9; if (!G.fits(x, z)) continue; const v = Math.hypot(x - p.x, z - p.z) + Math.hypot(x - this.b.P.x, z - this.b.P.z) * .5; if (v > s) { s = v; best = { x, z }; } } return best || { x: HOME[0], z: HOME[1] }; }
  toss(f) { const g = this.read.top, p = g.x !== undefined && g.kind === 'item' ? g : this.b.P, { G, C } = this.b, hear = this.m.kinds[f.kind].hear * 8; let best = null, s = far(f, p) + 1; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = Math.min(7, hear * .9), x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r; if (!G.fits(x, z) || Math.hypot(x - C.x, z - C.z) > 13) continue; const v = Math.hypot(x - p.x, z - p.z); if (v > s) { s = v; best = { x, z }; } } return best; }
  // Places it could stand to see the most of what neither of you has seen.
  frontier() { if (this.fr && this.t - this.fr.t < 1.5) return this.fr.list; const { G, C, P } = this.b, c = []; for (let z = 2; z < N - 1; z += 3) for (let x = 2; x < N - 1; x += 3) { const X0 = x + O[0] + .5, Z0 = z + O[1] + .5; if (!G.fits(X0, Z0, .4) || far({ x: X0, z: Z0 }, P) > 16) continue; const d = G.dist(C.x, C.z, X0, Z0); if (d > 22 || d < 2) continue; let n = 0; for (let j = -6; j <= 6; j += 2) for (let i = -6; i <= 6; i += 2) { const X = x + i, Z = z + j; if (X < 1 || Z < 1 || X >= N - 1 || Z >= N - 1) continue; const k = Z * N + X; if (!this.seen[k] && !G.solid[k] && G.see(X0, Z0, X0 + i, Z0 + j)) n++; } if (n > 2) c.push({ x: X0, z: Z0, gain: Math.min(1, n / 22), v: n / 22 - d / 30 - far({ x: X0, z: Z0 }, P) / 60 }); } c.sort((a, b) => b.v - a.v); const list = []; for (const q of c) if (list.length < 2 && list.every(o => far(o, q) > 6)) list.push(q); this.fr = { t: this.t, list }; return list; }

  // --- imagining ----------------------------------------------------------------------------------------------
  // How well things stand, taken apart so that it can say what mattered.
  worth(w, plan, goal, s) {
    const { P, C } = w, v = {}, bag = k => P.bag[k] + C.bag[k], b0 = this.b, near = (x, z, a, slow = 14) => Math.exp(-w.G.dist(a.x, a.z, x, z) / slow);
    v.you = P.hp * 3.5 - (P.down ? 26 : 0); v.me = C.hp * 2.6 - (C.down ? 18 : 0); v.dryYou = -14 * sq(P.dry); v.dryMe = -12 * sq(C.dry); v.supply = 0; const thirst = Math.max(b0.P.dry, b0.C.dry), hurt = 2 * HP - b0.P.hp - b0.C.hp;
    const V = { water: 1.5 + 4 * thirst, cloth: 1.2 + hurt * .8, stone: .6, scrap: 1.6, cell: 7, '?': 2.6, empty: 0 }; for (const [k, m] of [['water', 1], ['cloth', 1], ['stone', 1], ['scrap', 1]]) { let n = bag(k), g = 1; while (n-- > 0) { v.supply += V[k] * g * m * .8; g *= k === 'stone' ? .4 : k === 'scrap' ? .9 : .6; } }
    v.cell = w.home * 12; v.help = 0; v.info = 0; for (const a of [P, C]) if (a.cell !== null) v.cell += 6 + 6 * near(...HOME, a, 16) + (a === C && plan.kind === 'home' ? 1.5 : 0);
    for (const i of w.items) { if (i.gone || i.by) { if (!i.unseen && i.gone && b0.items[i.id].box && !b0.items[i.id].gone) v.supply += V['?']; continue; } if (!i.box && b0.items[i.id].box) v.supply += V['?']; const k = V[i.box ? '?' : i.kind] || 0, mineToo = plan.kind === 'fetch' && plan.item === i.id && C.cell === null ? near(i.x, i.z, C) : 0, yoursToo = goal.kind === 'item' && goal.id === i.id && P.cell === null && !P.down ? near(i.x, i.z, P) : 0; if (i.kind === 'cell') v.cell += k * .85 * Math.max(mineToo, yoursToo * .9); else v.supply += k * .8 * Math.max(mineToo, yoursToo * .9); if (yoursToo) for (const f of w.foes) if (f.mode !== 'out') v.help -= 2.2 * Math.max(0, 1 - far(f, i) / 6); }
    if (plan.kind === 'scout') v.info += (this.wild ? 1.1 : 3.6) * plan.gain * near(plan.x, plan.z, C, 11); v.foe = 0; v.eyes = 0; for (const f of w.foes) { if (f.mode === 'out') { v.foe += 3; continue; } if (f.calm) continue; if (f.mode === 'chase' || f.mode === 'wind' || f.mode === 'rest') { if (f.who === 'P') v.eyes -= 5 * Math.max(.3, 1 - far(f, P) / 12); else v.eyes -= 1.6 * Math.max(.3, 1 - far(f, C) / 9); } if (f.hits) v.foe += 1; }
    const D = far(P, C); v.near = -(w.foes.some(f => f.mode !== 'out' && !f.calm) ? .16 : .04) * Math.max(0, D - (this.wild ? 6 : 9)) * (this.wild ? 2 : 1) - (P.hp < 3 ? .12 * D : 0); if (plan.kind === 'ask') v.dryMe += 6 * sq(C.dry); return v;
  }
  play(plan, goal) { const w = this.b.copy(this.m.kinds), s = {}, st = this.style, scare = { P: 0, C: 0 }; w.foes.forEach(f => { f.hits = f.hits || 0; }); for (let t = 0; t < AHEAD; t += STEP) { w.step(STEP, yours(w, goal, st), mine(w, plan, s)); for (const e of w.log) if (e.e === 'wind') scare[e.who]++; if (w.P.down && w.C.down) break; } const v = this.worth(w, plan, goal, s); // In its head nobody ever stumbles, so a club swung and missed still counts for something, and for more the less you can take.
    v.you -= scare.P * (.7 + .35 * (HP - w.P.hp)); v.me -= scare.C * (.6 + .4 * (HP - w.C.hp)); return { v, end: { x: w.C.x, z: w.C.z } }; }
  // A whole decision, done a slice at a time so that it never holds up a frame.
  *decide() {
    const goals = this.read.list.slice(0, 3).map(g => ({ ...g })), sum = goals.reduce((s, g) => s + g.p, 0) || 1; if (!goals.length) goals.push({ kind: 'still', p: 1 }); const list = this.options(), cur = this.plan; if (this.order) list.push(this.order); if (!list.some(o => id(o) === id(cur)) && !this.done(this.b)) list.push(cur); const res = []; let runs = 0;
    for (const p of list) { const r = this.play(p, goals[0]); runs++; res.push({ plan: p, rs: [r], v: r.v }); yield; } for (const r of res) r.score = this.total(r.v, r.plan); res.sort((a, b) => b.score - a.score);
    // The most promising are tried again in case you are after something else.
    for (const r of res.filter((r, i) => i < 5 || r.plan.kind === 'follow' || id(r.plan) === id(cur) || r.plan === this.order)) { const v = {}; let left = 1; for (let k = 0; k < goals.length; k++) { const g = goals[k], w = g.p / sum || 1, q = k ? this.play(r.plan, g) : r.rs[0]; if (k) { runs++; r.rs.push(q); } for (const n in q.v) v[n] = (v[n] || 0) + q.v[n] * w; left -= w; } r.v = v; r.score = this.total(v, r.plan); r.wide = true; yield; }
    for (const r of res) if (r.wide) r.score = this.steady(r);
    const wide = res.filter(r => r.wide).sort((a, b) => b.score - a.score); this.runs = runs; return { list: wide, all: res, base: wide.find(r => r.plan.kind === 'follow') || wide[wide.length - 1] };
  }
  // One look ten seconds ahead is a noisy thing, so opinions carry over from one decision to the next.
  steady(r) { const k = id(r.plan), o = this.op?.get(k); const v = o && this.t - o.t < 2.5 ? o.v + (r.score - o.v) * .5 : r.score; (this.op ||= new Map()).set(k, { v, t: this.t }); return v; }
  total(v, plan) { let s = 0; for (const k in v) s += v[k]; s += (this.m.like[plan.kind] || 0) * .8; if (id(plan) === id(this.plan) && this.phase !== 'ask') s += .9; if (plan.kind === 'follow') s += .4; return s; }

  // --- choosing, showing, doing ---------------------------------------------------------------------------------
  done(w) {
    const p = this.plan, { P, C } = w, i = p.item !== undefined && this.b.items[p.item], f = p.foe !== undefined && this.b.foes.find(f => f.id === p.foe);
    switch (p.kind) { case 'fetch': return !i || (i.gone || (i.by && i.by !== 'C')) || (i.by === 'C' ? 'next' : false); case 'home': return C.cell === null && Math.hypot(C.x - HOME[0], C.z - HOME[1]) < 2.4; case 'scout': return (this.s.look || 0) > 25; case 'strike': return !f || f.mode === 'out'; case 'draw': return !f || f.mode === 'out' || this.pt > 14; case 'lure': return !!this.s.thrown || !C.bag.stone; case 'give': return !C.bag[p.what]; case 'ask': return P.bag.water === 0 || C.bag.water > 0; case 'drink': return !C.bag.water || C.dry < .3; case 'bind': return !C.bag.cloth || (p.who === 'P' ? P : C).hp >= (p.who === 'P' ? P : C).max; case 'lift': return !P.down; case 'goto': return Math.hypot(p.x - C.x, p.z - C.z) < .7 && this.pt > 6; default: return false; }
  }
  take(r, base, why) {
    const old = this.plan, p = r.plan; this.close(old); this.plan = { ...p, ordered: p === this.order || p.ordered }; this.s = {}; this.pt = 0; const lose = base ? base.v.me - r.v.me : 0, first = Math.min(...r.rs.map(q => q.v.me)); this.risk = Math.max(0, (this.b.C.hp * 2.6 - Math.min(first, r.v.me)) / 2.6); const danger = !!(after(this.b, this.b.P) || after(this.b, this.b.C)); this.why = why ?? this.reason(r, base); const text = this.words(this.plan, this.why);
    const bold = (p.kind === 'draw' || (p.kind === 'strike' && !danger) || this.risk > .5) && !this.plan.ordered && !danger, tight = this.b.foes.some(f => f.id === p.foe && (f.aware > 0 || far(f, this.b.P) < 4)), ask = p.kind === 'ask' || (bold && !tight && this.nerve(p.kind) < .62);
    this.phase = p.kind === 'follow' ? 'do' : ask ? 'ask' : 'show'; this.lead = danger ? .35 : 1.1; if (p.kind === 'follow') { if (danger && after(this.b, this.b.C)) this.speak('It\'s after me. Hit its back!', 'plan'); else if (old.kind !== 'follow' && this.why === 'near' && this.t > this.quiet) this.speak(text); } else this.speak(ask && p.kind !== 'ask' ? text.replace(/\.$/, '. All right?') : text, ask ? 'ask' : 'plan'); this.quiet = this.t + 2.5; 
  }
  // The end of a plan is where it finds out whether it was a good one.
  close(p) {
    if (!p || p.closed || p.kind === 'follow') return; p.closed = true; const ok = this.done(this.b), bad = p.blood || 0;
    if (bad && !p.ordered) { this.liked(p.kind, -.7 * bad); const s = this.surprise; if (s && this.t - s.t < 12 && this.lessonText) this.own = 'My mistake. ' + this.lessonText; else if (bad) this.own = 'That was a bad idea. Sorry.'; }
    else if (ok && !bad) { this.liked(p.kind, .12); if (p.ordered && p.doubted) { this.own = 'You were right.'; this.liked(p.kind, .8); } } this.surprise = null;
  }
  reason(r, base) {
    if (r.plan === this.order || r.plan.ordered) return 'wish'; if (!base || base === r) return null; let k = null, top = .35; for (const n in r.v) { const d = r.v[n] - (base.v[n] || 0); if (d > top) { top = d; k = n; } } const g = this.read.top; if (r.plan.kind === 'fetch' && g.kind === 'item' && g.id !== r.plan.item && g.p > .4 && ['cell', 'supply'].includes(k)) return 'split'; return k;
  }
  words(p, why) {
    const f = this.b.foes.find(f => f.id === p.foe), who = f ? 'it' : 'it', g = this.read.top, on = f && after(this.b, this.b.P) === f, goal = g.what === 'nothing' || g.kind !== 'item' ? null : NAMES[g.what], because = { you: ' before it reaches you', eyes: on ? ' before it reaches you' : '', help: goal ? ` so you can get ${goal}` : '', dryYou: '. You need a drink', dryMe: '. I\'m parched', foe: '', info: '', cell: '', supply: '', near: '', me: '' }[why] ?? '';
    switch (p.kind) {
      case 'fetch': { const n = NAMES[p.what]; if (why === 'split') return `You get ${goal}, I'll get ${n === goal ? 'the other one' : n}.`; if (why === 'wish') return p.what === 'box' ? 'I\'ll open it.' : `Got it. I'll get ${n}.`; return p.what === 'box' ? 'I\'ll see what\'s in there.' : p.what === 'scrap' ? 'I can use that.' : `I'll get ${n}${p.what === 'water' ? this.b.P.dry > this.b.C.dry && this.b.P.dry > .5 ? '. You need it' : this.b.C.dry > .5 ? '. I need it' : '' : ''}.`; }
      case 'home': return this.b.C.cell !== null ? 'I\'ll take the cell to where it goes.' : 'I\'m hurt. I\'ll go back.'; case 'scout': return why === 'wish' ? 'I\'ll have a look.' : 'I\'ll look round that corner.';
      case 'strike': return why === 'wish' ? `I'll get behind ${who}.` : on ? 'Keep it looking at you. I\'ll get behind it.' : `I'll get behind ${who}${because}.`;
      case 'draw': return on ? 'I\'ll pull it off you. Hit its back.' : `I'll draw it off${because}.`; case 'lure': return `I'll throw a stone and move ${who}${because}.`; case 'give': return p.what === 'water' ? 'Here, drink this. You look dry.' : `Take ${NAMES[p.what]}.`; case 'ask': return 'I\'m parched. Can you spare the water?'; case 'drink': return 'I need a drink.'; case 'bind': return p.who === 'P' ? 'Hold still. You\'re hurt.' : 'Give me a moment. I\'m hurt.'; case 'lift': return 'I\'m coming. Stay with me.'; case 'goto': return 'On my way.'; case 'stay': return 'I\'ll wait here.'; default: return why === 'near' ? 'I\'ll stay close.' : 'I\'m with you.';
    }
  }

  // --- what you tell it with your hands and head -------------------------------------------------------------------
  // g: { yes, no, up, go, come, point: null | { kind: 'item' | 'foe' | 'spot' | 'me', id, x, z } }
  hear(g, w) {
    const p = this.plan;
    if (g.point && !w.C.down) {
      const q = g.point, o = q.kind === 'item' ? this.b.items[q.id] : null; if (q.kind === 'item') { const i = w.items[q.id]; Object.assign(o, i, { kind: i.box ? '?' : i.kind, unseen: false }); } if (q.kind === 'foe' && !this.b.foes.some(f => f.id === q.id)) { const f = w.foes.find(f => f.id === q.id); this.b.foes.push({ ...f, way: this.guessWay(f), at: 0, seen: this.t, trail: [[f.x, f.z]] }); }
      const order = q.kind === 'item' ? { kind: 'fetch', item: q.id, what: w.items[q.id].box ? 'box' : w.items[q.id].kind } : q.kind === 'foe' ? { kind: 'strike', foe: q.id } : q.kind === 'spot' ? { kind: this.seen[cell(q.x, q.z)] ? 'goto' : 'scout', x: q.x, z: q.z, gain: .6 } : { kind: 'follow' }; order.ordered = true; if (p.ordered && id(p) === id(order)) return; this.no.delete(id(order));
      // It says so once if it thinks an order is a bad one. Point again and it goes.
      const again = this.doubt && id(this.doubt.plan) === id(order) && this.t - this.doubt.t < 9, goal = this.read.top, r = this.play(order, goal), f = this.play({ kind: 'follow' }, goal), cost = f.v.me + f.v.you - r.v.me - r.v.you; if (cost > 1.6 && !again && !this.held) { this.doubt = { plan: order, t: this.t }; this.speak(f.v.you - r.v.you > 2 ? 'That leaves you on your own with it. Point again if you\'re sure.' : 'I don\'t think I\'d make it. Point again if you\'re sure.', 'ask'); return; }
      order.doubted = again; this.order = order; this.no.clear(); this.take({ plan: order, v: r.v, rs: [r] }, { v: f.v }, 'wish'); this.lead = .5; this.phase = 'show'; if (again) this.speak('Your call.', 'plan'); if (this.held && order.kind === 'strike') this.plan.wait = true; this.job = null; return;
    }
    if (g.yes) { if (this.phase === 'ask') { this.answered(p.kind, true); if (p.kind === 'ask') { this.wantGift = true; } this.phase = 'do'; this.pt = 0; } else if (this.phase === 'show') { this.liked(p.kind, .3); this.phase = 'do'; this.pt = 0; } else if (this.doubt && this.t - this.doubt.t < 6) { const d = this.doubt.plan; this.hear({ point: d.item !== undefined ? { kind: 'item', id: d.item } : d.foe !== undefined ? { kind: 'foe', id: d.foe } : { kind: 'spot', x: d.x, z: d.z } }, w); } }
    if (g.no) { if (this.doubt && this.t - this.doubt.t < 6) { this.doubt = null; this.speak('Good.'); } else if (p.kind !== 'follow' && p.kind !== 'lift') { this.answered(p.kind, false); this.no.set(id(p), this.t + 25); this.no.set(p.kind, this.t + 6); this.order = null; p.closed = true; this.plan = { kind: 'follow' }; this.phase = 'do'; this.s = {}; this.pt = 0; this.speak('All right, I won\'t.'); this.job = null; this.rest = .8; } }
    if (g.up) { if (!this.held) { this.held = true; const f = p.kind === 'strike'; if (f) p.wait = true; else this.speak('Holding.'); this.readySaid = false; } } else if (this.held && (g.go || g.down)) { this.held = false; if (p.kind === 'strike' && p.wait) { p.wait = false; this.speak('Now!'); } this.rest = 0; }
    if (g.come) { this.order = null; this.close(p); this.plan = { kind: 'follow', ordered: true, until: this.t + 6 }; this.phase = 'do'; this.pt = 0; this.s = {}; this.speak('Coming.'); this.job = null; this.rest = 5; }
  }

  // One moment: look, learn, think a little, and answer with what to do.
  tick(dt, w, look, g = {}) { const c = this.live(dt, w, look, g); if (c.yaw !== undefined) c.yaw = turnTo(w.C.yaw, c.yaw, 8 * dt); c.skip = i => this.no.get('fetch:' + i) > this.t; return c; } // what you told it to leave, it leaves
  live(dt, w, look, g) {
    this.t += dt; if (this.line) this.line.t += dt; for (const m of this.marks) m.t += dt; this.marks = this.marks.filter(m => m.t < 9); this.perceive(w, dt); this.notice(w, dt); this.read.tick(dt, this.b, look); this.wantGift = false; this.hear(g, w); this.pt += dt; this.rest -= dt; if (w.C.down) { this.job = null; if (this.plan.kind !== 'follow') { this.close(this.plan); this.plan = { kind: 'follow' }; this.phase = 'do'; } return {}; }
    if (this.own && this.t - Math.max(this.hurtAt.P, this.hurtAt.C) > 1.5 && !after(w, w.C) && !after(w, w.P) && (!this.line || this.line.t > 1.4)) { this.speak(this.own, 'learn'); this.own = null; }
    const danger = !!(after(w, w.P) || after(w, w.C)); if (!this.job && this.rest <= 0) this.job = this.decide(); if (this.job) { const t0 = this.now(); let r; do r = this.job.next(); while (!r.done && this.now() - t0 < this.budget); if (r.done) { this.job = null; this.rest = danger ? .15 : .5; this.judge(r.value, danger); } }
    const end = this.phase === 'do' && this.done(w); if (end) { if (end === 'next') { this.close(this.plan); this.plan = { kind: 'home', ordered: this.plan.ordered }; this.s = {}; this.pt = 0; if (this.plan.ordered) this.order = this.plan; if (!w.C.down && w.C.cell !== null) this.speak('Got it. I know where this goes.', 'plan'); } else { this.close(this.plan); if (this.order && id(this.order) === id(this.plan)) this.order = null; this.plan = { kind: 'follow' }; this.phase = 'do'; this.s = {}; this.pt = 0; this.rest = 0; } }
    if (this.phase === 'show' && this.pt > this.lead) { this.phase = 'do'; this.pt = 0; } if (this.phase === 'ask' && this.pt > (this.plan.kind === 'ask' ? 9 : 5)) { const k = this.plan; this.no.set(id(k), this.t + (k.kind === 'ask' ? 45 : 14)); k.closed = true; this.plan = { kind: 'follow' }; this.phase = 'do'; this.pt = 0; this.rest = 0; }
    if (this.held && !danger && !(this.plan.kind === 'strike' && this.plan.wait)) { const [x, z] = this.eyes(w); return { yaw: yawTo(w.C, x, z), held: true }; }
    if (this.phase === 'show' || (this.phase === 'ask' && this.plan.kind !== 'ask')) { const c = mine(this.b, danger ? this.plan : { kind: 'follow' }, {}); if (!danger) { const [x, z] = this.eyes(w); if (Math.hypot(w.P.x - w.C.x, w.P.z - w.C.z) < 4) { c.vx = c.vz = 0; } c.yaw = this.phase === 'ask' && this.pt > .9 ? yawTo(w.C, w.P.x, w.P.z) : yawTo(w.C, x, z); delete c.do; } return c; }
    const c = mine(this.b, this.plan, this.s); if (c.ready && !this.readySaid) { this.readySaid = true; this.speak('Ready. Drop your hand.', 'ask'); } return c;
  }
  // Where the plan is, for looking at, pointing at and drawing.
  eyes(w) { const p = this.plan, i = p.item !== undefined && this.b.items[p.item], f = p.foe !== undefined && this.b.foes.find(f => f.id === p.foe); if (p.kind === 'lure') return [p.x, p.z]; if (f) return [f.x, f.z]; if (i) return [i.x, i.z]; if (p.kind === 'home') return HOME; if (p.x !== undefined) return [p.x, p.z]; return [w.P.x, w.P.z]; }
  judge({ list, all, base }, danger) {
    this.best = list; this.all = all; const cur = list.find(r => id(r.plan) === id(this.plan)), top = list.find(r => !(this.no.get(id(r.plan)) > this.t || this.no.get(r.plan.kind) > this.t)) || base; if (!top) return;
    if (this.phase === 'ask' || this.held) return; if (this.plan.ordered && this.plan.kind !== 'follow' && !(danger && cur && top.score - cur.score > 7)) return; if (this.plan.until > this.t) return;
    if (cur && id(top.plan) === id(cur.plan)) { if (top.plan.kind === 'draw') Object.assign(this.plan, { x: top.plan.x, z: top.plan.z }); return; } 
    // Once it has said it will do a thing, it takes a lot to change its mind: a plan you cannot count on is no use to you.
    const idle = this.plan.kind === 'follow', edge = danger ? this.pt < 2.5 ? 4 : 2 : idle ? this.pt < 1.5 ? 2 : .5  : this.plan.kind === 'scout' ? 2 : this.pt < 4 ? 5 : 3; if (!cur || (this.fresh && danger && !this.plan.brave) || top.score > cur.score + edge) this.take(top, base); if (danger) { this.plan.brave = true; this.fresh = false; } else this.fresh = true;
  }
  save() { return JSON.parse(JSON.stringify(this.m)); }
}
export const id = p => p.kind + ':' + (p.item ?? p.foe ?? p.who ?? p.what ?? (p.x !== undefined ? `${p.x | 0},${p.z | 0}` : ''));
