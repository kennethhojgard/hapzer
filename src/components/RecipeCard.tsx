import type { Recipe } from '../types'
import { Icon } from './Icon'
import { cuisineColor } from '../lib/cuisine'
import { recipeCost } from '../lib/prices'
import { ThermomixBadge } from './ThermomixBadge'

export function RecipeCard({ recipe, onClick, compact, servings }: { recipe: Recipe; onClick: () => void; compact?: boolean; servings?: number }) {
  const cost = recipeCost(recipe)
  const price = servings ? cost.perServing * servings : cost.perServing
  return (
    <button className={`recipe-card${compact ? ' compact' : ''}`} onClick={onClick}>
      <span className="recipe-thumb" style={{ background: cuisineColor(recipe.cuisine) }}>
        {recipe.title.charAt(0)}
      </span>
      <span className="recipe-info">
        <span className="recipe-title">
          {recipe.title}
          {recipe.thermomix && <ThermomixBadge />}
          {recipe.favorite && (
            <span className="fav">
              <Icon name="heart" size={14} filled />
            </span>
          )}
        </span>
        <span className="recipe-meta">
          <span className="chip small">{recipe.cuisine}</span>
          <span className="meta">
            <Icon name="clock" size={14} /> {recipe.timeMinutes} min
          </span>
          <span className={`meta${cost.onOffer.length ? ' offer-text' : ''}`}>
            {servings ? `${Math.round(price)} kr.` : `${Math.round(price)} kr./pers.`}
          </span>
        </span>
      </span>
    </button>
  )
}
