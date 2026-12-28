import { useEffect, useRef } from 'react'
import { getData, useData } from '../store'
import type { MealPlan } from '../types'
import { toKey } from '../lib/dates'
import { getSync } from '../sync/sync'
import { getGoogle, syncPlanToCalendar } from './calendar'

/**
 * Når madplanen ændres (her eller hos en anden i husstanden), opdateres Google Kalender
 * for de dage der er ændret. Kræver adgang til Google: fra serveren, eller et login inden for den sidste time.
 */
export function useCalendarAutoSync() {
  const plan = useData((d) => d.plan)
  const prev = useRef<MealPlan>(plan)
  const pending = useRef(new Set<string>())
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const before = prev.current
    prev.current = plan
    if (before === plan) return
    const today = toKey(new Date())
    for (const k of new Set([...Object.keys(before), ...Object.keys(plan)])) {
      if (k >= today && JSON.stringify(before[k]) !== JSON.stringify(plan[k])) pending.current.add(k)
    }
    const g = getGoogle()
    if (!pending.current.size || !g.settings.connected || !g.settings.autoSync) return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      // Er man logget ud imens, er madplanen tom på enheden og må ikke skrives i kalenderen
      const s = getSync()
      if (!getGoogle().settings.connected || (s.phase === 'signed-out' && !s.localOnly)) return pending.current.clear()
      const keys = [...pending.current].sort()
      pending.current.clear()
      syncPlanToCalendar(getData(), keys).catch(() => keys.forEach((k) => pending.current.add(k)))
    }, 2500)
  }, [plan])
}
