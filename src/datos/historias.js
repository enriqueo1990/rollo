// Historias de la Biblia para Para ti: una escena en pocas tarjetas, siempre con el texto bíblico.
// Lo único nuestro es el título y una línea que ubica. motivo: el paisaje de todas sus tarjetas.
// fecha: solo sale en esa temporada (datos/fechas.js) y entonces va primero.
const h = (id, titulo, motivo, intro, partes, fecha) => ({ id, titulo, motivo, intro, partes: partes.split(' '), ...(fecha && { fecha }) })

export const HISTORIAS = [
  h('prodigo', 'El hijo que volvió', 'colinas', 'Jesús cuenta la historia de un padre y sus dos hijos.', 'LUK.15.11-13 LUK.15.14-16 LUK.15.17-19 LUK.15.20 LUK.15.21-22 LUK.15.23-24'),
  h('goliat', 'David y Goliat', 'montes', 'El gigante Goliat desafía al ejército de Israel, y nadie se anima a pelear con él.', '1SA.17.32-33 1SA.17.37 1SA.17.38-39 1SA.17.40 1SA.17.45 1SA.17.47 1SA.17.48-49'),
  h('tormenta', 'La tormenta en el lago', 'mar', 'Jesús y sus discípulos cruzan el lago de noche.', 'MRK.4.35-36 MRK.4.37-38 MRK.4.39 MRK.4.40-41'),
  h('zaqueo', 'Zaqueo en el árbol', 'ciudad', 'Un hombre rico, al que nadie quería, tiene ganas de ver a Jesús.', 'LUK.19.1-3 LUK.19.4 LUK.19.5-6 LUK.19.7 LUK.19.8 LUK.19.9-10'),
  h('samaritano', 'El buen samaritano', 'camino', 'Un maestro de la ley quiere saber a quién tiene que amar.', 'LUK.10.29-30 LUK.10.31-32 LUK.10.33-34 LUK.10.35 LUK.10.36-37'),
  h('leones', 'Daniel y los leones', 'estrellas', 'Un decreto prohíbe orar a Dios durante treinta días.', 'DAN.6.10 DAN.6.16 DAN.6.17-18 DAN.6.19-20 DAN.6.21-22 DAN.6.23'),
  h('bartimeo', 'El ciego que gritó', 'camino', 'Un hombre pide limosna al costado del camino.', 'MRK.10.46-47 MRK.10.48 MRK.10.49-50 MRK.10.51-52'),
  h('marrojo', 'El mar se abre', 'mar', 'Israel acaba de salir de Egipto. Adelante está el mar; atrás viene el faraón.', 'EXO.14.10 EXO.14.11-12 EXO.14.13-14 EXO.14.21-22 EXO.14.27-28 EXO.14.29-31'),
  h('pedro', 'Pedro sobre el agua', 'mar', 'Los discípulos están solos en la barca, de noche y con viento en contra.', 'MAT.14.23-24 MAT.14.25-27 MAT.14.28-29 MAT.14.30 MAT.14.31-33'),
  h('manto', 'La mujer que tocó el manto', 'ciudad', 'Lleva doce años enferma, y se abre paso entre la multitud.', 'MRK.5.25-26 MRK.5.27-29 MRK.5.30-31 MRK.5.32-33 MRK.5.34'),
  h('jose', 'José y sus hermanos', 'trigo', 'Sus hermanos lo vendieron como esclavo. Años después llegan a pedir comida, y no lo reconocen.', 'GEN.45.1-2 GEN.45.3 GEN.45.4-5 GEN.45.7 GEN.45.14-15'),
  h('elias', 'Elías no puede más', 'montes', 'El profeta huye porque la reina quiere matarlo.', '1KI.19.3-4 1KI.19.5-6 1KI.19.7-8 1KI.19.9 1KI.19.11 1KI.19.12-13'),
  h('magdalena', 'María frente al sepulcro', 'colinas', 'Es domingo, muy temprano. Pedro y Juan ya se fueron.', 'JHN.20.11-12 JHN.20.13 JHN.20.14-15 JHN.20.16 JHN.20.17-18'),
  h('belen', 'La noche en Belén', 'estrellas', 'El emperador ordena un censo, y cada uno va a anotarse a su ciudad.', 'LUK.2.4-5 LUK.2.6-7 LUK.2.8-9 LUK.2.10-12 LUK.2.13-14 LUK.2.15-16 LUK.2.20', 'navidad'),
]

export const HISTORIA = Object.fromEntries(HISTORIAS.map((x) => [x.id, x]))

// Una historia entera viaja por enlaces y mensajes como «historia:goliat». Lo que llega de afuera puede venir dañado.
export const refHistoria = (id) => `historia:${id}`
export const historiaDe = (ref) => {
  const id = typeof ref === 'string' && ref.startsWith('historia:') ? ref.slice(9) : ''
  return Object.hasOwn(HISTORIA, id) ? HISTORIA[id] : null
}

// La que sigue a esta entre las que faltan leer; si ya leyó todas, la siguiente de la lista.
export function otraHistoria(id, leidas) {
  const i = HISTORIAS.findIndex((x) => x.id === id)
  const resto = [...HISTORIAS.slice(i + 1), ...HISTORIAS.slice(0, i)]
  return (resto.find((x) => !leidas[x.id]) ?? resto[0]).id
}
