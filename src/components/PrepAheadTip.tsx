import { useData, useRecipes } from '../store'
import { addDays, fromKey, toKey } from '../lib/dates'
import { prepAhead } from '../lib/prepAhead'

/** I dagskortet: husk forarbejdet til morgendagens ret */
export function PrepAheadTip({ dateKey }: { dateKey: string }) {
  const next = toKey(addDays(fromKey(dateKey), 1))
  const id = useData((d) => d.plan[next]?.recipeId)
  const recipe = useRecipes().find((r) => r.id === id)
  const what = recipe ? prepAhead(recipe) : null
  if (!recipe || !what) return null
  return (
    <div className="leftover-tip prep-tip">
      <span aria-hidden="true">🕗</span>
      <span>
        Til i morgen ({recipe.title}): {what}
      </span>
    </div>
  )
}
