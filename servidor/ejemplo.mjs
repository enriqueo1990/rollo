// Cuentas y mensajes de ejemplo para desarrollar. Solo habla con el servidor local.
// Con `npm run api` andando: npm run ejemplo. Entra como "ana", "beto" o "caro" (que espera que ana la acepte), clave "ejemplo-local".
const clave = 'ejemplo-local'
const api = async (accion, datos = {}) => {
  const r = await fetch('http://localhost:5198/', { method: 'POST', body: JSON.stringify({ accion, ...datos }) })
  const salida = await r.json()
  if (!r.ok) throw new Error(salida.error)
  return salida
}

try {
  const ana = (await api('registro', { usuario: 'ana', nombre: 'Ana Ejemplo', clave, edad: true })).token
  const beto = (await api('registro', { usuario: 'beto', nombre: 'Beto Ejemplo', clave, edad: true })).token
  await api('editarPerfil', { token: ana, nombre: 'Ana Ejemplo', bio: 'Leyendo Juan de a poquito.\nMate y Biblia por la mañana.' })
  await api('editarPerfil', { token: beto, nombre: 'Beto Ejemplo', bio: 'Aprendiendo a parar y escuchar.' })
  const refs = ['PSA.23.1', 'JHN.3.16', 'cita:H1', 'ROM.8.28', 'PHP.4.6-7', 'ISA.41.10', 'JHN.8.12', 'PSA.119.105']
  await api('sincronizar', { token: ana, cambios: refs.map((ref, i) => ({ ref, t: Date.now() - i * 1000, si: true })) })
  const { id } = await api('enviar', { token: beto, con: 'ana', ref: 'PSA.23.1', vista: '7.ovejas.4242.rv1909' })
  await api('aceptar', { token: ana, con: 'beto' })
  const caro = (await api('registro', { usuario: 'caro', nombre: 'Caro Ejemplo', clave, edad: true })).token
  await api('enviar', { token: caro, con: 'ana', ref: 'JHN.14.27', vista: '4.mar.77.rv1909' })
  await api('enviar', { token: ana, con: 'beto', texto: 'Justo lo necesitaba, gracias', responde: id })
  await api('corazon', { token: ana, id, valor: true })
  await api('enviar', { token: beto, con: 'ana', texto: '¿Lo leemos juntos mañana?' })
  console.log('Listo. Entra como ana o como beto; la clave está en este archivo.')
} catch (e) {
  console.log(e.message.includes('en uso') ? 'Las cuentas de ejemplo ya estaban.' : `No se pudo: ${e.message}`)
}
