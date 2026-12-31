// La gente de las escenas: personas articuladas, sin rasgos en la cara, con su ropa, sus posturas y sus gestos.
import { azar } from '../lib/azar.js'
import { valor } from '../lib/escenario.js'
import { aplanar, disco, mezcla, ovalo, parte, pieza, raya, tenir } from './papel.js'

// ── Personas. Miden 130 de los pies a la cabeza y miran a la derecha; (0, 0) son los pies.
// Los brazos cuelgan en 0: girar en negativo los sube hacia adelante, −90 al frente y −180 arriba.
const CADERA = -50
const HOMBRO = -48 // desde la cadera
export const CODO = 23

const PIERNA = (piel, suela) => pieza('M-7 -5Q-8.5 20 -5 41L-6 47H12Q13 41.5 4.5 40.5Q7.5 18 7.5 -5Z', piel, 1.6) + raya('M-6 48.5H12.5', suela, 3) + raya('M-5 38L5 41', suela, 1.8)
const FAJA = (faja) => pieza('M-17.5 -9Q0 -3 16.5 -9L17 -2Q0 4 -17.5 -2Z', faja, 1.2)
const CABO = (faja) => pieza('M6 -2L4 17L10 18L12 -3Z', faja, 1.2)
// La corta es de una pieza. La larga va en dos: el torso se inclina y la falda queda a plomo.
const CORTA = (c, faja) => pieza('M-13 -52Q-19 -26 -17 -6Q-20 10 -21 20Q0 27 21 20Q19 8 16 -6Q18 -28 13 -52Q0 -60 -13 -52Z', c) + raya('M-7 2Q-10 12 -10 19M4 3Q7 12 7 20', '#000', 1.8, 0.14) + FAJA(faja) + CABO(faja)
const TORSO = (c, faja, cabo) => pieza('M-13 -52Q-19 -26 -17.5 -5Q0 3 16.5 -5Q18 -28 13 -52Q0 -60 -13 -52Z', c) + FAJA(faja) + (cabo ? CABO(faja) : '')
const BRAZO = (c) => pieza('M-7.5 -2Q-10 13 -7.5 26Q0 29 7 26Q9.5 12 7 -3Q0 -10 -7.5 -2Z', c, 1.8)
const ANTEBRAZO = (piel) => pieza('M-4.6 -3L-3.6 17Q-6.5 26 0 27Q6.5 27 4.4 17L4.8 -3Q0 -7 -4.6 -3Z', piel, 1.6)
const CABEZA = ({ piel, pelo, barba, rulos, melena }) =>
  pieza('M-5 6V-10H6V6Q0 10 -5 6Z', mezcla(piel, '#000000', 0.16), 0) +
  pieza('M-10 -20Q-10 -34 2 -34Q12 -34 13 -23L16.5 -16Q16 -14 13 -14Q13 -4 4 -4Q-10 -4 -10 -20Z', piel, 1.6) +
  (rulos
    ? [[-9, -14, 5.5], [-12, -21, 6.5], [-10, -29, 7], [-3, -35, 7.5], [5, -36, 6.5], [11, -32, 5]].map(([x, y, r]) => disco(x, y, r, pelo)).join('') + disco(-3, -28, 8, pelo)
    : melena // hasta los hombros
      ? pieza('M13 -28Q12 -39.500 0 -39.500Q-15 -38.500 -15.500 -21Q-15 -12 -18 -5Q-20 2 -15 7Q-8 9.500 -4 5Q-1 0 -4 -6Q-7 -12 -4.500 -18Q-1 -26 13 -28Z', pelo, 1.4) + raya('M-3 -34Q-11 -28 -11 -17Q-11 -8 -14 1M-6 -21Q-9 -12 -8 -4Q-7 1 -9 5', mezcla(pelo, '#ffffff', 0.2), 1.6, 0.7)
      : pieza('M13 -26Q14 -39 0 -39Q-15 -38 -14 -20Q-14 -8 -9 -3Q-3 -6 -4 -16Q-2 -26 13 -26Z', pelo, 0)) +
  (barba ? pieza('M-6 -14Q-4 -8 3 -11Q9 -14 14.5 -11Q15 4 5 9Q-6 6 -6 -14Z', barba, 1) : '')

// Lo que cubre la cabeza. `c` es la tela y `cinta`, lo que la ajusta.
export const TOCADO = {
  // Pañuelo de los hombres del campo, sujeto con un cordón.
  paño: ({ c, cinta = '#5a2a10' }) => pieza('M13 -28Q14 -42 0 -42Q-17 -41 -17 -20Q-18 -4 -23 7Q-11 14 -3 7Q-7 -4 -5 -16Q-2 -27 13 -28Z', c, 1.6) + raya('M-12 -22Q-14 -8 -17 5M-8 -24Q-9 -8 -9 6', '#000', 1.5, 0.12) + raya('M-16 -27Q-2 -34 13.5 -30', cinta, 3.4),
  velo: ({ c, cinta, pelo = '#3a1a08' }) => raya('M12 -30Q0 -28 -3 -15', pelo, 4) + pieza('M13 -31Q12 -43 -1 -42Q-18 -41 -18 -20Q-19 2 -26 26Q-10 34 9 24Q12 12 4 1Q-5 -5 -4 -16Q-2 -29 13 -31Z', c, 1.8) + raya('M-12 -24Q-13 4 -18 24M-7 -10Q-4 8 -6 27', '#000', 1.6, 0.12) + (cinta ? raya('M13 -31.500Q-2 -29.500 -4 -16Q-5 -5 4 1Q11 10 9 23', cinta, 2) : ''),
  turbante: ({ c, cinta = c }) => pieza('M-17 -23Q-22 -43 0 -46Q21 -44 16 -27Q0 -20 -17 -23Z', c, 1.6) + raya('M-17 -30Q2 -27 14 -41M-14 -38Q0 -34 6 -45M-15 -24Q4 -22 17 -33', '#000', 1.6, 0.14) + disco(12, -34, 3, cinta),
  // El de los gobernantes de Egipto.
  nemes: ({ c, cinta = '#e0a848' }) => pieza('M14 -28Q13 -43 -1 -42Q-18 -41 -18 -20L-23 8H-3L-5 -14Q-2 -28 14 -28Z', c, 1.6) + raya('M-16 -22L-4 -18M-18 -13L-5 -10M-20 -4L-4 -2M-22 4L-3 4', cinta, 2.4) + raya('M-14 -33Q0 -36 14 -29', cinta, 3.4) + disco(14, -32, 2.6, cinta),
}

// La túnica cuando no está de pie. Cada postura baja la cadera lo que hace falta para que toque el suelo.
const BAJA = { pie: 0, rodillas: 23, sentado: 23, suelo: 38 }
const FALDA = {
  corta: 'M-17 -10Q-20 8 -21 20Q0 27 21 20Q19 6 16 -10Q0 -15 -17 -10Z',
  pie: 'M-17 -10Q-20 22 -23 44Q0 51 23 44Q19 17 16 -10Q0 -15 -17 -10Z',
  rodillas: 'M-17 -10Q-20 8 -31 14Q-42 18 -41 27H19Q22 10 16 -10Q0 -15 -17 -10Z',
  sentado: 'M-17 -10Q-24 8 -15 14H10L14 21Q24 25 35 20Q39 2 31 -7Q24 -12 15 -10Q0 -15 -17 -10Z',
  suelo: 'M-17 -10Q-26 4 -22 12H48Q52 6 45 2Q36 -22 25 -22Q17 -20 14 -12Q0 -15 -17 -10Z',
}
const PLIEGUES = { corta: 'M-7 2Q-10 12 -10 19M4 3Q7 12 7 20', pie: 'M-7 2Q-10 26 -10 43M4 3Q7 26 7 44', rodillas: 'M-4 3Q-8 14 -16 25M6 3Q7 15 3 26', sentado: 'M-4 6Q8 2 22 4M27 2Q24 10 25 21', suelo: 'M-8 6Q8 8 22 -10M28 -12Q34 0 36 11' }
const PIES = (piel, cual) => ({
  pie: () => '',
  rodillas: () => pieza('M-38 18Q-48 16 -49 27H-34Z', piel, 0) + raya('M-50 28H-36', '#3d1c06', 3),
  sentado: () => pieza('M18 17H28V22L36 24V27H17Z', piel, 1) + raya('M17 28H36', '#3d1c06', 3),
  suelo: () => pieza('M44 4L56 3Q61 4 60 12H46Z', piel, 1) + raya('M47 12.500H58Q60.500 12.500 60 2', '#3d1c06', 3),
})[cual]()

// El manto: la caída por detrás y el paño cruzado adelante, con sus rayas.
const CAIDA = (c) => pieza('M-13 -55Q-30 -30 -31 40Q-16 48 -2 42L4 -54Z', mezcla(c, '#000000', 0.16), 2.4) + raya('M-22 -10Q-25 16 -25 41M-14 -20Q-15 12 -15 44', '#000', 1.6, 0.12)
const CRUZADO = (c, orla) => pieza('M-14 -53Q-21 -30 -20 -2Q-12 6 -3 2Q-4 -26 9 -57Q-4 -61 -14 -53Z', c, 1.6) + raya('M-3.500 1Q-4 -26 8.500 -56', orla ?? mezcla(c, '#ffffff', 0.4), 2.2)

// ── Persona. Mide 130 y mira a la derecha.
// postura: 'pie', 'rodillas', 'sentado' (sobre algo de 26 de alto) o 'suelo'; o en qué momento toma cada una: [[0, 'pie'], [2.1, 'rodillas']].
// manto y orla: el manto; cubre: { tipo: 'paño' | 'velo' | 'turbante' | 'nemes', c, cinta }; nino: la cabeza, más grande en proporción.
const GRANDE = [-55, -70, 125, 140]
export function persona({ x, y, lado, g, e = 1, o, pose = {}, postura, tunica, faja, manto, orla, cubre, nino, piel = '#a9633a', pelo = '#3a1a08', barba, rulos, melena, larga, detras = [], pecho = [], manoA = [], manoB = [], enCabeza = [], piezas = {}, sombra = 26 }) {
  const { torso = 0, cabeza = 0, brazoA = 6, codoA = -10, brazoB = -8, codoB = -10, piernaA = 0, piernaB = 0, baja = 0 } = pose
  const suela = '#3d1c06'
  const oscura = mezcla(tunica, '#000000', 0.16)
  const brazo = (giro, codo, mano, manga, clave) => ({
    y: HOMBRO, x: clave === 'A' ? -1 : 2, g: giro, caja: [-20, -20, 40, 60], dibujo: piezas.brazo ?? BRAZO(manga),
    hijos: [{ es: 'antebrazo', y: CODO, g: codo, caja: [-20, -20, 40, 60], dibujo: piezas.antebrazo ?? ANTEBRAZO(piel), hijos: mano }],
  })
  // Al cambiar de postura baja o sube la cadera, y a mitad de camino se cambia la túnica.
  const pasos = typeof postura === 'string' ? [[0, postura]] : postura ?? [[0, 'pie']]
  const cadera = [[pasos[0][0], BAJA[pasos[0][1]]], ...pasos.slice(1).flatMap(([t, p], i) => [[t - 0.035, BAJA[pasos[i][1]]], [t + 0.035, BAJA[p]]])]
  const deAlto = pasos.length > 1 || BAJA[pasos[0][1]] ? (t) => valor(baja, t) + valor(cadera, t) : baja
  const cuando = (cual) => (pasos.length < 2 ? {} : { o: [[pasos[0][0] - 1, +(pasos[0][1] === cual)], ...pasos.slice(1).flatMap(([t, p]) => { const hay = +(p === cual), habia = +(pasos[pasos.findIndex((q) => q[0] === t) - 1][1] === cual); return [[t, habia], [t + 1e-6, hay]] })] })
  const usa = (cual) => pasos.some(([, p]) => p === cual)
  const entera = !larga && !postura // túnica corta y siempre de pie: va de una pieza
  const espalda = [
    ...(manto && usa('pie') ? [{ caja: GRANDE, dibujo: CAIDA(manto), ...cuando('pie') }] : []),
    ...detras,
    brazo(brazoB, codoB, manoB, mezcla(tunica, '#000000', 0.26), 'B'),
  ]
  return {
    es: 'persona', pasos, x, y, lado, e, o, hijos: [
      ...(sombra ? [{ caja: [-60, -12, 120, 24], dibujo: ovalo(2, 0, sombra, sombra * 0.16, '#2a0f00', 0.28) }] : []),
      { g, hijos: [{ y: deAlto, hijos: [
        ...(entera ? [] : [{ y: CADERA, g: torso, hijos: espalda }]),
        ...(usa('pie') ? [
          { y: CADERA, x: 3, g: piernaB, caja: [-20, -20, 45, 80], dibujo: piezas.piernaB ?? PIERNA(mezcla(piel, '#000000', 0.2), suela), ...cuando('pie') },
          { y: CADERA, x: -3, g: piernaA, caja: [-20, -20, 45, 80], dibujo: piezas.pierna ?? PIERNA(piel, suela), ...cuando('pie') },
        ] : []),
        ...(entera ? [] : ['pie', 'rodillas', 'sentado', 'suelo'].filter(usa).map((p) => ({ y: CADERA, caja: GRANDE, dibujo: PIES(piel, p) + pieza(p === 'pie' && !larga ? FALDA.corta : FALDA[p], tunica) + raya(PLIEGUES[p === 'pie' && !larga ? 'corta' : p], '#000', 1.8, 0.14), ...cuando(p) }))),
        { y: CADERA, g: torso, hijos: [
          ...(entera ? espalda : []),
          { caja: [-40, -70, 80, 140], dibujo: piezas.torso ?? (entera ? CORTA(tunica, faja) : TORSO(tunica, faja, larga && !postura)) },
          ...(manto ? [{ caja: GRANDE, dibujo: CRUZADO(manto, orla) }] : []),
          ...pecho,
          { es: 'cabeza', y: HOMBRO - 4, x: 1, g: cabeza, ...(nino && { e: 1.28 }), caja: [-50, -80, 100, 100], dibujo: (piezas.cabeza ?? CABEZA({ piel, pelo, barba, rulos, melena })) + (cubre ? TOCADO[cubre.tipo]({ pelo, ...cubre }) : ''), hijos: enCabeza },
          brazo(brazoA, codoA, manoA, oscura, 'A'),
        ] },
      ] }] },
    ],
  }
}

// Gestos que se repiten. Son ángulos quietos: en una escena se mezclan con los propios. A es el brazo de adelante; B, el de atrás.
export const GESTOS = {
  ora: { brazoA: -44, codoA: -84, brazoB: -52, codoB: -74, cabeza: 20 }, // las manos juntas
  clama: { brazoA: -104, codoA: -34, brazoB: -146, codoB: -10, cabeza: -20 }, // las manos en alto
  señala: { brazoB: -94, codoB: -2, brazoA: 6, codoA: -16 },
  llama: { brazoB: -142, codoB: -14, brazoA: 8, codoA: -18, cabeza: -8 },
  pide: { brazoA: -66, codoA: -28, brazoB: -76, codoB: -22, cabeza: -12 },
  recibe: { brazoA: -76, codoA: 4, brazoB: -98, codoB: 2, torso: 5 }, // los brazos abiertos
  abraza: { brazoA: -76, codoA: -6, brazoB: -92, codoB: -4, torso: 7, cabeza: 10 },
  llora: { brazoA: -46, codoA: -122, brazoB: -30, codoB: -60, torso: 10, cabeza: 24 },
  lleva: { brazoA: -34, codoA: -58, brazoB: -44, codoB: -50 }, // algo entre las manos
  rema: { brazoA: -64, codoA: -34, brazoB: -76, codoB: -26, torso: 12 },
  teme: { brazoA: -84, codoA: -46, brazoB: -108, codoB: -34, torso: -14, cabeza: -4 },
  habla: { brazoA: -30, codoA: -72, brazoB: -34, codoB: -52 },
}

// Piernas al caminar: el ángulo sale de cuánto avanzó, así los pies no patinan. `quieta`: el que tienen al parar.
export function marcha(x, zancada = 74, amplitud = 26, quieta = 0) {
  const va = (t) => Math.min(1, Math.abs(valor(x, t + 0.012) - valor(x, t - 0.012)) / 1.6)
  const fase = (t) => Math.sin((valor(x, t) / zancada) * Math.PI * 2)
  return {
    piernaA: (t) => fase(t) * amplitud * va(t) + valor(quieta, t),
    piernaB: (t) => -fase(t) * amplitud * va(t) - valor(quieta, t),
    brinco: (t) => -Math.abs(fase(t)) * 3 * va(t),
    vaiven: (t) => fase(t) * va(t),
  }
}

// ── Ángel: una persona con alas y luz propia. alas: cuánto las abre, en grados.
// Las plumas largas se abren en abanico y las cortas las cubren.
const pluma = (g, largo, c) => `<g transform="rotate(${g})">${pieza(`M-5 0Q-11 ${-largo * 0.6} -7 ${-largo * 0.9}Q0 ${-largo * 1.08} 7 ${-largo * 0.9}Q11 ${-largo * 0.6} 5 0Z`, c, 1.4)}</g>`
const ALA = (c) => [[-98, 50], [-84, 62], [-70, 74], [-56, 84], [-42, 90], [-28, 88]].map(([g, l]) => pluma(g, l, c)).join('') + [[-88, 34], [-70, 42], [-52, 48], [-34, 48]].map(([g, l]) => pluma(g, l, mezcla(c, '#e0b85c', 0.3))).join('') + disco(-3, -4, 10, mezcla(c, '#e0b85c', 0.3))
export function angel({ alas = 0, luz = 1, tunica = '#fffaf0', faja = '#f3c14f', pelo = '#8a4d1c', detras = [], ...resto }) {
  const capa = persona({ tunica, faja, pelo, larga: true, detras: [
    { x: -4, y: -44, g: (t) => 24 + valor(alas, t), caja: [-85, -90, 100, 120], dibujo: ALA('#efdfb4') },
    { x: -8, y: -42, g: (t) => -valor(alas, t), caja: [-85, -90, 100, 120], dibujo: ALA('#fff7df') }, ...detras], ...resto })
  capa.hijos.unshift({ y: -78, o: luz, e: 1, caja: [-130, -130, 260, 260], vive: 'late', dibujo: disco(0, 0, 124, '#ffcf5c', 0.14) + disco(0, 0, 94, '#ffcf5c', 0.24) + disco(0, 0, 66, '#ffe28f', 0.5) })
  return capa
}

// Recién nacido, envuelto en pañales. Acostado, con la cabeza a la derecha; (0, 0) es donde apoya.
export const bebe = (tela = '#fffaf0') => pieza('M-30 -7Q-28 -19 -6 -19Q16 -20 18 -9Q16 1 -8 1Q-28 2 -30 -7Z', tela, 1.6) + raya('M-20 -17Q-15 -8 -20 0M-9 -19Q-4 -9 -9 1M3 -19Q8 -9 3 1', '#c9b48a', 1.8) + disco(23, -11, 9.5, '#b87247') + `<path d="M15 -5Q11 -23 26 -21Q17 -16 20 -2Z" fill="${tela}"/>`

// ── Multitud. Gente distinta en fila, de una sola pieza, para que mover a veinte cueste como mover a uno.
// mira: 1, -1 o 0 (cada uno a su lado); gestos: los que hacen algunos; carga: si llevan bultos; niños: cuántos, de 0 a 1.
export const ROPAS = ['#a8482a', '#3f6f7a', '#c98a2b', '#6d5a8c', '#7d8b3c', '#b06a4a', '#d8b98a', '#8a2f3c', '#4d6b52', '#e2cfa4']
const PELOS = ['#3a1a08', '#4a2410', '#2a1206', '#6b3a18'], PIELES = ['#a9633a', '#96552f', '#b87247', '#8a4b29']
export function vecino(r, { ropas = ROPAS, ...resto } = {}) {
  const uno = (l) => l[Math.floor(r() * l.length)]
  const tunica = uno(ropas), otra = uno(ropas.filter((c) => c !== tunica)), mujer = r() < 0.42
  const cubre = mujer ? { tipo: 'velo', c: otra, cinta: mezcla(otra, '#ffffff', 0.45) } : r() < 0.62 ? { tipo: r() < 0.7 ? 'paño' : 'turbante', c: mezcla(otra, '#fff4cf', 0.55), cinta: tunica } : undefined
  const pelo = !mujer && r() < 0.22 ? '#cfc6b8' : uno(PELOS)
  return { tunica, faja: mezcla(tunica, '#2a0f00', 0.45), piel: uno(PIELES), pelo, barba: mujer || r() < 0.2 ? undefined : pelo, cubre, larga: true, ...(!mujer && r() < 0.45 && { manto: otra }), ...resto }
}
const BULTO = pieza('M-20 0Q-28 -26 -8 -32Q-4 -40 2 -32Q24 -28 20 -2Q0 6 -20 0Z', '#b98a52', 1.6) + raya('M-8 -31Q0 -27 4 -32M-16 -8Q2 -14 14 -28', '#7a4f22', 2)
export function multitud(semilla, n, paso, { mira = 0, gestos = [], carga = false, niños = 0.12, ropas, e = 1, tono } = {}) {
  const r = azar(semilla)
  const filas = []
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * paso + (r() - 0.5) * paso * 0.3, atras = i % 2, chico = r() < niños
    const lado = mira || (r() < 0.5 ? -1 : 1), gesto = gestos.length && r() < 0.6 ? GESTOS[gestos[Math.floor(r() * gestos.length)]] : {}
    const lleva = carga && !chico && r() < 0.6
    const quien = persona({ ...vecino(r, { ...(ropas && { ropas }) }), x, y: (atras ? -9 : 0) + r() * 4, lado, e: (chico ? 0.58 : 0.94 + r() * 0.12), ...(chico && { nino: true, barba: undefined, manto: undefined, larga: false, pelo: '#3a1a08', cubre: undefined }), pose: { cabeza: r() * 14 - 8, piernaA: 8, piernaB: -8, ...gesto, ...(lleva && GESTOS.lleva) }, ...(lleva && { pecho: [{ x: 26, y: -22, e: 0.8, dibujo: BULTO }] }) })
    filas.push([atras, aplanar(quien)])
  }
  const dibujo = parte(filas.sort((a, b) => b[0] - a[0]).map(([, d]) => d).join(''), 0, 0, 0, e)
  const ancho = (n * paso + 110) * e
  return { caja: [-ancho / 2, -190 * e, ancho, 205 * e], dibujo: tono ? tenir(dibujo, ...tono) : dibujo }
}
