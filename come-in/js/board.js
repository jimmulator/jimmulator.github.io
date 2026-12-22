// The board you hold up. Every page works the same way: a list on the left, the chosen thing on the right, one button.
import { WHITE, DIM, OFF, GOLD, RED, GREEN, BLUE, textW } from './ui.js';
import { MATS, COLOR, RECIPES, TOOLS, SKILLS, HOW, ATTRS, PERKS } from './things.js';
import { ROOMS, HOLLOWS } from './plan.js';
import { H, HN, SITES, WATER, W } from './height.js';
import { LINE } from './land.js';
export const TABS = ['MAKE', 'PACK', 'YOU', 'MAP', 'HELP'], BW = 1000, BH = 700;
const TOP = 104, ROW = 66, STEP = 72, LW = 450, DX = 506, DW = 474, cap = s => s[0].toUpperCase() + s.slice(1);
const TOOLSAY = { hands: 'Quiet, and always with you.', pipe: 'A solid swing. Good against anything soft.', riveter: 'Seven bolts, quick to fire.' };
const GOODS = { bandage: ['Bandage', 'Heals two hearts.'], water: ['Water', 'Ends your thirst for a while.'], tin: ['Peaches', 'Ends your hunger and heals one heart.'], cell: ['Cell', 'Wakes a lift, or a stop on the Line. Hold it near one.'], canopy: ['Sailcloth', 'Enough strong cloth for one glider.'] };

export function goal(G) { const o = G.opened; if (!o.has('small') && !G.seenPlaces.has('r:silo')) return !G.met ? 'Find a way through the wall. The small door is barred from the far side.' : G.opened.has('Ewall') ? 'Ride down and lift the bar on the small door.' : 'Take the covered bridge from the ledge into the halls, or wake the lift with a cell.'; if (G.end) return 'You have heard all of it. The tower is north, past the cloud.'; if (!G.tools.includes('hook')) return 'Search Lowfold and the camps. A rope hook would open high places.'; if (!o.has('cube')) return 'The warm cube has a square hole, high in its north wall.'; if (!G.tools.includes('wing')) return 'Climb the Stair. Something yellow is caught at the top.'; return `Listen where each giant frames the tower. ${G.words.size} of 5 heard.`; }

// --- what each list holds: { id, name, right, on: worth choosing now } ---------------------------------------------------
const have = (G, r) => /^You have/.test(G.why(r) || '');
function rows(G, ui) {
  if (ui.tab === 0) { const L = RECIPES.filter(r => !have(G, r)), ready = r => !G.why(r); ui.order ||= [...L].sort((a, b) => ready(b) - ready(a)).map(r => r.id); return ui.order.map(id => L.find(r => r.id === id)).filter(Boolean).map(r => ({ id: r.id, name: r.name, right: ready(r) ? 'READY' : '', on: ready(r) })); } // the order holds still while you look at it
  if (ui.tab === 1) return [...Object.keys(GOODS).filter(k => G.items[k] > 0).map(k => ({ id: k, name: GOODS[k][0], right: G.items[k], on: true })), ...G.tools.map(t => ({ id: 'tool-' + t, name: TOOLS[t].name, right: G.tool === t ? 'IN HAND' : '', on: true }))];
  if (ui.tab === 2 && !ui.perks) return Object.keys(SKILLS).map(k => ({ id: k, name: SKILLS[k], right: G.skill[k].n, on: true }));
  if (ui.tab === 2) { const of = G.offers(), place = p => of.includes(p) ? 0 : G.has(p.id) ? 2 : 1; return [...Object.keys(ATTRS).map(k => ({ id: 'attr-' + k, name: cap(ATTRS[k][0].toLowerCase()), right: G.attr[k], on: G.attr[k] < 8 })), ...[...PERKS].sort((a, b) => place(a) - place(b)).map(p => ({ id: p.id, name: p.name, right: G.has(p.id) ? 'YOURS' : '', on: place(p) !== 1 }))]; }
  return [];
}
const per = ui => ui.tab !== 2 ? 7 : ui.perks ? 6 : 8; // all eight skills fit on one page, a little closer together
export function chosen(G, ui) { const L = rows(G, ui), k = ui.tab + (ui.perks ? 'p' : ''); ui.sel ||= {}; let i = L.findIndex(r => r.id === ui.sel[k]); if (i < 0 && L.length) { i = 0; ui.sel[k] = L[0].id; } return { L, i, k, id: L[i]?.id }; }
export function choose(G, ui, d, page) { const { L, i, k } = chosen(G, ui), n = per(ui); if (!L.length) return; const j = page ? Math.max(0, Math.min(Math.ceil(L.length / n) - 1, Math.floor(i / n) + d)) * n : Math.max(0, Math.min(L.length - 1, i + d)); ui.sel[k] = L[j].id; }
// What is in the pack, as things you can take out of it: { id, name, n, on, use }.
export function pack(G) { return [...Object.keys(GOODS).filter(k => G.items[k] > 0).map(k => ({ id: k, name: GOODS[k][0], n: G.items[k], on: k === 'water' || k === 'tin' || (k === 'bandage' && G.p.hp < G.max), use: () => k === 'cell' ? 'Hold it near a lift' : k === 'canopy' ? 'Make a glider with it' : G.consume(k) ? '' : 'You are not hurt' })), ...G.tools.map(t => ({ id: t, tool: true, name: t === 'hands' ? 'Empty hands' : TOOLS[t].name, n: t === 'bomb' ? G.bombs : 0, on: true, held: G.tool === t, use: () => { G.tool = t; return ''; } }))]; }
// What the one button does: { label, on, go }.
export function deed(G, ui) {
  const { id } = chosen(G, ui); if (!id) return null;
  if (ui.tab === 0) { const r = RECIPES.find(r => r.id === id), no = G.why(r); return { label: !no ? 'MAKE' : no === 'At a camp' ? 'GO TO A CAMP' : no === 'Not enough' ? 'NEED MORE' : no.toUpperCase().replace(/^(\D+) (\d+)$/, 'NEEDS $1 $2'), on: !no, go: () => G.make(id) }; }
  if (ui.tab === 1) { if (id.startsWith('tool-')) { const t = id.slice(5); return G.tool === t ? { label: 'IN YOUR HAND', on: false } : { label: 'HOLD THIS', on: true, go: () => { G.tool = t; } }; } if (id === 'cell' || id === 'canopy') return null; const full = id === 'bandage' && G.p.hp >= G.max; return { label: full ? 'NOT HURT' : { bandage: 'USE', water: 'DRINK', tin: 'EAT' }[id], on: !full, go: () => G.consume(id) }; }
  if (ui.tab !== 2 || !ui.perks) return null;
  if (id.startsWith('attr-')) { const k = id.slice(5), n = G.attr[k]; return n >= 8 ? { label: 'AS HIGH AS IT GOES', on: false } : { label: G.points ? `RAISE TO ${n + 1}` : 'LEVEL UP FIRST', on: G.points > 0, go: () => G.raise(k) }; }
  const p = PERKS.find(p => p.id === id); if (G.has(id)) return { label: 'YOURS', on: false }; if (!G.offers().includes(p)) return { label: 'NEEDS ' + (p.attr ? ATTRS[p.attr[0]][0] + ' ' + p.attr[1] : SKILLS[p.skill[0]].toUpperCase() + ' ' + p.skill[1]), on: false }; return { label: G.points ? 'CHOOSE' : 'LEVEL UP FIRST', on: G.points > 0, go: () => G.pick(id) };
}

// --- drawing ---------------------------------------------------------------------------------------------------------------
export function button(q, ui, id, label, x, y, w, h, on = true, strong = true, size = 36) { const over = on && ui.over === id; if (on) ui.hits.push({ id, x, y, w, h }); q.rect(x, y, w, h, !on ? '#2b3138' : strong ? over ? '#ffe49c' : '#e8a444' : over ? '#5a6672' : '#39424c'); q.t(label, x + w / 2, y + h / 2, !on ? DIM : strong ? '#1c1408' : WHITE, size, 1, w - 24); }
export function controls(q, list, x, y, step, split) { for (const [k, v] of list) { q.t(k, x, y, GOLD, 30, 0, split - 20); q.t(v, x + split, y, WHITE, 30, 0, q.w - x - split - 20); y += step; } }
function list(q, G, ui) {
  const { L, i } = chosen(G, ui), n = per(ui), rh = n === 8 ? 58 : ROW, step = n === 8 ? 64 : STEP, page = Math.floor(Math.max(0, i) / n), pages = Math.ceil(L.length / n); let y = TOP + (ui.tab === 2 ? STEP : 0);
  L.slice(page * n, page * n + n).forEach((r, j) => { const on = page * n + j === i, id = 'sel:' + r.id; ui.hits.push({ id, x: 20, y, w: LW, h: rh }); q.rect(20, y, LW, rh, on ? '#4c4030' : ui.over === id ? '#3a434d' : '#242a31'); if (on) q.rect(20, y, 8, rh, GOLD); const c = r.on ? WHITE : OFF, w = r.right === '' ? 0 : textW(r.right, 26) + 20; q.t(r.name, 44, y + rh / 2, c, 35, 0, LW - 60 - w); if (w) q.t(r.right, 20 + LW - 18, y + rh / 2, r.right === 'READY' || r.right === 'YOURS' ? GREEN : GOLD, typeof r.right === 'number' ? 35 : 26, 2); y += step; });
  if (pages > 1) { button(q, ui, 'page:-1', 'BACK', 20, 620, 140, 60, page > 0, false, 28); q.t(`${page + 1} of ${pages}`, 245, 650, DIM, 28, 1); button(q, ui, 'page:1', 'MORE', 330, 620, 140, 60, page < pages - 1, false, 28); }
}
let map = null; const MS = 280;
const paintMap = () => { map = document.createElement('canvas'); map.width = map.height = MS; const g = map.getContext('2d'); for (let y = 0; y < MS; y++) for (let x = 0; x < MS; x++) { const j = Math.floor(y / MS * HN), i = Math.floor(x / MS * HN), h = H[j * HN + i], n = H[Math.max(0, j - 3) * HN + i], k = Math.min(140, 62 + h * 1.1 + (h - n) * 7); g.fillStyle = h < -8 ? '#a8b0b6' : h < WATER ? '#2c7c84' : `rgb(${k * .95 | 0},${k | 0},${k * .66 | 0})`; g.fillRect(x, y, 1, 1); } };
function chart(q, G, ui) {
  if (!map) paintMap(); const S = 576, X = 20; q.g.drawImage(map, X, TOP, S, S); const at = (x, z) => [X + x / W * S, TOP + z / W * S], told = [], tag = (s, x, y) => { s = s.replace(/^THE /, ''); const w = textW(s, 28), spots = [[x - w / 2, y + 34], [x - w / 2, y - 34], [x + 24, y], [x - w - 24, y]].map(([l, t]) => [Math.max(X + 8, Math.min(X + S - w - 8, l)), Math.max(TOP + 20, Math.min(TOP + S - 20, t))]), [l, t] = spots.find(([l, t]) => !told.some(o => l < o[0] + o[2] + 16 && o[0] < l + w + 16 && Math.abs(t - o[1]) < 38)) || spots[0]; told.push([l, t, w]); y = t; q.rect(l - 6, y - 17, w + 12, 34, 'rgba(12,14,18,.82)'); q.t(s, l, y, WHITE, 28); };
  if (LINE.stops.filter(s => s.on).length > 1) for (const p of LINE.path) { const [x, y] = at(...p); q.rect(x - 1, y - 1, 3, 3, GOLD); }
  // Every hall you have stood in.
  for (const r of [...HOLLOWS, ...ROOMS]) if (G.seenPlaces.has('r:' + r.id)) { const [x, y] = at(r.x0, r.z0), [u, v] = at(r.x1, r.z1); q.rect(x - 1, y - 1, u - x + 2, v - y + 2, '#1a1210'); q.rect(x + 1, y + 1, Math.max(2, u - x - 2), Math.max(2, v - y - 2), r.name ? '#e0d8c8' : '#a8a498'); }
  { const [, y] = at(0, SITES.wall.z); q.rect(X, y - 3, S, 7, '#e0d8c8'); }
  for (const f of G.fires) if (G.lit.has(f.id)) { const [x, y] = at(f.x, f.z); q.rect(x - 9, y - 9, 18, 18, '#1a1210'); q.rect(x - 6, y - 6, 12, 12, '#ff7030'); }
  for (const k in SITES) if (G.seenPlaces.has(k)) { const s = SITES[k], [x, y] = k === 'wall' ? at(W * .2, s.z) : at(s.x, s.z); if (k !== 'wall') { q.rect(x - 9, y - 9, 18, 18, '#1a1210'); q.rect(x - 6, y - 6, 12, 12, G.words.has(k) ? GOLD : WHITE); } tag(s.name, x, y); }
  if (G.drop) { const [x, y] = at(G.drop.x, G.drop.z); q.rect(x - 10, y - 10, 20, 20, '#0c2014'); q.rect(x - 7, y - 7, 14, 14, GREEN); }
  { const [x, y] = at(G.p.x, G.p.z), g = q.g; g.save(); g.translate(x, y); g.rotate(-G.p.yaw); for (const [k, c] of [[1.45, '#101010'], [1, '#ffffff']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, -15 * k); g.lineTo(11 * k, 12 * k); g.lineTo(0, 6 * k); g.lineTo(-11 * k, 12 * k); g.fill(); } g.restore(); }
  const x = 626; q.t('WHAT NEXT', x, TOP + 18, GOLD, 30); let y = q.lines(goal(G), x, TOP + 66, 354, WHITE, 34); const key = (c, s) => { q.rect(x, y - 10, 20, 20, c); q.t(s, x + 36, y, DIM, 30); y += 44; }; y = Math.max(y + 24, 440); key(WHITE, 'You, and places found'); key('#a8a498', 'Halls you have walked'); key('#ff7030', 'Your camps'); if (G.drop) key(GREEN, 'What you dropped'); if (LINE.stops.filter(s => s.on).length > 1) key(GOLD, 'The Line');
}
function detail(q, G, ui) {
  const { id } = chosen(G, ui); if (!id) return; let y = TOP + 26; const head = (t, say) => { q.t(t, DX, y, WHITE, 46, 0, DW); y = q.lines(say, DX, y + 58, DW, DIM, 33) + 12; }, camp = G.atCamp();
  if (ui.tab === 0) { const r = RECIPES.find(r => r.id === id); head(r.name, r.say); const need = (c, n, a, b) => { q.rect(DX, y - 14, 28, 28, c); q.t(n, DX + 44, y, WHITE, 34); q.t(`${Math.min(a, b)} of ${b}`, DX + DW, y, a >= b ? GREEN : RED, 34, 2); y += 50; }; for (const [m, n] of G.cost(r)) need(COLOR[m], cap(m), G.have(m), n); if (r.item1) need('#ffd040', 'Sailcloth', G.items[r.item1], 1); }
  else if (ui.tab === 1) {
    const t = id.startsWith('tool-') ? id.slice(5) : null; if (t) { head(TOOLS[t].name, TOOLSAY[t] || RECIPES.find(r => r.tool === t)?.say || ''); y -= 6; if (TOOLS[t].mag) q.t(`${G.bolts} bolts left`, DX, y, GOLD, 33); else if (t === 'bomb') q.t(`${G.bombs} left`, DX, y, GOLD, 33); } else head(...GOODS[id]);
    q.t(camp ? 'MATERIALS, WITH THE CAMP STORE' : 'MATERIALS', DX, 340, GOLD, 28, 0, DW); MATS.forEach((m, i) => { const x = DX + (i % 2) * 244, Y = 384 + (i >> 1) * 42, n = G.have(m); q.rect(x, Y - 12, 24, 24, COLOR[m]); q.t(cap(m), x + 36, Y, n ? WHITE : OFF, 31); q.t(n, x + 226, Y, n ? WHITE : OFF, 31, 2); }); q.t(camp ? 'Rest here to keep what you carry.' : 'Rest at a camp to keep these.', DX, 562, DIM, 28, 0, DW); }
  else if (!ui.perks) { const s = G.skill[id]; head(SKILLS[id], 'To get better: ' + HOW[id] + '.'); q.bar(DX, y, DW, s.x / (4 + s.n * .8), BLUE, 20); q.t('Until the next point', DX, y + 46, DIM, 28); q.t('LEVEL ' + G.level, DX, 512, GOLD, 40); q.lines(`${6 - G.ups} more skill points until level ${G.level + 1}. Each level lets you choose one perk.`, DX, 562, DW, DIM, 30); }
  else { const p = PERKS.find(p => p.id === id); if (p) head(p.name, p.say); else { const [n, s] = ATTRS[id.slice(5)]; head(cap(n.toLowerCase()), 'Raises ' + s + '.'); } if (G.points) q.t(G.points === 1 ? 'You can choose 1.' : `You can choose ${G.points}.`, DX, 562, GOLD, 33); }
  const d = deed(G, ui); if (d) button(q, ui, 'do', d.label, DX, 600, DW, 80, d.on, true, 40);
}
export function draw(q, G, ui) { // fills ui.hits with places a pointer can press
  ui.hits = []; q.plate(); TABS.forEach((t, i) => { const w = 184, x = 20 + i * 194, id = 'tab' + i, on = ui.tab === i; ui.hits.push({ id, x, y: 16, w, h: 68 }); q.rect(x, 16, w, 68, on ? '#e8a444' : ui.over === id ? '#5a6672' : '#39424c'); q.t(t, x + w / 2, 50, on ? '#1c1408' : WHITE, 36, 1); if (i === 2 && G.points) { q.rect(x + w - 40, 8, 48, 44, RED); q.t(G.points, x + w - 16, 30, '#200c08', 32, 1); } });
  if (ui.tab === 3) return chart(q, G, ui);
  if (ui.tab === 4) { controls(q, ui.help, 24, TOP + 18, 38, 330); if (ui.home) button(q, ui, 'home', 'CHANGE CHANNEL', DX, 626, DW, 60, true, false, 32); return; }
  if (ui.tab === 2) { for (const [k, t] of [[0, 'SKILLS'], [1, 'PERKS']]) { const x = 20 + k * 227, id = 'view:' + k, on = !!ui.perks === !!k; ui.hits.push({ id, x, y: TOP, w: 223, h: 58 }); q.rect(x, TOP, 223, 58, ui.over === id && !on ? '#5a6672' : '#242a31'); if (on) q.rect(x, TOP + 52, 223, 6, GOLD); q.t(t, x + 111, TOP + 28, on ? GOLD : WHITE, 31, 1); } }
  list(q, G, ui); detail(q, G, ui);
}
// Everything the board shows, in one string: it is painted again only when this changes.
export const state = (G, ui) => [ui.tab, ui.over, ui.perks, JSON.stringify(ui.sel), JSON.stringify([G.mats, G.bank, G.items, G.tools, G.tool, G.attr, G.points, G.level, G.ups, G.bolts, G.bombs, G.p.hp, !!G.atCamp()]), G.perks.size].join();
