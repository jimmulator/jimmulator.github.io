# Come In

An open-world survival RPG, one of the Dead Air games. A tower somewhere to the north is reading out your name. Between you and it stand a few enormous things that nobody can explain, and the woman who used to keep their machines running. For the Quest Browser and ordinary screens. No build step and no libraries.

Take things apart for materials, make tools and weapons, light fires to make camps. Raw materials are only safe once you rest at a camp: fall, and they stay where you fell, with one chance to fetch them. Things you need to get on with are never lost. Shortcuts stay open.

| | Quest | Keyboard and mouse |
|---|---|---|
| Walk, run | Left stick, press it in to run | WASD, Shift |
| Turn | Right stick | Mouse |
| Jump, glider | A | Space |
| Take, open, climb | Grip | E, Space at a ledge |
| Fire, strike | Right trigger, or swing | Click |
| Steady a gun | Both hands on it | Right click |
| Slow time | Hold B, trigger marks parts | Hold F, click parts |
| Make things, stats, map | X | Tab |
| Next tool, reload | Y, left trigger | Wheel, R |
| Send your companion | Grip and point far off | Hold G |

## How it is put together

`js/height.js` the land, `js/land.js` the giants and everything built, `js/lights.js` the old lamps, `js/grow.js` grass and trees, `js/game.js` the rules, `js/world.js` who sees, hears and hits whom, `js/mind.js` how your companion thinks (it plans in a copy of the world, using only what it has seen), `js/lines.js` everything it says, `js/scene.js` puts the picture together, `js/main.js` hands, eyes and words. `sound/letters.mp3` is a synthetic voice reading the alphabet, so the radio can spell any name. (`js/game.js` and `js/lines.js` spoil things.)

## Tests

`node test/rules.mjs <part>` plays the rules without a page: fight handling focus wake hook glide line craft fall mate. `node test/vr.mjs <iwer.min.js>` plays the first minutes by hand in Meta's WebXR emulator, `node test/menu.mjs` goes in from the menu and back, `node test/look.mjs <folder>` takes stills, `node test/film.mjs` films the channel. Run `node test/version.mjs` before every release.
