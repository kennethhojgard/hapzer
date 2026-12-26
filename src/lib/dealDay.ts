import type { MealPlan, Recipe, Settings } from '../types'
import { costLines, type Offer } from './prices'
import { addDays, fromKey, toKey } from './dates'
import { cookMinutesOn } from './leftovers'
import { holidayName } from './holidays'
import { prefsOf } from './planner'

export interface DealDay {
  /** Dagen vi foreslår, eller undefined hvis ingen ledig dag passer */
  key?: string
  /** Retten ligger allerede i madplanen den dag */
  planned?: string
  /** Sidste dag tilbuddet gælder */
  until?: string
  /** Tilbuddene der gør retten billig */
  offers: Offer[]
  /** Ingredienserne der er på tilbud */
  names: string[]
  /** Tilbuddet kan ikke nås længere */
  expired?: boolean
}

const FRESH = /fisk|rødspætte|torsk|laks|sej|kuller|rejer|hummer|muslinger|kylling|hakket|kød|steak|filet|mørbrad|bryst|lår/i

/**
 * Hvornår en billig ret giver mening i madplanen: tilbuddet skal kunne købes,
 * mens det gælder, og retten laves senest 1 dag (friskt kød og fisk) eller 3
 * dage efter. Vi vælger den første ledige dag (tom eller automatisk forslag),
 * hvor tiden passer: hverdage højst jeres maks. tid, weekend og helligdage frit.
 */
export function dealDay(recipe: Recipe, plan: MealPlan, settings: Settings, byId: Map<string, Recipe>, now = new Date()): DealDay {
  const lines = costLines(recipe).filter((l) => l.onOffer)
  const offers = lines.map((l) => l.onOffer!)
  const names = [...new Set(lines.map((l) => l.ing.name.split(',')[0].trim()))]
  const today = toKey(now)
  const horizon = toKey(addDays(now, 14))
  const planned = Object.keys(plan)
    .filter((k) => k >= today && k <= horizon && plan[k].recipeId === recipe.id)
    .sort()[0]
  const ends = offers
    .map((o) => o.validTo)
    .filter((d): d is string => !!d)
    .sort()
  const until = ends[0]
  if (planned) return { planned, until, offers, names }
  // Butikkerne lukker om aftenen: et tilbud der slutter i dag, kan ikke nås efter kl. 20
  const lastBuy = until ?? toKey(addDays(now, 7))
  if (lastBuy < today || (lastBuy === today && now.getHours() >= 20)) return { until, offers, names, expired: true }
  const fresh = offers.some((o) => FRESH.test(o.match))
  const cookBy = toKey(addDays(fromKey(lastBuy), fresh ? 1 : 3))
  const first = now.getHours() >= 17 ? addDays(now, 1) : now
  const prefs = prefsOf(settings.planPrefs)
  for (let d = first; toKey(d) <= cookBy && toKey(d) <= horizon; d = addDays(d, 1)) {
    const key = toKey(d)
    const meal = plan[key]
    if (meal && (!meal.auto || meal.away)) continue
    const relaxed = d.getDay() === 0 || d.getDay() === 6 || !!holidayName(key)
    const max = relaxed ? 240 : prefs.weekdayMaxMinutes
    if (cookMinutesOn(recipe, key, plan, byId) > max) continue
    return { key, until, offers, names }
  }
  return { until, offers, names }
}
