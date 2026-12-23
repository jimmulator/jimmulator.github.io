# Tiny Civilization

A miniature world that grows on your real table, in augmented reality, and reacts when you poke it. Live at https://jimmulator.github.io/civilization/. It is on its own: Dead Air does not link to it.

- `town.js` what gets built and when, the people, and what each poke does
- `land.js` the slab of land, the river, and painting the streets
- `models.js` every building, tree and person, made in code
- `sound.js` the sound, `main.js` the page, the camera session, light and fingers
- `three.min.js` is three.js r188, cut down to what is used here

iPhone Safari has no WebXR, so the page opens itself in the Needle Go App Clip, which does.

`node test/shots.mjs <folder for pictures> <iwer.min.js> <playwright-core folder> [flat|ar]` grows a town, pokes one of everything, and places it in Meta's WebXR emulator.
