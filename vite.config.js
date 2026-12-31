import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import sharp from 'sharp'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { A_MANO, LOCALES, cortar } from './src/lib/biblia.js'
import { leerRef } from './src/lib/ref.js'
import { ponerPortada, portadaCarga } from './scripts/portada-carga.mjs'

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
    const [{ LIBRO }, { CITAS }, { CON_PAGINA }, { DEL_DIA }, { HISTORIAS }] = await Promise.all(['datos/libros', 'datos/citas', 'lib/enlace', 'lib/dia', 'datos/historias'].map((m) => import(pathToFileURL(`${process.cwd()}/src/${m}.js`))))
    this.emitFile({ type: 'asset', fileName: 'avisos.json', source: JSON.stringify({
      libros: Object.fromEntries(Object.entries(LIBRO).map(([id, l]) => [id, l.nombre])),
      citas: Object.fromEntries(CITAS.map((c) => [c.id, [c.autor, c.pregunta ?? c.texto]])),
      paginas: [...CON_PAGINA], dias: DEL_DIA, historias: Object.fromEntries(HISTORIAS.map((h) => [h.id, h.titulo])),
    }) })
  },
}

// Lo que iOS muestra mientras abre la app instalada; sin esto, una pantalla blanca. Pide una imagen con la medida
// exacta de cada iPhone: [ancho, alto, densidad]. Al salir uno con otra medida, sumarla.
const AZUL = '#0b5673'
const IPHONES = [[320, 568, 2], [375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3], [390, 844, 3], [393, 852, 3], [402, 874, 3], [420, 912, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3]]
const nombreArranque = ([w, h, d]) => `arranque/${w * d}x${h * d}.png`
const arranque = {
  name: 'arranque',
  apply: 'build',
  transformIndexHtml: () => IPHONES.map((m) => ({
    tag: 'link', injectTo: 'head',
    attrs: { rel: 'apple-touch-startup-image', href: `./${nombreArranque(m)}`, media: `(device-width: ${m[0]}px) and (device-height: ${m[1]}px) and (-webkit-device-pixel-ratio: ${m[2]}) and (orientation: portrait)` },
  })),
  async generateBundle() {
    await Promise.all(IPHONES.map(async (m) => this.emitFile({
      type: 'asset', fileName: nombreArranque(m),
      source: await sharp({ create: { width: m[0] * m[2], height: m[1] * m[2], channels: 3, background: AZUL } }).png({ palette: true, compressionLevel: 9 }).toBuffer(),
    })))
  },
}

const portada = {
  name: 'portada-de-carga',
  apply: 'build',
  transformIndexHtml: { order: 'post', handler: async (pagina) => ponerPortada(pagina, await portadaCarga()) },
}

export default defineConfig({
  base: './',
  plugins: [datosAvisos, arranque, portada,
    react(),
    pasajesDeTemas(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer', // sin esto, la página espera ese archivo antes de mostrar la portada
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
          { src: 'icono-192.png?v=3', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png?v=3', sizes: '512x512', type: 'image/png' },
          { src: 'icono-mascara-512.png?v=3', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // La versión nueva toma el control sola (src/lib/actualizar.js elige cuándo recargar). El plugin solo lo pone por su cuenta con injectRegister automático.
        skipWaiting: true,
        clientsClaim: true,
        // Con su huella, para que el teléfono no use el de la versión anterior que tenga guardado.
        importScripts: [`avisos.js?${createHash('sha256').update(readFileSync(new URL('public/avisos.js', import.meta.url))).digest('hex').slice(0, 8)}`],
        globIgnores: ['avisos.js', 'icono-*512.png', 'arranque/*'], // los íconos grandes y el arranque los pide el sistema
        // Las páginas de vista previa son del servidor: la app guardada no debe responder por ellas.
        navigateFallbackDenylist: [/^\/p\//, /\.html$/],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}', 'avisos.json', 'biblia/*/temas.json'],
        // Cada libro queda disponible sin conexión después de abrirlo una vez.
        runtimeCaching: [{
          urlPattern: /\/biblia\/.*\.json$/,
          handler: 'StaleWhileRevalidate',
          options: { cacheName: 'biblia' },
        }, {
          // Las portadas de las historias quedan guardadas después de verlas una vez.
          urlPattern: /\/historias\/.*\.webp$/,
          handler: 'StaleWhileRevalidate',
          options: { cacheName: 'historias' },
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
