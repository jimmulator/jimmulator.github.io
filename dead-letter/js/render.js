// The "console": a late-1990s cartridge machine. Low-resolution textures through its three-point
// filter, smooth vertex shading, coloured fog, a painted panorama for a sky, edges softened by
// a little multisampling, and the whole small picture shown gently on a television.
import { m4 } from './math.js';
import { S } from './tex.js';
import { STRIDE } from './mesh.js';
import { SKY_W, SKY_H } from './sky.js';

const HEAD = `#version 300 es
precision highp float; precision highp int; precision mediump sampler2DArray;`;
const VS = HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; layout(location=2) in vec4 aN; layout(location=3) in vec4 aC; layout(location=4) in vec4 aX;
uniform mat4 uVP, uM; uniform float uTime;
uniform vec3 uCam, uSun, uLit, uSunC, uAmb, uGnd, uFog, uFogS, uMoon, uMoonC, uTint; uniform vec2 uFogR; uniform float uMoonK;
out vec2 vU; out vec3 vC; out vec4 vF; flat out float vL;
void main(){
  vec4 w = uM * vec4(aP, 1.); vec3 n = normalize(mat3(uM) * aN.xyz + 1e-5); float hi = floor(aX.w * .5 + .01), k = length(uM[0].xyz);
  if (aX.w - hi * 2. > .5) { vec2 r = normalize(uCam.xz - w.xz + vec2(1e-4)); w.xyz += vec3(r.y, 0., -r.x) * aN.x * 63. * k + vec3(0., aN.y * 63. * k, 0.); n = vec3(r.x * .4, .85, r.y * .4); }
  w.xyz += aX.z / 255. * vec3(sin(uTime * 1.3 + w.x * .12 + w.z * .07), sin(uTime * .9 + w.x * .05) * .4, cos(uTime * 1.1 + w.z * .1));
  gl_Position = uVP * w; vec3 e = w.xyz - uCam; float dist = length(e); vec3 dir = e / max(dist, .01);
  vec3 l = mix(uGnd, uAmb, n.y * .5 + .5) + uSunC * max(dot(n, uLit), 0.) + vec3(1.5, 1., .55) * aC.a;
  vec3 md = w.xyz - uMoon; float ml = length(md); md /= max(ml, .1); l += uMoonK * uMoonC * (.35 + .65 * max(0., -dot(n, md))) * 1.5 / (1. + ml * ml * .04); // the moon, wherever you are holding it
  l = l / (1. + max(l - 1.05, 0.) * .55); vC = aC.rgb * 1.86 * l * uTint; float f = clamp((dist - uFogR.x) / (uFogR.y - uFogR.x), 0., 1.) * aX.y / 255.;
  vF = vec4(mix(uFog, uFogS, pow(max(dot(dir, uSun), 0.), 3.)), f); vU = aU; vL = aX.x + hi * 256.;
}`;
const FS = HEAD + `
in vec2 vU; in vec3 vC; in vec4 vF; flat in float vL; uniform sampler2DArray uT; uniform float uGlow, uGhost, uCut, uAdd, uAlpha; out vec4 o;
vec4 tex3(vec2 uv, float l){ // three texels, not four: the soft, slightly diamond-shaped blur of the time
  vec2 p = uv * ${S}. - .5, f = fract(p); ivec2 i = ivec2(floor(p)); int L = int(l + .5); 
#define T(a, b) texelFetch(uT, ivec3((i + ivec2(a, b)) & ${S - 1}, L), 0)
  if (f.x + f.y < 1.) { vec4 c = T(0, 0); return c + f.x * (T(1, 0) - c) + f.y * (T(0, 1) - c); }
  vec4 c = T(1, 1); return c + (1. - f.x) * (T(0, 1) - c) + (1. - f.y) * (T(1, 0) - c);
}
void main(){
  vec2 dx = dFdx(vU) * ${S}., dy = dFdy(vU) * ${S}.; vec4 t = max(dot(dx, dx), dot(dy, dy)) < 1. ? tex3(vU, vL) : texture(uT, vec3(vU, vL), -.4);
  if (uCut > .5 && t.a < .28) discard; if (uGhost < .99) { vec2 g = mod(floor(gl_FragCoord.xy), 2.); if ((g.x * 2. + mod(g.x + g.y, 2.)) * .25 + .13 > uGhost) discard; }
  float g = smoothstep(.6, .92, t.a); vec3 c = t.rgb * mix(vC, vec3(uGlow), g); c = mix(c, vF.rgb * (1. - uAdd), vF.a * mix(1., .75, g)); o = vec4(min(c, 1.), uAlpha);
}`;
const SKYVS = HEAD + `
layout(location=0) in vec3 aP; uniform mat4 uVP; uniform vec3 uCam; out vec3 vD; void main(){ vD = aP; gl_Position = (uVP * vec4(uCam + aP * 900., 1.)).xyww; }`;
const SKYFS = HEAD + `
precision mediump sampler2D; in vec3 vD; uniform sampler2D uI; uniform vec3 uFog, uSkyA, uSkyB; uniform float uDawn; out vec4 o;
void main(){ vec3 d = normalize(vD); float a = atan(d.x, -d.z) / 6.283185 + .5, h = clamp(d.y * .92 + .08, 0., 1.); vec2 uv = vec2(a, 1. - h); vec3 c = textureLod(uI, uv, 0.).rgb;
  float l = dot(c, vec3(.3, .5, .2)); c *= mix(uSkyA, uSkyB, smoothstep(.0, .55, h)); c += uDawn * vec3(1., .5, .3) * (1. - smoothstep(0., .5, h)) * (.3 + l); o = vec4(mix(uFog, min(c, 1.), smoothstep(-.03, .07, d.y)), 1.); }`;
const QVS = HEAD + `
uniform vec4 uR; uniform mat4 uMVP; uniform float u3D; out vec2 vP; void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1); vP = p; gl_Position = u3D > .5 ? uMVP * vec4(p * 2. - 1., 0., 1.) : vec4(uR.xy + p * uR.zw, 0., 1.); }`;
const TUBE = HEAD + `
precision mediump sampler2D; in vec2 vP; uniform sampler2D uI; uniform vec2 uRes, uView; uniform float uCrt, uFlat, uFade, uWake, uLid; uniform vec3 uFadeC; out vec4 o;
vec3 px(vec2 uv){ vec2 h = vec2(.32, 0.) / uRes; return textureLod(uI, uv, 0.).rgb * .6 + (textureLod(uI, uv - h, 0.).rgb + textureLod(uI, uv + h, 0.).rgb) * .2; }
void main(){
  vec2 uv = vP; vec3 c; float edge = 1.;
  if (uFlat > .5) {
    float a = uView.x / uView.y, A = 4. / 3.; vec2 q = (vP - .5) * (a > A ? vec2(a / A, 1.) : vec2(1., A / a)) * 1.02, r = q * (1. + uCrt * .11 * dot(q.yx, q.yx)); uv = r + .5; vec2 m = smoothstep(vec2(.5), vec2(.496), abs(r)); edge = m.x * m.y;
    if (edge < .01) { float dd = length(max(abs(r) - .5, 0.)); o = vec4(textureLod(uI, clamp(uv, .04, .96), 5.).rgb * .3 * exp(-dd * 5.) * uFade, 1.); return; }
  }
  c = px(uv) * edge;
  if (uCrt > 0.) { vec3 g = textureLod(uI, uv, 2.6).rgb; float s = .5 + .5 * cos(uv.y * uRes.y * 6.28318); c *= 1. - uCrt * (uFlat > .5 ? .13 : .05) * (1. - s); c = c * 1.03 + g * g * .2 * uCrt * vec3(1.1, .95, .85); if (uFlat > .5) { vec2 v = uv - .5; c *= 1. - dot(v, v) * .4 * uCrt; } }
  float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.14); c = mix(c, l * vec3(.80, .86, .94) + vec3(.045, .05, .055), uWake * .9);
  if (uLid > 0.) { vec2 e = (vP - .5) * 2.; float k = e.x * e.x * .22, u = mix(1.5, -.04, uLid) - k, d = mix(1.35, .04, uLid) - k * .6; c *= smoothstep(u, u - .16, e.y) * smoothstep(-d, -d + .16, e.y); } // your own eyelids
  o = vec4(mix(uFadeC, max(c, 0.), uFade), 1.);
}`;
const OVL = HEAD + `
precision mediump sampler2D; in vec2 vP; uniform sampler2D uI; uniform vec2 uRes; out vec4 o;
void main(){ vec2 uv = vec2(vP.x, 1. - vP.y), p = uv * uRes, f = fract(p) - .5, w = clamp(fwidth(p) * 1.4, 1e-4, 1.); vec2 k = clamp(f / w, -.5, .5); vec4 t = texture(uI, (floor(p) + .5 + k) / uRes); o = vec4(t.rgb, t.a); }`;

export class Renderer {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, xrCompatible: true, powerPreference: 'high-performance' }); if (!gl) throw Error('This browser has no WebGL 2.');
    this.p = { world: this.prog(VS, FS), sky: this.prog(SKYVS, SKYFS), tube: this.prog(QVS, TUBE), ovl: this.prog(QVS, OVL) };
    this.opt = { crt: 1, ms: Math.min(4, gl.getParameter(gl.MAX_SAMPLES)) }; this.targets = []; this.empty = gl.createVertexArray(); this.id = m4.create(); this.stats = { tris: 0, draws: 0 };
    const sp = [], si = [], nu = 20, el = [-1, -.4, -.05, .1, .3, .55, .8, 1]; for (const e of el) for (let i = 0; i <= nu; i++) { const a = i / nu * 6.28318, r = Math.sqrt(1 - e * e); sp.push(Math.cos(a) * r, e, Math.sin(a) * r); } for (let j = 0; j + 1 < el.length; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; si.push(a, a + 1, b + 1, a, b + 1, b); }
    this.dome = { vao: gl.createVertexArray(), n: si.length }; gl.bindVertexArray(this.dome.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sp), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(si), gl.STATIC_DRAW); gl.bindVertexArray(null);
  }
  prog(vs, fs) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
    return { p, set: o => { for (const k in o) { const q = u[k]; if (!q) continue; const v = o[k]; switch (q[1]) { case gl.FLOAT: gl.uniform1f(q[0], v); break; case gl.FLOAT_VEC2: gl.uniform2fv(q[0], v); break; case gl.FLOAT_VEC3: gl.uniform3fv(q[0], v); break; case gl.FLOAT_VEC4: gl.uniform4fv(q[0], v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(q[0], false, v); break; default: gl.uniform1i(q[0], v); } } } };
  }
  // Whoever had this canvas before may have left things switched about.
  clean() { const gl = this.gl; gl.bindVertexArray(null); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.POLYGON_OFFSET_FILL); gl.frontFace(gl.CCW); gl.cullFace(gl.BACK); gl.blendEquation(gl.FUNC_ADD); gl.colorMask(true, true, true, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); for (const i of [0, 1]) gl.bindSampler(i, null); }
  textures({ data, layers }, skies) {
    const gl = this.gl; this.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 6, gl.RGBA8, S, S, layers); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, S, S, layers, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    this.skies = skies.map(sky => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, SKY_W, SKY_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, sky); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; });
  }
  upload(mesh) {
    if (!mesh.idx.length) return null; const gl = this.gl, vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, mesh.u8.subarray(0, mesh.n * STRIDE), gl.STATIC_DRAW);
    for (const [i, n, t, z, o] of [[0, 3, gl.FLOAT, false, 0], [1, 2, gl.FLOAT, false, 12], [2, 4, gl.BYTE, true, 20], [3, 4, gl.UNSIGNED_BYTE, true, 24], [4, 4, gl.UNSIGNED_BYTE, false, 28]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, z, STRIDE, o); }
    const big = mesh.n > 65535; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big ? new Uint32Array(mesh.idx) : new Uint16Array(mesh.idx), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: mesh.idx.length, type: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, ...mesh.bounds() };
  }
  target(i, w, h) {
    const gl = this.gl; let t = this.targets[i]; if (t && t.w === w && t.h === h) return t; if (t) { gl.deleteTexture(t.tex); gl.deleteRenderbuffer(t.rb); gl.deleteRenderbuffer(t.cb); gl.deleteFramebuffer(t.fb); gl.deleteFramebuffer(t.ms); }
    t = { w, h, tex: gl.createTexture(), rb: gl.createRenderbuffer(), cb: gl.createRenderbuffer(), fb: gl.createFramebuffer(), ms: gl.createFramebuffer() }; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const n = this.opt.ms; gl.bindRenderbuffer(gl.RENDERBUFFER, t.cb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, t.rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, t.cb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.rb); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0); return this.targets[i] = t;
  }
  canvasTex(cv, old) { const gl = this.gl, t = old || gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }

  // view: { pos, world (camera matrix), proj }.  scene: { env, items, moon, time }.
  draw(i, view, scene, density) {
    const gl = this.gl, P = view.proj, w = Math.max(16, Math.round(2 / P[0] * density)), h = Math.max(16, Math.round(2 / P[5] * density)), T = this.target(i, w, h), e = scene.env, V = m4.invRigid(this.V ||= m4.create(), view.world), VP = m4.mul(this.VP ||= m4.create(), P, V);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.frontFace(view.flip ? gl.CW : gl.CCW); gl.clearColor(...e.fog, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex);
    const com = { uVP: VP, uTime: scene.time, uCam: view.pos, uSun: e.sun, uLit: [-.42, .66, .62], uSunC: e.sunC, uAmb: e.amb, uGnd: e.gnd, uFog: e.fog, uFogS: e.fogS, uFogR: e.fogR, uMoon: scene.moon.p, uMoonC: scene.moon.c, uMoonK: scene.moon.k, uT: 0, uSkyA: e.skyA, uSkyB: e.skyB, uDawn: e.dawn || 0, uI: 1, uAdd: 0, uCut: 0, uAlpha: 1 };
    const seen = (g, q) => {
      const m = q.m, c = m4.pt(m, g.c), r = g.r * Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6])); if (!q.always && Math.hypot(c[0] - view.pos[0], c[1] - view.pos[1], c[2] - view.pos[2]) - r > e.fogR[1]) return false;
      for (let k = 0; k < 4; k++) { const s = k & 1 ? -1 : 1, n = k >> 1, a = VP[3] + s * VP[n], b = VP[7] + s * VP[4 + n], d = VP[11] + s * VP[8 + n]; if (a * c[0] + b * c[1] + d * c[2] + VP[15] + s * VP[12 + n] < -r * Math.hypot(a, b, d)) return false; } return VP[3] * c[0] + VP[7] * c[1] + VP[11] * c[2] + VP[15] > -r;
    };
    const pr = this.p.world, put = (g, q, glow = 1) => { if (!seen(g, q)) return; pr.set({ uM: q.m, uTint: q.tint || [1, 1, 1], uGlow: q.glow ?? glow, uGhost: q.ghost ?? 1 }); gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, g.type, 0); this.stats.tris += g.n / 3; this.stats.draws++; };
    gl.useProgram(pr.p); pr.set(com); const thin = q => (q.alpha ?? 1) < 1; for (const q of scene.items) if (q.g.op && !thin(q)) put(q.g.op, q); gl.disable(gl.CULL_FACE); pr.set({ uCut: 1 }); for (const q of scene.items) if (q.g.cut) put(q.g.cut, q);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.skies[e.sky || 0]); gl.useProgram(this.p.sky.p); this.p.sky.set(com); gl.bindVertexArray(this.dome.vao); gl.drawElements(gl.TRIANGLES, this.dome.n, gl.UNSIGNED_SHORT, 0);
    // Soft shadows take light away, then glows add it.
    gl.useProgram(pr.p); pr.set({ uCut: 0 }); gl.enable(gl.BLEND);
    // Your own hands are only half here: depth first, so no finger shows through another, then colour.
    gl.enable(gl.CULL_FACE); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); for (const q of scene.items) if (q.g.op && thin(q)) { pr.set({ uAlpha: q.alpha }); gl.colorMask(false, false, false, false); put(q.g.op, q); gl.colorMask(true, true, true, true); put(q.g.op, q); } gl.disable(gl.CULL_FACE); pr.set({ uAdd: 1, uAlpha: 1 });
    gl.depthMask(false); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); for (const q of scene.items) if (q.g.mul) put(q.g.mul, q); gl.blendFunc(gl.ONE, gl.ONE); for (const q of scene.items) if (q.g.add) put(q.g.add, q);
    gl.frontFace(gl.CCW); gl.disable(gl.BLEND); gl.depthMask(true); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.fb); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.tex); gl.generateMipmap(gl.TEXTURE_2D); return T;
  }
  overlay(tex, res, mvp) { const gl = this.gl, p = this.p.ovl; gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex); p.set({ uI: 1, uRes: res, u3D: 1, uMVP: mvp, uR: [0, 0, 1, 1] }); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); }
  show(T, fb, vp, flat, fade = 1, fadeC = [0, 0, 0], wake = 0, lid = 0) { const gl = this.gl, p = this.p.tube; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(...vp); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.useProgram(p.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.tex); p.set({ uI: 1, uRes: [T.w, T.h], uView: [vp[2], vp[3]], uCrt: this.opt.crt, uFlat: flat ? 1 : 0, uFade: fade, uWake: wake, uLid: lid, uFadeC: fadeC, u3D: 0, uMVP: this.id, uR: [-1, -1, 2, 2] }); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
}
