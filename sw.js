/* ─────────────────────────────────────────────────────────────
   LA WEB, GUARDADA AL TELÈFON
   Què fa:     guarda la web al telèfon: així obre de seguida, i també amb poca cobertura.
   Com va:     és un «service worker», un programa que es queda entre la web i internet. Cada cop que la web
               demana un fitxer, passa per aquí, i es decideix si es dona el que hi ha desat o si es baixa.
   Qui l'usa:  l'engega main. La llista de fitxers i la versió les hi escriu vite.config quan fa la web.
   ───────────────────────────────────────────────────────────── */
const PECES = ["./assets/index-Ba-KCanH.js","./assets/index-Ca_ywxSW.css","./assets/logo-mesoestetic-DCiOstzs.png","./assets/maplibre-gl-worker-CLgqgpg1.mjs","./assets/noto-sans-latin-wght-normal-vJlsNZHk.woff2"] // els fitxers del programa
const CALAIX_WEB = 'web-2b2992c9' // on es desa la web. Canvia de nom a cada versió nova
const CALAIX_FOTOS = 'fotos-409ed385' // on es desen les fotos. Només canvia de nom si canvien les fotos

/* ---------- Quan hi ha una versió nova ---------- */

/** Baixa la pàgina i tots els fitxers del programa, i els desa. */
async function desaWeb() {
  const calaix = await caches.open(CALAIX_WEB)
  const resposta = await fetch('./', { cache: 'reload' })
  const pagina = await resposta.clone().text()

  // Si la publicació va a mig fer, la pàgina encara és la d'abans. Ja es desarà la propera vegada
  if (!resposta.ok || !demanaElProgramaNou(pagina)) throw new Error('la pàgina encara és la d’abans')

  await calaix.put('./', resposta)
  await calaix.addAll(PECES)
  await self.skipWaiting() // que mani de seguida, sense esperar que es tanqui la versió vella
}

/** Mira si la pàgina demana algun dels programes de la llista. */
function demanaElProgramaNou(pagina) {
  for (const peca of PECES) {
    const nom = peca.slice(2) // «./assets/index-abc.js» → «assets/index-abc.js»
    if (nom.endsWith('.js') && pagina.includes(nom)) return true
  }
  return false
}

/** Llença els calaixos de les versions velles i es fa càrrec de la web que ja és oberta. */
async function llencaVells() {
  const noms = await caches.keys()
  for (const nom of noms) {
    if (nom !== CALAIX_WEB && nom !== CALAIX_FOTOS) await caches.delete(nom)
  }
  await self.clients.claim()
}

/* ---------- Quan la web demana un fitxer ---------- */

/** La pàgina es demana sempre primer a internet, per tenir l'última versió. Si en tres segons no ha arribat,
    es dona la que hi ha desada. */
async function donaPagina(peticio) {
  const deInternet = fetch(peticio).catch(() => null)
  const tresSegons = new Promise((resol) => setTimeout(resol, 3000))
  const resposta = await Promise.race([deInternet, tresSegons])
  if (resposta?.ok) return resposta

  const desada = await caches.match('./')
  if (desada) return desada

  // No n'hi ha cap de desada: cal esperar internet, trigui el que trigui
  const tard = await deInternet
  return tard ?? Response.error()
}

/** Els fitxers i les fotos es donen del telèfon, si hi són. Si no, es baixen. */
async function donaFitxer(peticio, calDesar) {
  const desat = await caches.match(peticio)
  if (desat) return desat

  const resposta = await fetch(peticio)
  if (calDesar && resposta.ok) desaFoto(peticio, resposta.clone())
  return resposta
}

/** Desa una foto per a la propera vegada. No es fa esperar ningú: la foto ja es veu mentre es desa. */
async function desaFoto(peticio, resposta) {
  try {
    const calaix = await caches.open(CALAIX_FOTOS)
    await calaix.put(peticio, resposta)
  } catch {
    // El telèfon és ple: la foto es veu igual, però no queda desada
  }
}

/** Decideix qui contesta cada petició. Les d'altres webs (els carrers del mapa) segueixen el seu camí. */
function atenPeticio(avis) {
  const peticio = avis.request
  const adreca = new URL(peticio.url)
  if (peticio.method !== 'GET' || adreca.origin !== location.origin) return

  if (peticio.mode === 'navigate') {
    avis.respondWith(donaPagina(peticio))
  } else if (/\/(assets|fotos|prop)\//.test(adreca.pathname)) {
    // Els fitxers de assets/ ja s'han desat tots de cop; els de fotos/ i prop/, a mesura que es miren
    const calDesar = !adreca.pathname.includes('/assets/')
    avis.respondWith(donaFitxer(peticio, calDesar))
  }
}

self.addEventListener('install', (avis) => avis.waitUntil(desaWeb()))
self.addEventListener('activate', (avis) => avis.waitUntil(llencaVells()))
self.addEventListener('fetch', atenPeticio)
