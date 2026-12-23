// The slab of land: hill, river, painted ground, cut earth sides, and the river spilling onto your table.
// One unit is the radius of the land. The table is y = 0 and +z faces whoever placed it.
import * as THREE from './three.min.js';

export const BASE = .11, WATER = BASE - .022;
export const HILL = { x: -.56, z: -.54, r: .33, h: .44 };
export const RINGS = [.2, .46, .72], SPOKES = 10;
export const spoke = j => j / SPOKES * Math.PI * 2 + .17;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Streets are drawn on rings and spokes, then bent a little so they do not look ruled
export function bend(r, a, out = {}) {
  const k = r * (1 + .055 * Math.sin(3 * a + 1) + .035 * Math.sin(5 * a + .4));
  out.x = Math.sin(a) * k; out.z = Math.cos(a) * k; return out;
}

const course = [[-.47, -.24], [-.35, .05], [-.41, .33], [-.2, .6], [-.13, 1.06]];
export const river = (() => {
  const pts = [], P = [course[0], ...course, course.at(-1)];
  for (let i = 1; i < P.length - 2; i++) for (let s = 0; s < 6; s++) {
    const t = s / 6, f = k => .5 * (2 * P[i][k] + (P[i + 1][k] - P[i - 1][k]) * t + (2 * P[i - 1][k] - 5 * P[i][k] + 4 * P[i + 1][k] - P[i + 2][k]) * t * t + (3 * P[i][k] - P[i - 1][k] - 3 * P[i + 1][k] + P[i + 2][k]) * t ** 3);
    pts.push([f(0), f(1)]);
  }
  pts.push(course.at(-1)); return pts;
})();
export function toRiver(x, z) {
  let best = 9;
  for (let i = 1; i < river.length; i++) {
    const [ax, az] = river[i - 1], bx = river[i][0] - ax, bz = river[i][1] - az;
    const t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)), dx = x - ax - bx * t, dz = z - az - bz * t, d = dx * dx + dz * dz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
export const toHill = (x, z) => Math.hypot(x - HILL.x, z - HILL.z);
const rim = a => 1 + .018 * Math.sin(5 * a) + .014 * Math.sin(11 * a + 2) + .008 * Math.sin(23 * a);

export function height(x, z) {
  let y = BASE + .007 * Math.sin(x * 7 + 1) * Math.sin(z * 6);
  const m = toHill(x, z) / HILL.r;
  if (m < 1.15) {
    const a = Math.atan2(x - HILL.x, z - HILL.z), rough = 1 + .16 * Math.sin(a * 5 + 1) + .1 * Math.sin(a * 9);
    const k = clamp(1 - m * (.9 + .1 * rough)); let e = k * k * (1.5 - .5 * k) * HILL.h * (1 + .1 * (rough - 1));
    if (m < .15) e -= (.15 - m) * .5;                         // a crater, for those who look closely
    y += e;
  }
  const d = toRiver(x, z); if (d < .075) y -= .055 * (1 - smooth(.03, .075, d)) * (m < 1 ? smooth(.75, 1, m) : 1);
  return y;
}

const SIZE = 1024, SPAN = 2.1, px = v => (v + SPAN / 2) / SPAN * SIZE;

function wild() {
  const c = document.createElement('canvas'); c.width = c.height = SIZE;
  const g = c.getContext('2d'), im = g.createImageData(SIZE, SIZE), d = im.data;
  for (let j = 0, i = 0; j < SIZE; j++) for (let k = 0; k < SIZE; k++, i += 4) {
    const x = k / SIZE * SPAN - SPAN / 2, z = j / SIZE * SPAN - SPAN / 2;
    if (x * x + z * z > 1.12) continue;
    const n = Math.sin(x * 13 + Math.sin(z * 9) * 2) * Math.sin(z * 12 + Math.sin(x * 7) * 2), g2 = Math.random();
    let r = 134 + n * 12 + g2 * 10, gg = 172 + n * 9 + g2 * 10, b = 84 + n * 7 + g2 * 8;
    const m = toHill(x, z) / HILL.r;
    if (m < 1.05) {
      const rock = 1 - smooth(.5, .92, m + n * .06), snow = 1 - smooth(.24, .34, m + n * .07 + g2 * .02), ash = 1 - smooth(.06, .12, m), t = 118 + g2 * 16 + n * 14;
      r += (t + 14 - r) * rock; gg += (t - gg) * rock; b += (t - 6 - b) * rock;
      r += (247 - r) * snow; gg += (249 - gg) * snow; b += (252 - b) * snow;
      r += (70 - r) * ash; gg += (52 - gg) * ash; b += (50 - b) * ash;
    }
    const s = 1 - smooth(.05, .085, toRiver(x, z) + n * .006);
    r += (226 - r) * s; gg += (204 - gg) * s; b += (150 - b) * s;
    d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}

// How the streets look in each age: width, colour, then the line down the middle
const STREET = [null, [.022, '#c9a874'], [.03, '#c8a877'], [.036, '#bdb3a2'], [.042, '#6f7078', '#f4e6b8'], [.044, '#cbc8d6', '#2fb8b0']];

export function makeLand() {
  const group = new THREE.Group(), base = wild();
  const paper = document.createElement('canvas'); paper.width = paper.height = SIZE;
  const ink = paper.getContext('2d'), map = new THREE.CanvasTexture(paper);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;

  // Ground
  const R = 60, A = 168, p = [], uv = [], ix = [], side = [], sc = [], si = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) {
    const a = j / A * Math.PI * 2, r = i / R * rim(a), x = Math.sin(a) * r, z = Math.cos(a) * r;
    p.push(x, height(x, z), z); uv.push(px(x) / SIZE, 1 - px(z) / SIZE);
    if (i < R && j < A) { const q = i * (A + 1) + j; ix.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const ground = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map })); ground.castShadow = ground.receiveShadow = true;

  // Cut sides, in layers of earth
  const layers = [[1, '#7d9b48'], [.88, '#6b4a32'], [.62, '#8f6440'], [.6, '#c08a55'], [.34, '#b87a4a'], [.32, '#7a6a66'], [0, '#5d5254']], c = new THREE.Color();
  for (let l = 0; l < layers.length; l++) for (let j = 0; j <= A; j++) {
    const a = j / A * Math.PI * 2, [t, col] = layers[l], r = rim(a) * (1 - (1 - t) * .035 + (l && l < 6 ? .006 * Math.sin(j * 2.3 + l) : 0)), x = Math.sin(a), z = Math.cos(a);
    const top = height(x * rim(a), z * rim(a)), wave = l && l < 6 ? .006 * Math.sin(a * 6 + l) : 0;
    side.push(x * r, l ? Math.min(top, top * t + wave) : top, z * r); c.set(col); const n = .92 + Math.random() * .14; sc.push(c.r * n, c.g * n, c.b * n);
    if (l && j < A) { const q = (l - 1) * (A + 1) + j; si.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); }
  }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(side, 3)); s.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); s.setIndex(si); s.computeVertexNormals();
  const cut = new THREE.Mesh(s, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); cut.castShadow = cut.receiveShadow = true;

  // Water
  const uni = { uTime: { value: 0 }, uLight: { value: 1 } };
  const wp = [0, WATER, 0], wi = []; for (let j = 0; j <= A; j++) { const a = j / A * Math.PI * 2, R = rim(a), r = R * (height(Math.sin(a) * R, Math.cos(a) * R) < WATER + .004 ? .997 : .955); wp.push(Math.sin(a) * r, WATER, Math.cos(a) * r); if (j < A) wi.push(0, j + 1, j + 2); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setIndex(wi); wg.computeVertexNormals();
  const wm = new THREE.MeshLambertMaterial({ color: 0x3fa9b8 });
  wm.onBeforeCompile = sh => {
    sh.uniforms.uTime = uni.uTime;
    sh.vertexShader = 'varying vec3 vAt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;');
    sh.fragmentShader = 'varying vec3 vAt;uniform float uTime;\n' + sh.fragmentShader.replace('#include <color_fragment>', `
      float w=sin(vAt.x*70.+sin(vAt.z*40.-uTime*3.)*2.)*sin(vAt.z*55.-uTime*4.+sin(vAt.x*50.));
      diffuseColor.rgb+=smoothstep(.72,.95,w)*.45;`);
  };
  const water = new THREE.Mesh(wg, wm); water.receiveShadow = true;

  // The river goes over the edge
  let end = river.length - 1; while (end > 1 && Math.hypot(...river[end - 1]) > rim(Math.atan2(...river[end - 1]))) end--;
  const ea = Math.atan2((river[end][0] + river[end - 1][0]) / 2, (river[end][1] + river[end - 1][1]) / 2), er = rim(ea);
  const spill = new THREE.Group(); spill.rotation.y = ea;
  const shade = body => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uni, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vUv;uniform float uTime,uLight;void main(){${body}\n#include <colorspace_fragment>\n}` });
  const fg = new THREE.PlaneGeometry(.1, 1, 6, 10), fp = fg.attributes.position;
  for (let i = 0; i < fp.count; i++) { const t = .5 - fp.getY(i), fall = WATER * (1 - t * t); fp.setXYZ(i, fp.getX(i) * (1 + t * .25), fall + .002, er - .006 + .045 * Math.sqrt(t)); }
  const falls = new THREE.Mesh(fg, shade('float s=sin(vUv.x*38.+sin(vUv.y*9.+uTime*7.))*.5+.5;float f=smoothstep(.35,1.,s*sin(vUv.y*14.+uTime*13.+vUv.x*21.)*.5+.55-vUv.y*.25);float e=smoothstep(0.,.12,vUv.x)*smoothstep(1.,.88,vUv.x);gl_FragColor=vec4(mix(vec3(.05,.4,.48),vec3(.9,1.,1.),f)*uLight,e*.92);'));
  const pg = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2); pg.scale(.17, 1, .12); pg.translate(0, .0025, er + .085);
  const puddle = new THREE.Mesh(pg, shade('vec2 q=vUv*2.-1.;float r=length(q),a=atan(q.y,q.x);float edge=.82+.09*sin(a*3.+1.)+.05*sin(a*7.);float d=length(q-vec2(0.,.55));float w=smoothstep(.75,1.,sin(d*26.-uTime*9.))*(1.-d*.6);gl_FragColor=vec4(mix(vec3(.05,.36,.45),vec3(.85,1.,1.),clamp(w,0.,.8)+smoothstep(.25,.05,d)*.6)*uLight,smoothstep(edge,edge-.06,r)*.62);'));
  puddle.renderOrder = 1; falls.renderOrder = 2; spill.add(puddle, falls);

  group.add(ground, cut, water, spill);

  // Painting the ground again when the town changes it
  function paint(age, plots, plaza) {
    ink.globalAlpha = 1; ink.drawImage(base, 0, 0); ink.lineCap = ink.lineJoin = 'round';
    for (const q of plots) {
      if (!q.level) continue;
      ink.save(); ink.translate(px(q.x), px(q.z)); ink.rotate(-q.turn);
      const w = (q.kind?.startsWith('field') ? .1 : .088) / SPAN * SIZE;
      ink.fillStyle = q.kind?.startsWith('field') ? '#a9793f' : q.level > 4 ? '#d6d3df' : q.level > 3 ? '#a8a6a6' : q.level > 2 ? '#c6b99f' : '#bda56c';
      ink.globalAlpha = .8; ink.beginPath(); ink.roundRect(-w / 2, -w / 2, w, w, w * .2); ink.fill(); ink.restore();
    }
    ink.globalAlpha = 1;
    const st = STREET[age], o = {};
    const line = (from, to, colour, width, dash) => {
      ink.strokeStyle = colour; ink.lineWidth = width / SPAN * SIZE; ink.setLineDash(dash ? [7, 9] : []); ink.beginPath();
      for (let i = 0; i <= 90; i++) { const t = i / 90; bend(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, o); const under = inHill(o.x, o.z); i && !under ? ink.lineTo(px(o.x), px(o.z)) : ink.moveTo(px(o.x), px(o.z)); }
      ink.stroke();
    };
    if (st) for (const [colour, width, dash] of [[st[1], st[0]], st[2] ? [st[2], .004, 1] : null].filter(Boolean)) {
      const n = age < 2 ? 1 : age < 3 ? 2 : 3;
      for (let i = 0; i < n; i++) line([RINGS[i], 0], [RINGS[i], Math.PI * 2], colour, width, dash);
      if (age > 1) for (let j = 0; j < SPOKES; j++) for (let i = 0; i < n - 1; i++) if (openSpoke(i, j)) line([RINGS[i], spoke(j)], [RINGS[i + 1], spoke(j)], colour, width * .8, dash);
    }
    if (plaza) {
      ink.fillStyle = st ? st[1] : '#c9a874'; ink.beginPath(); ink.arc(px(0), px(0), .155 / SPAN * SIZE, 0, 7); ink.fill();
      if (age > 2) { ink.strokeStyle = '#ffffff66'; ink.lineWidth = 3; ink.setLineDash([]); for (const r of [.05, .09, .13]) { ink.beginPath(); ink.arc(px(0), px(0), r / SPAN * SIZE, 0, 7); ink.stroke(); } }
    }
    map.needsUpdate = true;
  }
  paint(0, [], false);
  return { group, paint, ground, uni, mouth: { x: Math.sin(ea) * (er + .06), z: Math.cos(ea) * (er + .06) } };
}

export const inHill = (x, z) => toHill(x, z) < HILL.r && height(x, z) > BASE + .038;
export function openSpoke(i, j) {
  for (let k = 1; k < 8; k++) { const o = bend(RINGS[i] + (RINGS[i + 1] - RINGS[i]) * k / 8, spoke(j)); if (toHill(o.x, o.z) < HILL.r * .98) return false; }
  return true;
}

// Where streets cross the river
export function crossings() {
  const out = [], walk = (at, n) => {
    let run = [];
    for (let i = 0; i <= n; i++) {
      const o = at(i / n), wet = toRiver(o.x, o.z) < .058 && toHill(o.x, o.z) > HILL.r * .9;
      if (wet) run.push({ ...o });
      if ((!wet || i === n) && run.length) { const a = run[0], b = run.at(-1); out.push({ ring: a.ring, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, len: Math.hypot(a.x - b.x, a.z - b.z) + .02, turn: Math.atan2(b.x - a.x, b.z - a.z) }); run = []; }
    }
  };
  RINGS.forEach((r, i) => { walk(t => ({ ...bend(r, t * Math.PI * 2), ring: i }), 400); });
  for (let j = 0; j < SPOKES; j++) for (let i = 0; i < 2; i++) if (openSpoke(i, j)) walk(t => ({ ...bend(RINGS[i] + (RINGS[i + 1] - RINGS[i]) * t, spoke(j)), ring: i }), 60);
  return out.filter(b => b.len > .05);
}
