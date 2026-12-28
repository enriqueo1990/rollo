// Referencias: "LIBRO.capítulo.versículo" o "LIBRO.capítulo.desde-hasta" (máximo tres versículos).
const refs = (s) => s.trim().split(/\s+/)

export const TEMAS = [
  { id: 'evangelio', nombre: 'El evangelio', motivo: 'camino', color: 1, refs: refs(`
    JHN.3.16 ROM.3.23-24 ROM.5.8 ROM.6.23 EPH.2.8-9 1CO.15.3-4 ISA.53.5 ISA.53.6 2CO.5.21 1TI.1.15 1PE.3.18
    JHN.14.6 ACT.4.12 ROM.10.9 TIT.3.5 1JN.4.10 LUK.19.10 JHN.5.24 ROM.1.16 GAL.2.20
    JHN.1.29 JHN.3.17 ROM.5.1 1PE.2.24 COL.1.13-14 MRK.10.45 EPH.1.13 ROM.3.10-12`) },
  { id: 'ansiedad', nombre: 'Ansiedad', motivo: 'ovejas', color: 6, refs: refs(`
    PHP.4.6-7 1PE.5.6-7 MAT.6.25-26 MAT.6.33-34 PSA.55.22 PSA.94.19 ISA.41.10 JHN.14.27 PSA.23.4 PSA.46.1-2
    ISA.26.3 PSA.34.4 PSA.56.3 MAT.11.28-30 PSA.62.5-6 DEU.31.8 PSA.121.1-2 PSA.4.8
    PSA.3.5 PSA.16.8 PSA.37.7 PSA.131.2 2TI.1.7 HEB.13.5-6 MAT.10.29-31 JOS.1.9`) },
  { id: 'esperanza', nombre: 'Esperanza', motivo: 'colinas', color: 2, refs: refs(`
    ROM.15.13 LAM.3.21-23 ROM.8.18 1PE.1.3 HEB.6.19 ISA.40.31 PSA.42.11 ROM.5.3-5 JER.29.11 REV.21.4
    2CO.4.16-18 TIT.2.13 PSA.130.5 HEB.10.23 ROM.8.24-25 PSA.27.13-14 JHN.11.25 1TH.4.16-17
    PSA.71.14 PSA.33.20-22 ISA.43.18-19 MIC.7.7 HEB.11.1 ROM.12.12 1CO.2.9 PSA.39.7`) },
  { id: 'gracia', nombre: 'Gracia', motivo: 'lluvia', color: 8, refs: refs(`
    EPH.2.4-5 2CO.12.9 ROM.5.20-21 HEB.4.16 JHN.1.16-17 TIT.2.11-12 2CO.8.9 ROM.11.6 EPH.1.7 1CO.15.10
    PSA.103.8-10 PSA.145.8 ROM.3.23-24 2TI.1.9 LAM.3.22-23 ISA.55.1 1PE.5.10 ROM.6.14
    PSA.86.15 EXO.34.6 JOL.2.13 2PE.3.18 ACT.20.24 GAL.2.21 JAS.4.6 PSA.84.11`) },
  { id: 'perdon', nombre: 'Perdón', motivo: 'mar', color: 0, refs: refs(`
    1JN.1.9 PSA.103.11-12 PSA.32.1-2 PSA.32.5 PSA.51.1-2 PSA.51.10 ISA.1.18 ISA.43.25 MIC.7.18-19 EPH.4.32
    COL.3.13 MAT.6.14-15 PRO.28.13 ACT.3.19 ROM.8.1 LUK.23.34 PSA.130.3-4 HEB.8.12
    NEH.9.17 DAN.9.9 LUK.15.20 LUK.7.47-48 JER.31.34 PSA.86.5 EPH.1.7 MAT.18.21-22`) },
  { id: 'identidad', nombre: 'Identidad en Cristo', motivo: 'vid', color: 3, refs: refs(`
    2CO.5.17 GAL.2.20 1PE.2.9 JHN.1.12 EPH.2.10 ROM.8.15-17 1JN.3.1 COL.3.1-3 GAL.3.26 EPH.1.4-5
    ROM.8.38-39 PHP.3.20 1CO.6.19-20 JHN.15.5 COL.2.9-10 PSA.139.13-14 PHP.1.6 GAL.4.7
    ISA.43.1 ISA.49.15-16 JHN.10.27-28 ROM.8.1 1CO.12.27 EPH.2.19 1JN.4.4 2CO.3.18 PSA.100.3`) },
  { id: 'oracion', nombre: 'Oración', motivo: 'lampara', color: 7, refs: refs(`
    MAT.6.6 MAT.6.9-11 MAT.7.7-8 1TH.5.16-18 JAS.5.16 1JN.5.14-15 ROM.8.26 JER.33.3 PSA.145.18 COL.4.2
    HEB.4.16 LUK.18.1 JHN.15.7 EPH.6.18 PSA.5.3 PSA.66.18-20 MRK.11.24-25 PSA.141.2 LUK.11.13
    PSA.34.17 PSA.62.8 PSA.116.1-2 MAT.26.41 LUK.11.9-10 PHP.4.6 1TI.2.1 JAS.1.5 PSA.86.6-7`) },
  { id: 'palabra', nombre: 'La Palabra', motivo: 'trigo', color: 2, refs: refs(`
    PSA.119.105 HEB.4.12 2TI.3.16-17 PSA.1.1-3 JOS.1.8 PSA.19.7-8 PSA.19.9-10 MAT.4.4 ISA.40.8 PSA.119.11
    JER.15.16 JAS.1.22 COL.3.16 ISA.55.10-11 PSA.119.97 PSA.119.18 1PE.2.2 JHN.17.17 ROM.15.4 PSA.119.130
    PSA.119.103 PSA.119.114 PSA.12.6 DEU.8.3 JHN.6.68 JHN.8.31-32 LUK.11.28 PRO.30.5`) },
  { id: 'tentacion', nombre: 'Tentación', motivo: 'montes', color: 5, refs: refs(`
    1CO.10.13 JAS.1.13-15 HEB.4.15 HEB.2.18 GAL.5.16 ROM.6.12-13 JAS.4.7 EPH.6.10-11 MAT.26.41 PSA.119.9
    COL.3.5 2TI.2.22 ROM.13.14 1JN.2.15-17 HEB.12.1-2 PRO.4.23 ROM.8.13 1PE.5.8-9 PSA.101.3
    PRO.1.10 PRO.4.14-15 MAT.6.13 ROM.6.14 ROM.12.21 1CO.6.18 1TH.5.21-22 PSA.51.12`) },
  { id: 'sufrimiento', nombre: 'Sufrimiento', motivo: 'estrellas', color: 4, refs: refs(`
    ROM.8.28 JAS.1.2-4 2CO.1.3-4 PSA.34.18 2CO.4.8-9 1PE.4.12-13 JOB.19.25-26 PSA.119.71 JHN.16.33 ISA.43.2
    PSA.147.3 1PE.1.6-7 PSA.30.5 HAB.3.17-18 HEB.12.11 PSA.73.26 PHP.1.29 ROM.8.35-37 PSA.13.5-6
    PSA.9.9 PSA.22.24 PSA.42.11 PSA.56.8 PSA.61.2 ISA.53.4 NAM.1.7 MAT.5.4 2CO.12.9-10`) },
  { id: 'gozo', nombre: 'Gozo', motivo: 'peces', color: 6, refs: refs(`
    PSA.16.11 PHP.4.4 NEH.8.10 JHN.15.11 PSA.4.7 1PE.1.8-9 PSA.118.24 ISA.61.10 ROM.14.17 PSA.100.1-3
    LUK.10.20 PSA.126.5-6 ZEP.3.17 PSA.63.3-5 JHN.16.22 PSA.37.4 GAL.5.22-23 PSA.90.14 ISA.12.2-3
    PSA.5.11 PSA.28.7 PSA.32.11 PSA.92.4 PSA.97.12 ISA.55.12 LUK.2.10-11 JHN.17.13`) },
  { id: 'sabiduria', nombre: 'Sabiduría', motivo: 'ciudad', color: 9, refs: refs(`
    PRO.3.5-6 JAS.1.5 PRO.9.10 PRO.1.7 JAS.3.17 PRO.15.1 PRO.16.9 PRO.27.17 ECC.12.13 PSA.90.12
    PRO.4.7 COL.2.2-3 PRO.11.2 PRO.18.10 EPH.5.15-17 ROM.12.2 PRO.16.3 PRO.19.21 MAT.7.24-25
    PRO.2.6 PRO.3.7 PRO.12.15 PRO.13.20 PRO.14.12 PRO.17.28 PRO.18.13 ECC.7.9 1CO.1.25`) },
  { id: 'familia', nombre: 'Familia', motivo: 'ciudad', color: 1, refs: refs(`
    JOS.24.15 DEU.6.5-7 EPH.5.25 EPH.5.33 EPH.6.1-3 EPH.6.4 COL.3.18-20 PSA.127.1 PSA.127.3-5 GEN.2.24
    PRO.22.6 PSA.128.1-3 1CO.13.4-6 PRO.31.10-11 PRO.31.30 RUT.1.16 PRO.17.17 PSA.133.1 HEB.13.4
    PSA.103.17 PRO.1.8-9 PRO.15.17 PRO.20.7 COL.3.13 1JN.4.7 3JN.1.4 ECC.4.9-10`) },
  { id: 'iglesia', nombre: 'La iglesia', motivo: 'vid', color: 8, refs: refs(`
    HEB.10.24-25 ACT.2.42 JHN.13.34-35 EPH.4.1-3 1CO.12.12-13 MAT.16.18 EPH.4.11-13 GAL.6.2 1PE.4.10 ROM.12.4-5
    ROM.12.10 COL.3.14-15 PHP.2.3-4 EPH.2.19-20 HEB.13.17 1TH.5.11 MAT.28.18-20 ACT.1.8 2TI.2.2
    1CO.1.10 ROM.15.5-6 ROM.15.7 1JN.1.7 JHN.17.20-21 GAL.6.10 PSA.122.1 1CO.3.16 EPH.4.15-16`) },
]

// Lo primero que ve quien abre la app: el hambre que ningún otro scroll sacia.
// Los que siguen al primero en la primera visita: cortos, y se entienden sin haber leído nunca la Biblia.
export const COMIENZO = ['PSA.4.8', 'PSA.34.18', 'JHN.14.27', 'PSA.147.3', 'PSA.56.3', '2CO.5.17', 'PSA.121.1-2', 'PSA.86.5', 'JHN.16.33', 'PSA.145.18', 'GAL.4.7', 'PRO.17.17', 'JER.33.3', '2TI.1.7', 'PSA.118.24', 'PSA.119.105']
export const PRIMERO = 'JHN.6.35'
export const TEMA = Object.fromEntries(TEMAS.map((t) => [t.id, t]))
