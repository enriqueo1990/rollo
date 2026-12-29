// Pasajes para algunas fechas. En esos días, Para ti trae uno en cada tanda.
export const TEMPORADAS = {
  navidad: { rotulo: 'Para Navidad', refs: 'LUK.2.10-11 ISA.9.6 MAT.1.21 MAT.1.22-23 JHN.1.14 MIC.5.2 GAL.4.4-5 LUK.1.31-33 MAT.2.10-11 JHN.1.9 PHP.2.6-7 1JN.4.9' },
  nuevo: { rotulo: 'Para empezar el año', refs: 'LAM.3.22-23 ISA.43.18-19 PSA.90.12 2CO.5.17 PHP.3.13-14 PSA.121.7-8 PSA.65.11 DEU.31.8 PRO.16.9 PSA.31.14-15 REV.21.5 EXO.33.14 PSA.16.8 JAS.4.13-15' },
  santa: { rotulo: 'Para Semana Santa', refs: 'MRK.11.9-10 LUK.22.19-20 JHN.13.14-15 MAT.26.39 ISA.53.5 ISA.53.7 LUK.23.34 LUK.23.42-43 MAT.27.45-46 JHN.19.30 MRK.15.37-39 ROM.5.8 PHP.2.8 1PE.3.18' },
  resucito: { rotulo: 'Jesús resucitó', refs: 'MAT.28.5-6 LUK.24.5-6 1CO.15.20 1CO.15.55-57 ROM.6.9 ROM.8.11 JHN.20.28-29 REV.1.17-18 JHN.11.25-26 1TH.4.14 ROM.6.4 1PE.1.3' },
}
for (const t of Object.values(TEMPORADAS)) t.refs = t.refs.split(' ')

// Domingo de Pascua del calendario gregoriano (algoritmo de Meeus).
export function pascua(a) {
  const c = Math.floor(a / 100), n = a % 19
  const h = (19 * n + c - Math.floor(c / 4) - Math.floor((c - Math.floor((c + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (c % 4) + 2 * Math.floor((a % 100) / 4) - h - (a % 4)) % 7
  const m = Math.floor((n + 11 * h + 22 * l) / 451)
  const s = h + l - 7 * m + 114
  return new Date(a, Math.floor(s / 31) - 1, (s % 31) + 1)
}

export function temporadaDe(hoy = new Date()) {
  const m = hoy.getMonth() + 1, d = hoy.getDate()
  if (m === 12 && d >= 15 && d <= 28) return 'navidad'
  if ((m === 12 && d >= 29) || (m === 1 && d <= 6)) return 'nuevo'
  const dia = (f) => Date.UTC(f.getFullYear(), f.getMonth(), f.getDate()) / 864e5
  const n = dia(hoy) - dia(pascua(hoy.getFullYear()))
  return n >= -7 && n < 0 ? 'santa' : n >= 0 && n <= 7 ? 'resucito' : null
}
