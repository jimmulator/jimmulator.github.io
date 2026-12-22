# Now Serving

A seated experience about the singularity, one of the Dead Air games. You are in a waiting room, it is four in the afternoon, and it should only be a minute. For the Quest Browser and ordinary screens. No build step and no libraries. About seven minutes each time, with six ways to end (which this file spoils a little, so does `js/story.js`).

One rule: **nothing ever changes while you can see it.** The room is made of pieces, each with several versions. The story asks a piece to be different, and it changes once it is outside everything you could be seeing. So sounds and voices call you from side to side, and time doubles behind your back: a minute, an hour, a year, nine thousand years. Twice, several things want to be looked at at once. What you give the most of your attention to stays as it is. What you never look at goes on without you, and decides what the world turns into.

| | Quest controllers | Keyboard and mouse |
|---|---|---|
| Look around | Your head | Drag, or arrow keys |
| Yes, no | Nod, shake your head (or A, B) | Y, N |
| Turn without turning | Either thumbstick | - |
| Pick up what is on the table | Grip or trigger | Click |
| Menu, captions | Y | Esc (C for captions) |
| Face this way from now on | Press a thumbstick | - |

You never move through the room, so there is nothing to feel sick from. Things move; you do not.

`js/story.js` is the running order and every ending, `js/game.js` the room at work (the rule, gaze, nods, drawing), `js/room.js` the pieces, `js/beyond.js` what is there when the room is not, `js/live.js` the signs, clock and newspaper that are repainted as you wait, `js/tex.js` everything painted, `js/audio.js` the sound, `js/render.js` the console. `js/lines.js` is made by `voice/cut.mjs`. The voices are synthetic (ElevenLabs). The music is written as notes in `music/compose.js` and baked by `music/bake.mjs`; the finale and the endings are timed to it. Endings seen are kept in localStorage under `nowserving`.

Tests: `node test/paths.mjs [folder]` lives through all six endings and fails if anything ever changes in plain sight. `node test/vr.mjs <iwer.min.js>` checks nodding, hands and menu in Meta's WebXR emulator. `node test/look.mjs <folder>` takes stills of the room in each era. Run `node test/version.mjs` here before every release, so browsers fetch the new files.
