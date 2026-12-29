// Lo que se manda por el chat se ve en el momento y sale por atrás, en orden. Queda anotado en el dispositivo:
// sin conexión espera, y sale solo cuando vuelve, aunque se haya cerrado la app.
const NADA = []
const PREFIJO = 'rollo-salida:'

// Una entrada por mensaje: dos pestañas abiertas no se pisan la lista.
export const crearCaja = (disco) => ({
  poner(s) { try { disco.setItem(PREFIJO + s.clave, JSON.stringify(s)); return true } catch { return false } },
  quitar(clave) { try { disco.removeItem(PREFIJO + clave) } catch { /* bloqueado */ } },
  tiene(clave) { try { return disco.getItem(PREFIJO + clave) !== null } catch { return false } },
  todos() {
    const l = []
    try {
      for (let i = 0; i < disco.length; i++) {
        const k = disco.key(i)
        if (k.startsWith(PREFIJO)) try { l.push(JSON.parse(disco.getItem(k))) } catch { /* dañado */ }
      }
    } catch { /* bloqueado */ }
    return l.sort((a, b) => a.t - b.t)
  },
})

// Un corte o una caída del servidor se arreglan esperando; lo demás tiene que verlo la persona.
const pasajero = (x) => !x.estado || x.estado >= 500 || x.estado === 429

export function crearSalida(pedir, caja, demora = (n) => Math.min(60, 4 * 2 ** n) * 1000) {
  const chats = new Map() // con → [{ clave, texto, a, t, estado: enviando | espera | enviado | fallo, error, anotado, espero }]
  const oyentes = new Set()
  const andando = new Set()
  let usuario = null
  let intentos = 0
  let reloj

  const de = (con) => chats.get(con) ?? NADA
  const poner = (con, lista) => {
    if (lista.length) chats.set(con, lista)
    else chats.delete(con)
    oyentes.forEach((o) => o())
  }
  const cambiar = (con, cuales, cambio) => { if (de(con).some(cuales)) poner(con, de(con).map((s) => (cuales(s) ? { ...s, ...cambio } : s))) }
  const sacar = (con, clave) => { caja?.quitar(clave); poner(con, de(con).filter((s) => s.clave !== clave)) }

  const insistir = () => {
    clearTimeout(reloj)
    for (const con of [...chats.keys()]) {
      cambiar(con, (s) => s.estado === 'espera', { estado: 'enviando' })
      andar(con)
    }
  }
  const andar = async (con) => {
    if (andando.has(con)) return
    andando.add(con)
    let s
    while ((s = de(con).find((x) => x.estado === 'enviando'))) {
      const { clave } = s
      // Otra pestaña ya lo mandó o lo quitó.
      if (s.anotado && !caja.tiene(clave)) { sacar(con, clave); continue }
      try {
        // La clave es la misma en cada intento: si ya había llegado, el servidor no lo repite.
        await pedir('enviar', { con, texto: s.texto, responde: s.a?.id ?? null, clave })
        intentos = 0
        caja?.quitar(clave)
        cambiar(con, (x) => x.clave === clave, { estado: 'enviado' })
      } catch (x) {
        // Los que venían detrás también esperan: si no, llegarían antes que este.
        const espera = pasajero(x)
        cambiar(con, (y) => y.estado === 'enviando', espera ? { estado: 'espera', espero: true } : { estado: 'fallo', error: x.message })
        if (espera) {
          clearTimeout(reloj)
          reloj = setTimeout(insistir, demora(intentos++))
          reloj.unref?.()
        }
      }
    }
    andando.delete(con)
  }

  return {
    de,
    insistir,
    // Lo que se perdería al recargar, o que está justo saliendo.
    pendiente: () => [...chats.values()].some((l) => l.some((s) => s.estado === 'enviando' || (s.estado !== 'enviado' && !s.anotado))),
    oir: (o) => { oyentes.add(o); return () => oyentes.delete(o) },
    mandar(con, { texto, a = null }) {
      const s = { clave: crypto.randomUUID(), texto, a, t: Date.now() / 1000 }
      const anotado = !!usuario && !!caja?.poner({ ...s, con, usuario })
      cambiar(con, (x) => x.estado === 'espera', { estado: 'enviando' }) // los de antes van primero
      poner(con, [...de(con), { ...s, anotado, estado: 'enviando' }])
      return andar(con)
    },
    reintentar(con) {
      cambiar(con, (s) => s.estado === 'fallo', { estado: 'enviando', error: undefined })
      return andar(con)
    },
    quitar: sacar,
    // Ya vinieron del servidor. Devuelve cuáles eran de acá, que no tienen que volver a entrar.
    llegaron(con, nuevos) {
      const claves = new Set(de(con).map((s) => s.clave))
      const mios = nuevos.filter((m) => m.clave && claves.has(m.clave))
      if (mios.length) {
        const ya = new Set(mios.map((m) => m.clave))
        ya.forEach((c) => caja?.quitar(c))
        poner(con, de(con).filter((s) => !ya.has(s.clave)))
      }
      return new Set(mios.map((m) => m.id))
    },
    // Entró esta cuenta: sigue con lo que le había quedado.
    cargar(quien) {
      usuario = quien
      for (const { con, usuario: suyo, ...s } of caja?.todos() ?? []) {
        if (suyo === quien && !de(con).some((x) => x.clave === s.clave)) poner(con, [...de(con), { ...s, anotado: true, estado: 'enviando' }])
      }
      insistir()
    },
    // La sesión terminó. Lo anotado espera a que esa cuenta vuelva, salvo que haya elegido salir.
    vaciar() { clearTimeout(reloj); usuario = null; chats.clear(); oyentes.forEach((o) => o()) },
    olvidar() { caja?.todos().forEach((s) => { if (s.usuario === usuario) caja.quitar(s.clave) }) },
  }
}
