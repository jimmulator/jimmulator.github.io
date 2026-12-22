# The Door

A doorway for your own room, in augmented reality, with a meadow in the sky on the other side. Live at https://jimmulator.github.io/portal/. It is on its own: Dead Air does not link to it.

- `door.js` the opening, and the one rule that shows each world in the right place
- `world.js` everything beyond it, and the stone arch, made in code
- `sky.glsl.js` the sky, `sound.js` the sound, `main.js` the page and the camera session
- `three.min.js` is three.js r188, cut down to what is used here

iPhone Safari has no WebXR, so the page opens itself in the Needle Go App Clip, which does.

`node test/shots.mjs <folder for pictures> <iwer.min.js> <playwright-core folder>` walks through the door on a flat screen and in Meta's WebXR emulator.
