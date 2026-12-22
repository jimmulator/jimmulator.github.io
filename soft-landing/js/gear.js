// What the money buys. Gear is another way to catch somebody, never an easier one, and you can only carry one at a time.
import { quat, clamp } from './math.js';
import { SHIP, axes } from './ship.js';
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); };
export const PAINTS = [['TANGERINE', null], ['LAGOON', [.3, .85, .8]], ['PLUM', [.62, .34, .74]], ['LEMON', [1, .86, .3]], ['MIDNIGHT', [.2, .24, .5]], ['ROSE', [1, .5, .6]]];
// kind: gear is carried one at a time; ship is fitted for good.
export const SHOP = [
  { id: 'pillow', kind: 'gear', name: 'THE PILLOW', cost: 900, wait: 6, line: 'THROW IT UNDER SOMEBODY WHO IS FALLING. THEY COME BACK UP.' },
  { id: 'echo', kind: 'gear', name: 'THE ECHO', cost: 1800, wait: 13, line: 'LEAVES A SHIP MADE OF LIGHT WHERE YOU ARE. THEY WILL RUN FROM IT, SO CHOOSE WHERE.' },
  { id: 'bubble', kind: 'gear', name: 'THE BUBBLE', cost: 3200, wait: 8, line: 'SLOW, WOBBLY AND HARD TO AIM. WHOEVER IS INSIDE JUST FLOATS.' },
  { id: 'lullaby', kind: 'gear', name: 'THE LULLABY', cost: 5000, wait: 0, line: 'HOLD IT ON THEM, CLOSE BEHIND, UNTIL THEY FALL ASLEEP AT THE WHEEL.' },
  { id: 'eye', kind: 'ship', name: 'QUICKER SCANNER', cost: 1000, line: 'READS A CAR IN HALF THE TIME.' },
  { id: 'line', kind: 'ship', name: 'LONGER LINE', cost: 1400, line: 'THIRTY MORE METRES TO GET IT RIGHT IN.' },
  { id: 'engine', kind: 'ship', name: 'BIGGER ENGINE', cost: 2600, line: 'A QUARTER MORE PUSH. THE STEERING IS STILL UP TO YOU.' },
  { id: 'paint', kind: 'paint', name: 'NEW PAINT', cost: 300, line: 'NO USE AT ALL. LOVELY.' }];
export const item = id => SHOP.find(i => i.id === id), has = (G, id) => (G.save.own || []).includes(id);
export const WAYS = { hush: 'THE USUAL WAY', roof: 'OFF A ROOF', wet: 'FISHED OUT', home: 'OVER THE PAD', pillow: 'OFF THE PILLOW', echo: 'FOOLED BY AN ECHO', bubble: 'IN A BUBBLE', sleep: 'SUNG TO SLEEP' };
export function fit(G) { G.ship.plane = has(G, 'engine') ? { ...SHIP, thrust: SHIP.thrust * 1.25 } : SHIP; G.gear = item(G.save.gear) && has(G, G.save.gear) ? G.save.gear : null; G.echo = G.bubble = G.pillow = null; G.sleep = 0; G.ready = 0; G.notes = []; G.fooled = 0; }
// Buying, or picking up something you own. Returns what happened.
export function buy(G, id) {
  const v = G.save, i = item(id), own = v.own ||= []; if (i.kind !== 'paint' && own.includes(id)) { if (i.kind !== 'gear') return 'have'; v.gear = v.gear === id ? null : id; fit(G); G.keep(); return 'carry'; }
  if (v.bank < i.cost) return 'poor'; v.bank -= i.cost; if (i.kind === 'paint') v.paint = ((v.paint || 0) + 1) % PAINTS.length; else { own.push(id); if (i.kind === 'gear') v.gear = id; } fit(G); G.keep(); return 'bought';
}
export function tick(G, dt, c) {
  const s = G.ship, h = G.him, { f, u } = axes(s), g = G.gear, st = G.state, down = h.down, live = st === 'chase' || (st === 'fall' && !down.sat); G.ready = Math.max(0, G.ready - dt);
  if (c.gear && g && g !== 'lullaby') { const can = g === 'echo' ? st === 'chase' : live; if (!can || G.ready) G.snd.tick?.(); else { G.ready = item(g).wait; G.buzz = [.6, 60]; G.snd.gear?.(g); if (g === 'pillow') G.pillow = { p: add(s.p, u, -2.5), v: add(s.v, f, 55), t: 15, open: 0 }; if (g === 'echo') G.echo = { p: [...s.p], q: [...s.q], t: 9 }; if (g === 'bubble') G.bubble = { p: add(s.p, f, 7), v: add(s.v, f, 62), t: 6 }; } }
  const E = G.echo; if (E && (E.t -= dt) < 0) G.echo = null;
  const P = G.pillow; if (P) { // flies out, opens, and sinks like something with nowhere to be
    P.t -= dt; const was = P.open; P.open = Math.min(1, P.open + dt * 1.3); if (was < .5 && P.open >= .5) G.snd.puff?.(); const k = Math.exp(-dt * (P.open > .5 ? 3 : .3)); P.v = [P.v[0] * k, P.v[1] * k - (P.open > .5 ? 6 * dt : 0), P.v[2] * k]; P.p = add(P.p, P.v, dt); if (P.p[1] < 2) P.p[1] = 2;
    const e = sub(h.p, P.p), v = h.vel || [0, 0, 0]; if (P.open > .5 && Math.hypot(e[0], e[2]) < 15 && Math.abs(e[1]) < 6 && !(P.shut > G.time)) { if (st === 'fall' && !down.sat && !down.glide && !(down.float > 0) && v[1] < P.v[1] - 1) { P.shut = G.time + 1; down.v = [down.v[0] * .55, 17, down.v[2] * .55]; h.p[1] = Math.max(h.p[1], P.p[1] + 4); down.way = 'pillow'; if ((down.bounces = (down.bounces || 0) + 1) <= 3) G.pay('OFF THE PILLOW', 60); G.snd.boing?.(); P.dent = .5; } else if (st === 'chase' && h.run) { P.shut = G.time + 2; h.run.v = add(h.run.v.map(x => x * .25), [0, 9, 0]); G.snd.boing?.(); P.dent = .5; G.hush(); } }
    P.dent = Math.max(0, (P.dent || 0) - dt); if (P.t < 0) G.pillow = null;
  }
  const B = G.bubble; if (B) { B.t -= dt; const k = Math.exp(-dt * .35), a = B.p; B.v = B.v.map(v => v * k); B.p = add(add(a, B.v, dt), [Math.sin(G.time * 5), Math.cos(G.time * 4), 0], dt * 3);
    for (const k of G.cars) { const d = sub(k.p, B.p); if (len(d) > 9.5) continue; if (k === h) { if (h.run) { const v = h.run.v.map(v => v * .3); G.drop('bubble'); h.down.v = v; } if (st === 'fall' || G.state === 'fall') { h.down.float = 9; h.down.way = 'bubble'; G.snd.puff?.(); G.bubble = null; } break; } if (!(k.cross > G.time)) { k.cross = G.time + 4; k.dip = 3.4; G.pay('BUBBLED A NEIGHBOR', -60); G.snd.honk?.(k.p); G.bubble = null; break; } } if (G.bubble && (B.t < 0 || G.wall(B.p))) { G.bubble = null; G.snd.pop?.(); } }
  if (G.gear === 'lullaby' && st === 'chase') { const d = sub(h.p, s.p), D = len(d), on = c.sing && D < 85 && dot(unit(d), f) > .965; G.singing = on; if (on) { G.sleep = Math.min(1, G.sleep + dt / 7); if (!(G.note > G.time)) { G.note = G.time + .375; G.snd.note?.(G.tune = ((G.tune ?? -1) + 1) % 16); G.notes.push({ t: 0, k: G.tune % 3, a: G.time * 9 }); } if (G.sleep >= 1) { const v = h.run.v; G.drop('sleep'); h.down.v = v.map((x, i) => i === 1 ? 0 : x); h.down.glide = 24; h.down.way = 'sleep'; } } else G.sleep = Math.max(0, G.sleep - dt * .09); } else G.singing = false;
  G.notes = G.notes.filter(n => (n.t += dt * 1.4) < 1);
}
// What a falling car does when it is not simply falling: gravity and drag for this frame, or null.
export function drift(G, dt) { const d = G.him.down; if (d.float > 0) { d.float -= dt; if (d.float <= 0) { G.snd.pop?.(); G.say('DISPATCH', 'POP. THERE THEY GO. QUICKLY NOW!'); } return { g: d.v[1] < 4 ? -5 : 0, drag: 1.1 }; } if (d.glide > 0) { d.glide -= dt; const sp = Math.hypot(d.v[0], d.v[2]) || 1, k = 1 + (Math.max(11, sp - 9 * dt) - sp) / sp; d.v = [d.v[0] * k, d.v[1] * Math.exp(-dt * 2), d.v[2] * k]; G.him.q = quat.nlerp(G.him.q, quat.look([d.v[0], 0, d.v[2] || -.1], [0, 1, 0]), 1 - Math.exp(-dt * 2)); if (d.glide <= 0) G.say('DISPATCH', 'THEY\'VE SLIPPED OFF THE PEDALS. CATCH THEM!'); return { g: 0, drag: 0 }; } return null; }
// How a runner feels about an echo: they will not go near it.
export function spook(G, go) { const E = G.echo, h = G.him, r = h.run; if (!E) return go; const e = sub(h.p, E.p), D = len(e); if (D > 190 || dot(e, go) > .3 * D) return go; G.fooled = G.time + 7; if (D < 150 && !(r.shy > G.time)) { r.shy = G.time + 6; r.way *= -1; G.snd.scan?.(); } return unit(add(go, e, 2.2 / D * clamp(150 / D, .6, 2))); }
export const reach = G => has(G, 'line') ? 125 : 95;
