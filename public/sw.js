const CACHE = 'familia-os-v1'

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png'])).catch(() => {}),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const copy = r.clone()
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {})
        return r
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./'))),
  )
})

// Web Push: muestra notificaciones reales en iPhone (iOS 16.4+ PWA) y Android incluso con la app cerrada.
self.addEventListener('push', (e) => {
  let payload = { title: 'Familia OS', body: 'Hay una novedad en la familia', section: 'inicio' }
  try {
    if (e.data) payload = { ...payload, ...e.data.json() }
  } catch {
    if (e.data) payload.body = e.data.text()
  }
  e.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: './icon-192.png',
      badge: './icon-192.png',
      data: { section: payload.section || 'inicio' },
      tag: 'familia-os-push',
      renotify: true,
    }),
  )
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const section = e.notification.data?.section || 'inicio'
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const c of clients) {
        if ('focus' in c) {
          c.postMessage({ type: 'NAVIGATE', section })
          return c.focus()
        }
      }
      return self.clients.openWindow(`./#/${section}`)
    }),
  )
})
