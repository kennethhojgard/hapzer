import type { Recipe } from '../types'
import { packNeed } from './buyable'
import { shopName } from './ingredients'
import { isLeftoverDish } from './leftovers'

/**
 * En ret, der bruger resten af en åbnet pakke (fx 2 dl fløde), så den ikke ender i skraldespanden.
 * Vælger den ret, hvis forbrug ligger tættest på resten. Retter der allerede er i madplanen springes over.
 */
export const restIdea = (key: string, restX: number, recipes: Recipe[], skip: Set<string>, ok: (r: Recipe) => boolean, servings = 4): Recipe | undefined => {
  let best: Recipe | undefined
  let bestScore = Infinity
  for (const r of recipes) {
    if (skip.has(r.id) || isLeftoverDish(r) || !ok(r)) continue
    let x = 0
    for (const i of r.ingredients) {
      if (i.leftover) continue
      const n = packNeed(shopName(i.name).name, i.amount != null ? (i.amount * servings) / (r.servings || 1) : undefined, i.unit)
      if (n?.key === key) x += n.x
    }
    if (x < restX * 0.4 || x > restX * 1.25) continue
    const score = Math.abs(x - restX) / restX - (r.favorite ? 0.15 : 0)
    if (score < bestScore) {
      bestScore = score
      best = r
    }
  }
  return best
}
