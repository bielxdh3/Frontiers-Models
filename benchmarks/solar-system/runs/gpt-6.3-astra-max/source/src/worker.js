// The production build supplies cacheName and paths. Registration is opt-in.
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
