import { rateRecipe, useData } from '../store'
import { displayName, useSync } from '../sync/sync'
import { ratingEmoji, ratingLabels } from '../lib/taste'
import type { Rating } from '../types'

const order: Rating[] = [1, 2, 3]

/** Navnet bedømmelser gemmes under: den der er logget ind, ellers "Mig" */
export function useRater() {
  const { session } = useSync()
  return session ? displayName(session) : 'Mig'
}

/** Tre knapper: nej tak, god, elsker. compact viser kun ikoner */
export function RatingButtons({ recipeId, compact }: { recipeId: string; compact?: boolean }) {
  const me = useRater()
  const mine = useData((d) => d.settings.ratings?.[recipeId]?.[me])
  return (
    <div className={`rating-row${compact ? ' compact' : ''}`} role="group" aria-label="Bedøm retten">
      {order.map((v) => (
        <button
          key={v}
          className={`rating-btn${mine === v ? ' on' : ''}${v === 1 ? ' no' : ''}`}
          aria-pressed={mine === v}
          aria-label={ratingLabels[v]}
          onClick={() => rateRecipe(recipeId, me, mine === v ? null : v)}
        >
          <span aria-hidden="true">{ratingEmoji[v]}</span>
          {!compact && <span>{ratingLabels[v]}</span>}
        </button>
      ))}
    </div>
  )
}

/** Hvad de andre i husstanden synes */
export function OthersRatings({ recipeId }: { recipeId: string }) {
  const me = useRater()
  const all = useData((d) => d.settings.ratings?.[recipeId])
  const others = Object.entries(all ?? {}).filter(([who]) => who !== me)
  if (!others.length) return null
  return (
    <p className="season-line">
      {others.map(([who, v], i) => (
        <span key={who}>
          {i > 0 && ' · '}
          {who}: {ratingEmoji[v]} {ratingLabels[v].toLowerCase()}
        </span>
      ))}
    </p>
  )
}
