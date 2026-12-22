# Dead Air

A collection of strange PlayStation 1 style VR games, and the room you pick them from: 2:47 in the morning, an old television, one game per channel. Live at https://jimmulator.github.io/, made for the Quest Browser, and it works on an ordinary screen too.

| | Quest controllers | Keyboard | Mouse or touch | Gamepad |
|---|---|---|---|---|
| Change channel | Either thumbstick | Arrows, or 1 to 7 | Click the dial, or scroll | D-pad |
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

## What games leave in the room

The room is a hub: every game leaves a few things lying about in it, drawn the room's own way, and they change with what you have done and each time you sit down. Point at one and pick it, and the television finds its channel.

They live in `js/traces/`, one file per game, listed at the top of `js/traces.js`. To add a game, copy the shape of `js/traces/letter.js`: export its `channel`, a `memory()` that reads the game's own save (never write to it), and a list of `traces`. The comment in `js/traces.js` says what a trace can have. A good one is small, belongs to a room at 2:47 in the morning, and is recognised at once by someone who has played. Leave one or two there from the start, let the rest arrive through play (`on`), and never give an ending away.

## How it is put together

No build step, no libraries. `js/room.js` the room, `js/tex.js` every texture painted in code, `js/pictures.js` what the channels show, `js/sound.js` the rain, the set and its speaker, `js/render.js` the PS1 look and the glass of the television, `js/traces.js` and `js/traces/` what the games leave in the room, `js/main.js` the rest. `music/menu.mp3` is written as notes in `music/compose.js`. `img/racer.jpg` is filmed from the racer by `test/film.mjs`.

## Tests

With ps1-vr-racer checked out beside this folder: `node test/tour.mjs` goes into the racer and back on a flat screen, `node test/vr.mjs <iwer.min.js>` does it in Meta's WebXR emulator and expects one unbroken session, `node test/both.mjs` plays every game in one sitting, `node test/hub.mjs` checks what they leave in the room against an empty save, a half-played one and a finished one, and `node test/look.mjs` takes stills. Run `node test/version.mjs` before every release, so browsers fetch the new files.

## On a phone

The whole collection runs on a phone or tablet, upright or sideways, with a thumbstick and buttons beside or under the picture. On an iPhone, open the address in Safari and choose Share, Add to Home Screen, to get it without the browser round it.

`js/phone.js` does that, and starts the sound the way iPhones insist on. It does nothing on a Quest or a computer; `?phone` on an address shows it anyway. Import `PHONE` and `handheld` from it (first, before anything makes a sound), call `handheld(host.root, { skin, stick, look, keys })` when the game's own buttons go up, and call what it returns once a frame. Its comments say what each part takes, and `dead-letter/js/main.js` is a worked example. Two more rules: size the canvas from `canvas.clientWidth` and `clientHeight`, never from the window, because upright the picture only has the top of the screen; and give the controls the game's own colours. Edit only the copy at the top, then run `node test/phone.mjs` to hand it to every game.
