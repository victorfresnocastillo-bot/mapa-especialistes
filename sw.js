/* Guarda la web al telèfon: així obre de seguida i també amb poca cobertura. La llista de fitxers i la versió les hi posa vite.config.ts.
   La pàgina es demana sempre primer a internet, per tenir l'última versió; si en tres segons no ha arribat, surt la que hi ha desada. */
const PECES = ["./assets/index-BB4nz_My.js","./assets/index-h97DN2We.css","./assets/logo-mesoestetic-DCiOstzs.png","./assets/maplibre-gl-worker-CLgqgpg1.mjs","./assets/noto-sans-latin-wght-normal-vJlsNZHk.woff2"], WEB = 'web-3eba90e5b7', FOTOS = 'fotos-d83c0b9c'
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(WEB), r = await fetch('./', { cache: 'reload' }), t = await r.clone().text()
  if (!r.ok || !PECES.some((p) => p.endsWith('.js') && t.includes(p.slice(2)))) throw new Error('la pàgina encara és la d’abans') // la publicació va a mig fer: ja es desarà la propera vegada
  await c.put('./', r); await c.addAll(PECES); await self.skipWaiting()
})()))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((n) => Promise.all(n.filter((x) => x !== WEB && x !== FOTOS).map((x) => caches.delete(x)))).then(() => self.clients.claim())))
async function pagina(q) {
  const xarxa = fetch(q).catch(() => null), r = await Promise.race([xarxa, new Promise((f) => setTimeout(f, 3000))])
  return r?.ok ? r : (await caches.match('./')) ?? (await xarxa) ?? Response.error()
}
async function peca(q, foto) {
  const d = await caches.match(q); if (d) return d
  const r = await fetch(q); if (foto && r.ok) { const c = r.clone(); caches.open(FOTOS).then((x) => x.put(q, c)).catch(() => {}) } return r
}
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin) return
  if (q.mode === 'navigate') e.respondWith(pagina(q)); else if (/\/(assets|fotos|prop)\//.test(u.pathname)) e.respondWith(peca(q, !u.pathname.includes('/assets/')))
})
