// The stand-in opponents: chase, shoot, overshoot, break away. They fly the same craft as the player.
import { clamp, rng } from './math.js';
import { craft, step, steer, lead, axes } from './flight.js';
const sub = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); };
export class Pilot {
  constructor(p, seed, skill = .5) { this.s = craft(p, seed * 1.7); this.R = rng(seed * 77 + 5); this.skill = skill; this.hp = 3; this.mode = 'roam'; this.t = 0; this.cool = 2; this.goal = this.away(); this.fire = false; }
  away() { const a = this.R() * 6.28, r = 500 + this.R() * 1500; return [Math.cos(a) * r, 450 + this.R() * 600, Math.sin(a) * r]; }
  // foe: the craft it is fighting. turn: whether it is this one's turn to attack, so the player is never swarmed.
  think(foe, turn, dt, ground) {
    const s = this.s, to = sub(foe.p, s.p), D = len(to), A = axes(s), ahead = to.reduce((a, v, i) => a + v * A.f[i], 0) / D, fa = axes(foe).f, tailed = D < 1300 && -to.reduce((a, v, i) => a + v * fa[i], 0) / D > .93 && ahead < .2; this.t -= dt; this.cool -= dt; this.fire = false;
    if (this.mode !== 'break' && (tailed || (this.mode === 'chase' && D < 130))) { this.mode = 'break'; this.t = 3 + this.R() * 3; const side = this.R() < .5 ? -1 : 1; this.goal = s.p.map((v, i) => v + A.r[i] * side * 600 + A.f[i] * 300 + (i === 1 ? this.R() * 400 - 200 : 0)); }
    else if (this.mode === 'break' && this.t < 0) { this.mode = 'roam'; this.goal = this.away(); } else if (this.mode === 'roam' && turn && this.t < 0) this.mode = 'chase'; else if (this.mode === 'chase' && !turn) { this.mode = 'roam'; this.goal = this.away(); }
    if (this.mode === 'roam' && len(sub(this.goal, s.p)) < 200) this.goal = this.away();
    let aim = this.goal; if (this.mode === 'chase') { const L = lead(s.p, foe.p, sub(foe.v, s.v), 320); aim = L ? L.p : foe.p; if (ahead > .97 && D < 600 && this.cool < 0) { this.fire = true; this.cool = 1.5 - this.skill; } }
    const d = unit(sub(aim, s.p)); if (ground && s.p[1] - ground(s.p[0] + s.v[0] * 3, s.p[2] + s.v[2] * 3) < 140) d[1] = Math.max(d[1], .45);
    step(s, { ...steer(s, unit(d), .55 + this.skill * .4), throttle: this.mode === 'chase' ? clamp((D - 150) / 300 + .3, .2, .95) : this.mode === 'break' ? .95 : .55 }, dt, ground);
  }
}
