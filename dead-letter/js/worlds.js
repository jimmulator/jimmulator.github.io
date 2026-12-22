// The worlds, one after another. A world is seven places, the country round them, its weather, its song and how it ends.
import { Stage } from './stage.js';
import { STREETS, Hill } from './town.js';
import { Meadow, MEADOWS, Above, goodnight } from './above.js';
import { House, HOUSE, Weather, comeHome } from './late.js';
import { Under, CORNERS, Below, kept } from './under.js';
import { Paper, FOLDS, Eyelid, morning, LETTER5 } from './dawn.js';
import { handMeshes } from './hands.js';
const hex = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const env = (fog, skyA, skyB, amb, gnd, sunC, far = 230, near = 24) => ({ fog: hex(fog), fogS: hex(fog).map((v, i) => Math.min(1, v * 1.15 + [.1, .06, .08][i])), skyA: hex(skyA).map(v => v * 1.25), skyB: hex(skyB).map(v => v * 1.25), amb, gnd, sunC, fogR: [near, far] });
export const WORLDS = [
  { name: 'EVERYONE IS ASLEEP', no: 'ONE', unit: 'STREET', post: 'LETTERS DELIVERED', Stage, places: STREETS, song: 'asleep', far: () => new Hill(), nod: [67.2, 76.4],
    // Each street has its own weather: coloured fog, and the light that goes with it.
    air: [env('7078c8', 'e0d8ff', 'd8dcff', [.62, .66, 1.0], [.48, .38, .66], [.62, .58, .5]), env('c06ca0', 'ffd0e0', 'e0c8ff', [.74, .6, .9], [.52, .34, .58], [.62, .5, .4]), env('1c5c84', '70c0e0', '88a8f0', [.36, .48, .8], [.22, .26, .5], [.14, .16, .24], 190), env('d08468', 'ffd8b0', 'd8b8f0', [.8, .68, .82], [.58, .38, .5], [.66, .5, .34]), env('3c9088', 'a0f0d8', '98c8f0', [.5, .7, .84], [.3, .42, .54], [.26, .3, .3], 205), env('3c3c98', 'a8a0f8', 'a8a8ff', [.52, .52, .94], [.36, .28, .62], [.3, .26, .36], 205), env('e08c98', 'ffd8d0', 'f0c8f0', [.80, .64, .82], [.56, .32, .46], [.6, .48, .40], 260)] },
  { name: 'NOBODY CAN SLEEP', no: 'TWO', unit: 'MEADOW', post: 'POSTCARDS FOUND', Stage: Meadow, places: MEADOWS, song: 'count', far: () => new Above(handMeshes()[1].open), nod: [84.4, 93.4], end: goodnight, sky: 1,
    // It gets later as you go.
    air: [env('ffc0a8', 'fff0e0', 'e8e0ff', [.86, .8, .98], [.72, .56, .72], [.62, .52, .4], 330, 30), env('98d8c8', 'e0fff0', 'c8e8ff', [.76, .9, .94], [.5, .62, .7], [.5, .5, .4], 320, 30), env('b0a4e8', 'e8d8ff', 'd0d8ff', [.76, .74, 1.0], [.58, .46, .76], [.46, .42, .42], 310, 30), env('f0b860', 'fff0b8', 'ffd8d8', [.94, .8, .76], [.72, .5, .5], [.66, .5, .28], 320, 30), env('e08cb0', 'ffc8e0', 'd8b8ff', [.84, .66, .9], [.6, .38, .62], [.5, .38, .34], 300, 28), env('5c58b8', 'a8a0f8', '9898f0', [.58, .56, .96], [.4, .32, .66], [.3, .26, .34], 290, 26), env('2c2c74', '6c68c8', '6868c0', [.44, .46, .82], [.28, .24, .54], [.2, .18, .26], 290, 24)] },
  { name: 'SOMEBODY IS LATE', no: 'THREE', unit: 'ROOM', post: 'MESSAGES TAKEN', Stage: House, places: HOUSE, song: 'late', far: () => new Weather(), nod: [73.6, 80.4], end: comeHome, sky: 2,
    // The rain gets darker, and the lamp seems brighter for it.
    air: ['345c78', '40507c', '346070', '5c4c70', '304c80', '445058', '54506c', '344c84', '4c3c64', '3c5870', '443c70', '2c4470'].map((f, i) => env(f, ['c8e0e8', 'c0c8e8', 'b8e0e8', 'e0c8d8', 'b0c8f0', 'c8d8d0', 'e0d0c8', 'b8c8f8', 'd8b8d8', 'c0e0d8', 'c8b8e8', 'b0c8f0'][i], 'a8b8f0', [.33, .36, .52], [.24, .2, .32], [.12, .1, .09], 300, 26)) },
  { name: 'SOMETHING IS WRONG', no: 'FOUR', unit: 'CORNER', post: 'PAGES FOUND', Stage: Under, places: CORNERS, song: 'wrong', far: () => new Below(), nod: [80.2, 89.6], end: kept, sky: 3,
    // Further under, and the strip of light along the floor gets thinner.
    air: ['543080', '403088', '304c84', '603078', '6c4078', '285c78', '582c60', '382868', '4c4484', '483480', '3c2060', '402454'].map((f, i) => env(f, ['f0d0ff', 'd0d0ff', 'c0f0ff', 'ffd0e8', 'ffe0e0', 'c0ffe8', 'ffc8e0', 'c8c0ff', 'd8e0ff', 'e8d0ff', 'd8b8f0', 'e0c8f0'][i], 'd0b8ff', [.52, .46, .74], [.34, .28, .5], [.2, .32, .34], 300, 24)) },
  { name: 'ALMOST MORNING', no: 'FIVE', unit: 'FOLD', post: 'NIGHTS FOUND', Stage: Paper, places: FOLDS, song: 'almost', far: () => new Eyelid(), nod: [80.2, 89.4], end: morning, sky: 4, letter: LETTER5,
    // The dark goes out of it, a little in every place. The thirteenth is the morning itself.
    air: ['8c70b0', '9474b4', '9c78b4', 'a880b4', 'b488b4', 'bc8cb0', 'c894b0', 'd09cac', 'dca4a8', 'e4b0a8', 'ecbca8', 'f4c8a8', 'fff4e0'].map((f, i) => { const k = i / 11; return i > 11 ? env(f, 'ffffff', 'fff4e0', [.86, .84, .86], [.62, .54, .5], [.5, .44, .34], 400, 60) : env(f, 'fff0f8', 'ffe8e8', [.6 + k * .2, .54 + k * .2, .74 + k * .04], [.42 + k * .14, .34 + k * .14, .5], [.34 + k * .3, .26 + k * .28, .2 + k * .1], 300, 26); }) },
];
