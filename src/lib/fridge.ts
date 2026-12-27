import type { FreezerItem, Recipe } from '../types'
import { parseIngredientLine, shopName } from './ingredients'

/** "gulerødder" finder også "gulerod" i en opskrift: sammenlign på ordets stamme */
/** Uregelmæssige flertal: gulerod/gulerødder */
const IRREGULAR: Record<string, string> = { gulerødder: 'gulerod', gulerødderne: 'gulerod', guleroden: 'gulerod' }
const stem = (w: string) => IRREGULAR[w] ?? (w.length >= 5 ? w.replace(/(erne|ene|er|e|r)$/, '') : w)
const split = (t: string) => t.toLowerCase().split(/[\s,()/-]+/).filter(Boolean)

/** Alle ord i søgningen skal passe på starten af et ord, så "hakket oksekød" finder "oksekød, hakket", og "ris" ikke finder "frisk" */
export const ingredientHas = (ingredient: string, term: string) => {
  const parts = split(ingredient)
  return split(term).every((word) => {
    const s = stem(word)
    return parts.some((x) => x.startsWith(word) || (s.length >= 3 && x.startsWith(s)))
  })
}

/** Strengere: hele ord (også flertal), så "ris" ikke passer på "risnudler" og "mælk" ikke på "kokosmælk". Bruges når noget springes over på indkøbslisten */
export const homeHas = (ingredient: string, term: string) => {
  const parts = split(shopName(ingredient).name || ingredient)
  const same = (x: string, w: string) => x === w || stem(x) === stem(w) || x === w + 'e' || x === w + 'er' || x === w + 'r' || w === x + 'e' || w === x + 'er' || w === x + 'r'
  const words = split(term)
  return words.length > 0 && words.every((w) => parts.some((x) => same(x, w)))
}

/**
 * Overbegreber: har I "pasta" derhjemme, kan det bruges i stedet for fusilli, penne osv. (Kenneth 27/12).
 * Kun ting, der kan bytte direkte. Risottoris, sushiris, grødris, sesamolie og særlige eddiker er ikke med
 */
export const PARENTS: Record<string, string[]> = {
  pasta: ['spaghetti', 'fusilli', 'penne', 'linguine', 'tagliatelle', 'rigatoni', 'farfalle', 'makaroni', 'pappardelle', 'fettuccine', 'conchiglie', 'tortiglioni', 'paccheri', 'bucatini', 'casarecce', 'orecchiette', 'spaghettini', 'pastaskruer', 'fuldkornspasta'],
  ris: ['jasminris', 'basmatiris', 'langkornet ris', 'parboiled ris', 'fuldkornsris', 'brune ris'],
  nudler: ['ægnudler', 'hvedenudler', 'risnudler', 'udon', 'ramennudler', 'mie nudler'],
  tortillas: ['hvedetortillas', 'tortillawraps', 'wraps'],
  'hakkede tomater': ['flåede tomater', 'tomater, dåse', 'tomater på dåse'],
  olie: ['vegetabilsk olie', 'rapsolie', 'solsikkeolie', 'neutral olie', 'madolie'],
  olivenolie: ['ekstra jomfruolivenolie', 'jomfruolivenolie'],
  citroner: ['citronsaft', 'citron'],
  kartofler: ['nye kartofler', 'små kartofler', 'faste kartofler', 'melede kartofler', 'bagekartofler'],
  bouillonterninger: ['bouillonterning', 'grøntsagsbouillon', 'hønsebouillon', 'kyllingebouillon', 'oksebouillon', 'bouillon'],
  'revet ost': ['revet cheddar', 'revet mozzarella', 'pizzaost', 'pizzatopping'],
  yoghurt: ['yoghurt naturel', 'græsk yoghurt', 'tyrkisk yoghurt'],
  'frosne ærter': ['ærter, frost', 'ærter'],
  rasp: ['panko'],
  eddike: ['lagereddike', 'husholdningseddike', 'hvid eddike'],
}

/** Har I overbegrebet derhjemme ("pasta"), når retten skal bruge en bestemt slags ("fusilli")? */
export const parentAtHome = (name: string, homeWords: string[]): string | undefined => {
  for (const [parent, kids] of Object.entries(PARENTS)) {
    if (!homeWords.some((w) => w.toLowerCase() === parent)) continue
    if (kids.some((k) => homeHas(name, k))) return parent
  }
  return undefined
}

/** Navnet man søger på: "500 g hakket oksekød" → "hakket oksekød" */
export const freezerTerm = (line: string) => shopName(parseIngredientLine(line).name).name.toLowerCase()

/** Bruger retten noget, der ligger i fryseren? (rester tæller ikke, dem har man fra dagene før) */
export const usesTerm = (r: Recipe, term: string) =>
  !!term && r.ingredients.some((i) => !i.leftover && (ingredientHas(i.name, term) || ingredientHas(shopName(i.name).name, term)))

export interface FreezerUse {
  term: string
  /** Dage i fryseren */
  days: number
}

export const freezerUses = (items: FreezerItem[] | undefined, today: string): FreezerUse[] =>
  (items ?? []).map((it) => ({ term: freezerTerm(it.line), days: Math.max(0, Math.round((Date.parse(today) - Date.parse(it.added)) / 86_400_000)) })).filter((u) => u.term)

/** Det, I har skrevet under "I køleskabet" (gemmes kun på denne telefon) */
export const FRIDGE_KEY = 'hapzer:fridge'
export const loadFridge = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(FRIDGE_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** Det, I har skrevet under "I skabet": ris, pasta, dåser og det tørre (kun på denne telefon) */
export const CUPBOARD_KEY = 'hapzer:cupboard'
export const loadCupboard = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(CUPBOARD_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}
/** Køleskab + skab: alt det, I har skrevet, I har derhjemme (fryseren står for sig) */
export const loadHome = (): string[] => [...new Set([...loadFridge(), ...loadCupboard()])]

/** Står varen på indkøbslisten allerede i køleskabet eller fryseren? Kun en påmindelse, styrer ikke madplanen */
export const atHome = (name: string, fridge: string[], freezer: FreezerItem[] | undefined): 'køl' | 'fryser' | undefined => {
  const n = shopName(name).name || name
  // Også sammensatte ord: "fløde" passer på "madlavningsfløde"
  const has = (t: string) => ingredientHas(n, t) || (t.length >= 4 && !t.includes(' ') && n.toLowerCase().split(/\s+/).some((x) => x.endsWith(t)))
  if (fridge.some((w) => has(w.toLowerCase()))) return 'køl'
  if ((freezer ?? []).some((it) => {
    const t = freezerTerm(it.line)
    return !!t && has(t)
  })) return 'fryser'
  return undefined
}
