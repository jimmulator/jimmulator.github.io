# Goodnight, Pim

A dreamlike platform game in the style of the late-1990s Nintendo 64, one of the Dead Air games. World one: Everyone Is Asleep. Live at https://jimmulator.github.io/dead-letter/, for the Quest Browser and ordinary screens. No build step and no libraries.

You run and jump as Pim, a small paper courier, and at the same time you are whatever is looking down at the town. Your hands can only touch what is asleep. Pim is awake, so they pass straight through.

| | Quest controllers | Keyboard and mouse | Touch | Gamepad |
|---|---|---|---|---|
| Walk | Either thumbstick | WASD or arrows | Left thumb | Left stick |
| Jump, hold to float | A or X | Space | Tap, hold | A |
| Move sleeping things | Grip or trigger | Drag | Drag | Mouse |
| Lean | Your head | Q and E | Buttons | Right stick |
| Menu | B or Y | Esc | Button | Start |
| Sit where you are now | Press a thumbstick | - | - | - |

`js/town.js` holds the streets, `js/stage.js` the things in them, `js/pim.js` Pim, `js/hands.js` your hands, `js/game.js` the rules, `js/render.js` the console and the television, `js/tex.js` and `js/sky.js` everything painted. `js/channel.js` is the way in from the Dead Air menu. The music is written as notes in `music/compose.js` and baked by `music/bake.mjs`.

Tests: `node test/play.mjs` plays the whole world and expects every street to lead to the next; `node test/vr.mjs <iwer.min.js>` checks the headset controls in Meta's WebXR emulator. Run `node test/version.mjs` here before every release, so browsers fetch the new files.
