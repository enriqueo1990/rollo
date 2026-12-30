// Cuentas de ejemplo para desarrollar: amigos con historias de hoy, una lectura a medias y un pedido de oración.
// Solo habla con el servidor local. Con `npm run api` andando: npm run ejemplo. Se puede repetir: renueva lo de hoy.
// Entra como "ana", "beto", "lucy" o "caro" (que espera que ana la acepte), clave "ejemplo-local".
import { readFileSync } from 'node:fs'
import { fechaDe, pasajeDelDia } from '../src/lib/dia.js'
import { leerRef } from '../src/lib/ref.js'
import { ideas } from '../src/lib/trozos.js'
const clave = 'ejemplo-local'
const api = async (accion, datos = {}) => {
  const r = await fetch(process.env.ROLLO_API ?? 'http://localhost:5198/', { method: 'POST', body: JSON.stringify({ accion, ...datos }) })
  const salida = await r.json()
  if (!r.ok) throw Object.assign(new Error(salida.error), { estado: r.status })
  return salida
}
const cuenta = async (usuario, nombre, bio) => {
  const { token } = await api('registro', { usuario, nombre, clave, edad: true }).catch((e) => { if (e.estado === 409) return api('entrar', { usuario, clave }); throw e })
  await api('editarPerfil', { token, nombre, bio })
  return token
}
const estados = async (token) => Object.fromEntries((await api('chats', { token })).chats.map((c) => [c.usuario, c.estado]))

try {
  const ana = await cuenta('ana', 'Ana Ejemplo', 'Leyendo Juan de a poquito.\nMate y Biblia por la mañana.')
  const beto = await cuenta('beto', 'Beto Ejemplo', 'Aprendiendo a parar y escuchar.')
  const lucy = await cuenta('lucy', 'Lucy Ejemplo', 'Guitarra, playa y Salmos.')
  const caro = await cuenta('caro', 'Caro Ejemplo', '')
  const tiene = await estados(ana)
  for (const [token, usuario, ref, vista] of [[beto, 'beto', 'PSA.23.1', '7.ovejas.4242.rv1909'], [lucy, 'lucy', 'JHN.8.12', '4.lampara.77.rv1909'], [caro, 'caro']]) {
    if (tiene[usuario]) continue
    await api('invitar', { token, con: 'ana' })
    if (usuario === 'caro') continue
    await api('aceptar', { token: ana, con: usuario })
    await api('enviar', { token, con: 'ana', ref, vista })
  }
  const refs = ['PSA.23.1', 'JHN.3.16', 'cita:H1', 'ROM.8.28', 'PHP.4.6-7', 'ISA.41.10', 'JHN.8.12', 'PSA.119.105']
  await api('sincronizar', { token: ana, cambios: refs.map((ref, i) => ({ ref, t: Date.now() - (30 + i) * 864e5, si: true })) })
  for (const token of [ana, beto, lucy]) await api('ponerHoy', { token, ref: '' }) // para que no se junten al repetirlo
  await api('ponerHoy', { token: beto, ref: 'ISA.41.10', vista: '6.montes.31.vbl' })
  await api('ponerHoy', { token: beto, ref: 'JHN.16.33', vista: '3.mar.12.nbv', frase: 'Para mañana, que rindo' })
  await api('ponerHoy', { token: beto, ref: 'PSA.23.1', vista: '3.ovejas.42.nbv' })
  await api('ponerHoy', { token: lucy, ref: 'PHP.4.6-7', vista: '4.mar.77.vbl' })
  await api('ponerHoy', { token: ana, ref: 'PSA.119.105', vista: '7.lampara.42.rv1909' })
  await api('responderHoy', { token: beto, con: 'ana', texto: '🔥' })
  // Lo que respondieron al pasaje de hoy.
  const pasaje = { dia: fechaDe(), ref: pasajeDelDia() }
  const { libro, cap, desde, hasta } = leerRef(pasaje.ref)
  const frases = ideas(JSON.parse(readFileSync(new URL(`../public/biblia/nbv/${libro}.json`, import.meta.url)))[cap - 1].slice(desde - 1, hasta).filter(Boolean).join(' ')).map((f) => f.replace(/[\s,;:]+$/, ''))
  await api('eco', { token: beto, ...pasaje, marca: frases[0], frase: 'Hoy necesitaba leer esto antes del examen' })
  await api('eco', { token: lucy, ...pasaje, marca: frases.at(-1) })
  const { id } = await api('leerJuntos', { token: ana, con: 'beto', plan: 'rut' })
  await api('avance', { token: beto, id, dia: 0, frase: 'Rut no se va cuando podía irse' })
  await api('enviar', { token: lucy, con: 'ana', texto: 'Mañana rindo el último examen y no doy más', oracion: true })
  console.log('Listo. Entra como ana, beto, lucy o caro; la clave está en este archivo.')
} catch (e) { console.log(`No se pudo: ${e.message}`) }
