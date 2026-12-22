# Continue?

A role-playing game in the style of the late-1990s PlayStation, one of the Dead Air games. So far: a fight in the square, and six chapters: the inn at Last Light, Cold Hollow, the orchard hospital, Penny Row, the campfire and the castle. It is complete. For the Quest Browser and ordinary screens. No build step and no libraries.

Three heroes have waited since 1999 for their player to come back. You are not that player. In a fight, time stops after every turn, and you walk into the stopped moment and rearrange it. The dashed lines show exactly what will happen next: they are the real simulation, run ahead, so they are never wrong, and there are no dice. You get three touches a turn: a touch slides something up to 0.8 m and turns it up to a quarter circle. Putting it back gives the touch back. Orders are free, and so is moving a hero who trusts you, which depends on how you have treated them. Gear, found by exploring, never adds a number: it changes what the lines do. The enemies are painted fronts, hollow behind, and take double damage from there. In the orchard some turns run backward: everybody is on the other side, and whatever anybody does leaves by their back. On Penny Row whatever everybody did last turn happens again on top of this one, in pencil. At the campfire red LUMPs set off everything near them, and the last thing you fight falls the way it is facing.

| | Quest controllers | Keyboard and mouse |
|---|---|---|
| Walk | Left thumbstick | WASD |
| Turn | Right thumbstick | Drag empty space |
| Take hold of something | Grip or trigger | Drag to turn it, Shift and drag to slide it |
| Turn what you hold | Twist your wrist, or the thumbstick | Drag |
| Change a hero's order | Trigger, pointing at them | Click them |
| Talk to someone, or look at something | Trigger, pointing at them | Click them |
| Let time run | Hold A or X | Hold Space |
| Undo | B | Z |
| Menu | Y | Esc |
| Stand where you are now | Press a thumbstick | - |

`js/fight.js` holds the rules and is the only place anything is decided. `js/game.js` runs the turns, the talking and the menus, `js/stage.js` the square and the inn, `js/hollow.js` Cold Hollow (its words are in `js/cold.js`), `js/orchard.js` the orchard hospital (its words are in `js/apple.js`), `js/row.js` Penny Row (its words are in `js/penny.js`, the things you can find there and carry in `js/tools.js`), `js/map.js` the campfire on the map (its words are in `js/camp.js`, the battle that is only menus in `js/old.js`), `js/castle.js` the castle (its words are in `js/crown.js`, the endings in `js/ending.js`), `js/figures.js` the puppets, `js/tex.js` everything painted, `js/script.js` the words in the square, `js/inn.js` every word of chapter one, `js/render.js` the console. `js/channel.js` is the way in from the Dead Air menu. The music is written as notes in `music/compose.js` and baked by `music/bake.mjs`; the fight song plays one phrase per turn. Only the songs of the place you are in are kept unpacked.

The save is `localStorage.continue`: `at` ('' at the start, square once the first fight is won, inn, knock, road when chapter one is over), `two` (chapter two: '' not been there, hollow, mended; `at` stays road), `three` (chapter three, the same way: orchard, mended), `four` (chapter four: row, mended), `five` (chapter five: camp, mended), `six` (chapter six: castle, mended; how it ended is `said.end`: finish, save or hands), `kept`, `trust`, `said`, `heard` (how often each person or thing has been looked at; the ones in the square start with `sq_`), `next`, `t` (seconds played), `own` (gear found) and `gear` (what each hero is using). The menu's room compares the exact words in `at`, so do not rename them; tell the menu when a value is added after road.

Tests: `node test/talk.mjs` takes every answer in all six chapters and checks that each line fits; `node test/bots.mjs` plays the fight without pictures, from doing nothing to trying many things, and expects thinking to pay (`node test/bots.mjs gear <fight> [part] [of how many]`, for square, inn, hollow, orchard, row, camp or castle, tries every mix of weapons, with no armor and with each set of it, 192 in all, and each must win); `node test/vr.mjs <iwer.min.js>` checks the headset controls in Meta's WebXR emulator (add a folder for stills and `square`, `inn`, `hollow`, `orchard`, `row`, `camp`, `fire` or `castle` to run one part). Run `node test/version.mjs` here before every release, so browsers fetch the new files.
