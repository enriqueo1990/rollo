import { refValida } from './ref.js'

// Aplica lo que llegó de la cuenta. Si una cambió aquí mientras viajaba, sigue pendiente con lo que ya se sabía de ella.
export function mezclarNotas({ notas, notasN, notasPend, notasHasta }, enviados, filas) {
  const t = { ...notas }
  const n = { ...notasN }
  const p = { ...notasPend }
  const enviado = Object.fromEntries(enviados.map((c) => [c.ref, c.texto]))
  for (const { ref, texto } of enviados) if ((t[ref] ?? '') === texto) delete p[ref]
  for (const f of filas) {
    notasHasta = Math.max(notasHasta, f.n)
    if (!refValida(f.ref)) continue
    if (p[f.ref]) { if (enviado[f.ref] === f.texto) n[f.ref] = f.n; continue }
    n[f.ref] = f.n
    if (f.texto) t[f.ref] = f.texto; else delete t[f.ref]
  }
  return { notas: t, notasN: n, notasPend: p, notasHasta }
}

// Lo que entra en un pedido: varias cortas o una larga.
export function tandaNotas({ notas, notasN, notasPend }) {
  const tanda = []
  let largo = 0
  for (const ref of Object.keys(notasPend)) {
    const texto = notas[ref] ?? ''
    if (tanda.length && (largo + texto.length > 30000 || tanda.length === 100)) break
    largo += texto.length
    tanda.push({ ref, texto, base: notasN[ref] ?? 0 })
  }
  return tanda
}
