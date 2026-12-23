// The town itself: what gets built and when, who lives there, and what happens when a finger comes out of the sky.
import * as THREE from './three.min.js';
import { BASE, WATER, HILL, RINGS, SPOKES, spoke, bend, height, toRiver, toHill, smooth, openSpoke, crossings, river, inHill, makeLand } from './land.js';
import { KINDS, Crowd, paint } from './models.js';
import { noises } from './sound.js';

const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], chance = p => Math.random() < p;
export const AGES = ['Empty land', 'Camp', 'Village', 'Town', 'City', 'Future city'];
const STARTS = [0, 2.5, 26, 78, 140, 205], PACE = [0, .4, .85, 1.1, 1.25, 1.4], CROWD = [0, 10, 38, 74, 112, 135];
const HOMES = { tentA: 4, tentB: 4, cotA: 6, cotB: 7, cotC: 8, townA: 18, townB: 24, townC: 26, flatA: 90, flatB: 110, flatC: 130, glassA: 520, glassB: 430, glassC: 460, dome: 60 };
const CHAT = [[], [
  'Someone has invented soup.', 'They are arguing about whose tent is best.',
], ['The first bakery opens. There is a queue.', 'A goat has been elected mayor.', 'They have named the river. It is called River.', 'Someone taught the windmill to go faster.'], [
  'The bell tower is slightly crooked. Nobody mentions it.', 'A philosopher asks what the sky is resting on.', 'The market now sells hats for goats.', 'Explorers reached the edge and came straight back.',
], ['Rush hour. Eleven cars.', 'A newspaper asks: is the table flat?', 'The first office opens. Morale drops.', 'Scientists have measured the horizon. It is close.'], [
  'Rent is up again.', 'Their telescopes can see your eyebrows.', 'A museum of tents has opened.', 'They have sent you a message. It says hello.', 'Somebody still keeps goats.',
]];

export function makeTown(say) {
  const land = makeLand(), group = new THREE.Group(); group.add(land.group);
  const solid = paint(), foil = paint({ transparent: true, opacity: .93 }), glow = new THREE.MeshBasicMaterial({ color: '#ffffff' });

  // ---- Where things can stand --------------------------------------------------------------------------------------
  const padAt = { x: .66, z: .5 }, plots = [];
  const free = (x, z) => toRiver(x, z) > .098 && toHill(x, z) > HILL.r * 1.06 && Math.hypot(x - padAt.x, z - padAt.z) > .15;
  for (const [r, step, face] of [[.292, .1, -1], [.375, .1, 1], [.552, .1, -1], [.634, .1, 1], [.812, .105, -1], [.9, .11, -1]]) {
    const n = Math.floor(TAU * r / step);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + r, o = bend(r, a);
      if (r < .72) { let d = 9; for (let j = 0; j < SPOKES; j++) d = Math.min(d, Math.abs(Math.atan2(Math.sin(a - spoke(j)), Math.cos(a - spoke(j)))) * r); if (d < .055) continue; }
      if (!free(o.x, o.z) || Math.hypot(o.x, o.z) > .925) continue;
      const farm = r > .8 ? chance(.72) : r > .6 && chance(.12);
      plots.push({ x: o.x, z: o.z, y: height(o.x, o.z) - .002, r, turn: Math.atan2(o.x, o.z) + (face < 0 ? Math.PI : 0), farm, cap: farm ? 2 : r > .8 ? 4 : r > .5 ? (chance(.4) ? 5 : 4) : 5, level: 0, kind: null, s: 0, vs: 0, goal: 0, lx: 0, lz: 0, vx: 0, vz: 0, hits: 0, hitAt: -9, rest: 0, spin: rnd(0, 6), big: rnd(.92, 1.08) });
    }
  }
  const heart = { x: 0, z: 0, y: height(0, 0) - .001, r: 0, turn: 0, level: 0, kind: null, s: 0, vs: 0, goal: 0, lx: 0, lz: 0, vx: 0, vz: 0, hits: 0, hitAt: -9, rest: 0, big: 1, spin: 0, heart: true };
  const pad = { ...heart, x: padAt.x, z: padAt.z, y: height(padAt.x, padAt.z) - .001, heart: false, pad: true };
  const all = [...plots, heart, pad];

  const trees = [];
  for (let i = 0; i < 900 && trees.length < 130; i++) {
    const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * .95, x = Math.sin(a) * r, z = Math.cos(a) * r, h = toHill(x, z) / HILL.r;
    if (toRiver(x, z) < .085 || h < .62 || r < .16 || RINGS.some(R => { const o = bend(R, a); return Math.abs(Math.hypot(o.x, o.z) - r) < .035; }) || trees.some(t => Math.hypot(t.x - x, t.z - z) < .038)) continue;
    const near = all.find(q => Math.hypot(q.x - x, q.z - z) < (q.pad ? .1 : .068));
    trees.push({ x, z, y: height(x, z) - .003, near, s: 1, wob: 0, big: rnd(.8, 1.35), pine: h < 1.5 || chance(.25), turn: rnd(0, 6) });
  }
  const bridges = crossings(), tunnels = [];
  for (let i = 0, was = false; i < 720; i++) {
    const a = i / 720 * TAU, o = bend(RINGS[2], a), inn = inHill(o.x, o.z);
    if (i && inn !== was) { const p = bend(RINGS[2], a + .02); tunnels.push({ x: o.x, z: o.z, turn: Math.atan2(p.x - o.x, p.z - o.z) }); } was = inn;
  }
  const lamps = []; for (let i = 0; i < 2; i++) for (let j = 0; j < SPOKES; j++) { const o = bend(RINGS[i] + .03, spoke(j) + .07 / (i + 1)); if (toRiver(o.x, o.z) > .06 && toHill(o.x, o.z) > HILL.r) lamps.push({ ...o, y: height(o.x, o.z) }); }
  const roadY = (x, z) => toHill(x, z) < HILL.r ? BASE + .003 : Math.max(height(x, z), BASE - .001) + .002;

  // ---- Models on screen --------------------------------------------------------------------------------------------
  const crowds = {}, crowd = (k, n, mat = solid, shadow) => { crowds[k] = new Crowd(k, n, mat, shadow); group.add(crowds[k].mesh); };
  for (const k of ['tentA', 'tentB', 'cotA', 'cotB', 'cotC', 'fieldA', 'fieldB', 'townA', 'townB', 'townC', 'flatA', 'flatB', 'flatC', 'glassA', 'glassB', 'glassC']) crowd(k, 70);
  for (const k of ['mill', 'blades', 'bell', 'works', 'dome', 'boat', 'tunnel', 'cloud']) crowd(k, 12, k === 'cloud' ? foil : solid);
  for (const k of ['fire', 'well', 'fountain', 'handA', 'handB', 'handC', 'pad', 'rocket']) crowd(k, 1);
  crowd('pine', 130); crowd('tree', 130); crowd('lampA', 24); crowd('car', 26); crowd('bridge', 24);
  crowd('body', 140); crowd('head', 140); crowd('arms', 140); crowd('chute', 12); crowd('puff', 340, glow, false);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })); ring.visible = false; group.add(ring);

  // ---- The state of the world --------------------------------------------------------------------------------------
  const T = { land, group, plots, heart, clouds: null, t: 0, clock: 0, day: .13, age: 0, year: 0, pop: 0, pokes: 0, speed: 1, light: 1, people: [], ready: false, built: 0 };
  let budget = 0, dirty = false, paintAt = 0, chatAt = 14, ringT = 9, erupt = 0, hillHits = 0, hillAt = -9, rocket = null, launchAt = 1e9, told = {}, noiseAt = 0, bellAt = 0;
  const bits = [], clouds = [{ a: 1.9, r: .55, y: .66, s: 1, rain: 0 }, { a: 4.6, r: .62, y: .73, s: .8, rain: 0 }], cars = [], boats = [{ t: .15, d: 1, s: 0, hop: 0 }, { t: .7, d: -1, s: 0, hop: 0 }];
  T.clouds = clouds;
  const once = (k, text) => { if (told[k]) return false; told[k] = 1; say(text, 1); return true; };

  function bit(x, y, z, o) { if (bits.length < 330) bits.push({ x, y, z, vx: 0, vy: 0, vz: 0, g: 0, size: .01, grow: 0, life: 1, age: 0, color: '#d9c7a6', bright: 0, ...o }); }
  function dust(x, y, z, n, w = .05, color = '#dccbaa') { for (let i = 0; i < n; i++) { const a = rnd(0, TAU); bit(x + Math.sin(a) * w * .6, y + rnd(0, .02), z + Math.cos(a) * w * .6, { vx: Math.sin(a) * rnd(.03, .09), vy: rnd(.02, .07), vz: Math.cos(a) * rnd(.03, .09), size: rnd(.006, .014), grow: .008, life: rnd(.5, 1.1), color }); } }

  function become(q, kind, level) { if (q.kind === kind) return; q.next = { kind, level }; if (!q.kind) { q.s = 0; swap(q); } else q.goal = 0; }
  function swap(q) {
    q.kind = q.next.kind; q.level = q.next.level; q.next = null; q.goal = .01; q.s = .02; q.vs = 0; q.lx = q.lz = q.vx = q.vz = 0; dirty = true; T.built++;
    q.size = KINDS[q.kind].boundingBox; dust(q.x, q.y, q.z, 7); noises.build();
  }
  function choose(q, level) {
    if (q.farm) return plots.filter(p => p.kind === 'mill').length < 3 && chance(.14) ? 'mill' : pick(['fieldA', 'fieldA', 'fieldB']);
    if (level === 1) return pick(['tentA', 'tentB']);
    if (level === 2) return pick(['cotA', 'cotB', 'cotC']);
    const has = k => plots.filter(p => p.kind === k || p.next?.kind === k).length;
    if (level === 3) return !has('bell') && q.r < .6 ? 'bell' : pick(['townA', 'townB', 'townC']);
    if (level === 4) return q.r > .6 && has('works') < 4 && chance(.5) ? 'works' : pick(['flatA', 'flatB', 'flatC']);
    return q.r > .5 && has('dome') < 5 && chance(.5) ? 'dome' : pick(['glassA', 'glassB', 'glassC']);
  }
  function build() {
    let best = null, low = 1e9; const reach = [0, .33, .7, .95, 1, 1][T.age];
    for (const q of plots) {
      if (q.next || q.fall || q.rest > 0 || q.level >= Math.min(T.age, q.cap) || q.kind === 'bell' && T.age < 6) continue;
      if (!q.level && q.r > reach && !(q.farm && T.age > 1) && !q.flag) continue;
      const score = q.r + rnd(0, .32) + q.level * .1 - (q.flag ? 5 : 0) + (q.farm ? -.25 : 0); if (score < low) { low = score; best = q; }
    }
    if (!best) return; const level = Math.min(T.age, best.cap); best.flag = 0; become(best, choose(best, level), level);
  }

  // ---- People ------------------------------------------------------------------------------------------------------
  const shirts = ['#e4574a', '#f0b93a', '#3f8f8a', '#f6efe2', '#5a6fb0', '#e88a4a', '#c46a94', '#7fae48'].map(c => new THREE.Color(c)), skins = ['#f2c9a0', '#d79c6c', '#a86f46', '#7a4c30', '#ecb98c'].map(c => new THREE.Color(c));
  const rings = () => T.age < 2 ? 1 : T.age < 3 ? 2 : 3, at = {};
  function newcomer() {
    const j = Math.random() * SPOKES | 0, p = { i: 0, j, ni: 0, nj: j, t: 1, x: 0, y: 0, z: 0, face: 0, mode: 'road', wait: 0, sp: rnd(.035, .06), shirt: pick(shirts), skin: pick(skins), up: 0, seed: rnd(0, 9), jump: 0, vy: 0, big: rnd(.9, 1.12) };
    const from = pick(plots.filter(q => q.kind && !q.farm)); if (from) { p.x = from.x; p.z = from.z; home(p); } else bend(RINGS[0], spoke(j), p); T.people.push(p);
  }
  function home(p) { let low = 9; for (let i = 0; i < rings(); i++) for (let j = 0; j < SPOKES; j++) { bend(RINGS[i], spoke(j), at); const d = Math.hypot(at.x - p.x, at.z - p.z) + (toHill(at.x, at.z) < HILL.r ? 5 : 0); if (d < low) { low = d; p.i = p.ni = i; p.j = p.nj = j; } } p.t = 1; p.mode = 'home'; }
  function onward(p) {
    p.i = p.ni; p.j = p.nj; p.t = 0; const turn = Math.random();
    if (turn < .3 && p.i < rings() - 1 && openSpoke(p.i, p.j)) p.ni = p.i + 1; else if (turn < .6 && p.i > 0 && openSpoke(p.i - 1, p.j)) p.ni = p.i - 1; else p.nj = p.j + (chance(.5) ? 1 : -1);
  }
  const toward = (p, x, z, v, dt) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); p.face = Math.atan2(dx, dz); if (d < v * dt * 1.5) return true; p.x += dx / d * v * dt; p.z += dz / d * v * dt; return false; };
  function scare(x, z, reach, then) {
    let n = 0;
    for (const p of T.people) { const d = Math.hypot(p.x - x, p.z - z); if (d > reach || p.mode === 'fly') continue; n++; const a = Math.atan2(p.x - x, p.z - z) + rnd(-.4, .4); Object.assign(p, { mode: 'flee', fx: Math.sin(a), fz: Math.cos(a), wait: rnd(.9, 1.7), then: then && then.who > Math.random() ? then : null }); }
    if (n) noises.shout(Math.min(6, n)); return n;
  }
  function spillOut(q, n) {
    const dx = Math.sin(q.turn), dz = Math.cos(q.turn);
    for (const p of T.people.filter(p => p.mode === 'road').sort(() => Math.random() - .5).slice(0, n)) { p.x = q.x + dx * .045 + rnd(-.01, .01); p.z = q.z + dz * .045 + rnd(-.01, .01); const a = q.turn + rnd(-1, 1); Object.assign(p, { mode: 'flee', fx: Math.sin(a), fz: Math.cos(a), wait: rnd(1, 2), then: null }); }
  }
  function person(p, dt, eye) {
    const near = eye && Math.hypot(eye.x - p.x, eye.y - p.y, eye.z - p.z) < 1.25;
    let speed = 0, arms = 0;
    if (p.mode === 'fly') {
      p.vy -= (p.vy < 0 ? .12 : 1.7) * dt; if (p.vy < -.13) p.vy = -.13; p.y += p.vy * dt; p.x += p.fx * dt; p.z += p.fz * dt; p.up = 1; p.face += dt * 2;
      const g = height(p.x, p.z); if (p.y < g && p.vy < 0) { p.y = g; p.chute = false; dust(p.x, p.y, p.z, 3, .01); home(p); } return;
    }
    if (p.mode === 'flee') {
      const f = .2; const x = p.x + p.fx * f * dt, z = p.z + p.fz * f * dt;
      if (Math.hypot(x, z) > .93 || toHill(x, z) < HILL.r * .7) { p.fx *= -1; p.fz *= -1; } else { p.x = x; p.z = z; }
      p.face = Math.atan2(p.fx, p.fz); arms = 1; speed = 2.4; if ((p.wait -= dt) < 0) { if (p.then) { const a = rnd(0, TAU), r = rnd(.05, .1); Object.assign(p, { mode: 'gather', gx: p.then.x + Math.sin(a) * r, gz: p.then.z + Math.cos(a) * r, wait: rnd(3.5, 6) }); } else home(p); }
    } else if (p.mode === 'gather') {
      if (p.there || toward(p, p.gx, p.gz, .1, dt)) { p.there = true; p.face = Math.atan2(p.then.x - p.x, p.then.z - p.z); arms = Math.sin(T.clock * 5 + p.seed) > -.3 ? 1 : 0; p.jump = Math.abs(Math.sin(T.clock * 6 + p.seed)) * .008; if ((p.wait -= dt) < 0) { p.there = false; p.jump = 0; home(p); } } else speed = 1.4;
    } else if (near && (p.seed * 7 % 1) < .45 && p.mode === 'road') {
      p.face = Math.atan2(eye.x - p.x, eye.z - p.z); arms = 1; p.jump = Math.max(0, Math.sin(T.clock * 7 + p.seed)) * .006;
      if (T.age > 1) once('close', 'They can see you. Everybody wave.');
    } else if (p.mode === 'home') { p.jump = 0; bend(RINGS[p.i], spoke(p.j), at); speed = 1; if (toward(p, at.x, at.z, p.sp * 1.5, dt)) { p.mode = 'road'; p.t = 1; } }
    else {
      p.jump = 0; if (p.t >= 1) onward(p);
      const r0 = RINGS[p.i], r1 = RINGS[p.ni], a0 = spoke(p.j), a1 = spoke(p.nj), len = p.i === p.ni ? r0 * Math.abs(a1 - a0) : Math.abs(r1 - r0);
      p.t += p.sp * dt / len; bend(r0 + (r1 - r0) * p.t + (p.seed % .02 - .01), a0 + (a1 - a0) * p.t, at);
      p.face = Math.atan2(at.x - p.x, at.z - p.z); p.x = at.x; p.z = at.z; speed = 1;
    }
    p.up += (arms - p.up) * Math.min(1, dt * 12);
    p.y = (p.mode === 'road' ? roadY(p.x, p.z) : Math.max(height(p.x, p.z), WATER - .012)) + p.jump + Math.abs(Math.sin(T.clock * 9 * speed + p.seed)) * .0025 * speed;
  }

  // ---- Poking ------------------------------------------------------------------------------------------------------
  const o2 = new THREE.Vector3(), d2 = new THREE.Vector3(), hit = new THREE.Vector3();
  const passes = (o, d, x, y, z) => { const t = (x - o.x) * d.x + (y - o.y) * d.y + (z - o.z) * d.z; return [Math.hypot(o.x + d.x * t - x, o.y + d.y * t - y, o.z + d.z * t - z), t]; };
  function throughBox(o, d, q) {
    const c = Math.cos(q.turn), n = Math.sin(q.turn), x = o.x - q.x, z = o.z - q.z, b = q.size, O = [x * c - z * n, o.y - q.y, x * n + z * c], D = [d.x * c - d.z * n, d.y, d.x * n + d.z * c], lo = [b.min.x - .006, 0, b.min.z - .006], hi = [b.max.x + .006, b.max.y * q.s, b.max.z + .006];
    let a = 0, e = 1e9; for (let i = 0; i < 3; i++) { const u = (lo[i] - O[i]) / D[i], w = (hi[i] - O[i]) / D[i]; a = Math.max(a, Math.min(u, w)); e = Math.min(e, Math.max(u, w)); } return a <= e ? a : Infinity;
  }
  function find(o, d) {
    let best = { t: Infinity };
    for (let t = 0; t < 12; t += .008) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < 0) break; if (y > .8 || x * x + z * z > 1) continue; if (y < Math.max(height(x, z), WATER)) { best = { t, x, y, z, what: height(x, z) < WATER ? 'water' : toHill(x, z) < HILL.r * .72 ? 'hill' : 'ground' }; break; } }
    for (const q of all) if (q.kind && q.s > .3 && !q.fall && !q.kind.startsWith('field')) { const t = throughBox(o, d, q); if (t < best.t) best = { t, what: 'building', q }; }
    for (const c of clouds) { const x = Math.sin(c.a) * c.r, z = Math.cos(c.a) * c.r, [m, t] = passes(o, d, x, c.y, z); if (m < .085 * c.s && t < best.t) best = { t, what: 'cloud', c }; }
    let close = .02; for (const p of T.people) { if (p.mode === 'fly') continue; const [m, t] = passes(o, d, p.x, p.y + .015, p.z); if (m < close && t < best.t + .03) { close = m; best = { ...best, t: Math.min(t, best.t), what: 'person', p }; } }
    return best;
  }
  T.poke = (o, d) => {
    const f = find(o, d); if (f.t === Infinity) return null;
    hit.copy(o).addScaledVector(d, f.t); T.pokes++; noises.poke(); ringT = 0; ring.position.set(hit.x, Math.max(hit.y, WATER) + .006, hit.z);
    if (f.what === 'person') {
      const p = f.p, a = rnd(0, TAU); Object.assign(p, { mode: 'fly', vy: .75, fx: -p.x * .12 + Math.sin(a) * .04, fz: -p.z * .12 + Math.cos(a) * .04, chute: true, jump: 0, there: false }); noises.whee();
      once('person', 'One of them learned to fly. Briefly.');
    } else if (f.what === 'building') {
      const q = f.q; q.hits = T.clock - q.hitAt < 3.5 ? q.hits + 1 : 1; q.hitAt = T.clock;
      const k = Math.min(1, .1 / (q.size.max.y + .02)); q.vx += d.x * 5 * (.4 + k); q.vz += d.z * 5 * (.4 + k); q.vs -= 5; dust(q.x, q.y, q.z, 5); scare(q.x, q.z, .17);
      if (q.pad) { if (rocket?.on === 'pad') { launch(); } }
      else if (q.heart) { if (q.kind.startsWith('hand')) { T.people.forEach(p => { if (p.mode === 'road' && Math.hypot(p.x, p.z) < .6) Object.assign(p, { mode: 'gather', gx: Math.sin(p.seed * 9) * .11, gz: Math.cos(p.seed * 9) * .11, wait: 6, then: { x: 0, z: 0 } }); }); noises.cheer(); once('touch', 'You touched the statue. This will be a holiday.'); } }
      else if (q.hits >= 3) { q.fall = .02; const n = Math.hypot(d.x, d.z) || 1; q.fx = d.x / n; q.fz = d.z / n; spillOut(q, 6); noises.crash(); if (!once('fall', 'Timber! They will build a better one.')) if (chance(.4)) say(pick(['Insurance does not cover fingers.', 'Everyone got out. The goat is furious.', 'Rebuilding starts after lunch.'])); }
      else { spillOut(q, 4); once('building', 'Everybody out! The sky has hands.'); }
    } else if (f.what === 'cloud') { f.c.rain = 6; f.c.sq = 1; noises.rain(); once('rain', 'You squeezed a cloud. The farmers are thrilled.'); }
    else if (f.what === 'water') {
      noises.splash(); for (let i = 0; i < 16; i++) { const a = rnd(0, TAU); bit(hit.x, WATER, hit.z, { vx: Math.sin(a) * rnd(.02, .14), vy: rnd(.2, .5), vz: Math.cos(a) * rnd(.02, .14), g: 1.4, size: rnd(.003, .008), life: .8, color: '#c9f2f4' }); }
      for (const b of boats) if (Math.hypot(b.x - hit.x, b.z - hit.z) < .4) b.hop = 1; scare(hit.x, hit.z, .1); once('water', 'High tide today. No warning was given.');
    } else if (f.what === 'hill') {
      hillHits = T.clock - hillAt < 5 ? hillHits + 1 : 1; hillAt = T.clock; for (let i = 0; i < 12; i++) { const a = rnd(0, TAU); bit(hit.x, hit.y, hit.z, { vx: Math.sin(a) * .1, vy: rnd(.05, .2), vz: Math.cos(a) * .1, g: .7, size: rnd(.006, .012), life: 1, color: '#f4f7fa' }); }
      if (hillHits >= 3 && !erupt) { erupt = 4.5; hillHits = 0; noises.rumble(); scare(HILL.x, HILL.z, 2); say('It was a volcano. It was always a volcano.', 1); } else once('hill', 'The mountain grumbled. Best not do that three times.');
    } else {
      dust(hit.x, hit.y, hit.z, 8); const n = scare(hit.x, hit.z, .22, { x: hit.x, z: hit.z, who: .8 });
      for (const p of T.people.filter(p => p.mode === 'road').sort((a, b) => Math.hypot(a.x - hit.x, a.z - hit.z) - Math.hypot(b.x - hit.x, b.z - hit.z)).slice(0, 7)) Object.assign(p, { mode: 'gather', then: { x: hit.x, z: hit.z }, gx: hit.x + rnd(-.09, .09), gz: hit.z + rnd(-.09, .09), wait: rnd(4, 6) });
      let q = null, low = .13; for (const p of plots) { const e = Math.hypot(p.x - hit.x, p.z - hit.z); if (!p.kind && !p.farm && e < low) { low = e; q = p; } }
      if (q && T.age) { q.flag = 1; budget = Math.max(budget, 1); once('ground', 'You pointed here, so they are building here.'); } else if (n) once('ground2', 'They have come to look at the dent.');
    }
    for (const t of trees) if (Math.hypot(t.x - hit.x, t.z - hit.z) < .2) t.wob = 1;
    return f.what;
  };
  function launch() { rocket.on = 'up'; rocket.v = 0; noises.launch(); scare(pad.x, pad.z, .3); say('Lift-off! They have gone to look for your hand.', 1); }

  // ---- Time --------------------------------------------------------------------------------------------------------
  function sim(dt) {
    T.clock += dt;
    const fast = dt * T.speed; T.t += fast; T.year = Math.floor(T.t * 6); T.day = (T.day + dt / 95) % 1;
    const age = STARTS.findLastIndex(s => T.t >= s);
    if (age > T.age) { T.age = age; dirty = true; paintAt = 0; noises.age(); say(['', 'Travellers arrive. They like your table.', 'A village! Somebody invented roofs.', 'The village is a town now, with a bell tower.', 'Electricity. Cars. Traffic.', 'The future arrives, mostly glass.'][age], 1); chatAt = T.clock + 13; }
    budget = Math.min(6, budget + PACE[T.age] * fast); while (budget >= 1) { budget--; build(); }
    if (T.clock > chatAt && T.age) { chatAt = T.clock + rnd(16, 24); const list = CHAT[T.age].filter(c => !told[c]); if (list.length) { const c = pick(list); told[c] = 1; say(c); } }

    const wish = T.age < 1 ? null : T.age > 1 && T.pokes >= 3 ? (T.pokes >= 30 && T.age > 3 ? 'handC' : T.pokes >= 12 && T.age > 2 ? 'handB' : 'handA') : T.age > 2 ? 'fountain' : T.age > 1 ? 'well' : 'fire';
    if (wish && wish !== heart.kind && !heart.next) { become(heart, wish, 1); if (wish === 'handA') say('They have built a statue of your hand. This could become a religion.', 1); if (wish === 'handC') say('The statue is gold now. You may have gone too far.', 1); }
    if (T.age > 4 && !pad.kind) { become(pad, 'pad', 5); launchAt = T.clock + 14; }
    if (pad.kind && pad.s > .9 && !rocket) rocket = { on: 'pad', y: 0, s: 0, v: 0 };
    if (rocket) {
      if (rocket.on === 'pad') { rocket.s = Math.min(1, rocket.s + dt); if (T.clock > launchAt) launch(); }
      else if (rocket.on === 'up') { rocket.v += dt * .22; rocket.y += rocket.v * dt; for (let i = 0; i < 2; i++) bit(pad.x + rnd(-.008, .008), pad.y + .01 + rocket.y, pad.z + rnd(-.008, .008), { vx: rnd(-.05, .05), vy: -.2, vz: rnd(-.05, .05), size: .011, grow: .025, life: 1.1, color: i ? '#ffb347' : '#e9e4dc', bright: i }); if (rocket.y > 3) { rocket = null; launchAt = T.clock + 45; pad.vs = 0; } }
    }

    let pop = 0;
    for (const q of all) {
      if (q.rest > 0 && (q.rest -= dt) <= 0) { const l = Math.min(q.cap, Math.max(1, T.age)); become(q, choose(q, l), l); }
      if (!q.kind) continue;
      if (q.fall) { q.fall += (q.fall * 6 + .4) * dt; if (q.fall > 1.45) { dust(q.x + q.fx * .06, q.y, q.z + q.fz * .06, 20, .1); q.kind = null; q.fall = 0; q.level = 0; q.s = 0; q.rest = 4; dirty = true; } continue; }
      if (q.next) q.goal = 0; else q.goal = Math.min(1, q.goal + dt / .9);
      q.vs += ((q.goal - q.s) * 170 - q.vs * 13) * dt; q.s = Math.max(.01, q.s + q.vs * dt);
      q.vx += (-q.lx * 210 - q.vx * 7) * dt; q.vz += (-q.lz * 210 - q.vz * 7) * dt; q.lx += q.vx * dt; q.lz += q.vz * dt;
      if (q.next && q.s < .08) swap(q);
      pop += (HOMES[q.kind] ?? 0) * Math.min(1, q.s); if (q.kind === 'mill') q.spin += dt * 1.6;
      if (q.kind === 'works' && chance(dt * 3)) { const a = q.turn; bit(q.x + Math.cos(a) * .03 - Math.sin(a) * .018, q.y + .135, q.z - Math.sin(a) * .03 - Math.cos(a) * .018, { vx: .025, vy: .05, size: .006, grow: .009, life: 2.4, color: '#cfc8c2' }); }
      if (q.kind === 'fire' && chance(dt * 9)) bit(rnd(-.006, .006), q.y + .02, rnd(-.006, .006), { vy: .09, size: .004, life: .6, color: '#ff9d3c', bright: 1 });
      if (q.kind === 'fountain' && chance(dt * 26)) { const a = rnd(0, TAU); bit(0, q.y + .05, 0, { vx: Math.sin(a) * .06, vy: .16, vz: Math.cos(a) * .06, g: .75, size: .0032, life: .5, color: '#d9f7f8' }); }
      if (q.kind.startsWith('cot') && chance(dt * .25)) bit(q.x, q.y + .075, q.z, { vx: .012, vy: .035, size: .004, grow: .005, life: 2, color: '#f0ebe2' });
    }
    T.pop = Math.round(pop);
    const want = Math.min(CROWD[T.age], T.pop); if (T.people.length < want && chance(dt * 6)) newcomer();

    if (erupt) { erupt = Math.max(0, erupt - dt); for (let i = 0; i < 3; i++) { const a = rnd(0, TAU), s = rnd(.05, .32); bit(HILL.x, BASE + HILL.h * .86, HILL.z, { vx: Math.sin(a) * s, vy: rnd(.5, .95), vz: Math.cos(a) * s, g: 1.3, size: rnd(.006, .016), life: 1.6, color: pick(['#ff6a2b', '#ffb03a', '#ff3d2e']), bright: 1 }); } if (chance(dt * 14)) bit(HILL.x, BASE + HILL.h, HILL.z, { vx: .03, vy: .16, size: .025, grow: .03, life: 2.6, color: '#7d7480' }); }
    for (const c of clouds) { c.a += dt * .035; c.sq = Math.max(0, (c.sq ?? 0) - dt * 1.4); if (c.rain > 0) { c.rain -= dt; const x = Math.sin(c.a) * c.r, z = Math.cos(c.a) * c.r; for (let i = 0; i < 2; i++) { const bx = x + rnd(-.09, .09) * c.s, bz = z + rnd(-.06, .06) * c.s; bit(bx, c.y - .03, bz, { vy: -.7, size: .003, life: (c.y - .03 - Math.max(WATER, height(bx, bz))) / .7, color: '#a8dcee', long: 4 }); } } }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; if ((b.age += dt) > b.life) { bits[i] = bits.at(-1); bits.pop(); continue; } b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.size += b.grow * dt; }
    if (T.age > 3 && cars.length < (T.age > 4 ? 24 : 15) && chance(dt)) cars.push({ ring: chance(.45) ? 1 : 2, a: rnd(0, TAU), d: chance(.5) ? 1 : -1, sp: rnd(.08, .14), lift: 0, fly: chance(.45), color: new THREE.Color(pick(['#e4574a', '#f6efe2', '#f0b93a', '#3f8f8a', '#5a6fb0'])) });
    for (const c of cars) { c.a += c.d * c.sp / RINGS[c.ring] * dt; c.lift += ((T.age > 4 && c.fly ? 1 : 0) - c.lift) * dt * .7; }
    for (const t of trees) { const gone = t.near && t.near.kind ? 0 : 1; t.s += (gone - t.s) * Math.min(1, dt * 5); t.wob = Math.max(0, t.wob - dt * .8); }
    for (const b of boats) { b.t += b.d * dt * .035; if (b.t > .84 || b.t < .1) b.d *= -1; b.t = Math.min(.84, Math.max(.1, b.t)); b.s += ((T.age > 1 ? 1 : 0) - b.s) * dt * 2; b.hop = Math.max(0, b.hop - dt * .7); const f = b.t * (river.length - 1), k = f | 0, u = f - k, A = river[k], B = river[Math.min(k + 1, river.length - 1)]; b.x = A[0] + (B[0] - A[0]) * u; b.z = A[1] + (B[1] - A[1]) * u; const want = Math.atan2(B[0] - A[0], B[1] - A[1]) + (b.d < 0 ? Math.PI : 0); b.turn = b.turn === undefined ? want : b.turn + Math.atan2(Math.sin(want - b.turn), Math.cos(want - b.turn)) * dt * 3; }
    if (T.clock > noiseAt) { noiseAt = T.clock + rnd(1.5, 5); T.light > .5 ? noises.bird() : noises.cricket(); }
    if (T.clock > bellAt) { bellAt = T.clock + 40; if (plots.some(q => q.kind === 'bell')) noises.bell(); }
    ringT += dt;
  }

  // ---- Drawing -----------------------------------------------------------------------------------------------------
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), axis = new THREE.Vector3(), lean = new THREE.Quaternion(), C = new THREE.Color();
  const put = (k, x, y, z, turn = 0, s = 1, sy = s, color, sz = s) => { crowds[k].add(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, turn, 0)), S.set(s, sy, sz)), color); };
  function draw() {
    for (const k in crowds) crowds[k].begin();
    for (const q of all) if (q.kind) {
      const lx = q.fall ? q.fx * q.fall : q.lx, lz = q.fall ? q.fz * q.fall : q.lz, a = Math.min(1.5, Math.hypot(lx, lz)), w = q.big * Math.max(.05, 1 + (1 - q.s) * (q.goal > .98 ? .55 : -.3));
      Q.setFromEuler(E.set(0, q.turn, 0)); if (a > .001) Q.premultiply(lean.setFromAxisAngle(axis.set(lz, 0, -lx).normalize(), a));
      crowds[q.kind].add(M.compose(P.set(q.x, q.y, q.z), Q, S.set(w, Math.max(.01, q.s) * q.big, w)));
      if (q.kind === 'mill') { E.set(0, q.turn, q.spin, 'YXZ'); Q.setFromEuler(E); E.order = 'XYZ'; crowds.blades.add(M.compose(P.set(q.x + Math.sin(q.turn) * .031, q.y + .082 * q.s, q.z + Math.cos(q.turn) * .031), Q, S.setScalar(Math.max(.01, q.s)))); }
    }
    for (const t of trees) if (t.s > .03) { Q.setFromEuler(E.set(Math.sin(T.clock * 22) * .22 * t.wob + Math.sin(T.clock * 1.3 + t.turn) * .02, t.turn, 0)); crowds[t.pine ? 'pine' : 'tree'].add(M.compose(P.set(t.x, t.y, t.z), Q, S.setScalar(t.s * t.big))); }
    if (T.age > 1) for (const b of bridges) if (b.ring < rings()) put('bridge', b.x, BASE - .006, b.z, b.turn, 1, 1, null, b.len);
    if (T.age > 2) for (const t of tunnels) put('tunnel', t.x, BASE - .002, t.z, t.turn);
    if (T.age > 3) for (const l of lamps) put('lampA', l.x, l.y, l.z);
    for (const b of boats) if (b.s > .05 && b.x !== undefined) put('boat', b.x, WATER - .001 + Math.sin(T.clock * 2 + b.d) * .001 + Math.abs(Math.sin(b.hop * 12)) * .03 * b.hop, b.z, b.turn, b.s);
    for (const c of cars) { bend(RINGS[c.ring] - c.d * .009, c.a, at); const x = at.x, z = at.z; bend(RINGS[c.ring] - c.d * .009, c.a + c.d * .02, at); put('car', x, roadY(x, z) + smooth(0, 1, c.lift) * (c.ring === 1 ? .27 : .2 + (toHill(x, z) < HILL.r * 1.2 ? .2 : 0)), z, Math.atan2(at.x - x, at.z - z), 1, 1, c.color); }
    for (const c of clouds) put('cloud', Math.sin(c.a) * c.r, c.y, Math.cos(c.a) * c.r, c.a, c.s * (1 + c.sq * .25), c.s * (1 - c.sq * .4), C.setScalar((c.rain > 0 ? .72 : 1)));
    if (rocket) put('rocket', pad.x, pad.y + .008 + rocket.y, pad.z, 0, Math.max(.01, rocket.s));
    for (const p of T.people) {
      Q.setFromEuler(E.set(p.mode === 'flee' ? .25 : 0, p.face, 0)); M.compose(P.set(p.x, p.y, p.z), Q, S.setScalar(p.big));
      crowds.body.add(M, p.shirt); crowds.head.add(M, p.skin); if (p.chute && p.vy < .1) crowds.chute.add(M, p.shirt);
      if (p.up > .1) { const w = 1 + Math.sin(T.clock * 16 + p.seed) * .18; crowds.arms.add(M.compose(P, Q, S.set(p.big * w, p.big * p.up, p.big)), p.skin); }
    }
    for (const b of bits) { const f = b.age / b.life, s = b.size * (f < .12 ? f / .12 : 1 - smooth(.55, 1, f)); if (s > 1e-4) put('puff', b.x, b.y, b.z, 0, s, s * (b.long ?? 1), C.set(b.color).multiplyScalar(b.bright ? 1 : .22 + .78 * T.light)); }
    for (const k in crowds) crowds[k].end();
    ring.visible = ringT < .5; if (ring.visible) { ring.scale.setScalar(.02 + ringT * .3); ring.material.opacity = 1 - ringT * 2; }
    if (dirty && T.clock > paintAt) { dirty = false; paintAt = T.clock + 1; land.paint(T.age, plots, T.age > 0); }
    land.uni.uTime.value = T.clock; land.uni.uLight.value = .25 + .75 * T.light;
  }
  T.step = (dt, eye) => { let n = Math.ceil(dt / .017); for (let i = 0; i < n; i++) sim(dt / n); if (T.t > STARTS[1]) for (const p of T.people) person(p, dt, eye); draw(); };
  // For tests: let years go by without drawing them
  T.skip = seconds => { for (let i = 0; i < seconds * 30; i++) { sim(1 / 30); if (i % 3 === 0) for (const p of T.people) person(p, .1); } paintAt = 0; };
  T.whereIs = what => what === 'building' ? all.find(q => q.kind && q.s > .9 && !q.kind.startsWith('field') && !q.heart) : what === 'person' ? T.people.find(p => p.mode === 'road') : null;
  T.state = () => ({ erupt, rocket: rocket?.on, bits: bits.length, cars: cars.length, trees: trees.length });
  return T;
}
