import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { A_MANO, LOCALES, cortar } from './src/lib/biblia.js'
import { leerRef } from './src/lib/ref.js'

// biblia/<versión>/temas.json: el texto de los pasajes que trae Para ti.
function pasajesDeTemas() {
  const armar = (version) => {
    const libros = {}
    const libro = (l) => (libros[l] ??= JSON.parse(readFileSync(new URL(`public/biblia/${version}/${l}.json`, import.meta.url))))
    return JSON.stringify(Object.fromEntries([...A_MANO].map((ref) => [ref, cortar(libro(leerRef(ref).libro), leerRef(ref))])))
  }
  return {
    name: 'pasajes-de-temas',
    configureServer({ middlewares }) {
      middlewares.use((pedido, respuesta, seguir) => {
        const version = pedido.url.match(/\/biblia\/(\w+)\/temas\.json/)?.[1]
        if (!LOCALES.includes(version)) return seguir()
        respuesta.setHeader('Content-Type', 'application/json')
        respuesta.end(armar(version))
      })
    },
    generateBundle() {
      for (const version of LOCALES) this.emitFile({ type: 'asset', fileName: `biblia/${version}/temas.json`, source: armar(version) })
    },
  }
}

// Lo que el service worker necesita saber para armar un aviso (public/avisos.js).
const datosAvisos = {
  name: 'datos-avisos',
  async generateBundle() {
    const [{ LIBRO }, { CITAS }, { CON_PAGINA }, { DEL_DIA }] = await Promise.all(['datos/libros', 'datos/citas', 'lib/enlace', 'lib/dia'].map((m) => import(pathToFileURL(`${process.cwd()}/src/${m}.js`))))
    this.emitFile({ type: 'asset', fileName: 'avisos.json', source: JSON.stringify({
      libros: Object.fromEntries(Object.entries(LIBRO).map(([id, l]) => [id, l.nombre])),
      citas: Object.fromEntries(CITAS.map((c) => [c.id, [c.autor, c.pregunta ?? c.texto]])),
      paginas: [...CON_PAGINA], dias: DEL_DIA,
    }) })
  },
}

export default defineConfig({
  base: './',
  plugins: [datosAvisos,
    react(),
    pasajesDeTemas(),
    VitePWA({
      registerType: 'autoUpdate',
      includeManifestIcons: false,
      includeAssets: ['icono.svg', 'icono-180.png'],
      manifest: {
        name: 'Rollo Biblia: desliza la Palabra',
        short_name: 'Rollo Biblia',
        description: 'La Biblia con el gesto de una red social.',
        lang: 'es',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b5673',
        theme_color: '#0b5673',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icono-mascara-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Con su huella, para que el teléfono no use el de la versión anterior que tenga guardado.
        importScripts: [`avisos.js?${createHash('sha256').update(readFileSync(new URL('public/avisos.js', import.meta.url))).digest('hex').slice(0, 8)}`],
        globIgnores: ['avisos.js', 'icono-*512.png'], // los íconos grandes solo se usan al instalar
        // Las páginas de vista previa son del servidor: la app guardada no debe responder por ellas.
        navigateFallbackDenylist: [/^\/p\//, /\.html$/],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}', 'avisos.json', 'biblia/*/temas.json'],
        // Cada libro queda disponible sin conexión después de abrirlo una vez.
        runtimeCaching: [{
          urlPattern: /\/biblia\/.*\.json$/,
          handler: 'StaleWhileRevalidate',
          options: { cacheName: 'biblia' },
        }, {
          // Capítulos de las versiones con derechos: como mucho una semana en el teléfono.
          urlPattern: ({ url }) => url.pathname.endsWith('/biblia.php'),
          handler: 'CacheFirst',
          options: { cacheName: 'biblia-remota', expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 7 }, cacheableResponse: { statuses: [200] } },        }, {
          // Fotos de perfil: cada foto nueva tiene otra dirección, así que la guardada nunca queda vieja.
          urlPattern: ({ url }) => /^[0-9a-f]{32}$/.test(url.searchParams.get('foto') ?? ''),
          handler: 'CacheFirst',
          options: { cacheName: 'fotos', expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 90 }, cacheableResponse: { statuses: [200] } },
        }],
      },
    }),
  ],
})
