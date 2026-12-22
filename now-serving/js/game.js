// The room at work: what may change and when, who is where, what you are looking at, and what gets drawn. The story is in story.js.
import { m4, quat, clamp, lerp, smooth, mod, rng, TAU } from './math.js';
import { inView } from './render.js';
import { Part, upload, pieces, people, tank, fishMesh, chairMesh, hang, SKIES, TANK, X, Z0, Z1, H, EYE } from './room.js';
import * as beyond from './beyond.js';
import * as live from './live.js';
import { LINES } from './lines.js';
import { story, quick, ENDINGS } from './story.js';
const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), Y = a => quat.axis(0, 1, 0, a), Xq = a => quat.axis(1, 0, 0, a), Zq = a => quat.axis(0, 0, 1, a), M = (q, p, s = 1) => m4.fromQP(m4.create(), q, p, s), ang = (a, b) => Math.acos(clamp((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b) || 1), -1, 1));
// The light in each era, and in the places after it.
const LIGHT = [
  { amb: [.98, 1, .92], gnd: [.8, .84, .76], sunC: [.16, .16, .13] }, { amb: [1, 1.02, 1.02], gnd: [.88, .9, .94], sunC: [.14, .14, .14] }, { amb: [.8, .84, .92], gnd: [.6, .67, .8], sunC: [.1, .1, .08] }, { amb: [1.06, .9, 1.04], gnd: [.92, .72, .92], sunC: [.3, .2, .12] }, { amb: [.62, .66, .95], gnd: [.4, .36, .6], sunC: [.4, .36, .3] }, { amb: [.62, .56, .46], gnd: [.2, .19, .2], sunC: [.75, .68, .5] },
].map(o => ({ ...o }));
const VOID = { city: { zen: '04041c', mid: '142058', fog: '20347c', low: '02020c' }, people: { zen: '180818', mid: '502030', fog: 'c06840', low: '1c0818' }, fish: { zen: '30a8b0', mid: '106878', fog: '0c4860', low: '021820' }, dark: { zen: '040408', mid: '050509', fog: '08080c', low: '020204' }, dawn: { zen: '182868', mid: '8858a0', fog: 'f8b088', low: '482858' } };
export const PLACE = { desk: [-2.6, 1.45, -.55], tank: [2.6, 1.2, -.35], window: [0, 1.45, -3.4], walter: [2.1, 1.1, -2.4], sign: [0, 2.33, -3.4], clock: [2.05, 2.2, -3.4], table: [.62, .65, -.62], plant: [2.7, .9, -2], door: [0, 1.2, 2.8], ceiling: [1.25, 1.75, -1.95] };
const saved = () => { try { return JSON.parse(localStorage.nowserving || '{}'); } catch { return {}; } };

export class Game {
  constructor(R, snd) { this.R = R; this.snd = snd; this.time = 0; this.rig = { x: 0, z: 0, yaw: 0, y: 0 }; this.head = [0, EYE, 0]; this.look = [0, 0, -1]; this.views = []; this.hands = []; this.fade = 0; this.white = 0; this.captions = true; this.rnd = rng(Date.now() & 65535); }
  build() {
    const R = this.R, P = f => { const p = new Part(); f(p.op, p); return upload(R, p); }; this.who = people(R); this.fish = ['fish0', 'fish1', 'fish2'].map(n => fishMesh(R, n, .17)); this.bigfish = fishMesh(R, 'fish2', .62); this.seat = chairMesh(R);
    const hand = n => P(m => { m.set({ tex: 'hand' + n, col: [1.05, 1.05, 1.05] }); m.box(0, -.015, .02, .075, .03, .09, { rep: .2, bottom: 1 }); for (let i = 0; i < 4; i++) m.box(-.028 + i * .019, -.012, -.05, .015, .02, .055 + (i === 1 || i === 2 ? .012 : 0), { rep: .2, bottom: 1 }); m.tube([[.03, 0, .04, .012], [.06, .012, 0, .011], [.05, .014, -.03, .009]], 5, { rep: .2 }); m.set({ tex: ['cardigan', 'smoothsuit', 'smoothsuit', 'fleshlight'][n] && ['someonecoat', 'someonecoat', 'smoothsuit', 'fleshlight'][n] }); m.box(0, -.025, .12, .085, .05, .12, { rep: .3, bottom: 1 }); }); this.handG = [0, 1, 2, 3].map(hand);
    this.ticketG = P(m => { hang(m, 'ticket', (u, v) => [(u - .5) * .085, .06 - v * .085, 0], [0, 0, 1]); m.set({ tex: 'ticketstock' }); m.quad([-.0425, -.025, -.001], [.0425, -.025, -.001], [.0425, .06, -.001], [-.0425, .06, -.001], { out: [0, 0, -1] }); });
    const slim = n => P(m => { m.set({ tex: 'linen' }); m.box(0, -.004, 0, .15, .008, .2, { rep: .3, bottom: 1 }); m.set({ tex: 'mag' + n }); m.quad([-.075, .005, .1], [.075, .005, .1], [.075, .005, -.1], [-.075, .005, -.1], { out: [0, 1, 0] }); }), cube = (t, s = .075) => P(m => { m.set({ tex: t, col: [1.05, 1.05, 1.05] }); m.box(0, -s / 2, 0, s, s, s, { fit: 1, bottom: 1 }); });
    this.itemG = { mag: [0, 1, 2, 3].map(slim), cube: ['cube0', 'cube1', 'roomlet', 'roomlet'].map(t => cube(t)) }; this.shell = P(m => { m.set({ tex: 'chrome', col: [1.1, 1, .8] }); for (const a of [0, TAU / 3, TAU / 1.5]) { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * TAU, x = Math.cos(t) * .085, y = Math.sin(t) * .085; p.push([x * Math.cos(a), y, x * Math.sin(a), .003]); } m.tube(p, 3); } });
    this.secondHand = P(m => { m.set({ tex: 'orange', col: [1.2, .6, .5] }); m.quad([-.004, -.03, 0], [.004, -.03, 0], [.003, .16, 0], [-.003, .16, 0], { out: [0, 0, 1] }); }); this.glowG = P((m, p) => { p.add.set({ tex: 'halo', col: [1, 1, 1] }); p.add.quad([-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0], { two: true }); }); this.waterG = P((m, p) => { p.add.set({ tex: 'light', col: [.03, .09, .1] }); const f = TANK.x - TANK.d / 2 - .002; p.add.quad([f, TANK.y, TANK.z - .74], [f, TANK.y, TANK.z + .74], [f, TANK.y + TANK.h, TANK.z + .74], [f, TANK.y + TANK.h, TANK.z - .74], { two: true }); });
    this.mug = P(m => { m.set({ tex: 'mugglaze', col: [1.05, 1.05, 1.05] }); m.cyl(0, 0, 0, .042, .045, .1, 8, { rep: .3, cap: 1 }); m.box(.055, .03, 0, .02, .05, .015, { rep: .3, bottom: 1 }); }); this.plateBack = P(m => hang(m, 'plate', (u, v) => [-2.02 + .1, 1.12 - v * .13, -.68 + u * .26], [-1, 0, 0]));
    this.cache = {}; this.field = {}; this.begun = false; this.reset();
  }
  mesh(id, v) { const k = id + v; if (this.cache[k]) return this.cache[k]; const s = this.slot[id], P = new Part(); s.build(P, v); return this.cache[k] = upload(this.R, P, s.far); }
  far(n) { return this.field[n] ||= { stars: () => beyond.stars(this.R, false), tidy: () => beyond.stars(this.R, true), city: () => beyond.city(this.R), people: () => beyond.everybody(this.R), fish: () => beyond.sea(this.R), whale: () => beyond.leviathan(this.R), motes: () => beyond.motes(this.R), floor: () => beyond.floorGlass(this.R), door: () => beyond.doorway(this.R), open: () => beyond.open(this.R), bench: () => beyond.bench(this.R), pane: () => beyond.pane(this.R), outside: () => beyond.outside(this.R) }[n](); }
  // Back to four in the afternoon.
  reset() {
    this.slot = {}; this.slots = pieces(); for (const s of this.slots) { this.slot[s.id] = s; s.hid = 0; } const { snd } = this; snd.shush(); snd.hushMusic(.5); const sv = this.save = { visits: 0, seen: [], ...saved() };
    Object.assign(this, { n: 0, cap: 0, era: 0, pos: 0, wait: 0, until: null, caption: null, capT: 0, asking: null, answer: 0, calls: [], watch: { desk: 0, tank: 0, window: 0 }, held: {}, lead: null, scene: 'room', void: null, tidy: false, fields: [], extras: [], light: { ...LIGHT[0] }, lightTo: 0, sky: null, skySnap: true, space: 0, whiteTo: 0, fadeTo: 1, speaking: null, handV: 0, handSeen: [0, 0], items: [{ id: 'mag', home: [.55, .645, -.6], yaw: .5 }, { id: 'cube', home: [.76, .677, -.68], yaw: .3 }].map(i => ({ ...i, v: 0, want: 0, p: [...i.home], q: Y(i.yaw), by: null })), nods: [], lastAns: -9, clockHeld: 0, drift: null, over: null, picked: false, mins: 960, signN: 1, anchor: null, anchorT: 0, turns: 0, sat: 0, walk: null, secret: false, dressed: null, fire: 0, whale: 0, rise: 0, ring: 0, lid: 0, pane: 0, walt: 0, near: 0, quiet: 0, menu: null, clockT: 0, handNow: 0, snapLight: 0 });
    if (this.rig.yaw || this.rig.x) { Object.assign(this.rig, { x: 0, z: 0, yaw: 0, y: 0 }); this.faceRig?.(); } live.paintSign(this.R, '1', 'NOT LONG', 0); live.paintClock(this.R, 960, 0); live.paintNews(this.R, 'THE EVENING NEWS', 'MILD. SOME CLOUD LATER.', 0); live.paintGlass(this.R, ''); live.paintTicket(this.R); live.paintPlate(this.R, 'JEAN', 0); this.stubs(); snd.space(0); snd.mix(.9, 0, 0, 1); snd.begin(); this.lights(1); this.tale = story(this);
  }
  sign(num, wait, e) { live.paintSign(this.R, num, wait, e); }
  plate(t) { live.paintPlate(this.R, t, 0); }
  mins0(m) { live.paintClock(this.R, m, 0); }
  freshNews(t) { const e = this.era; live.paintNews(this.R, ['THE EVENING NEWS', 'THE EVENING NEWS', 'NEWS', 'TOMORROW'][e], t, e); }
  placeOf(n) { return PLACE[n] || this.slot[n]?.c || PLACE.ceiling; }
  under(base, q, p) { return m4.mul(m4.create(), base, M(q, p)); }
  to3(p) { return ang(this.look, p.map((v, i) => v - this.head[i])); }
  // Shut your eyes for you, just long enough.
  blink(f) { this.lid = .17; f(); this.skySnap = true; }
  // Seconds since the last piece of music that plays once began, by the music's own count where there is one.
  startClock() { this.clockT = 0; } clock() { const p = this.snd.piece; return p && !this.fast ? Math.max(0, this.snd.cx.currentTime - p.t) : this.clockT; }
  stubs() { live.paintBoard(this.R, ENDINGS.map(e => this.save.seen.includes(e.id) ? e.name : ''), ENDINGS.length); }
  keep() { try { localStorage.nowserving = JSON.stringify(this.save); } catch {} }

  // --- the one rule -------------------------------------------------------------------------------------------------------
  seen(c, r) { for (const v of this.views) if (inView(v, c, r + .06)) return true; return false; }
  // Ask for a piece to be different. It waits until you are not looking. paint: a live picture to change along with it.
  set(id, v, paint) { const s = this.slot[id]; if (v !== null && v !== undefined) s.want = v; if (paint) { s.paint = paint; s.dirty = true; } return this; }
  force(id, v) { const s = this.slot[id]; s.want = s.cur = v; s.dirty = false; s.fly = 0; }
  swaps(dt) {
    let n = 0; for (const s of this.slots) { if (s.cur === s.want && !s.dirty) { s.hid = 0; continue; } const v = this.seen(s.c, s.r) || s.also && this.seen(s.also, s.r); s.hid = v ? 0 : s.hid + dt; if (s.hid > .12) { s.cur = s.want; if (s.dirty) { s.dirty = false; s.paint(); } if (s.id === 'window') this.skySnap = true; n++; } }
    if (n) this.snd.one('swap', null, .05 + this.rnd() * .03, .8 + this.rnd() * .6);
    for (const i of this.items) if (i.v !== i.want && !i.by && !this.seen(i.p, .16)) i.v = i.want;
  }
  // A few more pieces of the room itself, the ones behind you first by luck of the draw.
  renovate(e, k) { const L = this.slots.filter(s => s.shell && s.want < e); for (let i = 0; i < k && L.length; i++) L.splice(this.rnd() * L.length | 0, 1)[0].want = e; }
  year(n) { this.n = Math.max(this.n, n); this.cap = n + 1; this.show(); }
  show() { const m = 960 + (2 ** Math.min(this.n, 40)) % 720, e = this.era; this.set('sign', null, () => live.paintSign(this.R, this.n > 26 ? '99999999' : live.comma(2 ** this.n), live.waited(this.n), e)); this.set('clock', null, () => { live.paintClock(this.R, m, e); this.mins = m; }); }
  news(t) { const e = this.era; this.set('walter', null, () => live.paintNews(this.R, ['THE EVENING NEWS', 'THE EVENING NEWS', 'NEWS', 'TOMORROW'][e], t, e)); }
  glass(v, t) { this.set('tank', v, () => live.paintGlass(this.R, t)); }

  // --- what you are looking at, and yes and no ------------------------------------------------------------------------------
  to(name) { const p = PLACE[name]; return ang(this.look, p.map((v, i) => v - this.head[i])); }
  gaze(dt) {
    let best = null, a = .62; for (const k of ['desk', 'tank', 'window']) { const d = this.to(k); if (d < a) { a = d; best = k; } } this.at = best; if (best) this.watch[best] += dt;
    const yaw = Math.atan2(-this.look[0], -this.look[2]), pitch = Math.asin(clamp(this.look[1], -1, 1)); this.anchorT += dt; if (this.anchor === null) this.anchor = yaw; const dy = Math.abs(Math.atan2(Math.sin(yaw - this.anchor), Math.cos(yaw - this.anchor))); if (dy > .95 && this.anchorT > 1.6) { this.anchor = yaw; this.anchorT = 0; this.turns++; if (this.n < this.cap && this.scene === 'room' && !this.void && !this.quiet && this.n > 0) { this.n++; this.show(); } }
    // A nod or a shake: the head changing its mind three times, mostly one way.
    const N = this.nods; N.push([this.time, yaw, pitch]); while (N.length && this.time - N[0][0] > 1.5) N.shift(); const swings = k => { let lo = N[0][k], hi = lo, d = 0, c = 0; for (const q of N) { let v = q[k]; if (k === 1) v = N[0][1] + Math.atan2(Math.sin(v - N[0][1]), Math.cos(v - N[0][1])); if (d >= 0 && v < hi - .07) { if (d) c++; d = -1; lo = v; } else if (d <= 0 && v > lo + .07) { if (d) c++; d = 1; hi = v; } hi = Math.max(hi, v); lo = Math.min(lo, v); if (d > 0) lo = Math.min(v, hi); if (d < 0) hi = Math.max(v, lo); } return c; };
    this.gesture = 0; if (this.asking && N.length > 12 && this.time - this.lastAns > 1.4) { const p = swings(2), y = swings(1); if (p >= 2 && p > y) this.gesture = 1; else if (y >= 2 && y > p) this.gesture = -1; if (this.gesture) { this.lastAns = this.time; N.length = 0; } }
  }

  // --- the things a story can do ----------------------------------------------------------------------------------------------
  say(id, where = 'desk', how) { const p = typeof where === 'string' ? PLACE[where] : where, d = this.snd.say(id, p, how); this.caption = { who: LINES[id][0], text: LINES[id][3], t: d + .6 }; this.speaking = { who: LINES[id][0], t: d }; return d; }
  *tell(id, where, how) { yield this.say(id, where, how) + .35; }
  *see(name, max = 6, need = .45) { let t = 0, s = 0; while (t < max) { t += this.dt; s = this.to(name) < .55 ? s + this.dt : 0; if (s > need) return true; yield 0; } return false; }
  // Wait until something has had the chance to change, unless you are staring at it.
  *ready(id, max = 5) { let t = 0; const s = this.slot[id]; while (t < max && (s.cur !== s.want || s.dirty)) { t += this.dt; yield 0; } return s.cur === s.want; }
  *ask(id, where, how, max = 11) { yield* this.tell(id, where, how); this.asking = { t: 0 }; this.answer = 0; this.nods.length = 0; while (!this.answer && this.asking.t < max) { this.asking.t += this.dt; yield 0; } this.asking = null; return this.answer; }
  // Several things want you at once. Whichever you give the most of your time to is the one that stays as it is.
  *choose(names, secs, calls) { const w0 = { ...this.watch }; let t = 0, k = 0; while (t < secs) { t += this.dt; if (t > k * 2.1 + .3) { const n = names[k++ % names.length]; calls[n]?.(k); } yield 0; } const got = names.map(n => [n, this.watch[n] - w0[n]]).sort((a, b) => b[1] - a[1]); return got[0][1] > .4 ? got[0][0] : names.slice().sort((a, b) => this.to(a) - this.to(b))[0]; }
  end(id) { this.over = { id, t: 0 }; if (!this.save.seen.includes(id)) { this.save.seen.push(id); this.fresh = true; } else this.fresh = false; this.keep(); }

  tick(dt, o = {}) {
    this.dt = dt; if (!this.begun || this.menu) { this.time += dt; this.snd.ear(this.head, this.look); this.fade = Math.min(1, this.fade + dt); this.lights(dt); this.hands = o.hands || []; this.menus(o); return; } this.time += dt; this.clockT += dt; this.lid = Math.max(0, this.lid - dt); if (o.menu && !this.over) { this.menu = { sel: 0 }; this.snd.one('swap', null, .3); return; } this.flying(dt); if (this.secret) this.clockWatch(dt); this.snd.ear(this.head, this.look); this.gaze(dt); if (this.scene === 'room') this.swaps(dt);
    if (this.asking && !this.answer) { if (o.yes) this.answer = 1; else if (o.no) this.answer = -1; else if (this.gesture) this.answer = this.gesture; }
    if (this.caption && (this.caption.t -= dt) < 0) this.caption = null; if (this.speaking && (this.speaking.t -= dt) < 0) this.speaking = null; 
    if (this.over && !this.quit) { this.over.t += dt; if (this.over.t > 3 && o.ok) { this.reset(); this.fade = 0; return; } if (this.over.t > 3 && o.no) { this.leave?.(); return; } }
    if (this.wait > 0) this.wait -= dt; if (this.wait <= 0 && !this.paused) { const r = this.tale.next(); if (!r.done) this.wait = r.value || 0; else this.wait = 1e9; }
    this.fade = clamp(this.fade + Math.sign(this.fadeTo - this.fade) * dt * .8, 0, 1); this.white += clamp(this.whiteTo - this.white, -dt * .5, dt * .35); if (Math.abs(this.fade - this.fadeTo) < dt) this.fade = this.fadeTo;
    const tk = this.time % 1; if (this.scene === 'room' && this.space < .5 && this.lastTick > tk) this.snd.one('tick', PLACE.clock, .12); this.lastTick = tk; this.touch(dt, o); this.lights(dt);
  }
  // The title card, and what the menu button brings.
  menus(o) {
    if (!this.begun) { if (o.ok && this.loaded !== false) { this.begun = true; this.snd.one('bell', PLACE.sign, .4); } return; } const L = this.lines(), m = this.menu; if (o.navY) { m.sel = mod(m.sel + o.navY, L.length); this.snd.one('tick', null, .5); } if (o.pick !== undefined && o.pick !== null) m.sel = clamp(o.pick, 0, L.length - 1); if (o.menu || o.no) { this.menu = null; return; } if (o.ok) { this.snd.one('swap', null, .3); L[m.sel][1](); }
  }
  lines() { return [['Go on waiting', () => { this.menu = null; }], ['Captions: ' + (this.captions ? 'on' : 'off'), () => { this.captions = !this.captions; }], ['Start again', () => { this.reset(); this.fade = 0; }], ...(this.leave ? [['Leave', () => this.leave()]] : [])]; }
  flying(dt) { for (const s of this.slots) if (s.fly) s.fly += dt * (.12 + s.fly * .22); }
  // The other way to spend an afternoon.
  clockWatch(dt) { if (this.to('clock') < .2) { const was = this.clockHeld; this.clockHeld += dt; this.clockOff = 0; if (was < 13 && this.clockHeld >= 13 && !this.speaking) this.say('looking', 'desk'); if (this.clockHeld > 34) { this.tale = quick(this); this.wait = 0; this.asking = null; } } else if ((this.clockOff = (this.clockOff || 0) + dt) > 1.2) this.clockHeld = 0; }
  lights(dt) {
    const L = LIGHT[this.lightTo], k = this.snapLight ? 1 : Math.min(1, dt * .8); this.snapLight = 0; for (const q of ['amb', 'gnd', 'sunC']) this.light[q] = mix3(this.light[q], L[q], k); const S = this.void ? VOID[this.void] : SKIES[Math.max(0, this.slot.window.cur)], T = { zen: rgb(S.zen), mid: rgb(S.mid), fog: rgb(S.fog), low: rgb(S.low) }; if (!this.sky || this.skySnap) { this.sky = T; this.skySnap = false; } else for (const q in T) this.sky[q] = mix3(this.sky[q], T[q], Math.min(1, dt * .7)); this.space += clamp((this.void ? 1 : 0) - this.space, -dt * .3, dt * .3);
    this.env = { sun: [.2, .95, .24], ...this.light, zen: this.sky.zen, mid: this.sky.mid, low: this.sky.low, fog: this.sky.fog, fogS: this.sky.fog, fogR: this.scene === 'tank' ? [20, 170] : this.void ? [24, this.void === 'fish' ? 75 : 130] : [34, 118], lamp: [1, .9, .7], glow: 1, halo: 1 };
  }
  // Hands and the two things on the table.
  touch(dt, o) {
    this.hands = o.hands || []; const want = this.handV; this.handNow ??= 0; if (this.handNow !== want && !this.hands.some(h => this.seen(h.p, .12))) this.handNow = want; if (this.flat) this.handNow = want;
    for (const it of this.items) {
      const h = it.by !== null && this.hands.find(h => h.i === it.by); if (h && h.grab) { it.p = h.p.map((v, i) => lerp(v + quat.rot(h.q, [0, .03, -.06])[i], v + quat.rot(h.q, [0, .03, -.06])[i], 1)); it.q = quat.mul(h.q, it.rel); continue; } if (h || it.by !== 'eye') it.by = it.by === 'eye' ? 'eye' : null;
      if (it.by === 'eye') { const t = this.head.map((v, i) => v + this.look[i] * .42); it.p = it.p.map((v, i) => lerp(v, t[i], Math.min(1, dt * 8))); it.q = quat.nlerp(it.q, quat.mul(Y(Math.atan2(-this.look[0], -this.look[2]) + (it.id === 'cube' ? this.time * .7 : 0)), Xq(it.id === 'mag' ? 1.1 : .4)), Math.min(1, dt * 6)); if (o.click) it.by = null; continue; }
      let sit = [...it.home]; if (it.id === 'cube' && it.v === 3) { const a = ang(this.look, it.p.map((v, i) => v - this.head[i])); it.shy = clamp((it.shy || 0) + (a < .22 ? dt * .8 : -dt * .5), 0, 1); sit = [sit[0] + it.shy * .1, sit[1] + .09 + Math.sin(this.time * 1.7) * .02 - it.shy * .17, sit[2] - it.shy * .08]; }
      it.p = it.p.map((v, i) => lerp(v, sit[i], Math.min(1, dt * 7))); it.q = quat.nlerp(it.q, it.v === 3 && it.id === 'cube' ? Y(this.time * (.4 + (it.shy || 0) * 3)) : Y(it.yaw), Math.min(1, dt * 7));
      for (const q of this.hands) if (q.edge && !this.items.some(j => j.by === q.i) && Math.hypot(...q.p.map((v, i) => v - it.p[i])) < .17) { it.by = q.i; it.rel = quat.mul([-q.q[0], -q.q[1], -q.q[2], q.q[3]], it.q); this.snd.one(it.id === 'mag' ? 'rustle' : 'swap', it.p, .3); }
      if (o.click && o.ray && this.scene === 'room' && !this.void) { const d = it.p.map((v, i) => v - o.ray.o[i]), t = d.reduce((s, v, i) => s + v * o.ray.d[i], 0); if (Math.hypot(...d.map((v, i) => v - o.ray.d[i] * t)) < .09) { it.by = 'eye'; o.click = false; this.snd.one(it.id === 'mag' ? 'rustle' : 'swap', it.p, .3); } }
    }
  }

  // --- drawing ------------------------------------------------------------------------------------------------------------------
  person(out, body, head, base, up, yaw, o = {}) { const B = m4.mul(m4.create(), base, M(Y(0), [0, up, 0])), k = Math.hypot(base[0], base[1], base[2]); out.push({ g: body, m: o.stand ? base : B, tint: o.tint }); const at = m4.pt(B, [0, .58, 0]), to = o.to || this.head, f = to.map((v, i) => v - at[i]), dir = quat.look(f.map(v => -v), [0, 1, 0]), rest = quat.mul(Y(yaw), Xq(.05)), w = this.speaking?.who === o.who, t = this.time, q = o.flip ? rest : quat.nlerp(rest, dir, o.face ?? .75), bob = w ? Math.abs(Math.sin(t * 9)) * .012 + Math.sin(t * 3.1) * .006 : Math.sin(t * 1.1) * .003; out.push({ g: head, m: o.flip ? m4.mul(m4.create(), B, M(Xq(-.25), [0, .58, 0])) : M(w ? quat.mul(q, Zq(Math.sin(t * 2.3) * .06)) : q, [at[0], at[1] + bob * k, at[2]], k), ...(o.look || {}) }); }
  scenery() {
    const chunks = [], dyn = [], S = this.slot, W = this.who, t = this.time, room = this.scene === 'room' || this.scene === 'mini' || this.scene === 'tank', at = id => S[id].cur;
    if (room) for (const s of this.slots) { if (s.cur < 0 || !s.build) continue; if (s.fly) { const k = s.fly, d = [s.c[0], (s.c[1] - 1.2) * .6 + .5, s.c[2]], l = Math.hypot(...d) || 1, D = k * k * 2.2, a = [d[0] / l * D, d[1] / l * D, d[2] / l * D]; if (k < 8) dyn.push({ g: this.mesh(s.id, s.cur), m: m4.mul(m4.create(), M(quat.mul(Y(Math.sin(s.c[0] * 9) * k * .09), Xq(Math.cos(s.c[2] * 7) * k * .07)), s.c.map((v, i) => v + a[i])), M([0, 0, 0, 1], s.c.map(v => -v))) }); } else chunks.push(this.mesh(s.id, s.cur)); }
    if (room && at('jean') >= 0) { const v = at('jean'), spots = v === 3 ? [[-2.62, -.55, 1], [-2.75, -1.35, .86], [-2.75, .3, .86]] : [[-2.62, -.55, 1]]; for (const [x, z, k] of spots) { const yaw = Math.atan2(-x, -z); this.person(dyn, W.jeanBody[v], W.jeanHead[v], M(Y(yaw), [x, 0, z], k), .84 + (v === 3 ? .1 + Math.sin(t + z) * .04 : 0), yaw, { who: 'jean', face: v === 2 ? 1 : .8, ...(v === 2 ? { tint: [.62, .86, .92], look: { tint: [.86, .94, 1.04] } } : null) }); if (v === 3) dyn.push({ g: this.glowG, m: M(Y(yaw), [x - .1, 1.35, z], .7), tint: [.5, .35, .3] }); } }
    if (room && at('walter') >= 0) { const v = at('walter'), up = v === 2, base = up ? M(quat.mul(Y(-.57), Zq(Math.PI)), [1.25, H, -1.95]) : M(Y(-.72), [2.1, 0, -2.4]); if (v < 3) { this.person(dyn, W.waltBody, W.waltHead, base, .44, -.72, { who: 'walter', face: this.speaking?.who === 'walter' ? .9 : .12, flip: up }); dyn.push({ g: W.paper, m: m4.mul(m4.create(), base, M(Xq(-.22), [0, .77 + Math.sin(t * .7) * .004, .46])) }); if (up) dyn.push({ g: this.seat, m: base }); } else { dyn.push({ g: W.hat, m: m4.mul(m4.create(), base, M(Y(.4), [0, .45, 0])) }, { g: W.paper, m: m4.mul(m4.create(), base, M(quat.mul(Y(-.3), Xq(-1.5)), [.02, .56, .28], .8)) }); } }
    if (room && at('tank') >= 0) this.shoal(dyn, at('tank')); if (room && at('clock') >= 0 && !S.clock.fly) dyn.push({ g: this.secondHand, m: M(Zq(-Math.floor(t % 60) / 60 * TAU * (this.era === 3 ? -1 : 1)), [2.05, 2.2, Z0 + .05]) });
    if (this.scene === 'room' && this.slot.table.cur >= 0 && !this.slot.table.fly) for (const i of this.items) { const k = i.id === 'cube' && i.v === 3; dyn.push({ g: this.itemG[i.id][i.v], m: M(i.q, i.p, k ? 1 - (i.shy || 0) * .55 : 1) }); if (k) dyn.push({ g: this.shell, m: M(quat.mul(i.q, Xq(t * .9)), i.p, 1 - (i.shy || 0) * .5) }); }
    if (this.fire && !this.void) for (let i = 0; i < 6; i++) { const k = (t * .55 + i * .37) % 1, r = rng(i * 31 + Math.floor(t * .55 + i * .37)), x = (r() - .5) * 34, y = 7 + r() * 13, c = [[1, .5, .3], [.4, .8, 1], [1, .9, .4], [.6, 1, .5]][r() * 4 | 0], f = k < .15 ? 0 : (1 - k) * 1.2; if (f) { dyn.push({ g: this.glowG, m: M(Y(0), [x, y, -46], 2 + k * 5), tint: c.map(v => v * f * .8) }); for (let j = 0; j < 9; j++) { const a = j / 9 * TAU, d = (1 - (1 - k) ** 2) * 6.5; dyn.push({ g: this.glowG, m: M(Y(0), [x + Math.cos(a) * d, y + Math.sin(a) * d - k * k * 2, -45], .8), tint: c.map(v => v * f * 1.6) }); } } }
    if (this.whale) { const a = t * .07, d = 30; dyn.push({ g: this.far('whale'), m: M(Y(-a - Math.PI / 2 + Math.PI), [Math.cos(a + 3.9) * d, 5 + Math.sin(t * .3) * 2, Math.sin(a + 3.9) * d]) }); }
    if (this.ring) for (let i = 0; i < 14 * this.ring; i++) { const a = i * 2.4 + t * .05, d = 4.5 + (i % 7) * 1.7, y = mod(i * 1.37 + t * (.35 + i % 3 * .1), 16) - 5; dyn.push({ g: this.seat, m: M(quat.mul(Y(-a - Math.PI / 2 + Math.PI), Xq(Math.sin(t * .3 + i) * .25)), [Math.cos(a) * d, y, Math.sin(a) * d]) }); }
    if (this.dressed) this.dressed(dyn, chunks);
    return { chunks, dyn };
  }
  shoal(out, v) { const t = this.time, { x, z, y } = TANK, put = (g, X, YY, Z, dir, tilt = 0, k = 1) => out.push({ g, m: M(quat.mul(Y(dir > 0 ? 0 : Math.PI), Xq(tilt)), [X, YY, Z], k) }); // nose points to -z in the mesh, so dir > 0 swims to -z
    if (v === 0) for (let i = 0; i < 4; i++) { const p = t * (.14 + i * .03) + i * 1.9, s = Math.sin(p); put(this.fish[0], x - .1 + i * .05, y + .2 + i * .11 + Math.sin(t * .7 + i) * .03, z + s * .56, Math.cos(p) < 0 ? 1 : -1, Math.sin(t * 3 + i) * .06); }
    else if (v === 1) for (let i = 0; i < 5; i++) put(this.fish[0], x - .16, y + .2, z - .5 + i * .25, 1, Math.sin(t * 2) * .03); else if (v === 2) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * .5; put(this.fish[1], x, y + .36 + Math.sin(a) * .22, z + Math.cos(a) * .5, Math.sin(a) > 0 ? 1 : -1, 0, .8); } else if (v === 3) for (let i = 0; i < 5; i++) put(this.fish[2], x - .15, y + .16 + (i & 1) * .2, z - .52 + i * .26, i < 2.5 ? -1 : 1, Math.sin(t * 1.3 + i) * .04, 1.15); else for (let i = 0; i < 3; i++) put(this.bigfish, x - .17 + i * .03, .75 + i * .55, z + Math.sin(t * .3 + i * 2) * .55, Math.cos(t * .3 + i * 2) < 0 ? 1 : -1, Math.sin(t + i) * .05);
    if (v < 4) out.push({ g: this.waterG, m: m4.create() }); }
  scene3() {
    const S = this.scenery(), { dyn, chunks } = S, t = this.time; const G = n => this.far(n);
    for (const f of this.fields) { const k = f.k ?? 1; dyn.push({ g: G(f.n), m: M(quat.mul(f.q || Y(0), Y(f.spin ? t * f.spin : 0)), f.p || [this.head[0], this.head[1] - EYE + (f.n === 'motes' && this.rise ? -mod(t * .9, 24) : 0), this.head[2]], f.s || 1), alpha: k, tint: f.tint, env: f.env }); }
    const v = this.handNow || 0, tick = !this.picked; if (this.flat) { if (this.showHand !== false) { const q = quat.look(this.look, [0, 1, 0]), p = this.head.map((c, i) => c + quat.rot(q, [.3, -.245 + Math.sin(t * .9) * .003, -.5])[i]); dyn.push({ g: this.handG[v], m: M(quat.mul(q, quat.mul(Y(.25), Xq(.5))), p), tint: v === 3 ? [.6, .56, .6] : undefined }); if (tick) dyn.push({ g: this.ticketG, m: M(quat.mul(q, Xq(-.12)), this.head.map((c, i) => c + quat.rot(q, [.285, -.185 + Math.sin(t * .9) * .003, -.52])[i]), 1.1) }); } }
    else for (const h of this.hands) { dyn.push({ g: this.handG[v], m: M(h.q, h.p), tint: v === 3 ? [.6, .56, .6] : undefined }); if (tick && (h.i === 0 || this.hands.length === 1)) dyn.push({ g: this.ticketG, m: M(quat.mul(h.q, Xq(-.5)), h.p.map((c, i) => c + quat.rot(h.q, [0, .045, -.065])[i])) }); }
    return { chunks, dyn, env: this.env, time: t, head: { p: [0, -99, 0], d: [0, -1, 0], c: [0, 0, 0] } };
  }
}
export { M, Y, Xq, Zq, LIGHT, TANK };
