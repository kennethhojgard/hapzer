import type { AppData, MealPlan, PlannedMeal } from '../types'
import { toKey } from './dates'

/**
 * Hvad de andre i husstanden har byttet i madplanen, siden man sidst så den. sync/ kalder noteChanges,
 * lige før deres ændringer lægges ind, og Haps viser dem under Beskeder. Ligger kun på denne enhed.
 */
export interface PlanChange {
  /** Dagen, YYYY-MM-DD */
  key: string
  /** Retten eller noten, der blev valgt. Er dagen ændret igen siden, gælder beskeden ikke mere */
  now: string
  /** Bruger-id på den, der byttede */
  by: string
  at: string
  /** Hvornår beskeden blev læst */
  seen?: number
}
export interface RemoteRow {
  kind: string
  id: string
  data: unknown
  deleted?: boolean
  updated_by?: string | null
  updated_at?: string | null
}

const KEY = 'hapzer:haps-aendringer'
const DAY = 86_400_000

export const mealSign = (m?: PlannedMeal) => m?.recipeId ?? m?.note ?? ''

/** Kun dage fra i dag, hvor en anden har skiftet det, der stod. Automatisk udfyldning af tomme dage tæller ikke */
export function findChanges(before: MealPlan, rows: RemoteRow[], me: string | undefined, today: string): PlanChange[] {
  // En ny enhed kender ikke madplanen endnu, så dér er alt ikke "ændret"
  if (!me || !Object.keys(before).length) return []
  return rows.flatMap((r) => {
    if (r.kind !== 'plan' || r.deleted || !r.updated_by || r.updated_by === me || r.id < today) return []
    const next = r.data as PlannedMeal | null
    const was = mealSign(before[r.id])
    const now = mealSign(next ?? undefined)
    if (!now || now === was || (!was && next?.auto)) return []
    return [{ key: r.id, now, by: r.updated_by, at: r.updated_at ?? '' }]
  })
}

export const loadChanges = (): PlanChange[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
const save = (list: PlanChange[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* fuldt lager: beskeden er ikke vigtig nok til at stoppe synkroniseringen */
  }
}

export function noteChanges(data: AppData, rows: RemoteRow[], me: string | undefined) {
  const today = toKey(new Date())
  const found = findChanges(data.plan, rows, me, today)
  if (!found.length) return
  const days = new Set(found.map((c) => c.key))
  save([...loadChanges().filter((c) => c.key >= today && !days.has(c.key)), ...found])
}

/** Læste ændringer bliver stående et døgn, så man kan finde dem igen */
export function markChangesSeen(now = Date.now()) {
  const list = loadChanges()
  if (list.length) save(list.filter((c) => !c.seen || now - c.seen < DAY).map((c) => ({ ...c, seen: c.seen ?? now })))
}

/** Ændringer, der stadig gælder. Er der nye fra en person, vises de læste ikke sammen med dem */
export function currentChanges(list: PlanChange[], plan: MealPlan, today: string, now = Date.now()): PlanChange[] {
  const valid = list.filter((c) => c.key >= today && mealSign(plan[c.key]) === c.now && (!c.seen || now - c.seen < DAY))
  return valid.filter((c) => !c.seen || !valid.some((x) => x.by === c.by && !x.seen)).sort((a, b) => a.key.localeCompare(b.key))
}

export const forgetChanges = () => localStorage.removeItem(KEY)
