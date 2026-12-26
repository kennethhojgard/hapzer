import { useSyncExternalStore } from 'react'
import { supabase } from '../sync/client'

/**
 * Madspild-tilbud: nedsatte varer med kort holdbarhed fra Netto, Føtex og Bilka nær et
 * postnummer. Kommer fra Salling Groups officielle API via Edge Function "food-waste",
 * som holder API-nøglen hemmelig. Varerne holder kun et par dage, så de bruges ikke i
 * madplanens budget, men vises til inspiration og kan sættes på indkøbslisten.
 */
export interface FoodWasteItem {
  title: string
  price: number
  before?: number
  percent?: number
  until?: string
  stock?: number
  stockUnit?: string
  image?: string
}
export interface FoodWasteStore {
  id: string
  name: string
  brand: string
  address: string
  items: FoodWasteItem[]
}

interface State {
  status: 'idle' | 'loading' | 'ready' | 'error'
  zip?: string
  stores: FoodWasteStore[]
  fetchedAt?: number
  error?: string
}

const KEY = 'hapzer:foodwaste:v1'
const MAX_AGE = 30 * 60 * 1000

let state: State = { status: 'idle', stores: [] }
const listeners = new Set<() => void>()
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

try {
  const raw = localStorage.getItem(KEY)
  if (raw) state = { ...(JSON.parse(raw) as State), status: 'ready' }
} catch {
  /* ignorer */
}

let running: Promise<void> | null = null

export function loadFoodWaste(zip: string | undefined, force = false): Promise<void> {
  if (!zip || !/^\d{4}$/.test(zip) || !supabase) return Promise.resolve()
  const fresh = state.zip === zip && state.fetchedAt && Date.now() - state.fetchedAt < MAX_AGE
  if ((fresh && !force) || running) return running ?? Promise.resolve()
  const client = supabase
  set({ status: state.zip === zip && state.stores.length ? 'ready' : 'loading', error: undefined })
  running = (async () => {
    const { data, error } = await client.functions.invoke('food-waste', { body: { zip } })
    if (error || !data?.stores) {
      const ctx = (error as { context?: Response } | null)?.context
      const status = ctx?.status
      // Funktionen fortæller hvad der er galt, fx at nøglen mangler
      let reason = ''
      let sgStatus: number | undefined
      try {
        const body = ctx && typeof ctx.json === 'function' ? await ctx.clone().json() : undefined
        reason = body?.error ?? ''
        sgStatus = body?.status
      } catch {
        /* intet svar at læse */
      }
      set({
        status: state.stores.length && state.zip === zip ? 'ready' : 'error',
        error:
          status === 404
            ? 'Madspild er ikke sat op endnu (funktionen "food-waste" mangler i Supabase).'
            : reason === 'missing_key'
              ? 'Madspild mangler nøglen til Salling Group (hemmeligheden SALLING_API_KEY i Supabase).'
              : reason === 'salling' && (sgStatus === 401 || sgStatus === 403)
                ? 'Salling Group afviste nøglen. Tjek SALLING_API_KEY i Supabase.'
                : 'Madspild-tilbud kunne ikke hentes lige nu.',
      })
      return
    }
    set({ status: 'ready', zip, stores: data.stores as FoodWasteStore[], fetchedAt: Date.now() })
    try {
      localStorage.setItem(KEY, JSON.stringify({ zip, stores: state.stores, fetchedAt: state.fetchedAt }))
    } catch {
      /* for lidt plads */
    }
  })().finally(() => {
    running = null
  })
  return running
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useFoodWaste = () => useSyncExternalStore(subscribe, () => state)
