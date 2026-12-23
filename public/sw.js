// Üretim uygulamasının çevrim dışı açılış dosyaları.
const CACHE = `sifa-yolu-v2:${self.registration.scope}`
const base = self.registration.scope

async function cachePage(cache, response) {
  const html = await response.clone().text()
  const assets = [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"?#]+)"/g)]
    .map((match) => new URL(match[1], base).href)
  await cache.addAll(assets)
  await cache.put(base, response.clone())
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    const response = await fetch(base, { cache: 'reload' })
    if (!response.ok) throw new Error('Başlangıç dosyası alınamadı')
    await cachePage(cache, response)
    await cache.addAll(['manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'].map((name) => new URL(name, base).href))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((key) => key.startsWith('sifa-yolu-') && key.endsWith(`:${base}`) && key !== CACHE).map((key) => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || !request.url.startsWith(base)) return
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE)
      try {
        const response = await fetch(request)
        if (response.ok) {
          try { await cachePage(cache, response) } catch {
            // Önceki çevrim dışı sürümü eksiksiz bırak.
          }
        }
        return response
      } catch {
        return (await cache.match(base)) || Response.error()
      }
    })())
    return
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE)
    const cached = await cache.match(request)
    if (cached) return cached
    const response = await fetch(request)
    if (response.ok) await cache.put(request, response.clone())
    return response
  })())
})
