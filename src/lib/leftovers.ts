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
  return leftoverSource(ing, dateKey, plan, byId, days) != null
}

/** Kan retten give rester til ingrediensen? Fx "Hel kylling med rodfrugter" giver rester af kylling */
export function coversLeftover(base: Recipe, ing: Ingredient): boolean {
  if (!ing.leftover || isLeftoverDish(base)) return false
  // Det før "og" er hovedsagen: "gullasch og kartoffelmos" kommer fra en gullasch.
  // Alle ordene skal passe, så "pulled pork" ikke dækkes af "pulled chicken"
  const want = words(ing.leftover.split(/\s+og\s+/i)[0])
  if (!want.length) return false
  const have = words(base.title)
  return want.every((w) => have.some((t) => t.startsWith(w) || (t.length >= 6 && w.startsWith(t.slice(0, -1)))))
}

/** Datoen for den nærmeste ret dagene før, som resterne kan komme fra */
export function leftoverSource(ing: Ingredient, dateKey: string, plan: MealPlan, byId: Map<string, Recipe>, days = 4): string | undefined {
  if (!ing.leftover) return undefined
  for (let i = 1; i <= days; i++) {
    const k = toKey(addDays(fromKey(dateKey), -i))
    const m = plan[k]
    const r = m?.recipeId ? byId.get(m.recipeId) : undefined
    if (r && coversLeftover(r, ing)) return k
  }
  return undefined
}

export interface LeftoverTip {
  /** Hvad der skal gemmes, fx "ca. 300 g kylling" */
  what: string
  /** Dagen resterne skal bruges */
  key: string
  recipe: Recipe
}

/**
 * Hvad skal gemmes fra dagens ret til de kommende dage? Fx "Gem ca. 300 g
 * kylling til torsdag (Albansk suppe)".
 */
export function leftoverTips(dateKey: string, plan: MealPlan, byId: Map<string, Recipe>, days = 4): LeftoverTip[] {
  const out: LeftoverTip[] = []
  for (let i = 1; i <= days; i++) {
    const k = toKey(addDays(fromKey(dateKey), i))
    const m = plan[k]
    const r = m?.recipeId ? byId.get(m.recipeId) : undefined
    if (!r) continue
    for (const ing of r.ingredients) {
      if (!ing.leftover || leftoverSource(ing, k, plan, byId, days) !== dateKey) continue
      const factor = (m!.servings || r.servings) / (r.servings || 1)
      const amt = ing.amount != null ? ing.amount * factor : undefined
      const what =
        ing.unit === 'g' && amt != null
          ? `ca. ${Math.max(50, Math.round(amt / 50) * 50)} g ${ing.leftover}`
          : ing.leftover
      out.push({ what, key: k, recipe: r })
    }
  }
  return out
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
