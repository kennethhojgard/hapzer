import { useSyncExternalStore } from 'react'
import type { RealtimeChannel, Session } from '@supabase/supabase-js'
import type { Settings } from '../types'
import { supabase } from './client'
import { allRecipes, applyRemote, getData, setCommitHook, emptyData, forgetData, updateSettings } from '../store'
import { forgetGoogleOnDevice } from '../google/calendar'
import { toKey } from '../lib/dates'
import { settleOldHome } from '../lib/fridge'
import { forgetChanges, noteChanges } from '../lib/hapsChanges'
import { forgetSeen } from '../lib/hapsMessages'
import { applyEntries, diff, dishSnapshot, entryKey, fromEntries, toEntryMap, type Entry, type Kind } from './entries'

export interface Household {
  id: string
  name: string
  invite_code: string
}
export interface Member {
  user_id: string
  display_name: string | null
  role?: 'admin' | 'member'
}

export type Phase = 'disabled' | 'starting' | 'signed-out' | 'recovery' | 'no-household' | 'ready'
export type SyncState = 'synced' | 'pending' | 'offline' | 'error'

export interface SyncStatus {
  phase: Phase
  localOnly: boolean
  session: Session | null
  household: Household | null
  members: Member[]
  sync: SyncState
  lastError?: string
  /** Databasen kender ikke kvitteringer endnu (004_kvitteringer.sql mangler) */
  receiptsBlocked?: boolean
}

const HOUSEHOLD_KEY = 'hapzer:household:v1'
const OUTBOX_KEY = 'hapzer:outbox:v1'
const LOCAL_ONLY_KEY = 'hapzer:localOnly'

// ---------- Status som React kan lytte på ----------
let status: SyncStatus = {
  phase: supabase ? 'starting' : 'disabled',
  localOnly: localStorage.getItem(LOCAL_ONLY_KEY) === '1',
  session: null,
  household: null,
  members: [],
  sync: 'synced',
}
const listeners = new Set<() => void>()
const set = (patch: Partial<SyncStatus>) => {
  status = { ...status, ...patch }
  listeners.forEach((l) => l())
}
export const getSync = () => status
export const onSyncChange = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useSync = () => useSyncExternalStore(onSyncChange, getSync)

// ---------- Udbakke: lokale ændringer der venter på at blive sendt ----------
type Outbox = Record<string, Entry>
const readOutbox = (): Outbox => {
  try {
    return JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? '{}') as Outbox
  } catch {
    return {}
  }
}
let outbox: Outbox = readOutbox()
const saveOutbox = () => {
  try {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(outbox))
  } catch {
    /* ignorer */
  }
}
const queue = (entries: Entry[]) => {
  for (const e of entries) outbox[entryKey(e.kind, e.id)] = e
  saveOutbox()
}

const savedHousehold = (): Household | null => {
  try {
    return JSON.parse(localStorage.getItem(HOUSEHOLD_KEY) ?? 'null') as Household | null
  } catch {
    return null
  }
}
const rememberHousehold = (h: Household | null) => {
  if (h) return localStorage.setItem(HOUSEHOLD_KEY, JSON.stringify(h))
  localStorage.removeItem(HOUSEHOLD_KEY)
  // Haps' beskeder handler om den husstand, man var i
  forgetChanges()
  forgetSeen()
}

const message = (e: unknown) => (e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : String(e))

// ---------- Send og hent ----------
let flushing: Promise<void> | null = null
let receiptsBlocked = false
let flushTimer: ReturnType<typeof setTimeout> | undefined

const scheduleFlush = (delay = 400) => {
  clearTimeout(flushTimer)
  flushTimer = setTimeout(() => void flush(), delay)
}

async function flush(): Promise<void> {
  const h = status.household
  if (!supabase || !h || status.phase !== 'ready') return
  if (flushing) return flushing.then(() => flush())
  // Kvitteringer kræver 004_kvitteringer.sql. Indtil den er kørt, bliver de i køen på telefonen
  const batch = Object.values(outbox).filter((e) => !(receiptsBlocked && e.kind === 'receipt'))
  if (!batch.length) {
    set({ sync: 'synced' })
    return
  }
  if (!navigator.onLine) {
    set({ sync: 'offline' })
    return
  }
  const client = supabase
  flushing = (async () => {
    set({ sync: 'pending' })
    const rows = batch.map((e) => ({ household_id: h.id, kind: e.kind, id: e.id, data: e.data, deleted: !!e.deleted }))
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await client.from('entries').upsert(rows.slice(i, i + 500), { onConflict: 'household_id,kind,id' })
      if (error && error.code === '23514' && !receiptsBlocked && rows.some((r) => r.kind === 'receipt')) {
        receiptsBlocked = true
        set({ receiptsBlocked: true })
        throw new Error('Kvitteringer kan ikke deles endnu. Kør 004_kvitteringer.sql i Supabase.')
      }
      if (error) throw error
    }
    // Fjern kun det, der ikke er ændret igen imens
    for (const e of batch) {
      const k = entryKey(e.kind, e.id)
      if (outbox[k] === e) delete outbox[k]
    }
    saveOutbox()
    set({ sync: Object.keys(outbox).length ? 'pending' : 'synced', lastError: undefined })
  })()
    .catch((e) => {
      set({ sync: navigator.onLine ? 'error' : 'offline', lastError: message(e) })
      scheduleFlush(15000)
    })
    .finally(() => {
      flushing = null
    })
  await flushing
  if (Object.keys(outbox).length && status.sync === 'pending') scheduleFlush()
}

interface Row {
  kind: Kind
  id: string
  data: unknown
  deleted: boolean
  updated_by?: string | null
  updated_at?: string | null
}

/** Hent alt fra husstanden og læg ventende lokale ændringer ovenpå */
async function pull() {
  const h = status.household
  if (!supabase || !h) return
  const rows: Row[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from('entries')
      .select('kind,id,data,deleted,updated_by,updated_at')
      .eq('household_id', h.id)
      .order('created_at')
      .range(from, from + 999)
    if (error) throw error
    rows.push(...(data as Row[]))
    if (data.length < 1000) break
  }
  knownDishes = new Map(rows.filter((r) => r.kind === 'dish' && !r.deleted).map((r) => [r.id, JSON.stringify(r.data)]))
  // Ventende egne ændringer vinder, så de dage er ikke ændret af andre
  noteChanges(getData(), rows.filter((r) => !outbox[entryKey(r.kind, r.id)]), status.session?.user.id)
  const remote = fromEntries(rows, getData().settings)
  // Bevar den lokale rækkefølge på indkøbslisten
  const order = new Map(getData().shopping.map((s, i) => [s.id, i]))
  remote.shopping.sort((a, b) => (order.get(a.id) ?? 1e9) - (order.get(b.id) ?? 1e9))
  applyRemote(applyEntries(remote, Object.values(outbox)))
  queueDishes()
  // Køleskab og skab lå før kun på enheden. Saml dem med husstandens, og tjek kort efter, at det kom med
  const saved = rows.find((r) => r.kind === 'settings' && !r.deleted)?.data as Partial<Settings> | undefined
  const patch = settleOldHome(outbox[entryKey('settings', 'settings')] ? undefined : saved, getData().settings)
  if (patch) {
    updateSettings(patch)
    setTimeout(() => void refresh(), 5000)
  }
}

// Kogebogsretter i madplanen de næste 14 dage, som databasen ikke kender (til påmindelserne)
let knownDishes = new Map<string, string>()
function queueDishes() {
  const d = getData()
  const own = new Set(d.recipes.map((r) => r.id))
  const byId = new Map(allRecipes(d).map((r) => [r.id, r]))
  const today = toKey(new Date())
  const out: Entry[] = []
  for (const [k, m] of Object.entries(d.plan)) {
    if (k < today || k > toKey(new Date(Date.now() + 14 * 86_400_000)) || !m.recipeId || own.has(m.recipeId)) continue
    const r = byId.get(m.recipeId)
    if (!r) continue
    const data = dishSnapshot(r)
    const json = JSON.stringify(data)
    if (knownDishes.get(r.id) === json) continue
    knownDishes.set(r.id, json)
    out.push({ kind: 'dish', id: r.id, data })
  }
  if (out.length) {
    queue(out)
    scheduleFlush()
  }
}

async function loadMembers() {
  const h = status.household
  if (!supabase || !h) return
  const { data } = await supabase.from('household_members').select('*').eq('household_id', h.id).order('joined_at')
  if (data) {
    set({ members: data as Member[] })
    rememberName()
  }
  // Er man selv blevet fjernet, sendes man tilbage til husstandsskærmen
  const me = status.session?.user.id
  if (data && me && !data.some((m: Member) => m.user_id === me)) {
    leaveSession()
    rememberHousehold(null)
    outbox = {}
    saveOutbox()
    set({ household: null, members: [], phase: 'no-household' })
  }
}

// ---------- Live-opdateringer ----------
let channel: RealtimeChannel | null = null

function subscribe() {
  const h = status.household
  if (!supabase || !h) return
  if (channel) void supabase.removeChannel(channel)
  channel = supabase
    .channel(`entries:${h.id}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'entries', filter: `household_id=eq.${h.id}` }, (payload) => {
      const row = payload.new as Partial<Row> | undefined
      if (!row?.kind || !row.id) return
      if (outbox[entryKey(row.kind, row.id)]) return // vores egen ændring venter, den vinder
      noteChanges(getData(), [row as Row], status.session?.user.id)
      applyRemote(applyEntries(getData(), [{ kind: row.kind, id: row.id, data: row.data, deleted: row.deleted }]))
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'household_members', filter: `household_id=eq.${h.id}` }, () => {
      void loadMembers()
    })
    .subscribe((s) => {
      // Efter genforbindelse kan vi have misset noget, så hent det hele igen
      if (s === 'SUBSCRIBED') void refresh()
    })
}

async function refresh() {
  try {
    await flush()
    await pull()
    await loadMembers()
    if (!Object.keys(outbox).length) set({ sync: 'synced' })
  } catch (e) {
    set({ sync: navigator.onLine ? 'error' : 'offline', lastError: message(e) })
  }
}

// ---------- Start ----------
function enterHousehold(h: Household) {
  rememberHousehold(h)
  // Før phase bliver ready: det, der gemmes fra nu af, skal med i udbakken
  setCommitHook((prev, next) => {
    queue(diff(prev, next))
    if (prev.plan !== next.plan) queueDishes()
    set({ sync: navigator.onLine ? 'pending' : 'offline' })
    scheduleFlush()
  })
  set({ household: h, phase: 'ready' })
  subscribe()
  void refresh()
}

function leaveSession() {
  setCommitHook(null)
  if (channel && supabase) void supabase.removeChannel(channel)
  channel = null
}

async function findHousehold(session: Session) {
  const cached = savedHousehold()
  if (cached) {
    enterHousehold(cached)
    // Tjek i baggrunden at man stadig er medlem
    if (!supabase) return
    const { data, error } = await supabase.from('households').select('id,name,invite_code').eq('id', cached.id).maybeSingle()
    if (!error && !data) {
      leaveSession()
      rememberHousehold(null)
      set({ household: null, phase: 'no-household' })
    } else if (data) {
      rememberHousehold(data as Household)
      set({ household: data as Household })
    }
    return
  }
  if (!supabase) return
  const { data } = await supabase
    .from('household_members')
    .select('households(id,name,invite_code)')
    .eq('user_id', session.user.id)
    .limit(1)
    .maybeSingle()
  const h = (data as { households: Household | null } | null)?.households
  if (h) enterHousehold(h)
  else set({ phase: 'no-household' })
}

export function startSync() {
  if (!supabase) return
  window.addEventListener('online', () => void refresh())
  window.addEventListener('offline', () => set({ sync: 'offline' }))
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && status.phase === 'ready') void refresh()
  })

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') {
      set({ session, phase: 'recovery' })
      return
    }
    if (location.search.includes('code=')) history.replaceState(null, '', location.pathname + location.hash)
    if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
      const prevUser = status.session?.user.id
      set({ session })
      if (!session) {
        leaveSession()
        set({ phase: 'signed-out', household: null, members: [] })
      } else if (prevUser !== session.user.id || status.phase === 'starting' || status.phase === 'signed-out') {
        // Kør uden for auth-callback'en, så Supabase ikke låser sig selv
        setTimeout(() => void findHousehold(session), 0)
      }
    } else if (session) {
      set({ session })
    }
  })
}

// ---------- Handlinger fra skærmene ----------
const need = () => {
  if (!supabase) throw new Error('Fælles data er ikke sat op')
  return supabase
}

const NAME_KEY = 'hapzer:navn:v1'
function rememberName() {
  const id = status.session?.user.id
  const name = status.members.find((m) => m.user_id === id)?.display_name
  if (id && name) localStorage.setItem(NAME_KEY, JSON.stringify({ id, name }))
}
const rememberedName = (id: string) => {
  const inHousehold = status.members.find((m) => m.user_id === id)?.display_name
  if (inHousehold) return inHousehold
  try {
    const saved = JSON.parse(localStorage.getItem(NAME_KEY) ?? 'null') as { id: string; name: string } | null
    return saved?.id === id ? saved.name : undefined
  } catch {
    return undefined
  }
}

/**
 * Navnet i husstanden vinder. "Log ind med Google" skriver det fulde navn fra Google ind over navnet på kontoen,
 * og bedømmelser er gemt under navnet, så de ville ellers blive væk.
 */
export const displayName = (s: Session | null) => {
  if (!s) return 'Ukendt'
  const meta = s.user.user_metadata as { name?: string; full_name?: string } | undefined
  // full_name kommer kun fra Google. Dér bruger vi fornavnet
  const own = meta?.full_name ? meta.full_name.split(' ')[0] : meta?.name
  return rememberedName(s.user.id) || own || s.user.email?.split('@')[0] || 'Ukendt'
}

export async function signIn(email: string, password: string) {
  const { error } = await need().auth.signInWithPassword({ email, password })
  if (error) throw error
}

/** Returnerer true hvis brugeren skal bekræfte sin e-mail først */
export async function signUp(name: string, email: string, password: string) {
  const { data, error } = await need().auth.signUp({
    email,
    password,
    options: { data: { name }, emailRedirectTo: location.origin + location.pathname },
  })
  if (error) throw error
  return !data.session
}

export async function sendReset(email: string) {
  const { error } = await need().auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })
  if (error) throw error
}

export async function setNewPassword(password: string) {
  const sb = need()
  const { error } = await sb.auth.updateUser({ password })
  if (error) throw error
  const { session } = (await sb.auth.getSession()).data
  if (!session) return set({ phase: 'signed-out' })
  set({ session, phase: 'starting' })
  await findHousehold(session)
}

/** Log ud på denne enhed. Andre telefoner og computere bliver ved med at være logget ind */
export async function signOut() {
  // Uden husstand ligger data kun her på enheden, så dem rører vi ikke
  const shared = !!status.household
  if (shared) await flush()
  const { error } = await need().auth.signOut({ scope: 'local' })
  // Uden net melder Supabase fejl, men enheden er som regel logget ud alligevel
  if (error && (await need().auth.getSession()).data.session) throw new Error('Du kunne ikke logges ud. Tjek internettet og prøv igen.')
  leaveSession()
  rememberHousehold(null)
  outbox = {}
  saveOutbox()
  // Husstandens data ligger på kontoen og hentes igen ved næste login
  // Kalenderen først, så den ikke retter sig efter den tomme madplan
  forgetGoogleOnDevice()
  if (shared) forgetData()
}

export async function createHousehold(name: string) {
  const { data, error } = await need().rpc('create_household', {
    household_name: name || getData().settings.householdName,
    member_name: displayName(status.session),
  })
  if (error) throw error
  // Alt på denne telefon bliver husstandens udgangspunkt
  queue([...toEntryMap(getData()).values()])
  enterHousehold(data as Household)
}

export async function joinHousehold(code: string) {
  const { data, error } = await need().rpc('join_household', { code: code.replace(/[^a-z0-9]/gi, ''), member_name: displayName(status.session) })
  if (error) throw new Error(error.message.includes('Ukendt kode') ? 'Koden findes ikke. Tjek at den er skrevet rigtigt.' : error.message)
  // Husstandens data erstatter det, der lå på telefonen
  outbox = {}
  saveOutbox()
  applyRemote(emptyData())
  enterHousehold(data as Household)
}

export async function leaveHousehold() {
  const sb = need()
  const h = status.household
  const uid = status.session?.user.id
  if (!h || !uid) return
  await flush()
  const { error } = await sb.from('household_members').delete().eq('household_id', h.id).eq('user_id', uid)
  if (error) throw error
  leaveSession()
  rememberHousehold(null)
  outbox = {}
  saveOutbox()
  set({ household: null, members: [], phase: 'no-household' })
}

export const isAdmin = (st: SyncStatus) => st.members.some((m) => m.user_id === st.session?.user.id && m.role === 'admin')

export async function removeMember(userId: string) {
  const h = status.household
  if (!h) return
  const { error } = await need().from('household_members').delete().eq('household_id', h.id).eq('user_id', userId)
  if (error) throw error
  await loadMembers()
  // Koden bliver skiftet, når et medlem fjernes
  const { data } = await need().from('households').select('id,name,invite_code').eq('id', h.id).maybeSingle()
  if (data) {
    rememberHousehold(data as Household)
    set({ household: data as Household })
  }
}

export async function newInviteCode() {
  const h = status.household
  if (!h) return
  const { data, error } = await need().rpc('new_invite_code', { hid: h.id })
  if (error) throw error
  const next = { ...h, invite_code: data as string }
  rememberHousehold(next)
  set({ household: next })
}

export function setLocalOnly(on: boolean) {
  if (on) localStorage.setItem(LOCAL_ONLY_KEY, '1')
  else localStorage.removeItem(LOCAL_ONLY_KEY)
  set({ localOnly: on })
}

export const syncLabel = (s: SyncState) =>
  ({ synced: 'Synkroniseret', pending: 'Gemmer …', offline: 'Offline', error: 'Fejl i sync' })[s]

/** Status uden for React */
export const getSyncStatus = () => status
