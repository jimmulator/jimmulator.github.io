// Which city we are over. Everything that asks where things are, or what drives there, asks here; use() changes the answer for all of them.
import * as halcyon from './city.js';
import * as mizzle from './mizzle.js';
import * as teeter from './teeter.js';
import * as cases from './cases.js';
export const CITIES = [
  { id: 'halcyon', name: 'HALCYON', line: 'WHERE IT IS ALWAYS SIX IN THE EVENING.', water: 'THE LAGOON', map: halcyon, kit: cases, songs: { title: 'skyline', chase: 'chase', carry: 'carry', end: 'tuesday' }, dir: 'music/' },
  { id: 'mizzle', name: 'MIZZLE', line: 'WHERE IT HAS RAINED FOR ELEVEN YEARS.', water: 'THE CANAL', map: mizzle, kit: mizzle, songs: { title: 'drizzle', chase: 'gutter', carry: 'hushed', end: 'morning' }, dir: 'music/mizzle/', wet: true },
  { id: 'teeter', name: 'TEETER', line: 'WHERE NOTHING TOUCHES THE GROUND.', water: 'THE CLOUDS', caught: 'THE CLOUDS HAVE THEM. THEY\'RE FINE. FLUFFY. GO AND FISH THEM OUT.', map: teeter, kit: teeter, songs: { title: 'aloft', chase: 'tumble', carry: 'cradle', end: 'balance' }, dir: 'music/teeter/' }];
export let CITY, PAD, EDGE, LANES, RUN, hit, TYPES, COLOURS, MARKS, ROADS, THEFTS;
export function use(id) { CITY = CITIES.find(c => c.id === id) || CITIES[0]; ({ PAD, EDGE, LANES, RUN, hit } = CITY.map); ({ TYPES, COLOURS, MARKS, ROADS, THEFTS } = CITY.kit); return CITY; }
use('halcyon');
export const BAY = halcyon.BAY;
