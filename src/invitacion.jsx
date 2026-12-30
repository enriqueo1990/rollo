// Una invitación: el papel y el paisaje de quien invita, y las respuestas sobre el suelo. Un grupo tiene los suyos por su número.
import { paletaDe } from './lib/aspecto.js'
import { arte, NOMBRES_MOTIVO } from './lib/arte.js'
import { hash } from './lib/azar.js'

export function Paisaje({ de, color, clase }) {
  const n = hash(de ?? '')
  return <svg className={clase} viewBox="0 -30 780 390" preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: arte(NOMBRES_MOTIVO[n % NOMBRES_MOTIVO.length], paletaDe(de, color), n, 780) }} />
}

export function Invitacion({ de, color, cara, titulo, bajo, nota, abrir, grande, forma: Forma = 'div', children }) {
  const p = paletaDe(de, color)
  const quien = <>{cara}<span className="quien-invita"><strong>{titulo}</strong><span>{bajo}</span></span></>
  return (
    <Forma className="invitacion" data-grande={grande || undefined} style={{ '--campo': p.campo, '--tinta': p.tinta, '--hondo': p.hondo }}>
      {abrir ? <button className="cabeza" onClick={abrir}>{quien}</button> : <div className="cabeza">{quien}</div>}
      {nota && <p className="dice">«{nota}»</p>}
      <Paisaje de={de} color={color} clase="paisaje" />
      {children && <div className="suelo">{children}</div>}
    </Forma>
  )
}
