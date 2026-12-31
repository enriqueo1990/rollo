// La música de las historias: qué suena en cada momento. La toca lib/musica.js, sin archivos.
// Todo está escrito en grados de una escala mayor (0 es la casa, 7 la misma una octava arriba), así cada historia
// tiene su tono y pasar de un clima a otro nunca desafina: los climas tristes o tensos usan los acordes menores de la misma escala.

// Un clima: pulsos por compás, pulsos por minuto, un acorde por compás (por su grado) y qué toca cada instrumento.
// cuerda: [nota del acorde (0 a 8, de grave a aguda), en qué pulso, fuerza]. canto: por compás, [grado o null, cuántos pulsos].
// grave: el canto va una octava abajo. bajo y tambor: [en qué pulso, fuerza]. colchon: fuerza del fondo; brillo: cuánto se abre.
export const CLIMAS = {
  calma: {
    pulsos: 3, bpm: 74, acordes: [0, 5, 3, 4, 0, 2, 3, 0], colchon: 0.8, brillo: 0.5,
    cuerda: [[0, 0, 0.9], [2, 0.5, 0.5], [3, 1, 0.6], [4, 1.5, 0.5], [3, 2, 0.5], [2, 2.5, 0.4]], bajo: [[0, 0.7]],
    canto: [[[4, 2], [2, 1]], [[5, 2], [4, 1]], [[3, 1], [5, 1], [7, 1]], [[6, 2], [4, 1]], [[4, 2], [2, 1]], [[6, 1], [4, 2]], [[5, 1], [3, 1], [1, 1]], [[0, 3]]],
  },
  noche: {
    pulsos: 3, bpm: 62, acordes: [0, 3, 0, 4, 0, 3, 4, 0], colchon: 0.7, brillo: 0.3,
    cuerda: [[0, 0, 0.8], [4, 1, 0.45], [5, 2, 0.4]], bajo: [[0, 0.5]],
    canto: [[[2, 2], [4, 1]], [[5, 3]], [[4, 2], [2, 1]], [[1, 3]], [[2, 2], [4, 1]], [[7, 2], [5, 1]], [[4, 1], [3, 1], [1, 1]], [[0, 3]]],
  },
  camino: {
    pulsos: 4, bpm: 92, acordes: [0, 3, 0, 4, 5, 3, 1, 4], colchon: 0.55, brillo: 0.6,
    cuerda: [[0, 0, 0.9], [3, 1, 0.55], [2, 1.5, 0.4], [4, 2, 0.6], [3, 3, 0.5], [2, 3.5, 0.4]], bajo: [[0, 0.8], [2, 0.5]], tambor: [[0, 0.3], [2, 0.18]],
    canto: [[[0, 1], [2, 1], [4, 2]], [[5, 2], [3, 2]], [[4, 2], [2, 2]], [[1, 4]], [[2, 1], [4, 1], [5, 2]], [[7, 2], [5, 2]], [[5, 1], [3, 1], [1, 2]], [[4, 2], [1, 2]]],
  },
  tristeza: {
    pulsos: 4, bpm: 60, acordes: [5, 3, 0, 2, 5, 3, 1, 2], colchon: 0.9, brillo: 0.3,
    cuerda: [[0, 0, 0.7], [2, 1, 0.4], [3, 2, 0.45], [4, 3, 0.35]], bajo: [[0, 0.6]],
    canto: [[[5, 3], [4, 1]], [[3, 2], [5, 2]], [[4, 3], [2, 1]], [[2, 4]], [[7, 3], [6, 1]], [[5, 2], [3, 2]], [[1, 2], [3, 2]], [[2, 4]]],
  },
  tension: {
    pulsos: 4, bpm: 72, acordes: [5, 5, 3, 3, 1, 1, 2, 2], colchon: 1, brillo: 0.25,
    cuerda: [[0, 0, 0.7], [3, 1.5, 0.35], [2, 2.5, 0.35]], bajo: [[0, 0.8], [1, 0.4], [2, 0.6], [3, 0.4]], tambor: [[0, 0.7], [0.5, 0.4], [2, 0.6], [2.5, 0.35]],
  },
  tormenta: {
    pulsos: 3, bpm: 104, acordes: [5, 5, 2, 2, 3, 3, 1, 2], colchon: 1, brillo: 0.45,
    cuerda: [[0, 0, 0.9], [1, 0.5, 0.5], [2, 1, 0.6], [3, 1.5, 0.5], [2, 2, 0.6], [1, 2.5, 0.5]], bajo: [[0, 0.9], [2, 0.5]], tambor: [[0, 0.9], [1, 0.35], [2, 0.55], [2.5, 0.35]],
  },
  asombro: {
    pulsos: 4, bpm: 66, acordes: [3, 0, 4, 5, 3, 0, 4, 0], colchon: 1, brillo: 0.8, grave: true,
    cuerda: [[0, 0, 0.8], [2, 0.5, 0.4], [3, 1, 0.5], [5, 1.5, 0.5], [6, 2, 0.55], [5, 3, 0.4]], bajo: [[0, 0.7]],
    canto: [[[5, 2], [7, 2]], [[9, 4]], [[8, 2], [6, 2]], [[7, 4]], [[5, 2], [7, 2]], [[9, 2], [11, 2]], [[8, 4]], [[7, 4]]],
  },
  alegria: {
    pulsos: 3, bpm: 126, acordes: [0, 0, 3, 3, 4, 4, 0, 0], colchon: 0.5, brillo: 0.8,
    cuerda: [[0, 0, 0.9], [3, 1, 0.6], [4, 1.5, 0.4], [5, 2, 0.6]], bajo: [[0, 0.8]], tambor: [[0, 0.35], [2, 0.15]],
    canto: [[[4, 1], [4, 1], [5, 1]], [[4, 2], [2, 1]], [[3, 1], [5, 1], [7, 1]], [[5, 3]], [[6, 1], [6, 1], [7, 1]], [[8, 2], [6, 1]], [[9, 1], [8, 1], [7, 1]], [[7, 3]]],
  },
  // Casi nada: el fondo y una nota cada tanto. Para lo que se dice en voz baja.
  silencio: { pulsos: 4, bpm: 56, acordes: [0, 3], colchon: 1.2, brillo: 0.4, cuerda: [[3, 0, 0.35], [4, 2, 0.45]], bajo: [[0, 0.35]] },
}

// tono: la nota de casa (número MIDI). paso: más rápido o más lento que el clima. cuerda y voz: con qué suena.
// climas: [desde qué momento de la historia, cuál]. Los tiempos son los de la escena.
export const PARTITURA = {
  prodigo: { tono: 60, voz: 'flauta', cuerda: 'arpa', climas: [[0, 'calma'], [0.6, 'camino'], [0.95, 'alegria'], [1.2, 'tristeza'], [2.5, 'calma'], [3.1, 'camino'], [3.72, 'asombro'], [4.14, 'calma'], [5.08, 'alegria']] },
  goliat: { tono: 57, voz: 'flauta', cuerda: 'arpa', climas: [[0, 'camino'], [1.1, 'tension'], [1.48, 'camino'], [3.2, 'calma'], [4.12, 'tension'], [4.68, 'asombro'], [6.02, 'tormenta'], [6.86, 'silencio'], [7.2, 'alegria']] },
  tormenta: { tono: 62, voz: 'flauta', cuerda: 'arpa', climas: [[0, 'noche'], [1.02, 'tormenta'], [2.68, 'silencio'], [3.06, 'calma'], [3.6, 'asombro']] },
  zaqueo: { tono: 65, voz: 'flauta', cuerda: 'caja', climas: [[0, 'camino'], [1.08, 'alegria'], [2.08, 'calma'], [2.72, 'alegria'], [3.1, 'tension'], [4.08, 'calma'], [5.2, 'asombro'], [6.2, 'alegria']] },
  samaritano: { tono: 58, voz: 'flauta', cuerda: 'arpa', climas: [[0, 'calma'], [0.46, 'camino'], [0.66, 'tension'], [0.94, 'tristeza'], [2.1, 'calma'], [2.86, 'camino'], [4.08, 'calma'], [4.88, 'asombro']] },
  leones: { tono: 59, voz: 'flauta', cuerda: 'arpa', climas: [[0, 'calma'], [1.1, 'tension'], [2.62, 'tristeza'], [3.12, 'tension'], [4.1, 'silencio'], [4.36, 'asombro'], [5.1, 'alegria']] },
  bartimeo: { tono: 62, voz: 'flauta', cuerda: 'caja', climas: [[0, 'camino'], [0.36, 'tristeza'], [2.2, 'calma'], [3.5, 'asombro'], [3.78, 'alegria']] },
  marrojo: { tono: 57, voz: 'flauta', cuerda: 'arpa', climas: [[0, 'tension'], [2.12, 'asombro'], [3.1, 'tormenta'], [3.68, 'asombro'], [4.32, 'tormenta'], [4.74, 'silencio'], [5.08, 'alegria']] },
  pedro: { tono: 60, voz: 'campana', cuerda: 'arpa', climas: [[0, 'noche'], [0.44, 'tormenta'], [1.76, 'calma'], [2.6, 'asombro'], [3.1, 'tormenta'], [4.12, 'calma'], [4.62, 'noche'], [4.86, 'asombro']] },
  manto: { tono: 58, voz: 'flauta', cuerda: 'arpa', climas: [[0, 'camino'], [0.32, 'tristeza'], [1.08, 'camino'], [1.32, 'silencio'], [1.6, 'asombro'], [2.1, 'camino'], [3.4, 'tristeza'], [4.1, 'calma'], [4.68, 'alegria']] },
  jose: { tono: 59, voz: 'flauta', cuerda: 'arpa', climas: [[0, 'tension'], [0.58, 'tristeza'], [1.14, 'asombro'], [1.54, 'silencio'], [2.08, 'calma'], [2.36, 'tristeza'], [2.64, 'calma'], [3.1, 'asombro'], [4.08, 'calma'], [4.8, 'alegria']] },
  elias: { tono: 57, voz: 'flauta', cuerda: 'arpa', climas: [[0, 'tristeza'], [1.04, 'noche'], [1.32, 'asombro'], [1.58, 'calma'], [2.6, 'camino'], [3.1, 'noche'], [4.32, 'tormenta'], [5.3, 'silencio'], [5.6, 'calma']] },
  magdalena: { tono: 60, voz: 'flauta', cuerda: 'arpa', climas: [[0, 'tristeza'], [0.58, 'asombro'], [1.1, 'tristeza'], [2.1, 'calma'], [3.04, 'silencio'], [3.2, 'asombro'], [4.08, 'calma'], [4.76, 'alegria']] },
  belen: { tono: 60, voz: 'campana', cuerda: 'arpa', climas: [[0, 'noche'], [1.42, 'calma'], [2.08, 'noche'], [2.5, 'asombro'], [3.12, 'calma'], [4.06, 'asombro'], [5.2, 'camino'], [5.7, 'noche'], [6.1, 'alegria'], [7.5, 'noche']] },
}
export const climaEn = (id, t) => PARTITURA[id].climas.reduce((c, [desde, cual]) => (t >= desde - 1e-6 ? cual : c), PARTITURA[id].climas[0][1])
