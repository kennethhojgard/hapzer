import type { Recipe } from '../types'
import { isLeftoverDish } from './leftovers'
import { inPantry, shopName } from './ingredients'
import { ingredientHas as has } from './fridge'

export interface HomeHit {
  recipe: Recipe
  got: string[]
  missing: string[]
}

/** Retter der bruger noget af det, I har (terms). stock = basisvarer derhjemme, som ikke tæller som "mangler" */
export function homeHits(all: Recipe[], terms: string[], stock: string[], pantry: string[], suitable: (r: Recipe) => boolean): HomeHit[] {
  const out: HomeHit[] = []
  const seen = new Set<string>()
  for (const r of all) {
    if (isLeftoverDish(r)) continue
    // Samme ret kan findes både som jeres egen og i kogebogen
    const t = r.title.toLowerCase()
    if (!suitable(r) || seen.has(t)) continue
    seen.add(t)
    const got = new Set<string>()
    const missing: string[] = []
    for (const ing of r.ingredients) {
      if (ing.leftover) continue
      const clean = shopName(ing.name)
      const name = clean.name
      if (!name || inPantry(name, pantry) || inPantry(ing.name, pantry)) continue
      const match = terms.find((w) => has(name, w) || has(ing.name, w))
      if (match) got.add(match)
      else if (stock.some((w) => has(name, w) || has(ing.name, w))) continue
      // Krydderier og urter står ikke som "mangler": dem har man som regel, eller kan undvære
      else if (!clean.spice && !missing.includes(name)) missing.push(name)
    }
    if (got.size) out.push({ recipe: r, got: [...got], missing })
  }
  // Færrest ting at købe først; ved lige mange: flest af jeres ting brugt
  return out.sort((a, b) => a.missing.length - b.missing.length || b.got.length - a.got.length || a.recipe.title.localeCompare(b.recipe.title, 'da')).slice(0, 40)
}
