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

let state: OffersState = { all: [], matched: [] }
let lastInput: CustomOffer[] | undefined
let lastDay = ''
const listeners = new Set<() => void>()

/** Kaldes når husstandens tilbud ændres. Billigt at kalde igen med samme liste. */
export function applyCustomOffers(list: CustomOffer[] | undefined) {
  const today = toKey(new Date())
  if (list === lastInput && today === lastDay) return
  lastInput = list
  lastDay = today
  const all = (list ?? []).filter((o) => !o.validTo || o.validTo >= today).map(toRaw)
  const matched = matchOffers(all)
  setOffers(toPriceOffers(matched, chainName, today))
  state = { all, matched }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useOffers = () => useSyncExternalStore(subscribe, () => state)
