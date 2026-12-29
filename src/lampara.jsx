import { semana } from './lib/racha.js'

// La lámpara de la racha: «Lámpara es a mis pies tu palabra» (Salmo 119:105). Encendida si hay racha.
export function Lampara({ encendida = true, medida = 56 }) {
  return (
    <svg className="lampara" data-encendida={encendida || undefined} viewBox="0 0 64 64" width={medida} height={medida} aria-hidden="true">
      {encendida && <path className="llama" fill="#ffc64a" d="M45 5c5 6 8 10 8 15a8 8 0 0 1-16 0c0-3 2-5 4-8 1 3 2 4 3 4 2-3 2-7 1-11Z" />}
      {encendida && <path className="llama" fill="#fff3c4" d="M45 16c2 2 3 4 3 6a3.5 3.5 0 0 1-7 0c0-2 2-3 4-6Z" />}
      <path fill="currentColor" d="M6 34c0-2 2-3 4-3h30c4 0 6-2 9-4 2-1 5 0 5 3 0 2-2 3-4 5-3 3-5 9-10 13l2 6c1 2 0 4-3 4H17c-3 0-4-2-3-4l2-6C10 45 6 40 6 34Z" />
      <path fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" d="M8 36C1 34 0 44 8 45" />
    </svg>
  )
}

export function Semana({ dias }) {
  return (
    <ol className="semana" aria-label="Tu semana">
      {semana(dias).map((d) => <li key={d.f} data-leyo={d.leyo || undefined} data-hoy={d.hoy || undefined} aria-label={`${d.hoy ? 'Hoy' : d.f}: ${d.leyo ? 'leíste' : 'sin leer'}`}><span aria-hidden="true">{d.letra}</span></li>)}
    </ol>
  )
}

export const textoRacha = (n) => (n === 1 ? '1 día' : `${n} días seguidos`)
