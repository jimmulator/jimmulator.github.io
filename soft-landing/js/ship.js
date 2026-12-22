// The ship. Two machines in one: jets that hold it still in the air, and wings that carry it once it is moving. Between 70 and 170 km/h
// each hands over to the other. No drawing in here, so test/fly.mjs can fly it too. Axes: -Z is the nose, +Y up, +X the right side.
import { quat, clamp, smooth } from './math.js';
import { G, lift, axes, steer, air } from './flight.js';
export { axes, seat, lead, expo } from './flight.js';
export const SHIP = { mass: 1400, wing: 14, liftSlope: 5, zeroLift: -.035, stallAt: .3, clMax: 1.7, drag0: .052, induced: .05, stallDrag: 1, sideForce: 1.6, flapLift: 0, flapDrag: 0, brakeDrag: .16, thrust: 14500, gLimit: 5,
  stiff: 12, pitchDamp: 5.6, roll: 2.5, rollLag: 7, vane: 7, yawDamp: 3.4, rudder: 1.6, adverse: 0, ref: 52, slow: 19, fast: 46, tilt: .42, lean: .5, climb: 15, turn: 1.15 };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const angleFor = (P, cl) => cl / P.liftSlope + P.zeroLift;
export const vtol = (p, yaw = 0) => ({ p: [...p], q: quat.axis(0, 1, 0, yaw), v: [0, 0, 0], w: [0, 0, 0], speed: 0, throttle: 0, plane: SHIP, hover: 1, load: 1, stalled: 0, alpha: 0, pull: [0, 0, 0], bump: 0 });
// c: { pitch (+ nose up), roll (+ right), yaw (+ left), lift -1..1, throttle 0..1, brake 0..1 }. solid(p, r): null, or { n, deep, y } for whatever is in the way.
export function step(s, c, dt, solid) { s.bump = 0; for (let n = Math.max(1, Math.ceil(dt * 144)), i = 0; i < n; i++) sub(s, c, dt / n, solid); return s; }
function sub(s, c, dt, solid) {
  const P = s.plane, b = quat.irot(s.q, s.v), V = Math.max(1, len(s.v)), Q = .5 * air(s.p[1]) * V * V * P.wing, { f, u, r } = axes(s), h = s.hover = 1 - smooth(P.slow, P.fast, -b[2]);
  const alpha = Math.atan2(-b[1], Math.max(2, -b[2])), beta = Math.asin(clamp(b[0] / V, -1, 1)), { cl, over } = lift(P, alpha), wing = 1 - h; s.throttle += clamp((c.throttle || 0) - s.throttle, -dt * 1.6, dt * 1.2); s.alpha = alpha; s.stalled = over * wing;
  const vd = s.v.map(v => v / V), across = cross(r, vd), al = len(across) || 1, L = Q * cl, D = Q * (P.drag0 + P.induced * cl * cl + over * P.stallDrag * Math.abs(Math.sin(alpha)) + (c.brake || 0) * P.brakeDrag + Math.abs(beta) * .25), T = P.thrust * s.throttle * clamp(1.2 - V / 260, 0, 1);
  const F = [0, 1, 2].map(i => across[i] / al * L - vd[i] * D - r[i] * Q * P.sideForce * beta + f[i] * T + s.pull[i]); F[1] -= P.mass * G;
  // The jets: hold this height, or climb and sink as asked; lean and you slide that way; let go of everything and you stop.
  const idle = Math.abs(c.pitch) + Math.abs(c.roll) < .05 && s.throttle < .04, want = (c.lift || 0) * P.climb, need = clamp((want - s.v[1]) * 2.4 + G - (F[1] / P.mass + G), -3, 19), hx = Math.max(h, over * .9);
  F[1] += P.mass * (need * hx + (c.lift || 0) * 6 * (1 - hx)); const slide = 1.5 * G * h * P.mass; F[0] += u[0] * slide; F[2] += u[2] * slide;
  const side = s.v[0] * r[0] + s.v[2] * r[2], grip = P.mass * h; for (const i of [0, 2]) F[i] -= grip * (s.v[i] * (idle ? .95 : .16) + r[i] * side * (Math.abs(c.roll) < .05 ? 1.1 : .25) + s.v[i] * (c.brake || 0) * .8);
  // Attitude: with wings the stick asks for an angle to the air; on jets it asks for a lean, and centre means level.
  const st = clamp(V / P.ref, 0, 1.7), k = st * st, hold = clamp(angleFor(P, P.mass * G * Math.max(.2, Math.sqrt(Math.max(0, 1 - f[1] * f[1]))) / Q), -.05, .2), most = Math.min(P.stallAt + .04, angleFor(P, P.gLimit * P.mass * G / Q)), least = Math.max(-.14, angleFor(P, -2.5 * P.mass * G / Q)), ask = c.pitch > 0 ? hold + (Math.max(hold, most) - hold) * c.pitch : hold + (hold - Math.min(hold, least)) * c.pitch;
  const calm = Math.abs(c.pitch) < .05 && Math.abs(c.roll) < .3 && Math.abs(s.v[1]) < 9 ? clamp(-s.v[1] * .012, -.05, .05) : 0;   // small creeping climbs trim themselves out
  const path = quat.irot(s.q, cross(vd, F.map(v => v / P.mass / V))), W = [P.stiff * k * (ask + calm - alpha) - P.pitchDamp * st * (s.w[0] - path[0]), P.vane * k * -beta + P.rudder * k * (c.yaw || 0) - P.yawDamp * st * (s.w[1] - path[1]), -P.rollLag * Math.max(.2, st) * (P.roll * c.roll * Math.min(1.2, st) * (1 - over * .5) + s.w[2])];
  const pitch = Math.asin(clamp(f[1], -1, 1)), bank = Math.atan2(-r[1], u[1]), H = [13 * (c.pitch * P.tilt - pitch) - 6 * s.w[0], 5 * ((c.yaw || 0) * P.turn - s.w[1]), -13 * (c.roll * P.lean - bank) - 6 * s.w[2]];
  for (let i = 0; i < 3; i++) { s.w[i] = clamp(s.w[i] + (W[i] * wing + H[i] * h) * dt, -3.5, 3.5); s.v[i] += F[i] / P.mass * dt; s.p[i] += s.v[i] * dt; }
  const a = len(s.w); if (a > 1e-6) s.q = quat.norm(quat.mul(s.q, quat.axis(s.w[0] / a, s.w[1] / a, s.w[2] / a, a * dt)));
  // A soft field all round: whatever you touch, you bounce.
  const hit = solid && solid(s.p, 4.2); if (hit) { const vn = dot(s.v, hit.n); for (let i = 0; i < 3; i++) { s.p[i] += hit.n[i] * hit.deep; if (vn < 0) s.v[i] -= hit.n[i] * vn * (hit.n[1] > .7 && vn > -6 ? 1 : 1.35); } if (vn < -1.5) s.bump = Math.max(s.bump, -vn); }
  s.speed = V; s.load = (F[1] / P.mass + G) / G;
}
// The mouse, the test pilot and anyone else without a stick: go this way (a direction), at this speed.
export function head(s, d, speed) {
  const { f } = axes(s), a = steer(s, d, .9), yaw = Math.atan2(f[2] * d[0] - f[0] * d[2], f[0] * d[0] + f[2] * d[2]), h = s.hover, flat = Math.hypot(d[0], d[2]), fast = Math.hypot(s.v[0], s.v[2]), off = Math.cos(yaw);
  const want = h > .5 && off < .5 ? 0 : speed, up = d[1] / Math.max(.2, flat) * Math.max(8, fast); return { pitch: a.pitch * (1 - h), roll: a.roll * (1 - h), yaw: clamp(yaw * 2.2, -1, 1) * h, lift: clamp((up - s.v[1]) * .12 + up / 15, -1, 1) * Math.max(h, .2), throttle: clamp((want - s.speed) * .09 + (want / 110) ** 2, 0, 1), brake: clamp((s.speed - want - 4) * .08, 0, 1) };
}
