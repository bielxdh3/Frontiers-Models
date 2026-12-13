const cacheName="solar-12c98320b7adb6a4", paths=["/app.webmanifest","/assets.json","/icon-192.png","/icon-512.png","/index.html","/mark.svg","/sky.webp","/assets/index-DpNWkucX.css","/assets/index-mJZ3y3an.js","/assets/manrope-cyrillic-wght-normal-DfGDO6bq.woff2","/assets/manrope-greek-wght-normal-DYTlBpHj.woff2","/assets/manrope-latin-ext-wght-normal-C-cYlMBm.woff2","/assets/manrope-latin-wght-normal-B6Sd7_ZV.woff2","/assets/manrope-vietnamese-wght-normal-CYN2vEce.woff2","/assets/space-grotesk-latin-ext-wght-normal-D9tNdqV9.woff2","/assets/space-grotesk-latin-wght-normal-BhU9QXUp.woff2","/assets/space-grotesk-vietnamese-wght-normal-D0rl6rjA.woff2","/licenses/lucide.txt","/licenses/manrope.txt","/licenses/space-grotesk.txt","/licenses/three.txt","/maps/clouds-sm.webp","/maps/clouds.webp","/maps/earth-sm.webp","/maps/earth.webp","/maps/jupiter-sm.webp","/maps/jupiter.webp","/maps/mars-sm.webp","/maps/mars.webp","/maps/mercury-sm.webp","/maps/mercury.webp","/maps/moon-sm.webp","/maps/moon.webp","/maps/neptune-sm.webp","/maps/neptune.webp","/maps/saturn-sm.webp","/maps/saturn.webp","/maps/sun-sm.webp","/maps/sun.webp","/maps/uranus-sm.webp","/maps/uranus.webp","/maps/venus-sm.webp","/maps/venus.webp"];
﻿// The production build supplies cacheName and paths. Registration is opt-in.
self.addEventListener('install', (e) =>
  e.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(paths))),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('solar-') && key !== cacheName) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (e) => {
  const req = e.request,
    url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  const key = url.pathname === '/' ? '/index.html' : url.pathname
  if (!paths.includes(key)) return
  e.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      return (await cache.match(key)) || fetch(req)
    })(),
  )
})
