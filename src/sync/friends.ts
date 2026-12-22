import { useEffect } from 'react'
import { supabase } from './client'
import { getSyncStatus, useSync } from './sync'
import { getData, setFriends } from '../store'
import { ALLERGENS } from '../lib/allergens'
import { dislikeById } from '../lib/dislikes'
import type { ActivityLevel, Allergen, Person } from '../types'

/** Det en ven selv må rette. Id, nøgle og friend-flag bliver hos husstanden */
export type FriendPrefs = Pick<Person, 'name' | 'birthDate' | 'sex' | 'activity' | 'allergens' | 'dislikes'>

const ACTIVITY: ActivityLevel[] = ['lav', 'normal', 'hoej']

/** Kun kendte felter med gyldige værdier. Data fra linket stoler vi ikke blindt på */
export const cleanPrefs = (raw: unknown): FriendPrefs => {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined)
  const birth = str(d.birthDate, 10)
  return {
    name: str(d.name, 40) || 'Uden navn',
    birthDate: birth && /^\d{4}-\d{2}-\d{2}$/.test(birth) ? birth : undefined,
    sex: d.sex === 'k' || d.sex === 'm' ? d.sex : undefined,
    activity: ACTIVITY.includes(d.activity as ActivityLevel) ? (d.activity as ActivityLevel) : 'normal',
    allergens: Array.isArray(d.allergens) ? (d.allergens.filter((a) => ALLERGENS.some((x) => x.id === a)) as Allergen[]) : [],
    dislikes: Array.isArray(d.dislikes) ? d.dislikes.filter((x): x is string => typeof x === 'string' && !!dislikeById(x)) : [],
  }
}

export const prefsOf = (p: Person): FriendPrefs => cleanPrefs(p)

const same = (a: FriendPrefs, b: FriendPrefs) => JSON.stringify(a) === JSON.stringify(b)

export const friendLink = (token: string) => `${location.origin}${import.meta.env.BASE_URL}#ven/${token}`

/** Kan husstanden dele lige nu (logget ind i en fælles husstand) */
export const canShareFriends = () => !!supabase && getSyncStatus().phase === 'ready' && !!getSyncStatus().household

/** Opret rækken til vennen, hvis den ikke findes, og giv linket tilbage */
export async function shareFriend(friend: Person): Promise<{ friend: Person; url: string }> {
  const h = getSyncStatus().household
  if (!supabase || !h) throw new Error('Ikke logget ind')
  if (friend.shareToken) return { friend, url: friendLink(friend.shareToken) }
  const { data, error } = await supabase
    .from('friend_profiles')
    .insert({ household_id: h.id, data: prefsOf(friend) })
    .select('token')
    .single()
  if (error) throw error
  const withToken = { ...friend, shareToken: (data as { token: string }).token }
  return { friend: withToken, url: friendLink(withToken.shareToken!) }
}

/** Husstanden har rettet en delt ven: send ændringen, så vennen ser den samme udgave */
export async function pushFriend(friend: Person) {
  if (!supabase || !friend.shareToken || !canShareFriends()) return
  await supabase
    .from('friend_profiles')
    .update({ data: prefsOf(friend), updated_at: new Date().toISOString() })
    .eq('token', friend.shareToken)
}

/** Slet rækken, så linket holder op med at virke */
export async function unshareFriend(friend: Person) {
  if (!supabase || !friend.shareToken || !canShareFriends()) return
  await supabase.from('friend_profiles').delete().eq('token', friend.shareToken)
}

/** Hent det vennerne selv har rettet, og læg det ind i husstandens liste */
export async function pullFriends() {
  const h = getSyncStatus().household
  const friends = getData().settings.friends
  if (!supabase || !h || !friends?.some((f) => f.shareToken)) return
  const { data, error } = await supabase.from('friend_profiles').select('token, data').eq('household_id', h.id)
  if (error || !data) return
  const byToken = new Map((data as { token: string; data: unknown }[]).map((r) => [r.token, cleanPrefs(r.data)]))
  let changed = false
  const next = friends.map((f) => {
    const remote = f.shareToken ? byToken.get(f.shareToken) : undefined
    if (!remote || same(remote, prefsOf(f))) return f
    changed = true
    return { ...f, ...remote }
  })
  if (changed) setFriends(next)
}

/** Henter vennernes egne rettelser, når appen åbnes, og når man vender tilbage til den */
export function useFriendPull() {
  const phase = useSync().phase
  useEffect(() => {
    if (phase !== 'ready') return
    void pullFriends()
    const onShow = () => document.visibilityState === 'visible' && void pullFriends()
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [phase])
}

// ---------- Vennens side (uden login) ----------
export async function loadFriendProfile(token: string): Promise<{ prefs: FriendPrefs; household: string } | null> {
  if (!supabase) return null
  const { data, error } = await supabase.rpc('friend_profile', { t: token })
  if (error || !data) return null
  const d = data as { data: unknown; household: string }
  return { prefs: cleanPrefs(d.data), household: d.household }
}

export async function saveFriendProfile(token: string, prefs: FriendPrefs) {
  if (!supabase) throw new Error('Ingen forbindelse')
  const { data, error } = await supabase.rpc('save_friend_profile', { t: token, d: cleanPrefs(prefs) })
  if (error) throw error
  if (!data) throw new Error('Linket virker ikke længere')
}
