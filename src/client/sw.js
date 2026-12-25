// Only cache the public app shell. Recipe snapshots are explicitly selected in the UI.
const shell = 'portfolio-shell-v1'
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(shell)
      await cache.add('/login')
      await self.skipWaiting()
    })(),
  ),
)
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (event) => {
  if (
    event.request.mode !== 'navigate' ||
    new URL(event.request.url).pathname === '/demo' ||
    new URL(event.request.url).origin !== self.location.origin
  )
    return
  event.respondWith(
    fetch(event.request).catch(async () => (await caches.open(shell)).match('/login')),
  )
})
