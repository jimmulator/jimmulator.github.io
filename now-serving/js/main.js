// Starts it, on its own page or inside the Dead Air menu, and puts it on a screen or in a headset.
import { PHONE, handheld } from './phone.js'; // first, so that it is ready before anything makes a sound
import { m4, quat, clamp, lerp } from './math.js';
import { Renderer } from './render.js';
import { paintAll } from './tex.js';
import { Game } from './game.js';
import { ENDINGS } from './story.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Words } from './ui.js';
import { EYE } from './room.js';
import { QUEST, SEND, check, why } from './gate.js';
const FOV = 60 / 57.2958, NEAR = .05, FAR = 200;                // you are sitting down, whether or not you are

export async function boot(host) {
  const R = new Renderer(host.canvas), gl = R.gl, snd = new Sound(), G = new Game(R, snd), W = new Words(R), input = new Input(host.canvas), q = new URLSearchParams(location.search), still = q.has('hold'); let S = null, ref = null, base = null, last = 0, loop = 0, alive = false, calm = 0, bar = null, bad = null, boxAt = null, wokeAt = 0;
  host.say('Please take a seat'); const rest = k => { host.say(`Please wait. ${Math.round(k * 100)}%`); return new Promise(r => setTimeout(r)); }; await rest(0); R.textures(await paintAll(rest)); G.endings = ENDINGS; G.leave = host.home ? () => { G.quit = true; stop(); host.home(); } : null; G.build(); if (q.has('fresh')) G.save.visits = 0;
  const step = t => { const d = last ? (t - last) / 1000 : 1 / 72; last = t; return clamp(d, .001, .05); };
  // The press that picked this channel may still be held down, so nothing counts for a moment.
  const read = src => { const o = input.read(src); if (performance.now() < calm) Object.assign(o, { ok: false, yes: false, no: false, menu: false, navY: 0, snap: 0, click: false }), o.hands.forEach(h => h.edge = false); G.loaded = !snd.cx || snd.done || performance.now() - wokeAt > 15000; return o; };
  const pick = ray => { if (!G.menu || !W.list.shown) return null; const h = W.list.hit(ray); if (!h) return null; const i = Math.floor((h[1] * 420 - 104) / 68); return i >= 0 && i < G.lines().length ? i : null; };

  // --- in the headset ------------------------------------------------------------------------------------
  function xrFrame(t, f) { if (!S || f.session !== S) return; S.requestAnimationFrame(xrFrame); try { xrDraw(t, f); } catch (e) { console.error(e); } }
  function xrDraw(t, f) {
    const pose = f.getViewerPose(ref); if (!pose) return; const dt = step(t), hp = pose.transform.position, ho = pose.transform.orientation, H = [ho.x, ho.y, ho.z, ho.w];
    if (!base) { const z = quat.rot(H, [0, 0, -1]); base = { q: quat.axis(0, 1, 0, -Math.atan2(-z[0], -z[2])), p: [hp.x, hp.y, hp.z] }; boxAt = null; }
    const rq = () => quat.axis(0, 1, 0, G.rig.yaw), pt = p => { const l = quat.rot(base.q, [p.x - base.p[0], p.y - base.p[1], p.z - base.p[2]]), v = quat.rot(rq(), [l[0], l[1] + EYE, l[2]]); return [v[0] + G.rig.x, v[1], v[2] + G.rig.z]; }, turn = o => quat.mul(rq(), quat.mul(base.q, [o.x, o.y, o.z, o.w]));
    const eyes = () => pose.views.map(v => { const w = m4.fromQP(m4.create(), turn(v.transform.orientation), pt(v.transform.position)); return { v, world: w, pos: [w[12], w[13], w[14]], proj: v.projectionMatrix, VP: m4.mul(m4.create(), v.projectionMatrix, m4.invRigid(m4.create(), w)) }; });
    const src = []; for (const s of S.inputSources) { if (s.handedness === 'none' || !s.gamepad || s.hand) continue; const i = s.handedness === 'left' ? 0 : 1, a = f.getPose(s.targetRaySpace, ref), g = s.gripSpace && f.getPose(s.gripSpace, ref), o = { i, gp: s.gamepad }; if (a) { o.q = turn(a.transform.orientation); o.p = pt((g || a).transform.position); o.ray = { o: pt(a.transform.position), d: quat.rot(o.q, [0, 0, -1]) }; } src.push(o); }
    const o = read(src); if (o.recentre) { base = null; return; } if (o.snap && !G.menu) { const a = pt(hp); G.rig.yaw -= o.snap * Math.PI / 4; const b = pt(hp); G.rig.x += a[0] - b[0]; G.rig.z += a[2] - b[2]; boxAt = null; }
    for (const h of o.hands) { const i = h.ray && pick(h.ray); if (i !== null && i !== undefined && i !== G.lastPick) { o.pick = i; } if (i !== null) G.lastPick = i; }
    G.flat = false; G.head = pt(hp); G.look = quat.rot(turn(ho), [0, 0, -1]); G.views = eyes().map(v => v.VP); G.tick(dt, o); if (!S || !alive || !base) return;
    // Words drift after your gaze instead of being glued to it.
    const yaw = Math.atan2(-G.look[0], -G.look[2]); if (!boxAt) boxAt = { yaw, p: [...G.head] }; const d = Math.atan2(Math.sin(yaw - boxAt.yaw), Math.cos(yaw - boxAt.yaw)); if (Math.abs(d) > .4) boxAt.go = true; if (Math.abs(d) < .05) boxAt.go = false; if (boxAt.go) boxAt.yaw += d * Math.min(1, dt * 6); boxAt.p = boxAt.p.map((v, i) => lerp(v, G.head[i], Math.min(1, dt * 12)));
    const place = (r, u) => [boxAt.p[0] - Math.sin(boxAt.yaw) * r, boxAt.p[1] + u, boxAt.p[2] - Math.cos(boxAt.yaw) * r], layer = S.renderState.baseLayer, sc = G.scene3(), pan = W.all(G, 'xr', G.head, place), vs = eyes(), cw = new Float32Array(vs[0].world); if (vs[1]) for (const i of [12, 13, 14]) cw[i] = (vs[0].world[i] + vs[1].world[i]) / 2; const cen = m4.invRigid(m4.create(), cw), fade = G.fade;
    vs.forEach((v, i) => { const T = R.draw(i, v, cen, sc, 330), p = layer.getViewport(v.v); R.show(T, layer.framebuffer, [p.x, p.y, p.width, p.height], false, G.time, fade, G.white); for (const [P, m] of pan) R.overlay(P.tex, [P.w, P.h], m4.mul(m4.create(), v.VP, m)); });
  }
  async function join(s) { // take over a running VR session
    await gl.makeXRCompatible(); let L; try { L = new XRWebGLLayer(s, gl, { antialias: false, depth: false, stencil: false, alpha: false, framebufferScaleFactor: 1 }); } catch { L = new XRWebGLLayer(s, gl); } try { if ('fixedFoveation' in L) L.fixedFoveation = .3; } catch {}
    s.updateRenderState({ baseLayer: L, depthNear: NEAR, depthFar: FAR }); ref = await s.requestReferenceSpace('local'); ref.addEventListener?.('reset', () => { base = null; }); base = null; last = 0; const fr = s.supportedFrameRates; if (fr && s.updateTargetFrameRate) { const r = [...fr].filter(v => v <= 90).sort((a, b) => b - a)[0]; if (r) s.updateTargetFrameRate(r).catch(() => {}); }
    s.addEventListener('visibilitychange', seen); s.addEventListener('end', ended); S = s; input.prev = {}; host.root.hidden = true; cancelAnimationFrame(loop); wake(); s.requestAnimationFrame(xrFrame);
  }
  const seen = () => { last = 0; snd.hush(S && S.visibilityState !== 'visible'); };
  const ended = () => { S?.removeEventListener('visibilitychange', seen); S = null; host.session = null; last = 0; G.hands = []; host.root.hidden = false; if (alive && !still) loop = requestAnimationFrame(flat); };

  // --- on a screen --------------------------------------------------------------------------------------------
  const cam = { yaw: 0, pitch: 0, w: m4.create(), P: m4.create(), tn: Math.tan(FOV / 2), q: [0, 0, 0, 1] };
  const rayAt = P => { const c = host.canvas, a = (c.clientWidth || 4) / (c.clientHeight || 3), A = 4 / 3, x = P.x * Math.max(1, a / A) * 1.03, y = P.y * Math.max(1, A / a) * 1.03, v = quat.rot(cam.q, [x * cam.tn * A, y * cam.tn, -1]), l = Math.hypot(...v); return { o: [...G.head], d: v.map(c => c / l) }; };
  G.faceRig = () => { if (S) base = null; else { cam.yaw = G.rig.yaw; cam.pitch = 0; } };
  function flatTick(dt) {
    if (PHONE && !G.begun) { if (input.hit.Click || input.hit.Enter) begin = true; if (begin && snd.cx && (snd.done || performance.now() - wokeAt > 15000) && performance.now() > calm) { begin = false; input.hit.Enter = 1; } } // one tap is enough, however long the sound takes to arrive
    if (lean[0] || lean[1]) { input.turn[0] -= lean[0] * Math.abs(lean[0]) * dt * 2.4; input.turn[1] -= lean[1] * Math.abs(lean[1]) * dt * 1.6; }
    const o = read(null); if (o.caps) G.captions = !G.captions; if (!G.menu) { cam.yaw += o.turn[0] + ((input.key.ArrowLeft || input.key.KeyA ? 1 : 0) - (input.key.ArrowRight || input.key.KeyD ? 1 : 0)) * dt * 2; cam.pitch = clamp(cam.pitch + o.turn[1] + ((input.key.ArrowUp || input.key.KeyW ? 1 : 0) - (input.key.ArrowDown || input.key.KeyS ? 1 : 0)) * dt * 1.3, -1.3, 1.3); } input.turn = [0, 0];
    cam.q = quat.mul(quat.axis(0, 1, 0, cam.yaw), quat.axis(1, 0, 0, cam.pitch)); G.flat = true; G.head = [G.rig.x, EYE, G.rig.z]; G.look = quat.rot(cam.q, [0, 0, -1]); m4.persp(cam.P, FOV, 4 / 3, NEAR, FAR); m4.fromQP(cam.w, cam.q, G.head); G.views = [m4.mul(m4.create(), cam.P, m4.invRigid(m4.create(), cam.w))]; o.ray = rayAt(input.ptr); if (G.menu && (input.ptr.moved || o.click)) { const i = pick(o.ray); if (i !== null) o.pick = i; else if (o.click) o.ok = false; } input.ptr.moved = false; G.tick(dt, o); dressing();
  }
  function flatDraw() {
    const c = host.canvas, w = Math.round(c.clientWidth * Math.min(devicePixelRatio, 2)), h = Math.round(c.clientHeight * Math.min(devicePixelRatio, 2)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } cam.q = quat.mul(quat.axis(0, 1, 0, cam.yaw), quat.axis(1, 0, 0, cam.pitch)); G.head = [G.rig.x, EYE, G.rig.z]; m4.persp(cam.P, FOV, 4 / 3, NEAR, FAR); m4.fromQP(cam.w, cam.q, G.head); const V = m4.invRigid(m4.create(), cam.w), sc = G.scene3(), T = R.draw(0, { pos: G.head, world: cam.w, proj: cam.P }, V, sc, 138 / cam.tn); R.show(T, null, [0, 0, c.width, c.height], true, G.time, G.fade, G.white);
    const u = quat.rot(cam.q, [0, 1, 0]), l = quat.rot(cam.q, [0, 0, -1]), A = 4 / 3, vw = Math.min(c.width, c.height * A) / 1.03, vh = vw / A; gl.viewport((c.width - vw) / 2, (c.height - vh) / 2, vw, vh); const VP = m4.mul(m4.create(), cam.P, V); for (const [P, m] of W.all(G, input.device, G.head, (r, y) => G.head.map((v, i) => v + (l[i] * r * 1.12 + u[i] * y) * (PHONE ? .72 : 1)))) R.overlay(P.tex, [P.w, P.h], m4.mul(m4.create(), VP, m));
  }
  function flat(t) { if (S || !alive) return; loop = requestAnimationFrame(flat); const dt = step(t); try { flatTick(dt); if (alive) flatDraw(); } catch (e) { console.error(e); } }

  // The few real buttons a flat page needs.
  function dress() {
    const el = (t, a, s) => Object.assign(document.createElement(t), a, { textContent: s }), st = el('style', {}, `.ns-bar{position:fixed;left:0;right:0;bottom:max(10px,env(safe-area-inset-bottom));display:flex;gap:10px;justify-content:center;pointer-events:none;z-index:2}.ns-bar>*{pointer-events:auto;font:bold 16px Verdana,sans-serif;color:#40100c;background:#f8d0c0;border:2px solid #883028;border-radius:3px;padding:10px 18px;min-height:44px;box-sizing:border-box;cursor:pointer;text-decoration:none}.ns-bar :focus-visible{outline:3px solid #90d8d0}.ns-bar[hidden],.ns-bar [hidden],.ns-note[hidden]{display:none}.ns-note{position:fixed;left:50%;top:12px;transform:translateX(-50%);box-sizing:border-box;width:min(640px,94vw);margin:0;font:15px/1.4 Verdana,sans-serif;color:#fff8ec;background:#200c0c;border:2px solid #883028;border-radius:3px;padding:10px 14px;pointer-events:none;z-index:2}`), hit = k => () => { input.hit[k] = 1; };
    bar = { box: el('div', { className: 'ns-bar' }), note: el('p', { className: 'ns-note', hidden: true, role: 'status' }), vr: el('button', { onclick: enter }, 'Enter VR'), send: el('a', { href: SEND, target: '_blank', rel: 'noopener' }, 'Send to my Quest'), yes: el('button', { onclick: hit('Yes') }, 'Yes'), no: el('button', { onclick: hit('No') }, 'No'), menu: el('button', { onclick: hit('Escape') }, 'Menu'), leave: el('button', { onclick: hit('No') }, 'Leave') };
    bar.box.append(bar.vr, bar.send, bar.yes, bar.no, bar.leave, bar.menu); host.root.replaceChildren(st, bar.box, bar.note); host.tell = t => { bar.note.textContent = t || ''; bar.note.hidden = !t; }; if (PHONE) pad = thumbs(); check().then(b => { bad = b || ''; if (b && !G.begun && !PHONE) host.tell(b); });
  }
  // Thumbs, on a phone. The stick turns your head, and so does a drag anywhere.
  let pad = null, lean = [0, 0], begin = false; const thumbs = () => { const paged = () => !G.begun || !!G.menu || !!G.over, asked = () => !!G.asking; return handheld(host.root, { skin: { page: '#140808', ink: '#40100c', face: '#f8d0c0', edge: '#883028', main: '#a83428', mainink: '#fff8ec', well: '#88302866', round: '8px', small: '3px', font: 'Verdana,sans-serif' }, look: { by: (x, y) => { input.turn[0] += x / innerWidth * 2.6; input.turn[1] += y / innerWidth * 2; } },
    stick: { menu: () => !!G.menu, nav: (x, y) => { input.hit[x ? x < 0 ? 'ArrowLeft' : 'ArrowRight' : y < 0 ? 'ArrowUp' : 'ArrowDown'] = 1; }, to: (x, y) => { lean = [x, y]; } },
    keys: { a: { on: paged, text: () => G.menu ? 'Choose' : G.over ? 'Wait again' : 'Begin', down: () => { input.hit.Enter = 1; } }, b: { text: 'Yes', on: asked, down: () => { input.hit.Yes = 1; } }, c: { text: 'No', on: asked, down: () => { input.hit.No = 1; } }, d: { text: 'Leave', on: () => !!G.over && !!G.leave, down: () => { input.hit.No = 1; } }, menu: { text: 'Menu', on: () => G.begun && !G.menu && !G.over, down: () => { input.hit.Escape = 1; } } } }); };
  function dressing() { if (!bar) return; if (PHONE) { bar.box.hidden = true; pad(); return; } const title = !G.begun, touch = input.device === 'touch', set = (e, on) => { if (e.hidden === on) e.hidden = !on; }; set(bar.vr, title && (bad === '' || QUEST)); set(bar.send, title && !!bad && !touch); set(bar.yes, touch && !!G.asking); set(bar.no, touch && !!G.asking); set(bar.menu, touch && !title && !G.menu && !G.over); set(bar.leave, touch && !!G.over && !!G.leave); if (!title && !bar.note.hidden && bar.note.textContent === bad) host.tell(''); }

  let opening = false; async function enter() {
    if (S) return S.end(); if (opening) return; opening = true; let s = null; try { if (!navigator.xr) throw Error(await check()); const asked = navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); wake(); host.tell?.('Starting VR. If the headset asks for permission, choose Allow.'); s = await asked; host.session = s; await join(s); host.tell?.(''); }
    catch (e) { console.error(e); if (s) await s.end().catch(() => {}); host.tell?.(navigator.xr ? why(e, !!s) : e.message); } finally { opening = false; }
  }
  const wake = () => { if (!snd.cx) { wokeAt = performance.now(); snd.wantLoops = true; snd.done = false; } snd.start(); if (!snd.done) { const c = snd.cx; snd.ready.then(() => { if (snd.cx === c) snd.done = true; }); } }, hide = () => { last = 0; if (!S) snd.hush(document.hidden); };
  function listen(on) { const f = on ? 'addEventListener' : 'removeEventListener'; window[f]('pointerdown', wake); window[f]('keydown', wake); document[f]('visibilitychange', hide); }
  function stop() { alive = false; cancelAnimationFrame(loop); listen(false); input.clear(); input.enabled = false; if (S) { S.removeEventListener('visibilitychange', seen); S.removeEventListener('end', ended); S = null; } snd.stop(); host.root.replaceChildren?.(); bar = null; }
  async function run() { await host.take?.(); alive = true; input.clear(); input.enabled = true; calm = performance.now() + 400; last = 0; listen(true); dress(); G.fade = 0; if (host.session) await join(host.session); else { if (host.home && !host.alone) wake(); if (!still) loop = requestAnimationFrame(flat); } }
  await run(); return window.NS = { G, R, S: () => S, input, enter, snd, cam, W, flatTick, flatDraw, resume: async () => { G.quit = false; G.begun = false; G.reset(); await run(); } };
}
