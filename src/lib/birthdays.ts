import type { Person } from '../types'

/**
 * Fødselsdage i madplanen. De kommer to steder fra:
 * - Google Kalender: begivenheder af typen "birthday" (fra Google Kontakter) og heldagsbegivenheder
 *   som "Annas fødselsdag", "Anna fylder 40", "Fødselsdag: Anna" eller "🎂 Anna".
 * - Husstandens egne personer med fødselsdato (Profil → Husstanden).
 *
 * Fødselsdage fra kalenderen gemmes i husstandens indstillinger under dag og måned (MM-DD),
 * så alle i husstanden ser flaget, også dem der ikke har forbundet Google.
 */

export interface Birthday {
  name: string
  /** Alder på dagen, hvis vi kender fødselsåret */
  age?: number
}

const WORD = /f[øo]dselsdag|birthday|b-?day|geburtstag/i

/** Er en kalenderbegivenhed en fødselsdag? Tidsbestemte fester tæller ikke, kun selve dagen */
export function isBirthdayEvent(title: string, eventType?: string, allDay = true) {
  if (eventType === 'birthday') return true
  if (!allDay) return false
  if (/fødselsdagsfest|børnefødselsdag|fødselsdagsgave|reception/i.test(title)) return false
  return WORD.test(title) || /🎂|🎉🎈|\bfylder\s+\d+/i.test(title)
}

/** Fjern genitiv: "Annas" → "Anna", "Lars'" → "Lars", "Anna's" → "Anna" */
function stripGenitive(name: string, known: string[]) {
  const n = name.trim()
  if (/['’]s$/i.test(n)) return n.slice(0, -2)
  if (/['’]$/.test(n)) return n.slice(0, -1)
  if (known.some((k) => k.toLowerCase() === n.toLowerCase())) return n
  const without = n.replace(/s$/i, '')
  if (known.some((k) => k.toLowerCase() === without.toLowerCase())) return without
  // Danske navne på -s står typisk med apostrof; uden apostrof er -s oftest genitiv
  return n.length > 3 && /s$/i.test(n) ? without : n
}

/**
 * Lykønskninger og andet, der ikke er et navn. Google lægger fx "Tillykke med fødselsdagen!"
 * i kalenderen på ens egen fødselsdag
 */
export const notAName = (name: string) => !name.trim() || /tillykke|hurra|happy|congrat|!|^f[øo]dselsdag(en)?$|^en$/i.test(name.trim())

/**
 * Kun navnet: "Anna har fødselsdag" → "Anna". Bruges også, når flaget vises, fordi hele sætningen
 * kan ligge gemt som navn i husstandens indstillinger fra før
 */
export const cleanName = (name: string) => name.replace(/\s+(har|holder|fejrer)(\s+(sin\s+)?f[øo]dselsdag.*)?$/i, '').trim()

/** Find navnet i titlen, fx "Annas fødselsdag" → "Anna". Tom tekst, hvis titlen ikke nævner et navn */
export const birthdayName = (title: string, known: string[] = []) => cleanName(nameInTitle(title, known))

function nameInTitle(title: string, known: string[]): string {
  if (/^\W*(tillykke|hurra|happy birthday!?\W*$)/i.test(title.trim())) return ''
  let t = title
    .replace(/🇩🇰|[🎂🎉🎈🥳]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  // "Anna fylder 40" / "Anna 40 år"
  let m = t.match(/^(.+?)\s+(fylder\s+\d+|\d+\s*år)\b/i)
  if (m) return stripGenitive(m[1], known)
  // "Fødselsdag: Anna" / "Fødselsdag - Anna" / "Birthday Anna" / "Happy birthday Anna"
  m = t.match(/^(?:happy\s+)?(?:f[øo]dselsdag|birthday|b-?day)\s*(?:[:\-–]|til|for|hos)?\s*(.+)$/i)
  if (m && m[1]) return stripGenitive(m[1], known)
  // "Annas fødselsdag" / "Anna's birthday"
  m = t.match(/^(.+?)\s*(?:f[øo]dselsdag|birthday|b-?day|geburtstag)\b/i)
  if (m && m[1]) return stripGenitive(m[1], known)
  t = t.replace(WORD, '').trim()
  return notAName(t) ? '' : t
}

const mmdd = (key: string) => key.slice(5)

/** Husstandens egne fødselsdage og dem fra kalenderen på en given dato (YYYY-MM-DD) */
export function birthdaysOn(key: string, people: Person[] | undefined, fromCalendar: Record<string, string[]> | undefined): Birthday[] {
  const out: Birthday[] = []
  const year = Number(key.slice(0, 4))
  for (const p of people ?? []) {
    if (!p.birthDate || mmdd(p.birthDate) !== mmdd(key)) continue
    const age = year - Number(p.birthDate.slice(0, 4))
    out.push({ name: p.name, age: age > 0 ? age : undefined })
  }
  // 29. februar fejres 28. februar i år uden skuddag
  const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
  const extra = mmdd(key) === '02-28' && !isLeap(year) ? (fromCalendar?.['02-29'] ?? []) : []
  for (const saved of [...(fromCalendar?.[mmdd(key)] ?? []), ...extra]) {
    const name = cleanName(saved)
    if (notAName(name)) continue
    if (!out.some((b) => sameName(b.name, name))) out.push({ name })
  }
  return out
}

/** "Anna" og "Anna Hansen" er samme person */
const sameName = (a: string, b: string) => {
  const x = a.toLowerCase().trim()
  const y = b.toLowerCase().trim()
  return x === y || x.split(' ')[0] === y.split(' ')[0]
}

/** Kort tekst til flaget, fx "Anna fylder 40" eller "Anna og Bo" */
export function birthdayLabel(list: Birthday[]) {
  if (list.length === 1) {
    const b = list[0]
    return b.age ? `${b.name} fylder ${b.age}` : `${b.name} har fødselsdag`
  }
  const names = list.map((b) => b.name)
  return `${names.slice(0, -1).join(', ')} og ${names[names.length - 1]} har fødselsdag`
}
