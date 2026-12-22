import type { ActivityLevel, Person, PlannedMeal, Settings } from '../types'

/**
 * Portioner ud fra husstandens personer. En portion er det en voksen med almindelig
 * hverdag spiser. Børn, teenagere og ældre vægtes efter deres energibehov ifølge de
 * nordiske næringsstofanbefalinger (NNR 2023), så en 4-årig ikke tæller som en voksen.
 * Opskrifterne er skrevet til "4 personer", dvs. 4 voksenportioner.
 */

/** Energibehov i MJ pr. dag ved almindelig aktivitet: [fra alder, kvinde/pige, mand/dreng] */
const energy: [number, number, number][] = [
  [0, 1.5, 1.5], // under 1 år: mest mælk og grød, smager lidt med
  [1, 3.3, 3.5],
  [2, 4.2, 4.5],
  [4, 5.3, 5.7],
  [6, 6.6, 7.2],
  [10, 8.2, 9.3],
  [14, 9.4, 11.6],
  [18, 9.1, 11.6],
  [25, 8.8, 11.3],
  [51, 8.4, 10.7],
  [71, 8.0, 9.9],
]

/** En voksenportion svarer til ca. 10 MJ om dagen (gennemsnit af kvinder og mænd 25-50 år) */
const REFERENCE = 10

const activityFactor: Record<ActivityLevel, number> = { lav: 0.88, normal: 1, hoej: 1.19 }

export const activityLabels: Record<ActivityLevel, string> = {
  lav: 'Mest stillesiddende',
  normal: 'Almindelig hverdag',
  hoej: 'Meget aktiv',
}

/** Alder i hele år på en dato. undefined hvis fødselsdatoen mangler eller er ugyldig */
export const ageOn = (birthDate: string | undefined, on = new Date()): number | undefined => {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return undefined
  const [y, m, d] = birthDate.split('-').map(Number)
  let age = on.getFullYear() - y
  if (on.getMonth() + 1 < m || (on.getMonth() + 1 === m && on.getDate() < d)) age--
  return age >= 0 ? age : undefined
}

export const ageLabel = (birthDate: string | undefined, on = new Date()) => {
  const a = ageOn(birthDate, on)
  if (a == null) return ''
  if (a === 0) {
    const [y, m] = birthDate!.split('-').map(Number)
    const months = (on.getFullYear() - y) * 12 + on.getMonth() + 1 - m
    return `${Math.max(0, months)} mdr.`
  }
  return `${a} år`
}

/** Hvor stor en portion personen spiser, hvor 1 = en voksen med almindelig hverdag */
export const personFactor = (p: Person, on = new Date()): number => {
  const age = ageOn(p.birthDate, on) ?? 30
  const row = [...energy].reverse().find(([from]) => age >= from) ?? energy[energy.length - 1]
  const mj = p.sex === 'k' ? row[1] : p.sex === 'm' ? row[2] : (row[1] + row[2]) / 2
  const act = activityFactor[p.friend ? 'normal' : p.activity ?? 'normal']
  return Math.round((mj / REFERENCE) * act * 100) / 100
}

/** Rund portioner af til nærmeste tiendedel */
const round = (n: number) => Math.round(n * 10) / 10

/** Hele husstandens portioner til ét måltid. undefined hvis der ikke er oprettet personer */
export const householdPortions = (people: Person[] | undefined, on = new Date()): number | undefined => {
  if (!people?.length) return undefined
  return round(people.reduce((s, p) => s + personFactor(p, on), 0))
}

/** Husstanden plus venner og familie. Venner tæller kun med, når de står i eaters */
export const everyone = (s: Pick<Settings, 'people' | 'friends'>): Person[] => [...(s.people ?? []), ...(s.friends ?? [])]

/** Portioner til et måltid med bestemte spisende og gæster */
export const portionsFor = (people: Person[], eaters: string[] | undefined, guests = 0, on = new Date()) => {
  const who = eaters ? people.filter((p) => eaters.includes(p.id)) : people.filter((p) => !p.friend)
  return round(who.reduce((s, p) => s + personFactor(p, on), 0) + guests)
}

/** Portionerne et måltid skal laves til. Falder tilbage til meal.servings uden personer */
export const mealPortions = (meal: PlannedMeal, settings: Settings, on = new Date()): number => {
  if (!settings.people?.length || (!meal.eaters && !meal.guests)) return meal.servings
  return portionsFor(everyone(settings), meal.eaters, meal.guests ?? 0, on)
}

/** "3,2" eller "4" */
export const formatPortions = (n: number) => n.toLocaleString('da-DK', { maximumFractionDigits: 1 })

/** "4 personer" uden personer i husstanden, ellers "3,2 portioner" */
export const servingsLabel = (n: number, hasPeople: boolean) =>
  hasPeople ? `${formatPortions(n)} ${n === 1 ? 'portion' : 'portioner'}` : `${formatPortions(n)} ${n === 1 ? 'person' : 'personer'}`
