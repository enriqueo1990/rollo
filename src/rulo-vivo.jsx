import { useEffect, useState } from 'react'
import { DIBUJO } from './lib/rulo-vivo.js'
import './rulo-vivo.css'

// Rulo de cuerpo entero y con movimiento. Es un adorno: lo que dice va en el texto de al lado.
// gesto: quieta o uno de GESTOS (src/lib/rulo-vivo.js).
const dibujo = { __html: DIBUJO }
export function RuloVivo({ gesto = 'quieta', medida = 150 }) {
  return <svg className={gesto === 'quieta' ? 'rulo-vivo' : `rulo-vivo rv-${gesto}`} viewBox="84 44 232 386" width={medida} height={Math.round(medida * 386 / 232)} aria-hidden="true" dangerouslySetInnerHTML={dibujo} />
}

// Un sticker: Rulo con su cartel, sus rayos o su charco, recortado a un cuadro. Se mueve unos segundos y se queda quieto;
// `siempre` lo deja moviéndose (para elegirlo).
export function Sticker({ gesto, nombre, medida = 132, siempre = false }) {
  const [quieto, setQuieto] = useState(false)
  useEffect(() => { if (siempre) return; const t = setTimeout(() => setQuieto(true), 7000); return () => clearTimeout(t) }, [siempre])
  return <svg className={`rulo-vivo sticker rv-${gesto}${quieto ? ' rv-pausa' : ''}`} viewBox="26 -14 348 452" width={medida} height={Math.round(medida * 452 / 348)} role="img" aria-label={`Sticker de Rulo: ${nombre}`} dangerouslySetInnerHTML={dibujo} />
}
