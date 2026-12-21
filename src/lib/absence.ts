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

/** Ord om at spise. Sammen med aftensmadstid betyder de, at man spiser et andet sted */
const MEAL_WORDS = /\b(spis\w*|aftensmad\w*|middag\w*|dinner|aften(?:s)?mad|madklub|fællesspisning|buffet|grill(?:aften|fest)|pizza(?:aften)?|sushi|brunch)\b/
/** Ord der betyder, at maden laves eller spises hjemme */
const HOME_WORDS = /\b(hjemme|gæster|gæst|vi har|inviteret til os|hos os|lav(?:e|er)?|tilbered\w*|forbered\w*|handl\w*|indkøb|køb\w*|bestil\w*|optø\w*|fryser\w*)\b/

export const isAwayTitle = (title: string) => {
  const t = ` ${title.toLowerCase()} `
  if (AWAY_WORDS.some((w) => t.includes(w))) return true
  // Fx "Til Give og spise aftensmad", "Middag hos Ole", "Aftensmad ved svigerforældre"
  return MEAL_WORDS.test(t) && !HOME_WORDS.test(t)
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
