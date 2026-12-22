# Continue?

A role-playing game in the style of the late-1990s PlayStation, one of the Dead Air games. So far: one complete fight in the square at Last Light. For the Quest Browser and ordinary screens. No build step and no libraries.

Three heroes have waited since 1999 for their player to come back. You are not that player. In a fight, time stops after every turn, and you walk into the stopped moment and rearrange it. The dashed lines show exactly what will happen next: they are the real simulation, run ahead, so they are never wrong, and there are no dice. You get three touches a turn: a touch slides something up to 0.8 m and turns it up to a quarter circle. Putting it back gives the touch back. Orders are free. The enemies are painted fronts, hollow behind, and take double damage from there.

| | Quest controllers | Keyboard and mouse |
|---|---|---|
| Walk | Left thumbstick | WASD |
| Turn | Right thumbstick | Drag empty space |
| Take hold of something | Grip or trigger | Drag to turn it, Shift and drag to slide it |
| Turn what you hold | Twist your wrist, or the thumbstick | Drag |
| Change a hero's order | Trigger, pointing at them | Click them |
| Let time run | Hold A or X | Hold Space |
| Undo | B | Z |
| Menu | Y | Esc |
| Stand where you are now | Press a thumbstick | - |

`js/fight.js` holds the rules and is the only place anything is decided. `js/game.js` runs the turns, the talking and the menus, `js/stage.js` the square, `js/figures.js` the puppets, `js/tex.js` everything painted, `js/script.js` every word, `js/render.js` the console. `js/channel.js` is the way in from the Dead Air menu. The music is written as notes in `music/compose.js` and baked by `music/bake.mjs`; the fight song plays one phrase per turn.

Tests: `node test/bots.mjs` plays the fight without pictures, from doing nothing to trying many things, and expects thinking to pay; `node test/vr.mjs <iwer.min.js>` checks the headset controls in Meta's WebXR emulator. Run `node test/version.mjs` here before every release, so browsers fetch the new files.
