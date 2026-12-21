import type { Recipe, Protein } from '../types'
import { proteinOf } from '../lib/planner'

const emoji: Record<Protein, string> = {
  vegetar: '🥦',
  fisk: '🐟',
  skaldyr: '🦐',
  kylling: '🍗',
  okse: '🥩',
  svin: '🥓',
  lam: '🍖',
}

/**
 * Billede af retten: husstandens eget foto, ellers en flade i madkategoriens farve (designsystemet afsnit 1.4).
 * size: 'xs'/'sm' (lister), 'hero' (16:10 øverst i opskriften og i "I dag").
 */
export function RecipeImage({ recipe, size = 'sm', icon }: { recipe: Recipe; size?: 'xs' | 'sm' | 'hero'; icon?: string }) {
  if (recipe.image) {
    return (
      <span className={`recipe-img ${size}`}>
        <img src={recipe.image} alt="" loading="lazy" decoding="async" />
      </span>
    )
  }
  const p = proteinOf(recipe)
  return (
    <span className={`recipe-img ${size} placeholder tone-${p}`} aria-hidden="true">
      {icon ? <img className="recipe-img-icon" src={icon} alt="" loading="lazy" /> : <span className="recipe-img-emoji">{emoji[p]}</span>}
    </span>
  )
}
