import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  server: {
    proxy: {
      '/api.chametw.com': {
        target: 'https://api.chametw.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api.chametw.com/, ''),
        configure: (proxy, options) => {
          proxy.on('proxyReq', (proxyReq, req, res) => {
            proxyReq.setHeader('Accept-Language', 'en-GB,en-US;q=0.9,en;q=0.8');
            proxyReq.setHeader('Origin', 'https://www.chametw.com');
            proxyReq.setHeader('Referer', 'https://www.chametw.com/');
            proxyReq.setHeader('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36');
            proxyReq.setHeader('sec-ch-ua', '"Chromium";v="122", "Not(A:Brand";v="24", "Google Chrome";v="122"');
            proxyReq.setHeader('sec-ch-ua-mobile', '?0');
            proxyReq.setHeader('sec-ch-ua-platform', '"Windows"');
          });
        },
        timeout: 60000
      },
      '/ws-img.chametw.com': {
        target: 'https://ws-img.chametw.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/ws-img.chametw.com/, ''),
        configure: (proxy, options) => {
          // Increase socket timeout
          proxy.on('proxyReq', (proxyReq, req, res) => {
            proxyReq.setHeader('Accept', 'image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8');
            proxyReq.setHeader('Accept-Language', 'en-GB,en-US;q=0.9,en;q=0.8');
            proxyReq.setHeader('Origin', 'https://www.chametw.com');
            proxyReq.setHeader('Referer', 'https://www.chametw.com/');
            proxyReq.setHeader('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36');
            proxyReq.setHeader('Cache-Control', 'no-cache');
            proxyReq.setHeader('Pragma', 'no-cache');

            // Set socket timeout
            proxyReq.setTimeout(60000, () => {
              console.error('Proxy request timeout');
              if (!res.headersSent) {
                res.writeHead(504, { 'Content-Type': 'text/plain' });
                res.end('Gateway Timeout');
              }
            });
          });

          // Handle proxy errors
          proxy.on('error', (err, req, res) => {
            console.error('Proxy error:', err);
            
            // Only send error response if headers haven't been sent
            if (!res.headersSent) {
              res.writeHead(502, {
                'Content-Type': 'text/plain',
                'Cache-Control': 'no-store, no-cache, must-revalidate',
                'Pragma': 'no-cache'
              });
              res.end('Bad Gateway');
            }

            // Log detailed error information
            console.error('Detailed proxy error:', {
              url: req.url,
              method: req.method,
              headers: req.headers,
              error: err.message,
              code: err.code,
              stack: err.stack
            });
          });

          // Handle proxy response
          proxy.on('proxyRes', (proxyRes, req, res) => {
            // Add CORS headers
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', '*');

            // Add caching headers for successful responses
            if (proxyRes.statusCode === 200) {
              res.setHeader('Cache-Control', 'public, max-age=3600');
              res.setHeader('Pragma', 'cache');
            }
          });
        },
        // Increase timeout to 60 seconds
        timeout: 60000,
        // Add proxy options
        proxyTimeout: 60000,
        followRedirects: true,
        secure: false,
        ws: false,
        xfwd: false
      }
    }
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['vite.svg'],
      manifest: {
        name: 'jojoLive',
        short_name: 'jojoLive',
        description: 'Video calling and live streaming app',
        theme_color: '#6366f1',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: 'vite.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          },
          {
            src: 'vite.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      devOptions: {
        enabled: true
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/admin\.eatsuru\.com\/api/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24
              }
            }
          },
          {
            urlPattern: /^https:\/\/ws-img\.chametw\.com/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'image-cache',
              expiration: {
                maxEntries: 500,
                maxAgeSeconds: 60 * 60 * 24 * 7
              },
              cacheableResponse: {
                statuses: [0, 200]
              },
              fetchOptions: {
                mode: 'cors',
                credentials: 'omit'
              }
            }
          }
        ]
      }
    })
  ]
})