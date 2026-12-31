import { useEffect, useState } from 'react'
import { STICKERS, archivoDe } from './datos/stickers.js'
import { misStickers } from './lib/usados.js'

// El dibujo va dentro de la página: como imagen no se le pueden mover las piezas.
const listos = new Map(), pedidos = new Map()
function traer(gesto) {
  if (!pedidos.has(gesto)) {
    pedidos.set(gesto, fetch(archivoDe(gesto)).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`)))).then((svg) => {
      const [, cuadro, html] = /^<svg[^>]* viewBox="([^"]+)"[^>]*>(.*)<\/svg>\s*$/s.exec(svg)
      listos.set(gesto, { cuadro, dibujo: { __html: html } })
    }).catch((e) => { pedidos.delete(gesto); throw e }))
  }
  return pedidos.get(gesto)
}

const gestoDe = ([gesto]) => gesto
// Los stickers para elegir, primero los que más usa. El orden queda fijo mientras están a la vista: nada se corre bajo el dedo.
export function PorUso({ lista = STICKERS, claveDe = gestoDe, children }) {
  const [orden] = useState(() => misStickers(lista, claveDe))
  return orden.map(children)
}

// Un sticker de Rulo. Se mueve unos segundos y se queda quieto; `siempre` lo deja moviéndose (para elegirlo).
// Mientras llega el dibujo, o si no llega, está la imagen: es el mismo archivo.
export function Sticker({ gesto, nombre, medida = 112, siempre = false }) {
  const [, trajo] = useState(0)
  const [quieto, setQuieto] = useState(false)
  const listo = listos.get(gesto)
  useEffect(() => {
    if (listo) return
    let activo = true
    traer(gesto).then(() => activo && trajo((n) => n + 1), () => {})
    return () => { activo = false }
  }, [gesto])
  useEffect(() => { if (siempre) return; const t = setTimeout(() => setQuieto(true), 7000); return () => clearTimeout(t) }, [siempre])
  const dice = `Sticker de Rulo: ${nombre}`
  if (!listo) return <img className="sticker" src={archivoDe(gesto)} width={medida} height={medida} alt={dice} draggable="false" />
  return <svg className="sticker" data-gesto={gesto} data-quieto={quieto || undefined} viewBox={listo.cuadro} width={medida} height={medida} role="img" aria-label={dice} dangerouslySetInnerHTML={listo.dibujo} />
}
