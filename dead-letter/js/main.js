// Starts the game, on its own page or inside the Dead Air menu, and puts it on a screen or in a headset.
import { m4, quat, clamp, lerp, smooth } from './math.js';
import { Renderer } from './render.js';
import { paintAll } from './tex.js';
import './tex-above.js';
import './tex-late.js';
import './tex-under.js';
import './tex-dawn.js';
import { paintSky, paintEvening, paintRainy, paintUnder, paintAlmost } from './sky.js';
import { Game, K } from './game.js';
import { GRIP } from './hands.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { mirror } from './nights.js';
import { QUEST, SEND, check, why } from './gate.js';
import { PHONE, handheld } from './phone.js';
const TILT = quat.axis(1, 0, 0, -.35), FOV = 52;

export async function boot(host) {
  const R = new Renderer(host.canvas), gl = R.gl, snd = new Sound(), G = new Game(R, snd), input = new Input(host.canvas), q = new URLSearchParams(location.search), hold = q.has('hold'); let S = null, ref = null, base = null, last = 0, loop = 0, alive = true, rate = 0, low = 0, slow = 0, calm = 0;
  const pause = () => new Promise(r => setTimeout(r, 15)); host.say('MIXING PAINT'); await pause(); const tex = paintAll(); R.clean(); host.say('PAINTING THE SKY'); await pause(); R.textures(tex, [paintSky(), paintEvening(), paintRainy(), paintUnder(), paintAlmost()]); host.say('MAKING THE BED'); await pause(); G.leave = host.home ? () => { stop(); host.home(); } : null; G.build(); if (q.has('street')) G.best = G.best.map((b, i) => i < Math.max(1, +q.get('world')) ? G.lastOf(i) : b);
  // The trigger that picked this channel may still be held down, so nothing counts for a moment.
  const read = (dt, src) => { const o = input.read(dt, src); if (G.three) o.x = -o.x; // at three in the morning everything is the wrong way round
    if (performance.now() < calm) { o.jump = o.ok = o.pause = o.menuX = o.menuY = o.click = 0; for (const h of o.hands) if (h) h.edge = false; } return o; };
  const dens = () => [1, 1.5, 2][G.opt.pix], step = t => { const d = last ? (t - last) / 1000 : 1 / 72; last = t; return clamp(d, .001, .05); };
  // Seen through a mirror: the same place, with your left on its right.
  const glass = m => { if (G.three) for (let i = 0; i < 3; i++) m[i] = -m[i]; return m; };
  // World positions here are measured in the current street's own space until the very end.
  const rigFor = (seat, yaw = 0) => ({ seat, yaw: quat.axis(0, 1, 0, yaw) });

  // --- in the headset ------------------------------------------------------------------
  // Your chair drifts along the street behind Pim, slowly enough not to notice, and never while a hand is busy with something fixed.
  let glide = 0, rise = 0, at = null; const seat = () => G.s.def.eye.map((v, i) => v + G.drag[i] + [glide, rise, 0][i]);
  const follow = dt => { const x = G.pim.p[0], want = .42 * (G.s.flats ? Math.max(0, x) : x); const up = G.wi ? .5 * Math.max(0, G.pim.ground > -50 ? G.pim.ground - 3 : 0) : 0; if (at !== G.s || G.fade < .05) { at = G.s; glide = want; rise = up; } else if (!G.end && G.state === 'play' && !G.hands.some(h => h.air || h.held && !['moon', 'sheep', 'lamp', 'toy'].includes(h.held.g.kind))) { glide += clamp((want - glide) * .7, -1.7, 1.7) * dt; rise += clamp((up - rise) * .6, -1.1, 1.1) * dt; } };
  function xrFrame(t, f) { if (!S || f.session !== S) return; S.requestAnimationFrame(xrFrame); try { xrDraw(t, f); } catch (e) { console.error(e); host.fault?.(e); } }
  function xrDraw(t, f) {
    const pose = f.getViewerPose(ref); if (!pose) return; if (last) pace((t - last) / 1000); const dt = step(t); G.xr = true; const hp = pose.transform.position, ho = pose.transform.orientation;
    if (!base) { const z = quat.rot([ho.x, ho.y, ho.z, ho.w], [0, 0, -1]); base = { q: quat.axis(0, 1, 0, -Math.atan2(-z[0], -z[2])), p: [hp.x, hp.y, hp.z] }; }
    const raw = p => quat.rot(base.q, [p.x - base.p[0], p.y - base.p[1], p.z - base.p[2]]).map((v, i) => v * (i || !G.three ? K : -K)), loc = p => { const s = seat(); return raw(p).map((v, i) => v + s[i]); }, turn = o => { const q = quat.mul(base.q, [o.x, o.y, o.z, o.w]); return G.three ? mirror(q) : q; };
    const src = [...S.inputSources].map(s => { const g = s.gripSpace && f.getPose(s.gripSpace, ref), a = s.targetRaySpace && f.getPose(s.targetRaySpace, ref), o = { hand: s.handedness, gp: s.gamepad }; if (g) { const i = s.handedness === 'left' ? 0 : 1; o.raw = raw(g.transform.position); o.p = loc(g.transform.position); o.q = quat.mul(turn(g.transform.orientation), GRIP[G.three ? 1 - i : i]); if (a) o.ray = { o: loc(a.transform.position), d: quat.rot(turn(a.transform.orientation), [0, 0, -1]) }; } return o; });
    G.head = loc(hp); G.headF = quat.rot(turn(ho), [0, 0, -1]); const o = read(dt, src); o.dev = 'xr'; const ptr = o.hands[1]?.ray || o.hands[0]?.ray; G.point = ptr || null; if (o.recentre) base = null; G.tick(dt, o); if (!S || !alive) return; follow(dt); if (G.pulse) { const [i, k] = G.pulse; G.pulse = null; for (const s of S.inputSources) if ((s.handedness === 'left' ? 0 : 1) === i) s.gamepad?.hapticActuators?.[0]?.pulse?.(k, 45); } if (!base) return;
    const lay = S.renderState.baseLayer, M = G.s.m, views = pose.views.map(v => { const w = glass(m4.mul(m4.create(), M, m4.fromQP(m4.create(), turn(v.transform.orientation), loc(v.transform.position)))); return { v, flip: G.three, world: w, pos: [w[12], w[13], w[14]], proj: v.projectionMatrix }; }), sc = G.scene(dt), pan = G.panels(G.head, seat());
    views.forEach((v, i) => { const T = R.draw(i, v, sc, 277 * dens()), vp = lay.getViewport(v.v); R.show(T, lay.framebuffer, [vp.x, vp.y, vp.width, vp.height], false, G.fade, sc.env.fog, G.wi ? 0 : G.rouse || 0, G.wi === 1 ? Math.max(G.lid, (G.rouse || 0) * .78) : 0); if (G.fade > .6) { const VP = m4.mul(m4.create(), v.proj, m4.invRigid(m4.create(), v.world)); for (const [P, m] of pan) R.overlay(P.tex, [P.w, P.h], m4.mul(m4.create(), VP, m)); } });
  }
  function pace(raw) { if (!low || raw > .1) return; slow = clamp(slow + (raw > 1.35 / rate ? 6 : -1), 0, 400); if (slow > 220) { S.updateTargetFrameRate(low).catch(() => {}); low = 0; } }
  async function join(s) { // take over a running VR session
    await gl.makeXRCompatible(); let L; try { L = new XRWebGLLayer(s, gl, { antialias: false, depth: false, stencil: false, alpha: false, framebufferScaleFactor: .9 }); } catch { L = new XRWebGLLayer(s, gl); } try { if ('fixedFoveation' in L) L.fixedFoveation = .35; } catch {}
    s.updateRenderState({ baseLayer: L, depthNear: .4, depthFar: 1600 }); ref = await s.requestReferenceSpace('local'); ref.addEventListener?.('reset', () => { base = null; }); base = null; last = 0; rate = low = slow = 0; const fr = s.supportedFrameRates; if (fr && s.updateTargetFrameRate) { rate = [...fr].filter(v => v <= 90).sort((a, b) => b - a)[0] || 0; low = [...fr].filter(v => v >= 71 && v < rate).sort((a, b) => a - b)[0] || 0; if (rate) s.updateTargetFrameRate(rate).catch(() => {}); }
    s.addEventListener('visibilitychange', seen); s.addEventListener('end', ended); S = s; G.xr = true; host.root.hidden = true; cancelAnimationFrame(loop); if (G.state !== 'play') G.mainMenu(); snd.start(); snd.play(G.W.song); s.requestAnimationFrame(xrFrame);
  }
  const seen = () => { last = 0; snd.hush(S && S.visibilityState !== 'visible'); };
  const ended = () => { S?.removeEventListener('visibilitychange', seen); S = null; host.session = null; last = 0; G.xr = false; host.root.hidden = false; G.point = null; if (G.state === 'play') G.pause(); else G.mainMenu(); if (alive && !hold) loop = requestAnimationFrame(flat); };

  // --- on a screen --------------------------------------------------------------------------
  let cam = null, look = null, opening = false; const persp = m4.create();
  function flatView(dt) { // the chair slides along a little so Pim is never off the edge
    const s = G.s, p = G.pim.p, e = s.def.eye, lean = G.three ? -input.lean : input.lean, menu = G.state !== 'play', drift = menu ? Math.sin(G.time * .12) * 2.5 : 0, room = G.wi > 1, goal = [p[0] * (room ? .42 : .62) + lean * 6 + drift, e[1] - .3 + Math.max(0, p[1] - 1) * .55, e[2] + (room ? 4.4 : 1.6)], at = [p[0] * (room ? .5 : .86) + drift * .3, lerp(2.0, p[1] + 2.1, .8) + (G.wi === 1 && G.end === 3 ? 7 * smooth(30, 35, G.et) : 0), Math.min(p[2], 1) * .6]; if (!cam || G.camP === null) { cam = goal; look = at; G.camP = goal; }
    const k = 1 - Math.exp(-dt * 3.2); cam = cam.map((v, i) => v + (goal[i] - v) * k); look = look.map((v, i) => v + (at[i] - v) * k); G.head = [e[0] + lean * 6, e[1], e[2]]; G.headF = quat.rot(quat.look(look.map((v, i) => v - cam[i]), [0, 1, 0]), [0, 0, -1]); const qv = quat.look(look.map((v, i) => v - cam[i]), [0, 1, 0]), tn = Math.tan(FOV / 114.5916); m4.persp(persp, FOV / 57.2958, 4 / 3, .4, 1600);
    G.camQ = qv; const fw = quat.rot(qv, [0, 0, -1]), u = quat.rot(qv, [0, 1, 0]), at2 = (d, y) => cam.map((v, i) => v + fw[i] * d + u[i] * y); G.mid = at2(9, 0); G.midW = 9 * tn * 2 * 4 / 3 * .72; G.low = at2(9, -9 * tn * .74); G.lowW = 9 * tn * 2 * 4 / 3 * .62; return { qv, tn, fw };
  }
  let view = { qv: [0, 0, 0, 1], tn: .42, fw: [0, 0, -1] };
  const rayAt = P => { const c = host.canvas, a = (c.clientWidth || 1) / (c.clientHeight || 1), A = 4 / 3, x = P.x * (a > A ? a / A : 1) * (G.three ? -1.02 : 1.02), y = P.y * (a > A ? 1 : A / a) * 1.02; return { o: [...cam], d: (d => { const l = Math.hypot(...d); return d.map(v => v / l); })(quat.rot(view.qv, [x * view.tn * A, y * view.tn, -1])) }; };
  const hit = (ray, p, n) => { const den = ray.d.reduce((a, v, i) => a + v * n[i], 0), t = p.reduce((a, v, i) => a + (v - ray.o[i]) * n[i], 0) / (den || 1e-6); return ray.o.map((v, i) => v + ray.d[i] * clamp(t, 1, 40)); };
  input.menu = () => G.state !== 'play';
  input.wants = e => { if (!cam || G.state !== 'play') return true; const r = host.canvas.getBoundingClientRect(), ray = rayAt({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }); if (G.wi === 3 && e.clientY < r.top + r.height * .55) return true; return !!G.seek({ flat: true, ray, p: ray.o }); };
  function flatTick(dt) {
    view = flatView(dt); const o = read(dt, null); o.dev = input.device; G.xr = false; G.point = null; if (o.ptr && (input.device !== 'touch' || o.ptr.on || G.state !== 'play') && (o.ptr.x || o.ptr.y)) { const ray = rayAt(o.ptr), h = G.hands[1]; G.point = ray; const g = h.held?.g, n = g && g.kind === 'slide' && Math.abs(g.at()[2] - 0) < 9 && G.n === 1 && !G.wi ? [0, -.75, -.66] : ['dial', 'sheep', 'lamp', 'toy'].includes(g?.kind) ? [0, 0, -1] : view.fw, p = hit(ray, h.held ? h.anchor : h.aim ? h.aim.at : [G.pim.p[0], G.pim.p[1] + .6, G.wi > 1 ? 2.4 : G.pim.p[2] + 1], n); if (g?.awake) p.splice(0, 3, ...g.at().map((v, i) => v + (i === 2 ? .5 : 0))); o.hands[1] = { flat: true, p, q: quat.mul(view.qv, TILT), ray, grip: o.ptr.on, edge: input.hit('grab', o.ptr.on), raw: p }; }
    G.tick(dt, o); if (host.buttons) host.buttons(G, input);
  }
  function flatDraw(dt) {
    const c = host.canvas, w = Math.round(c.clientWidth * Math.min(devicePixelRatio, 2)), h = Math.round(c.clientHeight * Math.min(devicePixelRatio, 2)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const W = glass(m4.mul(m4.create(), G.s.m, m4.fromQP(m4.create(), view.qv, cam))), v = { flip: G.three, world: W, pos: [W[12], W[13], W[14]], proj: persp }, sc = G.scene(dt), T = R.draw(0, v, sc, 120 / view.tn * dens()); R.show(T, null, [0, 0, c.width, c.height], true, G.fade, sc.env.fog, G.wi ? 0 : G.rouse || 0, G.wi === 1 ? Math.max(G.lid, (G.rouse || 0) * .78) : 0);
    if (G.fade > .6) { const a = c.width / c.height, A = 4 / 3, vw = a > A ? c.height * A : c.width, vh = vw / A; gl.viewport((c.width - vw) / 2, (c.height - vh) / 2, vw, vh); const VP = m4.mul(m4.create(), persp, m4.invRigid(m4.create(), W)); for (const [P, m] of G.panels(cam, cam)) R.overlay(P.tex, [P.w, P.h], m4.mul(m4.create(), VP, m)); }
  }
  function flat(t) { if (S || !alive) return; loop = requestAnimationFrame(flat); const dt = step(t); try { flatTick(dt); if (alive) flatDraw(dt); } catch (e) { console.error(e); } }

  async function enter() {
    if (S) return S.end(); if (opening) return; opening = true; let s = null; try { if (!navigator.xr) throw Error(await check()); const asked = navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] }); snd.start(); host.tell?.('Starting VR. If the headset asks for permission, choose Allow.'); s = await asked; host.session = s; await join(s); host.tell?.(''); }
    catch (e) { console.error(e); if (s) await s.end().catch(() => {}); host.tell?.(navigator.xr ? why(e, !!s) : e.message); } finally { opening = false; }
  }
  const wake = () => { snd.start(); snd.play(G.end >= (G.wi > 1 ? 2 : 3) ? ['letter', 'hush', 'home', 'kept', 'goodnight'][G.wi] : G.W.song); }, hide = () => { last = 0; if (!S) snd.hush(document.hidden); };
  function listen(on) { const f = on ? 'addEventListener' : 'removeEventListener'; window[f]('pointerdown', wake); window[f]('keydown', wake); document[f]('visibilitychange', hide); }
  function stop() { alive = false; cancelAnimationFrame(loop); listen(false); input.clear(); input.enabled = false; if (S) { S.removeEventListener('visibilitychange', seen); S.removeEventListener('end', ended); S = null; } snd.stop(); host.root.replaceChildren?.(); }
  async function run() { await host.take?.(); alive = true; R.clean(); input.clear(); input.enabled = true; calm = performance.now() + 400; last = 0; cam = null; listen(true); host.dress?.({ G, enter, input }); if (host.session) await join(host.session); else if (!hold) loop = requestAnimationFrame(flat); if (host.session || host.home) wake(); }
  input.enabled = false; await run();
  const api = window.DL = { G, R, enter, input, flatTick, flatDraw, view: d => { view = flatView(d); }, resume: async () => { G.toMain(); await run(); } }; if (q.has('street')) G.play(clamp(+q.get('street') || 0, 0, 6), clamp((+q.get('world') || 1) - 1, 0, 4)); return api;
}

// The few real buttons a flat page needs.
export function dress(host, door) {
  const el = (t, a, s) => Object.assign(document.createElement(t), a, { textContent: s }); const bar = el('div', { className: 'dl-bar' }), note = el('p', { className: 'dl-note', hidden: true, role: 'status' }), vr = el('button', { hidden: true }, 'Enter VR'), send = el('a', { hidden: true, target: '_blank', rel: 'noopener' }, 'Send to my Quest'), menu = el('button', { hidden: true }, 'Menu'), yes = el('button', { hidden: true }, 'Yes'), no = el('button', { hidden: true }, 'No'), lt = el('button', { hidden: true }, 'Lean left'), rt = el('button', { hidden: true }, 'Lean right');
  const st = el('style', {}, `.dl-bar{position:fixed;left:0;right:0;bottom:max(12px,env(safe-area-inset-bottom));display:flex;gap:12px;justify-content:center;align-items:center;pointer-events:none;z-index:2}.dl-bar>*{pointer-events:auto}.dl-bar button,.dl-bar a{font:bold 17px "Trebuchet MS",sans-serif;color:#26204c;background:#fcf4e0;border:0;border-radius:6px;padding:12px 20px;min-height:44px;box-sizing:border-box;cursor:pointer;text-decoration:none;box-shadow:0 3px 0 #b8a888}.dl-bar :focus-visible{outline:3px solid #d83048}.dl-bar [hidden],.dl-note[hidden]{display:none}.dl-note{position:fixed;left:50%;top:14px;transform:translateX(-50%);box-sizing:border-box;width:min(640px,94vw);margin:0;font:16px/1.4 "Trebuchet MS",sans-serif;color:#26204c;background:#fcf4e0;border-radius:6px;padding:12px 16px;pointer-events:none;z-index:2}`);
  bar.append(vr, send, lt, yes, menu, no, rt); host.root.append(st, bar, note); host.tell = t => { note.textContent = t || ''; note.hidden = !t; }; const { G, enter, input } = door; vr.onclick = enter; send.href = SEND; menu.onclick = () => { if (G.state === 'play') G.pause(); }; yes.onclick = () => G.answer = 1; no.onclick = () => G.answer = -1; const press = (b, v) => { b.onpointerdown = () => input.push = v; b.onpointerup = b.onpointerleave = () => input.push = 0; }; press(lt, -1); press(rt, 1);
  const on = () => G.state === 'play', asked = () => on() && !!G.now?.yes, lean = v => ({ text: v < 0 ? 'Lean left' : 'Lean right', on: () => on() && !!G.s.flats, down: () => { input.push = v; }, up: () => { input.push = 0; } });
  const pad = handheld(host.root, { skin: { page: '#1c1848', ink: '#26204c', face: '#fcf4e0', edge: '#3060b8', main: '#d83048', mainink: '#fcf4e0', well: '#3060b866', font: '"Trebuchet MS",sans-serif' }, stick: { menu: () => !on(), nav: (x, y) => { input.edge[x ? x < 0 ? 'ArrowLeft' : 'ArrowRight' : y < 0 ? 'ArrowUp' : 'ArrowDown'] = 1; }, to: (x, y) => { input.stick.x = x; input.stick.y = y; } },
    keys: { a: { text: () => on() ? 'Jump' : 'Choose', down: () => { if (on()) { input.edge.Tap = 1; input.tap = 'pad'; } else input.edge.Enter = 1; }, up: () => { input.tap = null; } }, b: { text: 'Yes', on: asked, down: () => { G.answer = 1; } }, c: { text: 'No', on: asked, down: () => { G.answer = -1; } }, l1: lean(-1), l2: lean(1), menu: { text: 'Menu', on, down: () => G.pause() } } });
  host.buttons = () => { const play = G.state === 'play', t = input.device === 'touch'; bar.style.justifyContent = play && !t ? 'flex-end' : 'center'; bar.style.padding = '0 16px'; menu.hidden = !play; yes.hidden = no.hidden = !(play && G.now?.yes && t); lt.hidden = rt.hidden = !(play && t && G.s.flats); if (PHONE) { menu.hidden = yes.hidden = no.hidden = lt.hidden = rt.hidden = true; pad(); } if (play && G.time - G.t0 > 1) { vr.hidden = true; send.hidden = true; if (!QUEST) host.tell(''); } else if (!play) { vr.hidden = !G.vrDoor; send.hidden = !!G.vrDoor || t; } };
  (async () => { const bad = await check(); G.vrDoor = !bad || QUEST ? enter : null; if (bad && !PHONE) host.tell(bad); if (G.state === 'menu') G.mainMenu(); })();
}
