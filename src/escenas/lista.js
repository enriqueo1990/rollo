// Las historias que ya tienen su escena. Cada una se baja aparte, recién cuando hace falta.
// color: su lugar en PALETAS, el mismo en todas sus tarjetas. Da la tinta del texto y el suelo, que se une con el menú.
export const ESCENAS = {
  belen: { color: 4, bajar: () => import('./belen.js') },
  tormenta: { color: 0, bajar: () => import('./tormenta.js') },
  zaqueo: { color: 3, bajar: () => import('./zaqueo.js') },
  bartimeo: { color: 6, bajar: () => import('./bartimeo.js') },
  pedro: { color: 4, bajar: () => import('./pedro.js') },
  manto: { color: 9, bajar: () => import('./manto.js') },
  magdalena: { color: 3, bajar: () => import('./magdalena.js') },
  prodigo: { color: 5, bajar: () => import('./prodigo.js') },
  samaritano: { color: 2, bajar: () => import('./samaritano.js') },
  goliat: { color: 2, bajar: () => import('./goliat.js') },
  leones: { color: 7, bajar: () => import('./leones.js') },
  jose: { color: 1, bajar: () => import('./jose.js') },
  elias: { color: 5, bajar: () => import('./elias.js') },
  marrojo: { color: 8, bajar: () => import('./marrojo.js') },
}

const listas = new Map()
export const escenaLista = (id) => listas.get(id)
// Si no llega (sin conexión, por ejemplo), la historia se lee igual, con su paisaje de siempre.
export const traerEscena = async (id) => {
  if (!listas.has(id)) listas.set(id, await ESCENAS[id].bajar())
  return listas.get(id)
}

// Lo que cada tarjeta de la historia lleva para saber en qué parte de la escena está.
export const conEscena = (id, parte) => (ESCENAS[id] ? { escena: id, parte, color: ESCENAS[id].color } : {})

// La música empieza al abrir la historia; si salió sola en Para ti, recién cuando la persona la empieza.
export const conMusica = (u) => !!u?.escena && (u.tipo !== 'historia' || !!u.sola)
