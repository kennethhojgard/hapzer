import { useSyncExternalStore } from 'react'
import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { atOldAddress } from '../move'
import { supabase } from '../sync/client'
import { clientId } from './calendar'

/**
 * Log ind med Google. Google sender et signeret bevis (id_token) til public/google-login.html på vores egen
 * adresse, og Supabase veksler det til et login. Har man allerede en konto med samme e-mail, lander man på den.
 * Vi går ikke om ad supabase.co, for Google viser den adresse, der sendes tilbage til, og den skal være vores
 * egen, når appen skal godkendes.
 *
 * Google tillader ikke login inde i Android-appen. Dér åbnes telefonens browser, og google-login.html
 * åbner appen igen med svaret. Beviset kan kun bruges sammen med "nonce", som aldrig forlader enheden.
 */
const PENDING_KEY = 'hapzer:google-login:v1'
const ANSWER_KEY = 'hapzer:google-answer:v1'
const MAX_AGE = 15 * 60_000

const native = Capacitor.isNativePlatform()
/** Knappen vises kun, hvor det kan lade sig gøre: ikke på den gamle adresse eller i ældre app-filer */
export const googleLoginAvailable = !!supabase && !!clientId && !atOldAddress && (!native || Capacitor.isPluginAvailable('App'))

interface State {
  busy: boolean
  error: string
}
let state: State = { busy: false, error: '' }
const listeners = new Set<() => void>()
const set = (s: State) => {
  state = s
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useGoogleLogin = () => useSyncExternalStore(subscribe, () => state)

const random = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('')
const sha256 = async (s: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), (b) => b.toString(16).padStart(2, '0')).join('')

export async function startGoogleLogin() {
  const nonce = random()
  const st = `${native ? 'app' : 'web'}.${random()}`
  const q = new URLSearchParams({
    client_id: clientId,
    redirect_uri: new URL('google-login.html', location.origin + import.meta.env.BASE_URL).href,
    response_type: 'id_token',
    scope: 'openid email profile',
    prompt: 'select_account',
    nonce: await sha256(nonce),
    state: st,
  })
  localStorage.setItem(PENDING_KEY, JSON.stringify({ nonce, state: st, at: Date.now() }))
  set({ busy: false, error: '' })
  // Android-appen åbner selv adresser uden for Hapzer i telefonens browser
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${q}`)
}

const explain = (msg: string) => {
  if (/not enabled|audience|provider/i.test(msg)) return 'Log ind med Google er ikke sat op endnu. Brug e-mail og adgangskode så længe.'
  if (/fetch|network/i.test(msg)) return 'Ingen forbindelse. Tjek internettet og prøv igen.'
  return `Login med Google lykkedes ikke. Prøv igen. (${msg})`
}

async function finish(answer: URLSearchParams) {
  const pending = JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null') as { nonce: string; state: string; at: number } | null
  // Svar, vi ikke selv har bedt om, eller som allerede er brugt, ignoreres
  if (!supabase || !pending || answer.get('state') !== pending.state) return
  localStorage.removeItem(PENDING_KEY)
  const token = answer.get('id_token')
  if (!token) return set({ busy: false, error: answer.get('error') === 'access_denied' ? 'Login med Google blev afbrudt.' : explain(answer.get('error') ?? '') })
  if (Date.now() - pending.at > MAX_AGE) return set({ busy: false, error: 'Det tog for lang tid. Prøv igen.' })
  set({ busy: true, error: '' })
  try {
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token, nonce: pending.nonce })
    set({ busy: false, error: error ? explain(error.message) : '' })
  } catch (e) {
    set({ busy: false, error: explain((e as Error).message) })
  }
}

/** Startes fra main.tsx efter startSync: afslutter et login, når Google har svaret */
export function receiveGoogleLogin() {
  if (!googleLoginAvailable) return
  if (native) {
    const open = (url?: string) => {
      if (url?.startsWith('dk.hapzer.app://login?')) void finish(new URLSearchParams(url.slice(url.indexOf('?') + 1)))
    }
    void App.addListener('appUrlOpen', (e) => open(e.url))
    // Var appen lukket imens, ligger svaret i den adresse, den blev startet med
    void App.getLaunchUrl().then((r) => open(r?.url))
    return
  }
  const answer = localStorage.getItem(ANSWER_KEY)
  if (!answer) return
  localStorage.removeItem(ANSWER_KEY)
  void finish(new URLSearchParams(answer))
}
