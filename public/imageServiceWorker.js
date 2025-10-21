// Image Service Worker
const CACHE_NAME = 'image-cache-v1';
const IMAGE_HOSTS = ['ws-img.chametw.com'];
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

async function fetchWithRetry(request, attempt = 1) {
  try {
    const response = await fetch(request.clone(), {
      headers: {
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Pragma': 'no-cache',
        'Sec-Fetch-Dest': 'image',
        'Sec-Fetch-Mode': 'no-cors',
        'Sec-Fetch-Site': 'cross-site',
        'User-Agent': 'Mozilla/5.0 (Linux; Android 8.0.0; SM-G955U Build/R16NW) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/116.0.0.0 Mobile Safari/537.36',
        'Origin': 'https://www.chametw.com',
        'Referer': 'https://www.chametw.com/'
      },
      mode: 'cors',
      credentials: 'omit'
    });

    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    return response;
  } catch (error) {
    if (attempt < MAX_RETRIES) {
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY * attempt));
      return fetchWithRetry(request, attempt + 1);
    }
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // Only handle image requests from specific hosts
  if (!IMAGE_HOSTS.some(host => url.pathname.includes(host))) {
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);

    // Try to get from cache first
    const cachedResponse = await cache.match(event.request);
    if (cachedResponse) {
      return cachedResponse;
    }

    try {
      // Fetch with retry mechanism
      const response = await fetchWithRetry(event.request);
      
      // Cache the successful response
      if (response.ok) {
        await cache.put(event.request, response.clone());
      }
      
      return response;
    } catch (error) {
      console.error('Image fetch failed:', error);
      
      // Return a fallback image
      return fetch('https://via.placeholder.com/300');
    }
  })());
});