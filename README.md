# Dead Air

A collection of strange PlayStation 1 style VR games, and the room you pick them from: 2:47 in the morning, an old television, one game per channel. Live at https://jimmulator.github.io/, made for the Quest Browser, and it works on an ordinary screen too.

| | Quest controllers | Keyboard | Mouse or touch | Gamepad |
|---|---|---|---|---|
| Change channel | Either thumbstick | Arrows, or 1 to 4 | Click the dial, or scroll | D-pad |
| Play | Trigger | Enter | Click the screen | A |
| Look round | Your head | - | Drag | - |
| Sit where you are now | Press a thumbstick | - | - | - |

`.well-known/assetlinks.json` vouches for the Quest app. Do not move or edit it: without it the app will not open in VR.

## Putting a game on a channel

Give its entry in `js/channels.js` a `game`: the address of a module that exports `open(host)`. The menu runs each game inside this same page and lends it the canvas and the running VR session, because following a link can drop a headset out of VR.

`host` has:

- `canvas`: draw here. It already has a WebGL 2 context, and `getContext('webgl2')` returns that same one.
- `root`: an empty `div` for the game's own buttons and notes, hidden while the menu is up.
- `session`: the running `XRSession`, or null on a flat screen. Set it if the game starts a session itself.
- `say(text)`: shown on the television while the game loads.
- `take()`: resolves when the menu has faded out and stopped drawing. Wait for it, then give the session a base layer and start.
- `home()`: back to the menu. Stop drawing and silence the sound first.

`open` returns `{ resume() }`, called when the player picks the game again. `ps1-vr-racer/js/channel.js` is a worked example.

## How it is put together

No build step, no libraries. `js/room.js` the room, `js/tex.js` every texture painted in code, `js/pictures.js` what the channels show, `js/sound.js` the rain, the set and its speaker, `js/render.js` the PS1 look and the glass of the television, `js/main.js` the rest. `music/menu.mp3` is written as notes in `music/compose.js`. `img/racer.jpg` is filmed from the racer by `test/film.mjs`.

## Tests

With ps1-vr-racer checked out beside this folder: `node test/tour.mjs` goes into the racer and back on a flat screen, `node test/vr.mjs <iwer.min.js>` does it in Meta's WebXR emulator and expects one unbroken session, and `node test/look.mjs` takes stills. Run `node test/version.mjs` before every release, so browsers fetch the new files.
