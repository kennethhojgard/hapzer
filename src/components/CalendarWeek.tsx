import { useEffect, useState } from 'react'
import { getData } from '../store'
import { ensureToken, eventTime, refreshBusy, scanBirthdays, syncPlanToCalendar, useGoogle } from '../google/calendar'
import { Icon } from './Icon'

/**
 * Holder ugens aftaler fra Google Kalender friske. Bruges af hele Kalender-siden, så travle aftener
 * og "Spiser ude" kommer med, uanset om man står i Uge, Måned eller Overblik.
 */
export function useCalendarRead(dateKeys: string[]) {
  const g = useGoogle()
  const keysStr = dateKeys.join(',')
  const connected = g.settings.connected
  const calKey = g.settings.busyCalendarIds.join(',')

  // Læs kalenderen når ugen vises, når appen kommer frem igen, og hvert kvarter mens den er åben
  useEffect(() => {
    if (!connected) return
    const read = () => {
      if (document.visibilityState !== 'visible') return
      ensureToken()
        .then((ok) => (ok ? refreshBusy(keysStr.split(',')) : undefined))
        .catch(() => {})
    }
    read()
    const timer = window.setInterval(read, 15 * 60_000)
    document.addEventListener('visibilitychange', read)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', read)
    }
  }, [keysStr, connected, calKey])
  useEffect(() => {
    if (connected)
      ensureToken()
        .then((ok) => (ok ? scanBirthdays() : undefined))
        .catch(() => {})
  }, [connected, calKey])
}

/** Knap til at lægge ugen i Google Kalender */
export function CalendarWeekBar({ dateKeys }: { dateKeys: string[] }) {
  const g = useGoogle()
  const [synced, setSynced] = useState(false)
  const connected = g.settings.connected

  if (!connected) return null

  const sync = async () => {
    try {
      await syncPlanToCalendar(getData(), dateKeys, true)
      setSynced(true)
      setTimeout(() => setSynced(false), 4000)
      await refreshBusy(dateKeys)
      await scanBirthdays()
    } catch {
      /* fejlen vises herunder */
    }
  }

  return (
    <div className="calendar-bar">
      <button className="btn secondary full" onClick={sync} disabled={g.syncing}>
        <Icon name={synced ? 'check' : 'kalender'} size={18} />
        {g.syncing ? 'Opdaterer kalender…' : synced ? 'Lagt i kalenderen' : 'Læg ugen i Google Kalender'}
      </button>
      {g.error && <p className="status-msg error-msg">{g.error}</p>}
    </div>
  )
}

/** Viser hvad der står i kalenderen den dag, og om aftenen er travl */
export function BusyLine({ dateKey }: { dateKey: string }) {
  const day = useGoogle().busy[dateKey]
  if (!day?.events.length) return null
  const shown = day.events.slice(0, 2)
  return (
    <p className={`busy-line${day.busyEvening ? ' busy' : ''}`}>
      {day.busyEvening && <strong>Travl aften · </strong>}
      {shown.map((e) => `${e.title} ${eventTime(e)}`).join(', ')}
      {day.events.length > shown.length && ` +${day.events.length - shown.length}`}
    </p>
  )
}
