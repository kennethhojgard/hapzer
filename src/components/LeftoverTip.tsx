import { useMemo } from 'react'
import { useData, useRecipes } from '../store'
import { leftoverTips } from '../lib/leftovers'
import { dayName, fromKey, toKey, addDays } from '../lib/dates'
import { Icon } from './Icon'

const short = (title: string) => {
  const s = title.split(/\s+med\s+/i)[0]
  return s.split(' ').length >= 3 ? s : title
}

/** "Gem ca. 300 g kylling til torsdag (Albansk kyllinge- og spinatsuppe)" */
export function LeftoverTip({ dateKey, recipeId, prefix }: { dateKey?: string; recipeId?: string; prefix?: boolean }) {
  const plan = useData((d) => d.plan)
  const recipes = useRecipes()
  const tips = useMemo(() => {
    const byId = new Map(recipes.map((r) => [r.id, r]))
    let key = dateKey
    // Fra opskriften: den næste dag i madplanen, hvor retten står
    if (!key && recipeId) {
      const today = new Date()
      for (let i = 0; i <= 14 && !key; i++) {
        const k = toKey(addDays(today, i))
        if (plan[k]?.recipeId === recipeId) key = k
      }
    }
    return key ? leftoverTips(key, plan, byId) : []
  }, [dateKey, recipeId, plan, recipes])
  if (!tips.length) return null
  return (
    <div className="leftover-tip">
      <Icon name="refresh" size={16} />
      <span>
        {prefix && <strong>Tip: </strong>}
        {tips.map((t, i) => (
          <span key={i}>
            {i > 0 && ' Og '}
            {i === 0 ? 'Gem' : 'gem'} {t.what} til {dayName(fromKey(t.key)).toLowerCase()} ({short(t.recipe.title)}).
          </span>
        ))}
      </span>
    </div>
  )
}
