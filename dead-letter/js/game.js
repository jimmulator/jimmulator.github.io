// The game: one small courier under your thumbs, and two hands that are also yours.
// The rule of the place: your hands can only touch what is asleep. Pim is awake, so they pass straight through.
import { m4, quat, clamp, lerp, smooth, TAU } from './math.js';
import { Part } from './stage.js';
import { ball, RABBIT, height } from './town.js';
import { WORLDS } from './worlds.js';
import { Pim, TALL } from './pim.js';
import { handMeshes, GRIP } from './hands.js';
import { Panel, wrap, INK, RED, BLUE, PAPER, SHADE, DIM } from './ui.js';
import { textW } from './tex.js';
export const K = 12;          // world units to a metre of your room
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const hex = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const DAWN = { fog: hex('ffc890'), fogS: hex('fff0c0'), amb: [1, .88, .86], gnd: [.72, .48, .44], sunC: [.75, .6, .4], skyA: [1.5, 1.35, 1.2], skyB: [1.4, 1.35, 1.6] };
const HINTS = {
  walk: { xr: 'EITHER THUMBSTICK WALKS.', key: 'W A S D OR ARROWS TO WALK.', touch: 'SLIDE YOUR LEFT THUMB TO WALK.', pad: 'LEFT STICK WALKS.' }, jump: { xr: 'A OR X: JUMP.', key: 'SPACE: JUMP.', touch: 'TAP ON THE RIGHT TO JUMP.', pad: 'A: JUMP.' }, float: { xr: 'KEEP THE JUMP BUTTON HELD TO FLOAT.', key: 'KEEP SPACE HELD TO FLOAT.', touch: 'KEEP HOLDING AFTER YOU TAP TO FLOAT.', pad: 'KEEP A HELD TO FLOAT.' },
  grab: { xr: 'YOUR HANDS CAN MOVE WHATEVER IS ASLEEP. SQUEEZE THE BRASS HANDLE AND PULL.', key: 'YOUR HAND CAN MOVE WHATEVER IS ASLEEP. DRAG THE BRASS HANDLES TOWARDS YOU.', touch: 'YOU CAN MOVE WHATEVER IS ASLEEP. DRAG THE BRASS HANDLES TOWARDS YOU.' }, moon: { xr: 'TAKE HOLD OF THE MOON. CARRY IT WHILE PIM WALKS. IT STAYS WHERE YOU LET GO.', key: 'DRAG THE MOON WITH THE MOUSE WHILE PIM WALKS.', touch: 'DRAG THE MOON WITH A FINGER WHILE PIM WALKS.' },
  clock: { xr: 'PUT PIM IN THE BED. THEN TAKE HOLD OF THE BIG HAND AND TURN IT.', key: 'PUT PIM IN THE BED, THEN DRAG THE BIG HAND ROUND.', touch: 'PUT PIM IN THE BED, THEN DRAG THE BIG HAND ROUND.' }, tram: { xr: 'PUT PIM ON THE BED, THEN SLIDE IT ALONG BY ITS HANDLE.', key: 'PUT PIM ON THE BED, THEN DRAG IT ALONG BY ITS HANDLE.', touch: 'PUT PIM ON THE BED, THEN DRAG IT ALONG BY ITS HANDLE.' },
  lean: { xr: 'LEAN YOUR HEAD TO ONE SIDE. THE TREE TURNS WITH YOU, AND PIM CAN SLIP PAST ITS EDGE.', key: 'HOLD Q OR E TO LEAN. THE TREE TURNS WITH YOU.', touch: 'USE THE LEAN BUTTONS. THE TREE TURNS WITH YOU.', pad: 'RIGHT STICK LEANS. THE TREE TURNS WITH YOU.' }, rug: { xr: 'HOLD THE BLANKET IN THE GAP WITH ONE HAND, AND JUMP TO IT. IT WAKES IF YOU STAY.', key: 'DRAG THE BLANKET INTO THE GAP AND KEEP HOLD, THEN JUMP TO IT. IT WAKES IF YOU STAY.', touch: 'DRAG THE BLANKET INTO THE GAP AND KEEP HOLD, THEN JUMP TO IT. IT WAKES IF YOU STAY.' }, hand: { xr: 'PIM IS ASLEEP. REACH OUT, AND GENTLY PICK PIM UP.', key: 'PIM IS ASLEEP. CLICK, AND GENTLY PICK PIM UP.', touch: 'PIM IS ASLEEP. TOUCH, AND GENTLY PICK PIM UP.' },
  hush: { xr: 'HOLD YOUR HAND OVER ITS EYES UNTIL THEY SHUT. FROM FAR AWAY, POINT AND SQUEEZE.', key: 'PRESS ON ITS FACE AND HOLD UNTIL ITS EYES SHUT.', touch: 'PRESS ON ITS FACE AND HOLD UNTIL ITS EYES SHUT.' }, flock: { xr: 'NOW IT IS YOURS. SQUEEZE TO CARRY IT AND LET GO ANYWHERE. PIM CAN BOUNCE ON IT.', key: 'NOW IT IS YOURS. DRAG IT INTO THE GAP AND LET GO. PIM CAN BOUNCE ON IT.' }, cloud: { xr: 'HOLD YOUR HAND OVER THE CLOUD\'S EYES. ASLEEP IT SINKS. AWAKE IT RISES.', key: 'PRESS ON THE CLOUD\'S FACE AND HOLD. ASLEEP IT SINKS. AWAKE IT RISES.' }, mill: { xr: 'COVER THE MILL\'S EYES. IT STOPS, THEN STARTS AGAIN SLOWLY. RIDE A BASKET.', key: 'HOLD ON THE MILL\'S FACE. IT STOPS, THEN STARTS AGAIN SLOWLY. RIDE A BASKET.' }, six: { xr: 'PUT ALL SIX TO SLEEP.', key: 'PUT ALL SIX TO SLEEP.' }, tuck: { xr: 'SAY GOODNIGHT TO PIM.', key: 'SAY GOODNIGHT TO PIM.' },
};
const LETTER = [[13.5, 'TO WHOEVER IS UP THERE,'], [16.5, 'WE HAVE FELT YOU BREATHING.'], [20, 'WE THINK YOU ARE ASLEEP.'], [23.8, 'WE THINK WE ARE THE DREAM.'], [28.4, 'IT IS NICE HERE.'], [32, 'PLEASE DO NOT WAKE UP YET.'], [36.8, 'WITH LOVE, EVERYONE']];
const KEEP = 'deadletter', load = () => { try { return JSON.parse(localStorage[KEEP] || '{}'); } catch { return {}; } };

export class Game {
  constructor(R, snd) {
    this.R = R; this.snd = snd; const s = load(); this.opt = { pix: 0, crt: 1, music: 7, ...s.opt }; this.got = new Set(s.got || []); this.best = s.street || 0; this.finished = !!s.finished; this.best2 = s.street2 ?? -1; this.finished2 = !!s.finished2; this.last = s.world ?? (this.finished ? 1 : 0); this.wi = 0; this.W = WORLDS[0]; this.lid = this.lidTo = 0;
    this.time = 0; this.t0 = 0; this.n = -1; this.pim = new Pim(); this.moon = { p: [0, 0, 0], on: false, k: 0, held: null }; this.head = [0, 6, 9]; this.headF = [0, 0, -1]; this.hands = [0, 1].map(i => ({ i, p: [0, -50, 0], q: [0, 0, 0, 1], v: [0, 0, 0], on: false }));
    this.fade = 0; this.fadeTo = 1; this.lines = []; this.dust = []; this.dawn = 0; this.wins = 0; this.wake = 0; this.end = 0; this.drag = [0, 0, 0]; this.camP = [0, 6, 9]; this.camT = [0, 1, 0]; this.state = 'menu'; this.leave = null;
    this.bubble = new Panel(176, 56); this.card = new Panel(208, 46); this.sheet = new Panel(224, 184); this.slip = new Panel(200, 132);
  }
  build(say) {
    const R = this.R; this.worlds = WORLDS.map(W => { const far = W.far(); far.upload(R); return { far, places: W.places.map((d, i) => { const s = new W.Stage(d, i); s.upload(R); return s; }) }; }); this.world(0); this.pim.upload(R); this.meshes = handMeshes().map(h => { for (const k in h) h[k].upload(R); return h; });
    const M = this.moonP = new Part(); ball(M.op.set({ tex: 'moon' }), 0, 0, 0, .72, 10, 7); M.add.set({ tex: 'halo' }); M.add.bill(0, -2.6, 0, 5.2, 5.2); M.upload(R); const P = this.puffP = new Part(); P.cut.set({ tex: 'puff', col: [1.2, 1.2, 1.2] }); P.cut.bill(0, -.5, 0, 1, 1); P.upload(R); const Z = this.zedP = new Part(); Z.cut.set({ tex: 'zed' }); Z.cut.bill(0, -.5, 0, 1, 1); Z.upload(R); const S = this.sparkP = new Part(); S.add.set({ tex: 'spark' }); S.add.bill(0, -.5, 0, 1, 1); S.upload(R);
    this.apply(); this.enter(0, true); this.mainMenu();
  }
  world(w) { this.wi = w; this.W = WORLDS[w]; this.far = this.worlds[w].far; this.streets = this.worlds[w].places; }
  save() { const two = this.best2 >= 0 ? { street2: this.best2, finished2: this.finished2 } : {}; try { localStorage[KEEP] = JSON.stringify({ opt: this.opt, got: [...this.got], street: this.best, finished: this.finished, world: this.last, ...two }); } catch {} }
  apply() { this.R.opt.crt = this.opt.crt; this.snd.volume(this.opt.music / 10); this.save(); }
  sfx(n, p) { const V = { step: .16, jump: .35, land: .4, open: .3, snore: .32, drag: .16, talk: .1, letter: .6, bell: .7, fall: .5, shh: .35, doze: .5, wakeup: .35, baa: .3, bark: .45, boing: .5, hop: .1, creak: .1 }; this.snd.one(n, V[n] ?? .5, n === 'snore' || n === 'bell' ? 1 : .92 + Math.random() * .16); }

  // --- going from street to street ---------------------------------------------------
  enter(n, quiet) {
    this.n = n; const s = this.s = this.streets[n], d = s.def; s.done = {}; s.was = false; this.t0 = this.time; this.lines = []; this.now = null; this.q = null; this.hint(null); if (this.found) this.found.t = Math.min(this.found.t, 2.5); this.drag = [0, 0, 0]; this.moved = false; this.end = 0; this.fly = null; s.hushed = s.boing = s.fetched = 0; this.tagU = this.tired = this.lidTo = 0; this.stare = false; for (const g of s.grabs) { if (g.kind === 'slide') g.s = 0; else if (g.reset) g.reset(); else { g.a = 112 / 360 * TAU; g.set = 0; } g.used = 0; }
    for (const l of s.letters) { l.got = this.got.has(l.id); l.P.hide = l.got; } if (s.string) s.string.hide = false; for (const g of s.gates || []) { g.k = 0; g.want = 0; }
    this.moon.on = !!d.moon; this.moon.held = null; if (d.moon) this.moon.p = [...d.moon]; for (const h of this.hands) h.held = null; const p = this.pim; p.put(d.start, -Math.PI * .5); p.mood = 'f_open'; p.holding = false; this.camP = null; s.tick(0, this.time, this);
    if (n === 0 && !this.wi) { p.pose = 'sleep'; p.mood = 'f_shut'; p.poseK = 1; p.last = 'sleep'; p.busy = true; p.a = .3; } else if (!quiet) { const b = [d.start[0] + 1.3, d.start[1] + 2.1, d.start[2] - 1.3]; p.p = b; this.hop(b, d.start, 1.6, .7); this.sfx('pop'); }
    if (quiet) return; const b = this.wi ? 'best2' : 'best'; if (n > this[b] || this.last !== this.wi) { this[b] = Math.max(n, this[b]); this.last = this.wi; this.save(); }
  }
  post(box) { // into the postbox, and away
    const p = this.pim, next = (this.n + 1) % this.streets.length; p.busy = true; p.pose = 'stand'; this.lines = []; this.now = null; this.hint(null); this.hop([...p.p], [box.x, box.y + 1.5, box.z], 2, .65, () => { this.sfx('post'); box.P.k = [1.25, .7, 1.25]; p.k = .01; this.fadeTo = 0; this.after = () => { p.k = 1; this.enter(next); this.fadeTo = 1; }; }, .15);
  }
  hop(from, to, up, T, then, shrink) { this.pim.busy = true; this.pim.air = true; this.fly = { from: [...from], to, up, T, t: 0, then, shrink }; this.sfx('jump'); }
  play(n, w = this.wi) { this.state = 'play'; this.sheet.on = false; this.dawn = this.wins = 0; this.lid = this.lidTo = 0; if (w !== this.wi) { this.world(w); this.wake = 0; this.felt = false; } this.snd.play(this.W.song); this.enter(n); this.title = 3.6; }

  // --- what Pim says, and what you are told ---------------------------------------------
  // Something new to say makes older, unsaid things stale.
  add(l) { this.lines = this.lines.filter(q => q.at === this.time); if (this.now && this.now.at !== this.time && !this.now.yes) this.now.cut = true; this.lines.push({ ...l, at: this.time }); }
  say(t, mood = null, up = false) { this.add({ t, mood, up }); }
  ask(t, yes, no) { this.add({ t, up: true, yes, no }); }
  hint(k) { this.tip = k ? { k, t: 14 } : null; }
  bumped() { if (!this.s.done.bump) { this.s.done.bump = 1; this.say('SORRY. SORRY. GO BACK TO SLEEP.', 'f_worry'); } }
  puff(p, v = [0, 1, 0], k = .5, life = .7) { if (this.dust.length < 40) this.dust.push({ p: [...p], v, k, t: 0, life }); }
  zed(p) { if (this.dust.length < 40) this.dust.push({ p: [...p], v: [.25 + Math.random() * .3, .7, 0], k: .55, t: 0, life: 2.4, zed: 1 }); }
  spark(p, n = 8) { for (let i = 0; i < n; i++) this.dust.push({ p: [...p], v: [(Math.random() - .5) * 5, Math.random() * 4, (Math.random() - .5) * 5], k: .5 + Math.random() * .5, t: 0, life: .5 + Math.random() * .5, spark: 1 }); }
  talk(dt) {
    const p = this.pim; if (!this.now && this.lines.length) { this.now = { ...this.lines.shift(), a: 0, hold: 0 }; this.nod = []; } const l = this.now; if (!l) return; const was = l.a; l.a = Math.min(l.t.length, l.a + dt * 30); if (Math.floor(l.a / 2.2) !== Math.floor(was / 2.2) && l.t[Math.floor(l.a)] !== ' ') this.snd.one('talk', .09, .9 + Math.random() * .5);
    if (l.a >= l.t.length) { l.hold += dt; if (l.yes) { const r = this.answer; if (r) { const f = r > 0 ? l.yes : l.no; this.now = null; this.sfx(r > 0 ? 'ok' : 'move'); this.lines = []; f(); } else if (l.hold > 22) this.now = null; } else if (l.hold > (l.cut ? .5 : 1.5 + l.t.length * .035)) this.now = null; } this.answer = 0;
  }
  // A nod is a few quick ups and downs of your head; a shake is the same from side to side.
  nodding(dt) { if (!this.now?.yes || !this.xr) return; const f = this.headF, a = Math.asin(clamp(f[1], -1, 1)), b = Math.atan2(f[0], -f[2]), N = this.nod; N.push([this.time, a, b]); while (N.length && N[0][0] < this.time - 1.5) N.shift(); const swings = k => { let n = 0, dir = 0, ext = N[0][k]; for (const s of N) { const d = s[k] - ext; if (dir === 0) { if (Math.abs(d) > .09) { dir = Math.sign(d); ext = s[k]; n = 1; } } else if (d * dir > 0) ext = s[k]; else if (Math.abs(d) > .09) { dir = -dir; ext = s[k]; n++; } } return n; }; if (N.length > 8) { const y = swings(1), x = swings(2); if (y >= 2 && y > x) this.answer = 1; else if (x >= 3 && x > y) this.answer = -1; } }

  // --- menus ------------------------------------------------------------------------------
  menu(title, items, lines = null) { this.m = { title, items, lines, sel: 0 }; this.sheet.on = true; }
  mainMenu() { this.state = 'menu'; const fresh = !this.best && this.best2 < 0; this.menu('GOODNIGHT, PIM', () => [...(this.vrDoor && !this.xr ? [['ENTER VR', () => this.vrDoor()]] : []), ...(fresh ? [] : [['CARRY ON', () => this.last ? this.play(Math.max(0, this.best2), 1) : this.play(this.best, 0)]]), ...WORLDS.map((W, i) => [`WORLD ${W.no}: ${W.name}`, () => this.pick(i)]), ['HOW TO PLAY', () => this.how()], ['SETTINGS', () => this.settings()], ...(this.leave ? [['CHANGE CHANNEL', () => this.leave()]] : [])]); }
  pick(w) { const n = Math.max(0, w ? this.best2 : this.best); if (!n) return this.play(0, w); this.menu(`WHICH ${WORLDS[w].unit}?`, () => [...this.worlds[w].places.slice(0, n + 1).map((s, i) => [s.name + (s.letters.length ? `  ${s.letters.filter(l => this.got.has(l.id)).length}/${s.letters.length}` : ''), () => this.play(i, w)]), ['BACK', () => this.mainMenu()]]); }
  tallyUp() { const L = this.streets.flatMap(s => s.letters); return `${this.W.post} ${L.filter(l => this.got.has(l.id)).length} OF ${L.length}`; }
  how() { const d = this.xr ? 'xr' : this.dev; this.menu('HOW TO PLAY', () => [['BACK', () => this.mainMenu()]], { xr: ['STICK: WALK PIM', 'A OR X: JUMP. HOLD IT TO FLOAT', 'GRIP: HOLD WHAT IS ASLEEP', 'HANDS PASS THROUGH THE AWAKE,', 'BUT COVER THEIR EYES A MOMENT...', 'GRIP THIN AIR: SHIFT YOUR SEAT', 'B OR Y: MENU', 'PRESS A STICK: SIT HERE'], touch: ['LEFT THUMB: WALK PIM', 'TAP RIGHT: JUMP. HOLD TO FLOAT', 'DRAG: MOVE WHAT IS ASLEEP', 'HOLD ON A FACE: SEND TO SLEEP'], pad: ['LEFT STICK: WALK PIM', 'A: JUMP. HOLD IT TO FLOAT', 'MOUSE: YOUR HAND', 'RIGHT STICK: LEAN'] }[d] || ['W A S D: WALK PIM', 'SPACE: JUMP. HOLD IT TO FLOAT', 'MOUSE: DRAG WHAT IS ASLEEP', 'HOLD ON A FACE: SEND TO SLEEP', 'Q / E: LEAN', 'ESC: MENU']); }
  settings() { const o = this.opt; this.menu('SETTINGS', () => [['PICTURE: ' + ['320X240', '480X360', '640X480'][o.pix], () => { o.pix = (o.pix + 1) % 3; this.apply(); }], ['TV GLOW: ' + (o.crt ? 'ON' : 'OFF'), () => { o.crt ^= 1; this.apply(); }], ['MUSIC: ' + o.music, () => { o.music = (o.music + 1) % 11; this.apply(); }], ['BACK', () => this.mainMenu()]]); }
  pause() { this.state = 'pause'; this.menu('RESTING', () => [['CARRY ON', () => { this.state = 'play'; this.sheet.on = false; }], [`START THIS ${this.W.unit} AGAIN`, () => this.play(this.n)], ['SETTINGS', () => this.settings()], ['MAIN MENU', () => this.toMain()]]); }
  toMain() { this.world(this.last); this.snd.play(this.W.song); this.dawn = this.wins = this.lid = this.lidTo = this.wake = 0; this.enter(0, true); this.mainMenu(); }
  menuTick(o) {
    const m = this.m, it = m.items(); let ok = o.ok; if (o.menuY) { m.sel = (m.sel + o.menuY + it.length) % it.length; this.sfx('move'); } const ray = o.click || (this.xr && o.ok) || this.point; const st = this.rowAt; if (this.point && st) { const h = this.sheet.hit(this.point.o, this.point.d); if (h) { const i = Math.floor((h[1] * this.sheet.h - st) / 14); if (i >= 0 && i < it.length) { if (m.sel !== i && this.pointed !== i) this.sfx('move'); if (this.pointed !== i || o.click) m.sel = i; this.pointed = i; if (o.click) ok = 1; } else if (o.click) ok = 0; } }
    if (ok) { this.sfx('ok'); it[m.sel]?.[1](); } else if (o.pause && this.state === 'pause') { this.state = 'play'; this.sheet.on = false; }
  }

  // --- your hands ---------------------------------------------------------------------------
  targets() { if (this.wi && this.end > 2) return []; const s = this.s, a = s.grabs.map(g => ({ g, at: g.at(), r: g.r || 2 })); if (this.end === 2) return [{ g: this.pimG ||= { kind: 'pim' }, at: [this.pim.p[0], this.pim.p[1] + .5, this.pim.p[2]], r: 2.6 }]; if (this.moon.on) a.push({ g: this.moonG ||= { kind: 'moon' }, at: this.moon.p, r: 2.4 }); return a; }
  seek(h) { let best = null, bd = 1e9; for (const t of this.targets()) { if (this.hands.some(x => x !== h && x.held?.g === t.g)) continue; const d = dist(h.p, t.at); if (!h.flat && d < t.r && d < bd) { bd = d; best = t; } } if (best) return { ...best, near: true }; if (!h.ray) return null; let ba = h.flat ? 1.5 : .3; for (const t of this.targets()) { if (this.hands.some(x => x !== h && x.held?.g === t.g)) continue; const v = t.at.map((q, i) => q - h.ray.o[i]), L = v.reduce((q, w, i) => q + w * h.ray.d[i], 0); if (L < 0 || L > 26) continue; const off = Math.hypot(...v.map((q, i) => q - h.ray.d[i] * L)), a = h.flat ? off : off / L; if (a < ba) { ba = a; best = t; } } return best; }
  handsTick(dt, o) {
    const s = this.s, p = this.pim, chest = [p.p[0], p.p[1] + .7, p.p[2]]; let nearest = 1e9;
    for (const h of this.hands) {
      const c = o.hands[h.i], was = [...h.p]; h.on = !!c; if (!c) { this.release(h); h.p = [0, -50, 0]; continue; } h.flat = c.flat; h.q = c.q; h.ray = c.ray; h.p = c.p; const fresh = was[1] < -40; h.v = fresh ? [0, 0, 0] : h.p.map((v, i) => (v - was[i]) / dt); h.speed = Math.hypot(...h.v);
      if (!h.held) h.aim = this.state === 'play' ? this.seek(h) : null;
      if (c.edge && this.state === 'play') { if (h.aim) { const t = h.aim; h.held = t; h.gain = t.near || h.flat ? 1 : 1.8; h.from = [...h.p]; h.anchor = [...t.at]; t.g.take?.(h.anchor); this.sfx('take'); this.pulse = [h.i, .5]; if (t.g.kind === 'moon') this.moon.held = h; if (t.g.kind === 'pim' && !this.wi) this.lift(h); } else if (!h.flat) h.air = c.raw; }
      if (!c.grip) { this.release(h); h.air = null; }
      if (h.air) { const d = c.raw.map((v, i) => v - h.air[i]); this.drag = this.drag.map((v, i) => clamp(v - d[i], -[6, 3, 5][i], [6, 4, 3][i])); h.air = c.raw; }
      if (h.held && h.held.g.kind !== 'pim') { const g = h.held.g; const w = h.anchor.map((v, i) => v + (h.p[i] - h.from[i]) * h.gain); if (g.kind === 'moon') { const L = [[-12, 11.5], [-1, 12], [-9, 7]]; this.moon.p = this.moon.p.map((v, i) => lerp(v, clamp(w[i], ...L[i]), Math.min(1, dt * 16))); } else { const sp = g.pull(w, dt); g.used = (g.used || 0) + sp * dt; h.tick = (h.tick || 0) + sp * dt; if (h.tick > .45) { h.tick = 0; this.sfx('drag'); this.pulse = [h.i, .25]; } } }
      if (!h.flat && this.state === 'play') { for (const g of s.grabs) if (g.hushable && dist(h.p, g.at()) < 1.6) g.over = true; if (this.wi && this.end === 2 && this.pimG && dist(h.p, chest) < 1.7) this.pimG.over = true; }
      const d = dist(h.p, chest); if (d < nearest) { nearest = d; this.nearHand = h; }
    }
    // Pim notices. It never changes what your thumb is telling them to do.
    const h = this.nearHand; this.fear = Math.max(0, (this.fear || 0) - dt); if (p.busy || !h || nearest > 6) return; if (h.speed > 16 && nearest < 3 && !this.fear) { this.fear = 1.1; this.sfx('fear'); } if (nearest < 1) { if (!this.through) { this.through = true; this.sfx('hum'); this.spark(chest, 5); if (!this.draught) { this.draught = true; this.say('BRR. A DRAUGHT.', 'f_worry'); } } } else if (nearest > 1.8) this.through = false;
  }
  // Something nodded off under your hand: from now on it goes where the hand goes.
  regrip(g) { g.used = 1; for (const h of this.hands) if (h.held?.g === g) { h.anchor = [...g.at()]; h.from = h.flat ? [...h.anchor] : [...h.p]; g.take?.(h.anchor); this.pulse = [h.i, .8]; } else if (h.on && !h.flat && dist(h.p, g.at()) < 1.8) this.pulse = [h.i, .8]; }
  drop(g) { for (const h of this.hands) if (h.held?.g === g) { this.pulse = [h.i, .9]; this.release(h); h.air = null; } this.sfx('fear'); }
  release(h) { if (!h.held) return; if (h.held.g.kind === 'moon') this.moon.held = null; h.held = null; this.sfx('release'); }

  // --- one frame -------------------------------------------------------------------------------
  tick(dt, o) {
    this.time += dt; this.fade += clamp(this.fadeTo - this.fade, -dt * 3.2, dt * 2.2); if (this.fade <= 0 && this.after) { const f = this.after; this.after = null; f(); } const p = this.pim, s = this.s, play = this.state === 'play';
    this.dev = o.dev; this.nodding(dt); if (o.yes) this.answer = 1; if (o.no) this.answer = -1; if (this.state !== 'play') this.menuTick(o); else if (o.pause) { if (this.end > (this.wi ? 2 : 4)) this.toMain(); else this.pause(); }
    if (this.state === 'pause') { this.handsTick(dt, { hands: o.hands.map(h => h && { ...h, grip: false, edge: false }) }); return; }
    this.counting(); s.tick(dt, this.time, this); for (const b of [s.exit].filter(Boolean)) b.P.k = b.P.k.map(v => v + (1 - v) * Math.min(1, dt * 9)); this.handsTick(dt, o); if (this.moon.on) this.moon.k = Math.min(1, this.moon.k + dt * 2); else this.moon.k = Math.max(0, this.moon.k - dt * 2);
    if (this.fly) { const f = this.fly; f.t += dt; const u = Math.min(1, f.t / f.T), to = typeof f.to === 'function' ? f.to() : f.to; p.p = [0, 1, 2].map(i => lerp(f.from[i], to[i], u) + (i === 1 ? Math.sin(u * Math.PI) * f.up * (1 - u * .35) : 0)); if (f.shrink) p.k = lerp(1, f.shrink, smooth(.55, 1, u)); p.v = [0, u < .5 ? 5 : -5, 0]; p.speed = 0; if (Math.hypot(to[0] - f.from[0], to[2] - f.from[2]) > .3) p.turn(Math.atan2(to[0] - f.from[0], to[2] - f.from[2]), dt * 10); if (u >= 1) { this.fly = null; p.v = [0, 0, 0]; if (f.then) f.then(); else { p.busy = false; p.air = true; } } }
    else if (!p.busy) {
      const c = this.head, a = Math.atan2(p.p[0] - c[0], c[2] - p.p[2]) * .5, cs = Math.cos(a), sn = Math.sin(a); let x = 0, z = 0; if (play) { x = o.x * cs - o.z * sn; z = o.x * sn + o.z * cs; const l = Math.hypot(x, z); if (l > .1) { this.moved = true; const g = Math.atan2(x, z), r = Math.round(g / (Math.PI / 2)) * Math.PI / 2, off = g - r, sn2 = r + Math.sign(off) * Math.max(0, Math.abs(off) - .26) * 1.5; x = Math.sin(Math.abs(off) < .6 ? sn2 : g) * l; z = Math.cos(Math.abs(off) < .6 ? sn2 : g) * l; } }
      const rug = s.rug && p.floor === s.rug.S, ev = p.step(dt, { x, z, jump: play && o.jump, held: play && o.held }, s);
      if (ev.jump) this.sfx('jump'); if (ev.step) this.sfx('step'); if (ev.boing) { this.sfx('boing'); s.boing = 1; if (ev.boing.owner) ev.boing.owner.sq = 1; this.glad = .9; } if (ev.open) this.sfx('open'); if (ev.land > 4) { this.sfx('land'); this.puff([p.p[0], p.p[1] + .1, p.p[2]], [.6, .4, .3], .4, .4); this.puff([p.p[0], p.p[1] + .1, p.p[2]], [-.6, .4, .3], .4, .4); } if (s.rug && p.floor === s.rug.S && !p.air && !rug) { this.sfx('catch'); this.glad = 1.4; this.pulse = [0, .5]; if (ev.land > 9 && !this.caught) { this.caught = true; this.say('CAUGHT. THAT WAS YOU, WASN\'T IT?', 'f_glad', true); } }
      if (p.p[1] < Math.min(p.safe[1], 0) - 8.5) { this.sfx('fall'); p.put([p.safe[0], p.safe[1] + 2.6, p.safe[2]], p.a); p.safe[1] -= 2.6; p.air = true; p.v[1] = -1; this.fear = 1.2; this.puff(p.p, [0, .5, 0], 1, .6); }
      for (const l of s.letters) if (!l.got && dist([p.p[0], p.p[1] + .6, p.p[2]], [l.x, l.P.p[1], l.z]) < 1.05) { l.got = true; l.P.hide = true; this.got.add(l.id); this.save(); this.sfx('letter'); this.spark([l.x, l.y, l.z]); this.found = { l, t: 6.5 }; }
      if (play && s.exit && !p.air && Math.hypot(p.p[0] - s.exit.x, p.p[2] - s.exit.z) < 1.15 + this.wi * .25 && Math.abs(p.p[1] - s.exit.y) < .6) this.post(s.exit);
    }
    if (play && !this.fly && this.fade > .5) s.def.tick(s, this, dt); this.talk(dt); this.mood(dt); this.ending(dt); if (this.tip && (this.tip.t -= dt) < 0) this.tip = null; if (this.found && (this.found.t -= dt) < 0) this.found = null; if (this.title > 0 && !this.found) this.title -= dt; this.waking(dt);
    for (const d of this.dust) { d.t += dt; for (let i = 0; i < 3; i++) d.p[i] += d.v[i] * dt; if (d.spark) d.v[1] -= dt * 7; } this.dust = this.dust.filter(d => d.t < d.life); this.breathing(dt);
  }
  mood(dt) {
    const p = this.pim, h = this.nearHand, l = this.now; this.glad = Math.max(0, (this.glad || 0) - dt); if (this.s.i === 0 && !this.wi && !this.s.done.up) return; let m = 'f_open', look = null, pose = 'stand'; const close = h?.on && dist(h.p, p.p) < 5; if (close) look = h.p; if (l?.up || (p.idle > 4 && !close)) { look = this.head; m = 'f_up'; }
    if (p.air && !p.chuting && p.v[1] < -7) m = 'f_wide'; if (this.glad) m = 'f_glad'; if (l?.mood) m = l.mood; if (this.fear > 0) { m = 'f_wide'; if (p.idle > .05) pose = 'cower'; } else if (p.idle > 6 && this.n > 2) pose = 'wave'; if (this.end === 1) look = this.head; if (this.wi && this.end) { if (this.end > 2) { pose = 'sleep'; m = 'f_shut'; look = null; } else { look = this.head; if (this.tired > .4) m = 'f_shut'; } } else if (this.end >= 2 && this.end < 5) { pose = 'sleep'; m = 'f_shut'; look = null; } if (!this.wi && this.end >= 5) { look = this.head; pose = 'wave'; m = 'f_glad'; } p.mood = m; p.look = look; p.pose = pose; if (look === this.head && p.idle > .4 && !p.busy) p.turn(Math.atan2(this.head[0] - p.p[0], this.head[2] - p.p[2]), dt * 3);
  }
  // Once in every turn of the song the sleeper very nearly wakes. The colour goes, the hands are only hands, and something at the edge of town is not there.
  waking(dt) {
    const t = this.snd.clock(), N = this.W.nod, on = this.state === 'play' && !this.end && this.snd.cur === this.W.song && t > N[0] && t < N[1], was = this.wake; this.wake = clamp(was + (on ? dt : -dt) / 1.6, 0, 1); const k = this.wake; this.rouse = k * k * (3 - 2 * k); this.lid += clamp(this.lidTo - this.lid, -dt, dt / 4); this.stare = this.wi === 1 && this.rouse > .5;
    if (was > 0 && !this.wake && !this.felt && !this.now && this.state === 'play') { this.felt = true; if (this.wi) { this.say('YOU NEARLY WENT, JUST THEN.', 'f_worry', true); this.say('THEY ALL STOPPED TO WATCH.', 'f_worry'); } else this.say('DID YOU FEEL THAT? FOR A MOMENT I WAS NOT HERE.', 'f_worry', true); }
  }
  // Which number is being said, somewhere, just now. One of them never is.
  counting() { const t = (this.snd.cur === 'count' ? this.snd.clock() : this.time) / .5859375, b = Math.floor(t); this.beat = b; this.count = this.end > 2 ? 0 : [1, 2, 3, 4, 5, 6, 0, 8][b % 8]; }
  breathing(dt) { const v = this.wake > .3 ? .2 : this.n === 6 ? (this.wi && this.end > 2 ? 0 : .16) : .05; if (this.airV !== v) { this.airV = v; this.snd.breath(v); } }

  // --- the last letter ----------------------------------------------------------------------------
  finale() { if (this.end) return; if (this.W.end) return this.W.end.start(this); this.end = 1; this.snd.fetchAhead('letter'); this.lines = []; this.now = null; const p = this.pim; p.busy = true; p.speed = 0; p.v = [0, 0, 0]; this.say('THIS IS AS FAR UP AS THE TOWN GOES.', 'f_up', true); this.say('SO THIS MUST BE FOR YOU.', 'f_up', true); this.say('BUT YOUR HANDS GO THROUGH ME. THEY ONLY HOLD WHAT IS ASLEEP.', 'f_worry', true); this.say('SO I WILL SHUT MY EYES. IT HAS BEEN A LONG ROUND.', 'f_up', true); this.say('GOOD NIGHT, WHOEVER YOU ARE.', 'f_glad', true); }
  lift(h) { const p = this.pim; this.palm = h; this.end = 3; this.et = 0; this.hint(null); this.sfx('catch'); this.snd.play('letter'); }
  ending(dt) {
    if (this.W.end) return this.W.end.tick(this, dt); const p = this.pim; if (this.end === 1 && !this.lines.length && !this.now) { this.end = 2; this.hint('hand'); p.holding = true; }
    if (this.end === 2 && Math.random() < dt) this.zed([p.p[0], p.p[1] + 1.4, p.p[2]]);
    if (this.end < 3 || !p.busy) return; this.et += dt; const h = this.palm.on ? this.palm : this.hands.find(q => q.on); if (h) { const t = [h.p[0], h.p[1] + .32, h.p[2]]; p.p = p.p.map((v, i) => lerp(v, t[i], Math.min(1, dt * 14))); p.ground = p.p[1]; p.air = false; p.turn(Math.atan2(this.head[0] - p.p[0], this.head[2] - p.p[2]), dt * 6); }
    if (this.end === 3 && this.et > 6 && (dist(p.p, this.head) < 6.8 && this.et > 9 || this.et > 12.6)) { this.end = 4; this.et = Math.max(this.et, 9); p.holding = false; this.slip.on = true; this.sfx('letter'); }
    if (this.end === 4 && this.et > 36.8) { this.end = 5; this.say('OH! YOU ARE ASLEEP TOO. SO THAT IS HOW WE CAN MEET.', 'f_glad', true); this.sfx('light'); this.finished = true; this.best = 6; this.save(); } if (this.end >= 5) { this.wins = Math.min(7, this.wins + dt * 1.1); this.dawn = Math.min(1, this.dawn + dt * .16); if (this.end === 5 && this.et > 51) { this.end = 6; this.slip.on = false; this.menu('GOOD NIGHT', () => [[`ON TO WORLD TWO`, () => this.play(Math.max(0, this.best2), 1)], ['MAIN MENU', () => this.toMain()], ...(this.leave ? [['CHANGE CHANNEL', () => this.leave()]] : [])], [`END OF WORLD ONE`, this.tallyUp()]); this.state = 'menu'; } }
  }

  // --- what there is to see ---------------------------------------------------------------------------
  scene(dt) {
    const out = [], s = this.s, a = this.W.air[this.n], k = this.dawn, mx = (x, y) => x.map((v, i) => lerp(v, y[i], k)), E = { ...a, sun: [-.28, .5, -.82] }; if (k > 0) for (const q in DAWN) E[q] = mx(a[q], DAWN[q]); E.dawn = k * .5; const dl = Math.hypot(...E.sun); E.sun = E.sun.map(v => v / dl); E.sky = this.W.sky || 0; this.worldHead = s.toWorld(this.head); if (k) E.fogR = [a.fogR[0], lerp(a.fogR[1], 320, k)];
    if (this.far.emit) this.far.emit(this, out); else this.town(out, k);
    for (const t of this.streets) { if (Math.abs(t.i - s.i) > 1) continue; for (const q of t.parts) if (!q.hide) out.push(q.item(t.m)); } this.pim.noShadow = !!this.pim.busy && this.end < 3; if (this.pim.k > .02) this.pim.draw(out, s.m, dt, this.time);
    if (this.moon.on) { const m = this.moonP; m.p = this.moon.p; m.q = quat.axis(0, 1, 0, this.time * .1); m.glow = 1; out.push(m.item(s.m)); }
    for (const h of this.hands) if (h.on) { const g = h.held && !h.held.g.awake || h.air, set = this.meshes[h.i], M = !this.wi && (this.end === 3 || this.end === 4) ? set.open : g ? set.fist : h.aim && !h.aim.near ? set.point : set.open, real = this.wi ? 0 : this.end >= 3 ? 1 : this.rouse || 0; M.p = h.p; M.q = h.q; const t = quat.mul(s.yq, h.q), m = m4.fromQP(m4.create(), t, s.toWorld(h.p)); out.push({ ...M.item(), m, tint: [.82, .95, 1.4].map(v => lerp(v, 1, real)), alpha: lerp(g ? .82 : .55, 1, real) }); if (h.aim && !h.held) this.glint(out, h.aim.at, 1.6 + Math.sin(this.time * 7) * .4); }
    if (this.state === 'play' && this.time - this.t0 > 6) for (const g of s.grabs) if (!g.used) this.glint(out, g.at(), .8 + Math.sin(this.time * 3) * .3);
    for (const d of this.dust) { const P = d.spark ? this.sparkP : d.zed ? this.zedP : this.puffP, u = d.t / d.life, q = d.k * (d.spark ? 1 - u : Math.sin(Math.min(1, u * 1.15 + .15) * Math.PI) * .8 + .1); P.p = d.p; P.k = [q, q, q]; const it = P.item(s.m); out.push({ ...it, m: new Float32Array(it.m) }); }
    return { env: E, items: out.map(q => q.m.buffer ? q : q), time: this.time, moon: { p: s.toWorld(this.moon.p), c: [.95, 1, 1.35], k: this.moon.k } };
  }
  // The town on its hill, and the one who watches it.
  town(out, k) {
    const H = this.far, s = this.s; for (const q of H.parts) { if (q === H.moon) { if (this.moon.on || this.s.i === 2) continue; q.tint = [1, 1, 1]; q.glow = 1 - k * .3; } if (q === H.rabbit || q === H.rabbitHead) { const b = RABBIT[this.n]; if (!b) continue; const y = height(b[0], b[1]) - 1, f = Math.atan2(s.def.at[0] - b[0], s.def.at[2] + 9 - b[1]); q.p = q === H.rabbit ? [b[0], y, b[1]] : [b[0], y + 19.5, b[1]]; q.q = quat.mul(quat.axis(0, 1, 0, f + (q === H.rabbit ? b[2] * .8 : b[2])), quat.axis(0, 0, 1, q === H.rabbit ? 0 : .16)); } const w = H.wins.indexOf(q); if (w >= 0) { q.glow = clamp(this.wins - w, 0, 1); if (!q.glow) continue; } const it = q.item(); if (this.wake && (q === H.rabbit || q === H.rabbitHead)) { if (this.rouse > .98) continue; it.alpha = 1 - this.rouse; } out.push(it); }
  }
  turn(P, eye) { if (this.xr) P.face(eye); else P.q = this.camQ; }
  glint(out, p, k) { const P = this.sparkP; P.p = p; P.k = [k, k, k]; const it = P.item(this.s.m); out.push({ ...it, m: new Float32Array(it.m) }); }

  // --- the paper things --------------------------------------------------------------------------------
  // `eye` is where you look from, `seat` where your chair is; both in the street's own space. Returns [panel, matrix in the world].
  panels(eye, seat) {
    const R = this.R, out = [], s = this.s, put = (P, width) => { out.push([P, m4.mul(m4.create(), s.m, P.matrix(width))]); }, p = this.pim, menu = this.state !== 'play', ahead = (x, y, z) => [seat[0] + x, seat[1] + y, seat[2] + z];
    if (this.now?.a >= 1 && !menu && this.pim.k > .5) { const l = this.now, B = this.bubble, sh = wrap(l.t, 27), n = Math.floor(l.a), h = sh.length * 10 + 11 + (l.yes ? 11 : 0); B.draw(l.t + n, R, b => { const w = Math.max(...sh.map(q => textW(q))) + 14, x = (b.w - w) / 2, y = b.h - h - 6; b.sheet(x, y, w, h, false); b.rect(b.w / 2 - 3, y + h, 6, 2, PAPER); b.rect(b.w / 2 - 1, y + h + 2, 3, 2, PAPER); let c = n; sh.forEach((q, i) => { b.t(q.slice(0, Math.max(0, c)), x + 7, y + 6 + i * 10); c -= q.length + 1; }); if (l.yes && n >= l.t.length) b.t(this.xr ? 'NOD, OR SHAKE YOUR HEAD' : this.dev === 'touch' ? 'YES / NO BELOW' : 'Y / N', b.w / 2, y + h - 11, RED, 1, 1); }); const w = dist(p.p, eye) * (this.xr ? .4 : .46); B.p = [p.p[0], p.p[1] + TALL + .3 + w * B.h / B.w / 2, p.p[2]]; this.turn(B, eye); put(B, w); }
    const c = this.card; let key = null, f = null; if (!menu) { if (this.found) { const { to, words } = this.found.l; key = 'L' + to; f = b => { b.sheet(0, 0, b.w - 2, b.h - 2); b.t('TO: ' + to, 9, 8, RED); wrap(words, 31).forEach((q, i) => b.t(q, 9, 20 + i * 9)); }; } else if (this.tip) { const t = HINTS[this.tip.k][this.xr ? 'xr' : this.dev] || HINTS[this.tip.k].key; key = 'T' + t; f = b => { const l = wrap(t, 32), h = l.length * 10 + 12; b.sheet(0, b.h - h - 2, b.w - 2, h, false); l.forEach((q, i) => b.t(q, b.w / 2, b.h - h + 5 + i * 10, BLUE, 1, 1)); }; } else if (this.title > 0) { key = 'S' + this.wi + this.n; f = b => { b.sheet(0, 4, b.w - 2, 36); b.t(this.W.unit + ' ' + (this.n + 1), b.w / 2, 12, RED, 1, 1); b.t(s.name, b.w / 2, 24, INK, 1, 1); }; } }
    if (key) { c.draw(key, R, f); c.p = this.xr ? ahead(0, -4.3, -6.6) : this.low; this.turn(c, this.xr ? seat : eye); put(c, this.xr ? 5.2 : this.lowW); }
    if (this.slip.on && !menu) { const n = LETTER.filter(l => this.et > l[0]).length, b = this.slip; b.draw('N' + n, R, q => { q.sheet(0, 0, q.w - 2, q.h - 2); LETTER.slice(0, n).forEach(([, t], i) => q.t(t, i === 6 ? q.w - 14 : 14, 14 + i * 15 + (i > 0 ? 4 : 0), i === 6 ? RED : INK, 1, i === 6 ? 2 : 0)); }); if (this.xr) { b.p = ahead(-3.1, 1.5, -7); this.turn(b, seat); put(b, 5.6); } else { b.p = this.mid; this.turn(b, eye); put(b, this.midW * .8); } }
    if (this.sheet.on && menu) { const m = this.m, it = m.items(), L = m.lines, S = this.sheet, st = this.rowAt = L ? 44 + L.length * 12 + 6 : m.title === 'GOODNIGHT, PIM' ? 78 : 44; S.draw(JSON.stringify([m.title, m.sel, it.map(i => i[0]), L, this.xr]), R, b => { b.sheet(0, 0, b.w - 2, b.h - 2); if (m.title === 'GOODNIGHT, PIM') { ['GOODNIGHT,', 'PIM'].forEach((q, i) => { b.t(q, b.w / 2 + 1, 11 + i * 25, SHADE, 3, 1); b.t(q, b.w / 2, 10 + i * 25, RED, 3, 1); }); b.t('YOU ARE THE ONE LOOKING DOWN.', b.w / 2, 62, BLUE, 1, 1); } else { b.t(m.title, b.w / 2, 16, RED, 2, 1); } if (L) L.forEach((q, i) => b.t(q, b.w / 2, 42 + i * 12, INK, 1, 1)); it.forEach(([q], i) => { const y = st + i * 14, on = i === m.sel; if (on) b.rect(14, y - 1, b.w - 30, 12, BLUE); b.t(q, b.w / 2, y + 2, on ? '#ffffff' : INK, 1, 1); }); }); if (this.xr) { S.p = ahead(0, -.9, -7.4); this.turn(S, seat); put(S, 7); } else { S.p = this.mid; this.turn(S, eye); put(S, this.midW); } }
    return out;
  }
}
