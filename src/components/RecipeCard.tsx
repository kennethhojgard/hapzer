import { TimeChip } from './TimeChip'
import { PriceChip } from './PriceChip'
import type { Recipe } from '../types'
import { CuisineIcon } from './CuisineIcon'
import { Icon } from './Icon'
import { RecipeImage } from './RecipeImage'
import { recipeCost } from '../lib/prices'
import { ThermomixBadge, useHasThermomix } from './ThermomixBadge'
import { useData, useRecipes } from '../store'
import { cookMinutes } from '../lib/leftovers'
import { prepAhead } from '../lib/prepAhead'
import { isFavorite } from '../lib/taste'

export function RecipeCard({ recipe, onClick, compact, servings }: { recipe: Recipe; onClick: () => void; compact?: boolean; servings?: number }) {
  const cost = recipeCost(recipe)
  const all = useRecipes()
  const tm = useHasThermomix()
  const fav = useData((d) => isFavorite(recipe, d.settings.ratings))
  const price = servings ? cost.perServing * servings : cost.perServing
  return (
    <button className={`recipe-card${compact ? ' compact' : ''}`} onClick={onClick}>
      <RecipeImage recipe={recipe} size={compact ? 'xs' : 'sm'} />
      <span className="recipe-info">
        <span className="recipe-title">
          {recipe.title}
          {recipe.thermomix && tm && <ThermomixBadge />}
          {fav && (
            <span className="fav">
              <Icon name="heart" size={14} filled />
            </span>
          )}
        </span>
        <span className="recipe-meta">
          <span className="chip small cuisine-chip" title={recipe.cuisine} aria-label={recipe.cuisine}>
            <CuisineIcon cuisine={recipe.cuisine} />
          </span>
          <TimeChip minutes={cookMinutes(recipe, all)} small ahead={!!prepAhead(recipe)} />
          <PriceChip kr={price} perPerson={!servings} small offer={cost.onOffer.length > 0} />
        </span>
      </span>
    </button>
  )
}
