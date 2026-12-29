// Invitar a jugar viaja como un mensaje común con un código, igual que los stickers: una app vieja muestra el código y no se rompe.
// El servidor reconoce el mismo código para decirlo bien en el aviso.
export const CAMINO = ':juego-camino:'
const NOMBRE = { [CAMINO]: 'Camino a casa' }
// El nombre del juego al que invita un mensaje, o null.
export const juegoDe = (texto) => (Object.hasOwn(NOMBRE, texto ?? '') ? NOMBRE[texto] : null)
