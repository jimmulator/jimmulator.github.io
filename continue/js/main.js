// Starts the game, on its own page or inside the Dead Air menu, and puts it on a screen or in a headset.
import { PHONE, handheld } from './phone.js'; // first, so that it is ready before anything makes a sound
import { m4, quat, clamp, lerp } from './math.js';
import { Renderer } from './render.js';
import { paintAll } from './tex.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { QUEST, SEND, check, why } from './gate.js';
const EYE = 1.6, FOV = 60 / 57.2958, NEAR = .05, FAR = 200;                // everyone meets the heroes standing up, even from a sofa

export async function boot(host) {
  const R = new Renderer(host.canvas), gl = R.gl, snd = new Sound(), G = new Game(R, snd), input = new Input(host.canvas), q = new URLSearchParams(location.search), still = q.has('hold'); let S = null, ref = null, base = null, last = 0, loop = 0, alive = false, calm = 0, bar = null, bad = null;
  host.say('Loading 1 of 1 saves'); const rest = k => { host.say(`Reading the memory card ${Math.round(k * 100)}%`); return new Promise(r => setTimeout(r)); }; await rest(0); R.textures(await paintAll(rest)); G.leave = host.home ? () => { stop(); host.home(); } : null; G.build();
  const step = t => { const d = last ? (t - last) / 1000 : 1 / 72; last = t; return clamp(d, .001, .05); };
  // The press that picked this channel may still be held down, so nothing counts for a moment.
  const read = src => { const o = input.read(src); if (performance.now() < calm) Object.assign(o, { ok: false, undo: false, menu: false, run: false, navY: 0, snap: 0 }), o.hands.forEach(h => h.edge = false); return o; };
  const walk = (o, dt, yaw) => { const [x, z] = o.move, l = Math.hypot(x, z); if (l < .1 || G.menu || G.talk?.now?.ask) return; const s = 2.3 * dt * Math.min(1, l) / l, c = Math.cos(yaw), n = Math.sin(yaw), r = G.rig; const W = G.walk, X = clamp(r.x + (x * c + z * n) * s, -W.x, W.x), Z = clamp(r.z + (z * c - x * n) * s, W.z0, W.z1), ok = W.ok || (() => true); if (ok(X, Z) || !ok(r.x, r.z)) { r.x = X; r.z = Z; } else if (ok(X, r.z)) r.x = X; else if (ok(r.x, Z)) r.z = Z; };

  // --- in the headset ------------------------------------------------------------------------------------
  function xrFrame(t, f) { if (!S || f.session !== S) return; S.requestAnimationFrame(xrFrame); try { xrDraw(t, f); } catch (e) { console.error(e); } }
  let boxAt = null;
  function xrDraw(t, f) {
    const pose = f.getViewerPose(ref); if (!pose) return; const dt = step(t), hp = pose.transform.position, ho = pose.transform.orientation, H = [ho.x, ho.y, ho.z, ho.w];
    if (!base) { const z = quat.rot(H, [0, 0, -1]); base = { q: quat.axis(0, 1, 0, -Math.atan2(-z[0], -z[2])), p: [hp.x, hp.y, hp.z] }; Object.assign(G.rig, { x: G.spot[0], z: G.spot[2], yaw: 0 }); boxAt = null; }
    const rq = () => quat.axis(0, 1, 0, G.rig.yaw), local = p => { const v = quat.rot(base.q, [p.x - base.p[0], p.y - base.p[1], p.z - base.p[2]]); return [v[0], v[1] + EYE, v[2]]; }, raw = p => quat.rot(rq(), local(p)), pt = p => { const v = raw(p); return [v[0] + G.rig.x, v[1] + G.rise, v[2] + G.rig.z]; }, turn = o => quat.mul(rq(), quat.mul(base.q, [o.x, o.y, o.z, o.w]));
    const src = []; for (const s of S.inputSources) { if (s.handedness === 'none' || !s.gamepad || s.hand) continue; const i = s.handedness === 'left' ? 0 : 1, a = f.getPose(s.targetRaySpace, ref), g = s.gripSpace && f.getPose(s.gripSpace, ref), o = { i, gp: s.gamepad }; if (a) { o.q = turn(a.transform.orientation); o.p = pt((g || a).transform.position); o.raw = raw((g || a).transform.position); o.ray = { o: pt(a.transform.position), d: quat.rot(o.q, [0, 0, -1]) }; } src.push(o); }
    const o = read(src); if (o.recentre) { base = null; return; } const look0 = quat.rot(turn(ho), [0, 0, -1]);
    if (o.snap && !G.held) { const a = pt(hp); G.rig.yaw -= o.snap * Math.PI / 4; const b = pt(hp); G.rig.x += a[0] - b[0]; G.rig.z += a[2] - b[2]; boxAt = null; } walk(o, dt, Math.atan2(-look0[0], -look0[2])); G.head = pt(hp); G.look = quat.rot(turn(ho), [0, 0, -1]); G.tick(dt, o); if (!S || !alive) return;
    for (const [i, k, ms] of G.pulses || []) for (const s of S.inputSources) if ((s.handedness === 'left' ? 0 : 1) === i) s.gamepad?.hapticActuators?.[0]?.pulse?.(k, ms); G.pulses = [];
    // The window drifts after your gaze instead of being glued to it.
    const yaw = Math.atan2(-G.look[0], -G.look[2]); if (!boxAt) boxAt = { yaw, p: [...G.head] }; let d = Math.atan2(Math.sin(yaw - boxAt.yaw), Math.cos(yaw - boxAt.yaw)); if (Math.abs(d) > .5) boxAt.go = true; if (Math.abs(d) < .06) boxAt.go = false; if (boxAt.go) boxAt.yaw += d * Math.min(1, dt * 5); boxAt.p = boxAt.p.map((v, i) => lerp(v, G.head[i], Math.min(1, dt * 12)));
    const view = { eye: G.head, k: 1, low: -.62, mid: -.08, at: (r, u) => [boxAt.p[0] - Math.sin(boxAt.yaw) * r, boxAt.p[1] + u, boxAt.p[2] - Math.cos(boxAt.yaw) * r] }, layer = S.renderState.baseLayer, sc = G.scene(), pan = G.panels(view);
    const vs = pose.views.map(v => { const w = m4.fromQP(m4.create(), turn(v.transform.orientation), pt(v.transform.position)); return { v, world: w, pos: [w[12], w[13], w[14]], proj: v.projectionMatrix }; }), cw = new Float32Array(vs[0].world); if (vs[1]) for (const i of [12, 13, 14]) cw[i] = (vs[0].world[i] + vs[1].world[i]) / 2; const cen = m4.invRigid(m4.create(), cw);
    vs.forEach((v, i) => { const T = R.draw(i, v, cen, sc, 330), p = layer.getViewport(v.v); R.show(T, layer.framebuffer, [p.x, p.y, p.width, p.height], false, G.time, G.fade, G.cold); const VP = m4.mul(m4.create(), v.proj, m4.invRigid(m4.create(), v.world)); for (const [P, m] of pan) R.overlay(P.tex, [P.w, P.h], m4.mul(m4.create(), VP, m)); });
  }
  async function join(s) { // take over a running VR session
    await gl.makeXRCompatible(); let L; try { L = new XRWebGLLayer(s, gl, { antialias: false, depth: false, stencil: false, alpha: false, framebufferScaleFactor: 1 }); } catch { L = new XRWebGLLayer(s, gl); } try { if ('fixedFoveation' in L) L.fixedFoveation = .3; } catch {}
    s.updateRenderState({ baseLayer: L, depthNear: NEAR, depthFar: FAR }); ref = await s.requestReferenceSpace('local'); ref.addEventListener?.('reset', () => { base = null; }); base = null; last = 0; const fr = s.supportedFrameRates; if (fr && s.updateTargetFrameRate) { const r = [...fr].filter(v => v <= 90).sort((a, b) => b - a)[0]; if (r) s.updateTargetFrameRate(r).catch(() => {}); }
    s.addEventListener('visibilitychange', seen); s.addEventListener('end', ended); S = s; input.prev = {}; host.root.hidden = true; cancelAnimationFrame(loop); snd.start(); s.requestAnimationFrame(xrFrame);
  }
  const seen = () => { last = 0; snd.hush(S && S.visibilityState !== 'visible'); };
  const ended = () => { S?.removeEventListener('visibilitychange', seen); S = null; host.session = null; last = 0; G.hands = []; G.held = null; host.root.hidden = false; if (alive && !still) loop = requestAnimationFrame(flat); };

  // --- on a screen --------------------------------------------------------------------------------------------
  const cam = { yaw: 0, pitch: -.12, w: m4.create(), P: m4.create(), tn: .5, q: [0, 0, 0, 1] };
  const rayAt = P => { const c = host.canvas, a = (c.clientWidth || 4) / (c.clientHeight || 3), A = 4 / 3, x = P.x * Math.max(1, a / A) * 1.03, y = P.y * Math.max(1, A / a) * 1.03, v = quat.rot(cam.q, [x * cam.tn * A, y * cam.tn, -1]), l = Math.hypot(...v); return { o: [...G.head], d: v.map(c => c / l) }; };
  input.wants = p => { if (G.state !== 'freeze' || G.menu) return false; const h = { i: 1, flat: true, ray: rayAt(p) }; return !!G.seek(h); };
  function flatTick(dt) {
    if (G.moved) { G.moved = false; cam.yaw = G.rig.yaw || 0; cam.pitch = G.tilt ?? -.12; G.tilt = undefined; } const o = read(null); cam.yaw += o.turn[0]; cam.pitch = clamp(cam.pitch + o.turn[1], -1.1, 1.1); input.turn = [0, 0]; if (!G.menu && !G.talk) { cam.yaw += ((input.key.ArrowLeft ? 1 : 0) - (input.key.ArrowRight ? 1 : 0)) * dt * 1.8; if (G.state !== 'title') cam.pitch = clamp(cam.pitch + ((input.key.ArrowUp ? 1 : 0) - (input.key.ArrowDown ? 1 : 0)) * dt, -1.1, 1.1); } walk(o, dt, cam.yaw);
    cam.q = quat.mul(quat.axis(0, 1, 0, cam.yaw), quat.axis(1, 0, 0, cam.pitch)); G.head = [G.rig.x, EYE + .12 + G.rise, G.rig.z]; G.look = quat.rot(cam.q, [0, 0, -1]); const p = input.ptr;
    if (p.seen && (input.device !== 'touch' || p.id !== null || o.click)) { const ray = rayAt(p); if (o.click && (G.menu || G.talk?.now?.ask)) { const P = G.menu ? G.menuP : G.askP; if (P.m && !P.hit(ray)) o.ok = false; } o.rays.push(ray); o.hands.push({ i: 1, flat: true, ray, grab: p.on, edge: p.edge, slide: input.slide || p.right || !!input.key.ShiftLeft || !!input.key.ShiftRight, stick: 0 }); } p.edge = false; G.tick(dt, o); G.pulses = []; dressing();
  }
  function flatDraw() {
    const c = host.canvas, w = Math.round(c.clientWidth * Math.min(devicePixelRatio, 2)), h = Math.round(c.clientHeight * Math.min(devicePixelRatio, 2)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } cam.tn = Math.tan(FOV / 2); m4.persp(cam.P, FOV, 4 / 3, NEAR, FAR); m4.fromQP(cam.w, cam.q, G.head); const v = { pos: G.head, world: cam.w, proj: cam.P }, V = m4.invRigid(m4.create(), cam.w), sc = G.scene(), T = R.draw(0, v, V, sc, 138 / cam.tn); R.show(T, null, [0, 0, c.width, c.height], true, G.time, G.fade, G.cold);
    const u = quat.rot(cam.q, [0, 1, 0]), a = c.width / c.height, A = 4 / 3, vw = Math.min(c.width, c.height * A) / 1.03, vh = vw / A; gl.viewport((c.width - vw) / 2, (c.height - vh) / 2, vw, vh); const VP = m4.mul(m4.create(), cam.P, V); for (const [P, m] of G.panels({ eye: G.head, k: PHONE ? 1.4 : 1.05, low: PHONE ? -.5 : -.58, mid: .06, at: (r, y) => { const z = PHONE ? .7 : 1; return G.head.map((v, i) => v + (G.look[i] * r + u[i] * y) * z); } /* words hang nearer on a phone, so they are bigger */ })) R.overlay(P.tex, [P.w, P.h], m4.mul(m4.create(), VP, m));
  }
  function flat(t) { if (S || !alive) return; loop = requestAnimationFrame(flat); const dt = step(t); try { flatTick(dt); if (alive) flatDraw(); } catch (e) { console.error(e); } }

  // The few real buttons a flat page needs.
  function dress() {
    const el = (t, a, s) => Object.assign(document.createElement(t), a, { textContent: s }), st = el('style', {}, `.cq-bar{position:fixed;left:0;right:0;bottom:max(10px,env(safe-area-inset-bottom));display:flex;gap:10px;justify-content:center;pointer-events:none;z-index:2}.cq-bar>*{pointer-events:auto;font:bold 16px Verdana,sans-serif;color:#fff;background:#24349a;border:2px solid #e8ecff;border-radius:6px;padding:10px 18px;min-height:44px;box-sizing:border-box;cursor:pointer;text-decoration:none}.cq-bar :focus-visible{outline:3px solid #ffd868}.cq-bar[hidden],.cq-bar [hidden],.cq-note[hidden]{display:none}.cq-note{position:fixed;left:50%;top:12px;transform:translateX(-50%);box-sizing:border-box;width:min(640px,94vw);margin:0;font:15px/1.4 Verdana,sans-serif;color:#fff;background:#101850;border:2px solid #e8ecff;border-radius:6px;padding:10px 14px;pointer-events:none;z-index:2}`);
    bar = { box: el('div', { className: 'cq-bar' }), note: el('p', { className: 'cq-note', hidden: true, role: 'status' }), vr: el('button', { onclick: enter }, 'Enter VR'), send: el('a', { href: SEND, target: '_blank', rel: 'noopener' }, 'Send to my Quest'), mode: el('button', { onclick: () => { input.slide = !input.slide; } }, ''), undo: el('button', { onclick: () => { input.hit.KeyZ = 1; } }, 'Undo'), run: el('button', { onpointerdown: () => { input.runBtn = true; }, onpointerup: () => { input.runBtn = false; }, onpointerleave: () => { input.runBtn = false; } }, 'Let time run'), menu: el('button', { onclick: () => { input.hit.Escape = 1; } }, 'Menu') };
    bar.box.append(bar.vr, bar.send, bar.mode, bar.undo, bar.run, bar.menu); host.root.replaceChildren(st, bar.box, bar.note); host.tell = t => { bar.note.textContent = t || ''; bar.note.hidden = !t; }; if (PHONE) pad = thumbs(); check().then(b => { bad = b || ''; if (b && G.state === 'title' && !PHONE) host.tell(b); });
  }
  // Thumbs, on a phone.
  let pad = null; const asks = () => !!(G.menu || G.state === 'title' || G.talk?.now?.ask), still2 = () => G.state === 'freeze' && !asks() && !G.talk, thumbs = () => handheld(host.root, { skin: { page: '#080818', ink: '#ffffff', face: '#24349a', edge: '#e8ecff', main: '#c06840', well: '#24349a88', round: '10px', small: '6px', font: 'Verdana,sans-serif' }, look: { on: () => !asks(), by: (x, y) => { input.turn[0] += x / innerWidth * 2.4; input.turn[1] += y / innerWidth * 1.9; } },
    stick: { menu: asks, nav: (x, y) => { input.hit[x ? x < 0 ? 'ArrowLeft' : 'ArrowRight' : y < 0 ? 'ArrowUp' : 'ArrowDown'] = 1; }, to: (x, y) => { input.stick = [x, y]; } },
    keys: { a: { on: () => G.state !== 'run', text: () => asks() ? 'Choose' : still2() ? 'Let time run' : G.talk ? 'Next' : 'Talk', down: () => { if (still2()) input.runBtn = true; else input.hit.Enter = 1; }, up: () => { input.runBtn = false; } }, b: { text: 'Undo', on: still2, down: () => { input.hit.KeyZ = 1; } }, c: { text: () => input.slide ? 'Drag: slide' : 'Drag: turn', on: still2, down: () => { input.slide = !input.slide; } }, menu: { text: 'Menu', on: () => !G.menu && G.state !== 'title' && G.state !== 'run', down: () => { input.hit.Escape = 1; } } } });
  function dressing() { if (!bar) return; if (PHONE) { bar.box.hidden = true; pad(); return; } const fr = G.state === 'freeze' && !G.menu, title = G.state === 'title', touch = input.device === 'touch', set = (e, on) => { if (e.hidden === on) e.hidden = !on; }; set(bar.vr, title && (bad === '' || QUEST)); set(bar.send, title && !!bad && !touch); set(bar.mode, fr && touch); set(bar.undo, fr && touch); set(bar.run, fr && touch); set(bar.menu, touch && !G.menu && !title && G.state !== 'run'); const m = input.slide ? 'Dragging: slides' : 'Dragging: turns'; if (bar.mode.textContent !== m) bar.mode.textContent = m; if (!title && !bar.note.hidden && bar.note.textContent === bad) host.tell(''); }

  let opening = false; async function enter() {
    if (S) return S.end(); if (opening) return; opening = true; let s = null; try { if (!navigator.xr) throw Error(await check()); const asked = navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); snd.start(); host.tell?.('Starting VR. If the headset asks for permission, choose Allow.'); s = await asked; host.session = s; await join(s); host.tell?.(''); }
    catch (e) { console.error(e); if (s) await s.end().catch(() => {}); host.tell?.(navigator.xr ? why(e, !!s) : e.message); } finally { opening = false; }
  }
  const wake = () => { const fresh = !snd.cx; snd.start(); if (fresh && (G.state === 'title' || G.state === 'talk' || G.state === 'inn')) G.song(); }, hide = () => { last = 0; if (!S) snd.hush(document.hidden); };
  function listen(on) { const f = on ? 'addEventListener' : 'removeEventListener'; window[f]('pointerdown', wake); window[f]('keydown', wake); document[f]('visibilitychange', hide); }
  function stop() { alive = false; cancelAnimationFrame(loop); listen(false); input.clear(); input.enabled = false; if (S) { S.removeEventListener('visibilitychange', seen); S.removeEventListener('end', ended); S = null; } snd.stop(); host.root.replaceChildren?.(); bar = null; }
  async function run() { await host.take?.(); alive = true; input.clear(); input.enabled = true; calm = performance.now() + 400; last = 0; listen(true); dress(); G.fade = 0; if (host.session) { await join(host.session); wake(); } else { if (host.home) wake(); if (!still) loop = requestAnimationFrame(flat); } }
  await run(); return window.CQ = { G, R, S: () => S, input, enter, snd, cam, flatTick, flatDraw, resume: async () => { G.menu = G.talk = null; G.title(); await run(); } };
}
