import type { Person } from '../types'
import { personFactor } from './portions'
import { holidayName } from './holidays'

/** Ugedage til madpakker: 1 = mandag … 5 = fredag (som Date.getDay) */
export const LUNCH_DAYS: [number, string][] = [
  [1, 'Man'],
  [2, 'Tir'],
  [3, 'Ons'],
  [4, 'Tor'],
  [5, 'Fre'],
]

/** Det, en voksen får i én madpakke. Børn får mindre efter deres portion */
const PER_LUNCH: { name: string; unit: string; amount: number }[] = [
  { name: 'rugbrød', unit: 'skiver', amount: 3 },
  { name: 'pålæg', unit: 'skiver', amount: 4 },
  { name: 'æbler', unit: 'stk', amount: 1 },
  { name: 'gulerødder', unit: 'stk', amount: 1 },
]

const weekday = (key: string) => new Date(`${key}T12:00:00`).getDay()

/** Hvem der skal have madpakke med på dagen */
export const lunchboxPeople = (people: Person[] | undefined, key: string): Person[] =>
  holidayName(key) ? [] : (people ?? []).filter((p) => !p.friend && p.lunchbox?.includes(weekday(key)) && !onLunchBreak(p, key))

/** Personen har ferie eller fri på dagen */
export const onLunchBreak = (p: Person, key: string) => (p.lunchOff ?? []).some((o) => key >= o.from && key <= (o.to || o.from))

/** Antal madpakker i perioden, regnet i voksenportioner */
const lunchPortions = (people: Person[] | undefined, keys: string[]) =>
  keys.reduce((s, k) => s + lunchboxPeople(people, k).reduce((t, p) => t + Math.max(0.5, personFactor(p, new Date(`${k}T12:00:00`))), 0), 0)

export const lunchboxCount = (people: Person[] | undefined, keys: string[]) =>
  keys.reduce((s, k) => s + lunchboxPeople(people, k).length, 0)

/** Varer til madpakkerne i perioden. Tom, hvis ingen har madpakke med */
export const lunchboxItems = (people: Person[] | undefined, keys: string[]) => {
  const portions = lunchPortions(people, keys)
  if (!portions) return []
  return PER_LUNCH.map((i) => ({ name: i.name, unit: i.unit, amount: Math.ceil(i.amount * portions) }))
}
