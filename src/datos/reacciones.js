export const REACCIONES = ['❤️', '🙏', '🙌', '🔥', '😭']
const ANTES = ['🤍'] // ya no se ofrece, pero puede estar en mensajes viejos
export const esReaccion = (t) => REACCIONES.includes(t) || ANTES.includes(t)
export const primerNombre = (n) => n?.trim().split(/\s+/)[0] ?? ''
// «Caro», «Caro y Beto», «Caro, Beto y 2 más».
export function nombrar(personas) {
  const n = personas.map((p) => primerNombre(p.nombre))
  return n.length < 3 ? n.join(' y ') : n.length === 3 ? `${n[0]}, ${n[1]} y ${n[2]}` : `${n[0]}, ${n[1]} y ${n.length - 2} más`
}
