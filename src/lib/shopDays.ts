import type { ShopDays } from '../types'
import { addDays, dayName, fromKey, shortDate, toKey } from './dates'

/**
 * Faste indkøbsdage. En indkøbstur dækker aftensmaden fra turen og frem til næste tur:
 * - I butik (eller levering før aftensmad): fra indkøbsdagens aften til dagen før næste tur.
 * - Online med levering sent/næste dag: fra dagen efter og til og med næste indkøbsdag,
 *   for den aften kommer den næste levering for sent til aftensmaden.
 */
export const weekdayLabels = ['Søn', 'Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør']
/** Mandag først, som i en dansk kalender */
export const weekdayOrder = [1, 2, 3, 4, 5, 6, 0]

export const sameEveningOf = (s: ShopDays) => s.sameEvening ?? s.mode === 'butik'

export const hasShopDays = (s?: ShopDays): s is ShopDays => !!s && (s.days.length > 0 || (s.extra?.length ?? 0) > 0)

/** Er datoen en indkøbsdag (faste dage minus sprunget over, plus ekstra) */
export function isShopDay(s: ShopDays, key: string) {
  if (s.extra?.includes(key)) return true
  if (s.skip?.includes(key)) return false
  return s.days.includes(fromKey(key).getDay())
}

/** De næste indkøbsdage fra og med `from` */
export function upcomingShopDays(s: ShopDays, from: Date, count: number, horizon = 60): string[] {
  const out: string[] = []
  for (let i = 0; i < horizon && out.length < count; i++) {
    const k = toKey(addDays(from, i))
    if (isShopDay(s, k)) out.push(k)
  }
  return out
}

/** Faste ugedage alene (uden spring/ekstra), til at vise de næste planlagte dage inkl. sprungne */
export function upcomingRegularDays(s: ShopDays, from: Date, count: number): string[] {
  const out: string[] = []
  for (let i = 0; i < 60 && out.length < count; i++) {
    const d = addDays(from, i)
    if (s.days.includes(d.getDay())) out.push(toKey(d))
  }
  return out
}

export interface ShopTrip {
  /** Indkøbsdagen */
  day: string
  /** Næste indkøbsdag efter denne, hvis der er en */
  next?: string
  /** Datoerne hvis aftensmad turen skal dække */
  covers: string[]
}

/** Hvilke aftener en tur på `day` dækker */
export function tripFor(s: ShopDays, day: string): ShopTrip {
  const [, next] = upcomingShopDays(s, fromKey(day), 2)
  const same = sameEveningOf(s)
  const start = same ? fromKey(day) : addDays(fromKey(day), 1)
  // Uden en næste tur dækkes en uge
  const end = next ? (same ? addDays(fromKey(next), -1) : fromKey(next)) : addDays(fromKey(day), same ? 6 : 7)
  const covers: string[] = []
  for (let d = start; d <= end; d = addDays(d, 1)) covers.push(toKey(d))
  return { day, next, covers }
}

/** Næste indkøbstur fra i dag (i dag tæller med, hvis det er en indkøbsdag) */
export function nextTrip(s: ShopDays | undefined, now = new Date()): ShopTrip | undefined {
  if (!hasShopDays(s)) return undefined
  const [day] = upcomingShopDays(s, now, 1)
  return day ? tripFor(s, day) : undefined
}

/**
 * Datoerne indkøbslisten skal dække: næste indkøbstur, eller de næste 7 dage hvis
 * husstanden ikke har faste indkøbsdage.
 */
export function shopTripKeys(s: ShopDays | undefined, now = new Date()): string[] {
  const trip = nextTrip(s, now)
  if (trip) return trip.covers
  return Array.from({ length: 7 }, (_, i) => toKey(addDays(now, i)))
}

/** Fx "mandag 22. dec." */
export const dayLabel = (key: string) => `${dayName(fromKey(key))} ${shortDate(fromKey(key))}`

/** Fx "Dækker mandag aften til og med onsdag" */
export function coverLabel(t: ShopTrip) {
  if (!t.covers.length) return ''
  const first = t.covers[0]
  const last = t.covers[t.covers.length - 1]
  const a = first === t.day ? `${dayName(fromKey(first))} aften` : dayName(fromKey(first))
  if (first === last) return `Dækker ${a}`
  return `Dækker ${a} til og med ${dayName(fromKey(last))}`
}

export const tripTitle = (t: ShopTrip, now = new Date()) => {
  const today = toKey(now)
  const tomorrow = toKey(addDays(now, 1))
  if (t.day === today) return 'Indkøb i dag'
  if (t.day === tomorrow) return 'Indkøb i morgen'
  return `Indkøb ${dayLabel(t.day)}`
}
