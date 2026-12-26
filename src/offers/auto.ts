import { useSyncExternalStore } from 'react'
import { setAutoOffers } from './offers'
import type { RawOffer } from './types'

/**
 * Tilbud hentet automatisk fra kædernes hjemmesider. GitHub henter dem hver morgen
 * (scripts/fetch-offers.mjs) og lægger dem i offers.json ved siden af appen, så telefonen
 * bare henter én lille fil. Gemmes på telefonen, så de også virker uden net.
 */
interface File {
  fetchedAt: string
  offers: RawOffer[]
  chains: Record<string, number>
}
interface State {
  status: 'idle' | 'loading' | 'ready' | 'error'
  file?: File
  loadedAt?: number
}

const KEY = 'hapzer:autooffers:v1'
const MAX_AGE = 3 * 60 * 60 * 1000

let state: State = { status: 'idle' }
try {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { file: File; loadedAt: number } | null
  if (saved?.file) {
    state = { status: 'ready', ...saved }
    setAutoOffers(saved.file.offers)
  }
} catch {
  /* ingen gemte tilbud */
}
const listeners = new Set<() => void>()
const set = (s: State) => {
  state = s
  listeners.forEach((l) => l())
}

/** Hent ugens tilbud. Uden force kun hvis de gemte er mere end et par timer gamle */
export async function loadAutoOffers(force = false) {
  if (state.status === 'loading') return
  if (!force && state.loadedAt && Date.now() - state.loadedAt < MAX_AGE) return
  set({ ...state, status: 'loading' })
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}offers.json?t=${Date.now()}`, { cache: 'no-store' })
    if (!res.ok) throw new Error(String(res.status))
    const file = (await res.json()) as File
    const loadedAt = Date.now()
    localStorage.setItem(KEY, JSON.stringify({ file, loadedAt }))
    setAutoOffers(file.offers ?? [])
    set({ status: 'ready', file, loadedAt })
  } catch {
    set({ ...state, status: state.file ? 'ready' : 'error' })
    if (!state.file) set({ status: 'error' })
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useAutoOffers = () => useSyncExternalStore(subscribe, () => state)

/** Kæder vi kan hente tilbud fra automatisk */
export const AUTO_CHAINS = ['rema1000', 'nemlig', 'lidl']
