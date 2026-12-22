# Soft Landing

A flying bounty hunter game, one of the Dead Air games. A ship that hovers, three cities full of flying traffic, and one car in it that somebody would like back. For the Quest Browser and ordinary screens. No build step and no libraries.

A bounty goes like this. Clues come over the radio while you fly. Look at cars and hold the scanner on them until one fits everything. Hail it, and it runs. Hush its engine without hitting anybody else, then catch it on a line before it falls on somebody, carry it home underneath you, and set it down like an egg. Everything you bump, wet or drop comes out of your pay. (`js/cases.js` spoils what they stole.)

| | Quest | Keyboard and mouse | Gamepad |
|---|---|---|---|
| Steer | Right grip takes the stick: move or tilt your hand, twist to turn | Mouse | Left stick |
| Power | Left grip takes the throttle. It stays where you leave it; all the way back brakes | W, S or wheel | RB, LB |
| Climb and sink, turn on the spot | Left thumbstick | Space, C | Right stick |
| Slide sideways while hovering | Lean the stick | A, D | - |
| Scan | Look at a car, hold left trigger | Point, hold right button | LT |
| Hush | Right trigger, nose on the ring | Left button | RT |
| Hail, throw the line | A | E | A |
| Use what you bought (hold, for the lullaby) | X | Q | X |
| Outside view | B | V | Y |
| How the view banks: with the ship, a little, not at all | In the menu | B | - |
| Menu (also: thumbsticks instead of stick and throttle) | Y | Esc | Start |
| Sit here from now on | Press a thumbstick | - | - |

Pay goes in the bank, and the counter (from the title or the pay slip) sells other ways to catch somebody: a pillow to throw under them, a ship made of light that they run from, a slow bubble, a lullaby. You carry one at a time. There are ship parts and paint too.

The view banks with the ship, so the cockpit stays still around you and the horizon tilts exactly as the dial shows. The menu can turn that down to a little, or keep the horizon level; the less it banks, the more the edges of the view close in hard turns.

`js/ship.js` is the ship: jets that hold it still and wings that take over between 70 and 170 km/h, built on the aircraft in `js/flight.js`. There are three cities, listed in `js/cities.js`, which is what the rest of the game asks. `js/city.js` is Halcyon, the garden city. `js/mizzle.js` is Mizzle, where it has rained for eleven years, with its own traffic, thefts and weather; its pictures are in `js/tex-mizzle.js` and its music in `music/mizzle/`. `js/teeter.js` is Teeter, a city hanging from arms above the clouds, with `js/tex-teeter.js` and `music/teeter/`; its wires sound when you fly close. `STREET` at the top of `js/mizzle.js` is how wide its streets are, in metres, and the blocks, roads and escape route all move to fit. `js/cases.js` makes bounties and traffic from a number, so they never run out, and no other car ever fits all three clues. `js/gear.js` is everything money buys. `js/game.js` runs the job and `js/view.js`, `js/hud.js` and `js/tex.js` draw it. `js/input.js` is every way of holding on, `js/sound.js` everything you hear except the music, which is written as notes in `music/compose.js` and baked by `music/bake.mjs`. Money, bounties and settings are kept in localStorage under `softlanding`.

Tests: `node test/fly.mjs` checks the ship. `node test/bounty.mjs [how many] [first rank] [city]` has a test pilot play whole bounties. `node test/gear.mjs` buys each piece of gear and makes a catch with it. `node test/vr.mjs <iwer.min.js> [folder] [city]` works every control in Meta's WebXR emulator. `node test/look.mjs <folder>` takes stills, `node test/film.mjs` films the menu's channel. Run `node test/version.mjs` here before every release, so browsers fetch the new files.
