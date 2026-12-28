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
        // Forsiden og privatlivssiden skal vises som de er, ikke som selve appen
        // Adressen testes med ?-delen, og Google sender ?code=… med til google-callback.html og google-login.html
        navigateFallbackDenylist: [/\/(om|privatliv|google-callback|google-login|flyt)\.html(\?|$)/],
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
      includeAssets: ['favicon.ico', 'favicon.png', 'favicon-32.png', 'apple-touch-icon.png', 'notifikation-*.png', 'maerke-moerk.svg'],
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
        icons: [
          { src: 'app-ikon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'app-ikon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'app-ikon-maske-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'app-ikon-maske-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // Langt tryk på app-ikonet: gå direkte til butikslisten
        shortcuts: [{ name: 'Jeg handler nu', short_name: 'Handler nu', url: `${base}#indkob/handler`, icons: [{ src: 'app-ikon-192.png', sizes: '192x192' }] }],
      },
    }),
  ],
})
