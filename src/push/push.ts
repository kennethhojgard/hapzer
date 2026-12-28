import { useSyncExternalStore } from 'react'
import { supabase } from '../sync/client'
import { isNativeApp } from '../lib/walletNative'
import { disableNativeReminders, enableNativeReminders, nativeRemindersSupported, nativeStatus, refreshNativeReminders, startNativeReminders, testNativeReminder } from './native'

/**
 * Web push. Telefonen tilmeldes i tabellen push_subscriptions, og Edge Function
 * "push-reminders" sender påmindelserne (se supabase/003_push.sql).
 * På iPhone virker det kun, når appen er lagt på hjemmeskærmen (iOS 16.4+).
 * I Android-appen findes web push ikke; dér står telefonen selv for det (se native.ts).
 */
export interface PushPrefs {
  thaw: boolean
  thawTime: string
  dinner: boolean
  dinnerTime: string
  /** Påmindelse på husstandens faste indkøbsdage */
  shop: boolean
  shopTime: string
  /** Søndagsoverblik over næste uge */
  week: boolean
  weekTime: string
}

type Status = 'unsupported' | 'needs-install' | 'off' | 'on' | 'denied'

interface State {
  status: Status
  prefs: PushPrefs
  busy: boolean
  error: string | null
}

const PREFS_KEY = 'hapzer:push:v1'
const FUNCTION = 'push-reminders'

const defaultPrefs: PushPrefs = { thaw: true, thawTime: '20:00', dinner: true, dinnerTime: '16:00', shop: true, shopTime: '09:00', week: true, weekTime: '17:00' }

const loadPrefs = (): PushPrefs => {
  try {
    return { ...defaultPrefs, ...(JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<PushPrefs>) }
  } catch {
    return defaultPrefs
  }
}

const supported = () => !isNativeApp() && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const standalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

const initialStatus = (): Status => {
  if (nativeRemindersSupported()) return 'off'
  if (!supported()) return isIos() && !standalone() ? 'needs-install' : 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  return 'off'
}

let state: State = { status: initialStatus(), prefs: loadPrefs(), busy: false, error: null }
const listeners = new Set<() => void>()
const set = (p: Partial<State>) => {
  state = { ...state, ...p }
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const usePush = () => useSyncExternalStore(subscribe, () => state)

const currentSubscription = async () => {
  if (!supported()) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return (await reg?.pushManager.getSubscription()) ?? null
}

/** Tjek om denne telefon allerede er tilmeldt */
export async function refreshPushStatus() {
  if (nativeRemindersSupported()) return set({ status: await nativeStatus() })
  if (!supported()) return
  const sub = await currentSubscription()
  if (sub) set({ status: 'on' })
  else if (Notification.permission === 'denied') set({ status: 'denied' })
}

const b64ToBytes = (b64: string) => {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(s, (c) => c.charCodeAt(0))
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Notifikationer kræver fælles husstand (Supabase).')
  const { data, error } = await supabase.functions.invoke(FUNCTION, { body })
  if (error) {
    let msg = error.message
    try {
      const ctx = (error as { context?: Response }).context
      const j = ctx ? ((await ctx.json()) as { error?: string }) : null
      if (j?.error) msg = j.error
    } catch {
      /* ingen detaljer */
    }
    if (/Failed to send|not found|404/i.test(msg)) msg = 'Notifikationstjenesten er ikke sat op i Supabase endnu.'
    throw new Error(msg)
  }
  return data as T
}

async function saveSubscription(sub: PushSubscription, householdId: string) {
  const j = sub.toJSON()
  const { error } = await supabase!.from('push_subscriptions').upsert(
    { endpoint: sub.endpoint, household_id: householdId, p256dh: j.keys?.p256dh, auth: j.keys?.auth, prefs: state.prefs, updated_at: new Date().toISOString() },
    { onConflict: 'endpoint' },
  )
  if (error) throw new Error(error.message.includes('push_subscriptions') ? 'Tabellen til notifikationer mangler. Kør 003_push.sql i Supabase.' : error.message)
}

export async function enablePush(householdId: string) {
  set({ busy: true, error: null })
  try {
    if (nativeRemindersSupported()) {
      set({ status: (await enableNativeReminders()) ? 'on' : 'denied' })
      return
    }
    const perm = await Notification.requestPermission()
    if (perm !== 'granted') {
      set({ status: perm === 'denied' ? 'denied' : 'off' })
      return
    }
    const { publicKey } = await invoke<{ publicKey: string }>({ action: 'key' })
    const reg = await navigator.serviceWorker.ready
    let sub = await reg.pushManager.getSubscription()
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) })
    await saveSubscription(sub, householdId)
    set({ status: 'on' })
  } catch (e) {
    set({ error: (e as Error).message })
  } finally {
    set({ busy: false })
  }
}

export async function disablePush() {
  set({ busy: true, error: null })
  try {
    if (nativeRemindersSupported()) {
      await disableNativeReminders()
      set({ status: 'off' })
      return
    }
    const sub = await currentSubscription()
    if (sub) {
      await supabase?.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
      await sub.unsubscribe()
    }
    set({ status: 'off' })
  } catch (e) {
    set({ error: (e as Error).message })
  } finally {
    set({ busy: false })
  }
}

export async function updatePushPrefs(p: Partial<PushPrefs>) {
  const prefs = { ...state.prefs, ...p }
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  set({ prefs, error: null })
  if (nativeRemindersSupported()) return refreshNativeReminders().catch((e: Error) => set({ error: e.message }))
  const sub = await currentSubscription()
  if (sub && supabase) {
    const { error } = await supabase.from('push_subscriptions').update({ prefs, updated_at: new Date().toISOString() }).eq('endpoint', sub.endpoint)
    if (error) set({ error: error.message })
  }
}

export async function testPush() {
  set({ busy: true, error: null })
  try {
    if (nativeRemindersSupported()) {
      await testNativeReminder()
      return
    }
    const sub = await currentSubscription()
    if (!sub) throw new Error('Telefonen er ikke tilmeldt.')
    await invoke({ action: 'test', endpoint: sub.endpoint })
  } catch (e) {
    set({ error: (e as Error).message })
  } finally {
    set({ busy: false })
  }
}

/** Startes fra main.tsx. Gør kun noget i Android-appen */
export const startReminders = () => startNativeReminders(() => state.prefs)
