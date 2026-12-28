import react from '@vitejs/plugin-react'
import type { Root } from 'postcss'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// BASE_PATH kan sættes ved deploy, fx "/hapzer/" på GitHub Pages.
const base = process.env.BASE_PATH ?? '/'

/**
 * Mørk tilstand kan vælges i appen (src/lib/theme.ts), så reglerne i @media (prefers-color-scheme: dark)
 * skal følge data-theme på <html> i stedet for telefonen. :where() holder samme vægt og rækkefølge som før.
 */
const darkByChoice = {
  postcssPlugin: 'moerk-efter-valg',
  Once(root: Root) {
    root.walkAtRules('media', (m) => {
      if (!m.params.includes('prefers-color-scheme: dark')) return
      m.walkRules((r) => {
        r.selectors = r.selectors.map((s) => (s === ':root' ? ":root:where([data-theme='dark'])" : `:where([data-theme='dark']) ${s}`))
      })
      const rest = m.params.replace(/\s*(and\s*)?\(prefers-color-scheme: dark\)\s*(and\s*)?/, '')
      if (rest) m.params = rest
      else m.replaceWith(m.nodes ?? [])
    })
  },
}

export default defineConfig({
  base,
  css: { postcss: { plugins: [darkByChoice] } },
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
