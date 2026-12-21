import type { FreezerItem, Recipe } from '../types'
import { parseIngredientLine, shopName } from './ingredients'

/** "gulerødder" finder også "gulerod" i en opskrift: sammenlign på ordets stamme */
const stem = (w: string) => (w.length >= 5 ? w.replace(/(erne|ene|er|e|r)$/, '') : w)
const split = (t: string) => t.toLowerCase().split(/[\s,()/-]+/).filter(Boolean)

/** Alle ord i søgningen skal passe på starten af et ord, så "hakket oksekød" finder "oksekød, hakket", og "ris" ikke finder "frisk" */
export const ingredientHas = (ingredient: string, term: string) => {
  const parts = split(ingredient)
  return split(term).every((word) => {
    const s = stem(word)
    return parts.some((x) => x.startsWith(word) || (s.length >= 3 && x.startsWith(s)))
  })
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
