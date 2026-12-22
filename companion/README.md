# The companion (test yard, not released)

The mind of the companion for a coming Dead Air game, in a plain place with stand-in figures. The world, story and look are still to be chosen, so none of the art here is meant to last. Not on the menu.

Bring three batteries to the green ring. The others are armoured in front: blows only count on the back, so it takes two. Red ones hear well, blue ones see far. The companion is not told that; it finds out.

- `js/ground.js` the yard: walking distances and lines of sight, all kept once worked out.
- `js/world.js` the rules. The same class runs the real yard and every imagined one.
- `js/acts.js` how each plan is carried out, and how you are expected to act while it is.
- `js/reading.js` its guess at what you are after, from where you walk and look and what you usually do.
- `js/mind.js` what it knows, what it could do, trying each ten seconds ahead, choosing, saying why, asking, and learning.
- `js/signs.js` pointing, raised hand, dropped hand, wave, nod and shake, from positions alone.
- `js/scene.js`, `js/tex.js`, `js/ui.js`, `js/sound.js`, `js/main.js` the test yard around it. `boot(host)` takes the menu's host.

What it learns is kept in `localStorage['companion-test']`. All thinking is done in slices of `budget` milliseconds a frame.

Tests: `node test/mind.mjs` small situations, `node test/signs.mjs` gestures, `node test/play.mjs [yards] [alone|follows|thinks|all] [player]` whole yards with made-up players, `node test/vr.mjs <iwer.min.js> [folder]` the controls in Meta's WebXR emulator, `node test/look.mjs <folder> [yard] [player]` stills.
