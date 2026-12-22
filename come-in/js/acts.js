// How things get done. The same few habits move the companion for real, move it when it imagines, and stand in for
// you in what it imagines. Each takes a world and answers with one moment's wishes for World.step.
import { HOME } from './ground.js';
import { WALK, RUN, REACH, THROW, HP, yawTo, turnTo, facing } from './world.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const after = (w, a) => w.foes.find(f => f.who === a.id && (f.mode === 'chase' || f.mode === 'wind' || f.mode === 'rest') && far(f, a) < 9);
const live = f => f.mode !== 'out';

// Quietly if something might hear, briskly if not.
export function pace(w, a, hurry) { if (hurry) return RUN; for (const f of w.foes) if (live(f) && !f.calm && f.mode !== 'chase' && f.mode !== 'rest' && f.mode !== 'still' && far(f, a) < 5 * w.kinds[f.kind].hear + 1.5) return WALK; return RUN; }
const go = (w, a, x, z, v) => { const [u, k] = w.G.way(a.x, a.z, x, z); return { vx: u * v, vz: k * v, yaw: Math.atan2(-u, -k) }; };
// Away from something, along whichever of eight ways leaves the most room.
export function flee(w, a, f, toward, v = RUN) {
  let best = -1e9, bx = 0, bz = 0; for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4, x = Math.sin(t), z = Math.cos(t); let r = 0; while (r < 3 && w.G.fits(a.x + x * (r + .6), a.z + z * (r + .6))) r += .6; if (!r) continue; const X = a.x + x * r, Z = a.z + z * r; let s = Math.hypot(X - f.x, Z - f.z) * 1.2 + r * .5; if (toward) s -= Math.hypot(X - toward.x, Z - toward.z) * .35; for (const g of w.foes) if (g !== f && live(g)) s -= Math.max(0, 5 - Math.hypot(X - g.x, Z - g.z)); if (s > best) { best = s; bx = x; bz = z; } }
  return { vx: bx * v, vz: bz * v, yaw: Math.atan2(-bx, -bz) };
}
function dodge(w, a) { for (const f of w.foes) if (f.mode === 'wind' && f.who === a.id && far(f, a) < 3.6) return flee(w, a, f, null); return null; }

// Get behind it and hit it. If it is already busy with somebody else, that is easy.
export function strike(w, a, f, wait) {
  const d = far(f, a), back = facing(f, a.x, a.z); if (!wait && d < a.arms.reach && (back < .05 || f.plate <= 0)) return { do: 'strike', id: f.id, yaw: yawTo(a, f.x, f.z) };
  const sx = Math.sin(f.yaw), sz = Math.cos(f.yaw), gap = wait ? 2.4 : .85, busy = f.mode === 'chase' || f.mode === 'wind' || f.mode === 'rest'; let x = f.x + sx * gap, z = f.z + sz * gap;
  // Round the side first if it is looking this way.
  if (back > -.25 && d < 7) { const s = (a.x - f.x) * sz - (a.z - f.z) * sx > 0 ? 1 : -1, r = busy ? 1.5 : 2.8; const X = f.x + sz * s * r + sx * .9, Z = f.z - sx * s * r + sz * .9; if (w.G.fits(X, Z)) { x = X; z = Z; } }
  if (!w.G.fits(x, z)) { x = f.x; z = f.z; } if (wait && Math.hypot(x - a.x, z - a.z) < .5) return { yaw: yawTo(a, f.x, f.z), ready: true };
  const m = go(w, a, x, z, busy ? RUN : d < 9 ? WALK : pace(w, a)); if (d < 4) m.yaw = yawTo(a, f.x, f.z); return m;
}

// What the companion does while it follows a plan. s keeps what has happened since the plan began.
export function mine(w, plan, s) {
  const a = w.C, p = w.P; if (a.down) return {}; const d = dodge(w, a); if (d) return d;
  if (p.down && plan.kind !== 'lift' && !after(w, a)) plan = { kind: 'lift' };
  const f = plan.foe !== undefined ? w.foes.find(f => f.id === plan.foe) : null, hunter = after(w, a);
  if (hunter && !['draw', 'strike', 'home'].includes(plan.kind) && far(hunter, a) < 4.5) return flee(w, a, hunter, p.down ? HOMEP : p);
  switch (plan.kind) {
    case 'fetch': { const i = w.items[plan.item]; if (a.cell !== null) return go(w, a, ...HOME, pace(w, a)); if (!i || i.gone || i.by) return follow(w, a, p); if (i.box && far(i, a) < 1.25) return { do: 'open', id: i.id, yaw: yawTo(a, i.x, i.z) }; return go(w, a, i.x, i.z, pace(w, a)); }
    case 'home': return go(w, a, ...HOME, pace(w, a, hunter));
    case 'scout': if (Math.hypot(plan.x - a.x, plan.z - a.z) < .9) { s.look = (s.look || 0) + 1; return { yaw: a.yaw + .12 }; } return go(w, a, plan.x, plan.z, pace(w, a));
    case 'strike': if (!f || !live(f)) return follow(w, a, p); if (f.who === 'C' && f.mode === 'chase' && far(f, a) < 5) return flee(w, a, f, p); return strike(w, a, f, plan.wait);
    case 'draw': {
      if (!f || !live(f)) return follow(w, a, p); const D = far(f, a); if (f.who === 'C' && f.mode !== 'walk' && f.mode !== 'look') { if (D > 4.2) return { yaw: yawTo(a, f.x, f.z) }; return flee(w, a, f, plan); }
      if (D < 6.5 && w.G.see(a.x, a.z, f.x, f.z)) return { do: 'call', yaw: yawTo(a, f.x, f.z) }; return go(w, a, f.x, f.z, RUN);
    }
    case 'lure': if (!s.thrown && a.bag.stone > 0) { if (Math.hypot(plan.x - a.x, plan.z - a.z) < THROW && w.G.see(a.x, a.z, plan.x, plan.z)) { if (!a.cool) s.thrown = true; return { do: 'throw', x: plan.x, z: plan.z, yaw: yawTo(a, plan.x, plan.z) }; } return go(w, a, plan.x, plan.z, WALK); } return follow(w, a, p);
    case 'give': if (far(a, p) < REACH + .2) return { do: 'give', kind: plan.what, yaw: yawTo(a, p.x, p.z) }; return go(w, a, p.x, p.z, pace(w, a));
    case 'ask': if (far(a, p) < 1.7) return { yaw: yawTo(a, p.x, p.z) }; return go(w, a, p.x, p.z, pace(w, a));
    case 'drink': return { do: 'drink', yaw: a.yaw };
    case 'bind': if (plan.who === 'P' && far(a, p) > REACH) return go(w, a, p.x, p.z, RUN); return { do: 'bind', id: plan.who, yaw: plan.who === 'P' ? yawTo(a, p.x, p.z) : a.yaw };
    case 'lift': if (far(a, p) > REACH) return go(w, a, p.x, p.z, RUN); return { do: 'lift', yaw: yawTo(a, p.x, p.z) };
    case 'stay': return { yaw: plan.yaw ?? a.yaw };
    case 'goto': if (Math.hypot(plan.x - a.x, plan.z - a.z) < .6) return { yaw: a.yaw }; return go(w, a, plan.x, plan.z, pace(w, a));
    default: return follow(w, a, p);
  }
}
const HOMEP = { x: HOME[0], z: HOME[1] };
// Standing still, it keeps an eye on whatever is nearest, or looks where you look.
function watch(w, a, p) { let y = p.yaw, best = 14; for (const f of w.foes) if (live(f) && far(f, a) < best && w.G.see(a.x, a.z, f.x, f.z)) { best = far(f, a); y = yawTo(a, f.x, f.z); } return turnTo(a.yaw, y, .12); }
function follow(w, a, p) { // beside you and a little behind, out of the way of your arm
  const sx = Math.sin(p.yaw), sz = Math.cos(p.yaw), side = (a.x - p.x) * sz - (a.z - p.z) * sx > 0 ? 1 : -1; let x = p.x + sx * 1.1 + sz * side * 1.7, z = p.z + sz * 1.1 - sx * side * 1.7; if (!w.G.fits(x, z)) { x = p.x; z = p.z; } const d = Math.hypot(x - a.x, z - a.z), D = far(a, p); if (d < .5 || (D < 1.6 && x === p.x)) return { yaw: watch(w, a, p) }; const m = go(w, a, x, z, D > 6 ? pace(w, a) : D > 3 ? Math.min(RUN, Math.max(WALK, p.v * 1.05)) : 2.4); if (D < 4) m.yaw = watch(w, a, p); return m;
}

// What you would do, as far as the companion can tell, if you were after a certain thing.
export function yours(w, goal, style) {
  const a = w.P, c = w.C; if (a.down) return {}; const d = dodge(w, a); if (d) { d.vx *= .8; d.vz *= .8; return d; } const hunter = after(w, a);
  if (c.down && !hunter && far(a, c) < 14) return far(a, c) < REACH ? { do: 'lift' } : go(w, a, c.x, c.z, 4);
  for (const f of w.foes) if (live(f) && far(f, a) < REACH && !f.calm && facing(f, a.x, a.z) < 0) { if (style.strike > .4) return { do: 'strike', id: f.id, yaw: yawTo(a, f.x, f.z) }; }
  if (hunter && far(hunter, a) < 4) return flee(w, a, hunter, c, 4);
  if (a.hp < 3 && a.bag.cloth && !hunter) return { do: 'bind', id: 'P' };
  if (a.cell !== null) return go(w, a, ...HOME, 3.8);
  switch (goal.kind) {
    case 'item': { const i = w.items[goal.id]; if (!i || i.gone || i.by) return {}; if (i.box && far(i, a) < 1.1) return { do: 'open', id: i.id }; return go(w, a, i.x, i.z, 3.8); }
    case 'foe': { const f = w.foes.find(f => f.id === goal.id); return f && live(f) ? strike(w, a, f) : {}; }
    case 'home': return go(w, a, ...HOME, 3.8);
    case 'you': return far(a, c) > 2 ? go(w, a, c.x, c.z, 3.6) : {};
    case 'look': return go(w, a, goal.x, goal.z, 3.6);
    default: return { yaw: a.yaw };
  }
}
