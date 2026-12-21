import { useSyncExternalStore } from 'react'
import { setOffers } from '../lib/prices'
import { toKey } from '../lib/dates'
import { chains, defaultChains, fetchChain, type RawOffer } from './tjek'
import { matchOffers, toPriceOffers, type MatchedOffer } from './match'

/**
 * Ugens tilbud. Hentes fra Tjek højst et par gange om dagen og gemmes på enheden,
 * så appen også viser tilbud uden net. Madplanen får tilbudspriserne via setOffers().
 */
const KEY = 'hapzer:offers:v1'
const MAX_AGE = 8 * 3600 * 1000

interface Cache {
  fetchedAt: number
  chains: string[]
  offers: RawOffer[]
  /** Kæder der ikke kunne hentes */
  failed: string[]
}

export interface OffersState {
  status: 'idle' | 'loading' | 'ready' | 'error'
  fetchedAt?: number
  chains: string[]
  /** Alle tilbud fra de valgte kæder, der stadig gælder */
  all: RawOffer[]
  /** Tilbud der passer til en råvare i opskrifterne */
  matched: MatchedOffer[]
  failed: string[]
  error?: string
  /** Henter nye tilbud i baggrunden */
  refreshing?: boolean
}

export const chainName = (id: string) => chains.find((c) => c.id === id)?.name ?? id

const readCache = (): Cache | undefined => {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Cache) : undefined
  } catch {
    return undefined
  }
}

const writeCache = (c: Cache) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(c))
  } catch {
    // For lidt plads: gem kun dem der passer til opskrifterne
    try {
      const keep = new Set(matchOffers(c.offers).map((o) => o.id))
      localStorage.setItem(KEY, JSON.stringify({ ...c, offers: c.offers.filter((o) => keep.has(o.id)) }))
    } catch {
      /* så må vi hente igen næste gang */
    }
  }
}

let state: OffersState = { status: 'idle', chains: [], all: [], matched: [], failed: [] }
const listeners = new Set<() => void>()
const set = (patch: Partial<OffersState>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

const apply = (c: Cache) => {
  const today = toKey(new Date())
  const all = c.offers.filter((o) => !o.validTo || o.validTo >= today)
  const matched = matchOffers(all)
  setOffers(toPriceOffers(matched, chainName, today))
  set({ status: 'ready', fetchedAt: c.fetchedAt, chains: c.chains, all, matched, failed: c.failed, error: undefined })
}

const sameChains = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))

let running: Promise<void> | null = null
let runningFor: string[] = []

/** Hent tilbud, hvis de gemte er for gamle eller kæderne er skiftet. force henter altid. */
export function loadOffers(selected: string[] | undefined, force = false): Promise<void> {
  const wanted = (selected?.length ? selected : defaultChains).filter((id) => chains.some((c) => c.id === id))
  if (running && sameChains(runningFor, wanted)) return running
  const cache = readCache()
  const today = toKey(new Date())
  const fresh =
    cache &&
    sameChains(cache.chains, wanted) &&
    Date.now() - cache.fetchedAt < MAX_AGE &&
    toKey(new Date(cache.fetchedAt)) === today &&
    !cache.failed.length
  if (cache && sameChains(cache.chains, wanted) && state.status === 'idle') apply(cache)
  if (fresh && !force) {
    if (state.status !== 'ready') apply(cache)
    return Promise.resolve()
  }
  if (!navigator.onLine && cache) {
    apply(cache)
    return Promise.resolve()
  }

  runningFor = wanted
  set({ status: state.status === 'ready' ? 'ready' : 'loading', refreshing: true })
  running = (async () => {
    const results = await Promise.allSettled(wanted.map((id) => fetchChain(chains.find((c) => c.id === id)!)))
    const offers: RawOffer[] = []
    const failed: string[] = []
    results.forEach((r, i) => {
      if (r.status === 'fulfilled') offers.push(...r.value)
      else {
        failed.push(wanted[i])
        // Behold de gemte tilbud fra en kæde der ikke svarer lige nu
        if (cache) offers.push(...cache.offers.filter((o) => o.chain === wanted[i]))
      }
    })
    if (failed.length === wanted.length && !offers.length) {
      set({ status: state.status === 'ready' ? 'ready' : 'error', error: 'Tilbudsaviserne kunne ikke hentes lige nu. Prøv igen senere.' })
      return
    }
    const c: Cache = { fetchedAt: Date.now(), chains: wanted, offers, failed }
    writeCache(c)
    apply(c)
  })().finally(() => {
    running = null
    set({ refreshing: false })
  })
  return running
}

/** Venter på tilbuddene, men højst ms millisekunder, så madplanen ikke hænger */
export const offersSettled = (ms = 8000) =>
  new Promise<void>((resolve) => {
    if (!running) return resolve()
    const t = setTimeout(resolve, ms)
    running.finally(() => {
      clearTimeout(t)
      resolve()
    })
  })

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useOffers = () => useSyncExternalStore(subscribe, () => state)
