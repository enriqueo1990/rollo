// Qué se pregunta con el pasaje de hoy. Casi todos muestran cómo es Dios o qué hizo. Estos son consejos,
// mandatos o enseñanzas: preguntar ahí por Dios forzaría el texto. Elegidos a mano, leyendo cada uno.
export const ENSEÑAN = new Set([
  'HEB.12.11', 'ROM.15.4', 'JAS.5.16', 'HEB.11.1', 'ROM.12.12', 'PSA.131.2', 'PSA.119.97', 'PSA.90.12', 'PRO.15.1', 'PRO.17.28',
  'PRO.13.20', '2CO.4.16-18', 'JAS.3.17', 'MAT.7.24-25', 'JAS.1.22', 'ROM.8.18', 'PRO.14.12', 'PRO.12.15', 'PRO.18.13', 'COL.4.2',
  '1PE.2.2', 'PSA.126.5-6', 'PRO.28.13', 'ECC.7.9', 'JAS.1.2-4', 'PRO.27.17', 'PRO.11.2', 'PRO.4.7', 'JOS.1.8', 'PSA.119.11',
  'ROM.3.10-12', 'EPH.5.15-17', 'ECC.12.13', 'LUK.18.1', 'MAT.26.41', 'PRO.3.7', 'ROM.12.2', '1TH.5.16-18', 'EPH.6.18', '1CO.12.27',
  'COL.3.16', 'LUK.11.28', '1PE.4.12-13', 'PHP.1.29', 'PSA.1.1-3', 'ROM.8.24-25', 'PHP.4.4', 'PRO.1.7', 'PRO.9.10', '1TI.2.1', 'ACT.20.24',
])
export const preguntaDe = (ref) => (ENSEÑAN.has(ref) ? '¿Qué te enseña hoy?' : '¿Qué te muestra de Dios?')
