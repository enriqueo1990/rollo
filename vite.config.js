import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icono.svg', 'icono-180.png'],
      manifest: {
        name: 'Rollo: desliza la Palabra',
        short_name: 'Rollo',
        description: 'La Biblia con el gesto de una red social.',
        lang: 'es',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b5673',
        theme_color: '#0b5673',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        importScripts: ['avisos.js'],
        globIgnores: ['avisos.js'],
        // Las páginas de vista previa son del servidor: la app guardada no debe responder por ellas.
        navigateFallbackDenylist: [/^\/p\//, /\.html$/],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Cada libro queda disponible sin conexión después de abrirlo una vez.
        runtimeCaching: [{
          urlPattern: /\/biblia\/.*\.json$/,
          handler: 'StaleWhileRevalidate',
          options: { cacheName: 'biblia' },
        }, {
          // Fotos de perfil: cada foto nueva tiene otra dirección, así que la guardada nunca queda vieja.
          urlPattern: ({ url }) => /^[0-9a-f]{32}$/.test(url.searchParams.get('foto') ?? ''),
          handler: 'CacheFirst',
          options: { cacheName: 'fotos', expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 90 }, cacheableResponse: { statuses: [200] } },
        }],
      },
    }),
  ],
})
