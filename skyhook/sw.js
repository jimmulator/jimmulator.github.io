// Hands the demo's files to the browser. start.html has put them all on this phone, so nothing here needs a connection.
const HOME = new URL('./', self.location).href, STORE = 'demo-files', SELF = HOME + '__state'
let state = null
const load = async () => state ??= await caches.open(STORE).then(c => c.match(SELF)).then(r => r ? r.json() : null)
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('message', e => { if (e.data === 'fresh') { state = null; e.ports[0]?.postMessage('ok') } })
const ask = () => fetch(HOME + 'build.json', {cache: 'no-store', signal: AbortSignal.timeout(2500)})
// Has the demo been changed or taken away? Asked when its menu opens; without an answer in time, or without a connection, it simply opens.
async function current() {
  if (!navigator.onLine) return true
  try {
    let r = await ask()
    if (r.status === 404) { await new Promise(go => setTimeout(go, 4000)); r = await ask() } // it is missing for a moment while a new one is put there
    if (r.status === 404) { const c = await caches.open(STORE); for (const r of await c.keys()) if (r.url.startsWith(HOME)) await c.delete(r); /* another demo at another address keeps its own */ state = null; return false }
    return !r.ok || (await r.json()).build === state.build
  } catch { return true }
}
async function answer(req, url) {
  const file = url.pathname.slice(new URL(HOME).pathname.length) || 'start.html', stored = async f => (await caches.open(STORE)).match(HOME + f)
  if (/^(build\.json$|sw\.js$|d\/|app\/)/.test(file)) return fetch(req)
  if (file === 'start.html') {
    if (await load() && (url.searchParams.has('mode') || url.searchParams.has('keep') || await current())) return stored('index.html')
    return fetch(HOME + 'start.html', {cache: 'no-store'})
  }
  return await stored(file) || new Response('', {status: 404})
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (!url.href.startsWith(HOME)) return
  e.respondWith(e.request.method === 'GET' ? answer(e.request, url) : new Response('', {status: 404}))
})
