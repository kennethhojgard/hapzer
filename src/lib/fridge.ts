import type { FreezerItem, Recipe, Settings } from '../types'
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

/**
 * Køleskab og skab ligger i husstandens indstillinger (settings.fridge og settings.cupboard) og deles som fryseren.
 * Før 28/12 lå de kun på den enkelte enhed under nøglerne her. Det, der stadig ligger der, vises sammen med
 * husstandens liste, indtil sync/ har set, at det er kommet med på kontoen (se settleOldHome).
 */
type HomeList = 'fridge' | 'cupboard'
const OLD_KEYS: Record<HomeList, string> = { fridge: 'hapzer:fridge', cupboard: 'hapzer:cupboard' }
const LISTS: HomeList[] = ['fridge', 'cupboard']

const readOld = (list: HomeList): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(OLD_KEYS[list]) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}
const writeOld = (list: HomeList, words: string[]) => {
  if (words.length) localStorage.setItem(OLD_KEYS[list], JSON.stringify(words))
  else localStorage.removeItem(OLD_KEYS[list])
}
const wordsOf = (s: Settings, list: HomeList): string[] => [...new Set([...(s[list] ?? []), ...readOld(list)])]

/** Det, I har skrevet under "I køleskabet" */
export const fridgeOf = (s: Settings): string[] => wordsOf(s, 'fridge')
/** Det, I har skrevet under "I skabet": ris, pasta, dåser og det tørre */
export const cupboardOf = (s: Settings): string[] => wordsOf(s, 'cupboard')
/** Køleskab + skab: alt det, I har skrevet, I har derhjemme (fryseren står for sig) */
export const homeOf = (s: Settings): string[] => [...new Set([...fridgeOf(s), ...cupboardOf(s)])]

/** Er noget fjernet fra listen, skal det heller ikke komme igen fra enhedens gamle liste */
export const forgetOld = (list: HomeList, kept: string[]) => {
  const old = readOld(list)
  if (old.length) writeOld(list, old.filter((w) => kept.includes(w)))
}

/** Glem enhedens gamle lister helt (når alle data nulstilles) */
export const clearOldHome = () => LISTS.forEach((l) => writeOld(l, []))

/**
 * Saml enhedens gamle lister med husstandens. onAccount er det, databasen har lige nu. Den gamle liste slettes først,
 * når alt fra den står på kontoen, så to telefoner, der flytter samtidig, ikke kan overskrive hinanden.
 * Giver det, der skal gemmes på kontoen, eller null når der ikke mangler noget
 */
export const settleOldHome = (onAccount: Partial<Settings> | undefined, now: Settings): Partial<Settings> | null => {
  const patch: Partial<Settings> = {}
  for (const list of LISTS) {
    const old = readOld(list)
    if (!old.length) continue
    if (old.every((w) => onAccount?.[list]?.includes(w))) writeOld(list, [])
    else if (old.some((w) => !now[list]?.includes(w))) patch[list] = wordsOf(now, list)
  }
  return Object.keys(patch).length ? patch : null
}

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
