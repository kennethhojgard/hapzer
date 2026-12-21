import { clearAway, markAway, useData } from '../store'
import { eventTime, useGoogle } from '../google/calendar'
import { awayEvent } from '../lib/absence'
import { toKey } from '../lib/dates'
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
  // Travl aften uden en kendt spise-aftale: ét tryk for at markere, at I spiser ude
  const day = g.settings.connected ? g.busy[dateKey] : undefined
  if (day?.busyEvening && dateKey >= toKey(new Date())) {
    const first = day.events.find((e) => !e.allDay)
    return (
      <div className="away-badge">
        <span>Spiser I ikke hjemme i aften?</span>
        <button className="text-btn" onClick={() => markAway(dateKey, first?.title)}>
          Vi spiser ude
        </button>
      </div>
    )
  }
  return null
}
