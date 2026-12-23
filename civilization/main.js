// The page, the camera session, light, and fingers.
//
// iPhone Safari has no WebXR. "Open on my table" opens this same page inside an App Clip that does have it: Needle Go, or
// HelloXR as the second try. Anywhere WebXR already works, the page starts it directly. Both clips draw through the page's
// own canvas, so the canvas has to be sized by hand while a session runs. (All of this is proven in ../portal.)
import * as THREE from './three.min.js';
import { makeTown, AGES } from './town.js';
import { smooth } from './land.js';
import { night } from './models.js';
import { startSound, quiet, soundState } from './sound.js';

const $ = id => document.getElementById(id), show = (id, on) => { $(id).hidden = !on; };
const ua = navigator.userAgent;
const CLIP = /NeedleAppClip\/|NeedleGo\//i.test(ua);
const IOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);

const SCREEN_ONLY = 'screenOnly' in document.documentElement.dataset;       // a private copy, which the clip could not open
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setClearColor(0, 0); renderer.xr.enabled = true;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const dpr = () => Math.min(2, devicePixelRatio || 1);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .02, 40);

// ---- What is on the table -------------------------------------------------------------------------------------------

let sayUntil = 0, sayTop = false;
function say(text, important) {
  if (!text) { show('say', false); sayUntil = 0; return; }
  if (!important && performance.now() < sayUntil && sayTop) return;
  $('say').textContent = text; show('say', true); sayTop = !!important; sayUntil = performance.now() + 2600 + text.length * 55;
}
const news = (text, important) => { if (state.mode !== 'page' && state.placed) say(text, important); };
let town = makeTown(news);
const world = new THREE.Group(); world.add(town.group); scene.add(world);        // world: where it is, how big, which way
const table = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .3 })); table.receiveShadow = true; table.position.y = .001; world.add(table);
const contact = new THREE.Mesh(new THREE.CircleGeometry(1.16, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;void main(){gl_FragColor=vec4(0.,0.,0.,.42*smoothstep(1.14,.95,length(p)));}' })); contact.position.y = .0005; world.add(contact);
const sky = new THREE.HemisphereLight(0xffffff, 0xffffff, 2), sun = new THREE.DirectionalLight(0xffffff, 3);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; world.add(sky, sun, sun.target);
const spot = new THREE.Group(), dash = new THREE.MeshBasicMaterial({ color: '#fffaf0', transparent: true, opacity: .95, depthTest: false });
spot.add(new THREE.Mesh(new THREE.RingGeometry(.94, 1.015, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c8412f', transparent: true, opacity: .8, depthTest: false })));          // shows on pale and dark tables
for (let i = 0; i < 24; i++) spot.add(new THREE.Mesh(new THREE.RingGeometry(.955, 1, 6, 1, i / 24 * Math.PI * 2, .17).rotateX(-Math.PI / 2), dash)); spot.children.forEach((m, i) => { m.renderOrder = i ? 6 : 5; }); spot.visible = false; scene.add(spot);

const DAY = { sun: new THREE.Color('#fff0d2'), low: new THREE.Color('#ffa262'), moon: new THREE.Color('#8ea8ff'), sky: new THREE.Color('#dcebff'), dark: new THREE.Color('#4a5aa8'), ground: new THREE.Color('#cbb48e'), black: new THREE.Color('#1c2140') };
function light(size) {
  const a = town.day * Math.PI * 2, h = Math.sin(a), day = smooth(-.12, .3, h), b = h > 0 ? a : a - Math.PI;
  town.light = day; night.value = 1 - smooth(-.1, .28, h);
  sun.position.set(Math.cos(b) * 2.2, .5 + Math.abs(h) * 2.1, .95); const edge = smooth(0, .16, Math.abs(h));
  if (h > 0) { sun.color.copy(DAY.low).lerp(DAY.sun, smooth(.1, .55, h)); sun.intensity = 3.3 * edge; } else { sun.color.copy(DAY.moon); sun.intensity = 1.1 * edge; }
  sky.color.copy(DAY.dark).lerp(DAY.sky, day); sky.groundColor.copy(DAY.black).lerp(DAY.ground, day); sky.intensity = .85 + 1.05 * day;
  table.material.opacity = (h > 0 ? .34 : .16) * edge;
  if (sun.userData.size !== size) { sun.userData.size = size; const c = sun.shadow.camera; c.left = c.bottom = -1.3 * size; c.right = c.top = 1.3 * size; c.near = .3 * size; c.far = 5.5 * size; c.updateProjectionMatrix(); sun.shadow.normalBias = .006 * size; }
}

const state = window.civ = { mode: 'page', placed: true, fps: 0, space: '-', hits: 'none yet', session: null, error: '', town, world, size: .22, rise: 1, lastPoke: null, taps: '-' };

// ---- The page -------------------------------------------------------------------------------------------------------

let canAR = false, triedClip = false;
function buttons() {
  const { mode, placed } = state, page = mode === 'page', ar = mode === 'ar', play = mode === 'flat' || ar && placed;
  show('title', page); show('open', page && !canAR && IOS && !CLIP && !SCREEN_ONLY); show('enter', page && canAR); show('look', page);
  show('other', page && triedClip && !canAR); show('place', ar && !placed && aimed); show('move', ar && placed); show('fast', play); show('count', play);
  $('fast').textContent = town.speed > 1 ? 'Normal speed' : 'Speed up time';
}
const here = location.origin + location.pathname;
$('open').href = 'https://appclip.apple.com/id?p=tools.needle.launch-app.Clip&url=' + encodeURIComponent(here);
$('other').href = 'https://helloxr.app/?to=' + encodeURIComponent(here);
// A plain link: iOS only shows the clip for a real tap, with nothing in between
$('open').addEventListener('click', () => {
  triedClip = true;
  setTimeout(() => { buttons(); say('If nothing opened, tap once more. It has to be in Safari itself, not inside another app.', 1); }, 1800);
});
async function checkAR() {
  try { canAR = !!(await navigator.xr?.isSessionSupported('immersive-ar')); } catch (e) { state.error = 'check: ' + e.message; }
  buttons(); if (!canAR && CLIP) say('The camera is not ready yet. Close this and open it again.', 1);
}

// ---- The camera session ---------------------------------------------------------------------------------------------

let hitSource = null, starting = false, aimed = false, seen = 0, aimStart = 0, lastPlace = 0, aimText = '';

async function enter() {
  if (starting || state.session) return;
  starting = true; state.error = ''; say('Starting the camera', 1);
  try {
    const session = await navigator.xr.requestSession('immersive-ar', { optionalFeatures: ['local-floor', 'hit-test', 'dom-overlay'], domOverlay: { root: $('ui') } });
    state.session = session; session.addEventListener('end', leave); session.addEventListener('select', select);
    let type = 'local-floor'; try { await session.requestReferenceSpace(type); } catch { type = 'local'; }
    state.space = type; renderer.xr.setReferenceSpaceType(type); await renderer.xr.setSession(session);
    try { hitSource = await session.requestHitTestSource({ space: await session.requestReferenceSpace('viewer') }); state.hits = 'waiting'; } catch (e) { state.hits = 'not available: ' + e.message; }
    document.documentElement.classList.add('ar'); document.body.classList.add('ar'); state.mode = 'ar';
    begin();
    aim();
  } catch (e) { state.error = 'start: ' + e.message; say('The camera did not start. ' + e.message, 1); state.session?.end().catch(() => {}); }
  starting = false; buttons();
}
function leave() {
  hitSource = null; state.session = null; state.mode = 'page'; state.placed = true; spot.visible = false; fingers.clear();
  document.documentElement.classList.remove('ar'); document.body.classList.remove('ar'); quiet(); say(''); view(); buttons();
}
function aim() { state.placed = false; aimed = false; seen = 0; aimText = ''; aimStart = performance.now(); buttons(); }
function place() {
  if (state.mode !== 'ar' || state.placed || !aimed || performance.now() - lastPlace < 600) return;
  state.placed = true; state.rise = 0; fingers.clear(); world.position.copy(spot.position); world.rotation.y = spot.rotation.y; startSound(); buttons();
  say('Give them a minute. Then poke something.', 1);
}

let lastTouchUI = -1e9, lastTap = -1e9;
$('ui').addEventListener('beforexrselect', e => { if (e.target.closest?.('button,a')) e.preventDefault(); });
$('ui').addEventListener('pointerdown', () => { lastTouchUI = performance.now(); });
$('enter').onclick = () => { startSound(); enter(); };
$('place').onclick = place;
$('move').onclick = () => { lastPlace = performance.now(); aim(); };
$('fast').onclick = () => { town.speed = town.speed > 1 ? 1 : 5; buttons(); };
$('info').onclick = () => { show('details', $('details').hidden); details(); };
// Inside the clip the tap that opened it already counts as permission
if (CLIP) navigator.xr?.addEventListener?.('sessiongranted', enter);

const v = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(), want = new THREE.Vector3(), eye = new THREE.Vector3();
const hint = t => { if (t !== aimText) { aimText = t; say(t, 1); } sayUntil = Infinity; };
function aimTown(xr, pose, dt) {
  const { position: p, orientation: o } = pose.transform; let found = false;
  if (hitSource) for (const r of xr.getHitTestResults(hitSource)) {
    const h = r.getPose(renderer.xr.getReferenceSpace())?.transform; if (!h) continue;
    up.set(0, 1, 0).applyQuaternion(q.set(h.orientation.x, h.orientation.y, h.orientation.z, h.orientation.w));
    // A flat top below the phone, near enough to be yours
    if (Math.abs(up.y) > .9 && h.position.y < p.y - .08 && Math.hypot(h.position.x - p.x, h.position.y - p.y, h.position.z - p.z) < 3) { found = true; want.set(h.position.x, h.position.y, h.position.z); state.hits = 'found a flat top ' + (p.y - h.position.y).toFixed(2) + ' m below'; break; }
    state.hits = 'found something, not flat';
  }
  if (!found && !seen && performance.now() - aimStart > 9000) {
    // Nothing found for a while: guess a table under the phone, so nobody is stuck
    v.set(0, 0, -1).applyQuaternion(q.set(o.x, o.y, o.z, o.w)); const d = .4 / Math.max(.45, -v.y), y = p.y - .4;
    want.set(p.x + v.x * d, y, p.z + v.z * d); found = true; if (!state.hits.includes('guess')) state.hits += ', guessing'; hint('I can\'t see the table yet. More light helps, or put it here anyway.');
  } else if (found) { seen = performance.now(); hint(p.y - want.y > 1 ? 'That looks like the floor. Aim at your table, or use the floor.' : 'Good spot? Leave some space around the ring.'); }
  else if (!seen) hint('Point at your table and move the phone slowly from side to side.');
  if (found) { spot.position.lerp(want, aimed ? 1 - Math.exp(-dt * 14) : 1); spot.rotation.y = Math.atan2(p.x - spot.position.x, p.z - spot.position.z); if (!aimed) { aimed = true; buttons(); } }
  spot.visible = aimed; spot.scale.setScalar(state.size);
}

// ---- Fingers: tap to poke, drag to turn, pinch to resize ------------------------------------------------------------

const fingers = new Map(), near = new THREE.Vector3(), far = new THREE.Vector3(), back = new THREE.Matrix4();
let moved = 0, spread = 0, tilt = .62, zoom = 1;
function pokeRay(from, to) {                       // both in room space
  if (state.rise < .9) return; back.copy(world.matrixWorld).invert(); from.applyMatrix4(back); to.applyMatrix4(back);
  state.lastPoke = town.poke(from, to.sub(from).normalize());
}
function tap(x, y) {
  if (state.mode === 'page' || performance.now() - lastTap < 90) return; lastTap = performance.now(); state.taps = 'screen';
  if (!state.placed) return place(); startSound();
  const cam = state.session ? renderer.xr.getCamera().cameras[0] ?? camera : camera; if (!cam) return;
  const nx = x / innerWidth * 2 - 1, ny = 1 - y / innerHeight * 2, m = back.copy(cam.projectionMatrix).invert().premultiply(cam.matrixWorld);
  near.set(nx, ny, -1).applyMatrix4(m); far.set(nx, ny, .5).applyMatrix4(m); pokeRay(near, far);
}
// Some AR browsers report taps on the picture only this way
function select(e) {
  if (performance.now() - lastTouchUI < 500 || performance.now() - lastTap < 500 || fingers.size) return;
  if (!state.placed) return place();
  const t = e.frame.getPose(e.inputSource.targetRaySpace, renderer.xr.getReferenceSpace())?.transform; if (!t) return;
  lastTap = performance.now(); state.taps = 'session'; const { position: p, orientation: o } = t;
  near.set(p.x, p.y, p.z); far.set(0, 0, -1).applyQuaternion(q.set(o.x, o.y, o.z, o.w)).add(near); pokeRay(near, far);
}
const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
addEventListener('pointerdown', e => {
  if (e.target.closest?.('button,a') || state.mode === 'page') return;
  if (!fingers.size) moved = 0; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) { spread = gap(); moved = 99; }
});
addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; moved += Math.hypot(dx, dy);
  if (fingers.size === 2) { const g = gap(), k = g / (spread || g); spread = g; if (state.mode === 'ar') state.size = Math.min(.7, Math.max(.09, state.size * k)); else zoom = Math.min(1.5, Math.max(.35, zoom / k)); }
  else if (moved > 9 && state.placed) { world.rotation.y += dx * .008; if (state.mode === 'flat') tilt = Math.min(1.35, Math.max(.16, tilt + dy * .005)); }
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (!fingers.delete(e.pointerId)) return; if (n === 'pointerup' && !fingers.size && moved < 9) tap(e.clientX, e.clientY); });

// ---- Without a camera -----------------------------------------------------------------------------------------------

function view() {
  world.position.set(0, 0, 0); state.rise = 1; if (state.session) return;
  renderer.setPixelRatio(dpr()); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', view);
// The page shows a town that has been going for a while. Playing starts from empty land, and the first one is kept after that.
function begin() {
  if (state.started) return; state.started = true; const old = town; town = state.town = makeTown(news);
  world.add(town.group); world.remove(old.group); old.group.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
}
$('look').onclick = () => { begin(); state.mode = 'flat'; world.rotation.y = 0; startSound(); say('Poke things. Drag to turn it.', 1); buttons(); };

// ---- Every frame ----------------------------------------------------------------------------------------------------

let last = 0, frames = 0, since = 0;
function tick(ms, xr) {
  const dt = Math.min(.1, (ms - last) / 1000 || 0); last = ms; let size = 1;
  if (state.session) {
    // The clips draw through the canvas, so its size is the picture's size
    if (CLIP) { const w = Math.floor(innerWidth * dpr()), h = Math.floor(innerHeight * dpr()); if (Math.abs(canvas.width - w) > 2 || Math.abs(canvas.height - h) > 2) { canvas.width = w; canvas.height = h; } }
    const pose = state.mode === 'ar' && xr?.getViewerPose(renderer.xr.getReferenceSpace());
    if (!pose) { world.visible = spot.visible = false; renderer.render(scene, camera); return; }
    if (!state.placed) aimTown(xr, pose, dt); else spot.visible = false;
    world.visible = state.placed; size = state.size; const p = (pose.views[0] ?? pose).transform.position; eye.set(p.x, p.y, p.z);
  } else {
    world.visible = true; if (state.mode === 'page') world.rotation.y += dt * .12;
    const portrait = camera.aspect < 1, d = (portrait ? 3.05 / camera.aspect * .8 : 3.3) * zoom, a = state.mode === 'page' ? .5 : tilt;
    camera.position.set(0, .12 + Math.sin(a) * d, Math.cos(a) * d); camera.lookAt(0, state.mode === 'page' ? .1 : .12, 0); eye.copy(camera.position);
  }
  state.rise = Math.min(1, state.rise + dt / 1.6); const k = 1 - state.rise, r = 1 + 2.2 * (-k) ** 3 + 1.2 * k * k;      // a small overshoot
  world.scale.setScalar(size); town.group.scale.y = Math.max(.001, r); light(size); world.updateMatrixWorld(true);
  if (world.visible) town.step(dt, state.mode === 'page' ? null : world.worldToLocal(v.copy(eye)));
  renderer.render(scene, camera);
  if (performance.now() > sayUntil && !$('say').hidden) show('say', false);
  frames++; if (ms - since > 500) { state.fps = Math.round(frames * 1000 / (ms - since)); frames = 0; since = ms; details(); $('count').textContent = `Year ${town.year.toLocaleString('en')} · ${town.pop.toLocaleString('en')} ${town.pop === 1 ? 'person' : 'people'} · ${AGES[town.age]}`; }
}
function details() {
  if ($('details').hidden) return; const f = n => n.toFixed(2), d = world.position;
  $('details').textContent = ['Page version 1, ' + (CLIP ? (ua.match(/Needle(AppClip|Go)\/[\w.]*/i)?.[0] ?? 'Needle') : IOS ? 'Safari or other iOS browser' : 'other browser'),
    `WebXR ${navigator.xr ? 'yes' : 'no'}, AR ${canAR ? 'yes' : 'no'}, session ${state.session ? 'running' : 'none'}`, `Frames a second ${state.fps}, picture ${canvas.width} x ${canvas.height}`,
    `Tracking space ${state.space}`, `Surfaces: ${state.hits}`, `You ${f(eye.x)} ${f(eye.y)} ${f(eye.z)}`, `Town ${f(d.x)} ${f(d.y)} ${f(d.z)}, ${Math.round(state.size * 200)} cm wide`,
    `Taps from ${state.taps}, last hit ${state.lastPoke ?? 'nothing'}`, `Sound ${soundState()}`, state.error && 'Error ' + state.error].filter(Boolean).join('\n');
}
addEventListener('error', e => { state.error = e.message; });
addEventListener('unhandledrejection', e => { state.error = String(e.reason?.message ?? e.reason); });

if (!CLIP) { town.skip(150); town.day = .12; }
view(); buttons(); checkAR(); state.draw = tick; state.cam = camera; state.loop = on => renderer.setAnimationLoop(on ? tick : null);
state.loop(true);
