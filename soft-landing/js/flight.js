// How things fly: a light electric aircraft with real forces on it. No drawing and no headset in here, so test/feel.mjs can fly it too.
// Axes: -Z is the nose, +Y up, +X the right wing. Metres, seconds, radians, kilograms, newtons.
import { quat, clamp, smooth } from './math.js';
export const G = 9.81, PLANE = {
  mass: 900, wing: 12, liftSlope: 5.2, zeroLift: -.035, stallAt: .27, clMax: 1.5,   // stalls near 28 m/s (100 km/h) in level flight
  drag0: .034, induced: .05, stallDrag: 1.1, sideForce: 1.1, flapLift: .55, flapDrag: .05, brakeDrag: .11,
  thrust: 5600, gLimit: 6.5,                                                        // the flight computer will not let you break the wings
  stiff: 11, pitchDamp: 5.2, roll: 2.3, rollLag: 6.5, vane: 6, yawDamp: 3.2, rudder: 1.5, adverse: .16, ref: 70,
  wheels: [[0, -1.35, -2.3], [-1.5, -1.35, .75], [1.5, -1.35, .75]], spring: 38000, damper: 5200, inertia: [1500, 2300, 1100] };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const expo = (x, dead = .06, e = .4) => { const a = Math.abs(x); if (a < dead) return 0; const u = Math.min(1, (a - dead) / (1 - dead)); return Math.sign(x) * (u * (1 - e) + u * u * u * e); };
export const air = h => 1.225 * Math.exp(-Math.max(0, h) / 9000);
export function craft(p = [0, 400, 0], yaw = 0, speed = 85, plane = PLANE) { const q = quat.axis(0, 1, 0, yaw); return { p: [...p], q, v: quat.rot(q, [0, 0, -speed]), w: [0, 0, 0], speed, throttle: .42, plane, alpha: .03, beta: 0, load: 1, stalled: 0, down: false, thump: 0, hurt: 0 }; }
export const axes = s => ({ f: quat.rot(s.q, [0, 0, -1]), u: quat.rot(s.q, [0, 1, 0]), r: quat.rot(s.q, [1, 0, 0]) });
// Lift against the angle the wing meets the air at: a straight line, a soft top, then it lets go.
export function lift(P, a, flaps = 0) { const x = a - P.zeroLift, line = P.liftSlope * x + P.flapLift * flaps * clamp(1 - Math.abs(a) / .6, 0, 1), top = P.clMax + P.flapLift * flaps * .8, soft = Math.sign(line) * top * (1 - Math.exp(-Math.abs(line) / top * 1.7)) * 1.08, blend = clamp(Math.abs(line) / top - .55, 0, 1), cl = line * (1 - blend) + clamp(soft, -top, top) * blend, over = clamp((Math.abs(a) - P.stallAt) / .1, 0, 1); return { cl: cl * (1 - over) + Math.sin(2 * a) * .75 * over, over }; }
const angleFor = (P, cl, flaps) => (cl - P.flapLift * flaps) / P.liftSlope + P.zeroLift;
// c: { pitch (+ nose up), roll (+ right), yaw (+ left), throttle 0..1, flaps 0..1, brake 0..1 }. ground(x, z): height of the land. wind(p): how the air itself is moving.
export function step(s, c, dt, ground, wind) { for (let n = Math.max(1, Math.ceil(dt * 240)), i = 0; i < n; i++) sub(s, c, dt / n, ground, wind); return s; }
function sub(s, c, dt, ground, wind) {
  const P = s.plane, W = wind ? wind(s.p) : [0, 0, 0], rel = s.v.map((v, i) => v - W[i]), b = quat.irot(s.q, rel), V = Math.max(1, len(rel)), rho = air(s.p[1]), Q = .5 * rho * V * V * P.wing, flaps = c.flaps || 0;
  const alpha = Math.atan2(-b[1], Math.max(.1, -b[2])), beta = Math.asin(clamp(b[0] / V, -1, 1)), { cl, over } = lift(P, alpha, flaps), { f, u, r } = axes(s);
  s.throttle += clamp((c.throttle ?? s.throttle) - s.throttle, -dt * .8, dt * .8); s.alpha = alpha; s.beta = beta; s.stalled = over;
  // Forces: lift across the airflow, drag along it, thrust along the nose, weight down.
  const vd = rel.map(v => v / V), across = cross(r, vd), al = len(across) || 1, L = Q * cl, D = Q * (P.drag0 + P.induced * cl * cl + over * P.stallDrag * Math.abs(Math.sin(alpha)) + flaps * P.flapDrag + (c.brake || 0) * P.brakeDrag + Math.abs(beta) * .25), side = -Q * P.sideForce * beta, T = P.thrust * s.throttle * (rho / 1.225) ** .7 * clamp(1.15 - V / 420, 0, 1), F = [0, 1, 2].map(i => -across[i] / al * L * -1 - vd[i] * D + r[i] * side + f[i] * T); F[1] -= P.mass * G;
  // Moments: the tail wants to follow the air, the stick asks it for an angle, and everything is stiffer when fast.
  const stiff = clamp(V / P.ref, 0, 1.7), k = stiff * stiff, hold = clamp(angleFor(P, P.mass * G * Math.max(.2, Math.sqrt(Math.max(0, 1 - f[1] * f[1]))) / Q, flaps), -.05, .19), most = Math.min(P.stallAt + .05, angleFor(P, P.gLimit * P.mass * G / Q, flaps)), least = Math.max(-.14, angleFor(P, -2.5 * P.mass * G / Q, flaps)), ask = c.pitch > 0 ? hold + (Math.max(hold, most) - hold) * c.pitch : hold + (hold - Math.min(hold, least)) * c.pitch;
  // The path itself is curving, so the nose has to keep turning just to hold its angle to the air.
  const path = quat.irot(s.q, cross(vd, F.map(v => v / P.mass / V))), A = [P.stiff * k * (ask - alpha) - P.pitchDamp * stiff * (s.w[0] - path[0]) - over * 1.3, P.vane * k * -beta + P.rudder * k * (c.yaw || 0) + P.adverse * k * -c.roll * (1 + alpha * 4) * -1 * -1 - P.yawDamp * stiff * (s.w[1] - path[1]), 0];
  A[2] = P.rollLag * Math.max(.12, stiff) * (P.roll * c.roll * stiff * (1 - over * .65) + s.w[2]) * -1 + over * beta * 9 + over * Math.sin(s.p[0] * .7 + s.p[2] * .3) * .5 - beta * 1.1 * k;   // roll is about -Z in our axes, hence the sign
  // Wheels.
  s.down = false; s.thump = Math.max(0, s.thump - dt * 4); if (ground && s.p[1] - ground(s.p[0], s.p[2]) < 6) for (const w of P.wheels) { const a = quat.rot(s.q, w), x = s.p[0] + a[0], z = s.p[2] + a[2], deep = ground(x, z) - (s.p[1] + a[1]); if (deep <= 0) continue; const vw = s.v.map((v, i) => v + cross(quat.rot(s.q, s.w), a)[i]); s.down = true; if (vw[1] < -1.2) s.thump = Math.max(s.thump, clamp(-vw[1] / 5, 0, 1)); if (vw[1] < -7 || u[1] < .5) s.hurt = 1; const N = Math.max(0, P.spring * Math.min(deep, .6) - P.damper * vw[1]), rl = Math.hypot(r[0], r[2]) || 1, slip = (vw[0] * r[0] + vw[2] * r[2]) / rl, fl = Math.hypot(f[0], f[2]) || 1, on = (vw[0] * f[0] + vw[2] * f[2]) / fl, grip = clamp(-slip * 900, -.8 * N, .8 * N), roll = clamp(-on * 600, -1, 1) * N * (.02 + (c.brake || 0) * .45), K = [r[0] / rl * grip + f[0] / fl * roll, N, r[2] / rl * grip + f[2] / fl * roll]; for (let i = 0; i < 3; i++) F[i] += K[i]; const M = quat.irot(s.q, cross(a, K)); for (let i = 0; i < 3; i++) A[i] += M[i] / P.inertia[i]; if (w[2] < 0) A[1] += (c.yaw || 0) * clamp(on / 8, 0, 1) * 1.4; }
  for (let i = 0; i < 3; i++) { s.v[i] += F[i] / P.mass * dt; s.p[i] += s.v[i] * dt; s.w[i] = clamp(s.w[i] + A[i] * dt, -4, 4); }
  if (s.down) { s.w[0] *= 1 - dt * 1.5; s.w[2] *= 1 - dt * 2; } if (ground) { const h = ground(s.p[0], s.p[2]) + .5; if (s.p[1] < h) { s.p[1] = h; if (s.v[1] < 0) s.v[1] = 0; s.hurt = 1; } }
  const a = len(s.w); if (a > 1e-6) s.q = quat.norm(quat.mul(s.q, quat.axis(s.w[0] / a, s.w[1] / a, s.w[2] / a, a * dt)));
  s.speed = V; s.load = L / P.mass / G; s.air = W;
}
// Stick movements that bring the flight path round to a direction, the way a pilot would: work out the force you need, lean the wings at it, pull.
export function steer(s, d, hard = 1) {
  const P = s.plane, V = s.speed, vd = s.v.map(v => v / (len(s.v) || 1)), co = clamp(dot(d, vd), -1, 1), off = Math.acos(co), Q = .5 * air(s.p[1]) * V * V * P.wing; let to = d.map((v, i) => v - vd[i] * co), n = len(to); if (n < 1e-3) to = [0, 0, 0]; else to = to.map(v => v / n); if (co < -.98) to = quat.rot(s.q, [1, 0, 0]);
  const need = Math.min(off * 1.5, 1.2 * hard) * V, want = to.map(v => v * need); want[1] += G; const along = dot(want, vd), a = want.map((v, i) => v - vd[i] * along), B = quat.irot(s.q, a), lean = Math.atan2(B[0], B[1]), g = len(a) * Math.max(0, Math.cos(lean));
  const { f } = axes(s), hold = clamp(angleFor(P, P.mass * G * Math.max(.2, Math.sqrt(Math.max(0, 1 - f[1] * f[1]))) / Q, 0), -.05, .19), most = Math.min(P.stallAt - .03, angleFor(P, P.gLimit * P.mass * G / Q, 0)), at = angleFor(P, P.mass * g / Q, 0), least = Math.max(-.14, angleFor(P, -2.5 * P.mass * G / Q, 0)), full = Math.max(hold, Math.min(P.stallAt + .05, angleFor(P, P.gLimit * P.mass * G / Q, 0)));
  const t = Math.min(at, most), sm = clamp(len(a) / 3, 0, 1); return { pitch: clamp(t > hold ? (t - hold) / (full - hold || 1) : (t - hold) / (hold - least || 1), -1, 1), roll: clamp(lean * 1.7 * sm + s.w[2] * .12, -1, 1), yaw: 0 };
}
// Where to aim so that something fired now, at `speed`, meets a moving target. null if it cannot.
export function lead(from, to, tv, speed) { const d = to.map((v, i) => v - from[i]), a = dot(tv, tv) - speed * speed, b = 2 * dot(d, tv), c = dot(d, d), D = b * b - 4 * a * c; if (D < 0) return null; const q = Math.sqrt(D), t = Math.min(...[(-b - q) / (2 * a), (-b + q) / (2 * a)].filter(t => t > 0)); return Number.isFinite(t) ? { p: to.map((v, i) => v + tv[i] * t), t } : null; }

// The seat. It looks where the nose looks but leans only part of the way with it. share: 0 keeps the horizon level, 1 is bolted to the craft: no lag, so what you see and what the dial says are the same bank.
export function seat(o, s, share, dt, snap) {
  const { f, u } = axes(s), up = clamp((Math.abs(f[1]) - .55) / .3, 0, 1), over = clamp(-u[1] * 3 + .3, 0, 1), k = Math.max(share, up, over), U = [u[0] * k, u[1] * k + (1 - k), u[2] * k], d = dot(U, f), side = len(U.map((v, i) => v - f[i] * d));
  const goal = quat.look(f, side > .05 ? U : u); if (!o.q || snap) { o.q = goal; o.rate = 0; return o; }
  const was = o.q, dq = Math.abs(was.reduce((a, v, i) => a + v * goal[i], 0)), gap = 2 * Math.acos(Math.min(1, dq)), soft = Math.min(gap * (1 - Math.exp(-9 * dt)), 2.6 * dt), go = soft + (gap - soft) * smooth(.9, .99, share); if (gap > 1e-4) o.q = quat.nlerp(was, goal, go / gap); o.rate = (o.rate || 0) + (go / dt - (o.rate || 0)) * (1 - Math.exp(-6 * dt)); return o;
}
