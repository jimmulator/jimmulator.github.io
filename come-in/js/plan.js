// The ways between the giants: halls, tunnels, shafts and walled gardens that join them into one loop round the valley.
// Only numbers here. The land is shaped to these first (height.js), then they are built (works.js).
// A room: id, x0, z0, x1, z1 (all on the four metre grid), floor y, height h. y2: the floor climbs to there, along `run` ('x' or 'z').
// how: 'up' stands on ground levelled for it, 'under' lies beneath a hill, 'air' is carried over the land on legs.
// open: no roof. win: which sides have window slits (n s e w). top: holes in the roof [x0, z0, x1, z1].
const r = (id, x0, z0, x1, z1, y, h, o = {}) => ({ id, x0, z0, x1, z1, y, y2: y, h, how: 'up', win: '', top: [], out: [], dim: 1, ...o });
export const ROOMS = [
  // From the ledge on the wall: a bridge, a shaft with a road round it, and a dark water hall, to the walled garden and the nave before the cube.
  r('bridge', 1080, 1540, 1092, 1592, 42, 6, { how: 'air', win: 'ew', dim: .45, out: [['s', 1086, 6, 5]] }),
  r('silo', 1064, 1492, 1108, 1540, 12, 46, { name: 'THE SILO', out: [['w', 1528, 5, 4.6]], top: [[1078, 1506, 1094, 1526]], dim: .7 }),
  r('culvert', 1068, 1540, 1080, 1600, 12, 6, { wall: 'pale', out: [['s', 1074, 4, 5]] }),
  r('sluice', 1076, 1440, 1092, 1492, 8, 11, { y2: 12, run: 'z' }),
  r('cistern', 1060, 1388, 1140, 1440, 8, 18, { name: 'THE CISTERN', top: [[1072, 1396, 1078, 1402], [1118, 1424, 1126, 1432], [1096, 1408, 1104, 1416]], out: [['e', 1414, 5, 5]], soft: 12 }),
  r('drain', 1092, 1304, 1108, 1388, 8, 6, { wall: 'mason', how: 'under' }),
  r('garden', 1092, 1236, 1172, 1304, 8, 18, { name: 'THE WALLED GARDEN', open: 1, dim: 0 }),
  r('span', 1172, 1252, 1308, 1268, 8, 17, { y2: 16, run: 'x', how: 'air', win: 'ns', dim: .4 }),
  r('nave', 1308, 1172, 1352, 1268, 16, 27, { name: 'THE NAVE', win: 'ew', top: [[1326, 1186, 1334, 1254]], dim: .6, out: [['n', 1330, 10, 14]] }),
  // The cube to the weight.
  r('slits', 1276, 1040, 1292, 1156, 12, 10, { wall: 'ochre', top: [[1277.5, 1052, 1280.5, 1060], [1277.5, 1100, 1280.5, 1108]], y2: 16, run: 'z', win: 'e', dim: .5, out: [['s', 1284, 7, 6]] }),
  r('stacks', 1200, 980, 1292, 1040, 12, 13, { name: 'THE STACKS', top: [[1216, 996, 1222, 1026], [1268, 996, 1274, 1026]] }),
  r('pipe', 1200, 924, 1216, 980, 12, 7, { wall: 'cobalt', win: 'e', dim: .8, out: [['n', 1208, 7, 5]] }),
  r('approach', 1136, 764, 1152, 880, 11, 8, { wall: 'pale', top: [[1141.5, 776, 1146.5, 788], [1141.5, 824, 1146.5, 836]], y2: 12, run: 'z', win: 'w', dim: .6, out: [['n', 1144, 8, 6], ['s', 1144, 7, 5]] }),
  // The shaft to the stair.
  r('gallery', 964, 1508, 1064, 1520, 20, 6, { how: 'air', win: 'ns', dim: .4 }),
  r('glasshouse', 884, 1468, 964, 1532, 12, 24, { name: 'THE GLASSHOUSE', glass: 1, dim: .12, out: [['s', 924, 7, 5]] }),
  r('burrow', 804, 1472, 884, 1488, 12, 6, { tile: 'dirt', how: 'under' }),
  r('choir', 764, 1360, 804, 1488, 12, 28, { name: 'THE CHOIR', win: 'w', top: [[780, 1376, 788, 1384], [780, 1420, 788, 1428], [780, 1464, 788, 1472]] }),
  r('cloister', 776, 1240, 792, 1360, 12, 8, { wall: 'pale', top: [[786.5, 1250, 790.5, 1262], [786.5, 1294, 790.5, 1306], [786.5, 1338, 790.5, 1350]], y2: 14, run: 'z', up: -1, win: 'w', dim: .5, out: [['n', 784, 8, 6]] }),
  // The stair to the eye.
  r('gut', 732, 1012, 748, 1096, 10, 11, { wall: 'warm', y2: 14, run: 'z', dim: .9, out: [['s', 740, 6, 5]] }),
  r('baths', 668, 936, 748, 1012, 10, 17, { wall: 'pale', name: 'THE BATHS', top: [[684, 950, 696, 962], [716, 950, 728, 962], [684, 986, 696, 998], [716, 986, 728, 998]], dim: .7 }),
  r('spout', 668, 884, 684, 936, 10, 7, { wall: 'cobalt', win: 'w', dim: .7, out: [['n', 676, 7, 5]] }),
  r('ward', 540, 836, 620, 852, 12, 8, { top: [[552, 837.5, 560, 840.5], [600, 837.5, 608, 840.5]], win: 'ns', dim: .5, out: [['e', 844, 7, 5], ['w', 844, 7, 5]] }),
  r('sightline', 588, 676, 604, 836, 12, 10, { y2: 14, run: 'z', up: -1, win: 'w', dim: .45 }),
  r('lens', 560, 604, 640, 676, 14, 26, { name: 'THE LENS HOUSE', win: 'w', top: [[590, 630, 610, 650]], dim: .6, out: [['w', 640, 9, 9]] }),
  // The eye to the weight.
  r('rise', 640, 632, 720, 648, 14, 13, { wall: 'ochre', y2: 20, run: 'x', win: 'n', dim: .6 }),
  r('causeway', 720, 632, 800, 648, 20, 7, { how: 'air', win: 'ns', dim: .4 }),
  r('foundry', 800, 588, 880, 668, 11, 24, { name: 'THE FOUNDRY', top: [[832, 620, 848, 636]], dim: .8, out: [['n', 840, 7, 5]] }),
  r('adit', 880, 632, 1008, 648, 11, 6, { wall: 'mason', how: 'under' }),
  r('mouth', 1008, 628, 1024, 652, 11, 9, { dim: .6, out: [['e', 640, 10, 7]] }),
  // The weight to the comb, and from there back to the cube.
  r('arcade', 1160, 704, 1280, 720, 11, 9, { wall: 'pale', top: [[1166, 709.5, 1178, 714.5], [1214, 709.5, 1226, 714.5], [1262, 709.5, 1274, 714.5]], win: 'ns', dim: .4, out: [['w', 712, 9, 7]] }),
  r('drum', 1280, 664, 1400, 760, 11, 34, { name: 'THE DRUM', top: [[1328, 700, 1352, 724]], dim: .7, out: [['n', 1340, 7, 5]] }),
  r('incline', 1400, 744, 1548, 760, 11, 15, { wall: 'warm', y2: 18, run: 'x', win: 's', dim: .5, out: [['e', 752, 9, 8]] }),
  r('sidings', 1364, 1088, 1480, 1104, 16, 8, { win: 'n', dim: .6, out: [['w', 1096, 7, 5]] }),
  r('well', 1480, 1040, 1544, 1120, 16, 36, { soft: 46, name: 'THE WELL', top: [[1500, 1068, 1524, 1092]], dim: .7, out: [['s', 1512, 7, 5]] }),
  r('nerve', 1504, 884, 1520, 1040, 16, 10, { wall: 'cobalt', y2: 18, run: 'z', up: -1, win: 'e', dim: .6, out: [['n', 1512, 4, 5]] }),
];
// Places that are inside something else: the hollow under the stair.
export const HOLLOWS = [{ id: 'under', name: 'UNDER THE STAIR', x0: 692, z0: 1096, x1: 788, z1: 1204, y: 14, dim: .85, high: z => 14 + Math.max(0, Math.floor((1212 - z) / 8)) * 5 - .5 },
  { id: 'weight', giant: 1, x0: 1025, z0: 635, x1: 1155, z1: 765, y: 24, dim: .6, high: (z, x) => 94, has: (x, y, z) => Math.max(Math.abs(x - 1090), Math.abs(z - 700)) < 3.5 + 7.4 * Math.floor((y - 14) / 9) },
  { id: 'eye', giant: 1, x0: 405, z0: 631, x1: 555, z1: 649, y: 14, dim: .7, high: () => 63.5, has: (x, y) => Math.hypot(x - 480, y - 85) < 73 }];
export const within = (x, y, z, r = 0) => ROOMS.find(q => y > Math.min(q.y, q.y2) - 1 && y < roof(q) && x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r) || HOLLOWS.find(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && y > q.y - 1 && y < q.high(z) && (!q.has || q.has(x, y, z)));
// Which rooms open into which: [a, b, width, height, floor of the opening if not the rooms' own].
export const JOINS = [['bridge', 'silo', 7, 5], ['culvert', 'silo', 5, 5, 12], ['silo', 'sluice', 8, 6], ['sluice', 'cistern', 8, 7], ['cistern', 'drain', 9, 5], ['drain', 'garden', 9, 5], ['garden', 'span', 9, 6], ['span', 'nave', 9, 7],
  ['slits', 'stacks', 9, 8], ['stacks', 'pipe', 8, 5], ['silo', 'gallery', 7, 5, 20], ['gallery', 'glasshouse', 7, 5, 20], ['glasshouse', 'burrow', 9, 5], ['burrow', 'choir', 9, 5], ['choir', 'cloister', 10, 7],
  ['gut', 'baths', 9, 8], ['baths', 'spout', 9, 5], ['ward', 'sightline', 9, 6], ['sightline', 'lens', 9, 8], ['lens', 'rise', 9, 8], ['rise', 'causeway', 9, 6], ['causeway', 'foundry', 8, 5, 20], ['foundry', 'adit', 9, 5], ['adit', 'mouth', 9, 5],
  ['arcade', 'drum', 9, 7], ['drum', 'incline', 9, 9], ['sidings', 'well', 9, 6], ['well', 'nerve', 9, 8]];
export const room = id => ROOMS.find(q => q.id === id) || HOLLOWS.find(q => q.id === id);
// The floor of a room at a place in it. up: -1 where the high end is at the smaller coordinate.
export const floorAt = (q, x, z) => { if (q.y2 === q.y) return q.y; const a = q.run === 'x' ? q.x0 + 1 : q.z0 + 1, b = q.run === 'x' ? q.x1 - 1 : q.z1 - 1; let k = ((q.run === 'x' ? x : z) - a) / (b - a); k = k < 0 ? 0 : k > 1 ? 1 : k; return q.y + (q.y2 - q.y) * (q.up < 0 ? 1 - k : k); };
export const roof = q => q.y + q.h; // measured from the low end
// Where a hall runs under the hill the land has to let you in: cells of the table that are not there, or only from above.
export const HOLES = new Map(), key = (x, z) => (Math.floor(z / 4) * 4096) + Math.floor(x / 4);
