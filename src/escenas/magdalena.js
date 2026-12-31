// María frente al sepulcro, Juan 20:11-18. El huerto al amanecer, los dos ángeles, la voz que la llama por su nombre y la noticia.
import { azar } from '../lib/azar.js'
import { angel } from './gente.js'
import { PISO, actor, deCortes, entre, fija, libro, suelos } from './libro.js'
import { claridad, jesus } from './maestro.js'
import { PAN, canasta, lampara, mesa } from './objetos.js'
import { NUBE, cipres, cueva, olivo, piedraRedonda, rayos } from './paisaje.js'
import { disco, parte, pieza, raya } from './papel.js'

export const hitos = {
  0: [[/inclinó|bajóse/, 0.44], [/dos ángeles/, 0.68]],
  1: [[/lloras/, 0.4], [/llevado/, 0.76]],
  2: [[/decir esto|dicho esto/, 0.15], [/vio/, 0.24], [/sabía/, 0.4], [/hortelano|jardinero|cuida/, 0.68]],
  3: [[/María/, 0.24]],
  4: [[/hermanos/, 0.32], [/Dios de ustedes|a mi Dios/, 0.6], [/Magdalena/, 0.86]],
}
export const ritmo = () => 0.3
export const cambios = deCortes(0.54, 2.06, 4.74)

const MARIA = { tunica: '#b0506a', faja: '#fff0cc', larga: true, piel: '#b87247', cubre: { tipo: 'velo', c: '#f0d9a0', cinta: '#b0506a' } }
const AMIGOS = [
  { tunica: '#e8a23a', faja: '#7a3b12', barba: '#6b3a18', pelo: '#6b3a18', larga: true },
  { tunica: '#3f7a8c', faja: '#fff0cc', rulos: true, larga: true },
  { tunica: '#7a5a9a', faja: '#f3c14f', barba: '#cfc6b8', pelo: '#cfc6b8', larga: true },
  { tunica: '#a8482a', faja: '#fff0cc', barba: '#2a1206', pelo: '#2a1206', larga: true, cubre: { tipo: 'paño', c: '#fff0cc', cinta: '#a8482a' } },
]
const lirios = (semilla, desde, hasta, y, cada) => { const r = azar(semilla); let d = ''; for (let x = desde; x < hasta; x += cada * (0.6 + r() * 0.8)) { const h = 20 + r() * 16, b = y + r() * 12, c = ['#fffaf0', '#f6c4d4', '#ffe08a', '#fffaf0'][Math.floor(r() * 4)]; d += raya(`M${x} ${b}Q${x + 4} ${b - h * 0.5} ${x} ${b - h}M${x} ${b - 4}Q${x - 8} ${b - 12} ${x - 9} ${b - 18}`, '#4d7a34', 2.6) + parte(pieza('M0 3Q-9 -4 -8 -14Q-3 -10 0 -17Q3 -10 8 -14Q9 -4 0 3Z', c, 1) + raya('M0 0V-7', '#e8a23a', 2), x, b - h) } return d }

export function armar(pantalla) {
  const W = pantalla.ancho * 0.75 + 60, suelo = suelos(pantalla)
  const T = -78, tumba = cueva('#b4a88c')
  // ── El huerto
  const ultima = [[4.612, 44], [4.72, -330]]
  const huerto = {
    lejos: [suelo(3, 226, '#9cba78', '#d4e6a8', { alto: 18, cada: 160 })],
    medio: [suelo(4, 256, '#7fa45c', '#bcd888', { alto: 8 }), fija(cipres(0, 0, 0.86) + cipres(32, 4, 0.7), 206, 264), fija(olivo(0, 0, 0.8), 48, 264)],
    suelo: [suelo(5, 284, '#6d8f4c', '#a8c874'), fija(tumba.atras, T, PISO), { x: T, y: PISO - 52, o: [[0, 0.5], [0.4, 0.8], [0.54, 1], [2.06, 0.5], [3, 0.2]], caja: [-60, -60, 120, 120], vive: 'late', dibujo: disco(0, 0, 44, '#fff4c4', 0.3) + disco(0, 0, 26, '#fff4c4', 0.4) }, fija(tumba.frente, T, PISO),
      { x: T - 92, y: PISO - 40, caja: [-60, -60, 120, 120], dibujo: piedraRedonda(52, '#cabd9c') },
      { caja: [-W, 262, W * 2, 60], dibujo: `<path d="M${T - 50} 299Q0 294 ${W} 306V324Q40 312 ${T + 50} 304Z" fill="#e6d8a4" opacity=".8"/>` },
      { x: 128, y: 210, o: [[3.1, 0], [3.26, 0.7], [4, 0.6]], e: [[3.1, 0.3], [3.36, 1.1, 'llega']], g: [[3, 0], [5, 20, 'recta']], caja: [-420, -420, 840, 840], nitidez: 0.5, dibujo: `<defs><radialGradient id="huerto-luz" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="420"><stop offset=".08" stop-color="#fffbe0"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient></defs><g fill="url(#huerto-luz)">${rayos(16, 420)}</g>` },
      { caja: [-W, 262, W * 2, 60], y: [[3.26, 46], [3.48, 0, 'llega']], o: [[3.25, 0], [3.3, 1]], dibujo: lirios(6, 60, W, 298, 30) + lirios(7, -W, -190, 300, 30) },
      jesus({ x: [[2, 250], [2.22, 136, 'llega'], [6, 136]], y: PISO + 2, e: 1.06, lado: -1, o: entre([2.08]), actos: [[2, 'quieto'], [2.3, 'habla'], [2.5, 'quieto'], [3.14, 'pide'], [3.4, 'recibe'], [3.98, 'habla'], [4.24, 'señala'], [4.36, 'llama'], [4.7, 'llama']] }),
      actor(MARIA, { x: [[0, 44], [0.3, 44], [0.44, -4], [2.06, 8], [2.2, 14], [3.3, 14], [3.5, 58], [4.26, 58], [4.31, 44], ...ultima], y: PISO + 6, paso: 46, lado: [[0, -1], [2.1, -1], [2.14, 1], [3.04, 1], [3.08, -1], [3.26, -1], [3.3, 1], [4.61, 1], [4.63, -1]], postura: [[0, 'pie'], [3.56, 'rodillas'], [4.265, 'pie']],
        actos: [[0, 'llora'], [0.2, { torso: 14, cabeza: 28, brazoA: -60, codoA: -118, brazoB: -30, codoB: -70 }], [0.36, { torso: 34, cabeza: 4, brazoA: -60, codoA: -20 }], [2.06, 'llora'], [2.18, { cabeza: 6 }], [2.4, 'llora'], [2.56, 'pide'], [2.76, 'habla'], [2.94, 'pide'], [3.05, 'llora'], [3.27, { cabeza: -8, brazoA: -40, codoA: -110 }], [3.38, 'recibe'], [3.56, 'pide'], [3.74, 'ora'], [4.1, 'pide'], [4.3, 'habla'], [4.4, 'ora'], [4.62, { torso: 12, brazoA: -60, codoA: -60, brazoB: 20 }]] }),
      { caja: [-W, 300, W * 2, 60], y: [[3.27, 60], [3.52, 0, 'llega']], o: [[3.25, 0], [3.3, 1]], dibujo: lirios(12, -W, W, 338, 44) },
    ],
  }

  // ── Adentro del sepulcro
  const piso = PISO + 2
  const asi = (x, lado, d) => angel({ x, y: piso - 4, lado, e: 0.96, postura: 'sentado', sombra: 0, alas: [[0.5, 14], [0.7 + d, -4], [1.2 + d, 6], [1.7 + d, -4], [2.1, 6]], luz: 0.8, pose: { brazoA: d ? [[1.1, -20], [1.24, -64], [1.5, -30]] : [[1.02, -20], [1.14, -70], [1.44, -24]], codoA: -30, brazoB: -16, codoB: -40, cabeza: [[1, 4], [1.2, -8 + d * 60], [1.6, 10]] } })
  const adentro = {
    medio: [{ caja: [-W, 70, W * 2, 240], dibujo: `<path d="M${-W} 116Q${-W * 0.5} 84 -60 96T120 86T${W} 118V310H${-W}Z" fill="#9c9478"/><path d="M${-W} 116Q${-W * 0.5} 84 -60 96T120 86T${W} 118" fill="none" stroke="#c4bc98" stroke-width="5"/>` + raya('M-150 160q20 -10 34 2M-20 140q24 -8 40 4M110 172q18 -10 34 0M-90 210q16 -8 28 2M60 206q14 -8 28 0', '#7f775e', 3.4) }],
    suelo: [suelo(8, 288, '#7f775e', '#b4ac8a', { alto: 2 }), claridad({ x: 34, y: 212, r: 190 }),
      { caja: [-120, 250, 300, 60], dibujo: pieza(`M-72 ${piso - 30}H142V${piso + 4}H-72Z`, '#cfc6a2', 4) + `<path d="M-72 ${piso - 30}H142V${piso - 20}H-72Z" fill="#ece4c4"/>` + pieza(`M-8 ${piso - 30}Q-10 ${piso - 44} 12 ${piso - 43}Q34 ${piso - 48} 58 ${piso - 41}Q74 ${piso - 42} 72 ${piso - 30}Z`, '#fffdf4', 2) + raya(`M4 ${piso - 34}Q20 ${piso - 42} 36 ${piso - 34}M40 ${piso - 34}Q52 ${piso - 40} 64 ${piso - 34}`, '#c9c0a0', 2) },
      asi(-44, 1, 0), asi(114, -1, 0.1),
      actor(MARIA, { x: [[0.54, -190], [0.72, -160, 'llega'], [2, -154]], y: PISO + 12, actos: [[0.5, { torso: 24, cabeza: 6 }], [0.72, 'teme'], [0.94, { torso: 10, cabeza: 12, brazoA: -40, codoA: -110 }], [1.44, 'llora'], [1.62, 'pide'], [1.8, 'recibe'], [1.96, 'llora']] })],
  }

  // ── La noticia
  const salta = (i) => (t) => PISO - 4 + (i % 2) * 8 - (t > 5 ? Math.abs(Math.sin(t * 13 + i)) * 8 : 0)
  const casaD = {
    medio: [{ caja: [-W, 70, W * 2, 240], dibujo: `<path d="M${-W} 96H${W}V300H${-W}Z" fill="#dcc48c"/>` + pieza(`M${-W} 86H${W}V101H${-W}Z`, '#f3e2b4', 3) + raya(`M${-W} 122H${W}`, '#b0506a', 4, 0.5) + pieza('M-178 300V170Q-176 134 -140 132Q-104 134 -102 170V300Z', '#f3e2b4', 2) + '<path d="M-170 300V170Q-168 141 -140 140Q-112 141 -110 170V300Z" fill="#fff6cc"/>' + pieza('M52 204V158Q52 132 78 130Q104 132 104 158V204Z', '#f3e2b4', 2) + '<path d="M59 199V158Q59 138 78 137Q97 138 97 158V199Z" fill="#fff6cc"/>' + raya('M78 137V199', '#a8743a', 3) }],
    suelo: [suelo(9, 286, '#a87a44', '#dcb274', { alto: 1 }), { x: -140, y: 226, o: [[4.7, 0.4], [5, 1]], e: [[4.8, 0.8], [5.4, 1.6]], caja: [-150, -150, 300, 300], vive: 'late', nitidez: 0.6, dibujo: disco(0, 0, 146, '#fffbe0', 0.2) + disco(0, 0, 92, '#fffbe0', 0.26) },
      fija(mesa(110, '#fff0cc'), 84, PISO - 8), fija(canasta([PAN, PAN]), 70, PISO - 60, { e: 0.76 }), lampara({ x: 116, y: PISO - 58, e: 0.7 }),
      ...AMIGOS.map((q, i) => actor(q, { x: [2, 60, 118, 176][i], y: salta(i), lado: -1, actos: [[4.6, i % 2 ? 'llora' : { cabeza: 24 }], [4.84 + i * 0.02, { cabeza: -8, torso: -5, brazoA: -20 }], [4.96 + i * 0.03, ['recibe', 'habla', 'ora', 'pide'][i]], [5.3 + i * 0.04, ['clama', 'recibe', 'clama', 'llama'][i]], [5.7, ['recibe', 'clama', 'ora', 'clama'][i]]] })),
      actor(MARIA, { x: [[4.72, -300], [4.85, -72, 'llega'], [6, -66]], y: PISO + 8, actos: [[4.6, { torso: 14, brazoA: -60, codoA: -60 }], [4.82, 'clama'], [4.96, 'recibe'], [5.2, 'llama'], [5.5, 'recibe'], [5.8, 'clama']] }),
    ],
  }

  return libro(pantalla, {
    cielo: '#cbdc9f', hondo: '#29421a', adorno: null,
    cielos: [{ color: '#c4c8a0', o: [[0, 1], [0.5, 0.6], [2, 0.8], [3.1, 0.6], [3.3, 0]] }, { color: '#f6efb4', o: [[3.12, 0], [3.34, 1], [4.6, 0.9], [5, 1]] }],
    arriba: [
      { x: [[0, 40], [5, 74, 'recta']], y: [[0, 214], [0.54, 200], [2.06, 176], [3.1, 160], [3.5, 116], [5, 96]], o: [[0.5, 1], [0.56, 0], [2.04, 0], [2.1, 1], [4.64, 1], [4.7, 0]], caja: [-90, -90, 180, 180], dibujo: disco(0, 0, 80, '#fff6c0', 0.34) + disco(0, 0, 58, '#fff6c0', 0.44) + disco(0, 0, 38, '#fffbd8') },
      ...[[-120, 60, 0.9], [120, 84, 0.8], [270, 72, 1], [-300, 66, 1]].map(([x, y, e]) => ({ x: [[0, x], [6, x + 60, 'recta']], y, e, o: [[0.5, 1], [0.56, 0], [2.04, 0], [2.1, 1], [4.64, 1], [4.7, 0]], caja: [-60, -34, 125, 56], dibujo: NUBE })),
    ],
    cuadros: [
      { en: [[0, 0.54], [2.06, 4.74]], z: [[0, 0.98], [0.44, 1.12], [0.54, 1.2], [2.06, 1], [3.1, 1.04], [3.7, 1.14], [4.2, 1.14], [4.5, 1], [4.74, 1]], ...huerto },
      { en: [[0.54, 2.06]], ...adentro }, { en: [[4.74, 6]], ...casaD },
    ],
  })
}
