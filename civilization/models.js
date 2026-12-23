// Every building, tree, cart and person, made from simple shapes. One unit is the radius of the land,
// so a cottage is about .07 across. Fronts face +z. `lamp` is how late in the evening a window lights up (0 = never).
import * as THREE from './three.min.js';

const c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
export const night = { value: 0 };

export function paint(options = {}) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, ...options });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uNight = night;
    sh.vertexShader = 'attribute float lamp;varying float vLamp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp=lamp;');
    sh.fragmentShader = 'varying float vLamp;uniform float uNight;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `
      if(vLamp>1.5) totalEmissiveRadiance+=vColor.rgb*(.35+.9*uNight);
      else if(vLamp>.01) totalEmissiveRadiance+=vec3(1.,.68,.28)*1.15*smoothstep(vLamp*.8,vLamp*.8+.15,uNight);`);
  };
  return mat;
}

class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.l = []; }
  put(geo, color, x = 0, y = 0, z = 0, { turn = [0, 0, 0], lamp = 0, size = 1 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals();
    m.compose(v.set(x, y, z), q.setFromEuler(e.set(...turn)), s.setScalar(size));
    const P = g.attributes.position, N = g.attributes.normal; c.set(color);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyQuaternion(q); this.n.push(v.x, v.y, v.z);
      this.c.push(c.r, c.g, c.b); this.l.push(lamp);
    }
    return this;
  }
  box(w, h, d, color, x = 0, y = 0, z = 0, o) { return this.put(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), color, x, y, z, o); }
  post(r, h, color, x = 0, y = 0, z = 0, o = {}) { return this.put(new THREE.CylinderGeometry(o.top ?? r, r, h, o.sides ?? 8).translate(0, h / 2, 0), color, x, y, z, o); }
  cone(r, h, color, x = 0, y = 0, z = 0, o = {}) { return this.put(new THREE.ConeGeometry(r, h, o.sides ?? 6).translate(0, h / 2, 0), color, x, y, z, o); }
  ball(r, color, x = 0, y = 0, z = 0, o = {}) { return this.put(new THREE.IcosahedronGeometry(r, o.detail ?? 1), color, x, y, z, o); }
  roof(w, h, d, color, wall, y, z = 0, x = 0) {                 // ridge runs along x
    const g = new THREE.BufferGeometry(), a = w / 2, b = d / 2, k = a * .98;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-a, 0, b, a, 0, b, a, h, 0, -a, 0, b, a, h, 0, -a, h, 0, a, 0, -b, -a, 0, -b, -a, h, 0, a, 0, -b, -a, h, 0, a, h, 0, -a, 0, -b, a, 0, b, -a, 0, b, -a, 0, -b, a, 0, -b, a, 0, b], 3));
    this.put(g, color, x, y, z);
    const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([k, 0, b, k, 0, -b, k, h * .97, 0, -k, 0, -b, -k, 0, b, -k, h * .97, 0], 3));
    return this.put(t, wall, x, y, z);
  }
  windows(w, h, d, y, rows, cols, { size = .5, color = '#3b4a5c', x = 0, z = 0, sides = 4, tall = .55 } = {}) {
    for (let f = 0; f < sides; f++) {
      const wide = f % 2 ? d : w, out = (f % 2 ? w : d) / 2 + .0014, a = f * Math.PI / 2, n = f % 2 ? Math.max(1, Math.round(cols * d / w)) : cols;
      for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) {
        const u = ((k + .5) / n - .5) * wide * .92, yy = y + (r + .5) / rows * h;
        this.put(new THREE.PlaneGeometry(wide / n * size, h / rows * tall), color, x + Math.sin(a) * out + Math.cos(a) * u, yy, z + Math.cos(a) * out - Math.sin(a) * u, { turn: [0, a, 0], lamp: Math.random() < .2 ? 0 : .15 + Math.random() * .85 });
      }
    }
    return this;
  }
  door(z, color = '#5b3a2a', x = 0, h = .018) { return this.box(.011, h, .003, color, x, 0, z); }
  done() {
    const g = new THREE.BufferGeometry();
    for (const [name, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['lamp', this.l, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
    g.computeBoundingBox(); return g;
  }
}
const K = f => { const k = new Kit(); f(k); return k.done(); };

const cream = '#f6e8cf', brick = '#c4624a', stone = '#d9cdb8', wood = '#8a5a3a';
const tent = a => K(k => { k.cone(.036, .052, a, 0, 0, 0, { sides: 6 }); k.box(.014, .022, .004, '#4a2f24', 0, 0, .0275); k.post(.0015, .02, wood, 0, .045, 0, { sides: 4 }); });
const cottage = (roof, wall, ell) => K(k => {
  k.box(.062, .034, .046, wall); k.roof(.07, .032, .058, roof, wall, .034); k.door(.0235);
  k.windows(.062, .022, .046, .008, 1, 3, { size: .4, sides: 4, tall: .5 });
  k.box(.009, .026, .009, '#9b7a68', .018, .045, -.01);
  if (ell) { k.box(.03, .026, .03, wall, -.012, 0, .03); k.roof(.036, .02, .04, roof, wall, .026, .03, -.012); }
});
const field = (crop, h) => K(k => { for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) k.cone(.0065, h * (.8 + Math.random() * .4), crop, (i - 3) * .0135 + (Math.random() - .5) * .004, 0, (r - 2) * .018, { sides: 4 }); });
const town = (roof, wall, floors) => K(k => {
  const h = floors * .03; k.box(.064, h, .052, wall); k.roof(.07, .034, .06, roof, wall, h); k.door(.0265, '#3e4e5c', 0, .02);
  k.windows(.064, h - .006, .052, .006, floors, 3, { size: .42 }); k.box(.01, .03, .01, brick, -.02, h + .008, -.008);
  k.box(.066, .003, .054, '#fff6e6', 0, .028, 0); k.box(.03, .003, .016, '#e8b04a', -.012, .024, .034);
});
const flats = (wall, floors, trim) => K(k => {
  const h = floors * .028; k.box(.07, h, .062, wall); k.box(.076, .006, .068, trim, 0, h, 0); k.windows(.07, h - .012, .062, .012, floors, 4, { size: .5 });
  k.door(.0315, '#2f3d49', 0, .02); k.post(.01, .016, '#8a6b52', .016, h + .006, -.01); k.cone(.012, .009, '#5e4a3c', .016, h + .022, -.01, { sides: 8 }); k.box(.018, .009, .014, '#b9b4aa', -.018, h + .006, .01);
});
const glass = (body, h, top) => K(k => {
  k.box(.076, .022, .07, '#dcd9e4'); k.windows(.076, .016, .07, .003, 1, 5, { size: .7 });
  const col = '#1f3f5c';
  if (top === 'spire') { k.box(.056, h * .7, .052, body, 0, .022); k.windows(.056, h * .68, .052, .026, Math.round(h * 26), 4, { size: .74, color: col, tall: .7 }); k.box(.038, h * .22, .036, body, 0, .022 + h * .7); k.windows(.038, h * .2, .036, .026 + h * .7, 4, 3, { size: .7, color: col }); k.cone(.012, h * .3, '#f2f0f5', 0, .022 + h * .92, 0, { sides: 6 }); k.ball(.004, '#ff5a4d', 0, .026 + h * 1.22, 0, { lamp: 2, detail: 0 }); }
  if (top === 'round') { k.post(.032, h, body, 0, .022, 0, { sides: 14 }); for (let i = 1; i < h * 34; i++) k.post(.0335, .007, i % 3 ? col : '#ffd98a', 0, .022 + i * .029, 0, { sides: 14, lamp: .2 + (i % 4) * .2 }); k.ball(.03, '#8fe3dc', 0, .022 + h, 0, { detail: 2 }); }
  if (top === 'garden') { let y = .022; for (const [w, f] of [[.062, .42], [.048, .34], [.034, .24]]) { k.box(w, h * f, w, body, 0, y); k.windows(w, h * f - .006, w, y + .003, Math.max(2, Math.round(h * f * 28)), 3, { size: .72, color: col, tall: .7 }); y += h * f; for (let i = 0; i < 6; i++) k.ball(.007, i % 2 ? '#5f9e4a' : '#7cbb55', Math.sin(i * 1.05) * w * .42, y + .003, Math.cos(i * 1.05) * w * .42, { detail: 0 }); } }
});
// A hand pointing up, for people who have met one
const hand = (skin, base, size) => K(k => {
  k.post(.052, .016, base, 0, 0, 0, { sides: 8 }); k.post(.04, .014, base, 0, .016, 0, { sides: 8 });
  const o = .03, g = size, b = (w, h, d, x, y, z, turn = [0, 0, 0]) => k.box(w * g, h * g, d * g, skin, x * g, o + y * g, z * g, { turn });
  b(.03, .03, .024, 0, 0, 0); b(.05, .042, .028, 0, .028, 0);
  k.post(.0072 * g, .062 * g, skin, -.017 * g, o + .068 * g, 0, { sides: 8 }); k.ball(.0072 * g, skin, -.017 * g, o + .13 * g, 0);
  k.box(.008 * g, .011 * g, .002 * g, '#fff4e4', -.017 * g, o + .118 * g, -.0068 * g);
  for (let i = 0; i < 3; i++) { k.ball(.0085 * g, skin, (-.002 + i * .0125) * g, o + .066 * g, .005 * g); b(.0105, .024, .009, -.002 + i * .0125, .042, .014); }
  b(.036, .012, .01, .002, .034, .021, [0, 0, .25]);
});

export const KINDS = {
  tentA: tent('#e07a4f'), tentB: tent('#e9c46a'),
  cotA: cottage('#c8553d', cream), cotB: cottage('#d98e3f', '#fff3dd', true), cotC: cottage('#4f7d78', cream, true),
  fieldA: field('#e8bf4d', .022), fieldB: field('#6d9c3e', .015),
  mill: K(k => { k.post(.03, .085, cream, 0, 0, 0, { top: .02 }); k.cone(.027, .028, '#8c4a3c', 0, .085, 0, { sides: 8 }); k.door(.029); k.ball(.005, wood, 0, .082, .024, { detail: 0 }); }),
  townA: town('#b9493a', '#f3dfc0', 2), townB: town('#3f6f86', '#f7efe2', 3), townC: town('#7a4b6a', '#f0c9a4', 3),
  bell: K(k => { k.box(.05, .045, .07, stone, 0, 0, -.012); k.roof(.05, .03, .078, '#4f6d7a', stone, .045, -.012); k.box(.03, .11, .03, '#e6dcc8', 0, 0, .026); k.box(.022, .018, .032, '#3a3436', 0, .085, .026); k.ball(.007, '#e8b04a', 0, .094, .026); k.cone(.026, .05, '#4f6d7a', 0, .11, .026, { sides: 4, turn: [0, Math.PI / 4, 0] }); k.door(.0425); }),
  flatA: flats(brick, 5, '#efe0c8'), flatB: flats('#e2b877', 6, '#8c5a45'), flatC: flats('#8fa9a5', 7, '#f1ead9'),
  works: K(k => { k.box(.084, .04, .06, '#a5553f'); for (let i = 0; i < 3; i++) k.roof(.026, .02, .06, '#5b6670', '#a5553f', .04, 0, -.028 + i * .028); k.windows(.084, .026, .06, .008, 1, 5, { size: .6 }); k.post(.009, .13, '#8b4738', .03, 0, -.018, { top: .0065 }); k.post(.0072, .01, '#f3e4cd', .03, .116, -.018); }),
  glassA: glass('#a9d5df', .34, 'spire'), glassB: glass('#f1c9b6', .27, 'round'), glassC: glass('#e9e6f0', .3, 'garden'),
  dome: K(k => { k.post(.042, .012, '#eae6ef', 0, 0, 0, { sides: 14 }); k.put(new THREE.SphereGeometry(.036, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#9be0d3', 0, .012, 0, { lamp: 0 }); k.post(.037, .004, '#ffd98a', 0, .012, 0, { sides: 14, lamp: .3 }); k.cone(.004, .03, '#fff', 0, .046, 0); }),
  fire: K(k => { for (let i = 0; i < 6; i++) k.ball(.006, '#8b8580', Math.sin(i) * .017, .002, Math.cos(i) * .017, { detail: 0 }); for (let i = 0; i < 4; i++) k.box(.004, .024, .004, wood, 0, .002, 0, { turn: [.6, i * 1.6, 0] }); k.cone(.009, .026, '#ff9d3c', 0, .003, 0, { lamp: 2, sides: 5 }); }),
  well: K(k => { k.post(.02, .015, '#b5aa9a', 0, 0, 0, { sides: 10 }); k.post(.015, .001, '#3d93a3', 0, .015, 0, { sides: 10 }); for (const x of [-.017, .017]) k.box(.003, .034, .003, wood, x, .01, 0); k.roof(.044, .014, .032, '#b9493a', wood, .042); }),
  fountain: K(k => { k.post(.055, .01, stone, 0, 0, 0, { sides: 14 }); k.post(.047, .001, '#5cc3cf', 0, .01, 0, { sides: 14 }); k.post(.008, .034, stone, 0, .008, 0); k.post(.012, .005, stone, 0, .04, 0, { top: .024, sides: 10 }); k.post(.02, .001, '#8fe0e6', 0, .045, 0, { sides: 10 }); }),
  handA: hand('#a56f45', '#8b8178', 1), handB: hand('#cfc6b6', '#9d9284', 1.35), handC: hand('#f0b93a', '#ece5d8', 2.1),
  pad: K(k => { k.post(.075, .008, '#c7c4cf', 0, 0, 0, { sides: 16 }); k.post(.05, .001, '#f0b93a', 0, .008, 0, { sides: 16 }); k.post(.044, .0015, '#8d8a97', 0, .008, 0, { sides: 16 }); k.box(.008, .15, .008, '#d9604c', -.05, .008, 0); k.box(.03, .004, .006, '#d9604c', -.033, .12, 0); }),
  rocket: K(k => { k.post(.018, .1, '#fbf7f0', 0, .02, 0, { sides: 12 }); k.cone(.018, .042, '#e4574a', 0, .12, 0, { sides: 12 }); k.post(.0184, .012, '#e4574a', 0, .045, 0, { sides: 12 }); k.ball(.007, '#5fc7d4', 0, .095, .0145, { lamp: .3 }); k.post(.012, .016, '#5d5a66', 0, .006, 0, { top: .009 }); for (let i = 0; i < 3; i++) k.box(.004, .04, .026, '#e4574a', Math.sin(i * 2.094) * .022, .004, Math.cos(i * 2.094) * .022, { turn: [0, i * 2.094, 0] }); }),
  blades: K(k => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; k.box(.003, .048, .002, wood, 0, 0, 0, { turn: [0, 0, a] }); k.box(.013, .036, .001, '#fff8ea', -Math.sin(a) * .01 + Math.cos(a) * .006, Math.cos(a) * .01 + Math.sin(a) * .006, 0, { turn: [0, 0, a] }); } }),
  pine: K(k => { k.post(.004, .014, wood, 0, 0, 0, { sides: 5 }); k.cone(.02, .032, '#4c7c46', 0, .01, 0); k.cone(.015, .03, '#5b8f4f', 0, .028, 0); }),
  tree: K(k => { k.post(.004, .022, wood, 0, 0, 0, { sides: 5 }); k.ball(.017, '#7fae48', 0, .034, 0); k.ball(.011, '#93bf55', .009, .027, .005); }),
  lampA: K(k => { k.post(.0016, .036, '#3c4148', 0, 0, 0, { sides: 5 }); k.ball(.0045, '#fff1cf', 0, .038, 0, { detail: 0, lamp: .12 }); }),
  boat: K(k => { k.box(.018, .008, .036, '#d9604c'); k.cone(.0127, .014, '#d9604c', 0, .004, .018, { sides: 4, turn: [Math.PI / 2, 0, 0], size: .8 }); k.post(.0015, .048, wood, 0, .006, 0, { sides: 4 }); k.put(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, .014, .002, 0, .05, 0, 0, .014, .026, 0, .014, .026, 0, .05, 0, 0, .014, .002], 3)), '#fff8ea'); }),
  car: K(k => { k.box(.013, .007, .026, '#ffffff', 0, .002, 0); k.box(.011, .006, .013, '#2f4656', 0, .009, -.001); for (const x of [-.004, .004]) { k.box(.003, .003, .001, '#fff6d0', x, .004, .0132, { lamp: .1 }); k.box(.003, .003, .001, '#ff4b3e', x, .004, -.0138, { lamp: 2 }); } }),
  bridge: K(k => { k.box(.036, .006, 1, '#b99a72'); for (const x of [-.018, .018]) k.box(.003, .012, 1, '#8a6a4c', x, 0, 0); }),
  tunnel: K(k => { k.box(.062, .046, .02, '#a79d92'); k.box(.036, .03, .0215, '#1f1b22'); k.box(.068, .007, .024, '#8f857b', 0, .044, 0); }),
  cloud: K(k => { for (const [x, y, z, r] of [[0, 0, 0, .06], [.06, -.008, .01, .045], [-.06, -.01, 0, .043], [.02, .025, -.01, .045], [-.03, .01, .025, .04], [.1, -.02, 0, .025]]) k.ball(r, '#ffffff', x, y, z, { detail: 2 }); }),
  body: K(k => { k.post(.0068, .019, '#ffffff', 0, 0, 0, { top: .0042, sides: 7 }); }),
  head: K(k => { k.ball(.0066, '#ffffff', 0, .0245, 0); }),
  arms: K(k => { for (const x of [-1, 1]) k.box(.0028, .015, .0028, '#ffffff', x * .0045, .015, 0, { turn: [0, 0, -x * .5] }); }),
  puff: K(k => { k.ball(1, '#ffffff', 0, 0, 0, { detail: 1 }); }),
  chute: K(k => { k.put(new THREE.SphereGeometry(.018, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), '#ffffff', 0, .04, 0); for (const [x, z] of [[.016, 0], [-.016, 0], [0, .016], [0, -.016]]) k.box(.0008, .02, .0008, '#ffffff', x * .6, .023, z * .6); }),
};

// Draws any number of one model with a single call. Fill it again every frame.
export class Crowd {
  constructor(kind, max, material, shadow = true) {
    this.mesh = new THREE.InstancedMesh(KINDS[kind], material, max); this.max = max; this.n = 0;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.frustumCulled = false; this.mesh.castShadow = shadow; this.mesh.receiveShadow = shadow;
    this.mesh.setColorAt(0, c.set('#ffffff')); this.mesh.instanceColor.array.fill(1); this.mesh.count = 0;
  }
  begin() { this.n = 0; }
  add(matrix, color) { if (this.n >= this.max) return; this.mesh.setMatrixAt(this.n, matrix); if (color) this.mesh.setColorAt(this.n, color); this.n++; }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; } }
}
