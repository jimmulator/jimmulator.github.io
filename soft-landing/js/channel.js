// The way in from the Dead Air menu, which runs this game inside its own page so a headset never drops out of VR.
// host: { canvas, root, session, say(text), take(), home() }. See the README at the top of this repository.
const at = p => new URL('../' + p, import.meta.url).href;
export async function open(host) {
  // The same check index.html makes: if there is a newer version, fetch all of it before starting, never half.
  try { const { v, files } = await (await fetch(at('version.json'), { cache: 'no-store' })).json(); if (localStorage.softlandingVersion !== v) { await Promise.all(files.map(f => fetch(at(f), { cache: 'reload' }))); localStorage.softlandingVersion = v; } } catch {}
  const { boot } = await import('./main.js'); return boot(host);
}
