import type { Recipe, ShoppingItem } from '../types'

const low = (s: string) => s.toLowerCase()

/**
 * Tager én rets varer af indkøbslisten. before og after er madplanens varer med og uden retten (buildPlanItems).
 * En vare, som andre retter også bruger, bliver stående med det, de skal bruge. Det, der allerede er krydset af,
 * og det, der er fjernet eller skrevet på i hånden, røres ikke.
 */
export function withoutDish(list: ShoppingItem[], before: ShoppingItem[], after: ShoppingItem[]): ShoppingItem[] {
  // Samme vare kan stå på flere linjer i hver sin enhed
  const find = (items: ShoppingItem[], i: ShoppingItem) => items.find((x) => low(x.name) === low(i.name) && (x.unit ?? '') === (i.unit ?? ''))
  return list.flatMap((i) => {
    if (i.source !== 'plan' || i.checked) return [i]
    const had = find(before, i)
    if (!had) return [i]
    const left = find(after, i) ?? after.find((x) => low(x.name) === low(i.name) && !find(before, x))
    // Mere på linjen end retterne bruger, fx til madpakker
    const extra = Math.max(0, (i.amount ?? 0) - (had.amount ?? 0))
    if (left) return [left.amount === had.amount && left.unit === had.unit ? i : { ...i, unit: left.unit, amount: left.amount == null ? undefined : left.amount + extra }]
    return extra > (had.amount ?? 0) * 0.01 && had.amount != null ? [{ ...i, amount: extra }] : []
  })
}

/** Varer lagt på direkte fra en opskrift. Ældre varer har ikke opskriften med, så de findes på navnet, én pr. ingrediens */
export function withoutRecipe(list: ShoppingItem[], recipe: Recipe): ShoppingItem[] {
  const own = (i: ShoppingItem) => i.source === 'manual' && !i.checked
  if (list.some((i) => i.recipeId === recipe.id)) return list.filter((i) => !(own(i) && i.recipeId === recipe.id))
  const names = recipe.ingredients.map((x) => low(x.name))
  return list.filter((i) => {
    const at = own(i) && !i.recipeId ? names.indexOf(low(i.name)) : -1
    if (at >= 0) names.splice(at, 1)
    return at < 0
  })
}
