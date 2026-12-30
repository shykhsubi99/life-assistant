// Keeps the app files on the device so repeat visits open quickly.
const CACHE = 'life-assistant-v1'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

async function store(request, response) {
  if (!response.ok) return response
  const cache = await caches.open(CACHE)
  await cache.put(request, response.clone())
  // Drop the oldest files left over from earlier releases.
  const keys = await cache.keys()
  await Promise.all(keys.slice(0, Math.max(0, keys.length - 30)).map((key) => cache.delete(key)))
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    // Newest page when online, saved page when offline.
    event.respondWith(
      fetch(request)
        .then((response) => store('./', response))
        .catch(() => caches.match('./'))
    )
  } else if (url.pathname.includes('/assets/')) {
    // Built files have unique names, so a saved copy is always correct.
    event.respondWith(
      caches.match(request).then((saved) => saved || fetch(request).then((r) => store(request, r)))
    )
  }
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window' })
      .then((windows) => (windows[0] ? windows[0].focus() : self.clients.openWindow('./')))
  )
})
