// Qué paisaje lleva cada pasaje. Manda sobre las palabras clave de lib/arte.js.
// Criterio, en este orden: la imagen que está en el texto; si no hay, la de su contexto cercano;
// si tampoco, el tono. Una prueba cuida que estén todos los pasajes de los temas y los conocidos, una sola vez.
// «peces» casi no aparece porque casi ningún pasaje de la lista lo pide.
const refs = (s) => s.trim().split(/\s+/)

export const ESCENAS = {
  // Amanecer y campo abierto: creación, resurrección, vida nueva, gozo.
  colinas: refs(`
    ROM.6.23 1CO.15.3-4 ROM.10.9 JHN.5.24 ROM.5.1 MAT.6.33-34 MAT.6.33 PSA.37.4 PSA.3.5 MAT.10.29-31
    ROM.15.13 LAM.3.21-23 LAM.3.22-23 ROM.8.18 1PE.1.3 TIT.2.13 PSA.27.13-14 JHN.11.25 EPH.2.4-5 TIT.2.11-12
    PSA.103.8-10 PSA.103.11-12 PSA.145.8 ROM.6.14 PSA.84.11 PSA.32.11 ROM.8.1 2CO.5.17 1TH.5.16-18 1TH.5.18
    PSA.5.3 PSA.5.11 ROM.13.14 ROM.8.28 JOB.19.25-26 1PE.1.8-9 PSA.30.5 PSA.13.5-6 PHP.4.4 PSA.118.24
    ROM.14.17 PSA.90.14 PSA.92.4 ROM.12.2 1CO.13.4-6 1CO.13.13 GEN.1.1 GEN.1.27 NUM.6.24-26 PSA.150.6`),
  // Tempestad y profundidad: la prueba, el temor vencido, la firmeza, el pecado echado al fondo.
  mar: refs(`
    PSA.46.1-2 PSA.46.10 HEB.6.19 PSA.130.3-4 HEB.10.23 PSA.32.1-2 PSA.32.5 MIC.7.18-19 HEB.8.12 JAS.1.2-4 EXO.14.14
    1PE.4.12-13 1PE.1.6-7 ISA.43.1 ISA.43.2`),
  // Roca y altura: refugio, fuerza, permanencia, y lo que ocurrió en un monte.
  montes: refs(`
    PSA.55.22 PSA.94.19 ISA.41.10 PSA.62.5-6 PSA.62.8 PSA.121.1-2 PSA.121.1 HEB.13.5-6 ISA.40.31 ISA.40.28-29
    PSA.71.14 1PE.5.10 EXO.34.6 JAS.4.7 1JN.4.4 MRK.11.24-25 PSA.119.114 PRO.30.5
    EPH.6.10-11 EPH.6.10 HAB.3.17-18 PSA.73.26 ROM.8.31 PSA.9.9 PSA.61.2 NAM.1.7 ISA.55.12 PSA.28.7
    PRO.19.21 MAT.7.24-25 DEU.6.4-5 PSA.133.1 MAT.28.18-20 MAT.28.20 PSA.91.1 PSA.91.1-2 PHP.4.13 HEB.13.8`),
  // Pan y siembra: provisión, la Palabra como alimento, el trabajo y su cosecha.
  trigo: refs(`
    JHN.6.35 MAT.6.25-26 PSA.4.7 MAT.6.9-11 PSA.34.8 MAT.4.4 JER.15.16 1PE.2.2 PSA.119.103 DEU.8.3
    JHN.6.68 PSA.126.5-6 PRO.15.17 ACT.2.42 GAL.6.10 2TI.2.2 ECC.3.1 1CO.10.31 PHP.4.19 COL.3.23`),
  // Noche y cielo: la cruz, la última cena, la espera, el descanso, lo eterno, las promesas a Abraham.
  estrellas: refs(`
    JHN.3.16 JHN.3.17 ROM.3.23-24 ROM.3.23 ROM.5.8 2CO.5.21 1JN.4.10 JHN.14.27 JHN.14.1 PSA.56.3
    PSA.4.8 PSA.131.2 JOS.1.8 2CO.4.16-18 PSA.130.5 ROM.8.24-25 1TH.4.16-17 PSA.33.20-22 HEB.11.1 1CO.2.9
    2CO.8.9 2TI.1.9 GAL.2.21 LUK.23.34 JER.31.34 COL.3.1-3 GAL.3.26 EPH.1.4-5 ROM.8.38-39 PSA.139.13-14
    PSA.139.14 JER.33.3 MAT.26.41 PSA.19.1 JHN.17.17 JHN.17.13 JHN.17.20-21 JHN.16.33 JHN.16.22 PSA.147.3
    PSA.22.24 LUK.10.20 PSA.90.12 LUK.2.10-11 PRO.17.28 1CO.1.25 1JN.4.8 1JN.4.19 JHN.13.34-35 JHN.13.34 LUK.1.37`),
  // Unión con Cristo, crecimiento y fruto.
  vid: refs(`
    GAL.2.20 ROM.11.6 2PE.3.18 JHN.15.5 JHN.15.7 JHN.15.11 JHN.15.13 COL.2.9-10 PHP.1.6 HEB.12.11
    NEH.8.10 ISA.61.10 GAL.5.22-23 JAS.3.17 GEN.2.24 PSA.128.1-3 EPH.4.15-16`),
  // Luz en lo oscuro: oración, la Palabra que alumbra, conocer a Dios.
  lampara: refs(`
    COL.1.13-14 EPH.1.13 PHP.4.6-7 PHP.4.6 PSA.34.4 2TI.1.7 2CO.4.8-9 MIC.7.7 ROM.12.12 PSA.145.18
    PSA.86.6-7 1JN.1.9 1JN.1.7 MAT.6.14-15 1PE.2.9 JHN.1.12 JHN.1.1 JHN.1.14 2CO.3.18 MAT.6.6
    1TH.5.21-22 1JN.5.14-15 ROM.8.26 COL.4.2 EPH.6.18 PSA.66.18-20 PSA.141.2 LUK.11.28 PSA.116.1-2 JAS.1.5
    PSA.119.105 HEB.4.12 2TI.3.16-17 PSA.19.7-8 PSA.19.9-10 PSA.119.11 JAS.1.22 PSA.119.97 PSA.119.18 ROM.15.4
    PSA.119.130 PSA.12.6 JHN.8.31-32 JHN.8.32 JHN.8.12 PRO.4.7 PSA.97.12 PRO.1.7
    COL.2.2-3 PRO.2.6 1JN.4.18 PSA.27.1 ISA.9.6 MAT.5.14 MAT.5.16 ROM.10.17`),
  // Seguir, volver, apartarse, la conducta de cada día, lo que pasó yendo de camino.
  camino: refs(`
    1TI.1.15 1PE.3.18 JHN.14.6 MRK.10.45 ROM.3.10-12 MAT.11.28-30 MAT.11.28 DEU.31.8 DEU.31.6 PSA.16.8
    PSA.16.11 PSA.37.7 PSA.37.5 JOS.1.9 ISA.43.18-19 HEB.11.6 PSA.39.7 1CO.15.10 ACT.20.24 PRO.28.13
    NEH.9.17 LUK.15.20 2CO.5.7 EPH.2.10 MAT.6.13 PSA.1.1 1CO.10.13 JAS.1.13-15 GAL.5.16 ROM.6.12-13
    PSA.119.9 COL.3.5 2TI.2.22 HEB.12.1-2 PRO.4.14-15 ROM.8.13 PRO.1.10 ROM.12.21 PSA.119.71 PHP.1.29
    PHP.1.21 PRO.3.5-6 PRO.3.5 PRO.3.7 PRO.16.9 PRO.16.3 ECC.12.13 PRO.11.2 EPH.5.15-17 PRO.12.15
    PRO.13.20 PRO.14.12 DEU.6.5-7 PRO.22.6 RUT.1.16 PRO.17.17 PRO.20.7 3JN.1.4 ECC.4.9-10 EPH.4.1-3
    GAL.6.2 MIC.6.8 MRK.10.27 2TI.4.7
    1JN.2.15-17 PRO.27.17 PRO.18.13 ECC.7.9 LUK.6.31`),
  // El Pastor y los suyos: cuidado, pertenencia, el Cordero que carga el pecado.
  ovejas: refs(`
    ISA.53.4 ISA.53.5 ISA.53.6 LUK.19.10 JHN.1.29 1PE.2.24 1PE.5.6-7 1PE.5.7 1PE.5.8-9 PSA.23.4
    PSA.23.1 PSA.23.1-3 ISA.1.18 MAT.18.21-22 JHN.10.27-28 JHN.10.10 JHN.10.11 PSA.100.3 PSA.100.1-3 ROM.8.35-37
    HEB.13.17 1SA.16.7`),
  // Agua: gracia derramada, limpieza, sed saciada, lágrimas, el árbol junto a las aguas.
  lluvia: refs(`
    EPH.2.8-9 EPH.2.8 TIT.3.5 PSA.42.11 ROM.5.3-5 2CO.12.9 2CO.12.9-10 ROM.5.20-21 JHN.1.16-17 EPH.1.7
    PSA.103.17 ISA.55.1 PSA.86.15 PSA.86.5 JOL.2.13 JAS.4.6 PSA.51.1-2 PSA.51.10 PSA.51.12 ISA.43.25
    ACT.3.19 LUK.7.47-48 JAS.5.16 PSA.34.17 PSA.34.18 PSA.1.1-3 ISA.40.8 ISA.55.10-11
    PRO.4.23 2CO.1.3-4 PSA.56.8 MAT.5.4 PSA.63.3-5 ISA.12.2-3 PRO.15.1 1CO.12.12-13 ISA.35.4 JER.17.7`),
  // Casa, templo y ciudad: la iglesia, la familia, la ciudadanía del cielo, la puerta.
  ciudad: refs(`
    ACT.4.12 ROM.1.16 PHP.4.7 ISA.26.3 JER.29.11 REV.21.4 HEB.4.16 EPH.4.32 COL.3.13 DAN.9.9
    ROM.8.15-17 1JN.3.1 PHP.3.20 1CO.6.19-20 1CO.6.18 GAL.4.7 ISA.49.15-16 1CO.12.27 EPH.2.19 EPH.2.19-20
    PSA.100.4-5 MAT.7.7-8 MAT.7.7 1TH.5.11 LUK.18.1 LUK.11.9-10 1TI.2.1 COL.3.16 COL.3.14-15
    PSA.101.3 ZEP.3.17 PRO.9.10 PRO.18.10 JOS.24.15 EPH.5.25 EPH.5.33
    EPH.6.1-3 EPH.6.4 COL.3.18-20 PSA.127.1 PSA.127.3-5 PRO.31.10-11 PRO.31.30 HEB.13.4 PRO.1.8-9 1JN.4.7
    HEB.10.24-25 EPH.4.11-13 MAT.16.18 1PE.4.10 ROM.12.4-5 ROM.12.10 PHP.2.3-4 ACT.1.8 1CO.1.10 ROM.15.5-6
    ROM.15.7 PSA.122.1 1CO.3.16 REV.3.20
    HEB.4.15 HEB.2.18`),
  peces: refs('LUK.11.13'),
}

// En «Leer» los versículos van de a uno: también encuentran la escena del pasaje que los contiene.
const EXACTA = new Map()
const SUELTA = new Map()
for (const [motivo, lista] of Object.entries(ESCENAS)) for (const ref of lista) {
  EXACTA.set(ref, motivo)
  const [, base, desde, hasta] = ref.match(/^(.+\.)(\d+)-?(\d*)$/)
  for (let v = +desde; v <= +(hasta || desde); v++) if (!SUELTA.has(base + v)) SUELTA.set(base + v, motivo)
}
export const escenaDe = (ref) => EXACTA.get(ref) ?? SUELTA.get(ref)
