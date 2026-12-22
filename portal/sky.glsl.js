// What the far world looks like in any direction. The sky dome draws it, and everything else fades into it with distance.
export const SKY = /* glsl */`
float hash(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
const vec3 SUN = vec3(-.5145, .1286, -.8478);
vec3 haze(vec3 d){
  float h = d.y;
  vec3 c = mix(vec3(1., .66, .47), vec3(.86, .40, .50), smoothstep(-.02, .16, h));
  c = mix(c, vec3(.33, .24, .52), smoothstep(.1, .42, h));
  c = mix(c, vec3(.07, .10, .27), smoothstep(.36, .95, h));
  c = mix(c, vec3(.62, .34, .52), smoothstep(0., -.35, h));
  c = mix(c, vec3(.24, .18, .42), smoothstep(-.3, -.9, h));
  return c + vec3(1., .55, .25) * .35 * pow(max(dot(d, SUN), 0.), 10.);
}
vec3 sky(vec3 d){
  vec3 c = haze(d);
  // Stars, only where it is dark
  vec3 q = d * 90., id = floor(q); float s = hash(id);
  float star = smoothstep(.32, .05, length(fract(q) - .5)) * step(.985, s);
  c += star * smoothstep(.2, .7, d.y) * (.5 + .5 * sin(uTime * 2. + s * 900.));
  // The sun, half down
  float sd = dot(d, SUN); c = mix(c, vec3(1., .93, .74), smoothstep(.9985, .9989, sd));
  // A ringed planet
  vec3 pd = normalize(vec3(.42, .50, -.76)), px = normalize(cross(vec3(.35, 1., .1), pd)), py = cross(pd, px);
  if (dot(d, pd) > 0.) {
    vec2 p = vec2(dot(d, px), dot(d, py)) / .19; float r = length(p);
    vec3 n = vec3(p, sqrt(max(0., 1. - r * r)));
    float lit = smoothstep(-.25, .9, dot(n, normalize(vec3(-.75, -.35, .45))));
    vec3 body = mix(vec3(.93, .62, .55), vec3(.98, .80, .66), .5 + .5 * sin(p.y * 13. + sin(p.x * 3.) * .7));
    float disc = smoothstep(1., .985, r);
    c = mix(c, mix(c * .9, body, lit), disc);
    vec2 e = vec2(p.x, p.y * 4.2 + p.x * .5); float k = length(e);
    float ring = smoothstep(1.3, 1.34, k) * smoothstep(2.15, 2.1, k) * (.55 + .45 * step(.12, abs(k - 1.78)));
    if (disc > .5 && e.y > 0.) ring = 0.;
    c = mix(c, vec3(1., .82, .68), ring * .75);
  }
  return c;
}`;
