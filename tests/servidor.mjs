// Lo que comparten las pruebas del servidor. Van en varios archivos para que corran a la vez: cada uno levanta
// su propio servidor, con su base y sus puertos. Un archivo nuevo se suma a ARCHIVOS.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createDecipheriv, hkdfSync } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { before, after } from 'node:test'

const ARCHIVOS = ['cuentas', 'invitaciones', 'grupos', 'resto', 'iphone']
const cual = ARCHIVOS.indexOf(basename(process.argv[1]).match(/^servidor-(\w+)\.test\.mjs$/)?.[1])
if (cual < 0) throw new Error('Falta en ARCHIVOS: ' + process.argv[1])
export const PUERTO = (Number(process.env.PUERTO_PRUEBAS) || 5297) + cual * 10 // y los tres siguientes
export const dir = mkdtempSync(join(tmpdir(), 'rollo-'))
let php
export const enviados = []
export const brevo = createServer((q, r) => {
  let c = ''
  q.on('data', (d) => { c += d }).on('end', () => { enviados.push({ llave: q.headers['api-key'], ...JSON.parse(c) }); r.writeHead(brevo.falla ? 401 : 201).end('{}') })
})
export const api = async (accion, datos = {}) => {
  const r = await fetch(`http://127.0.0.1:${PUERTO}/`, { method: 'POST', headers: { Origin: 'http://prueba', ...(accion === 'registro' && { 'X-Real-IP': `10.0.0.${Math.floor(Math.random() * 250)}` }) }, body: JSON.stringify({ accion, ...datos }) })
  return { estado: r.status, ...(await r.json()) }
}
export const clave = 'una-clave-de-prueba'
// Se aceptan enviándose un pasaje cada uno.
export const amistar = async (a, usuarioA, b, usuarioB) => {
  assert.ok((await api('enviar', { token: a, con: usuarioB, ref: 'GEN.1.1' })).id)
  assert.ok((await api('enviar', { token: b, con: usuarioA, ref: 'GEN.1.1' })).id)
}
export const alta = async (usuario) => (await api('registro', { usuario, nombre: usuario.toUpperCase(), clave, edad: true })).token

// Hace de Apple o Google: guarda lo que llega. La ruta /baja y el aparato «dede…» responden que el aparato ya no existe.
export const avisos = []
const empuje = createServer((q, r) => {
  const partes = []
  q.on('data', (d) => partes.push(d)).on('end', () => { avisos.push({ url: q.url, h: q.headers, cuerpo: Buffer.concat(partes) }); r.writeHead(q.url === '/baja' || q.url.endsWith('de'.repeat(32)) ? 410 : 201).end() })
})
before(async () => {
  empuje.listen(PUERTO + 2)
  brevo.listen(PUERTO + 1)
  php = spawn('php', ['-S', `127.0.0.1:${PUERTO}`, '-t', 'servidor/publico'], { env: { ...process.env, ROLLO_BD: join(dir, 'bd.sqlite'), ROLLO_ORIGENES: 'http://prueba', ROLLO_BREVO: 'llave', ROLLO_VAPID: join(dir, 'avisos.pem'), ROLLO_AVISOS_PRUEBA: `http://127.0.0.1:${PUERTO + 2}/`, ROLLO_APNS: dir, ROLLO_APNS_PRUEBA: `http://127.0.0.1:${PUERTO + 2}`, ROLLO_BREVO_URL: `http://127.0.0.1:${PUERTO + 1}/` }, stdio: 'ignore' })
  for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${PUERTO}/`); return } catch { await new Promise((r) => setTimeout(r, 100)) } }
})
after(() => { php.kill(); brevo.close(); empuje.close(); rmSync(dir, { recursive: true }) })

// Lo que hace el navegador al recibir un aviso (RFC 8291).
export function descifrar(cuerpo, ecdh, secreto) {
  const sal = cuerpo.subarray(0, 16)
  const suya = cuerpo.subarray(21, 86)
  const ikm = hkdfSync('sha256', ecdh.computeSecret(suya), secreto, Buffer.concat([Buffer.from('WebPush: info\0'), ecdh.getPublicKey(), suya]), 32)
  const d = createDecipheriv('aes-128-gcm', Buffer.from(hkdfSync('sha256', ikm, sal, 'Content-Encoding: aes128gcm\0', 16)), Buffer.from(hkdfSync('sha256', ikm, sal, 'Content-Encoding: nonce\0', 12)))
  d.setAuthTag(cuerpo.subarray(-16))
  const claro = Buffer.concat([d.update(cuerpo.subarray(86, -16)), d.final()])
  assert.equal(claro.at(-1), 2)
  return JSON.parse(claro.subarray(0, -1))
}
export const enLista = async (token) => (await api('chats', { token })).chats.map((c) => [c.usuario, c.estado, c.nuevos])
// Como si hubieran pasado esos días desde que se mandó y se rechazó.
export const pasan = (dias, de) => {
  const bd = new DatabaseSync(join(dir, 'bd.sqlite'))
  bd.prepare('UPDATE invitaciones SET t = t - :s, rechazada = rechazada - :s WHERE de = (SELECT id FROM usuarios WHERE usuario = :de)').run({ s: dias * 86400, de })
  bd.close()
}
export const ve = async (token, con) => { const c = (await api('chats', { token })).chats.find((x) => x.usuario === con); return c ? [c.estado, c.nuevos, c.otraVez] : null }
export const enBase = (f) => { const bd = new DatabaseSync(join(dir, 'bd.sqlite')); try { return f(bd) } finally { bd.close() } }
// Grupos: ana es amiga de todos; entre los demás no se conocen.
export const grupoDe = async (p, otros) => {
  const t = { ana: await alta(`${p}.ana`) }
  for (const u of otros) { t[u] = await alta(`${p}.${u}`); await amistar(t.ana, `${p}.ana`, t[u], `${p}.${u}`) }
  const { id } = await api('crearGrupo', { token: t.ana, nombre: 'Los del jueves', con: otros.map((u) => `${p}.${u}`) })
  const g = (accion, u, datos) => api(accion, { token: t[u], id, ...datos })
  return {
    t, id, g,
    entra: (u) => g('responderGrupo', u, { si: true }),
    dice: (u, texto, x) => g('enviarGrupo', u, { texto, ...x }),
    lee: async (u) => (await g('chatGrupo', u)).mensajes?.map((m) => m.texto),
    lista: async (u) => (await api('chats', { token: t[u] })).grupos.find((x) => x.id === id) ?? null,
    quienes: async (u) => (await g('grupo', u)).personas?.map((x) => [x.usuario.slice(p.length + 1), x.dentro, x.estado]),
  }
}
