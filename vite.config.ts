import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/pedipodo-s3/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon-192.svg', 'icon-512.svg'],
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
          {
            src: 'icon-192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          },
          {
            src: 'icon-512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,jpeg,svg,json,woff2}'],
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
