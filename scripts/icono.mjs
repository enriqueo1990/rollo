// Dibuja el ícono de la app: una oveja con un rulo enrollado en la frente, que es el rollo.
// Se corre a mano cuando cambia el dibujo: node scripts/icono.mjs (y después node scripts/invitacion.mjs).
import { writeFileSync } from 'node:fs'
import sharp from 'sharp'

const N = '#0c2238', C = '#fff6e3'
const esp = (cx, cy, R, v, g, c, a0) => { const n = Math.round(v * 48), p = []; for (let k = 0; k <= n; k++) { const t = k / n, a = a0 + t * v * 2 * Math.PI, r = R * (1 - t * .88); p.push(`${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`) } return `<path d="M${p.join('L')}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"/>` }
const lana = Array.from({ length: 9 }, (_, k) => { const a = .35 + k * 2 * Math.PI / 9; return `<circle cx="${(512 + 205 * Math.cos(a)).toFixed(1)}" cy="${(560 + 195 * Math.sin(a)).toFixed(1)}" r="128"/>` }).join('')
const oveja = (rulo = '#e2a52e', k = 1.13) => `<g transform="translate(512 528) scale(${k}) translate(-512 -520)"><g fill="${C}">${lana}<circle cx="512" cy="560" r="230"/></g><ellipse cx="330" cy="580" rx="76" ry="40" fill="${N}" transform="rotate(-24 330 580)"/><ellipse cx="694" cy="580" rx="76" ry="40" fill="${N}" transform="rotate(24 694 580)"/><ellipse cx="512" cy="612" rx="152" ry="180" fill="${N}"/><circle cx="454" cy="616" r="24" fill="${C}"/><circle cx="570" cy="616" r="24" fill="${C}"/><circle cx="512" cy="398" r="142" fill="${C}"/>${esp(512, 398, 98, 2.15, 33, rulo, Math.PI * .12)}</g>`
const icono = (fondo = '#ffc64a', rulo, r = 230, k) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="${r}" fill="${fondo}"/>${oveja(rulo, k)}</svg>`

const P = new URL('../public/', import.meta.url)
const png = (svg, lado, nombre) => sharp(Buffer.from(svg), { density: 300 }).resize(lado).png({ compressionLevel: 9 }).toFile(new URL(nombre, P).pathname)
writeFileSync(new URL('icono.svg', P), icono())
// iOS y Android recortan las esquinas por su cuenta: esos van a sangre, y la máscara deja aire alrededor.
await Promise.all([png(icono(undefined, undefined, 0, 1.04), 180, 'icono-180.png'), png(icono(), 192, 'icono-192.png'), png(icono(), 512, 'icono-512.png'), png(icono(undefined, undefined, 0, .88), 512, 'icono-mascara-512.png')])
