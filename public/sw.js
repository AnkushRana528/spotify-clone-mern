const CACHE = 'spotifyclone-v2';
const STATIC = ['/', '/index.html', '/styles.css', '/app.js'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(STATIC).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const url = e.request.url;

  // Never intercept: non-GET, API calls, uploads, external URLs, audio/video streams
  if (e.request.method !== 'GET') return;
  if (url.includes('/api/')) return;
  if (url.includes('/uploads/')) return;
  if (!url.startsWith(self.location.origin)) return;

  // ✅ Never cache audio/video — range requests (206) can't be cached by SW
  const ext = url.split('?')[0].split('.').pop().toLowerCase();
  if (['mp3','mp4','wav','flac','ogg','m4a','webm','aac'].includes(ext)) return;

  e.respondWith(
    fetch(e.request)
      .then(res => {
        // ✅ Only cache complete responses (status 200), never partial (206)
        if (res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});