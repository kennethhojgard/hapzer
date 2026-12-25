import type { Recipe } from '../types'

/**
 * Danske sæsonvarer: hvornår de er dansk dyrket eller fanget og bedst og billigst.
 * Varer der er der hele året (løg, kartofler, citron, ingefær ...) står ikke her og tæller ikke med.
 * Længste nøgleord vinder, så "nye kartofler" ikke rammer noget andet.
 */
const range = (from: number, to: number) => {
  const out: number[] = []
  for (let m = from; ; m = (m % 12) + 1) {
    out.push(m)
    if (m === to) break
  }
  return out
}

const seasonTable: [string, number[]][] = [
  ['grønkål', range(10, 3)],
  ['rosenkål', range(10, 2)],
  ['rødkål', range(9, 3)],
  ['spidskål', range(6, 10)],
  ['savojkål', range(9, 3)],
  ['hvidkål', range(9, 4)],
  ['torskerogn', range(1, 3)],
  ['porre', range(8, 4)],
  ['knoldselleri', range(9, 4)],
  ['selleri', range(9, 4)],
  ['pastinak', range(9, 4)],
  ['persillerod', range(9, 3)],
  ['jordskok', range(10, 3)],
  ['rodfrugt', range(9, 4)],
  ['rødbede', range(7, 3)],
  ['græskar', range(9, 11)],
  ['butternut', range(9, 12)],
  ['nye kartofler', range(6, 7)],
  ['asparges', range(5, 6)],
  ['rabarber', range(4, 7)],
  ['ramsløg', range(3, 5)],
  ['brændenælde', range(3, 5)],
  ['purløg', range(4, 9)],
  ['forårsløg', range(4, 8)],
  ['hornfisk', range(4, 5)],
  ['stenbiderrogn', range(2, 4)],
  ['spinat', range(4, 10)],
  ['ærter', range(6, 8)],
  ['bønner', range(7, 9)],
  ['squash', range(7, 9)],
  ['aubergine', range(7, 9)],
  ['tomat', range(6, 9)],
  ['agurk', range(5, 9)],
  ['salat', range(5, 10)],
  ['broccoli', range(6, 10)],
  ['blomkål', range(6, 10)],
  ['majs', range(8, 9)],
  ['peberfrugt', range(7, 10)],
  ['jordbær', range(6, 8)],
  ['hindbær', range(7, 8)],
  ['blåbær', range(7, 8)],
  ['æble', range(8, 3)],
  ['pære', range(8, 11)],
  ['kantarel', range(7, 10)],
  ['svampe', range(8, 11)],
  ['dild', range(6, 9)],
  ['radise', range(5, 9)],
  ['rødspætte', range(5, 8)],
  ['sild', range(6, 9)],
  ['makrel', range(6, 9)],
  ['torsk', range(10, 3)],
  ['muslinger', range(9, 4)],
  ['jomfruhummer', range(4, 9)],
  ['and', [11, 12]],
  // Danske gulerødder: nye fra juni, lagergulerødder holder til april. Importen tager over i maj
  ['gulerødder', range(6, 4)],
  ['hokkaido', range(9, 11)],
  ['kålrabi', range(6, 10)],
  ['fennikel', range(7, 10)],
  ['kirsebær', range(7, 8)],
  ['blommer', range(8, 9)],
  ['solbær', range(7, 8)],
  ['ribs', range(7, 8)],
  ['stikkelsbær', range(6, 7)],
  ['brombær', range(8, 9)],
]
  .map(([k, m]) => [k, m] as [string, number[]])
  .sort((a, b) => b[0].length - a[0].length)

// Varer på dåse, frost eller tørret følger ikke sæsonen
const preserved = ['dåse', 'frossen', 'flåede', 'hakkede tomater', 'tomatpuré', 'passata', 'soltørrede', 'frosne', 'frost', 'tørrede', 'kidney', 'sorte bønner', 'hvide bønner', 'bønnespirer', 'karrypasta', 'syltede', 'cherrytomater på glas', 'pesto', 'kikærter', 'gule ærter', 'flækærter', 'glas', 'granatæble', 'kerner', 'frø', 'ribsgelé']

// Nøgleord, der skal matches mere præcist end "indeholder"
const SPECIAL: Record<string, RegExp> = {
  and: /(^|\s)and(e|ebryst|elår|esteg)?(\s|$)/,
  gulerødder: /gulerod|gulerød/,
  ribs: /(^|\s)ribs(\s|$)/,
  blommer: /(^|\s)blommer?(\s|$)/,
}

const seasonOf = (name: string) => {
  const n = name.toLowerCase()
  if (preserved.some((p) => n.includes(p))) return undefined
  // "and" kun som eget ord, ellers rammer vi fx "mandler"
  return seasonTable.find(([k]) => (k in SPECIAL ? SPECIAL[k].test(n) : n.includes(k)))
}

export interface SeasonInfo {
  /** -1 (helt ude af sæson) til 1 (alt i sæson). 0 hvis intet sæsonafhængigt */
  score: number
  inSeason: string[]
  outOfSeason: string[]
  /** Retten er en sæsonret (fx julemad) og passer til måneden */
  seasonalDish: boolean
  /** Retten er en sæsonret, men hører ikke til nu */
  offSeasonDish: boolean
}

export const monthNamesLong = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december']

/** month er 1-12 */
export function seasonInfo(recipe: Recipe, month: number): SeasonInfo {
  const inSeason: string[] = []
  const outOfSeason: string[] = []
  for (const ing of recipe.ingredients) {
    const hit = seasonOf(`${ing.unit ?? ''} ${ing.name}`)
    if (!hit) continue
    const label = hit[0]
    if (hit[1].includes(month)) {
      if (!inSeason.includes(label)) inSeason.push(label)
    } else if (!outOfSeason.includes(label)) outOfSeason.push(label)
  }
  const n = inSeason.length + outOfSeason.length
  const score = n ? (inSeason.length - outOfSeason.length * 0.8) / n : 0
  const months = recipe.months ?? []
  return {
    score: Math.max(-1, Math.min(1, score)),
    inSeason,
    outOfSeason,
    seasonalDish: months.length > 0 && months.includes(month),
    offSeasonDish: months.length > 0 && !months.includes(month),
  }
}

/** Hvad der er i sæson i en given måned, til visning */
export const inSeasonNow = (month: number) =>
  seasonTable.filter(([, m]) => m.includes(month)).map(([k]) => k).filter((k) => k !== 'and')

export interface SeasonYear {
  /** Andel af rettens sæsonvarer der er i sæson, pr. måned (index 0 = januar) */
  share: number[]
  /** Måneder (1-12) hvor retten er bedst. Tom hvis retten kan laves hele året */
  best: number[]
  /** Sæsonvarer i retten med deres måneder */
  items: { label: string; months: number[] }[]
}

/** Hvornår på året retten er bedst, ud fra sæsonvarer og rettens egne måneder */
export function seasonYear(recipe: Recipe): SeasonYear {
  const items: SeasonYear['items'] = []
  for (const ing of recipe.ingredients) {
    const hit = seasonOf(`${ing.unit ?? ''} ${ing.name}`)
    if (hit && !items.some((i) => i.label === hit[0])) items.push({ label: hit[0], months: hit[1] })
  }
  const dish = recipe.months ?? []
  const parts = items.length + (dish.length ? 1 : 0)
  const share = Array.from({ length: 12 }, (_, i) => {
    if (!parts) return 0
    const m = i + 1
    return (items.filter((x) => x.months.includes(m)).length + (dish.includes(m) ? 1 : 0)) / parts
  })
  const top = Math.max(...share)
  const best = top > 0 && share.some((s) => s < top) ? share.map((s, i) => (s === top ? i + 1 : 0)).filter(Boolean) : []
  return { share, best, items }
}

/** "oktober-marts", "november og december" eller "juni" for en liste af måneder (1-12) */
export function monthSpan(months: number[]): string {
  if (!months.length) return ''
  const set = new Set(months)
  // Find løb af sammenhængende måneder, også hen over nytår
  const starts = months.filter((m) => !set.has(((m + 10) % 12) + 1))
  if (!starts.length) return 'hele året'
  const runs = starts
    .sort((a, b) => a - b)
    .map((s) => {
      let e = s
      while (set.has((e % 12) + 1)) e = (e % 12) + 1
      return s === e ? monthNamesLong[s - 1] : `${monthNamesLong[s - 1]}–${monthNamesLong[e - 1]}`
    })
  return runs.length > 1 ? `${runs.slice(0, -1).join(', ')} og ${runs[runs.length - 1]}` : runs[0]
}

const rank = (tag?: string) => (tag === 'Ny' ? 0 : tag === 'Sidste chance' ? 1 : 2)

/** Sæsonvarer i en måned (1-12), med "Ny" hvis sæsonen lige er startet og "Sidste chance" hvis den slutter */
export function seasonItems(month: number): { label: string; months: number[]; tag?: 'Ny' | 'Sidste chance' }[] {
  const prev = ((month + 10) % 12) + 1
  const next = (month % 12) + 1
  return seasonTable
    .filter(([k, m]) => k !== 'and' && m.includes(month))
    .map(([k, m]) => ({ label: k, months: m, tag: m.length >= 12 ? undefined : !m.includes(prev) ? ('Ny' as const) : !m.includes(next) ? ('Sidste chance' as const) : undefined }))
    // Ny først, så Sidste chance, så resten. Alfabetisk inden for hver gruppe
    .sort((a, b) => rank(a.tag) - rank(b.tag) || a.label.localeCompare(b.label, 'da'))
}

/** Månederne (1-12) hvor en råvare er i dansk sæson, eller undefined hvis den ikke følger sæsonen */
export const ingredientSeason = (name: string): { label: string; months: number[] } | undefined => {
  const hit = seasonOf(name)
  return hit ? { label: hit[0], months: hit[1] } : undefined
}
