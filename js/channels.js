// What is on. One entry per stop on the dial. To put a game on air: give it a `game` (its channel.js, which exports open(host), see README) and an `href` (its own page).
const at = p => new URL('../' + p, import.meta.url).href;
export const CHANNELS = [
  { id: 'racer', name: 'DEAD AIR GRAND PRIX', line: 'TEN ROADS THAT SHOULD NOT EXIST', game: at('ps1-vr-racer/js/channel.js'), href: at('ps1-vr-racer/'), film: { src: at('img/racer.jpg'), n: 14, rows: 10, fps: 10 }, song: at('ps1-vr-racer/music/sea.mp3') },
  { id: 'letter', name: 'GOODNIGHT, PIM', line: 'EVERYONE IS ASLEEP. THE POST STILL HAS TO GO.', game: at('dead-letter/js/channel.js'), href: at('dead-letter/'), film: { src: at('img/letter.jpg'), n: 14, rows: 12, fps: 10 }, song: at('dead-letter/music/asleep.mp3') },
  { id: 'empty', name: '' },
  { id: 'watch', name: '' },
];
