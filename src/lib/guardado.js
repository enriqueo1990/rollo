import { useSyncExternalStore } from 'react'
import { VERSIONES } from './biblia.js'
import { crearDisco } from './disco.js'
import { empezarRulo } from '../datos/novedades.js'

const CLAVE = 'rollo'
const INICIAL = {
  version: 'nbv',
  nbv: true, // ya pasó a la versión inicial nueva
  modo: 'revelar', // o 'completo'
  modoLeer: 'completo', // en Leer, un capítulo frase por frase cansa
  letra: 1,
  tema: 'auto', // claro u oscuro según el teléfono; o 'claro', u 'oscuro'
  citas: true, // una cita breve cada cinco pasajes de Para ti
  temas: [],
  temasT: 0, // cuándo los cambió; con eso la cuenta sabe cuál es el cambio más nuevo
  temasAqui: 0, // sube solo al tocarlos aquí: lo que llega de otro dispositivo no reinicia Para ti
  corazones: {}, // ref (o id de cita) → fecha
  vistas: {}, // ref → cómo se veía la tarjeta al guardarla
  notas: {}, // ref → texto
  notasCuenta: false, // la persona pidió guardarlas en su cuenta
  notasN: {}, // ref → número del último cambio que se conoce del servidor
  notasPend: {}, // ref → true: falta subirla
  notasHasta: 0, // último cambio recibido
  quitados: {}, // ref → fecha en que se quitó; hace falta para avisar a los otros dispositivos
  pendientes: {}, // ref → true: falta subirlo a la cuenta
  dueño: null, // la cuenta a la que pertenece lo guardado
  notasDe: {}, // "@usuario" → notas de quien salió de su cuenta; vuelven cuando entra
  capitulos: {}, // "JHN.3" → true
  capPend: null, // los que falta subir a la cuenta; null: todos
  dias: {}, // "2026-12-29" → true: ese día terminó un capítulo
  diasPend: null, // igual que capPend
  festejo: null, // { c, subio, meta }: lo último que se festejó
  sonido: true, // el festejo suena
  musica: true, // las historias de la Biblia llevan música de fondo
  rachas: true, // quiere ver su racha y el festejo
  rachaVista: false, // ya se le contó qué es y que se puede apagar
  lugar: { libro: 'JHN', cap: 1, ver: 1 },
  lugarT: 0, // cuándo llegó a ese lugar
  leyo: null, // ya leyó de verdad en Leer, no solo se asomó
  asoma: null, // por dónde va Para ti con ese libro; el lugar de Leer no se mueve
  aprendio: false,
  historias: {}, // usuario → t de la última historia que se le vio
  vistos: {}, // ref → último día que salió en Para ti
  preparada: null, // { version, ref }: con qué abre Para ti la próxima vez; su texto ya está bajado
  citasVistas: {}, // id → último día que salió
  aparte: {}, // historias, oraciones y repasos de Para ti: clase o «clase:cuál» → último día que salió
  historiasLeidas: {}, // id de la historia de la Biblia → día en que llegó al final
  animoVisto: null, // último día de «¿Cómo llegas hoy?»
  recuerdoVisto: null, // último día de «Hace un mes guardaste esto»
  planes: {}, // lecturas a solas: id → capítulos leídos
  respuestasVistas: 0, // última respuesta a mi versículo que ya vi
  cuidarNo: 0, // cuándo dijo «Ahora no» a cuidar su cuenta con un correo o un código
  sobreNo: false, // no quiere contar su país, edad o género
  avisosNo: false, // dijo «Ahora no» en una versión anterior, sin fecha
  avisosOfrecidos: {}, // usuario → cuándo se le ofrecieron los avisos (lib/ofrecer.js)
  diaVisto: null, // último pasaje del día que se mostró
  ecoVisto: null, // { clave, n }: cuántas respuestas al pasaje de hoy ya vio
  preguntados: null, // { clave, a }: a quiénes ya les preguntó por el pasaje de hoy
  juntos: null, // { id, libro, cap, nombre }: capítulo de una lectura de a dos que se está leyendo
  lado: false, // ya sabe que deslizar de lado pasa al siguiente pasaje
  instalar: 0, // última vez que se ofreció instalarla
  juego: { mejor: 0, llego: 0, caminos: {} }, // Camino a casa. caminos: id → { mejor, llego }: el más largo sin caer y cuántas veces llegó. Los sueltos son de cuando había uno solo
  invita: null, // { de, ref?, t, codigo?, pase?, vence?, vencio? }: llegó por el enlace de alguien y todavía no conectaron. Con pase, conecta sin esperar
  rulo: null, // { t, desde, visto }: cuándo empezó a contarle novedades, desde cuál y la última que vio
  gestos: false, // ya respondió deslizando o puso un corazón
  stickers: {}, // sticker → { n, t }: cuánto lo usa, para mostrar primero los suyos (lib/usados.js)
}

// Lo que decide qué trae el rollo sigue igual en una pestaña abierta aunque se cambie en otra: si no, perdería el lugar.
const DE_LA_PESTAÑA = ['version', 'citas', 'temasAqui']

// Quien leía en una versión que ya no se ofrece sigue en la inicial.
const conVersion = (e) => (Object.hasOwn(VERSIONES, e.version) ? e : { ...e, version: INICIAL.version })

const oyentes = new Set()
const disco = crearDisco(CLAVE, () => { if (ponerAlDia()) oyentes.forEach((o) => o()) })
const antes = disco.nuevo()
// Antes solo se ofrecía la de 1909: quien ya usaba Rollo pasa una vez a la nueva, y puede volver en Ajustes.
export const pasoANbv = !!antes && !antes.nbv
// comun es lo que comparten las pestañas; estado, lo que ve esta.
let comun = conVersion({ ...INICIAL, ...antes, ...(pasoANbv && { version: 'nbv', nbv: true }) })
if (!comun.rulo) comun = { ...comun, rulo: empezarRulo(!!antes) }
let estado = comun

// Toma lo que haya guardado otra pestaña. Dice si había algo.
function ponerAlDia() {
  const otro = disco.nuevo()
  if (!otro) return false
  comun = conVersion({ ...INICIAL, ...otro, rulo: otro.rulo ?? comun.rulo })
  estado = { ...comun, ...Object.fromEntries(DE_LA_PESTAÑA.map((k) => [k, estado[k]])) }
  return true
}

export function guardar(cambio) {
  ponerAlDia()
  const nuevo = typeof cambio === 'function' ? cambio(estado) : cambio
  comun = conVersion({ ...comun, ...nuevo })
  estado = conVersion({ ...estado, ...nuevo })
  disco.escribir(comun)
  oyentes.forEach((o) => o())
}

export const leer = () => estado
export const useGuardado = () =>
  useSyncExternalStore((o) => { oyentes.add(o); return () => oyentes.delete(o) }, leer)

// Siempre más nuevo que lo anterior, aunque el reloj del dispositivo atrase.
const ahora = (antes) => Math.max(Date.now(), antes + 1)
export const seguirTema = (id) => guardar(({ temas, temasT, temasAqui }) => ({ temas: temas.includes(id) ? temas.filter((t) => t !== id) : [...temas, id], temasT: ahora(temasT), temasAqui: temasAqui + 1 }))
// Volver a ver el mismo versículo no es avanzar.
export const conLugar = ({ lugar: a, lugarT }, b) => (a.libro === b.libro && a.cap === b.cap && a.ver === b.ver ? {} : { lugar: b, lugarT: ahora(lugarT) })

export const conLeido = ({ capitulos, capPend }, c) => (capitulos[c] ? {} : { capitulos: { ...capitulos, [c]: true }, capPend: capPend && { ...capPend, [c]: true } })

export function alternarCorazon(ref, forzar, receta) {
  navigator.storage?.persist?.().catch(() => {}) // que el navegador no borre lo guardado por falta de uso
  guardar(({ corazones, quitados, pendientes, vistas }) => {
    const { [ref]: tenia, ...resto } = corazones
    if (tenia && forzar) return {}
    // Siempre más nuevo que lo anterior, aunque el reloj del dispositivo atrase.
    const t = Math.max(Date.now(), (tenia ?? quitados[ref] ?? 0) + 1)
    const { [ref]: _, ...otros } = quitados
    return {
      corazones: tenia ? resto : { ...corazones, [ref]: t },
      quitados: tenia ? { ...quitados, [ref]: t } : otros,
      pendientes: { ...pendientes, [ref]: true },
      vistas: !tenia && receta ? { ...vistas, [ref]: receta } : vistas,
    }
  })
}

// La tarjeta que alguien armó queda guardada tal como la dejó.
export function guardarTarjeta(ref, receta) {
  alternarCorazon(ref, true, receta)
  guardar(({ vistas }) => ({ vistas: { ...vistas, [ref]: receta } }))
}

// "desdeN" es la versión que se estaba viendo al empezar a escribir: si llegó otra mientras tanto, se juntan.
export function guardarNota(ref, texto, desdeN) {
  guardar(({ notas: { [ref]: _, ...resto }, notasCuenta, notasPend, notasN }) => ({
    notas: texto ? { ...resto, [ref]: texto } : resto,
    ...(notasCuenta && { notasPend: { ...notasPend, [ref]: true }, notasN: { ...notasN, [ref]: desdeN ?? 0 } }),
  }))
}

// Empieza o deja de llevar las notas a la cuenta. Las de este dispositivo no se tocan.
export const activarNotas = ({ notas }, si) => ({
  notasCuenta: si, notasN: {}, notasHasta: 0,
  notasPend: si ? Object.fromEntries(Object.keys(notas).map((r) => [r, true])) : {},
})

// Cambia de quién es lo que se ve en este dispositivo (null: nadie). Lo escrito sin cuenta
// pasa a la primera que entra; lo de otra persona se aparta y nunca se mezcla.
export function cambiarDueño({ dueño, temasAqui = 0, corazones, notas, notasDe, vistas, planes, notasCuenta, notasPend }, nuevo) {
  const apartadas = { ...notasDe }
  // Si ya están todas en la cuenta, no hace falta dejarlas aquí.
  if (dueño && !(notasCuenta && !Object.keys(notasPend).length)) apartadas[`@${dueño}`] = notas
  let mias = dueño ? {} : notas
  if (nuevo) {
    const { [`@${nuevo}`]: suyas = {} } = apartadas
    delete apartadas[`@${nuevo}`]
    mias = { ...mias }
    for (const [ref, nota] of Object.entries(suyas)) mias[ref] = mias[ref] && mias[ref] !== nota ? `${nota}\n\n${mias[ref]}` : nota
  }
  const guardados = dueño ? {} : corazones
  return {
    // Lo elegido sin cuenta acompaña a quien entra, si en su cuenta no hay nada. Lo de otra persona no pasa.
    temasT: 0, lugarT: 0, capPend: null, diasPend: null, festejo: null, ...(dueño && { dias: {}, capitulos: {}, temas: [], temasAqui: temasAqui + 1, lugar: INICIAL.lugar, leyo: null, asoma: null, stickers: {} }),
    vistas: dueño ? {} : vistas, planes: dueño ? {} : planes, respuestasVistas: 0, historias: {}, ...activarNotas({ notas: {} }, false),
    dueño: nuevo, notas: mias, notasDe: apartadas, corazones: guardados, quitados: {},
    pendientes: Object.fromEntries(Object.keys(guardados).map((r) => [r, true])),
  }
}

export const vioHistoria = (usuario, t) => { if (!(leer().historias[usuario] >= t)) guardar((e) => ({ historias: { ...e.historias, [usuario]: t } })) }
