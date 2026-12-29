import { cabeza } from './lib/oveja.js'

// Rulo, la oveja de la app. Es un adorno: lo que dice va en el texto de al lado.
const dibujos = {}
export function Rulo({ ojos = 'feliz', medida = 72 }) {
  dibujos[ojos] ??= { __html: cabeza({ ojos, rubor: true }) }
  return <svg className="rulo" viewBox="160 225 704 690" width={medida} height={Math.round(medida * 690 / 704)} aria-hidden="true" dangerouslySetInnerHTML={dibujos[ojos]} />
}
