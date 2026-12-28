// Convierte cada versión en un JSON por libro: [[v1, v2, …], …] por capítulo.
// La Reina Valera sale de open-bibles (USFX); las otras, de su edición oficial en eBible (USFM).
// Donde una traducción une versículos («3-5»), el texto va en el primero y los demás llevan 0.
// `npm run biblia -- nbv` convierte solo esa.
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { existsSync, mkdtempSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { LIBROS } from '../src/datos/libros.js'

const ORIGEN = 'https://raw.githubusercontent.com/seven1m/open-bibles/master/'
const VERSIONES = { rv1909: 'spa-rv1909.usfx.xml', vbl: 'spavbl_usfm.zip', nbv: 'spaonbv_usfm.zip' }
const OFICIAL = 'https://ebible.org/Scriptures/'
const raiz = new URL('../', import.meta.url)

// Erratas de letras que siguen en las fuentes. Solo lo evidente: la redacción de cada traducción no se toca.
const ERRATAS = {
  nbv: {},
  rv1909: { 'PSA.66.19': ['antendió', 'atendió'], 'PSA.62.6': ['mí salud', 'mi salud'] },
  vbl: { 'PSA.23.5': ['en presencia mis', 'en presencia de mis'], 'PSA.71.14': ['En cuanto a mi,', 'En cuanto a mí,'],
    'ISA.21.2': ['aataquen', 'ataquen'], 'JOS.10.25': ['Nuncatengan', 'Nunca tengan'], 'NUM.6.4': ['nada Sque', 'nada que'] },
}

// Pasa el USFM a las mismas marcas que usa el resto: <c/>, <v/> y <d>.
function deUsfm(t) {
  return t
    .replace(/\\th\d[^\n\\]*/g, '') // de las tablas quedan las filas: «Simeón, 59.300; Gad, 45.650»
    .replace(/\\tr\s*\\tc1 /g, '\\tc1 ').replace(/\s*\\tc1 (?=\S)/g, '; ').replace(/\s*\\tc[2-9] (?=\S)/g, ', ')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/\\(f|x|fe) [\s\S]*?\\\1\*/g, '')
    .replace(/^\\d (.*)$/gm, '<d>$1</d>')
    .replace(/^\\(id|ide|rem|h|toc\d?|mt\d?|mte\d?|ms\d?|mr|s\d?|sr|r|sp|qa|cl|cp|cd|ip|is\d?|ib|iot)(?= |$).*$/gm, '')
    .replace(/\\\+?w ([^|\\]*)(\|[^\\]*)?\\\+?w\*/g, '$1')
    .replace(/\\c (\d+)/g, '<c id="$1"/>')
    .replace(/\\v (\d+)[a-z]?(?:-(\d+))?\S*/g, '<v id="$1" hasta="$2"/>')
    .replace(/\\\+?[a-z]+\d*\*?/g, ' ')
}

const entidades = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" }

function limpiar(xml) {
  return xml
    .replace(/<(f|x|d|s|h|toc)\b[^>]*?(?<!\/)>[\s\S]*?<\/\1>/g, ' ')
    .replace(/<p sfm="(mt|ms|s|r|d|sp|cl|cd)\d*"[^>]*>[\s\S]*?<\/p>/g, ' ')
    .replace(/<\/?(p|q|b)\b[^>]*>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&\w+;/g, (e) => entidades[e] ?? e)
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?)\]»”])/g, '$1')
    .trim()
}

// Solo ortografía: la edición de 1909 acentúa monosílabos que hoy no llevan tilde.
function ortografia1909(t) {
  const sin = { á: 'a', é: 'e', ó: 'o', ú: 'u', Á: 'A', É: 'E', Ó: 'O', Ú: 'U' }
  return t
    .replace(/(?<!\p{L})[áéóúÁÉÓÚ](?!\p{L})/gu, (c) => sin[c])
    .replace(/(?<!\p{L})([Ff])ué(?!\p{L})/gu, '$1ue')
    .replace(/(?<!\p{L})([Ff])uí(?!\p{L})/gu, '$1ui')
    .replace(/(?<!\p{L})([Dd]|[Vv])ió(?!\p{L})/gu, '$1io')
    .replace(/(?<!\p{L})([Dd]|[Vv])í(?!\p{L})/gu, '$1i')
    .replace(/(?<!\p{L})([Cc]r|[Gg]u)ió(?!\p{L})/gu, '$1io')
    .replace(/(?<!\p{L})([Hh])é(?!\p{L})/gu, '$1e')
    .replace(/(?<!\p{L})([Pp])ié(s?)(?!\p{L})/gu, '$1ie$2')
    .replace(/(?<!\p{L})([Ff])ué(se|les?)(?!\p{L})/gu, '$1ue$2')
}

// La capitular de 1909 deja las primeras palabras en mayúsculas ("EN el principio"), y en los
// Salmos el título viene pegado delante. Devuelve [título, texto] con la mayúscula normal.
const CAPITULAR = /(?<!\p{L})(?:A )?\p{Lu}{2,}(?!\p{L})/u
const NOMBRES = { JEHOVÁ: 'Jehová', DIOS: 'Dios' }
const SUELTAS = { HUBO: 'Hubo', 'A SUS': 'a sus', EL: 'El' } // Lc 1:5, Lc 17:1, Pr 10:1
function capitular(t, esSalmo) {
  let titulo = ''
  if (esSalmo) {
    t = t.replace(/^(\p{Lu}+\.|(Aleph|Beth|Gimel|Ghimel|Daleth|He|Vav|Zain|Heth|Teth|Jod|Caph|Lamed|Mem|Nun|Samech|Ain|Pe|Tzade|Tzaddi|Coph|Resh|Schin|Sin|Tau)\.?) (?=[¡¿]?\p{Lu})/iu, '')
    const i = t.search(CAPITULAR)
    if (i > 1) {
      const corte = /[¡¿]/.test(t[i - 1]) ? i - 1 : i
      titulo = t.slice(0, corte).trim()
      t = t.slice(corte)
    }
  }
  t = t.replace(/^([¡¿]?)(\p{Lu}+(?: \p{Lu}{2,})*)(?!\p{L})/u, (_, signo, palabras) =>
    signo + palabras.split(' ').map((w, i) => NOMBRES[w] ?? (i ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase())).join(' '))
  return [titulo, t]
}

for (const [version, archivo] of Object.entries(VERSIONES).filter(([v]) => !process.argv[2] || v === process.argv[2])) {
  const enUsfm = version !== 'rv1909'
  const local = new URL(`.fuentes/${archivo}`, raiz)
  if (!existsSync(local)) {
    await mkdir(new URL('.fuentes/', raiz), { recursive: true })
    const r = await fetch((enUsfm ? OFICIAL : ORIGEN) + archivo)
    if (!r.ok) throw new Error(`${archivo}: HTTP ${r.status}`)
    await writeFile(local, Buffer.from(await r.arrayBuffer()))
  }
  const xml = enUsfm ? '' : await readFile(local, 'utf8')
  const usfm = enUsfm && mkdtempSync(fileURLToPath(new URL(`.fuentes/${version}-`, raiz)))
  if (usfm) execFileSync('unzip', ['-q', fileURLToPath(local), '-d', usfm])
  const oficiales = usfm ? Object.fromEntries(await Promise.all((await readdir(usfm)).filter((f) => f.endsWith('.usfm')).map(async (f) => {
    const t = (await readFile(`${usfm}/${f}`, 'utf8')).replace(/^\uFEFF/, '')
    return [t.match(/^\\id (\w+)/)[1], deUsfm(t)]
  }))) : null
  const destino = new URL(`public/biblia/${version}/`, raiz)
  await mkdir(destino, { recursive: true })
  let total = 0
  const huecos = []
  const titulos = {}
  for (const { codigo, capitulos } of LIBROS) {
    const libro = oficiales ? oficiales[codigo] : xml.match(new RegExp(`<book id="${codigo}">([\\s\\S]*?)</book>`))?.[1]
    if (!libro) throw new Error(`Falta ${codigo} en ${version}`)
    const caps = libro.split(/<c id="\d+"\s*\/>/).slice(1).map((cap, c) => {
      const versos = []
      const d = codigo === 'PSA' && cap.match(/<d\b[^>]*>([\s\S]*?)<\/d>/)
      if (d) titulos[c + 1] = limpiar(d[1])
      for (const parte of cap.split(/(?=<v id=")/)) {
        const id = parte.match(/^<v id="(\d+)(?:" hasta="(\d+))?/)
        if (!id) continue
        let t = limpiar(parte)
        if (version === 'rv1909') {
          t = ortografia1909(t)
          const acrostico = codigo === 'PSA' && c === 118 && id[1] % 8 === 1
          if (id[1] === '1' || acrostico) {
            const [titulo, resto] = capitular(t, codigo === 'PSA')
            if (titulo) titulos[c + 1] = titulo
            t = ortografia1909(resto) // «FUÉ» recién ahora está en minúscula
          }
          if (['LUK.1.5', 'LUK.17.1', 'PRO.10.1'].includes(`${codigo}.${c + 1}.${id[1]}`)) {
            t = t.replace(/(?<!\p{L})(HUBO|A SUS|EL)(?!\p{L})/u, (w) => SUELTAS[w])
          }
        }
        // Las comillas que se repiten al abrir párrafo («»Dios amó…») no dicen nada en un versículo suelto.
        if (version === 'nbv') t = t.replace(/^»\s*/, '').replace(/([:;.,])\s*;(?= )/g, '$1')
        const errata = ERRATAS[version][`${codigo}.${c + 1}.${id[1]}`]
        if (errata) {
          if (!t.includes(errata[0])) throw new Error(`${version} ${codigo}.${c + 1}.${id[1]}: ya no tiene «${errata[0]}»`)
          t = t.replace(...errata)
        }
        versos[id[1] - 1] = t
        for (let v = +id[1]; v < +(id[2] ?? 0); v++) versos[v] = 0
      }
      return Array.from(versos, (t, v) => {
        if (t === 0) return 0
        if (!t) huecos.push(`${codigo}.${c + 1}.${v + 1}`)
        return t || ''
      })
    })
    if (caps.length !== capitulos) throw new Error(`${version} ${codigo}: ${caps.length} capítulos, esperaba ${capitulos}`)
    total += caps.flat().length
    await writeFile(new URL(`${codigo}.json`, destino), JSON.stringify(caps))
  }
  await writeFile(new URL('titulos.json', destino), JSON.stringify(titulos))
  console.log(version, total, 'versículos; vacíos:', huecos.join(' ') || 'ninguno')
}
