import type { MealPlan, Recipe } from '../types'
import type { Ratings } from './taste'
import { isLeftoverDish } from './leftovers'

/**
 * Ugens udfordring: en ret I aldrig har smagt, helst fra et køkken der også er nyt for jer.
 * Den hører til madplanen: står der allerede en ny ret i ugen (madplanen lægger selv en ind),
 * er det den. Ellers foreslås en, som man kan lægge ind på en af ugens dage.
 */
export interface Challenge {
  recipe: Recipe
  /** Dagen i madplanen (YYYY-MM-DD), hvis den står der */
  dateKey?: string
  /** Køkkenet er også nyt for jer */
  newCuisine: boolean
}

export function weekChallenge(
  recipes: Recipe[],
  ratings: Ratings | undefined,
  plan: MealPlan,
  weekKeys: string[],
  suitable: (r: Recipe) => boolean = () => true,
): Challenge | undefined {
  const monday = weekKeys[0]
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const inWeek = new Set(weekKeys.map((k) => plan[k]?.recipeId).filter(Boolean) as string[])
  // Smagt før ugen: har været på madplanen før, eller er bedømt uden at stå i ugen
  const tried = new Set<string>()
  for (const [k, m] of Object.entries(plan)) if (m.recipeId && k < monday) tried.add(m.recipeId)
  for (const [id, v] of Object.entries(ratings ?? {})) if (!inWeek.has(id) && Object.keys(v).length) tried.add(id)
  const triedCuisines = new Set([...tried].map((id) => byId.get(id)?.cuisine).filter(Boolean) as string[])

  // 1) En ny ret der allerede står i ugens madplan
  const planned = weekKeys
    .map((k) => ({ k, r: plan[k]?.recipeId ? byId.get(plan[k]!.recipeId!) : undefined }))
    .filter((x): x is { k: string; r: Recipe } => !!x.r && !isLeftoverDish(x.r) && !tried.has(x.r.id) && !plan[x.k]?.away)
  const best = planned.find((x) => !triedCuisines.has(x.r.cuisine)) ?? planned[0]
  if (best) return { recipe: best.r, dateKey: best.k, newCuisine: !triedCuisines.has(best.r.cuisine) }

  // 2) Ellers et forslag, der skifter hver uge
  recipes = recipes.filter((r) => !isLeftoverDish(r))
  const fresh = recipes.filter((r) => !triedCuisines.has(r.cuisine) && !tried.has(r.id) && suitable(r))
  const pool = fresh.length ? fresh : recipes.filter((r) => !tried.has(r.id) && suitable(r))
  if (!pool.length) return undefined
  const week = Math.floor(new Date(monday + 'T12:00').getTime() / (7 * 86400000))
  const recipe = [...pool].sort((a, b) => a.id.localeCompare(b.id))[week % pool.length]
  return { recipe, newCuisine: !triedCuisines.has(recipe.cuisine) }
}
