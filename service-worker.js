const CACHE_NAME = 'music-player-4.0-harmonic-cache-v1';
const urlsToCache = [
    '/pwa-music-player4.0/index.html',
    '/pwa-music-player4.0/app.js',
    '/pwa-music-player4.0/energy-harmonic.js',
    '/pwa-music-player4.0/manifest.json'
];

self.addEventListener('install', event => {
    console.log('🔧 Service Worker instalando...');
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            console.log('📦 Cacheando archivos');
            return cache.addAll(urlsToCache);
        }).catch(error => {
            console.log('❌ Error en cache:', error);
        })
    );
});

self.addEventListener('activate', event => {
    console.log('✅ Service Worker activado');
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('🗑️ Eliminando cache anterior:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
});

self.addEventListener('fetch', event => {
    const { request } = event;
    
    if (request.method !== 'GET') {
        return;
    }

    // Network first para audio
    if (request.url.includes('.mp3') || 
        request.url.includes('.wav') || 
        request.url.includes('.ogg') ||
        request.url.includes('.m4a')) {
        event.respondWith(networkFirst(request));
        return;
    }

    // Cache first para todo lo demás
    event.respondWith(cacheFirst(request));
});

async function cacheFirst(request) {
    try {
        const cached = await caches.match(request);
        if (cached) {
            return cached;
        }

        const response = await fetch(request);
        if (!response || response.status !== 200) {
            return response;
        }

        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
        return response;
    } catch (error) {
        return caches.match('/pwa-music-player4.0/index.html');
    }
}

async function networkFirst(request) {
    try {
        const response = await fetch(request);
        if (!response || response.status !== 200) {
            return response;
        }

        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
        return response;
    } catch (error) {
        const cached = await caches.match(request);
        if (cached) {
            return cached;
        }
        throw error;
    }
}
