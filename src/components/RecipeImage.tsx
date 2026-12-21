import type { Recipe, Protein } from '../types'
import { proteinOf } from '../lib/planner'
import { recipeIcon } from '../lib/ingredientIcons'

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
 * Billede af retten: husstandens eget foto, ellers hovedingrediensens ikon på en flade i madkategoriens farve
 * (designsystemet afsnit 1.4). Uden ikon vises en emoji for kategorien.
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
  const art = icon ?? recipeIcon(recipe)
  return (
    <span className={`recipe-img ${size} placeholder tone-${p}`} aria-hidden="true">
      {art ? <img className="recipe-img-icon" src={art} alt="" loading="lazy" /> : <span className="recipe-img-emoji">{emoji[p]}</span>}
    </span>
  )
}
