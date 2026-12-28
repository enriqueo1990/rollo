// Líneas de ayuda en crisis. Revisadas el 28 de diciembre de 2026; conviene repasarlas cada seis meses.
// Cada una lleva la página donde se comprobó. No agregar ninguna sin una fuente oficial.
// Faltan Argentina (0800 999 0091 y 135) y los números de emergencias: esperan confirmación.
export const REVISADAS = 'diciembre de 2026'

export const PAISES = {
  CL: {
    nombre: 'Chile',
    // https://www.minsal.cl/ministerio-de-salud-anuncio-fono-4141-de-prevencion-del-suicidio/
    lineas: [['*4141', 'Prevención del suicidio. Gratis, las 24 horas, desde celulares.']],
  },
  CO: {
    nombre: 'Colombia',
    // https://minsalud.gov.co/salud/publica/salud-mental/Paginas/linea-106.aspx
    lineas: [['106', 'Salud mental. Gratis, las 24 horas.']],
  },
  ES: {
    nombre: 'España',
    // https://www.sanidad.gob.es/linea024/home.htm
    lineas: [['024', 'Conducta suicida. Gratis y confidencial, las 24 horas.']],
  },
  US: {
    nombre: 'Estados Unidos',
    // https://988lifeline.org/faq/calling-the-988-lifeline/
    lineas: [['988', 'Suicidio y crisis. Oprime 2 para español. Gratis, las 24 horas. También puedes enviar AYUDA por mensaje de texto al 988.']],
  },
  MX: {
    nombre: 'México',
    // https://www.gob.mx/cms/uploads/attachment/file/757863/09sept_infografi_a2_instagram.pdf
    lineas: [['800 911 2000', 'Línea de la Vida. Gratis, las 24 horas.']],
  },
  PE: {
    nombre: 'Perú',
    // https://www.gob.pe/555
    lineas: [['113', 'Salud mental: elige la opción 5. Gratis, las 24 horas.']],
  },
  UY: {
    nombre: 'Uruguay',
    // https://www.gub.uy/ministerio-salud-publica/comunicacion/noticias/trabajando-juntos-para-prevenir-suicidio
    lineas: [['0800 0767', 'Línea Vida, desde teléfono fijo. Gratis, las 24 horas.'], ['*0767', 'Línea Vida, desde el celular.']],
  },
}

// El país del idioma del dispositivo, si está en la lista.
export const paisProbable = (idiomas = navigator.languages) => idiomas.map((l) => l.split('-').at(-1).toUpperCase()).find((p) => Object.hasOwn(PAISES, p) && p !== 'ES') ?? (idiomas[0] === 'es-ES' ? 'ES' : '')

// Frases claras de peligro. Se miran en el dispositivo, solo para ofrecer la ayuda: nadie recibe un aviso.
const FRASES = /\b(suicid\w*|matarme|quitarme la vida|(me )?quiero morir(me)?|me quiero matar|no quiero (vivir|seguir viviendo|existir)|ganas de morir(me)?|mejor (estar )?muert[oa]|cortarme|hacerme dano|lastimarme|autolesion\w*|me (quiere|va a|amenaza con) (matar|pegar)|me (abusa|abuso|viola|violo)|me toc(a|o|aba) (ahi|sin que|sin permiso|el cuerpo|las partes|cuando estoy sol[oa]))\b/
export const pideAyuda = (texto) => FRASES.test((texto ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
