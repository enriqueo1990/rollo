// Una invitación, sobre el color de quien invita. Un grupo tiene el suyo por su número.
import { paletaDe } from './lib/aspecto.js'
import { arte, NOMBRES_MOTIVO } from './lib/arte.js'
import { hash } from './lib/azar.js'

// El paisaje de cada persona, para el código QR.
export function Paisaje({ de, color, clase }) {
  const n = hash(de ?? '')
  return <svg className={clase} viewBox="0 -30 780 390" preserveAspectRatio="xMidYMax slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: arte(NOMBRES_MOTIVO[n % NOMBRES_MOTIVO.length], paletaDe(de, color), n, 780) }} />
}

export function Invitacion({ de, color, cara, titulo, bajo, nota, gente, nueva, abrir, grande, forma: Forma = 'div', children }) {
  const p = paletaDe(de, color)
  const quien = <><span className="cara-invita">{cara}{nueva && <i aria-hidden="true" />}</span><span className="quien-invita">{nueva && <span className="solo-lector">Nueva:</span>}<strong>{titulo}</strong><span>{bajo}</span></span></>
  return (
    <Forma className="convite" data-grande={grande || undefined} style={{ '--campo': p.campo, '--tinta': p.tinta }}>
      {abrir ? <button className="cabeza" onClick={abrir}>{quien}</button> : <div className="cabeza">{quien}</div>}
      {nota && <p className="dice">«{nota}»</p>}
      {gente && <p className="gente">{gente}</p>}
      {children && <div className="responde">{children}</div>}
    </Forma>
  )
}
