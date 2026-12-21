import { useEffect } from 'react'
import { addCalendarBirthdays, applyAwayFromCalendar, useRemoteLoaded } from '../store'
import { useSync } from '../sync/sync'
import { awayEvent } from '../lib/absence'
import { useGoogle } from './calendar'
import { uid } from '../lib/id'

const DEVICE_KEY = 'hapzer:device:v1'
const deviceId = () => {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = uid()
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

/**
 * Når kalenderen er læst, markeres aftener med fx "Restaurant" eller "Middag hos …" som "ude"
 * i madplanen. I en husstand venter vi, til husstandens madplan er hentet.
 */
export function useAwayDetection() {
  const g = useGoogle()
  const { phase, localOnly } = useSync()
  const remoteLoaded = useRemoteLoaded()
  const ready = phase === 'disabled' || localOnly || (phase === 'ready' && remoteLoaded)
  const busy = g.settings.connected ? g.busy : null
  const scan = g.birthdayScan

  useEffect(() => {
    if (ready && Object.keys(scan).length) addCalendarBirthdays(scan)
  }, [ready, scan])

  useEffect(() => {
    if (!ready || !busy) return
    const found: Record<string, string> = {}
    for (const [k, day] of Object.entries(busy)) {
      const e = awayEvent(day, k)
      if (e) found[k] = e.title
    }
    applyAwayFromCalendar(Object.keys(busy), found, deviceId())
    const birthdays: Record<string, string[]> = {}
    for (const [k, day] of Object.entries(busy)) if (day.birthdays?.length) birthdays[k] = day.birthdays
    addCalendarBirthdays(birthdays)
  }, [ready, busy])
}
