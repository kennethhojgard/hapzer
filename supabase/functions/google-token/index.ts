// Hapzer: Google Kalender uden nyt login hver time (Supabase Edge Function, Deno)
//
// Google giver en app i browseren kun adgang til kalenderen i én time ad gangen. Denne funktion
// gemmer en varig nøgle (refresh token) for den indloggede bruger og laver nye adgangsnøgler,
// når appen beder om dem. Så kan appen læse og skrive kalenderen, uden at man trykker.
//
// Kald fra appen (med brugerens Supabase-login):
//   { action: "connect", code }  → bytter koden fra Google-login til nøgler og gemmer den varige
//   { action: "token" }          → ny adgangsnøgle { access_token, expires_in }
//   { action: "disconnect" }     → tilbagekalder og sletter den varige nøgle
//   { action: "start", redirect } → signeret "state" til Google-login i en almindelig browser (Android-appen)
//
// Kald uden Supabase-login (fra public/google-callback.html, efter Google-login i browseren):
//   { action: "callback", code, state } → gemmer den varige nøgle for den bruger, der står i den signerede state
//
// Hemmeligheder i Supabase (Edge Functions → Secrets): GOOGLE_CLIENT_ID og GOOGLE_CLIENT_SECRET.
// Tabellen google_tokens (supabase/006_google.sql) kan kun læses af funktionen selv.
// Deploy: Supabase → Edge Functions → Deploy a new function → Via Editor,
// navn "google-token", indsæt filen, og slå "Verify JWT" FRA. Funktionen tjekker selv login, men
// "callback" kommer fra en browser, hvor man ikke nødvendigvis er logget ind i Hapzer.

import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const TOKEN_URL = 'https://oauth2.googleapis.com/token'

async function google(params: Record<string, string>) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: Deno.env.get('GOOGLE_CLIENT_ID') ?? '',
      client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET') ?? '',
      ...params,
    }),
  })
  const body = await res.json().catch(() => ({}))
  return { ok: res.ok, body: body as { access_token?: string; expires_in?: number; refresh_token?: string; error?: string } }
}

// ---------- Signeret state: binder et browser-login til den Hapzer-bruger, der startede det ----------
const enc = new TextEncoder()
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromB64url = (s: string) => atob(s.replace(/-/g, '+').replace(/_/g, '/'))
async function hmac(data: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(Deno.env.get('GOOGLE_CLIENT_SECRET') ?? ''), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data))))
}
interface StatePayload {
  u: string
  r: string
  e: number
}
async function signState(p: StatePayload) {
  const data = b64url(enc.encode(JSON.stringify(p)))
  return `${data}.${await hmac(data)}`
}
async function readState(state: string): Promise<StatePayload | null> {
  const [data, sig] = state.split('.')
  if (!data || !sig || (await hmac(data)) !== sig) return null
  try {
    const p = JSON.parse(fromB64url(data)) as StatePayload
    return p.e > Date.now() ? p : null
  } catch {
    return null
  }
}
// Kun Hapzers egen side må modtage koden fra Google
const okRedirect = (r: unknown): r is string => typeof r === 'string' && /^https:\/\/[^/]+\/(.*\/)?google-callback\.html$/.test(r)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (!Deno.env.get('GOOGLE_CLIENT_ID') || !Deno.env.get('GOOGLE_CLIENT_SECRET')) return json({ error: 'missing_secret' }, 500)

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  let body: { action?: string; code?: string; state?: string; redirect?: string } = {}
  try {
    body = await req.json()
  } catch {
    /* tomt kald */
  }

  // Tilbage fra Google-login i browseren. Brugeren står i den signerede state, ikke i et Supabase-login
  if (body.action === 'callback') {
    const st = body.state ? await readState(body.state) : null
    if (!st || !body.code) return json({ error: 'bad_state' }, 400)
    const r = await google({ code: body.code, grant_type: 'authorization_code', redirect_uri: st.r })
    if (!r.ok || !r.body.access_token) return json({ error: r.body.error ?? 'google' }, 400)
    if (!r.body.refresh_token) return json({ error: 'no_refresh_token' }, 400)
    const { error } = await db.from('google_tokens').upsert({ user_id: st.u, refresh_token: r.body.refresh_token, updated_at: new Date().toISOString() })
    if (error) return json({ error: 'db', detail: error.message }, 500)
    return json({ ok: true })
  }

  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: auth } = jwt ? await db.auth.getUser(jwt) : { data: null }
  const user = auth?.user
  if (!user) return json({ error: 'not_logged_in' }, 401)

  if (body.action === 'start') {
    if (!okRedirect(body.redirect)) return json({ error: 'bad_redirect' }, 400)
    return json({ state: await signState({ u: user.id, r: body.redirect, e: Date.now() + 15 * 60 * 1000 }), client_id: Deno.env.get('GOOGLE_CLIENT_ID') })
  }

  if (body.action === 'connect') {
    if (!body.code) return json({ error: 'missing_code' }, 400)
    // Login i et pop-up-vindue fra Google Identity Services bruger redirect_uri "postmessage"
    const r = await google({ code: body.code, grant_type: 'authorization_code', redirect_uri: 'postmessage' })
    if (!r.ok || !r.body.access_token) return json({ error: r.body.error ?? 'google' }, 400)
    if (r.body.refresh_token) {
      const { error } = await db
        .from('google_tokens')
        .upsert({ user_id: user.id, refresh_token: r.body.refresh_token, updated_at: new Date().toISOString() })
      if (error) return json({ error: 'db', detail: error.message }, 500)
    }
    return json({ access_token: r.body.access_token, expires_in: r.body.expires_in ?? 3600, stored: !!r.body.refresh_token })
  }

  const { data: row } = await db.from('google_tokens').select('refresh_token').eq('user_id', user.id).maybeSingle()

  if (body.action === 'disconnect') {
    if (row) {
      await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(row.refresh_token)}`, { method: 'POST' }).catch(() => {})
      await db.from('google_tokens').delete().eq('user_id', user.id)
    }
    return json({ ok: true })
  }

  // action "token"
  if (!row) return json({ error: 'not_connected' }, 404)
  const r = await google({ refresh_token: row.refresh_token, grant_type: 'refresh_token' })
  if (!r.ok || !r.body.access_token) {
    // Nøglen er tilbagekaldt eller udløbet: slet den, så appen beder om et nyt login
    if (r.body.error === 'invalid_grant') await db.from('google_tokens').delete().eq('user_id', user.id)
    return json({ error: r.body.error ?? 'google' }, 401)
  }
  return json({ access_token: r.body.access_token, expires_in: r.body.expires_in ?? 3600 })
})
