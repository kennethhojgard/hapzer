// Android-appen (Capacitor) læser Google Wallet-notifikationer og lægger betalingerne i kø.
// Her hentes køen: køb i dagligvarebutikker gemmes automatisk som et beløb i Budget,
// andre køb venter, til I selv vælger, om de var madindkøb.
import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core'
import { saveReceipt } from '../store'
import { getSync, onSyncChange } from '../sync/sync'
import { toKey } from './dates'

export interface WalletPayment {
  id: string
  amount: number
  merchant: string
  raw: string
  time: number
}

export interface WalletRaw {
  pkg: string
  raw: string
  time: number
}

interface WalletListenerPlugin {
  isEnabled(): Promise<{ enabled: boolean }>
  openSettings(): Promise<void>
  openAppInfo(): Promise<void>
  getPending(): Promise<{ payments: WalletPayment[] }>
  getRecent(): Promise<{ notifications: WalletRaw[] }>
  remove(o: { ids: string[] }): Promise<void>
  addListener(event: 'payment', fn: (p: WalletPayment) => void): Promise<unknown>
}

const Wallet = registerPlugin<WalletListenerPlugin>('WalletListener')

/** Kører Hapzer som Android-app (og ikke i Chrome)? */
export const isNativeApp = () => Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

/** Dagligvarekæder: navnet i Wallet kan være "NETTO 7123 KBH" eller "Foetex Bispebjerg" */
const CHAINS: [RegExp, string][] = [
  [/netto/i, 'Netto'],
  [/rema\s*1000|^rema\b/i, 'Rema 1000'],
  [/f(ø|oe|o)tex/i, 'Føtex'],
  [/bilka/i, 'Bilka'],
  [/lidl/i, 'Lidl'],
  [/aldi/i, 'Aldi'],
  [/superbrugsen|super\s*brugsen/i, 'SuperBrugsen'],
  [/dagli.?brugsen/i, "Dagli'Brugsen"],
  [/kvickly/i, 'Kvickly'],
  [/365\s*discount|coop\s*365/i, '365discount'],
  [/\bcoop\b|brugsen/i, 'Coop'],
  [/meny/i, 'Meny'],
  [/\bspar\b/i, 'Spar'],
  [/min\s*k(ø|oe|o)bmand/i, 'Min Købmand'],
  [/l(ø|oe|o)vbjerg/i, 'Løvbjerg'],
  [/irma/i, 'Irma'],
  [/nemlig/i, 'Nemlig.com'],
  [/salling/i, 'Salling'],
  [/abc\s*lavpris/i, 'ABC Lavpris'],
  [/fakta/i, 'Fakta'],
  [/pandasia|asia\s*market/i, 'Asiatisk butik'],
]

export const chainOf = (merchant: string): string | undefined => CHAINS.find(([re]) => re.test(merchant))?.[1]

// ---------- Ventende køb (ikke dagligvarebutik) ----------
let waiting: WalletPayment[] = []
const listeners = new Set<() => void>()
const changed = () => listeners.forEach((f) => f())
export const walletWaiting = () => waiting
export const onWalletChange = (f: () => void) => {
  listeners.add(f)
  return () => void listeners.delete(f)
}

export function saveWalletPayment(p: WalletPayment, store?: string) {
  saveReceipt({
    id: `wallet-${p.id}`,
    date: toKey(new Date(p.time)),
    store: store ?? (chainOf(p.merchant) || p.merchant || undefined),
    total: Math.round(p.amount * 100) / 100,
    items: [],
    source: 'wallet',
    createdAt: p.time,
  })
}

/** Beløb og butik ud fra notifikationens tekst ("REMA 1000 | 243,50 kr. med ..."), som WalletStore.java gør det */
export function paymentFromRaw(n: WalletRaw): WalletPayment | undefined {
  const re = /(?:kr\.?|DKK)\s*(\d[\d.\s]*(?:,\d{1,2})?)|(\d[\d.\s]*(?:,\d{1,2})?)\s*(?:kr|DKK)/i
  // Titlen (butikken) kan selv slutte på et tal, så teksten læses først
  const [title, ...rest] = n.raw.split(' | ')
  const inText = re.exec(rest.join(' | '))
  const m = inText ?? re.exec(title)
  const num = (m?.[1] ?? m?.[2])?.replace(/\s/g, '')
  if (!num) return undefined
  const amount = Number(/\.\d{1,2}$/.test(num) ? num : num.replace(/\./g, '').replace(',', '.'))
  if (!(amount > 0)) return undefined
  // Samme id som i WalletStore.java, så et køb aldrig bliver gemt to gange
  return { id: `w${Math.floor(n.time / 60000)}-${Math.round(amount * 100)}`, amount, merchant: inText ? title : (rest[0] ?? ''), raw: n.raw, time: n.time }
}

/**
 * Køen må først tømmes, når husstanden er klar. Ellers bliver købet overskrevet, når husstandens data hentes,
 * og så er det væk begge steder (Kenneth 28/12: et køb i Rema kom aldrig i Budget)
 */
export const canSave = () => {
  const { localOnly, phase } = getSync()
  return localOnly || phase === 'disabled' || phase === 'ready'
}

// ---------- Skjulte køb ----------
// Android 15+ skjuler tekst, der ligner en engangskode ("Følsomt indhold i notifikationen er skjult").
// "REMA 1000 | 240,56 kr." blev ramt (Kenneth 28/12), så her kendes kun tidspunktet, og I skriver selv beløbet
export interface HiddenPayment {
  id: string
  time: number
}
const HIDDEN_KEY = 'hapzer:wallet-skjult:v1'
const HIDDEN_DAYS = 7
export const isHiddenRaw = (n: WalletRaw) =>
  n.pkg === 'com.google.android.apps.walletnfcrel' && !paymentFromRaw(n) && /følsomt.*skjult|sensitive.*hidden/i.test(n.raw)
const answered = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? '[]') as string[]
  } catch {
    return []
  }
}
let hidden: HiddenPayment[] = []
export const walletHidden = () => hidden

async function findHidden() {
  const { notifications } = await Wallet.getRecent()
  const done = answered()
  const found = new Map<string, HiddenPayment>()
  for (const n of notifications) {
    const id = `s${Math.floor(n.time / 60000)}`
    if (isHiddenRaw(n) && !done.includes(id) && Date.now() - n.time < HIDDEN_DAYS * 864e5) found.set(id, { id, time: n.time })
  }
  hidden = [...found.values()].sort((a, b) => b.time - a.time)
}

/** Beløbet er skrevet ind, eller det var ikke madindkøb: spørg ikke igen */
export function answerHidden(id: string) {
  // Telefonen husker kun de sidste 20 notifikationer, så listen behøver ikke være længere
  localStorage.setItem(HIDDEN_KEY, JSON.stringify([id, ...answered()].slice(0, 40)))
  hidden = hidden.filter((h) => h.id !== id)
  changed()
}

/** Hent køen fra telefonen, gem dagligvarekøb og behold resten som ventende */
export async function syncWalletPayments(): Promise<number> {
  if (!isNativeApp() || !canSave()) return 0
  const { payments } = await Wallet.getPending()
  // Man kan være logget ud, mens telefonen svarede
  if (!canSave()) return 0
  const done: string[] = []
  const rest: WalletPayment[] = []
  for (const p of payments) {
    const chain = chainOf(p.merchant) ?? chainOf(p.raw)
    if (chain) {
      saveWalletPayment(p, chain)
      done.push(p.id)
    } else rest.push(p)
  }
  if (done.length) await Wallet.remove({ ids: done })
  waiting = rest.sort((a, b) => b.time - a.time)
  await findHidden().catch(() => {})
  changed()
  return done.length
}

/** Et ventende køb: gem det som madindkøb eller drop det */
export async function decideWalletPayment(p: WalletPayment, save: boolean) {
  if (save) saveWalletPayment(p)
  await Wallet.remove({ ids: [p.id] })
  waiting = waiting.filter((x) => x.id !== p.id)
  changed()
}

export const walletEnabled = async () => (isNativeApp() ? (await Wallet.isEnabled()).enabled : false)
export const openWalletSettings = () => Wallet.openSettings()
export const openAppInfo = () => Wallet.openAppInfo()
export const recentWalletNotifications = async () => (isNativeApp() ? (await Wallet.getRecent()).notifications : [])

let started = false
/** Startes én gang fra main.tsx: ved start, når appen kommer frem igen, og ved hver ny betaling */
export function startWalletSync() {
  if (started || !isNativeApp()) return
  started = true
  // Lyse ikoner (ur, batteri) på den mørkegrønne stribe øverst
  void SystemBars.setStyle({ style: SystemBarsStyle.Dark, bar: SystemBarType.StatusBar }).catch(() => {})
  const run = () => void syncWalletPayments().catch(() => {})
  run()
  let ready = canSave()
  onSyncChange(() => {
    const now = canSave()
    if (now && !ready) run()
    ready = now
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') run()
  })
  void Wallet.addListener('payment', run).catch(() => {})
}
