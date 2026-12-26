import { useSyncExternalStore } from 'react'
import { setOffers } from '../lib/prices'
import { toKey } from '../lib/dates'
import type { CustomOffer } from '../types'
import type { RawOffer } from './types'
import { chainName } from './chains'
import { matchOffers, toPriceOffers, type MatchedOffer } from './match'

/**
 * Ugens tilbud som husstanden selv har tastet ind. De gemmes i indstillingerne, så hele
 * husstanden ser dem, og madplanen og indkøbslisten får tilbudspriserne via setOffers().
 */
export interface OffersState {
  /** Tilbud der stadig gælder */
  all: RawOffer[]
  /** Dem der passer til en råvare i opskrifterne */
  matched: MatchedOffer[]
  /** Automatisk hentede tilbud fra husstandens kæder */
  auto: RawOffer[]
  /** De gode af dem: kendt vare og klart under normalprisen, bedste først */
  best: MatchedOffer[]
}

const grams: Record<string, number> = { g: 0.001, gram: 0.001, kg: 1, kilo: 1 }
const liters: Record<string, number> = { ml: 0.001, cl: 0.01, dl: 0.1, l: 1, liter: 1 }

/** Pris pr. kg, l eller stk ud fra pris og mængde */
export function unitPriceFor(price: number, amount?: number, unit?: string): RawOffer['unitPrice'] {
  const u = (unit ?? '').toLowerCase()
  if (amount && amount > 0) {
    if (grams[u]) return { value: price / (amount * grams[u]), per: 'kg' }
    if (liters[u]) return { value: price / (amount * liters[u]), per: 'l' }
    if (u === 'stk' || u === '') return { value: price / amount, per: 'stk' }
  }
  return { value: price, per: 'pak' }
}

export const toRaw = (o: CustomOffer): RawOffer => ({
  id: o.id,
  title: o.name,
  price: o.price,
  chain: o.chain,
  validTo: o.validTo,
  unitPrice: unitPriceFor(o.price, o.amount, o.unit),
})

let state: OffersState = { all: [], matched: [], auto: [], best: [] }
let lastInput: CustomOffer[] | undefined
let lastStores: string[] | undefined
let lastAuto: RawOffer[] | undefined
let lastDay = ''
let auto: RawOffer[] = []
let stores: string[] | undefined
const listeners = new Set<() => void>()

/** Tilbud der er så meget under normalprisen, at de er værd at vise og planlægge efter */
export const GOOD_RATIO = 0.85

function recompute(force = false) {
  const today = toKey(new Date())
  if (!force && lastInput === customList && lastStores === stores && lastAuto === auto && today === lastDay) return
  lastInput = customList
  lastStores = stores
  lastAuto = auto
  lastDay = today
  const valid = (o: RawOffer) => (!o.validTo || o.validTo >= today) && (!o.validFrom || o.validFrom <= today)
  const all = (customList ?? []).filter((o) => !o.validTo || o.validTo >= today).map(toRaw)
  // Hentede tilbud kun fra de kæder, husstanden handler i
  const mine = auto.filter((o) => valid(o) && !!o.chain && (stores ?? []).includes(o.chain))
  const matchedAuto = matchOffers(mine)
  const matched = [...matchOffers(all), ...matchedAuto]
  setOffers(toPriceOffers(matched, chainName, today))
  const best = matchedAuto.filter((o) => o.ratio != null && o.ratio <= GOOD_RATIO).sort((a, b) => (a.ratio ?? 1) - (b.ratio ?? 1))
  state = { all, matched, auto: mine, best }
  listeners.forEach((l) => l())
}

let customList: CustomOffer[] | undefined
/** Kaldes når husstandens tilbud eller butikker ændres. Billigt at kalde igen med samme liste. */
export function applyCustomOffers(list: CustomOffer[] | undefined, physical?: string[]) {
  customList = list
  stores = physical
  recompute()
}

/** Kaldes når de automatisk hentede tilbud er hentet */
export function setAutoOffers(list: RawOffer[]) {
  auto = list
  recompute()
}

/** De gyldige, matchede tilbud fra én kæde, som madplanens priser */
export function chainPriceOffers(chain: string) {
  const today = toKey(new Date())
  return toPriceOffers(
    state.matched.filter((o) => o.chain === chain),
    chainName,
    today,
  )
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useOffers = () => useSyncExternalStore(subscribe, () => state)
