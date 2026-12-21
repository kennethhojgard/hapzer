import { useData } from '../store'
import { coverLabel, nextTrip, tripTitle } from '../lib/shopDays'
import './shopping-extras.css'

/** Næste indkøbstur og hvilke aftener den dækker. Vises kun med faste indkøbsdage */
export function ShopTripInfo() {
  const s = useData((d) => d.settings.shopDays)
  const plan = useData((d) => d.plan)
  const trip = nextTrip(s)
  if (!trip) return null
  const away = trip.covers.filter((k) => plan[k]?.away || (plan[k]?.note && !plan[k]?.recipeId)).length
  return (
    <div className="trip-card">
      <strong>{tripTitle(trip)}</strong>
      {coverLabel(trip)}
      {away > 0 && ` · ${away} ${away === 1 ? 'aften' : 'aftener'} uden madlavning`}
    </div>
  )
}
