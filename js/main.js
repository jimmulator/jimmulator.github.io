// Dead Air: sit down, turn the dial, pick something to fall into.
import { PHONE } from './phone.js'; // first, so that it is ready before anything makes a sound
import { m4, quat, clamp, lerp, mod, smooth, TAU } from './math.js';
import { Renderer } from './render.js';
import { paintAll } from './tex.js';
import { buildRoom, EYE, SEAT, SCREEN, DIAL, DOOR, WATCH } from './room.js';
import { CHANNELS } from './channels.js';
import { Screen, film, quilt, GREEN, INK, DIM, HOT } from './pictures.js';
import { Sound } from './sound.js';
import { Traces } from './traces.js';
import { QUEST, SEND, check, why } from './gate.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), cv = $('c'), N = CHANNELS.length, snd = new Sound();
const keep = { get: () => { try { return +localStorage.deadairChannel || 0; } catch { return 0; } }, put: n => { try { localStorage.deadairChannel = n; } catch {} } };
let R, gl, G, xrS = null, layer = null, ref = null, base = null, here = false, clock = 0, last = 0, frame = 0, loop = 0;
const S = { ch: clamp(keep.get(), 0, N - 1), turn: 0, spin: 0, noise: 1, on: 0, roll: 0, light: [0, 0, 0], since: 0, flips: 0, busy: null, say: '', err: 0, fade: 1, fadeTo: 1, hold: null, aim: null, press: 0, idle: 0, head: null, zoom: 0 };
S.turn = S.spin = S.ch;
const osd = new Screen(), pics = {}, open = new Map(); let osdT, picT, picKey = '', osdKey = '';
const M = Array.from({ length: 80 }, () => m4.create()); let mi = 0; const mat = (Q, p, s) => m4.fromQP(M[mi++ % 80], Q, p, s), ID = [0, 0, 0, 1], bright = { uAmb: [1, 1, 1], uGnd: [1, 1, 1], uSunC: [0, 0, 0], uBeam: [0, 0, 0] };
const ch = () => CHANNELS[S.ch];

function load() {
  R = new Renderer(cv); gl = R.gl; R.textures(paintAll()); const r = buildRoom(), up = o => { const g = {}; for (const k in o) { const u = R.upload(o[k]); if (u) g[k] = u; } return g; }; G = { room: up(r.room), far: up(r.far), moon: up(r.moon), lamps: r.lamps }; for (const k in r.parts) G[k] = up(r.parts[k]); G.traces = new Traces(up); G.traces.visit();
  pics.letter = new Screen(); quilt(pics.letter); pics.reel = new Screen(160, 120); pics.reel.clear('#000'); for (const c of CHANNELS) if (c.film) film(c.film).then(f => { pics[c.id] = f; picKey = ''; }).catch(console.error);
}

// --- what is on -------------------------------------------------------------------
const verb = () => S.device === 'xr' ? 'TRIGGER' : S.device === 'hands' ? 'PINCH' : S.device === 'pad' ? 'A' : S.device === 'key' ? 'ENTER' : PHONE ? 'TAP HERE' : 'CLICK HERE', dialHint = () => S.device === 'xr' ? 'THUMBSTICK: CHANGE CHANNEL' : S.device === 'hands' ? 'PINCH AT THE DIAL: NEXT CHANNEL' : S.device === 'pad' ? 'D-PAD: CHANGE CHANNEL' : S.device === 'key' ? 'ARROWS: CHANGE CHANNEL' : PHONE ? 'SWIPE: CHANGE CHANNEL' : 'CLICK THE DIAL: CHANGE CHANNEL';
function television() {
  const c = ch(), tv = { osd: null, pic: null, res: [320, 240], flip: false, noise: S.noise, on: S.on, roll: S.roll, dim: 1 }; let light = [.3, .32, .36], pic = pics[c.id], key = c.id;
  if (c.film && pic?.at) { const i = Math.floor(clock * pic.fps) % pic.total, a = pic.at(i); key += i; light = a.light.map(v => v * 1.15); if (key !== picKey) { pic.draw(pics.reel, i); picT = R.canvasTex(pics.reel.cv, picT); } tv.res = [160, 120]; if (i % pic.n === 0) tv.noise = Math.max(tv.noise, .5); }
  else if (c.id === 'letter') { if (key !== picKey) picT = R.canvasTex(pic.cv, picT); light = [.22, .22, .42]; tv.noise = Math.max(tv.noise, .10 + .05 * Math.sin(clock * .7)); tv.dim = .82; }
  else if (c.id === 'watch') { light = [.16, .22, .17]; key = ''; tv.noise = Math.max(tv.noise, .13); }
  else { if (!picT) picT = R.canvasTex(pics.reel.cv); tv.noise = Math.max(tv.noise, .97 - .22 * smooth(.6, 1, Math.sin(clock * .43))); key = ''; }
  picKey = key; tv.pic = picT; if (c.id === 'watch' && G.eye) { tv.pic = G.eye.tex; tv.res = [G.eye.w, G.eye.h]; tv.flip = true; }
  const fl = .30 + .12 * Math.sin(clock * 47) * Math.sin(clock * 31); light = light.map((v, i) => lerp(v, fl * [.92, .97, 1.05][i], clamp(tv.noise, 0, 1)) * S.on); S.light = S.light.map((v, i) => v + (light[i] - v) * .5);
  write(c, tv); tv.osd = osdT; return tv;
}
function write(c) {
  const t = S.since, big = t < 2.2, blink = clock % 1.1 < .75, dots = '.'.repeat(1 + Math.floor(clock * 2) % 3), key = [c.id, S.busy, S.say, S.err > 0, big, blink, dots, S.device, !!open.get(c.id), S.flips > 2, Math.floor(clock % 60)].join(); if (key === osdKey) return; osdKey = key; const s = osd; s.clear();
  s.t(S.ch + 1, 298, 14, GREEN, big ? 4 : 2, 2);
  if (S.busy) { s.rect(60, 96, 200, 50, '#0c0812'); s.t('TUNING IN' + dots, 82, 104, INK, 2); s.t(S.say || c.name, 160, 130, HOT, 1, 1); }
  else if (S.err > 0) { s.rect(60, 96, 200, 50, '#0c0812'); s.t('NO SIGNAL', 160, 104, HOT, 2, 1); s.t(S.say.slice(0, 32), 160, 130, INK, 1, 1); }
  else if (c.game) { s.rect(0, 174, 320, 66, '#0c0812'); s.t(c.name, 160, 181, INK, 2, 1); s.t(c.line, 160, 200, HOT, 1, 1); if (blink) s.t(verb() + (open.get(c.id) ? ': GO BACK IN' : ': PLAY'), 160, 214, GREEN, 2, 1); }
  else if (c.id === 'letter') { s.t(c.name, 22, 20, INK, 3); s.t('EVERYONE IS ASLEEP', 24, 46, DIM, 1); s.rect(0, 206, 320, 34, '#0c0812'); s.t('NOT ON AIR YET', 160, 212, HOT, 1, 1); }
  else if (c.id === 'watch') { const d = Math.floor(clock); s.t('CAM 1', 24, 212, GREEN); s.t('2:47:' + String(d % 60).padStart(2, '0') + ' AM', 296, 212, GREEN, 1, 2); if (blink) s.rect(24, 18, 8, 8, '#e03828'); s.t('REC', 38, 18, INK); }
  else if (t > 2.5) { s.rect(48, 106, 224, 26, '#0c0812'); s.t('NOTHING HERE YET', 160, 112, INK, 2, 1); };
  if (!S.busy && S.err <= 0 && S.flips < 3 && !(c.id === 'watch' && t > 4) && blink && c.id !== 'empty') s.t(dialHint(), 160, c.game ? 164 : c.id === 'letter' ? 224 : 40, INK, 1, 1);
  osdT = R.canvasTex(s.cv, osdT);
}

// --- what you do -------------------------------------------------------------------
function turn(d) { if (S.busy || !d) return; S.ch = mod(S.ch + d, N); S.turn = S.ch; S.noise = 1.6; S.since = 0; S.flips++; S.err = 0; S.press = .12; keep.put(S.ch); snd.clunk(); snd.show(ch()); buzz(.6, 35); }
function pick() {
  if (S.busy || S.on < .9) return; S.press = .15; snd.press(); buzz(.3, 25); const c = ch(); S.flips = Math.max(S.flips, 1);
  if (c.game) return play(c); S.noise = 1.1; if (c.id === 'watch') S.since = Math.max(S.since, 5);
}
// A thing one of the games left in the room: it answers, and the set finds its channel.
const at = r => { const t = r && !glassAt(...r) && G.traces.find(...r, look()); t ? touch(t) : pick(); };
function touch(t) { if (S.busy || !t) return; t.k = 1; snd.chime(); buzz(.4, 40); const n = CHANNELS.findIndex(c => c.id === t.ch); if (n >= 0 && n !== S.ch) turn(n - S.ch); }
// Hands the canvas and the running VR session to a game, in this same page, so the headset never drops out of VR.
async function play(c) {
  S.busy = S.went = c.id; S.say = ''; S.noise = 1.1; let root = S.root?.[c.id]; if (!root) { root = document.createElement('div'); root.className = 'game'; root.hidden = true; document.body.append(root); (S.root ||= {})[c.id] = root; }
  const host = open.get(c.id)?.host || {
    canvas: cv, root, get session() { return xrS; }, set session(s) { hold(s); }, say: t => { S.say = String(t).toUpperCase(); },
    // The game is ready to draw. Fades the room out, then stops drawing it.
    take: () => new Promise(done => { S.fadeTo = 0; S.hold = () => { here = false; cancelAnimationFrame(loop); snd.hush(); S.busy = null; root.hidden = false; document.body.classList.add('playing'); done(); }; }),
    home: () => { root.hidden = true; document.body.classList.remove('playing'); arrive(); },
  };
  try { await new Promise(r => setTimeout(r, 700)); const was = open.get(c.id); if (was) return await was.game.resume(); const m = await import(c.game); open.set(c.id, { host, game: await m.open(host) || {} }); }
  catch (e) { console.error(e); open.delete(c.id); S.hold = null; S.busy = null; S.say = e.message || String(e); S.err = 6; S.fadeTo = 1; if (!here) { root.hidden = true; document.body.classList.remove('playing'); arrive(true); } }
}
// Back in the chair.
function arrive(failed) { here = true; document.documentElement.classList.remove('handheld'); if (!failed) G.traces.visit(S.went); S.busy = null; S.hold = null; S.fade = 0; S.fadeTo = 1; S.on = failed ? 1 : 0; S.noise = 1.4; S.since = 0; if (!failed) S.err = 0; picKey = osdKey = ''; last = 0; base = null; past = {}; S.device = xrS ? 'xr' : S.device; snd.wake(); snd.show(ch()); if (!failed) snd.thump(); document.body.classList.toggle('in', !!xrS); if (xrS) { xrS.updateRenderState({ baseLayer: layer = makeLayer(xrS), depthNear: .05, depthFar: 1000 }); xrS.requestAnimationFrame(xrFrame); } else flatOn(); }

const key = {}; addEventListener('keydown', e => { if (!here || e.repeat) return; const k = e.code, d = /ArrowRight|ArrowUp|KeyD|KeyW/.test(k) ? 1 : /ArrowLeft|ArrowDown|KeyA|KeyS/.test(k) ? -1 : 0; if (/^F\d|Meta|Control|Alt|Tab/.test(k)) return; S.device = 'key'; if (d) { e.preventDefault(); turn(d); } else if ((/Enter|Space/.test(k)) && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { e.preventDefault(); pick(); } else if (/Digit[1-9]/.test(k) && +k[5] <= N) turn(+k[5] - 1 - S.ch); });
const mouse = { x: 0, y: 0, look: [0, 0], drag: null }; const onRay = (o, d, C, w, h) => { const t = (C[2] - o[2]) / d[2]; if (!(t > 0)) return false; return Math.abs(o[0] + d[0] * t - C[0]) < w && Math.abs(o[1] + d[1] * t - C[1]) < h; }, dialAt = (o, d) => onRay(o, d, DIAL.c, .15, .16), glassAt = (o, d) => onRay(o, d, SCREEN.c, SCREEN.w + .06, SCREEN.h + .06);
const cast = e => { const r = cv.getBoundingClientRect(), v = S.cam; if (!v) return null; const x = ((e.clientX - r.left) / r.width * 2 - 1) / v.proj[0], y = (1 - (e.clientY - r.top) / r.height * 2) / v.proj[5], w = v.world; return [v.pos, [0, 1, 2].map(i => w[i] * x + w[4 + i] * y - w[8 + i])]; };
cv.addEventListener('pointermove', e => { if (!here) return; mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; const D = mouse.drag; if (D && D.id === e.pointerId) { const dx = e.clientX - D.x, dy = e.clientY - D.y; if (Math.hypot(dx, dy) > 8) D.moved = true; if (D.moved && !D.set) mouse.look = [D.at[0] + dx / innerHeight * 1.7, clamp(D.at[1] + dy / innerHeight * 1.4, -.9, 1.3)]; } const a = mouse.at = cast(e); cv.style.cursor = a && (dialAt(...a) || glassAt(...a) && ch().game || G.traces.find(...a, look())) ? 'pointer' : 'grab'; });
cv.addEventListener('pointerdown', e => { if (!here) return; S.device = 'ray'; mouse.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: [...mouse.look], moved: false, set: PHONE && (a => !!a && (glassAt(...a) || dialAt(...a)))(cast(e)) }; try { cv.setPointerCapture(e.pointerId); } catch {} });
cv.addEventListener('pointerup', e => { const D = mouse.drag; mouse.drag = null; if (here && D?.set && D.moved && !xrS) { const dx = e.clientX - D.x; if (Math.abs(dx) > 28) turn(dx < 0 ? 1 : -1); return; } /* on glass, a swipe across the set changes channel */ if (!here || !D || D.moved || xrS) return; const a = cast(e); if (a && dialAt(...a)) turn(1); else if (a && glassAt(...a)) pick(); else if (a) touch(G.traces.find(...a, look())); }); cv.addEventListener('pointercancel', () => mouse.drag = null);
let wheelT = 0; cv.addEventListener('wheel', e => { if (!here) return; e.preventDefault(); if (Math.abs(e.deltaY) > 8 && e.timeStamp - wheelT > 220) { wheelT = e.timeStamp; turn(Math.sign(e.deltaY)); } }, { passive: false });
let past = {}; const edge = (k, v) => { const p = past[k]; past[k] = v; return v && p === false; }; // a button already down when you arrive does not count
function pads(list) { for (const [n, g, xr] of list) { if (!g) continue; const b = i => (g.buttons[i]?.value || 0) > .6 || !!g.buttons[i]?.pressed, a = g.axes, x = xr ? a[2] ?? a[0] ?? 0 : a[0] ?? 0, y = xr ? a[3] ?? a[1] ?? 0 : 0, r = Math.abs(x) >= Math.abs(y) ? x : -y; const d = edge(n + '+', r > .6 || !xr && (b(15) || b(12) || b(5))) ? 1 : edge(n + '-', r < -.6 || !xr && (b(14) || b(13) || b(4))) ? -1 : 0; const ok = edge(n + 'ok', xr ? b(0) || b(4) : b(0)); if (d || ok) { if (!xr) S.device = 'pad'; else S.hand = n; } if (d) turn(d); if (ok) { if (xr && b(0) && S.rays?.[n] && dialAt(...S.rays[n])) turn(1); else at(S.rays?.[n]); } if (xr && edge(n + 'c', b(3))) base = null; } }
function buzz(k, ms) { if (xrS) for (const s of xrS.inputSources) if (s.handedness === S.hand) s.gamepad?.hapticActuators?.[0]?.pulse?.(k, ms); }

// --- a frame -------------------------------------------------------------------------
function tick(t) {
  const dt = last ? clamp((t - last) / 1000, .001, .1) : 1 / 72; last = t; S.dt = dt; clock += dt; frame++; S.since += dt; S.err -= dt; S.press -= dt; S.on = Math.min(1, S.on + dt * 1.7); S.noise = Math.max(S.busy ? .8 : 0, S.noise - dt * 2.6); S.roll = S.busy ? mod(S.roll + dt * .7, 1) : S.roll > .001 ? mod(Math.max(0, S.roll - dt * 1.6), 1) : 0;
  S.spin += (S.turn - S.spin) * Math.min(1, dt * 18); const f = S.fadeTo - S.fade; S.fade += clamp(f, -dt * 3, dt * 2); S.zoom += ((S.busy ? 1 : 0) - S.zoom) * Math.min(1, dt * 1.6); snd.fuzz(clamp(S.noise, 0, 1) * .8 + (ch().id === 'empty' ? .3 : ch().id === 'watch' ? .05 : 0)); if (S.fade <= .001 && S.fadeTo === 0 && S.hold) { const h = S.hold; S.hold = null; S.fade = 0; h(); return false; } return true;
}
// What the things in the room need to know about you.
const look = cam => ({ t: clock, cam: !!cam, xr: !!xrS, head: S.head || { p: EYE, q: ID } });
// `cam`: seen by the camera in the corner, which does not always agree with you about what is in the room.
function scene(cam) {
  mi = cam ? 40 : 0; const L = S.light, sum = L[0] + L[1] + L[2], t = clock, k = cam ? S.since : 0, d = [], put = (g, m, o) => d.push({ g, m, ...o }), glow = 3.4, sw = S.spin * TAU / 12;
  put(G.dial, mat(quat.axis(0, 0, 1, sw), DIAL.c)); put(G.glass, mat(ID, SCREEN.c), { hole: 1, snap: 0, affine: 0, tint: L.map(v => v * .75), env: bright }); const took = G.traces.place(look(cam), (g, m, o) => put(g, m, o)); if (t % 1.6 < 1 && !took.clock) put(G.clock, mat(ID, [0, 0, 0]), { snap: 0, affine: 0 }); put(S.busy ? G.on : G.off, mat(ID, [0, 0, 0]));
  const ajar = cam ? smooth(6, 10, k) * 1.25 : 0; put(G.door, mat(quat.axis(0, 1, 0, -ajar), [DOOR.x - DOOR.w / 2, 0, DOOR.z]), {}); // hinged on the left, opens towards you
  const pace = (t % 47) / 47, stand = smooth(.35, .42, pace) - smooth(.8, .87, pace); if (!cam && stand > 0) put(G.feet, mat(ID, [DOOR.x + (1 - stand) * (pace > .6 ? .6 : -.6), 0, DOOR.z + .012]), { snap: 0 });
  if (!took.snow) put(G.rain, mat(ID, [0, (t * 2.1) % .9, 0])); // upwards
  if (cam) { put(G.sitter, mat(ID, [0, 0, 0])); const h = S.head || { p: EYE, q: ID }; put(G.head, mat(h.q, [clamp(h.p[0], -.5, .5), clamp(h.p[1], .8, 1.5), clamp(h.p[2], -.5, .3) + .06])); if (k > 11) { const s = smooth(11, 12, k), far = k < 19; const p = far ? [DOOR.x, 0, DOOR.z + .12] : k < 27 ? [1.35, 0, -1.2] : [.78, 0, .5]; if (!(k > 18.6 && k < 19.1 || k > 26.6 && k < 27.1)) put(G.visitor, mat(quat.axis(0, 1, 0, Math.atan2(WATCH.p[0] - p[0], WATCH.p[2] - p[2])), p, s), { snap: 0 }); } }
  else if (S.hands) for (const h of S.hands) { const held = h.side === (S.hand || 'right'); put(G[h.side + 'Hand'] || G.rightHand, mat(h.q, h.p), { snap: 0, affine: 0 }); if (held) { put(G.remote, mat(h.q, h.p), { snap: 0, affine: 0 }); if (S.press > 0) put(G.spark, mat(h.q, h.p), { snap: 0, env: bright }); } }
  for (const [i, p] of G.lamps.entries()) if ((t + i * .37) % 2.4 < 1.1) put(G.lamp, mat(ID, p), { tint: [1, .12, .08], snap: 0, env: bright });
  put(G.halo, mat(ID, [SCREEN.c[0], SCREEN.c[1], SCREEN.c[2] + .06]), { tint: L.map(v => v * .16), snap: 0, env: bright }); put(G.far, null, { snap: 0, affine: 0, env: bright }); if (!took.moon) put(G.moon, null, { snap: 0, affine: 0 });
  // By eye: moonlight, plus what the picture throws back off the walls. The corner camera sees in the dark.
  const am = cam ? [.40, .47, .40] : [.15, .155, .225], bounce = cam ? .1 : .30; return { env: { sun: [.42, .72, -.55], sunC: cam ? [.2, .24, .2] : [.15, .18, .28], amb: am.map((v, i) => v + bounce * L[i]), gnd: am.map((v, i) => v * .6 + bounce * .8 * L[i]), fog: [.02, .022, .045], fogS: [.05, .06, .11], fogR: [60, 1500], lamp: [1.0, .52, .2], zen: [.010, .012, .035], mid: [.022, .026, .062], glow: 1, halo: 1 }, time: t, chunks: [G.room], dyn: d, head: { p: [SCREEN.c[0], SCREEN.c[1], SCREEN.c[2] - .12], d: [0, 0, 1], c: L.map(v => v * glow * (1 + .3 * (1 - Math.min(1, sum)))) } };
}
const screenM = () => { const S_ = SCREEN, m = m4.fromQP(m4.create(), ID, S_.c); m[0] *= S_.w; m[5] *= S_.h; return m; }, SM = screenM();
const seen = v => m4.mul(m4.create(), m4.mul(m4.create(), v.proj, m4.invRigid(m4.create(), v.world)), SM);
// Channel 4 is this room, now, with this television in it, showing channel 4.
function watcher(tv) {
  const n = 3 + (frame >> 1 & 1), w = m4.create(), P = m4.persp(m4.create(), 1.02, 4 / 3, .1, 1000), v = { pos: WATCH.p, world: m4.fromQP(w, quat.look(WATCH.look.map((c, i) => c - WATCH.p[i]), [0, 1, 0]), WATCH.p), proj: P }, T = R.draw(n, v, m4.invRigid(m4.create(), w), scene(true), 120 / Math.tan(.51)); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb); R.screen({ ...tv, noise: .1 }, seen(v), [0, 0, T.w, T.h], null, clock, SCREEN.bulge); return T;
}
function prepare() { G.traces.tick(look(), S.dt); let h = null; if (!S.busy) for (const r of xrS ? Object.values(S.rays || {}) : mouse.at ? [mouse.at] : []) if (!dialAt(...r) && !glassAt(...r)) h ||= G.traces.find(...r, look()); if (h && h !== G.traces.hover && xrS) buzz(.15, 12); G.traces.hover = h; const tv = television(); if (ch().id === 'watch' && frame & 1) { if (G.eye) G.eye = watcher(tv); else { const o = tv.pic; G.eye = watcher(tv); tv.pic = o; } } if (ch().id === 'watch' && G.eye) { tv.pic = G.eye.tex; tv.res = [G.eye.w, G.eye.h]; tv.flip = true; } return tv; }

function flatOn() { cancelAnimationFrame(loop); if (!q.has('hold')) loop = requestAnimationFrame(flat); }
function flat(t) { if (xrS || !here) return; loop = requestAnimationFrame(flat); pads([...(navigator.getGamepads?.() || [])].filter(g => g?.mapping === 'standard').map((g, i) => ['p' + i, g, false])); flatDraw(t); }
function flatDraw(t) {
  if (!tick(t)) return; const w = Math.round(cv.clientWidth * Math.min(devicePixelRatio, 2)), h = Math.round(cv.clientHeight * Math.min(devicePixelRatio, 2)); if (cv.width !== w || cv.height !== h) cv.width = w, cv.height = h;
  const asp = w / h, need = Math.tan(PHONE ? .33 : .42) / asp, fov = Math.max(PHONE ? .58 : .80,  2 * Math.atan(need)), z = smooth(0, 1, S.zoom), sway = [Math.sin(clock * .31) * .012, Math.sin(clock * .43) * .008]; if (!mouse.drag) mouse.look = mouse.look.map((v, i) => S.busy ? v * .9 : v); const yaw = mouse.look[0] + sway[0] - (S.device === 'ray' || S.device === undefined ? mouse.x * .035 : 0), pit = mouse.look[1] - .085 + sway[1], Q = quat.mul(quat.axis(0, 1, 0, yaw), quat.axis(1, 0, 0, pit)), p = [lerp(EYE[0] + .05, SCREEN.c[0], z), lerp(EYE[1], .92, z), lerp(EYE[2] + .12, -.62, z)];
  if (window.MENU?.eye) { p.splice(0, 3, ...MENU.eye.eye); Q.splice(0, 4, ...quat.look(MENU.eye.to.map((v, i) => v - p[i]), [0, 1, 0])); } // for tests: look from anywhere
  const world = m4.fromQP(m4.create(), Q, p), P = m4.persp(m4.create(), fov, asp, .05, 1000), v = { pos: p, world, proj: P }; S.cam = v; S.head = { p, q: Q }; S.hands = null; snd.hear(p, quat.rot(Q, [0, 0, -1]), quat.rot(Q, [0, 1, 0]));
  const tv = prepare(), T = R.draw(0, v, m4.invRigid(m4.create(), world), scene(false), 165 / Math.tan(fov / 2)); R.show(T, null, [0, 0, w, h], false, clock, S.fade); if (S.fade > .02) R.screen({ ...tv, dim: tv.dim * S.fade }, seen(v), [0, 0, w, h], T, clock, SCREEN.bulge);
}

function xrFrame(t, f) { if (!xrS || !here) return; xrS.requestAnimationFrame(xrFrame); try { xrDraw(t, f); } catch (e) { console.error(e); fault = e; xrS.end().catch(() => {}); } }
function xrDraw(t, f) {
  const pose = f.getViewerPose(ref); if (!pose) return; if (!tick(t)) return;
  if (!base) { const p = pose.transform.position, o = pose.transform.orientation, z = quat.rot([o.x, o.y, o.z, o.w], [0, 0, -1]), Q = quat.axis(0, 1, 0, -Math.atan2(-z[0], -z[2])), h = quat.rot(Q, [p.x, p.y, p.z]); base = { q: Q, m: m4.fromQP(m4.create(), Q, SEAT.map((v, i) => v - h[i])) }; } // wherever you are, you are in the chair
  const B = base, put = tr => { const p = tr.position, o = tr.orientation; return { p: m4.pt(B.m, [p.x, p.y, p.z]), q: quat.mul(B.q, [o.x, o.y, o.z, o.w]) }; }, list = []; S.hands = []; S.rays = {};
  for (const s of xrS.inputSources) { if (s.handedness === 'none' && s.targetRayMode !== 'tracked-pointer') continue; const ray = s.targetRaySpace && f.getPose(s.targetRaySpace, ref), grip = s.gripSpace && f.getPose(s.gripSpace, ref); if (ray) { const r = put(ray.transform), n = s.handedness; S.rays[n] = [r.p, quat.rot(r.q, [0, 0, -1])]; if (s.hand) S.device = 'hands'; else if (s.gamepad) { S.device = 'xr'; } S.hands.push({ side: n, p: grip ? put(grip.transform).p : r.p, q: r.q }); if (s.gamepad && !s.hand) list.push([n, s.gamepad, true]); } } pads(list); if (!xrS || !here) return;
  const vs = pose.views.map(v => { const w = m4.mul(m4.create(), B.m, v.transform.matrix); return { v, world: w, pos: [w[12], w[13], w[14]], proj: v.projectionMatrix }; }), cw = new Float32Array(vs[0].world); if (vs[1]) for (const i of [12, 13, 14]) cw[i] = (vs[0].world[i] + vs[1].world[i]) / 2; const cen = m4.invRigid(m4.create(), cw); S.head = put(pose.transform); snd.hear(S.head.p, quat.rot(S.head.q, [0, 0, -1]), quat.rot(S.head.q, [0, 1, 0]));
  const tv = prepare(), sc = scene(false), T = vs.map((v, i) => R.draw(i, v, cen, sc, 330)), fb = layer.framebuffer; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); vs.forEach((v, i) => { const p = layer.getViewport(v.v), vp = [p.x, p.y, p.width, p.height]; R.show(T[i], fb, vp, false, clock, S.fade); if (S.fade > .02) R.screen({ ...tv, dim: tv.dim * S.fade }, seen(v), vp, T[i], clock, SCREEN.bulge); });
}

// --- the way into VR ----------------------------------------------------------------
const tell = t => { const n = $('note'); n.textContent = t || ''; n.hidden = !t; }; let opening = false, fault = null;
function makeLayer(s) { let L; try { L = new XRWebGLLayer(s, gl, { antialias: false, depth: false, stencil: false, alpha: false, framebufferScaleFactor: 1 }); } catch (e) { console.warn(e); L = new XRWebGLLayer(s, gl); } try { if ('fixedFoveation' in L) L.fixedFoveation = .2; } catch {} return L; }
// Whoever starts a session, the menu or a game, it is noted here and forgotten when it ends.
function hold(s) { if (s === xrS) return; xrS = s; if (s) s.addEventListener('select', e => { if (!here || !e.inputSource.hand) return; const n = e.inputSource.handedness, r = S.rays?.[n]; S.device = 'hands'; S.hand = n; if (r && dialAt(...r)) turn(1); else at(r); }); if (s) s.addEventListener('end', () => { if (xrS !== s) return; xrS = null; layer = null; document.body.classList.remove('in'); if (here) { S.device = QUEST ? 'ray' : 'key'; S.hands = null; past = {}; last = 0; if (fault) tell('VR stopped because of a fault. ' + why(fault, true)); fault = null; flatOn(); } }); if (s && !ref) s.requestReferenceSpace('local').then(r => { ref = r; }); }
async function enter() {
  if (xrS) return xrS.end(); if (opening) return; opening = true; let s = null;
  try {
    if (!navigator.xr) throw Error(await check()); const asked = navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); tell('Starting VR. If the headset asks for permission, choose Allow.'); snd.start(); s = await asked; await gl.makeXRCompatible(); if (gl.isContextLost()) throw Error('the graphics were reset');
    layer = makeLayer(s); ref = await s.requestReferenceSpace('local'); ref.addEventListener?.('reset', () => base = null); s.addEventListener('visibilitychange', () => { if (!here) return; last = 0; if (s.visibilityState === 'hidden') snd.cx?.suspend(); else snd.cx?.resume(); });
    s.updateRenderState({ baseLayer: layer, depthNear: .05, depthFar: 1000 }); base = null; last = 0; past = {}; S.device = 'xr'; S.zoom = 0; hold(s); tell(''); document.body.classList.add('in'); s.requestAnimationFrame(xrFrame);
  } catch (e) { console.error(e); if (s) await s.end().catch(() => {}); tell(navigator.xr ? why(e, !!s) : e.message); } finally { opening = false; }
}
// Opened from the icon in the Quest library, or by a link followed in VR: the headset hands this page a session, so take it without waiting for a press.
let granted = false; navigator.xr?.addEventListener?.('sessiongranted', () => { granted = true; if (window.READY && !xrS && here) enter(); });
async function launch() { for (let n = 0; n < 4 && !xrS; n++) { await enter(); if (!xrS) await new Promise(r => setTimeout(r, 700)); } if (!xrS) tell('Press Enter VR to start.'); }

(async () => {
  await new Promise(r => setTimeout(r, 30)); try { load(); } catch (e) { $('say').textContent = 'COULD NOT START: ' + e.message; console.error(e); return; }
  $('load').remove(); $('ui').hidden = false; here = true; S.device = QUEST || matchMedia('(pointer: coarse)').matches ? 'ray' : 'key'; cv.addEventListener('webglcontextlost', () => tell('The headset reset the graphics. Reload this page to carry on.'));
  $('vr').onclick = enter; const door = async first => { const bad = await check(), show = !bad || QUEST; if (xrS) return; $('vr').hidden = !show; $('send').hidden = show || PHONE; $('send').href = SEND; if (bad && QUEST) tell(bad); else if (!opening) tell(''); }; door(true); navigator.xr?.addEventListener?.('devicechange', () => door(false));
  $('full').hidden = !document.fullscreenEnabled; if (PHONE && /iPhone|iPad|Mac/.test(navigator.userAgent) && !navigator.standalone && !localStorage.deadairHome) { const b = $('home'); b.hidden = false; $('full').hidden = true; b.onclick = () => { b.hidden = true; try { localStorage.deadairHome = 1; } catch {} }; }
  $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); const wake = () => { if (here) { const first = !snd.cx; snd.start(); if (first) { snd.show(ch()); snd.thump(); } } }; addEventListener('pointerdown', wake); addEventListener('keydown', wake); document.addEventListener('visibilitychange', () => { last = 0; if (!here) return; if (document.hidden) snd.cx?.suspend(); else snd.cx?.resume(); });
  window.MENU = { S, G, R, snd, turn, pick, enter, draw: flatDraw, mouse, get here() { return here; }, get xr() { return !!xrS; } }; window.READY = true; flatOn(); if ((q.has('app') || granted) && !PHONE) launch();
})();
