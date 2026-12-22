# Flight workbench

Not a game yet, and not on any channel: the flying itself, with plain stand-ins, waiting for a theme.

`js/flight.js` the aircraft (lift, drag, stalls, wheels, rising air) and the seat that keeps the view calm. `js/input.js` the stick and throttle you take hold of, thumbsticks, keys and mouse. `js/pilot.js` stand-in opponents. `js/lab.js` the test land. `js/render.js` the PS1 picture, with a comfort tunnel.

| | Quest | Keyboard |
|---|---|---|
| Stick | Right grip, then move or tilt your hand. Twist for rudder | Mouse or arrows |
| Throttle | Left grip, then push or pull. It stays where you leave it | W / S |
| Rudder | Left thumbstick | A / D |
| Fire / brakes | Right trigger / left trigger | Space / B |
| Flaps | X | F |
| Comfort: gentle, middle, bolted down | Y | C |
| Outside view | A | V |
| Back to the runway | B | R |
| Sit where you are now | Press right stick | - |
| Thumbsticks instead of the stick and throttle | Press left stick | - |

`node test/feel.mjs` checks the flying against what a light aircraft does. `node test/vr.mjs <iwer.min.js>` takes off in Meta's WebXR emulator. `node test/look.mjs` takes stills.
