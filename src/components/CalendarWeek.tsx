import { useEffect, useState } from 'react'
import { getData } from '../store'
import { eventTime, hasValidToken, refreshBusy, scanBirthdays, syncPlanToCalendar, useGoogle } from '../google/calendar'
import { Icon } from './Icon'

/** Knap til at lægge ugen i Google Kalender. Henter også travle aftener for ugen. */
export function CalendarWeekBar({ dateKeys }: { dateKeys: string[] }) {
  const g = useGoogle()
  const [synced, setSynced] = useState(false)
  const keysStr = dateKeys.join(',')
  const connected = g.settings.connected
  const calKey = g.settings.busyCalendarIds.join(',')

  useEffect(() => {
    if (connected && hasValidToken()) refreshBusy(keysStr.split(',')).catch(() => {})
  }, [keysStr, connected, calKey])
  useEffect(() => {
    if (connected && hasValidToken()) scanBirthdays().catch(() => {})
  }, [connected, calKey])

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
