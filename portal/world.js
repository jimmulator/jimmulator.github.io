// The place on the other side: a small meadow on a rock in the sky, at the end of the day. All of it is made here in code.
// Sizes are metres and the door stands at the origin.
import * as THREE from './three.min.js';
import { material, HALF, SPRING } from './door.js';

let seed = 7;
const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const SUN = new THREE.Vector3(-.5145, .35, -.8478).normalize();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Collects shapes into one mesh, with the light already painted on.
class Pile {
  constructor() { this.p = []; this.c = []; this.f = []; }
  add(geo, color, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, glow = 0, sway = null, tint = null } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const s = Array.isArray(size) ? V(...size) : V(size, size, size);
    g.applyMatrix4(new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), s));
    const q = g.attributes.position.array, a = V(), b = V(), d = V(), n = V(), base = new THREE.Color(color), c = new THREE.Color();
    for (let i = 0; i < q.length; i += 9) {
      a.fromArray(q, i); b.fromArray(q, i + 3); d.fromArray(q, i + 6);
      n.crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize();
      const sun = Math.max(0, n.dot(SUN)), up = n.y * .5 + .5;
      const mid = a.clone().add(b).add(d).divideScalar(3);
      c.copy(base); if (tint) tint(c, mid, n);
      c.convertLinearToSRGB();
      const lit = glow ? [1, 1, 1] : [.42 + .2 * up + .75 * sun, .42 + .22 * up + .48 * sun, .56 + .26 * up + .22 * sun];
      for (const v of [a, b, d]) {
        this.p.push(v.x, v.y, v.z); this.c.push(c.r * lit[0], c.g * lit[1], c.b * lit[2]);
        this.f.push(glow, sway === null ? 0 : Math.max(0, v.y - sway));
      }
    }
    return this;
  }
  mesh(kind) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('fx', new THREE.Float32BufferAttribute(this.f, 2));
    const m = new THREE.Mesh(g, material(kind)); m.frustumCulled = false; return m;
  }
}

const cone = (r, h, n = 5) => new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0);
const post = (a, b, h, n = 6) => new THREE.CylinderGeometry(b, a, h, n).translate(0, h / 2, 0);
const lump = (detail = 1, rough = .2) => {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join();
    if (!seen.has(k)) seen.set(k, 1 + rnd(-rough, rough));
    const s = seen.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s);
  }
  return g;
};

// A flat-topped rock with a ragged underside
function island(pile, x, y, z, R, depth) {
  const N = 22, rings = [[0, 0], [.45, 0], [.85, 0], [1, -.03], [.93, -.16], [.62, -.5], [.3, -.8], [0, -1]], pts = [];
  const wob = Array.from({ length: N }, () => rnd(.88, 1.12));
  for (const [r, d] of rings) for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, k = r * R * (r > .5 ? wob[i] : 1) * (d < -.1 ? rnd(.85, 1.15) : 1);
    pts.push([Math.cos(a) * k, d * depth * (d < -.1 ? rnd(.85, 1.15) : 1), Math.sin(a) * k]);
  }
  const v = [];
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, a = pts[r * N + i], b = pts[r * N + j], c = pts[(r + 1) * N + i], d = pts[(r + 1) * N + j];
    v.push(...a, ...b, ...c, ...b, ...d, ...c);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  pile.add(g, '#5f7f55', { at: [x, y, z], tint: (c, m, n) => n.y > .6 ? c.offsetHSL(rnd(-.02, .02), 0, rnd(-.02, .02)) : c.set('#7b5668').offsetHSL(0, 0, rnd(-.03, .03)) });
}

function tree(pile, x, y, z, s) {
  pile.add(post(.1, .05, 1.3), '#6d4650', { at: [x, y, z], size: s, turn: [rnd(-.1, .1), 0, rnd(-.1, .1)] });
  for (const [dx, dy, dz, r] of [[0, 1.6, 0, .62], [.4, 1.35, .1, .42], [-.35, 1.4, -.2, .45], [.05, 2.05, .1, .4]])
    pile.add(lump(1, .12), '#d9607a', { at: [x + dx * s, y + dy * s, z + dz * s], size: [r * s, r * s * .8, r * s], sway: y + s, tint: c => c.offsetHSL(rnd(-.02, .03), 0, rnd(-.04, .04)) });
}

export function buildWorld() {
  const world = new THREE.Group(), pile = new Pile();

  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), material('SKYDOME'));
  for (const [k, n] of [['color', 3], ['fx', 2]]) dome.geometry.setAttribute(k, new THREE.BufferAttribute(new Float32Array(dome.geometry.attributes.position.count * n), n));
  dome.frustumCulled = false; dome.renderOrder = 5; world.add(dome);

  island(pile, 0, 0, 0, 9, 9);
  for (const [x, y, z, r] of [[-17, 2, -24, 4.5], [15, -3, -20, 5], [26, 7, -44, 8], [-34, 9, -52, 9], [4, 5, -70, 7], [-24, -4, 14, 6], [20, 4, 24, 6], [-6, 8, 44, 8]]) {
    island(pile, x, y, z, r, r * 1.1);
    for (let i = 0; i < 4; i++) { const a = rnd(6.28), d = rnd(r * .65); tree(pile, x + Math.cos(a) * d, y, z + Math.sin(a) * d, rnd(1.2, 2)); }
  }

  // Stepping stones from the door, both ways
  for (let i = 0; i < 11; i++) for (const way of [-1, 1])
    pile.add(new THREE.CylinderGeometry(rnd(.2, .28), .3, .05, 7), '#a98f98', { at: [Math.sin(i * .8) * .16, .012, way * (.55 + i * .62)], turn: [0, rnd(6), 0] });

  // Grass, thinner on the path
  const blade = cone(.016, 1, 3);
  for (let i = 0; i < 2600; i++) {
    const a = rnd(6.283), d = Math.sqrt(rnd(1)) * 7.6, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.abs(x) < .42 && rnd(1) < .94) continue;
    pile.add(blade, rnd(1) < .5 ? '#7fa565' : '#a9b56b', { at: [x, -.01, z], size: [1, rnd(.1, .34), 1], turn: [rnd(-.3, .3), rnd(3), rnd(-.3, .3)], sway: .05 });
  }

  // Lantern flowers, close enough to crouch beside
  for (let i = 0; i < 46; i++) {
    const side = rnd(1) < .5 ? -1 : 1, z = rnd(-6, 6), x = side * rnd(.6, i < 26 ? 1.7 : 5), h = rnd(.22, .62), lean = rnd(-.12, .12);
    if (Math.abs(z) < .35 || Math.hypot(x, z) > 7.5) continue;
    pile.add(post(.012, .007, h, 4), '#5d8a6a', { at: [x, 0, z], turn: [0, 0, lean], sway: .1 });
    const col = ['#8ff0e0', '#ffc37a', '#ff9fc0'][i % 3];
    pile.add(new THREE.SphereGeometry(.05, 6, 5), col, { at: [x - lean * h, h, z], size: [1, 1.35, 1], glow: 1, sway: .1 });
    for (let k = 0; k < 5; k++) pile.add(cone(.022, .1, 3), col, { at: [x - lean * h, h - .02, z], turn: [Math.sin(k * 1.257) * 2.1, 0, Math.cos(k * 1.257) * 2.1], glow: .3, sway: .1 });
  }

  for (const [x, z, s] of [[-3.4, -4.2, 1.5], [3.9, -5.2, 1.8], [-5.2, 2.4, 1.6], [4.4, 3.8, 1.5]]) tree(pile, x, 0, z, s);
  for (const [x, z, s] of [[1.7, -2.5, .34], [2.1, -2.2, .2], [-1.9, -1.5, .26], [-2.4, 3, .5], [1.6, 2.2, .24]]) pile.add(lump(1, .18), '#8a7480', { at: [x, s * .3, z], size: [s, s * .75, s] });

  // The sea of cloud below
  for (let i = 0; i < 230; i++) {
    const a = rnd(6.283), d = 12 + Math.sqrt(rnd(1)) * 180, s = rnd(6, 15) * (.6 + d / 130);
    pile.add(lump(1, .1), '#f3b6b4', { at: [Math.cos(a) * d, -19 - rnd(5), Math.sin(a) * d], size: [s, s * .33, s] });
  }
  world.add(pile.mesh());

  // Fireflies
  const flies = new THREE.BufferGeometry(), n = 60, pos = new Float32Array(n * 3), home = [];
  for (let i = 0; i < n; i++) home.push([rnd(-4, 4), rnd(.3, 2), rnd(-5, 5), rnd(6.28)]);
  flies.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  flies.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  flies.setAttribute('fx', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const swarm = new THREE.Points(flies, material('FLIES')); swarm.frustumCulled = false; world.add(swarm);

  const sea = whale(); world.add(sea);

  world.userData.step = t => {
    home.forEach(([x, y, z, p], i) => { pos[i * 3] = x + Math.sin(t * .5 + p) * .5; pos[i * 3 + 1] = y + Math.sin(t * .9 + p * 3) * .2; pos[i * 3 + 2] = z + Math.cos(t * .4 + p * 2) * .5; });
    flies.attributes.position.needsUpdate = true;
    // It comes round about every minute and a half, and is in sight of the door when you first look
    const a = t * .07 + 2.75, R = 21;
    sea.position.set(Math.sin(a) * R, 5 + Math.sin(t * .2) * 1.2, Math.cos(a) * R);
    sea.rotation.set(0, a - Math.PI / 2, .12, 'YXZ');
  };
  return world;
}

// A whale that swims in air. It faces -z.
function whale() {
  const pile = new Pile(), body = new THREE.SphereGeometry(1, 14, 10).rotateX(Math.PI / 2), p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i), k = z > 0 ? 1 - .72 * z * z : 1;
    p.setXYZ(i, p.getX(i) * 1.25 * k, p.getY(i) * 1.1 * k + (z > 0 ? z * z * .35 : 0), z * (z > 0 ? 5 : 3.2));
  }
  pile.add(body, '#4a5f98', { tint: (c, m) => { if (m.y < -.25) c.set(Math.abs(Math.sin(m.x * 9)) > .4 ? '#f0c9c0' : '#d9a9ad'); } });
  const fin = pts => { const v = []; for (let i = 1; i < pts.length - 1; i++) v.push(...pts[0], ...pts[i], ...pts[i + 1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g; };
  for (const s of [-1, 1]) {
    pile.add(fin([[s * .9, -.4, -1.5], [s * 2.6, -.7, -.6], [s * 3.5, -.8, .6], [s * 2.2, -.7, .3], [s * .9, -.4, -.3]]), '#5b71aa');
    pile.add(fin([[0, .35, 4.6], [s * .9, .4, 5.2], [s * 1.8, .45, 6.2], [s * .8, .4, 5.9], [0, .35, 5.6]]), '#5b71aa');
    pile.add(new THREE.SphereGeometry(.09, 6, 5), '#fff3cf', { at: [s * 1.03, -.05, -1.9], glow: .6 });
  }
  for (let i = 0; i < 16; i++) pile.add(new THREE.SphereGeometry(.05, 5, 4), '#8ff0e0', { at: [(i % 2 ? 1 : -1) * (1.0 - i * .025), .55 - Math.abs(i - 6) * .01, -1.6 + i * .24], glow: 1 });
  return pile.mesh('WHALE');
}

// The stone arch. It belongs to your room as much as to the other side, so it is always drawn.
export function buildFrame() {
  const pile = new Pile(), W = .17, D = .26, inner = HALF - .012, blocks = [];
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) blocks.push([s * (inner + W / 2), SPRING / 5 * (i + .5), 0, W, SPRING / 5]);
  const N = 9, mid = inner + W / 2, len = Math.PI * (inner + W) / N;
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * Math.PI; blocks.push([Math.cos(a) * mid, SPRING + Math.sin(a) * mid, a, W, len]); }
  blocks.forEach(([x, y, a, w, h], i) => {
    const key = i === 10 + (N - 1) / 2;
    // Wedges, so the arch closes without gaps on the outside or overlaps on the inside
    const g = new THREE.BoxGeometry(w + (key ? .05 : 0), h - .008, D + (key ? .05 : rnd(-.02, .02)));
    if (i >= 10) { const p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getX(k) < 0) p.setY(k, p.getY(k) * inner / (inner + W)); if (key) g.translate(.025, 0, 0); }
    pile.add(g, '#a3909c', { at: [x, y, 0], turn: [0, 0, a], tint: c => c.offsetHSL(0, 0, i % 2 ? .015 : -.02) });
    for (const f of [-1, 1]) {
      const m = new THREE.OctahedronGeometry(key ? .04 : .017);
      pile.add(m, key ? '#8ff0e0' : '#ffc37a', { at: [x + (key ? 0 : 0), y + (key ? .02 : 0), f * (D / 2 + (key ? .03 : .008))], size: [1, 1, .5], glow: 1 });
    }
  });
  pile.add(new THREE.BoxGeometry(HALF * 2 + W * 2 + .06, .02, D + .1), '#8d7a88', { at: [0, .0, 0] });
  return pile.mesh('HERE');
}
