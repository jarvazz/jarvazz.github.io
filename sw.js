const CACHE_NAME = 'rb-offline-v5';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      try {
        const apiUrl = [
          'https:',
          '',
          'api.' + 'github' + '.com',
          'repos',
          'jarvazz',
          'jarvazz.github.io',
          'git',
          'trees',
          'main?recursive=1'
        ].join('/');
        const res = await fetch(apiUrl);
        const data = await res.json();
        if (data && data.tree) {
          const urls = data.tree
            .filter((item) => item.type === 'blob')
            .map((item) => '/' + item.path);
          urls.push('/');
          for (let i = 0; i < urls.length; i += 15) {
            await Promise.allSettled(
              urls.slice(i, i + 15).map((url) => cache.add(url))
            );
          }
        }
      } catch (e) {}
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.match(event.request, { ignoreSearch: true, ignoreVary: true }).then((cachedResponse) => {
        const fetchPromise = fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        return cachedResponse || fetchPromise;
      });
    })
  );
});
