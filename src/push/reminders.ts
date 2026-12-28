import type { AppData, Recipe } from '../types'
import { addDays, fromKey, startOfWeek, toKey, weekDays } from '../lib/dates'
import { hasShopDays, isShopDay } from '../lib/shopDays'
import { thawText, toThaw } from '../lib/thaw'
import { canonicalId } from '../data/duplicates'
import type { PushPrefs } from './push'

/**
 * Påmindelserne i Android-appen. Telefonen holder selv øje med tiden, så de næste
 * dages påmindelser regnes ud her. Teksterne følger supabase/functions/push-reminders
 * (som sender til Chrome og iPhone), så hold dem ens.
 */
export interface Reminder {
  /** Fast nummer pr. dag og slags, så en ny udgave erstatter den gamle */
  id: number
  at: Date
  title: string
  body: string
  /** Hvor i Hapzer et tryk fører hen */
  hash: string
}

/** Madplanen udfyldes kun ca. to uger frem */
const DAYS_AHEAD = 14
const KINDS = ['shop', 'week', 'thaw', 'dinner'] as const

const atTime = (key: string, time: string) => {
  const d = fromKey(key)
  const [h, m] = time.split(':').map(Number)
  d.setHours(h || 0, m || 0, 0, 0)
  return d
}

const reminderId = (key: string, kind: (typeof KINDS)[number]) => {
  const [y, m, d] = key.split('-').map(Number)
  return (Date.UTC(y, m - 1, d) / 86400000) * 10 + KINDS.indexOf(kind)
}

export function upcomingReminders(data: AppData, recipes: Recipe[], prefs: PushPrefs, now = new Date()): Reminder[] {
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const recipeOn = (key: string) => {
    const id = data.plan[key]?.recipeId
    return id ? (byId.get(id) ?? byId.get(canonicalId(id))) : undefined
  }
  const { shopDays, approvedWeeks } = data.settings
  const out: Reminder[] = []

  for (let i = 0; i < DAYS_AHEAD; i++) {
    const day = addDays(now, i)
    const key = toKey(day)
    const add = (kind: (typeof KINDS)[number], time: string, title: string, body: string, hash: string) => {
      const at = atTime(key, time)
      if (at > now) out.push({ id: reminderId(key, kind), at, title, body, hash })
    }

    if (prefs.shop && hasShopDays(shopDays) && isShopDay(shopDays, key)) {
      // Antallet af varer kan ændre sig inden da, så det står ikke i teksten
      add('shop', prefs.shopTime, shopDays.mode === 'online' ? '🛒 Bestil varer i dag' : '🛒 Indkøbsdag i dag', 'Se indkøbslisten i Hapzer.', 'indkob')
    }

    if (prefs.week && day.getDay() === 0) {
      const next = weekDays(addDays(startOfWeek(day), 7)).map(toKey)
      if (!(approvedWeeks ?? []).includes(next[0])) {
        const dishes = next.filter((k) => data.plan[k]?.recipeId).length
        const body = dishes
          ? `${dishes} ${dishes === 1 ? 'ret er' : 'retter er'} klar. Se ugen, byt det I ikke har lyst til, og godkend.`
          : 'Der er ingen retter på næste uge endnu. Åbn Hapzer og få forslag.'
        add('week', prefs.weekTime, '📅 Næste uge', body, 'naesteuge')
      }
    }

    if (prefs.thaw) {
      const tomorrow = recipeOn(toKey(addDays(day, 1)))
      const lines = tomorrow ? toThaw(tomorrow, data.settings.freezer) : []
      if (tomorrow && lines.length) add('thaw', prefs.thawTime, '🧊 Tag op af fryseren', thawText(lines, tomorrow.title), 'kalender')
    }

    if (prefs.dinner) {
      const meal = data.plan[key]
      const recipe = recipeOn(key)
      const [title, body] = recipe
        ? [`🍽 I aften: ${recipe.title}`, recipe.timeMinutes ? `Tager ca. ${recipe.timeMinutes} min.` : 'Velbekomme!']
        : meal?.note
          ? [`🍽 I aften: ${meal.note}`, 'Ingen madlavning i dag.']
          : meal?.recipeId
            ? ['🍽 Aftensmad i aften', 'Se aftenens ret i Hapzer.']
            : ['🍽 Hvad skal I have i aften?', 'Der er ingen ret på madplanen i dag.']
      add('dinner', prefs.dinnerTime, title, body, 'kalender')
    }
  }
  return out
}
