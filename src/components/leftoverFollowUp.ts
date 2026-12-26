import type { Recipe } from '../types'
import { allRecipes, generateShopping, getData, isSuitable, setMeal } from '../store'
import { coversLeftover, cookMinutes } from '../lib/leftovers'
import { prefsOf } from '../lib/planner'
import { isFavorite } from '../lib/taste'
import { addDays, dayName, fromKey, shortDate, toKey } from '../lib/dates'
import { askConfirm } from './Dialog'

/** Retter, der kan laves af resterne fra retten (alle rester i retten skal komme fra den) */
export function leftoverDishesFrom(base: Recipe, all: Recipe[]): Recipe[] {
  return all.filter((u) => {
    if (u.id === base.id) return false
    const rest = u.ingredients.filter((i) => i.leftover)
    return rest.length > 0 && rest.every((i) => coversLeftover(base, i))
  })
}

/**
 * Når en ret, der giver rester (fx glaseret hamburgerryg), lægges i madplanen, spørger vi,
 * om resterne skal blive til en ret dagen efter. Svarer man ja, lægges retten ind, og står
 * grundretten allerede på indkøbslisten, kommer resterettens varer med.
 * Giver datoen for resteretten, hvis den blev lagt ind.
 */
export async function offerLeftoverFollowUp(dateKey: string, base: Recipe): Promise<string | undefined> {
  const st = getData()
  const all = allRecipes(st)
  const options = leftoverDishesFrom(base, all).filter((u) => isSuitable(u, st.settings))
  if (!options.length) return
  const ids = new Set(options.map((u) => u.id))
  const day = (n: number) => toKey(addDays(fromKey(dateKey), n))
  // Står der allerede en ret af resterne de næste dage, er der ikke mere at gøre
  for (let n = 1; n <= 4; n++) if (ids.has(st.plan[day(n)]?.recipeId ?? '')) return
  // Dagen efter er bedst, ellers dagen efter igen. Kun tomme dage eller dage madplanen selv har fyldt
  const free = (k: string) => {
    const m = st.plan[k]
    return !m || (!m.note && (!m.recipeId || m.auto))
  }
  const target = [day(1), day(2)].find(free)
  if (!target) return
  // Vælg den, I bedst kan lide, som ikke har været på madplanen for nylig, og som er hurtig
  const recent = new Set([...Array(14)].map((_, i) => st.plan[day(-i)]?.recipeId).filter(Boolean))
  const maxMin = prefsOf(st.settings.planPrefs).weekdayMaxMinutes
  const weekend = [0, 6].includes(fromKey(target).getDay())
  const rank = (u: Recipe) =>
    (isFavorite(u, st.settings.ratings) ? -10 : 0) +
    (recent.has(u.id) ? 8 : 0) +
    (!weekend && cookMinutes(u, all, () => true) > maxMin ? 6 : 0) +
    cookMinutes(u, all, () => true) / 30
  const pick = [...options].sort((a, b) => rank(a) - rank(b))[0]
  const d = fromKey(target)
  const when = `${target === day(1) ? 'dagen efter' : 'to dage efter'}, ${dayName(d).toLowerCase()} ${shortDate(d)}`
  const ok = await askConfirm(`${base.title} giver rester. Skal de blive til ${pick.title.charAt(0).toLowerCase() + pick.title.slice(1)} ${when}?`, {
    ok: 'Ja tak',
    cancel: 'Nej tak',
    danger: false,
  })
  if (!ok) return
  const now = getData()
  const old = now.plan[target]
  const baseMeal = now.plan[dateKey]
  setMeal(target, { recipeId: pick.id, servings: old?.servings ?? baseMeal?.servings ?? 4, eaters: old?.eaters, guests: old?.guests })
  // Står grundretten allerede på indkøbslisten, skal resterettens varer også med
  const shopFor = getData().settings.shopFor ?? []
  if (shopFor.includes(dateKey) && !shopFor.includes(target)) generateShopping([...shopFor, target].sort())
  return target
}
