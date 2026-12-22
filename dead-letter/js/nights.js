// Reasons to come back: the nights at three in the morning, the letters nobody was meant to find, and a pale copy of your own best run.
import { clamp, lerp, TAU } from './math.js';
import { Pim } from './pim.js';

// --- three in the morning -------------------------------------------------------------
// Every place again, on one of the nights Pim waited up alone. Which night it was, and what he said to nobody.
export const NIGHTS = [
  [[1, 'THEY ASKED ME TO STAY UP. SO I WILL STAY UP.', 'f_glad'], [2, 'THEY SAID GOODNIGHT TO ME FIRST. BEFORE THE LAMP, EVEN.', 'f_glad'], [9, 'PEOPLE KEEP ASKING IF I AM TIRED. I AM NOT TIRED.'], [31, 'THEY TOLD ME ABOUT THE DARK. I SAID I WOULD SPEAK TO IT.'], [58, 'I SPOKE TO IT. IT IS ONLY SHY.', 'f_glad'], [100, 'A HUNDRED. I THOUGHT SOMEBODY MIGHT MENTION IT.']],
  [[364, 'TOMORROW IT IS A YEAR. I AM NOT GOING TO SAY ANYTHING. I WANT THEM TO GUESS.'], [365, 'THEY GUESSED. THERE WAS A CAKE. IT WAS A DRAWING OF A CAKE.', 'f_glad'], [611, 'THEY FELL ASLEEP HALFWAY THROUGH GOODNIGHT. I FINISHED IT FOR THEM.'], [790, 'WE COUNTED TOGETHER. THEY GOT TO SIX. THEN IT WAS ONLY ME.'], [1002, 'THEY HAVE A NEW LAMP. THEY SAY IT IS FOR READING.', 'f_worry'], [1266, 'THEY DID NOT SAY GOODNIGHT. THEY WERE VERY TIRED. IT IS ALL RIGHT.', 'f_worry']],
  [[1267, 'NOR TONIGHT.', 'f_worry'], [1500, 'THEY WHISPERED TO SOMEBODY ON A TELEPHONE. I KEPT VERY STILL.'], [1893, 'THE BED IS LONGER. I DID NOT SEE ANYBODY CARRY IT IN.'], [2190, 'I LEFT A NOTE ON THE PILLOW. IN THE MORNING IT HAD GONE. SO THAT IS SOMETHING.', 'f_glad'], [2555, 'SEVEN YEARS. THAT IS ALL OF MY AGE, AGAIN.'], [3021, 'THEY CAME IN VERY LATE, WITH THEIR SHOES IN THEIR HAND. I WAS SO PLEASED.', 'f_glad'], [3400, 'THERE ARE BOXES EVERYWHERE. I EXPECT I AM IN ONE OF THEM.'], [3401, 'IT IS A DIFFERENT CEILING. I WALKED ALL NIGHT TO FIND IT.', 'f_glad'], [4380, 'I STILL SAY IT, AT THE USUAL TIME. GOODNIGHT. THEN I WAIT A BIT. IN CASE.'], [5113, 'I HEARD MY NAME. IT WAS SOMEBODY ELSE\'S NAME. IT WAS VERY LIKE IT.', 'f_worry'], [5475, 'I THINK THAT IS HALF OF THE NIGHTS. I DO NOT KNOW WHAT OF.']],
  [[6001, 'SOMETHING CAME UP THE STAIRS. IT WAS ONLY A WORRY. I SAT ON IT.'], [6002, 'IT CAME BACK WITH ANOTHER ONE.', 'f_wide'], [6390, 'THEY LIE AWAKE NOW, AND LOOK AT THE CEILING. I WAVE.'], [6777, 'THE BAD DREAMS USED TO HAVE TEETH. NOW THEY HAVE ENVELOPES.', 'f_worry'], [7300, 'TWENTY YEARS. THE DARK AND I ARE GOOD FRIENDS BY NOW.', 'f_glad'], [7512, 'THEY CRIED TONIGHT. I HELD THE CORNER OF THE BLANKET. I DO NOT THINK THEY FELT IT.', 'f_worry'], [7513, 'I HELD IT AGAIN. TO BE SURE.'], [8030, 'I AM GOING A LITTLE SEE-THROUGH. IT IS USEFUL FOR HIDING.'], [8401, 'I FORGOT WHAT I WAS KEEPING WATCH FOR. THEN I LOOKED AT THEM, AND REMEMBERED.', 'f_glad'], [8888, 'ALL THE EIGHTS. NOBODY ELSE WAS UP TO TELL.'], [9125, 'TWENTY-FIVE YEARS. MY LEGS ARE ONLY PAPER, YOU KNOW.', 'f_worry']],
  [[9490, 'THEY SAID SOMETHING IN THEIR SLEEP. IT MIGHT HAVE BEEN PIM.', 'f_wide'], [9491, 'I LISTENED ALL NIGHT. IT WAS PROBABLY SWIM.'], [9855, 'I YAWNED. NOBODY SAW. PLEASE DO NOT TELL ANYBODY.', 'f_wide'], [10001, 'I MISSED THE ROUND NUMBER. I WAS BUSY WITH A MOTH.'], [10220, 'IF THEY NEVER NEED ME AGAIN, THAT IS GOOD. IT MEANS THEY SLEEP WELL.'], [10411, 'I PRACTISED WHAT TO SAY. HELLO. NO. HELLO, IT IS ONLY ME.'], [10600, 'THEY HUMMED IT TODAY. OUR SONG. THEY DID NOT KNOW WHERE IT WAS FROM.', 'f_glad'], [10777, 'I AM TIRED. I CAN SAY SO AT THREE. IT DOES NOT COUNT AT THREE.', 'f_shut'], [10900, 'THE LETTER CAME BACK AGAIN. I WILL HAVE TO TAKE IT MYSELF.'], [10955, 'MY BAG IS PACKED. IT IS ONE LETTER. IT IS A SMALL BAG.'], [10956, 'TOMORROW I WILL GO AND FIND THEM. I WILL START AT THE FOOT OF THE BED.', 'f_glad']],
];
export const count = n => String(n).replace(/(\d)(\d{3})$/, '$1,$2');
const dim = (v, k) => v.map((q, i) => q * k[i]), seen = new Map();
export function atThree(a) { let e = seen.get(a); if (!e) seen.set(a, e = { ...a, fog: dim(a.fog, [.26, .3, .46]), fogS: dim(a.fogS, [.26, .3, .5]), skyA: dim(a.skyA, [.3, .36, .56]), skyB: dim(a.skyB, [.34, .4, .62]), amb: dim(a.amb, [.5, .56, .78]), gnd: dim(a.gnd, [.46, .5, .72]), sunC: dim(a.sunC, [.3, .4, .6]), fogR: [a.fogR[0] * .8, a.fogR[1] * .75] }); return e; }

// --- lost letters ----------------------------------------------------------------------
// Three to a world, tucked in behind things. They are asleep, so it is your hand that has to find them. [place, where it is, what it says]
export const LOST = [
  [[1, [-4.15, 5.7, -2.4], 'DEAR YOU, I DO NOT KNOW WHERE YOU LIVE NOW.'], [3, [-8.3, 6.6, -.75], 'THERE IS SOMEBODY WHO WOULD LIKE TO SEE YOU.'], [5, [-8.1, 7, -5.95], 'HE SAYS HE DOES NOT MIND WAITING. HE WOULD SAY THAT.']],
  [[0, [-8.75, 1.7, -.95], 'WHEN I CAN NOT SLEEP I MAKE THINGS UP. MOSTLY SHEEP.'], [3, [1.75, 7.1, -5.9], 'ONE IS NOT A SHEEP. HE LOOKS AFTER THE OTHERS.'], [5, [-4.75, 4.3, -2.5], 'PLEASE DO NOT TELL HIM THAT HE IS ONLY SMALL.']],
  [[1, [6.25, -.7, -2], 'DO YOU STILL LEAVE THE DOOR OPEN A BIT? I DO.'], [5, [-7.05, .2, -2], 'I ASKED IF YOU GET TOO OLD FOR IT. NOBODY SAID.'], [9, [-7.45, 5.2, -2], 'IF YOU DO, THEN TELL HIM YOURSELF. AND BE NICE.']],
  [[0, [-7.9, .75, -2.9], 'I AM NOT SCARED OF UNDER THE BED. HE WENT AND LOOKED.'], [4, [-4.15, .15, -2.9], 'HE CAME BACK ALL DUSTY. HE SAID IT WAS FINE.'], [8, [-6.35, 3.7, -2.2], 'SO IF YOU ARE EVER SCARED, HE WILL GO FIRST.']],
  [[1, [-1.25, 2.6, -2.9], 'DID WE TURN OUT ALL RIGHT? YOU DO NOT HAVE TO SAY.'], [5, [-2.55, 1.6, -2.2], 'I HOPE YOU STILL DRAW. I AM QUITE GOOD AT HIM NOW.'], [9, [5.65, -.7, -2.2], 'THIS IS THE END OF THE PAPER. GOODNIGHT TO YOU TOO.']],
];
export const LAST = 'P.S. YOUR HANDS ONLY HOLD WHAT IS ASLEEP. HE IS ASLEEP NOW. SO YOU CAN HOLD HIS HAND.';
export const TOTAL = LOST.flat().length;
export function tuck(w, i, s) { // put the ones that belong here in their places
  s.lost = LOST[w].map(([n, p, words], k) => { if (n !== i) return null; const P = s.part({ p: [...p] }), m = P.cut; m.set({ tex: 'lost', col: [1.1, 1.1, 1.1] }); m.quad([-.4, -.4, 0], [.4, -.4, 0], [.4, .4, 0], [-.4, .4, 0], { two: true }); return { kind: 'lost', id: `l${w}.${k}`, P, p, words, t: 3, to: 'A LOST LETTER', at: () => P.p }; }).filter(Boolean);
}

// --- your best run, walking about -----------------------------------------------------------
const STEP = .12, LONG = 240, FAR = 'deadletter-runs';
const pack = a => { const u = new Uint8Array(new Int16Array(a).buffer); let s = ''; for (const b of u) s += String.fromCharCode(b); return btoa(s); }, unpack = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); };
export class Runs {
  constructor() { try { this.all = JSON.parse(localStorage[FAR] || '{}'); } catch { this.all = {}; } }
  of(key) { return this.all[key]; }
  start(key) { this.now = { key, t: 0, n: 0, g: [], due: 0 }; const g = this.all[key]?.g; try { this.path = g ? unpack(g) : null; } catch { this.path = null; } }
  stop() { this.now = this.path = null; }
  touch() { if (this.now) this.now.n++; }
  tick(dt, p) { const r = this.now; if (!r) return; r.t += dt; if (r.t >= r.due && r.t < LONG) { r.due += STEP; r.g.push(...p.p.map(v => Math.round(clamp(v, -900, 900) * 32)), Math.round((p.a - Math.floor(p.a / TAU) * TAU) * 1000), (p.air ? 1 : 0) + (p.chuting ? 2 : 0)); } }
  // There. How long it took and how often you had to help, and whether either was the best yet.
  done() {
    const r = this.now; if (!r) return null; const old = this.all[r.key], t = Math.round(r.t * 10) / 10, fast = !old || t < old.t, few = !old || r.n < old.n; this.all[r.key] = { t: fast ? t : old.t, n: few ? r.n : old.n, g: fast ? r.t < LONG ? pack(r.g) : undefined : old.g }; this.now = null; try { localStorage[FAR] = JSON.stringify(this.all); } catch { this.all[r.key].g = undefined; }
    return { t, n: r.n, old, fast: !!old && fast, few: !!old && few };
  }
  // Where the best run was at this moment of it.
  where() { const g = this.path, r = this.now; if (!g || !r) return null; const f = r.t / STEP, i = Math.floor(f), u = f - i; if ((i + 2) * 5 > g.length) return null; const a = i * 5, b = a + 5, q = k => lerp(g[a + k], g[b + k], u) / 32; let d = (g[b + 3] - g[a + 3]) / 1000; d -= Math.round(d / TAU) * TAU; return { p: [q(0), q(1), q(2)], a: g[a + 3] / 1000 + d * u, v: [0, 1, 2].map(k => (g[b + k] - g[a + k]) / 32 / STEP), air: !!(g[a + 4] & 1), chuting: !!(g[a + 4] & 2) }; }
}
export const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export const touches = n => n === 1 ? '1 TOUCH' : n + ' TOUCHES';
export class Pale { // the same paper, held up to the light
  constructor() { this.pim = new Pim(); this.pim.noShadow = true; }
  upload(R) { this.pim.upload(R); }
  draw(out, at, near, parent, dt, t) { const g = this.pim; g.p = at.p; g.a = at.a; g.v = at.v; g.air = at.air; g.chuting = at.chuting; g.speed = Math.hypot(at.v[0], at.v[2]); if (!g.air) g.walk += g.speed * dt * 3.1; g.mood = 'f_open'; const all = [], k = clamp((Math.hypot(...near.map((v, i) => v - at.p[i])) - .3) / 1.6, .12, 1) * .42; g.draw(all, parent, dt, t); for (const q of all) if (q.g.op) out.push({ ...q, g: { op: q.g.op }, alpha: k, tint: [.75, .95, 1.5] }); }
}
export const mirror = q => [q[0], -q[1], -q[2], q[3]];
