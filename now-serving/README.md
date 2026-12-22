# Now Serving

A seated experience about the singularity, one of the Dead Air games. You are in a waiting room, it is four in the afternoon, and it should only be a minute. For the Quest Browser and ordinary screens. No build step and no libraries. Three and a half to six minutes, depending on how long you look around, with six ways to end (which this file spoils a little, so does `js/story.js`).

One rule: **your eyes choose, and nothing ever calls you.** Everything you could go into has a gold ring. Rest your gaze on one: its name appears, the ring fills, and the rest of the world dims and steps back. Look away and it empties again. When it is full, the next place opens out of that thing, in plain sight. In the waiting room the whole room runs through its years around whatever you are looking at, and then comes apart. After it come sixteen places, four kinds (life, people, machine, time) in four steps: three of them in your own time, and then the rest, faster and faster, until there are two a second. What you chose comes along as small things round your lap, decides how it ends, and is written on the card at the end. Choosing nothing at all is a choice too.

| | Quest controllers | Keyboard and mouse |
|---|---|---|
| Look around | Your head | Drag, or arrow keys |
| Yes, no | Nod, shake your head (or A, B) | Y, N |
| Turn without turning | Either thumbstick | - |
| Pick up what is on the table | Grip or trigger | Click |
| Menu, captions | Y | Esc (C for captions) |
| Face this way from now on | Press a thumbstick | - |

You never move through the room, so there is nothing to feel sick from. Things move; you do not.

`js/story.js` is the running order and every ending, `js/game.js` the machinery (gaze and rings, going into things, nods, drawing), `js/worlds.js` the sixteen places, `js/room.js` the waiting room in pieces, `js/beyond.js` what is there when the room is not, `js/live.js` the signs, clock and newspaper that are repainted as you wait, `js/tex.js` everything painted, `js/audio.js` the sound, `js/render.js` the console (it can draw one world through a hole in another). `js/lines.js` is made by `voice/cut.mjs`. The voices are synthetic (ElevenLabs). The music is written as notes in `music/compose.js` and baked by `music/bake.mjs`; the finale and the endings are timed to it. Endings seen are kept in localStorage under `nowserving`.

Tests: `node test/paths.mjs [folder]` lives through seven routes and all six endings, and fails if it is ever taken anywhere it was not looking, or gets more than two new places in a second. `node test/worlds.mjs <folder>` takes a still of every place and checks what it costs to draw. `node test/vr.mjs <iwer.min.js>` checks looking, letting go, nodding, hands and menu in Meta's WebXR emulator. `node test/film.mjs` films the room for the menu's television. Run `node test/version.mjs` here before every release, so browsers fetch the new files.
