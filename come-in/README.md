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
| Menu: make, pack, you, map, help | X, then point, or left stick and trigger | Tab, then click, or arrows and Enter |
| Next tool, reload | Y, left trigger | Wheel, R |
| Send your companion | Grip and point far off | Hold G |

## How it is put together

`js/ui.js` panels and lettering, `js/board.js` the menu: every page is a list, the chosen thing and one button. Nothing on a panel is smaller than about one degree across the eye. Lettering is Overpass (`font/`, SIL Open Font License). `js/height.js` the land, `js/land.js` the giants and everything built, `js/lights.js` the old lamps, `js/grow.js` grass and trees, `js/game.js` the rules, `js/world.js` who sees, hears and hits whom, `js/mind.js` how your companion thinks (it plans in a copy of the world, using only what it has seen), `js/lines.js` everything it says, `js/scene.js` puts the picture together, `js/main.js` hands, eyes and words. `sound/letters.mp3` is a synthetic voice reading the alphabet, so the radio can spell any name. (`js/game.js` and `js/lines.js` spoil things.)

## Tests

`node test/rules.mjs <part>` plays the rules without a page: fight danger radio handling focus wake hook glide line craft fall mate. `node test/vr.mjs <iwer.min.js>` plays the first minutes by hand in Meta's WebXR emulator, `node test/menu.mjs` goes in from the menu and back, `node test/look.mjs <folder>` takes stills, `node test/film.mjs` films the channel. Run `node test/version.mjs` before every release.

**Ways.** The giants are joined by halls, tunnels, shafts and gardens. `js/plan.js` lists them as numbers (corners on the four metre grid, floor, height, slits, roof holes) and says which open into which. `js/height.js` shapes the land to them first, then `js/works.js` cuts every wall out of one sheet for the picture and the collision together, lights it and furnishes it. `HOLES` in `plan.js` is where a hall runs through a hill and there is no land. Add a room there, then run `node test/ways.mjs`: it walks to every hall from the ledge with the shortcuts shut and open, checks that no machine, box or camp stands in a wall, and that the tower is still in sight from each listening place. `node test/rules.mjs halls` walks both loops there and back with the companion behind. New `BOXES`, `SPOTS` and `CELLS` go last, because saves count them. `js/giants.js` hollows out three of the giants themselves: the Weight (a bowl of terraces, a ramp on a different side each level, a lift up the middle), the Eye (four halls stacked in the disc, up to the hole) and the slabs (a way through doors that do not line up, then up and back over the tops).

**Puzzles.** Each giant has one rule and builds on it room by room; a gate halfway up each ramp waits for it, stays up once opened, and can always be lifted from above. `js/light.js` is the Eye: lamps, glasses you turn an eighth at a time (the left hand turns them the other way) and eyes that want their own colour. `node test/light.mjs` tries every arrangement, so it says how many answers each room has. `js/weigh.js` is the Weight: pans that want an exact number of marks, weights to carry, and you count for two (`node test/load.mjs`). `js/swap.js` is the slabs: a lever moves every shutter of its colour, a board shows all eight, and the last lever holds them open for good (`node test/panels.mjs` proves nobody can be shut in). `js/tiles.js` is the cube and the halls before it, and the baths: floors where every tile has to be walked in one unbroken line, meeting the marked ones in order; stepping back onto the line winds it in (`node test/tiles.mjs` counts the answers). `js/beats.js` is the Stair and the Drum: slabs that slide out of the wall and back, each flight with its own rhythm, and a lever at the top (`node test/beats.mjs` climbs both, and checks that a blind run falls). `js/calls.js` is the wall and the Choir: a horn calls a few notes, each with a colour, a pitch and a number of marks, and the stones or hanging weights that gave them are struck in the same order, or back to front in the Choir (`node test/calls.mjs` plays all three). The Lens House and the Foundry use the light and the weights again.

**Danger.** `WAY` at the top of `js/world.js` holds how each enemy fights. A hunter gathers itself while turning with you, then leaps in a straight line, so stepping aside beats it and backing away does not; in a pack they take turns and go round you, and one that finds you tells the others. A caretaker warns you if you stand in front of it, hits for two hearts, and throws a slow bolt down the line its eye draws. Neither can be staggered again for a moment after a stagger. `rules.mjs danger` prints how long someone lasts who stands still, only runs, or fights well.

**Hands.** In the headset nothing rides on your hands or in front of you. The radio is on the left hip, the backpack behind either shoulder, hearts show when you lift the left wrist or when they change, and bolts are counted on the gun. `coach()` in `js/main.js` teaches one control at a time and stops once you have used it. The voice calls less and less until you answer it; after that it only speaks up when you reach somewhere new or ask it.
