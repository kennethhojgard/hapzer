/** Danske helligdage, hvor de fleste har fri fra skole, institution og arbejde */

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Påskedag (gregoriansk kalender) */
const easter = (y: number) => {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4), k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(y, month - 1, day, 12)
}

const cache = new Map<number, Map<string, string>>()

/** Helligdage i året: dato → navn */
export const holidaysOf = (y: number): Map<string, string> => {
  const hit = cache.get(y)
  if (hit) return hit
  const e = easter(y)
  const rel = (n: number) => key(new Date(e.getFullYear(), e.getMonth(), e.getDate() + n, 12))
  const m = new Map<string, string>([
    [`${y}-01-01`, 'Nytårsdag'],
    [rel(-3), 'Skærtorsdag'],
    [rel(-2), 'Langfredag'],
    [rel(0), 'Påskedag'],
    [rel(1), '2. påskedag'],
    [rel(39), 'Kristi himmelfartsdag'],
    [rel(49), 'Pinsedag'],
    [rel(50), '2. pinsedag'],
    [`${y}-06-05`, 'Grundlovsdag'],
    [`${y}-12-24`, 'Juleaften'],
    [`${y}-12-25`, '1. juledag'],
    [`${y}-12-26`, '2. juledag'],
    [`${y}-12-31`, 'Nytårsaften'],
  ])
  cache.set(y, m)
  return m
}

/** Navnet på helligdagen, eller undefined på en almindelig dag. key = YYYY-MM-DD */
export const holidayName = (k: string): string | undefined => holidaysOf(Number(k.slice(0, 4))).get(k)
