import type { Ingredient, MealPlan, Recipe } from '../types'
import { addDays, fromKey, toKey } from './dates'
import { priceKeys } from './prices'

/**
 * Rester-retter, dvs. retter med "rester" i navnet (fx "Pasta med mørbradgryde-rester").
 * De giver kun mening dagen efter grundretten, så de står i madplanen, men vises ikke
 * under Opskrifter og foreslås ikke af sig selv.
 */
export const isLeftoverDish = (r: Recipe) => /rester/i.test(r.title)

/**
 * Gør en linje som "rester af kylling (ca. 300 g)" eller
 * "rester af köfte eller 300 g hakket oksekød" til en ingrediens, der kan
 * prissættes og købes, hvis der ikke er rester.
 */
export function leftoverIngredient(line: string, parse: (l: string) => Ingredient): Ingredient {
  const body = line.replace(/^rester\s+(af\s+)?/i, '').trim()
  const [what, alt] = body.split(/\s+eller\s+/i)
  const instead = body.match(/\(i stedet for (?:frisk\s+)?([^)]+)\)/i)?.[1]
  const grams = Number(body.match(/ca\.\s*(\d+)\s*g/i)?.[1] ?? 400)
  const label = what.replace(/\s*\([^)]*\)/g, '').trim()
  if (alt && /\d/.test(alt)) return { ...parse(alt), leftover: label }
  return { name: instead ? instead.trim() : label, amount: grams, unit: 'g', leftover: label }
}

const STOP = new Set(['rester', 'eller', 'med', 'og', 'ris', 'fyld', 'sauce', 'den', 'det', 'til', 'fra', 'hel', 'evt'])
const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[^a-zæøåäöüé]+/)
    .filter((w) => w.length >= 3 && !STOP.has(w))

/**
 * Er der lavet en ret dagene før, som resterne kan komme fra? Fx "kylling"
 * dækkes af "Hel kylling med kartofler" i går.
 */
export function leftoverCovered(ing: Ingredient, dateKey: string, plan: MealPlan, byId: Map<string, Recipe>, days = 4): boolean {
  if (!ing.leftover) return false
  const want = words(ing.leftover)
  if (!want.length) return false
  for (let i = 1; i <= days; i++) {
    const m = plan[toKey(addDays(fromKey(dateKey), -i))]
    const r = m?.recipeId ? byId.get(m.recipeId) : undefined
    if (!r || isLeftoverDish(r)) continue
    const have = words(r.title)
    if (want.some((w) => have.some((t) => t.startsWith(w) || (w.length >= 6 && t.length >= 6 && t.slice(0, 6) === w.slice(0, 6))))) return true
  }
  return false
}

/**
 * Kan resterne købes som en almindelig vare, hvis de ikke findes? Ja for fx
 * "kylling" eller "300 g hakket oksekød", nej for en hel ret som "tikka masala".
 */
export function buyableLeftover(ing: Ingredient): boolean {
  if (!ing.leftover) return true
  const n = ing.name.toLowerCase().trim()
  if (n !== ing.leftover.toLowerCase().trim()) return true
  return priceKeys().includes(n)
}

/** Skal ingrediensen købes til retten på denne dag? */
export const needsBuying = (ing: Ingredient, dateKey: string, plan: MealPlan, byId: Map<string, Recipe>) =>
  !ing.leftover || (!leftoverCovered(ing, dateKey, plan, byId) && buyableLeftover(ing))
