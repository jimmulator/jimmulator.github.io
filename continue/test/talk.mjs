// Walks through every answer you can give in chapter one. Checks that each line fits its window and that nobody is left without one.
// usage: node test/talk.mjs
import assert from 'assert'; import { wrap, textW } from '../js/ui.js'; import * as I from '../js/inn.js'; import { HELLO, WIN } from '../js/script.js';
const fresh = () => ({ trust: { odile: 0, bram: 0, wick: 0 }, said: {}, own: [], gear: { odile: {}, bram: {}, wick: {} } }), copy = M => JSON.parse(JSON.stringify(M)); let lines = new Set(), ends = 0;
function walk(q, M) { // every way through a conversation; returns the saves it can end with
  q = [...q]; while (q.length) { const s = q.shift(); if (typeof s === 'function') { q.unshift(...[s(M)].flat()); continue; } assert(s, 'a missing step'); if (s.text !== undefined) { assert(typeof s.text === 'string' && !/undefined/.test(s.text)); assert(/^[ -~]*$/.test(s.text), 'odd letters: ' + s.text); assert(wrap(s.text, 278).length <= 4, 'too long: ' + s.text); lines.add(s.text); continue; }
    assert(s.ask.length === 3 || s.ask.length === 2); return s.ask.flatMap(a => { assert(textW(a.say) < 200, 'answer too wide: ' + a.say); lines.add(a.say); const m = copy(M); a.do?.(m); return walk([...(typeof a.then === 'function' ? a.then(m) : a.then), ...q], m); }); } return [M]; }
walk(HELLO, fresh()); for (const kept of ['bluff', 'quiet', 'truth']) walk(WIN(kept), fresh());
const key = M => JSON.stringify([M.trust, M.said]), uniq = L => [...new Map(L.map(m => [key(m), m])).values()];
let at = uniq(walk(I.ARRIVE, fresh())); for (const h of ['odile', 'bram', 'wick', 'book']) at = uniq(at.flatMap(M => walk(I.TALK[h][0], M))); console.log(at.length, 'different evenings before they compare notes');
for (const c of [...Object.values(I.TALK), ...Object.values(I.OUTSIDE)]) for (const v of c) for (const M of [at[0], at[at.length - 1]]) walk(v, copy(M));
const some = at.filter((_, i) => i % 7 === 0), after = uniq(some.flatMap(M => walk(I.COMPARE, M))), n = [0, 0, 0, 0]; for (const M of after) n[Object.values(M.trust).filter(v => v >= I.TRUSTS).length]++; ends = uniq(after.filter((_, i) => i % 29 === 0).flatMap(M => walk(I.AFTER, M))).length; walk(I.DOOR, fresh()); for (const [, g] of Object.values(I.GIFTS)) walk(g, fresh());
console.log('friends by the fight, 0 to 3:', n.map(v => Math.round(v / after.length * 100) + '%').join(' ')); console.log(lines.size, 'lines, all of them fit;', ends, 'endings looked at');
for (const c of [...I.CHATTER, ...I.SQUARECHAT]) assert(textW(c[1]) < 230 && textW(c[3]) < 230);
// Everything hidden can be pointed at, has something to say, and every gift belongs to one of them.
const { FINDS } = await import('../js/stage.js'); for (const [k, T] of [['square', I.OUTSIDE], ['inn', I.TALK]]) for (const f in FINDS[k]) assert(T[f] && I.NAMES[f], 'nothing to say about ' + f); for (const k in I.OUTSIDE) assert(['odile', 'bram', 'wick'].includes(k) || FINDS.square[k], 'cannot be reached: ' + k); for (const k in I.GIFTS) assert(k.startsWith('sq_') ? FINDS.square[k.slice(3)] : FINDS.inn[k], 'cannot be reached: ' + k); console.log('every hidden thing can be reached');
