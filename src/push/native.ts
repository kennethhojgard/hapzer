import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { allRecipes, getData, onDataChange } from '../store'
import { isNativeApp } from '../lib/walletNative'
import { getSync, onSyncChange } from '../sync/sync'
import type { PushPrefs } from './push'
import { upcomingReminders, type Reminder } from './reminders'

/**
 * Påmindelser i Android-appen. Web push findes ikke i en Android-app, så telefonens eget
 * ur viser dem. De lægges ud på ny, hver gang Hapzer åbnes, eller madplanen ændres.
 */
const ON_KEY = 'hapzer:native-reminders:v1'
const CHANNEL = 'paamindelser'

/** Ældre app-filer mangler den indbyggede del og skal opdateres først */
export const nativeRemindersSupported = () => isNativeApp() && Capacitor.isPluginAvailable('LocalNotifications')

const wanted = () => localStorage.getItem(ON_KEY) === '1'

export async function nativeStatus(): Promise<'on' | 'off' | 'denied'> {
  if (!wanted()) return 'off'
  return (await LocalNotifications.checkPermissions()).display === 'granted' ? 'on' : 'denied'
}

let readPrefs: (() => PushPrefs) | null = null
/** Det, telefonen sidst fik besked på, så uændrede påmindelser ikke lægges ud igen */
let last = ''
let queue: Promise<void> = Promise.resolve()

const toNotification = (r: Reminder, exact: boolean) => ({
  id: r.id,
  title: r.title,
  body: r.body,
  largeBody: r.body,
  channelId: CHANNEL,
  isExactNotification: exact,
  schedule: { at: r.at, allowWhileIdle: true },
  extra: { hash: r.hash },
})

async function apply() {
  const phase = getSync().phase
  if (!readPrefs) return
  if (phase === 'signed-out' || phase === 'no-household' || !wanted()) {
    if (last === 'none') return
    await LocalNotifications.cancelAll()
    last = 'none'
    return
  }
  if (phase !== 'ready') return
  if ((await LocalNotifications.checkPermissions()).display !== 'granted') return
  const data = getData()
  const reminders = upcomingReminders(data, allRecipes(data), readPrefs())
  const next = JSON.stringify(reminders)
  if (next === last) return
  // Må telefonen ikke ramme på minuttet, vises de lidt senere i stedet for at åbne indstillingerne
  const exact = (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted'
  last = ''
  await LocalNotifications.cancelAll()
  if (reminders.length) await LocalNotifications.schedule({ notifications: reminders.map((r) => toNotification(r, exact)) })
  last = next
}

/** Én ad gangen, så to ændringer lige efter hinanden ikke blander sig */
export const refreshNativeReminders = () => (queue = queue.catch(() => {}).then(apply))

let timer: ReturnType<typeof setTimeout> | undefined
const refreshSoon = () => {
  clearTimeout(timer)
  timer = setTimeout(() => void refreshNativeReminders().catch((e) => console.error('påmindelser', e)), 800)
}

/** Returnerer false, hvis telefonen ikke giver lov */
export async function enableNativeReminders() {
  if ((await LocalNotifications.requestPermissions()).display !== 'granted') return false
  localStorage.setItem(ON_KEY, '1')
  await refreshNativeReminders()
  return true
}

export async function disableNativeReminders() {
  localStorage.removeItem(ON_KEY)
  await refreshNativeReminders()
}

export const testNativeReminder = () =>
  LocalNotifications.schedule({
    notifications: [
      {
        id: 1,
        title: 'Hapzer',
        body: 'Påmindelser virker 🎉',
        channelId: CHANNEL,
        isExactNotification: false,
        extra: { hash: 'kalender' },
      },
    ],
  })

let started = false
/** Startes én gang fra main.tsx */
export function startNativeReminders(prefs: () => PushPrefs) {
  if (started || !nativeRemindersSupported()) return
  started = true
  readPrefs = prefs
  void LocalNotifications.createChannel({ id: CHANNEL, name: 'Påmindelser', description: 'Aftensmad, optøning, indkøbsdage og næste uge', importance: 3 }).catch(() => {})
  void LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
    const hash = (notification?.extra as { hash?: string } | undefined)?.hash
    if (hash) location.hash = hash
  })
  onDataChange(refreshSoon)
  onSyncChange(refreshSoon)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshSoon()
    // Når appen forlades, må en ændring lige før ikke nå at blive tabt
    else void refreshNativeReminders().catch(() => {})
  })
  refreshSoon()
}
