import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// BASE_PATH kan sættes ved deploy, fx "/hapzer/" på GitHub Pages.
const base = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Push-notifikationer håndteres i public/push-sw.js
      workbox: {
        importScripts: ['push-sw.js'],
        // Rettens fotos hentes fra Wikimedia Commons og gemmes, så de også vises uden net bagefter
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/upload\.wikimedia\.org\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'recipe-photos',
              expiration: { maxEntries: 600, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      includeAssets: ['favicon.ico', 'favicon.png', 'favicon-32.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Hapzer – madplan',
        short_name: 'Hapzer',
        description: 'Husstandens madplan, opskrifter og indkøbsliste',
        lang: 'da',
        theme_color: '#339551',
        background_color: '#F6F4DC',
        display: 'standalone',
        start_url: base,
        scope: base,
        // Hold fingeren på app-ikonet → "Tilføj med stemmen"
        shortcuts: [{ name: 'Tilføj til indkøbslisten', short_name: 'Tilføj vare', url: `${base}#indkob/tale`, icons: [{ src: 'icon-192.png', sizes: '192x192' }] }],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
