import { useEffect, useRef } from 'react'
import { allRecipes, getData, useData } from '../store'
import type { AppData, MealPlan } from '../types'
import { addDays, toKey } from '../lib/dates'
import { needsThawing, toThaw } from '../lib/thaw'
import { getSync } from '../sync/sync'
import { getGoogle, syncPlanToCalendar } from './calendar'

const THAW_KEY = 'hapzer:kalender-fryser'
/** Hvad der skal tages op til de næste 14 dages retter. Dage med kød eller fisk, der ikke er i fryseren, står som '' */
function thawDays(data: AppData) {
  const byId = new Map(allRecipes(data).map((r) => [r.id, r]))
  const out: Record<string, string> = {}
  for (let i = 0; i < 14; i++) {
    const key = toKey(addDays(new Date(), i))
    const r = byId.get(data.plan[key]?.recipeId ?? '')
    if (r && needsThawing(r)) out[key] = toThaw(r, data.settings.freezer).join(', ')
  }
  return out
}
const savedThaw = (): Record<string, string> => {
  try {
    return (JSON.parse(localStorage.getItem(THAW_KEY) ?? '{}') as Record<string, string> | null) ?? {}
  } catch {
    return {}
  }
}

/**
 * Når madplanen ændres (her eller hos en anden i husstanden), opdateres Google Kalender
 * for de dage der er ændret. Ændres fryserens indhold, rettes påmindelserne om at tage noget op. Kræver adgang til Google: fra serveren, eller et login inden for den sidste time.
 */
export function useCalendarAutoSync() {
  const plan = useData((d) => d.plan)
  const freezer = useData((d) => d.settings.freezer)
  const prev = useRef<MealPlan>(plan)
  const pending = useRef(new Set<string>())
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const before = prev.current
    prev.current = plan
    const g = getGoogle()
    if (g.settings.connected && g.settings.autoSync && g.settings.thawEvent) {
      const saved = savedThaw()
      for (const [k, lines] of Object.entries(thawDays(getData()))) if (saved[k] !== lines) pending.current.add(k)
    }
    const today = toKey(new Date())
    for (const k of new Set([...Object.keys(before), ...Object.keys(plan)])) {
      if (k >= today && JSON.stringify(before[k]) !== JSON.stringify(plan[k])) pending.current.add(k)
    }
    if (!pending.current.size || !g.settings.connected || !g.settings.autoSync) return
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      // Er man logget ud imens, er madplanen tom på enheden og må ikke skrives i kalenderen
      const s = getSync()
      if (!getGoogle().settings.connected || (s.phase === 'signed-out' && !s.localOnly)) return pending.current.clear()
      const keys = [...pending.current].sort()
      pending.current.clear()
      const data = getData()
      syncPlanToCalendar(data, keys)
        .then(() => localStorage.setItem(THAW_KEY, JSON.stringify(thawDays(data))))
        .catch(() => keys.forEach((k) => pending.current.add(k)))
    }, 2500)
  }, [plan, freezer])
}
