// Lo que se manda por el chat se ve en el momento y sale por atrás, en orden. Vive en memoria: salir del chat no lo corta.
const NADA = []

export function crearSalida(pedir) {
  const chats = new Map() // con → [{ clave, texto, a, tras, estado: enviando | revisando | enviado | fallo, error }]
  const oyentes = new Set()
  const andando = new Set()
  let cuenta = 0

  const de = (con) => chats.get(con) ?? NADA
  const poner = (con, lista) => {
    if (lista.length) chats.set(con, lista)
    else chats.delete(con)
    oyentes.forEach((o) => o())
  }
  const cambiar = (con, cuales, cambio) => { if (de(con).some(cuales)) poner(con, de(con).map((s) => (cuales(s) ? { ...s, ...cambio } : s))) }

  const andar = async (con) => {
    if (andando.has(con)) return
    andando.add(con)
    let s
    while ((s = de(con).find((x) => x.estado === 'enviando'))) {
      const { clave } = s
      try {
        await pedir('enviar', { con, texto: s.texto, responde: s.a?.id ?? null })
        cambiar(con, (x) => x.clave === clave, { estado: 'enviado' })
      } catch (x) {
        // Los que venían detrás también esperan: si no, llegarían antes que este.
        cambiar(con, (y) => y.estado === 'enviando', { estado: 'fallo', error: x.message })
      }
    }
    andando.delete(con)
  }

  return {
    de,
    // Algo que todavía no llegó, o que falló y se puede reintentar: solo está en memoria.
    pendiente: () => [...chats.values()].some((l) => l.some((s) => s.estado !== 'enviado')),
    oir: (o) => { oyentes.add(o); return () => oyentes.delete(o) },
    // tras: el último mensaje que se había visto. Lo que llegue después con este texto es este mismo.
    mandar(con, { texto, a = null, tras }) {
      poner(con, [...de(con), { clave: `s${++cuenta}`, texto, a, tras, estado: 'enviando', t: Date.now() / 1000 }])
      return andar(con)
    },
    // Un corte puede haber perdido solo la respuesta: primero se mira si llegó, para no mandarlo dos veces.
    async reintentar(con, mirar) {
      cambiar(con, (s) => s.estado === 'fallo', { estado: 'revisando', error: undefined })
      await mirar()
      cambiar(con, (s) => s.estado === 'revisando', { estado: 'enviando' })
      return andar(con)
    },
    quitar: (con, clave) => poner(con, de(con).filter((s) => s.clave !== clave)),
    // Ya vinieron del servidor. Devuelve cuáles eran de acá, que no tienen que volver a entrar.
    llegaron(con, nuevos) {
      const mios = new Set()
      let quedan = de(con)
      for (const m of nuevos) {
        const s = m.mio && !m.ref && !m.oracion && quedan.find((x) => x.texto === m.texto && m.id > x.tras)
        if (!s) continue
        mios.add(m.id)
        quedan = quedan.filter((x) => x !== s)
      }
      if (mios.size) poner(con, quedan)
      return mios
    },
    vaciar() { chats.clear(); oyentes.forEach((o) => o()) },
  }
}
