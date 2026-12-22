// What is on. One entry per stop on the dial. To put a game on air: give it a `game` (its channel.js, which exports open(host), see README) and an `href` (its own page).
const at = p => new URL('../' + p, import.meta.url).href;
export const CHANNELS = [
  { id: 'racer', name: 'DEAD AIR GRAND PRIX', line: 'TEN ROADS THAT SHOULD NOT EXIST', game: at('ps1-vr-racer/js/channel.js'), href: at('ps1-vr-racer/'), film: { src: at('img/racer.jpg'), n: 14, rows: 10, fps: 10 }, song: at('ps1-vr-racer/music/sea.mp3') },
  { id: 'letter', name: 'GOODNIGHT, PIM', line: 'EVERYONE IS ASLEEP. THE POST STILL HAS TO GO.', game: at('dead-letter/js/channel.js'), href: at('dead-letter/'), film: { src: at('img/letter.jpg'), n: 14, rows: 18, fps: 10 }, song: at('dead-letter/music/asleep.mp3') },
  { id: 'continue', name: 'CONTINUE?', line: 'THEY HAVE BEEN WAITING FOR YOU SINCE 1999.', game: at('continue/js/channel.js'), href: at('continue/'), film: { src: at('img/continue.jpg'), n: 14, rows: 8, fps: 10 }, song: at('continue/music/town.mp3') },
  { id: 'serving', name: 'NOW SERVING', line: 'PLEASE TAKE A SEAT. IT SHOULD ONLY BE A MINUTE.', game: at('now-serving/js/channel.js'), href: at('now-serving/'), film: { src: at('img/serving.jpg'), n: 14, rows: 6, fps: 10 }, song: at('now-serving/music/wait.mp3') },
  { id: 'landing', name: 'SOFT LANDING', line: 'NOBODY GETS HURT. THAT\'S THE WHOLE JOB.', game: at('soft-landing/js/channel.js'), href: at('soft-landing/'), film: { src: at('img/landing.jpg'), n: 14, rows: 6, fps: 10 }, song: at('soft-landing/music/skyline.mp3') },
  { id: 'comein', name: 'COME IN', line: 'SOMEONE IS SAYING YOUR NAME.', game: at('come-in/js/channel.js'), href: at('come-in/'), film: { src: at('img/comein.jpg'), n: 14, rows: 6, fps: 10 }, song: at('come-in/sound/tape.mp3') },
  { id: 'watch', name: '' },
];
