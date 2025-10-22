/**
 * OASIS v3 Service Worker (Production Ready)
 * Provides offline functionality and performance optimization
 */

const CACHE_NAME = 'oasis-v3-cache-v3.0.0';
const STATIC_FILES = [
    '/',
    '/index.html',
    '/manifest.json',
    // Add other static assets if they exist (e.g., CSS, JS files, but we are using inline/CDN for simplicity)
];

// Install event - cache static files
self.addEventListener('install', event => {
    console.log('[SW] Installing OASIS v3 Service Worker...');
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('[SW] Caching static files');
                return cache.addAll(STATIC_FILES);
            })
            .then(() => self.skipWaiting())
    );
});

// Activate event - cleanup old caches
self.addEventListener('activate', event => {
    console.log('[SW] Activating OASIS v3 Service Worker...');
    const cacheWhitelist = [CACHE_NAME];
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheWhitelist.indexOf(cacheName) === -1) {
                        console.log('[SW] Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// Fetch event - cache-first strategy
self.addEventListener('fetch', event => {
    // Only handle GET requests
    if (event.request.method !== 'GET') {
        return;
    }
    
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // Cache hit - return response
                if (response) {
                    return response;
                }
                
                // No cache hit - fetch from network
                return fetch(event.request).then(
                    networkResponse => {
                        // Check if we received a valid response
                        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
                            return networkResponse;
                        }
                        
                        // IMPORTANT: Clone the response. A response is a stream
                        // and can only be consumed once. We consume it once to cache it
                        // and once to return it to the client.
                        const responseToCache = networkResponse.clone();
                        
                        caches.open(CACHE_NAME)
                            .then(cache => {
                                cache.put(event.request, responseToCache);
                            });
                            
                        return networkResponse;
                    }
                ).catch(() => {
                    // This is the network failure case. We can return an offline page here.
                    if (event.request.mode === 'navigate') {
                        return caches.match('/index.html'); // Fallback to main page for navigation
                    }
                    // For other assets, just let it fail or return a generic response
                });
            })
    );
});
