// Los stickers de Rulo. Viajan como un mensaje común con un código: una app vieja muestra el código y no se rompe.
// Cada uno es un archivo de public/stickers, que arma diseno/stickers/armar.mjs, y tiene su movimiento en src/estilos/sticker.css. El servidor reconoce el mismo código para no mostrarlo en el aviso.
// La lista solo crece por el final: una tarjeta ya enviada apunta a su lugar en ella (src/lib/adornos.js).
export const STICKERS = [
  ['saluda', 'Hola'], ['abraza', 'Te quiero'], ['ora', 'Estoy orando'], ['gracias', '¡Gracias, Señor!'], ['animo', '¡Ánimo!'], ['amen', 'Amén'], ['celebra', '¡Bien!'],
  ['salta', '¡Sí!'], ['lee', 'Leyendo'], ['guina', 'Guiño'], ['picara', 'Pícara'], ['triste', 'Triste'], ['enojada', 'Enojada'], ['duerme', 'Buenas noches'],
  ['moises', 'Moisés'], ['noe', 'Noé'], ['david', 'David'], ['jonas', 'Jonás'], ['daniel', 'Daniel'], ['ester', 'Ester'], ['zaqueo', 'Zaqueo'], ['jose', 'José'], ['lazaro', 'Lázaro'], ['gedeon', 'Gedeón'], ['pedro', 'Pedro'],
  ['jaja', 'A carcajadas'], ['cafe', 'Primero café'], ['cumple', 'Cumpleaños'], ['perdon', 'Perdón'], ['asombro', 'Asombro'], ['pena', 'Qué vergüenza'], ['visto', 'En visto'], ['bendice', 'Bendición'],
]
const NOMBRE = new Map(STICKERS)
export const codigoDe = (gesto) => `:rulo-${gesto}:`
// El gesto de un mensaje que es solo un sticker, o null.
export const stickerDe = (texto) => { const g = /^:rulo-([a-z]+):$/.exec(texto ?? '')?.[1]; return NOMBRE.has(g) ? g : null }
export const nombreDe = (gesto) => NOMBRE.get(gesto)
export const archivoDe = (gesto) => `${import.meta.env?.BASE_URL ?? '/'}stickers/${gesto}.svg`
