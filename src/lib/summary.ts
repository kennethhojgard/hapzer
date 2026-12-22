import type { Recipe } from '../types'
import { DEFAULT_PANTRY, guessAisle, inPantry, shopName } from './ingredients'
import { ingredientGrams } from './nutrition'
import { healthOf, proteinOf } from './planner'
import { cookMinutes } from './leftovers'
import { prepAhead } from './prepAhead'
import { STORIES } from '../data/stories'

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
  const hook = STORIES[r.id.replace(/^hz-/, '')]
  const first = hook ?? `${adj ? `${adj} ${kind}` : kind[0].toUpperCase() + kind.slice(1)}${main.length ? ` med ${list(main)}` : ''}.`
  const minutes = cookMinutes(r, all)
  const h = healthOf(r)
  // Siger indledningen allerede noget om tid eller grønt, gentages det ikke
  const saysTime = /minut|hurtig|weekend|søndag|klar på|lang/i.test(first)
  const saysGreen = /grøn|let\b|lettere|sund/i.test(first)
  const rest = r.ingredients.filter((i) => i.leftover).map((i) => i.leftover!)
  const pace = saysTime || rest.length ? '' : minutes <= 30 ? `Klar på ${minutes} minutter.` : minutes > 60 ? 'Sæt god tid af, den er bedst en dag uden travlhed.' : ''
  const health = saysGreen ? '' : h === 3 ? 'Masser af grønt og ikke for fed.' : h === 1 ? 'Mere hygge end hverdag.' : ''
  const second = [pace, health].filter(Boolean).join(' ')
  const extra: string[] = []
  if (r.thermomix && thermomix) extra.push('Kan laves i Thermomix.')
  if (prepAhead(r)) extra.push('Husk at starte dagen før.')
  if (rest.length) extra.push(`Allerbedst, når I har rester af ${list(rest)}.`)
  return [first, second, ...extra].filter(Boolean).join(' ')
}
