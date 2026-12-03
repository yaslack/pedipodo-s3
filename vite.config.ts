import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// Numéro de version = date du build ; publié dans version.json pour le bouton « Mettre à jour »
const BUILD_VERSION = new Date().toISOString()

export default defineConfig({
  base: '/pedipodo-s3/',
  define: {
    __APP_VERSION__: JSON.stringify(BUILD_VERSION),
  },
  plugins: [
    react(),
    {
      name: 'version-json',
      apply: 'build',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ v: BUILD_VERSION }) })
      },
    },
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'logo.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'PédiPodo S3 — Révisions LSS 2A',
        short_name: 'PédiPodo S3',
        description: 'Application de révision complète LSS 2A S3 Pédicure-Podologue (IFPP Toulouse) : Fiches, QCM Annales, Flashcards SM-2 & Oral UEM 2-3',
        theme_color: '#FFF6EE',
        background_color: '#FFF6EE',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/pedipodo-s3/',
        scope: '/pedipodo-s3/',
        lang: 'fr',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'logo.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,jpeg,svg,json,woff2}'],
        globIgnores: ['**/version.json'],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        // Dessins des fiches et planches d'anatomie (≈ 20 Mo) : mis en cache à la première ouverture
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/pedi/') && url.pathname.endsWith('.webp'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'pedi-images',
              expiration: { maxEntries: 800 },
            },
          },
        ],
      }
    })
  ]
})
