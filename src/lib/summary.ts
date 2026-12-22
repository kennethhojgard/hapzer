import type { Recipe } from '../types'
import { DEFAULT_PANTRY, guessAisle, inPantry, shopName } from './ingredients'
import { ingredientGrams } from './nutrition'
import { healthOf, proteinOf } from './planner'
import { cookMinutes } from './leftovers'
import { prepAhead } from './prepAhead'

const ADJ: Record<string, string> = { Thai: 'Thailandsk' }
/** Det smager ikke af noget særligt, så det nævnes ikke som hovedingrediens */
const PLAIN = /^(vand|løg|hvidløg|olie|smør|salt|peber|sukker|mel|hvedemel|bouillon|citronsaft|majsstivelse|persille|purløg|dild|koriander|basilikum|mynte|timian|rosmarin|salvie|estragon|krydderurter|forårsløg)$/

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} og ${xs[xs.length - 1]}`)

/** De 2-3 ingredienser der fylder mest, fx "kyllingebryst, pasta og fløde" */
export function mainIngredients(r: Recipe, max = 3): string[] {
  const seen = new Set<string>()
  return r.ingredients
    .filter((i) => !i.leftover)
    .map((i) => ({ name: shopName(i.name), grams: ingredientGrams(i) }))
    .filter(({ name }) => !name.spice && !PLAIN.test(name.name) && !inPantry(name.name, DEFAULT_PANTRY) && guessAisle(name.name) !== 'krydderier')
    .sort((a, b) => b.grams - a.grams)
    .map(({ name }) => name.name.replace(/\s+(uden|med) (skind|ben)\b.*$/, ''))
    .filter((n) => (seen.has(n) ? false : (seen.add(n), true)))
    .slice(0, max)
}

/**
 * "Kort fortalt" om en ret: hvad den er, hvor lang tid den tager, hvad den
 * koster, og om der er noget særligt (Thermomix, forarbejde, rester).
 */
export function shortStory(r: Recipe, all: Recipe[], thermomix = true): string {
  const p = proteinOf(r)
  const kind = p === 'vegetar' ? 'vegetarret' : p === 'fisk' || p === 'skaldyr' ? 'fiskeret' : 'ret'
  const adj = ADJ[r.cuisine] ?? r.cuisine
  const main = mainIngredients(r)
  const first = `${adj ? `${adj} ${kind}` : kind[0].toUpperCase() + kind.slice(1)}${main.length ? ` med ${list(main)}` : ''}.`
  const minutes = cookMinutes(r, all)
  const h = healthOf(r)
  const pace = minutes <= 30 ? 'Hurtig at lave, så den passer til en travl hverdag.' : minutes > 60 ? 'Tager lidt tid, så den passer bedst til en weekend.' : ''
  const health = h === 3 ? 'Meget grønt og ikke for fed.' : h === 1 ? 'Mere hyggemad end hverdagsmad.' : ''
  const second = [pace, health].filter(Boolean).join(' ')
  const extra: string[] = []
  if (r.thermomix && thermomix) extra.push('Laves i Thermomix.')
  if (prepAhead(r)) extra.push('Kræver lidt forarbejde dagen før.')
  const rest = r.ingredients.filter((i) => i.leftover).map((i) => i.leftover!)
  if (rest.length) extra.push(`Er nem at lave, hvis I har rester af ${list(rest)}.`)
  return [first, second, ...extra].filter(Boolean).join(' ')
}
