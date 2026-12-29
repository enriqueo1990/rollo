// Lo que cuenta Rulo en Mensajes. Va dentro de la app: no pasa por el servidor ni envía avisos al teléfono.
// Para contar algo nuevo se agrega al final, con el número que sigue y la fecha en que se publica.
// Pocas y solo de cosas que se puedan probar. boton: [lo que dice, la hoja que abre].
export const RULO = ':rulo' // no puede ser el usuario de nadie: no admiten dos puntos
export const NOVEDADES = [
  { id: 1, dia: '2026-12-29', gesto: 'saluda', texto: 'Hola, soy Rulo. Cuando haya algo nuevo en Rollo Biblia, te lo cuento por aquí.' }, // la bienvenida
  { id: 2, dia: '2026-12-29', texto: 'Hice un juego con el Salmo 23. ¿Me ayudas a llegar a casa?', boton: ['Jugar', 'juego'] },
  { id: 3, dia: '2026-12-29', texto: 'El juego creció: ahora son diez caminos, cada uno con su pasaje. ¿Hasta cuál llegas?', boton: ['Jugar', 'juego'] },
]
const ULTIMA = NOVEDADES.at(-1).id

// Quien ya usaba la app se entera de todo; quien recién llega ve la bienvenida y lo que se publique después.
export const empezarRulo = (yaEstaba, ahora = Date.now()) => ({ t: Math.floor(ahora / 1000), desde: yaEstaba ? 1 : ULTIMA, visto: 0 })

// Los mensajes de Rulo para esta persona. Ninguno es anterior a su llegada.
export const deRulo = ({ t, desde }, lista = NOVEDADES) => lista.filter((n) => n.id === 1 || n.id > desde)
  .map((n) => ({ ...n, t: Math.max(t, new Date(`${n.dia}T12:00:00`).getTime() / 1000) }))
export const ruloNuevo = (r, lista) => deRulo(r, lista).at(-1).id > r.visto
