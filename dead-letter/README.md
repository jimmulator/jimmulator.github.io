# Goodnight, Pim

A dreamlike platform game in the style of the late-1990s Nintendo 64, one of the Dead Air games. World one: Everyone Is Asleep. World two: Nobody Can Sleep. World three: Somebody Is Late. World four: Something Is Wrong. World five: Almost Morning. Live at https://jimmulator.github.io/dead-letter/, for the Quest Browser and ordinary screens. No build step and no libraries.

You run and jump as Pim, a small paper courier, and at the same time you are whatever is looking down at the town. Your hands can only touch what is asleep. Pim is awake, so they pass straight through. In world two everyone is awake, until you hold a hand over their eyes. In world three you carry a lamp, and the shadows of sleeping things are solid enough to stand on. In world four the bad dreams move only while nobody looks at them, so where you look is the move: your head in a headset, the mouse on a screen. In world five whatever the light touches wakes up and can no longer be held, so you move the light, or the shade.

| | Quest controllers | Keyboard and mouse | Touch | Gamepad |
|---|---|---|---|---|
| Walk | Either thumbstick | WASD or arrows | Left thumb | Left stick |
| Jump, hold to float | A or X | Space | Tap, hold | A |
| Move sleeping things | Grip or trigger | Drag | Drag | Mouse |
| Send someone to sleep | Hold a hand over their eyes, or point and squeeze | Press on the face and hold | Press and hold | Mouse |
| Lean | Your head | Q and E | Buttons | Right stick |
| Menu | B or Y | Esc | Button | Start |
| Sit where you are now | Press a thumbstick | - | - | - |

`js/worlds.js` lists the worlds. `js/town.js` holds the streets of world one, `js/stage.js` the things in them, `js/above.js` and `js/tex-above.js` everything in world two, `js/late.js` and `js/tex-late.js` everything in world three, `js/under.js` and `js/tex-under.js` everything in world four, `js/dawn.js` and `js/tex-dawn.js` everything in world five, `js/pim.js` Pim, `js/hands.js` your hands, `js/game.js` the rules, `js/render.js` the console and the television, `js/tex.js` and `js/sky.js` everything painted. `js/channel.js` is the way in from the Dead Air menu. The music is written as notes in `music/compose.js` and baked by `music/bake.mjs`; world two's are in `music/world-two/` and world three's in `music/world-three/`. Add `?street=3&world=2` to the address to start in a particular place.

Tests: `node test/play.mjs` plays all five worlds and expects every place to lead to the next; `node test/vr.mjs <iwer.min.js>` checks the headset controls in Meta's WebXR emulator. Run `node test/version.mjs` here before every release, so browsers fetch the new files.
