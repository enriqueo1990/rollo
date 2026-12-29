// Dibuja el ícono de la app: una oveja con un rulo enrollado en la frente, que es el rollo.
// Se corre a mano cuando cambia el dibujo: node scripts/icono.mjs (y después node scripts/invitacion.mjs).
import { writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { icono } from '../src/lib/oveja.js'

const P = new URL('../public/', import.meta.url)
const png = (svg, lado, nombre) => sharp(Buffer.from(svg), { density: 300 }).resize(lado).png({ compressionLevel: 9 }).toFile(new URL(nombre, P).pathname)
writeFileSync(new URL('icono.svg', P), icono())
// iOS y Android recortan las esquinas por su cuenta: esos van a sangre, y la máscara deja aire alrededor.
await Promise.all([png(icono(undefined, undefined, 0, 1.04), 180, 'icono-180.png'), png(icono(), 192, 'icono-192.png'), png(icono(), 512, 'icono-512.png'), png(icono(undefined, undefined, 0, .88), 512, 'icono-mascara-512.png')])
