import { useSyncExternalStore } from 'react'
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { supabase } from '../sync/client'
import type { AppData } from '../types'
import { addDays, fromKey, toKey } from '../lib/dates'
import { thawText, toThaw } from '../lib/thaw'
import { allRecipes, getData, setBusyDays } from '../store'
import { cookMinutesOn } from '../lib/leftovers'
import { servingsLabel } from '../lib/portions'
import { birthdayName, isBirthdayEvent } from '../lib/birthdays'

/**
 * Google Kalender direkte fra browseren med Google Identity Services (ingen server).
 * Client ID er offentligt og må ligge i koden. Det sættes med VITE_GOOGLE_CLIENT_ID ved build
 * (repo-variabel GOOGLE_CLIENT_ID) eller i FALLBACK_CLIENT_ID herunder.
 *
 * Indstillinger og adgangsnøgle gemmes kun på denne enhed, for hver person har sin egen Google-konto.
 */
const FALLBACK_CLIENT_ID = '74702702422-gp4cb7tjkk81l9sraud07lnlsbq1n2as.apps.googleusercontent.com'
export const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || FALLBACK_CLIENT_ID
export const googleConfigured = !!clientId

// Den mindste adgang, der dækker det, appen gør:
// - calendar.events: læse aftaler i de valgte kalendere og skrive madplanen i en af dem. Begge dele kan være
//   en delt kalender, som en anden ejer, så calendar.events.owned er ikke nok
// - calendar.calendarlist.readonly: vise listen, man vælger kalendere fra
// Står også i public/om.html og public/privatliv.html, så ret dem, hvis adgangen ændres
const SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
].join(' ')
/** Kun de felter appen bruger. Beskrivelse, sted og deltagere hentes aldrig fra Google */
const EVENT_FIELDS = 'nextPageToken,items(summary,eventType,status,transparency,start,end,extendedProperties/private)'
const CALENDAR_FIELDS = 'items(id,summary,primary,accessRole,backgroundColor)'
const API = 'https://www.googleapis.com/calendar/v3'

const SETTINGS_KEY = 'hapzer:google:v1'
const TOKEN_KEY = 'hapzer:google-token:v1'
const BUSY_KEY = 'hapzer:busy:v1'

export interface GoogleSettings {
  connected: boolean
  /** Kalender madplanen skrives i */
  calendarId: string
  calendarName: string
  /** Kalendere der læses for at finde travle dage */
  busyCalendarIds: string[]
  dinnerTime: string
  dinnerMinutes: number
  thawEvent: boolean
  thawTime: string
  /** Opdatér kalenderen automatisk når madplanen ændres (kun mens appen er åben og logget ind) */
  autoSync: boolean
  lastSync?: number
  /** Husstandens server holder Google-adgangen frisk, så der ikke skal logges ind hver time */
  server?: boolean
}

export interface BusyEvent {
  title: string
  start: string
  end: string
  allDay: boolean
}

export interface BusyDay {
  /** Optaget i tidsrummet omkring aftensmaden (15–20) */
  busyEvening: boolean
  events: BusyEvent[]
  /** Hvem der har fødselsdag (fra kalenderen) */
  birthdays?: string[]
}

export interface CalendarListItem {
  id: string
  summary: string
  primary?: boolean
  accessRole: string
  backgroundColor?: string
}

interface State {
  settings: GoogleSettings
  busy: Record<string, BusyDay>
  /** Fødselsdage fundet ved den årlige gennemgang af kalenderen (dato → navne) */
  birthdayScan: Record<string, string[]>
  token: { value: string; expires: number } | null
  syncing: boolean
  error: string | null
}

const defaultSettings: GoogleSettings = {
  connected: false,
  calendarId: 'primary',
  calendarName: 'Min kalender',
  busyCalendarIds: ['primary'],
  dinnerTime: '17:30',
  dinnerMinutes: 60,
  thawEvent: true,
  thawTime: '20:00',
  autoSync: true,
}

const read = <T,>(key: string, store: Storage = localStorage): T | null => {
  try {
    const raw = store.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}
const write = (key: string, v: unknown, store: Storage = localStorage) => {
  try {
    store.setItem(key, JSON.stringify(v))
  } catch {
    /* fx privat browsing */
  }
}

let state: State = {
  settings: { ...defaultSettings, ...(read<GoogleSettings>(SETTINGS_KEY) ?? {}) },
  busy: read<Record<string, BusyDay>>(BUSY_KEY) ?? {},
  birthdayScan: {},
  token: read<State['token']>(TOKEN_KEY, sessionStorage),
  syncing: false,
  error: null,
}
const listeners = new Set<() => void>()
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch }
  if (patch.settings) write(SETTINGS_KEY, state.settings)
  if (patch.busy) write(BUSY_KEY, state.busy)
  if ('token' in patch) write(TOKEN_KEY, state.token, sessionStorage)
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useGoogle = () => useSyncExternalStore(subscribe, () => state)
export const getGoogle = () => state

/** Travle dage fra Google Kalender (nøgle YYYY-MM-DD). Bruges også af madplansforslag. */
export const getBusyDays = () => state.busy

// Madplansforslag vælger hurtige retter på travle aftener. Holdes ajour ved opstart og når kalenderen hentes.
let lastBusy: State['busy'] | null = null
const pushBusy = () => {
  if (state.busy === lastBusy) return
  lastBusy = state.busy
  setBusyDays(Object.entries(state.busy).filter(([, d]) => d.busyEvening).map(([k]) => k))
}
pushBusy()
subscribe(pushBusy)

export const updateGoogleSettings = (s: Partial<GoogleSettings>) => set({ settings: { ...state.settings, ...s } })

// ---------- Login med Google Identity Services ----------
interface TokenResponse {
  access_token?: string
  expires_in?: number
  error?: string
  error_description?: string
}
interface TokenClient {
  requestAccessToken: (o?: { prompt?: string }) => void
}
interface CodeClient {
  requestCode: () => void
}
interface GoogleGlobal {
  accounts: {
    oauth2: {
      initTokenClient: (c: {
        client_id: string
        scope: string
        callback: (r: TokenResponse) => void
        error_callback?: (e: { type: string; message?: string }) => void
      }) => TokenClient
      initCodeClient: (c: {
        client_id: string
        scope: string
        ux_mode: 'popup'
        callback: (r: { code?: string; error?: string; error_description?: string }) => void
        error_callback?: (e: { type: string; message?: string }) => void
      }) => CodeClient
      revoke: (token: string, done?: () => void) => void
    }
  }
}
declare global {
  interface Window {
    google?: GoogleGlobal
  }
}

let gisPromise: Promise<GoogleGlobal> | null = null
const loadGis = () => {
  gisPromise ??= new Promise((resolve, reject) => {
    if (window.google?.accounts) return resolve(window.google)
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = () => (window.google ? resolve(window.google) : reject(new Error('Google kunne ikke indlæses')))
    s.onerror = () => {
      gisPromise = null
      reject(new Error('Google kunne ikke indlæses. Tjek din forbindelse.'))
    }
    document.head.appendChild(s)
  })
  return gisPromise
}

const tokenValid = () => !!state.token && state.token.expires > Date.now() + 60_000
export const hasValidToken = tokenValid

// ---------- Varig adgang via husstandens server (Edge Function "google-token") ----------
const FN = 'google-token'
const saveToken = (access: string, expiresIn = 3600) => set({ token: { value: access, expires: Date.now() + expiresIn * 1000 } })

let silent: Promise<string | null> | null = null
/** Ny adgangsnøgle fra serveren uden pop-up. null hvis serveren ikke kan (ikke sat op, ikke logget ind, nøgle tilbagekaldt) */
function serverToken(): Promise<string | null> {
  if (!state.settings.server || !supabase) return Promise.resolve(null)
  silent ??= (async () => {
    try {
      // Uden login svarer serveren også 401, men så er nøglen der stadig
      const { data: session } = await supabase!.auth.getSession()
      if (!session.session) return null
      const { data, error } = await supabase!.functions.invoke(FN, { body: { action: 'token' } })
      if (error || !data?.access_token) {
        const status = (error as { context?: { status?: number } } | null)?.context?.status
        // 401/404: nøglen findes ikke længere. Så skal man logge ind med Google igen
        if (status === 401 || status === 404) updateGoogleSettings({ server: false })
        return null
      }
      saveToken(data.access_token, data.expires_in)
      return data.access_token as string
    } catch {
      return null
    } finally {
      silent = null
    }
  })()
  return silent
}

// ---------- Samme Google-forbindelse på alle brugerens enheder ----------
// Nøglen på serveren hører til brugeren, ikke til enheden. En ny enhed (fx Android-appen, hvor Google-login
// ikke virker) forbinder sig derfor selv, når brugeren er logget ind og har forbundet et andet sted.
// En enhed, hvor man selv har trykket "Afbryd", gør det ikke.
const OFF_KEY = 'hapzer:google-off:v1'
const deviceOptedOut = () => read<boolean>(OFF_KEY) === true

let adopting: Promise<boolean> | null = null
/** Forbind denne enhed via serverens varige nøgle, hvis brugeren har en. Ingen pop-up */
export function adoptServerConnection(): Promise<boolean> {
  if (!supabase) return Promise.resolve(false)
  if (state.settings.connected && state.settings.server) return Promise.resolve(true)
  adopting ??= (async () => {
    try {
      const { data: session } = await supabase!.auth.getSession()
      if (!session.session) return false
      const { data, error } = await supabase!.functions.invoke(FN, { body: { action: 'token' } })
      if (error || !data?.access_token) return false
      saveToken(data.access_token, data.expires_in)
      updateGoogleSettings({ connected: true, server: true })
      return true
    } catch {
      return false
    } finally {
      adopting = null
    }
  })()
  return adopting
}

// ---------- Google-login i en almindelig browser (Android-appen) ----------
// Google tillader ikke login inde i appens WebView. Appen beder serveren om en signeret "state" for den
// Hapzer-bruger, der er logget ind i appen, og åbner Googles login i telefonens browser. Google sender
// koden til public/google-callback.html, som åbner appen igen med den. Appen tjekker, at svaret hører til det
// login, den selv startede, og afslutter hos serveren med brugerens eget login.
const PENDING_KEY = 'hapzer:google-pending:v1'
const isNative = () => !!(window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()

async function connectInBrowser() {
  if (!supabase) throw new Error('Log ind i husstanden først')
  const { data: session } = await supabase.auth.getSession()
  if (!session.session) throw new Error('Log ind i husstanden først')
  // Ældre app-filer kan ikke åbnes igen fra browseren
  if (!Capacitor.isPluginAvailable('App')) throw new Error('Hent den nyeste Hapzer-app først. Så kan kalenderen forbindes.')
  const redirect = new URL('google-callback.html', location.origin + import.meta.env.BASE_URL).href
  const { data, error } = await supabase.functions.invoke(FN, { body: { action: 'start', redirect } })
  if (error || !data?.state) throw new Error('Login i browseren kunne ikke startes. Er den nye udgave af google-token lagt op i Supabase?')
  const q = new URLSearchParams({
    client_id: data.client_id || clientId,
    redirect_uri: redirect,
    response_type: 'code',
    scope: SCOPES,
    access_type: 'offline',
    prompt: 'select_account consent',
    include_granted_scopes: 'true',
    state: data.state,
  })
  write(PENDING_KEY, { state: data.state, at: Date.now() })
  // Appen åbner adresser uden for Hapzer i telefonens browser
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${q}`)
}

async function finishBrowserLogin(answer: URLSearchParams) {
  const pending = read<{ state: string; at: number }>(PENDING_KEY)
  // Svar, vi ikke selv har bedt om, eller som allerede er brugt, ignoreres
  if (!supabase || !pending?.state || answer.get('state') !== pending.state) return
  localStorage.removeItem(PENDING_KEY)
  if (Date.now() - pending.at > 15 * 60_000) return set({ error: 'Det tog for lang tid. Prøv igen.' })
  const { data, error } = await supabase.functions.invoke(FN, { body: { action: 'connect', code: answer.get('code'), state: pending.state } })
  if (error || !data?.access_token) return set({ error: 'Kalenderen blev ikke forbundet. Prøv igen.' })
  saveToken(data.access_token, data.expires_in)
  updateGoogleSettings({ connected: true, server: !!data.stored })
  set({ error: null })
}

/** Startes fra main.tsx: afslutter forbindelsen, når browseren åbner Android-appen igen */
export function receiveCalendarLogin() {
  if (!isNative() || !Capacitor.isPluginAvailable('App')) return
  const open = (url?: string) => {
    if (!url?.startsWith('dk.hapzer.app://login?')) return
    const answer = new URLSearchParams(url.slice(url.indexOf('?') + 1))
    if (answer.get('kalender')) void finishBrowserLogin(answer).catch(() => set({ error: 'Kalenderen blev ikke forbundet. Prøv igen.' }))
  }
  void App.addListener('appUrlOpen', (e) => open(e.url))
  // Var appen lukket imens, ligger svaret i den adresse, den blev startet med
  void App.getLaunchUrl().then((r) => open(r?.url))
}

if (supabase) {
  supabase.auth.onAuthStateChange((event, session) => {
    if (!session || (event !== 'INITIAL_SESSION' && event !== 'SIGNED_IN')) return
    if (state.settings.connected || deviceOptedOut()) return
    // Uden for auth-callback'en, så Supabase ikke låser sig selv
    setTimeout(() => void adoptServerConnection(), 0)
  })
}

/** Sørger for en gyldig adgangsnøgle uden pop-up, hvis det kan lade sig gøre */
export async function ensureToken(): Promise<boolean> {
  if (tokenValid()) return true
  return !!(await serverToken())
}

/** Login med Google, hvor serveren gemmer en varig nøgle. false hvis serveren ikke er sat op */
async function connectViaServer(google: GoogleGlobal): Promise<string | null> {
  if (!supabase) return null
  const { data: session } = await supabase.auth.getSession()
  if (!session.session) return null
  const code = await new Promise<string>((resolve, reject) => {
    google.accounts.oauth2
      .initCodeClient({
        client_id: clientId,
        scope: SCOPES,
        ux_mode: 'popup',
        callback: (r) => (r.code ? resolve(r.code) : reject(new Error(r.error_description || r.error || 'Login blev afbrudt'))),
        error_callback: (e) => reject(new Error(e.type === 'popup_closed' ? 'Login blev lukket' : e.message || 'Login fejlede')),
      })
      .requestCode()
  })
  const { data, error } = await supabase.functions.invoke(FN, { body: { action: 'connect', code } })
  if (error || !data?.access_token) return null
  updateGoogleSettings({ server: !!data.stored || !!state.settings.server })
  saveToken(data.access_token, data.expires_in)
  return data.access_token as string
}

/** Slå varig adgang til for en, der allerede er forbundet. Skal kaldes fra et klik */
export async function enableServerSync(): Promise<boolean> {
  set({ error: null })
  try {
    const google = await loadGis()
    return !!(await connectViaServer(google))
  } catch (e) {
    set({ error: (e as Error).message })
    return false
  }
}

/** Henter en adgangsnøgle. Skal kaldes fra et klik første gang, ellers blokerer browseren pop-uppen. */
async function getToken(interactive: boolean): Promise<string> {
  if (tokenValid()) return state.token!.value
  const fromServer = await serverToken()
  if (fromServer) return fromServer
  if (!interactive) throw new NeedsLogin()
  if (!clientId) throw new Error('Google er ikke sat op endnu (mangler Client ID).')
  const google = await loadGis()
  // Med login i husstanden: lad serveren gemme en varig nøgle. Virker det ikke, bruges det almindelige login
  if (!state.settings.server) {
    const viaServer = await connectViaServer(google).catch((e: Error) => {
      if (/lukket|afbrudt/.test(e.message)) throw e
      return null
    })
    if (viaServer) return viaServer
  }
  return new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPES,
      callback: (r) => {
        if (!r.access_token) return reject(new Error(r.error_description || r.error || 'Login blev afbrudt'))
        set({ token: { value: r.access_token, expires: Date.now() + (r.expires_in ?? 3600) * 1000 } })
        resolve(r.access_token)
      },
      error_callback: (e) => reject(new Error(e.type === 'popup_closed' ? 'Login blev lukket' : e.message || 'Login fejlede')),
    })
    client.requestAccessToken({ prompt: state.settings.connected ? '' : 'consent' })
  })
}

export class NeedsLogin extends Error {
  constructor() {
    super('Log ind med Google igen')
  }
}

async function api<T>(path: string, init: RequestInit = {}, interactive = false): Promise<T> {
  const token = await getToken(interactive)
  const res = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  })
  if (res.status === 401) {
    set({ token: null })
    throw new NeedsLogin()
  }
  if (res.status === 204) return undefined as T
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error((body as { error?: { message?: string } }).error?.message || `Google svarede ${res.status}`)
    ;(err as Error & { status?: number }).status = res.status
    throw err
  }
  return body as T
}

export async function connectGoogle() {
  set({ error: null })
  write(OFF_KEY, false)
  // Har brugeren allerede forbundet på en anden enhed, bruges den forbindelse (virker også i Android-appen)
  if (await adoptServerConnection()) return
  if (isNative()) {
    try {
      await connectInBrowser()
    } catch (e) {
      set({ error: (e as Error).message })
      throw e
    }
    return
  }
  try {
    await getToken(true)
    updateGoogleSettings({ connected: true })
  } catch (e) {
    set({ error: (e as Error).message })
    throw e
  }
}

export function disconnectGoogle() {
  write(OFF_KEY, true)
  const t = state.token?.value
  if (t) window.google?.accounts.oauth2.revoke(t)
  if (state.settings.server && supabase) supabase.functions.invoke(FN, { body: { action: 'disconnect' } }).catch(() => {})
  set({ token: null, busy: {}, error: null, settings: { ...state.settings, connected: false, lastSync: undefined, server: false } })
}

/** Ved log ud: fjern aftaler og adgang fra enheden. Forbindelsen på kontoen bliver og kommer igen ved næste login */
export function forgetGoogleOnDevice() {
  set({ token: null, busy: {}, birthdayScan: {}, error: null, settings: { ...state.settings, connected: false, lastSync: undefined, server: false } })
}

export async function listCalendars(): Promise<CalendarListItem[]> {
  const r = await api<{ items: CalendarListItem[] }>(`/users/me/calendarList?${new URLSearchParams({ minAccessRole: 'reader', fields: CALENDAR_FIELDS })}`, {}, true)
  return r.items.sort((a, b) => Number(!!b.primary) - Number(!!a.primary) || a.summary.localeCompare(b.summary, 'da'))
}

// ---------- Madplan → begivenheder ----------
const TZ = 'Europe/Copenhagen'

/** Faste begivenheds-id'er, så samme dag altid opdaterer samme begivenhed (også fra to telefoner). Kun 0-9a-v er tilladt. */
const eventId = (kind: 'dinner' | 'thaw', dateKey: string) => `hap${kind === 'dinner' ? 'd' : 't'}${dateKey.replaceAll('-', '')}`

const pad = (n: number) => String(n).padStart(2, '0')
const localDateTime = (dateKey: string, time: string, plusMinutes = 0) => {
  const [h, m] = time.split(':').map(Number)
  const d = fromKey(dateKey)
  d.setHours(h, m + plusMinutes, 0, 0)
  return `${toKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`
}

const appUrl = () => `${location.origin}${location.pathname}#kalender`

interface EventBody {
  summary: string
  description: string
  start: { dateTime: string; timeZone: string }
  end: { dateTime: string; timeZone: string }
  reminders: { useDefault: boolean; overrides?: { method: 'popup'; minutes: number }[] }
  transparency: 'transparent' | 'opaque'
  colorId?: string
  status: 'confirmed'
  extendedProperties: { private: Record<string, string> }
}

function buildEvents(data: AppData, dateKey: string, s: GoogleSettings) {
  const meal = data.plan[dateKey]
  const out: { id: string; body: EventBody }[] = []
  if (!meal) return out
  const all = allRecipes(data)
  const byId = new Map(all.map((r) => [r.id, r]))
  const recipe = meal.recipeId ? byId.get(meal.recipeId) : undefined
  const minutes = recipe ? cookMinutesOn(recipe, dateKey, data.plan, byId) : 0
  const title = recipe?.title ?? meal.note
  if (!title) return out
  const lines = recipe
    ? [
        `${servingsLabel(meal.servings, !!meal.eaters || !Number.isInteger(meal.servings))} · ${minutes} min · ${recipe.cuisine}`,
        '',
        'Ingredienser:',
        ...recipe.ingredients.map((i) => `• ${[i.amount, i.unit, i.name].filter(Boolean).join(' ')}`),
        '',
        `Åbn i Hapzer: ${appUrl()}`,
      ]
    : [`Åbn i Hapzer: ${appUrl()}`]
  out.push({
    id: eventId('dinner', dateKey),
    body: {
      summary: `🍽 ${title}`,
      description: lines.join('\n'),
      start: { dateTime: localDateTime(dateKey, s.dinnerTime), timeZone: TZ },
      end: { dateTime: localDateTime(dateKey, s.dinnerTime, s.dinnerMinutes), timeZone: TZ },
      reminders: { useDefault: false, overrides: recipe ? [{ method: 'popup', minutes: Math.max(minutes, 15) }] : [] },
      transparency: 'transparent',
      colorId: '10',
      status: 'confirmed',
      extendedProperties: { private: { hapzer: 'dinner', date: dateKey } },
    },
  })
  const frozen = recipe ? toThaw(recipe, data.settings.freezer) : []
  if (s.thawEvent && recipe && frozen.length) {
    const dayBefore = toKey(addDays(fromKey(dateKey), -1))
    out.push({
      id: eventId('thaw', dateKey),
      body: {
        summary: '🧊 Tag op af fryseren',
        description: `${thawText(frozen, recipe.title)}\n\nÅbn i Hapzer: ${appUrl()}`,
        start: { dateTime: localDateTime(dayBefore, s.thawTime), timeZone: TZ },
        end: { dateTime: localDateTime(dayBefore, s.thawTime, 15), timeZone: TZ },
        reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 0 }] },
        transparency: 'transparent',
        colorId: '7',
        status: 'confirmed',
        extendedProperties: { private: { hapzer: 'thaw', date: dateKey } },
      },
    })
  }
  return out
}

async function upsert(calendarId: string, id: string, body: EventBody) {
  const base = `/calendars/${encodeURIComponent(calendarId)}/events`
  try {
    await api(`${base}/${id}`, { method: 'PUT', body: JSON.stringify(body) })
  } catch (e) {
    if ((e as { status?: number }).status !== 404) throw e
    await api(base, { method: 'POST', body: JSON.stringify({ ...body, id }) })
  }
}

async function remove(calendarId: string, id: string) {
  try {
    await api(`/calendars/${encodeURIComponent(calendarId)}/events/${id}`, { method: 'DELETE' })
  } catch (e) {
    const st = (e as { status?: number }).status
    if (st !== 404 && st !== 410) throw e
  }
}

/** Skriv madplanen for dagene i kalenderen. Tomme dage fjernes fra kalenderen. */
export async function syncPlanToCalendar(data: AppData, dateKeys: string[], interactive = false) {
  const s = state.settings
  if (!s.connected) return
  set({ syncing: true, error: null })
  try {
    if (interactive) await getToken(true)
    for (const k of dateKeys) {
      const events = buildEvents(data, k, s)
      const wanted = new Set(events.map((e) => e.id))
      for (const e of events) await upsert(s.calendarId, e.id, e.body)
      for (const kind of ['dinner', 'thaw'] as const) {
        const id = eventId(kind, k)
        if (!wanted.has(id)) await remove(s.calendarId, id)
      }
    }
    updateGoogleSettings({ lastSync: Date.now() })
  } catch (e) {
    set({ error: e instanceof NeedsLogin ? null : (e as Error).message })
    throw e
  } finally {
    set({ syncing: false })
  }
}

// ---------- Travle dage ----------
interface GEvent {
  summary?: string
  /** "birthday" for fødselsdage fra Google Kontakter */
  eventType?: string
  status?: string
  transparency?: string
  start: { date?: string; dateTime?: string }
  end: { date?: string; dateTime?: string }
  extendedProperties?: { private?: Record<string, string> }
}

const EVENING_FROM = 15 * 60
const EVENING_TO = 20 * 60
const minutesOf = (iso: string) => {
  const d = new Date(iso)
  return d.getHours() * 60 + d.getMinutes()
}

/** Læs begivenheder i de valgte kalendere og find dage hvor aftenen er optaget. */
export async function refreshBusy(dateKeys: string[], interactive = false) {
  const s = state.settings
  if (!s.connected || !dateKeys.length) return
  const from = fromKey(dateKeys[0])
  const to = addDays(fromKey(dateKeys[dateKeys.length - 1]), 1)
  const days: Record<string, BusyDay> = {}
  for (const k of dateKeys) days[k] = { busyEvening: false, events: [] }
  for (const cal of s.busyCalendarIds) {
    const q = new URLSearchParams({
      timeMin: from.toISOString(),
      timeMax: to.toISOString(),
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults: '250',
      fields: EVENT_FIELDS,
    })
    const r = await api<{ items: GEvent[] }>(`/calendars/${encodeURIComponent(cal)}/events?${q}`, {}, interactive)
    for (const e of r.items ?? []) {
      if (e.status === 'cancelled' || e.extendedProperties?.private?.hapzer) continue
      const allDay = !!e.start.date
      const startIso = e.start.dateTime ?? e.start.date!
      const endIso = e.end.dateTime ?? e.end.date!
      const startDay = allDay ? fromKey(e.start.date!) : new Date(startIso)
      const endDay = allDay ? addDays(fromKey(e.end.date!), -1) : new Date(endIso)
      // Fødselsdage bliver til et flag i madplanen, ikke en optaget aften
      if (isBirthdayEvent(e.summary ?? '', e.eventType, allDay)) {
        const day = days[toKey(startDay)]
        const name = birthdayName(e.summary ?? '', getData().settings.people?.map((p) => p.name))
        if (day && name && !day.birthdays?.includes(name)) day.birthdays = [...(day.birthdays ?? []), name]
        continue
      }
      for (let d = new Date(startDay.getFullYear(), startDay.getMonth(), startDay.getDate()); d <= endDay; d = addDays(d, 1)) {
        const k = toKey(d)
        const day = days[k]
        if (!day) continue
        day.events.push({ title: e.summary ?? 'Optaget', start: startIso, end: endIso, allDay })
        if (allDay || e.transparency === 'transparent') continue
        const sameStart = toKey(new Date(startIso)) === k
        const sameEnd = toKey(new Date(endIso)) === k
        const a = sameStart ? minutesOf(startIso) : 0
        const b = sameEnd ? minutesOf(endIso) : 24 * 60
        if (a < EVENING_TO && b > EVENING_FROM) day.busyEvening = true
      }
    }
  }
  // Behold ældre data for andre uger, men højst 60 dage tilbage
  const cutoff = toKey(addDays(new Date(), -60))
  const busy: Record<string, BusyDay> = {}
  for (const [k, v] of Object.entries(state.busy)) if (k >= cutoff) busy[k] = v
  set({ busy: { ...busy, ...days } })
}

// ---------- Fødselsdage for et helt år ----------
const BDAY_SCAN_KEY = 'hapzer:bday-scan:v1'
const SCAN_EVERY = 14 * 86400000

/**
 * Gennemgå det næste år i de valgte kalendere og find fødselsdage, så flaget også står
 * på dage langt ude i fremtiden. Køres højst hver 14. dag pr. telefon.
 */
export async function scanBirthdays(force = false) {
  const s = state.settings
  if (!s.connected || !tokenValid()) return
  const last = Number(localStorage.getItem(BDAY_SCAN_KEY) ?? 0)
  if (!force && Date.now() - last < SCAN_EVERY && last > 0) return
  const from = new Date()
  from.setHours(0, 0, 0, 0)
  const to = addDays(from, 366)
  const known = getData().settings.people?.map((p) => p.name)
  const found: Record<string, string[]> = {}
  for (const cal of s.busyCalendarIds) {
    let pageToken: string | undefined
    for (let page = 0; page < 8; page++) {
      const q = new URLSearchParams({ timeMin: from.toISOString(), timeMax: to.toISOString(), singleEvents: 'true', maxResults: '2500', fields: EVENT_FIELDS })
      if (pageToken) q.set('pageToken', pageToken)
      const r = await api<{ items: GEvent[]; nextPageToken?: string }>(`/calendars/${encodeURIComponent(cal)}/events?${q}`)
      for (const e of r.items ?? []) {
        const allDay = !!e.start.date
        if (e.status === 'cancelled' || !isBirthdayEvent(e.summary ?? '', e.eventType, allDay)) continue
        const k = allDay ? e.start.date! : toKey(new Date(e.start.dateTime!))
        const name = birthdayName(e.summary ?? '', known)
        if (name && !found[k]?.includes(name)) found[k] = [...(found[k] ?? []), name]
      }
      pageToken = r.nextPageToken
      if (!pageToken) break
    }
  }
  localStorage.setItem(BDAY_SCAN_KEY, String(Date.now()))
  set({ birthdayScan: found })
}

/** Dagens aftaler omkring aftensmaden (15–20), dem der kan få betydning for, hvad man laver */
export const eveningEvents = (day: BusyDay | undefined, key: string): BusyEvent[] =>
  (day?.events ?? []).filter((e) => {
    if (e.allDay) return false
    const from = toKey(new Date(e.start)) === key ? minutesOf(e.start) : 0
    const to = toKey(new Date(e.end)) === key ? minutesOf(e.end) : 24 * 60
    return from < EVENING_TO && to > EVENING_FROM
  })

export const eventTime = (e: BusyEvent) => {
  if (e.allDay) return '(hele dagen)'
  const f = (iso: string) => new Date(iso).toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' })
  return `${f(e.start)}–${f(e.end)}`
}
