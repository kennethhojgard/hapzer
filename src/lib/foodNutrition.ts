import type { Ingredient, Recipe } from '../types'
import { foodFor, type Food } from '../data/foods'
import { gramsOf } from './nutrition'

export type Nutrients = Omit<Food, 'name' | 'piece' | 'fridaId'>

const keys: (keyof Nutrients)[] = ['kcal', 'protein', 'fat', 'carbs', 'fiber', 'vitC', 'vitD', 'b12', 'folate', 'iron', 'calcium']

const zero = (): Nutrients => Object.fromEntries(keys.map((k) => [k, 0])) as unknown as Nutrients

/** Næringsindhold i en ingredienslinje, fx "500 g hakket oksekød". undefined hvis varen er ukendt */
export const ingredientNutrients = (ing: Ingredient): { grams: number; n: Nutrients } | undefined => {
  const f = foodFor(ing.name)
  if (!f) return undefined
  const grams = gramsOf(ing, f.piece)
  const n = zero()
  // -1 = ingen måling i databasen, tæller som 0
  for (const k of keys) n[k] = (Math.max(0, f[k]) * grams) / 100
  return { grams, n }
}

export interface RecipeNutrients {
  /** Pr. voksenportion */
  perPortion: Nutrients
  /** Andel af ingredienserne vi har data for (0-1) */
  coverage: number
}

const cache = new WeakMap<Recipe, RecipeNutrients>()

/** Omtrentligt næringsindhold pr. voksenportion af en ret */
export const recipeNutrients = (r: Recipe): RecipeNutrients => {
  const hit = cache.get(r)
  if (hit) return hit
  const sum = zero()
  let known = 0
  // Salt, peber og krydderier tæller ikke med i dækningen
  const counted = r.ingredients.filter((i) => !/\b(salt|peber|krydderi|karry|spidskommen|kanel|muskat|oregano|timian|laurbær|paprika$)/i.test(i.name))
  for (const ing of r.ingredients) {
    const x = ingredientNutrients(ing)
    if (!x) continue
    if (counted.includes(ing)) known++
    for (const k of keys) sum[k] += x.n[k]
  }
  const s = r.servings || 1
  for (const k of keys) sum[k] /= s
  const out = { perPortion: sum, coverage: counted.length ? known / counted.length : 0 }
  cache.set(r, out)
  return out
}
