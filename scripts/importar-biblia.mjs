// Convierte los USFX de open-bibles en un JSON por libro: [[v1, v2, …], …] por capítulo.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { LIBROS } from '../src/datos/libros.js'

const ORIGEN = 'https://raw.githubusercontent.com/seven1m/open-bibles/master/'
const VERSIONES = { rv1909: 'spa-rv1909.usfx.xml', vbl: 'spa-vbl.usfx.xml' }
const raiz = new URL('../', import.meta.url)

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

for (const [version, archivo] of Object.entries(VERSIONES)) {
  const local = new URL(`.fuentes/${archivo}`, raiz)
  if (!existsSync(local)) {
    await mkdir(new URL('.fuentes/', raiz), { recursive: true })
    const r = await fetch(ORIGEN + archivo)
    if (!r.ok) throw new Error(`${archivo}: HTTP ${r.status}`)
    await writeFile(local, await r.text())
  }
  const xml = await readFile(local, 'utf8')
  const destino = new URL(`public/biblia/${version}/`, raiz)
  await mkdir(destino, { recursive: true })
  let total = 0
  const huecos = []
  const titulos = {}
  for (const { codigo, capitulos } of LIBROS) {
    const libro = xml.match(new RegExp(`<book id="${codigo}">([\\s\\S]*?)</book>`))?.[1]
    if (!libro) throw new Error(`Falta ${codigo} en ${version}`)
    const caps = libro.split(/<c id="\d+"\s*\/>/).slice(1).map((cap, c) => {
      const versos = []
      const d = codigo === 'PSA' && cap.match(/<d\b[^>]*>([\s\S]*?)<\/d>/)
      if (d) titulos[c + 1] = limpiar(d[1])
      for (const parte of cap.split(/(?=<v id=")/)) {
        const id = parte.match(/^<v id="(\d+)/)
        if (!id) continue
        let t = limpiar(parte)
        if (version === 'rv1909') {
          t = ortografia1909(t)
          const acrostico = codigo === 'PSA' && c === 118 && id[1] % 8 === 1
          if (id[1] === '1' || acrostico) {
            const [titulo, resto] = capitular(t, codigo === 'PSA')
            if (titulo) titulos[c + 1] = titulo
            t = resto
          }
          if (['LUK.1.5', 'LUK.17.1', 'PRO.10.1'].includes(`${codigo}.${c + 1}.${id[1]}`)) {
            t = t.replace(/(?<!\p{L})(HUBO|A SUS|EL)(?!\p{L})/u, (w) => SUELTAS[w])
          }
        }
        versos[id[1] - 1] = t
      }
      return Array.from(versos, (t, v) => {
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
