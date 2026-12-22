// The doorway, and the rule that makes it work.
//
// There is no mask and no second camera. Every bit of the far world asks one question before it is drawn: does the
// straight line from the eye to me go through the opening? In your room, only what is seen through the door is drawn.
// Once you have stepped through, it is the other way round, and the opening is the one place your own room shows.
import * as THREE from './three.min.js';
import { SKY } from './sky.glsl.js';

export const HALF = .47, SPRING = 1.63, TOP = SPRING + HALF; // half the width, where the arch begins, the top (metres)

export const shared = {
  uTime: { value: 0 }, uOpen: { value: 0 }, uInside: { value: 0 }, uToDoor: { value: new THREE.Matrix4() },
};

const VERT = /* glsl */`
attribute vec3 color; attribute vec2 fx; // fx: how much it glows, how much it sways
uniform mat4 uToDoor; uniform float uTime;
varying vec3 vColor, vDoor, vEye, vAway; varying float vGlow;
void main(){
  vec3 p = position;
  #ifdef WHALE
    float back = smoothstep(-3., 5., p.z);
    p.y += sin(uTime * .9 - p.z * .45) * .5 * back;
    p.y += sin(uTime * .9 + .8) * .30 * max(0., abs(p.x) - 1.1);
  #endif
  vec4 w = modelMatrix * vec4(p, 1.);
  w.xz += fx.y * .06 * vec2(sin(uTime * 1.3 + w.x * 2. + w.z), cos(uTime * 1.1 + w.z * 2.));
  vColor = color; vGlow = fx.x * (.8 + .2 * sin(uTime * 1.7 + w.x * 3. + w.z * 2.));
  vDoor = (uToDoor * w).xyz; vEye = (uToDoor * vec4(cameraPosition, 1.)).xyz;
  vAway = mat3(uToDoor) * (w.xyz - cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * w;
  #ifdef FLIES
    gl_PointSize = clamp(26. / gl_Position.w, 2., 26.);
  #endif
}`;

const FRAG = /* glsl */`
precision highp float;
uniform float uTime, uOpen, uInside;
varying vec3 vColor, vDoor, vEye, vAway; varying float vGlow;
${SKY}
bool throughDoor(){
  if (vEye.z * vDoor.z >= 0.) return false;
  vec2 p = mix(vEye, vDoor, vEye.z / (vEye.z - vDoor.z)).xy;
  float half_ = ${HALF} * uOpen;
  if (p.y < 0. || abs(p.x) > half_) return false;
  float up = max(0., p.y - ${SPRING}) / ${HALF}, across = p.x / max(half_, 1e-4);
  return up * up + across * across < 1.;
}
void main(){
  #ifndef HERE
    if (throughDoor() == (uInside > .5)) discard;
  #endif
  vec3 d = normalize(vAway), c;
  #ifdef SKYDOME
    c = sky(d);
  #else
    c = vColor * (.92 + vGlow * .12);
    #ifndef HERE
      float far = length(vAway);
      c = mix(c, haze(d), (1. - exp(-far * .011)) * (1. - .5 * min(vGlow, 1.)));
    #endif
    #ifdef FLIES
      float r = length(gl_PointCoord - .5) * 2.; if (r > .5) discard; c = vec3(1., .93, .62);
    #endif
  #endif
  c += (hash(vec3(gl_FragCoord.xy, 1.)) - .5) / 128.;
  gl_FragColor = vec4(c, 1.);
}`;

// kind: '' for the far world, or SKYDOME, WHALE, FLIES, or HERE for things that stand in your own room
export const material = (kind = '') => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader: FRAG, uniforms: shared, defines: kind ? { [kind]: 1 } : {},
  side: kind === 'SKYDOME' ? THREE.BackSide : kind === 'WHALE' ? THREE.DoubleSide : THREE.FrontSide,
});

// Did a step from a to b (both in the door's own space) go through the opening?
export function crossed(a, b) {
  if (a.z === b.z || a.z * b.z > 0 || (a.z === 0 && b.z === 0)) return false;
  const t = a.z / (a.z - b.z), x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
  return Math.abs(x) < HALF && y > 0 && y < TOP + .2;
}
