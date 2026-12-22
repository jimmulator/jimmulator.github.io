// The page, the camera session, and where you are.
//
// iPhone Safari has no WebXR. "Open in my room" opens this same page inside an App Clip that does have it: Needle Go, or
// HelloXR as the second try. Anywhere WebXR already works, the page starts it directly. Both clips draw through the page's
// own canvas, so the canvas has to be sized by hand while a session runs.
import * as THREE from './three.min.js';
import { shared, crossed } from './door.js';
import { buildWorld, buildFrame } from './world.js';
import { startSound, sound, quiet, soundState } from './sound.js';

const $ = id => document.getElementById(id), show = (id, on) => { $(id).hidden = !on; };
const ua = navigator.userAgent;
const CLIP = /NeedleAppClip\/|NeedleGo\//i.test(ua);
const IOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);

const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setClearColor(0, 0);
renderer.xr.enabled = true;
const dpr = () => Math.min(2, devicePixelRatio || 1);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .01, 1000);

const door = new THREE.Group(), world = buildWorld(), frame = buildFrame();
door.add(world, frame); scene.add(door);
const floor = new THREE.GridHelper(14, 28, 0x3c4a80, 0x222c54); floor.position.y = -.03; scene.add(floor);

const state = window.door = {
  mode: 'page', inside: false, placed: true, opened: 0, crossings: 0, fps: 0,
  space: '-', hits: 'none yet', session: null, error: '', eye: new THREE.Vector3(), door, shared,
};

// ---- The page -------------------------------------------------------------------------------------------------------

function say(text) { $('say').textContent = text; show('say', !!text); }

let canAR = false;
function buttons() {
  const { mode, placed } = state, page = mode === 'page', ar = mode === 'ar';
  show('title', page);
  show('open', page && !canAR && IOS && !CLIP);
  show('enter', page && canAR);
  show('look', page);
  show('other', page && triedClip && !canAR);
  show('walk', mode === 'walk');
  show('place', ar && !placed);
  show('move', ar && placed);
}

let triedClip = false;
const here = location.origin + location.pathname;
$('open').href = 'https://appclip.apple.com/id?p=tools.needle.launch-app.Clip&url=' + encodeURIComponent(here);
$('other').href = 'https://helloxr.app/?to=' + encodeURIComponent(here);
// A plain link: iOS only shows the clip for a real tap, with nothing in between
$('open').addEventListener('click', () => {
  triedClip = true;
  setTimeout(() => { buttons(); say('If nothing opened, tap once more. It has to be in Safari itself, not inside another app.'); }, 1800);
});

async function checkAR() {
  try { canAR = !!(await navigator.xr?.isSessionSupported('immersive-ar')); } catch (e) { state.error = 'check: ' + e.message; }
  buttons();
  if (!canAR && CLIP) say('The camera is not ready yet. Close this and open it again.');
}

// ---- The camera session --------------------------------------------------------------------------------------------

let hitSource = null, starting = false, floorY = 0, aimed = false, lastPlace = 0;

async function enter() {
  if (starting || state.session) return;
  starting = true; state.error = ''; say('Starting the camera');
  try {
    const session = await navigator.xr.requestSession('immersive-ar', {
      optionalFeatures: ['local-floor', 'hit-test', 'dom-overlay'], domOverlay: { root: $('ui') },
    });
    state.session = session;
    session.addEventListener('end', leave);
    session.addEventListener('select', () => { if (performance.now() - lastTouchUI > 500) place(); });
    let type = 'local-floor';
    try { await session.requestReferenceSpace(type); } catch { type = 'local'; }
    state.space = type;
    renderer.xr.setReferenceSpaceType(type);
    await renderer.xr.setSession(session);
    try { hitSource = await session.requestHitTestSource({ space: await session.requestReferenceSpace('viewer') }); state.hits = 'waiting'; }
    catch (e) { state.hits = 'not available: ' + e.message; }
    document.documentElement.classList.add('ar'); document.body.classList.add('ar');
    floor.visible = false; state.mode = 'ar';
    aim();
  } catch (e) {
    state.error = 'start: ' + e.message;
    say('The camera did not start. ' + e.message);
    state.session?.end().catch(() => {});
  }
  starting = false; buttons();
}

function leave() {
  hitSource = null; state.session = null; state.mode = 'page';
  document.documentElement.classList.remove('ar'); document.body.classList.remove('ar');
  floor.visible = true; quiet(); say(''); resetPage(); buttons();
}

function aim() {
  state.placed = false; state.inside = false; state.opened = 0; aimed = false; floorY = null;
  say('Point at an open bit of floor, with a few clear steps behind it.');
  buttons();
}

function place() {
  if (state.mode !== 'ar' || state.placed || !aimed || performance.now() - lastPlace < 600) return;
  state.placed = true; prev = null; openAt = clock + .25; startSound();
  say('Walk through it.'); buttons();
}

let lastTouchUI = -1e9;
$('ui').addEventListener('beforexrselect', e => { if (e.target.closest?.('button,a')) e.preventDefault(); });
$('ui').addEventListener('pointerdown', () => { lastTouchUI = performance.now(); });
$('enter').onclick = () => { startSound(); enter(); };
$('place').onclick = place;
$('move').onclick = () => { lastPlace = performance.now(); aim(); };
$('info').onclick = () => show('details', $('details').hidden);
// Inside the clip the tap that opened it already counts as permission
if (CLIP) navigator.xr?.addEventListener?.('sessiongranted', enter);

const v = new THREE.Vector3(), q = new THREE.Quaternion(), want = new THREE.Vector3();
function aimDoor(xr, pose, dt) {
  const { position: p, orientation: o } = pose.transform;
  const ahead = v.set(0, 0, -1).applyQuaternion(q.set(o.x, o.y, o.z, o.w));
  let found = false;
  if (hitSource) {
    const hit = xr.getHitTestResults(hitSource)[0]?.getPose(renderer.xr.getReferenceSpace());
    if (hit) {
      const h = hit.transform.position;
      // Tables and walls are not floor
      if (h.y < p.y - .7) { found = true; floorY = h.y; want.set(h.x, h.y, h.z); state.hits = 'found the floor'; } else state.hits = 'found something, not the floor';
    }
  }
  if (!found) {
    // No surface yet: use the last floor seen, or guess one a phone's height below
    const y = floorY ?? (state.space === 'local-floor' && p.y > .8 ? 0 : p.y - 1.4);
    const flat = Math.hypot(ahead.x, ahead.z) || 1e-3, slope = -ahead.y / flat;
    const d = Math.min(2.6, Math.max(1.2, slope > .05 ? (p.y - y) / slope : 2.6));
    want.set(p.x + ahead.x / flat * d, y, p.z + ahead.z / flat * d);
  }
  door.position.lerp(want, aimed ? 1 - Math.exp(-dt * 14) : 1);
  door.rotation.set(0, Math.atan2(p.x - door.position.x, p.z - door.position.z), 0);
  aimed = true;
}

// ---- Walking about without a camera --------------------------------------------------------------------------------

const me = { yaw: 0, pitch: 0, go: 0 }, keys = {};
function resetPage() {
  door.position.set(0, 0, 0); door.rotation.set(0, 0, 0);
  state.placed = true; state.inside = false; prev = null; openAt = clock + .6; state.opened = 0;
  camera.position.set(0, 1.5, 3.3); me.yaw = me.pitch = 0; size();
}
$('look').onclick = () => { state.mode = 'walk'; camera.position.x = 0; startSound(); say('Drag to look. Hold the button to walk.'); buttons(); };
$('walk').addEventListener('pointerdown', e => { me.go = 1; try { $('walk').setPointerCapture(e.pointerId); } catch {} say(''); });
for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) $('walk').addEventListener(e, () => { me.go = 0; });
let drag = null;
canvas.addEventListener('pointerdown', e => { if (state.mode === 'walk') drag = [e.clientX, e.clientY]; });
addEventListener('pointermove', e => { if (!drag) return; me.yaw += (e.clientX - drag[0]) * .005; me.pitch = Math.max(-1.3, Math.min(1.3, me.pitch + (e.clientY - drag[1]) * .005)); drag = [e.clientX, e.clientY]; });
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { drag = null; });
addEventListener('keydown', e => { keys[e.code] = 1; }); addEventListener('keyup', e => { keys[e.code] = 0; });
addEventListener('blur', () => { me.go = 0; for (const k in keys) keys[k] = 0; });

function size() {
  if (state.session) return;
  renderer.setPixelRatio(dpr()); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 68 : 50; camera.updateProjectionMatrix();
}
addEventListener('resize', size);

// ---- Every frame ----------------------------------------------------------------------------------------------------

let clock = 0, last = 0, prev = null, openAt = .6, frames = 0, since = 0;
const local = new THREE.Vector3(), eye = state.eye;

function tick(ms, xr) {
  const dt = Math.min(.1, (ms - last) / 1000 || 0); last = ms; clock += dt;
  if (state.session) {
    // The clips draw through the canvas, so its size is the picture's size
    if (CLIP) {
      const w = Math.floor(innerWidth * dpr()), h = Math.floor(innerHeight * dpr());
      if (Math.abs(canvas.width - w) > 2 || Math.abs(canvas.height - h) > 2) { canvas.width = w; canvas.height = h; }
    }
    const pose = state.mode === 'ar' && xr?.getViewerPose(renderer.xr.getReferenceSpace());
    if (!pose) { door.visible = false; renderer.render(scene, camera); return; }
    door.visible = true;
    if (!state.placed) aimDoor(xr, pose, dt);
    const at = (pose.views[0] ?? pose).transform.position; eye.set(at.x, at.y, at.z);
  } else {
    if (state.mode === 'walk') {
      const f = me.go || (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      const c = Math.cos(me.yaw), n = Math.sin(me.yaw), p = camera.position;
      p.x += (-n * f + c * s) * dt * 1.4; p.z += (-c * f - n * s) * dt * 1.4;
      const r = Math.hypot(p.x, p.z); if (r > 6.5) { p.x *= 6.5 / r; p.z *= 6.5 / r; }
      camera.rotation.set(me.pitch, me.yaw, 0, 'YXZ');
    } else {
      camera.position.set(Math.sin(clock * .35) * .5, 1.5, 3.7); camera.lookAt(0, camera.aspect < 1 ? 1.25 : 1.1, 0);
    }
    eye.copy(camera.position);
  }

  door.updateMatrixWorld(true);
  shared.uToDoor.value.copy(door.matrixWorld).invert();
  local.copy(eye).applyMatrix4(shared.uToDoor.value);
  if (state.placed) {
    state.opened = Math.max(0, Math.min(1, (clock - openAt) / 1.6));
    if (prev && state.opened > .5 && crossed(prev, local)) {
      state.inside = !state.inside; state.crossings++;
      if (state.mode === 'ar') say(state.inside ? '' : 'Welcome back.');
    }
    (prev ??= new THREE.Vector3()).copy(local);
  }
  const o = state.opened; shared.uOpen.value = o * o * (3 - 2 * o);
  shared.uInside.value = state.inside ? 1 : 0; shared.uTime.value = clock;
  world.visible = state.placed;
  world.userData.step(clock);
  sound(clock, state.placed && state.mode !== 'page', state.inside, Math.hypot(local.x, local.z));
  renderer.render(scene, camera);

  frames++; if (ms - since > 1000) { state.fps = Math.round(frames * 1000 / (ms - since)); frames = 0; since = ms; details(); }
}

function details() {
  if ($('details').hidden) return;
  const p = eye, d = door.position, f = n => n.toFixed(2);
  $('details').textContent = [
    'Page version 1, ' + (CLIP ? (ua.match(/Needle(AppClip|Go)\/[\w.]*/i)?.[0] ?? 'Needle') : IOS ? 'Safari or other iOS browser' : 'other browser'),
    `WebXR ${navigator.xr ? 'yes' : 'no'}, AR ${canAR ? 'yes' : 'no'}, session ${state.session ? 'running' : 'none'}`,
    `Frames a second ${state.fps}, picture ${canvas.width} x ${canvas.height}`,
    `Tracking space ${state.space}`, `Surfaces: ${state.hits}`,
    `You ${f(p.x)} ${f(p.y)} ${f(p.z)}`, `Door ${f(d.x)} ${f(d.y)} ${f(d.z)}`,
    `${state.inside ? 'Other side' : 'Your room'}, crossings ${state.crossings}`, `Sound ${soundState()}`,
    state.error && 'Error ' + state.error,
  ].filter(Boolean).join('\n');
}
addEventListener('error', e => { state.error = e.message; });
addEventListener('unhandledrejection', e => { state.error = String(e.reason?.message ?? e.reason); });

resetPage(); buttons(); checkAR();
renderer.setAnimationLoop(tick);
