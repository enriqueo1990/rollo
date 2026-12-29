// Los diez caminos del juego: un pasaje cada uno, todos sobre el pastor, el camino y la casa. Cada tramo es un versículo.
// paisaje y meta: los dibuja lib/juego-dibujo.js. v: velocidad. cosas: lo que estorba (COSAS, en lib/juego.js); la primera
// es siempre la que abre el tramo. corderos: cuántos siguen a Rulo desde ahí. pista: [con el dedo, con teclado].
// muestra: el tramo que se ve al elegir el camino (si no, el primero).
// El id se guarda en el dispositivo con el avance de cada persona: no se cambia.
const SALTAR = ['Toca para saltar', 'Salta con la barra espaciadora']
const DOBLE = ['Toca otra vez en el aire y salta más alto', 'Otra vez en el aire, y salta más alto']
const RODAR = ['Bajo las ramas se pasa rodando', 'Rueda bajo las ramas con la flecha abajo']

export const NIVELES = [
  { id: 'pastor', nombre: 'El Señor es mi pastor', cita: 'Salmo 23', meta: 'casa', tramos: [
    { ref: 'PSA.23.1', paisaje: 'pasto', v: 245, cosas: ['piedra', 'zarza', 'piedra'], pista: SALTAR },
    { ref: 'PSA.23.2', paisaje: 'aguas', v: 262, cosas: ['arroyo', 'piedra', 'arroyo', 'tronco'], cayado: true, pista: DOBLE },
    { ref: 'PSA.23.3', paisaje: 'sendas', v: 280, cosas: ['rama', 'zarza', 'rama', 'tronco', 'piedra'], pista: RODAR },
    { ref: 'PSA.23.4', paisaje: 'valle', v: 296, cosas: ['roca', 'lobo', 'grieta', 'ave', 'roca'], cayado: true },
    { ref: 'PSA.23.5', paisaje: 'mesa', v: 312, cosas: ['cantaro', 'rama', 'cantaro', 'zarza'] },
    // «El bien y la misericordia me seguirán»: dos corderos.
    { ref: 'PSA.23.6', paisaje: 'casa', v: 322, cosas: ['cerca', 'cerca', 'piedra', 'arroyo'], corderos: 2 },
  ] },
  { id: 'perdida', nombre: 'La oveja perdida', cita: 'Lucas 15:4-6', meta: 'casa', tramos: [
    { ref: 'LUK.15.4', paisaje: 'desierto', v: 262, cosas: ['zarza', 'grieta', 'piedra', 'zarza', 'roca'], cayado: true },
    { ref: 'LUK.15.5', paisaje: 'sendas', v: 278, cosas: ['tronco', 'rama', 'arroyo'] },
    { ref: 'LUK.15.6', paisaje: 'casa', v: 296, cosas: ['cerca', 'cantaro', 'cerca', 'rama'], corderos: 2 },
  ] },
  { id: 'montes', nombre: 'Hacia los montes', cita: 'Salmo 121', meta: 'ciudad', tramos: [
    { ref: 'PSA.121.1', paisaje: 'montes', v: 258, cosas: ['rodada', 'piedra', 'rodada'], pista: ['Las piedras bajan rodando: salta a tiempo', 'Las piedras bajan rodando: salta a tiempo'] },
    { ref: 'PSA.121.2', paisaje: 'montes', v: 268, cosas: ['roca', 'rodada', 'grieta'] },
    { ref: 'PSA.121.3', paisaje: 'desierto', v: 278, cosas: ['grieta', 'rodada', 'roca', 'grieta'], cayado: true },
    { ref: 'PSA.121.5', paisaje: 'pasto', v: 288, cosas: ['rama', 'rodada', 'tronco'] },
    { ref: 'PSA.121.6', paisaje: 'cumbre', v: 298, cosas: ['rodada', 'ave', 'roca', 'rodada'] },
    { ref: 'PSA.121.8', paisaje: 'montes', v: 306, cosas: ['cerca', 'rodada', 'arroyo'] },
  ] },
  { id: 'mar', nombre: 'Por en medio del mar', cita: 'Éxodo 14:14-22', meta: 'tiendas', muestra: 1, tramos: [
    { ref: 'EXO.14.14', paisaje: 'desierto', v: 268, cosas: ['piedra', 'grieta', 'zarza'] },
    { ref: 'EXO.14.21', paisaje: 'mar', v: 286, cosas: ['ola', 'coral', 'ola', 'arroyo', 'coral'], cayado: true, pista: ['Las olas vienen hacia ti: salta por encima', 'Las olas vienen hacia ti: salta por encima'] },
    { ref: 'EXO.14.22', paisaje: 'mar', v: 306, cosas: ['ola', 'arroyo', 'coral', 'ola'], corderos: 1 },
  ] },
  { id: 'aguilas', nombre: 'Alas como de águilas', cita: 'Isaías 40:28-31', meta: 'casa', planea: true, tramos: [
    { ref: 'ISA.40.28', paisaje: 'cielo', v: 266, cosas: ['abismo', 'roca', 'abismo', 'piedra'], pista: ['Mantén el dedo en el aire y planea', 'Mantén la barra en el aire y planea'] },
    { ref: 'ISA.40.29', paisaje: 'cielo', v: 278, cosas: ['ave', 'abismo', 'roca'], cayado: true },
    { ref: 'ISA.40.30', paisaje: 'cumbre', v: 290, cosas: ['roca', 'grieta', 'abismo', 'ave'] },
    { ref: 'ISA.40.31', paisaje: 'cielo', v: 312, cosas: ['abismo', 'abismo', 'roca', 'ave'] },
  ] },
  // La luz alrededor de Rulo crece con cada frase.
  { id: 'lampara', nombre: 'Lámpara a mis pies', cita: 'Salmos y Juan 8:12', meta: 'casa', luz: true, tramos: [
    { ref: 'PSA.119.105', paisaje: 'noche', v: 250, cosas: ['piedra', 'tronco', 'zarza'], cayado: true, pista: ['Cada rollo da más luz', 'Cada rollo da más luz'] },
    { ref: 'PSA.18.28', paisaje: 'noche', v: 266, cosas: ['roca', 'rama', 'grieta'] },
    { ref: 'PSA.27.1', paisaje: 'noche', v: 282, cosas: ['lobo', 'ave', 'roca', 'lobo'], cayado: true },
    { ref: 'JHN.8.12', paisaje: 'casa', v: 300, cosas: ['cerca', 'cantaro', 'rama', 'arroyo'] },
  ] },
  { id: 'tormenta', nombre: 'La tormenta y el puerto', cita: 'Salmo 107:28-31', meta: 'puerto', tramos: [
    { ref: 'PSA.107.28', paisaje: 'tormenta', v: 296, cosas: ['ola', 'tronco', 'ola', 'arroyo'], cayado: true },
    { ref: 'PSA.107.29', paisaje: 'tormenta', v: 312, cosas: ['ola', 'rama', 'ola', 'ola'] },
    { ref: 'PSA.107.30', paisaje: 'aguas', v: 290, cosas: ['arroyo', 'tronco', 'piedra'] },
    { ref: 'PSA.107.31', paisaje: 'aguas', v: 304, cosas: ['cantaro', 'arroyo', 'cerca'] },
  ] },
  { id: 'puerta', nombre: 'La puerta estrecha', cita: 'Mateo 7:13-25', meta: 'roca', tramos: [
    { ref: 'MAT.7.13', paisaje: 'granate', v: 284, cosas: ['arco', 'piedra', 'arco'], pista: ['La puerta es baja: pasa rodando', 'La puerta es baja: rueda con la flecha abajo'] },
    { ref: 'MAT.7.14', paisaje: 'granate', v: 298, cosas: ['arco', 'zarza', 'arco', 'roca'], cayado: true },
    { ref: 'MAT.7.24', paisaje: 'desierto', v: 308, cosas: ['roca', 'arco', 'grieta'] },
    { ref: 'MAT.7.25', paisaje: 'tormenta', v: 322, cosas: ['arroyo', 'arco', 'ola', 'rama'], cayado: true },
  ] },
  // Uno más lo sigue en cada versículo.
  { id: 'redil', nombre: 'Las ovejas oyen su voz', cita: 'Juan 10:11-28', meta: 'redil', tramos: [
    { ref: 'JHN.10.11', paisaje: 'redil', v: 298, cosas: ['lobo', 'cerca', 'piedra'], corderos: 1 },
    { ref: 'JHN.10.14', paisaje: 'pasto', v: 310, cosas: ['cerca', 'lobo', 'rama', 'zarza'], corderos: 2, cayado: true },
    { ref: 'JHN.10.27', paisaje: 'aguas', v: 322, cosas: ['arroyo', 'lobo', 'tronco'], corderos: 3 },
    { ref: 'JHN.10.28', paisaje: 'redil', v: 334, cosas: ['lobo', 'lobo', 'cerca', 'ave'], corderos: 4, cayado: true },
  ] },
  { id: 'padre', nombre: 'La casa del Padre', cita: 'Juan 14:1-6', meta: 'ciudad', muestra: 3, tramos: [
    { ref: 'JHN.14.1', paisaje: 'valle', v: 308, cosas: ['roca', 'ave', 'grieta', 'lobo'], cayado: true },
    { ref: 'JHN.14.2', paisaje: 'mesa', v: 322, cosas: ['cantaro', 'rama', 'rodada', 'zarza'] },
    { ref: 'JHN.14.3', paisaje: 'sendas', v: 334, cosas: ['arco', 'rodada', 'arroyo', 'tronco'], cayado: true },
    { ref: 'JHN.14.6', paisaje: 'ciudad', v: 346, cosas: ['cerca', 'arco', 'cantaro', 'rama', 'arroyo'], corderos: 3 },
  ] },
]

// Lo que lleva alguien en un camino. Antes había uno solo, el del Salmo 23, y su marca se guardaba suelta.
export const marcaDe = (juego, id) => juego.caminos?.[id] ?? (id === NIVELES[0].id ? { mejor: juego.mejor, llego: juego.llego } : { mejor: 0, llego: 0 })
