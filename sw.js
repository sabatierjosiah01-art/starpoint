// Starpoint offline support.
// Everything the app needs is saved on the phone at first visit, so it opens with no signal.
// Files are served from the phone and refreshed in the background, so updates show on the next launch.
const VERSION = 'starpoint-v2';
const CORE = ['./', 'index.html', 'astro.js', 'data.json', 'satellite.min.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const ART = ["art/andromeda.webp", "art/antlia.webp", "art/apus.webp", "art/aquarius.webp", "art/aquila.webp", "art/ara.webp", "art/argonavis.webp", "art/aries.webp", "art/auriga.webp", "art/bootes.webp", "art/caelum.webp", "art/camelopardalis.webp", "art/cancer.webp", "art/canes-venatici.webp", "art/canis-major.webp", "art/canis-minor.webp", "art/capricornus.webp", "art/cassiopeia.webp", "art/centaurus.webp", "art/cepheus.webp", "art/cetus.webp", "art/chamaeleon.webp", "art/circinus.webp", "art/columba.webp", "art/coma-berenices.webp", "art/corona-australis.webp", "art/corona-borealis.webp", "art/corvus.webp", "art/crater.webp", "art/crux.webp", "art/cygnus.webp", "art/delphinus.webp", "art/dorado.webp", "art/draco.webp", "art/equuleus.webp", "art/eridanus.webp", "art/fornax.webp", "art/gemini.webp", "art/grus.webp", "art/hercules.webp", "art/horlogium.webp", "art/hydra.webp", "art/hydrus.webp", "art/indus.webp", "art/lacerta.webp", "art/leo-minor.webp", "art/leo.webp", "art/lepus.webp", "art/libra.webp", "art/lupus.webp", "art/lynx.webp", "art/lyra.webp", "art/mensa.webp", "art/microscopium.webp", "art/monoceros.webp", "art/musca.webp", "art/norma.webp", "art/octans.webp", "art/ophiuchus.webp", "art/orion.webp", "art/pavo.webp", "art/pegasus.webp", "art/perseus.webp", "art/phoenix.webp", "art/pictor.webp", "art/pisces.webp", "art/piscis-austrinus.webp", "art/pyxis.webp", "art/reticulum.webp", "art/sagitta.webp", "art/sagittarius.webp", "art/scorpius.webp", "art/sculptor.webp", "art/scutum.webp", "art/sextans.webp", "art/taurus.webp", "art/telescopium.webp", "art/triangulum-australe.webp", "art/triangulum.webp", "art/tucana.webp", "art/ursa-major.webp", "art/ursa-minor.webp", "art/virgo.webp", "art/volans.webp", "art/vulpecula.webp"];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(CORE);
    // Satellite data and pictures are nice to have: don't fail the install over them
    await Promise.allSettled(['tles.txt', ...ART].map(u => c.add(u)));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !font) return;
  // Satellite orbits go stale: try the network first
  if (same && url.pathname.endsWith('/tles.txt')) {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      try { const r = await fetch(req, { cache: 'no-store' }); if (r.ok) c.put(req, r.clone()); return r; }
      catch (err) { return (await c.match(req, { ignoreSearch: true })) || Response.error(); }
    })());
    return;
  }
  // Everything else: answer from the phone at once, refresh in the background
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (req.mode === 'navigate' ? c.match('index.html') : Response.error());
  })());
});
