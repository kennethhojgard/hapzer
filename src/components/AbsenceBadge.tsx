import { clearAway, markAway, useData } from '../store'
import { eventTime, useGoogle } from '../google/calendar'
import { awayEvent } from '../lib/absence'
import './shopping-extras.css'

/**
 * Fravær i dagkortet. Viser når husstanden er markeret "ude" (med fortryd), og foreslår
 * at markere dagen, hvis kalenderen har en "spiser ude"-aftale på en dag med en valgt ret.
 */
export function AbsenceBadge({ dateKey }: { dateKey: string }) {
  const meal = useData((d) => d.plan[dateKey])
  const dismissed = useData((d) => d.settings.awayDismissed?.includes(dateKey) ?? false)
  const g = useGoogle()
  const event = g.settings.connected ? awayEvent(g.busy[dateKey], dateKey) : undefined

  if (meal?.away) {
    const title = meal.away.title
    return (
      <div className="away-badge on">
        <span>
          <strong>Ude i aften</strong>
          {title ? ` · ${title}` : ''}
          {meal.away.from === 'calendar' && <span className="away-src"> (fra kalenderen)</span>}
        </span>
        <button className="text-btn" onClick={() => clearAway(dateKey)}>
          Fortryd
        </button>
      </div>
    )
  }

  if (event && (dismissed || (meal && !meal.auto))) {
    return (
      <div className="away-badge">
        <span>
          Kalenderen: <strong>{event.title}</strong> {eventTime(event)}
        </span>
        <button className="text-btn" onClick={() => markAway(dateKey, event.title)}>
          Markér som ude
        </button>
      </div>
    )
  }
  return null
}
