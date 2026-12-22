// Your hands. Pyjama cuffs, and a red thread round the first finger so as not to forget something.
import { quat, TAU } from './math.js';
import { Part } from './stage.js';
const P3 = Math.PI;
// Built pointing away from you (-z), palm down; `s` is +1 for the right hand. curl: how bent each finger is, first finger first.
function shape(s, curl, thumb) {
  const P = new Part(), m = P.op, skin = [1.15, 1.12, 1.12]; m.set({ tex: 'skin', col: skin }); m.tube([[0, 0, .72, .3], [0, 0, .5, .4], [0, .03, 0, .58], [0, .03, -.45, .6], [0, 0, -.68, .5], [0, -.02, -.78, .25]], 10, { rep: 1.6, flat: .46 });
  for (let i = 0; i < 4; i++) { const x = s * (-.42 + i * .28), L = [.34, .38, .36, .28][i], r = [.145, .15, .145, .125][i], pts = [[x, .03, -.55, r]]; let a = 0, y = .03, z = -.68; for (let k = 0; k < 3; k++) { pts.push([x + s * (i - 1.5) * .02 * k, y, z, r * (1 - k * .06)]); a += curl[i] * (k ? 1.0 : .85); y -= Math.sin(a) * L; z -= Math.cos(a) * L; } pts.push([x + s * (i - 1.5) * .05, y, z, r * .75], [x + s * (i - 1.5) * .05, y - Math.sin(a) * .07, z - Math.cos(a) * .07, .02]); m.set({ tex: 'skin', col: skin }); m.tube(pts, 6, { rep: .9 });
    if (i === 0) { const q = pts[1], w = pts[2], c = [0, 1, 2].map(k => q[k] * .45 + w[k] * .55); m.set({ tex: 'redthread', col: [1.3, 1.3, 1.3] }); m.tube([[c[0], c[1], c[2] + .06, r * 1.22], [c[0], c[1], c[2] - .06, r * 1.22]], 7, { rep: .5 }); m.tube([[c[0], c[1] + r, c[2], .035], [c[0] + .12, c[1] + r + .14, c[2] + .03, .035], [c[0] + .2, c[1] + r, c[2] + .02, .03]], 4, { rep: .3 }); m.tube([[c[0], c[1] + r, c[2], .035], [c[0] - .13, c[1] + r + .12, c[2] + .03, .035], [c[0] - .2, c[1] + r - .03, c[2] + .05, .03]], 4, { rep: .3 }); } }
  m.set({ tex: 'skin', col: skin }); const t = thumb; m.tube([[-s * .3, -.02, .22, .2], [-s * (.55 + t * .1), -.05, -.06, .18], [-s * (.72 - (1 - t) * .3), -.08 - (1 - t) * .22, -.36, .155], [-s * (.8 - (1 - t) * .55), -.1 - (1 - t) * .3, -.62, .12], [-s * (.8 - (1 - t) * .55), -.1 - (1 - t) * .3, -.68, .02]], 6, { rep: .9 });
  m.set({ tex: 'pyjama', col: [1.1, 1.1, 1.1] }); m.tube([[0, 0, .5, .44], [0, 0, .52, .62], [0, 0, .78, .64], [0, 0, .84, .54], [0, -.05, 1.9, .72], [0, -.2, 3.4, .95]], 9, { rep: 1.4, around: 2, flat: .8 }); return P;
}
export function handMeshes() { return [-1, 1].map(s => ({ open: shape(s, [.1, .06, .08, .14], 1), fist: shape(s, [1.05, 1.15, 1.2, 1.25], .25), point: shape(s, [.08, 1.1, 1.2, 1.25], .4) })); }
// From how a controller is held to how the hand above is built.
// The last turn lifts the fingers a little, so a relaxed wrist looks relaxed.
export const GRIP = [[-.5, .5, .5, .5], [-.5, -.5, -.5, .5]].map(q => quat.mul(q, quat.axis(1, 0, 0, .42)));
