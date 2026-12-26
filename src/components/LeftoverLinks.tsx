import { useMemo } from 'react'
import type { Recipe } from '../types'
import { useRecipes, useSuitable } from '../store'
import { coversLeftover, isLeftoverDish } from '../lib/leftovers'
import { Icon } from './Icon'

/**
 * "Bedst med rester": en ret, der giver rester (fx en hel hamburgerryg), viser retterne, resterne kan blive til,
 * og en ret, der bruger rester, viser hvilke retter de kan komme fra.
 */
export function LeftoverLinks({ recipe, onOpen }: { recipe: Recipe; onOpen?: (id: string) => void }) {
  const recipes = useRecipes()
  const suitable = useSuitable()
  const { gives, from } = useMemo(() => {
    const seen = new Set<string>([recipe.title.toLowerCase()])
    const uniq = (r: Recipe) => {
      const t = r.title.toLowerCase()
      if (seen.has(t)) return false
      seen.add(t)
      return true
    }
    const ok = recipes.filter((r) => r.id !== recipe.id && suitable(r))
    // Retter med "rester" i navnet er gemt i Opskrifter, så de kommer sidst
    const order = (a: Recipe, b: Recipe) => Number(isLeftoverDish(a)) - Number(isLeftoverDish(b))
    const gives = isLeftoverDish(recipe)
      ? []
      : ok
          .filter((r) => r.ingredients.some((i) => coversLeftover(recipe, i)))
          .sort(order)
          .filter(uniq)
          .slice(0, 3)
    const rest = recipe.ingredients.filter((i) => i.leftover)
    const from = rest.length
      ? ok
          .filter((b) => !b.ingredients.some((i) => i.leftover) && rest.some((i) => coversLeftover(b, i)))
          .filter(uniq)
          .slice(0, 3)
      : []
    return { gives, from }
  }, [recipe, recipes, suitable])
  if (!gives.length && !from.length) return null
  const list = (rs: Recipe[]) =>
    rs.map((r) => (
      <button key={r.id} className="leftover-link" onClick={() => onOpen?.(r.id)} disabled={!onOpen}>
        <span>{r.title}</span>
        {onOpen && <Icon name="chevronRight" size={16} />}
      </button>
    ))
  return (
    <section className="leftover-links">
      <h3>
        <Icon name="refresh" size={18} /> Bedst med rester
      </h3>
      {gives.length > 0 && (
        <>
          <p className="subtle">Lav lidt ekstra, så resterne bliver til en ny ret de næste dage:</p>
          {list(gives)}
        </>
      )}
      {from.length > 0 && (
        <>
          <p className="subtle">Kan laves af resterne fra:</p>
          {list(from)}
        </>
      )}
    </section>
  )
}
