// Los stickers de Rulo. Viajan como un mensaje común con un código: una app vieja muestra el código y no se rompe.
// El gesto es el de src/rulo-vivo.jsx. El servidor reconoce el mismo código para no mostrarlo en el aviso.
export const STICKERS = [
  ['saluda', 'Hola'], ['abraza', 'Te quiero'], ['ora', 'Estoy orando'], ['gracias', '¡Gracias, Señor!'], ['animo', '¡Ánimo!'], ['amen', 'Amén'], ['celebra', '¡Bien!'],
  ['salta', '¡Sí!'], ['lee', 'Leyendo'], ['guina', 'Guiño'], ['picara', 'Pícara'], ['triste', 'Triste'], ['enojada', 'Enojada'], ['duerme', 'Buenas noches'],
]
const NOMBRE = Object.fromEntries(STICKERS)
export const codigoDe = (gesto) => `:rulo-${gesto}:`
// El gesto de un mensaje que es solo un sticker, o null.
export const stickerDe = (texto) => { const g = /^:rulo-([a-z]+):$/.exec(texto ?? '')?.[1]; return g && NOMBRE[g] ? g : null }
export const nombreDe = (gesto) => NOMBRE[gesto]
