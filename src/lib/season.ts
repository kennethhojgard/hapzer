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
]
  .map(([k, m]) => [k, m] as [string, number[]])
  .sort((a, b) => b[0].length - a[0].length)

// Varer på dåse, frost eller tørret følger ikke sæsonen
const preserved = ['dåse', 'frossen', 'flåede', 'hakkede tomater', 'tomatpuré', 'passata', 'soltørrede', 'frosne', 'frost', 'tørrede', 'kidney', 'sorte bønner', 'hvide bønner', 'bønnespirer', 'karrypasta', 'syltede', 'cherrytomater på glas', 'pesto', 'kikærter', 'gule ærter', 'flækærter', 'glas', 'granatæble', 'kerner', 'ribsgelé']

const seasonOf = (name: string) => {
  const n = name.toLowerCase()
  if (preserved.some((p) => n.includes(p))) return undefined
  // "and" kun som eget ord, ellers rammer vi fx "mandler"
  return seasonTable.find(([k]) => (k === 'and' ? /(^|\s)and(e|ebryst|elår|esteg)?(\s|$)/.test(n) : n.includes(k)))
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
