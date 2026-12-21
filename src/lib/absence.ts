import type { BusyDay, BusyEvent } from '../google/calendar'

/**
 * Fravær: find kalenderaftaler der betyder, at husstanden ikke spiser hjemme den aften,
 * fx "Restaurant", "Middag hos mormor" eller "Julefrokost".
 */
const AWAY_WORDS = [
  'spiser ude',
  'spise ude',
  'ude at spise',
  'ude og spise',
  'restaurant',
  'middag hos',
  'middag ude',
  'aftensmad hos',
  'spisning hos',
  'spiser hos',
  'spise hos',
  'mad hos',
  'julefrokost',
  'nytårsfrokost',
  'påskefrokost',
  'firmafest',
  'julefest',
  'julemiddag hos',
  'bryllup',
  'konfirmation',
  'nytårsaften hos',
]

/** Aftensmadstid: aftaler der rammer dette tidsrum tæller */
const FROM = 16 * 60 + 30
const TO = 21 * 60

const minutesOf = (iso: string) => {
  const d = new Date(iso)
  return d.getHours() * 60 + d.getMinutes()
}

export const isAwayTitle = (title: string) => {
  const t = ` ${title.toLowerCase()} `
  return AWAY_WORDS.some((w) => t.includes(w))
}

/** Rammer aftalen aftensmaden på dagen `key` */
function atDinner(e: BusyEvent, key: string) {
  if (e.allDay) return true
  const startKey = sameLocalDay(e.start, key)
  const endKey = sameLocalDay(e.end, key)
  const a = startKey ? minutesOf(e.start) : 0
  const b = endKey ? minutesOf(e.end) : 24 * 60
  return a < TO && b > FROM
}

const sameLocalDay = (iso: string, key: string) => {
  const d = new Date(iso)
  const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return k === key
}

/** Aftalen der gør at husstanden er ude den aften, hvis der er en */
export function awayEvent(day: BusyDay | undefined, key: string): BusyEvent | undefined {
  return day?.events.find((e) => isAwayTitle(e.title) && atDinner(e, key))
}
