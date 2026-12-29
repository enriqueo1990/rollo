import { DIBUJO } from './lib/rulo-vivo.js'
import './rulo-vivo.css'

// Rulo de cuerpo entero y con movimiento. Es un adorno: lo que dice va en el texto de al lado.
// gesto: quieta, saluda, salta, lee, duerme, celebra, triste, enojada, picara o guina.
const dibujo = { __html: DIBUJO }
export function RuloVivo({ gesto = 'quieta', medida = 150 }) {
  return <svg className={gesto === 'quieta' ? 'rulo-vivo' : `rulo-vivo ${gesto}`} viewBox="84 44 232 386" width={medida} height={Math.round(medida * 386 / 232)} aria-hidden="true" dangerouslySetInnerHTML={dibujo} />
}
