import { DIBUJO } from './lib/rulo-vivo.js'
import './rulo-vivo.css'

// Rulo de cuerpo entero y con movimiento. Es un adorno: lo que dice va en el texto de al lado.
// gesto: quieta o uno de GESTOS (src/lib/rulo-vivo.js). medida: el ancho de Rulo; el cuadro es más ancho, para que entren las patas.
// Safari corta lo que se sale del cuadro, así que los gestos de patas abiertas llevan uno más grande.
const dibujo = { __html: DIBUJO }, JUSTO = [64, 44, 272, 402], AMPLIO = [20, 20, 360, 426], ABIERTOS = ['saluda', 'celebra', 'salta', 'guina', 'gracias']
export function RuloVivo({ gesto = 'quieta', medida = 150 }) {
  const cuadro = ABIERTOS.includes(gesto) ? AMPLIO : JUSTO
  return <svg className={gesto === 'quieta' ? 'rulo-vivo' : `rulo-vivo rv-${gesto}`} viewBox={cuadro.join(' ')} width={Math.round(medida * cuadro[2] / 240)} height={Math.round(medida * cuadro[3] / 240)} aria-hidden="true" dangerouslySetInnerHTML={dibujo} />
}
