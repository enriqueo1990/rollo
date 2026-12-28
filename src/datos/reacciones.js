export const REACCIONES = ['❤️', '🙏', '🙌', '🔥', '😭']
const ANTES = ['🤍'] // ya no se ofrece, pero puede estar en mensajes viejos
export const esReaccion = (t) => REACCIONES.includes(t) || ANTES.includes(t)
export const primerNombre = (n) => n?.trim().split(/\s+/)[0] ?? ''
