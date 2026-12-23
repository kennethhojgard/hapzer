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
//
// Hemmeligheder i Supabase (Edge Functions → Secrets): GOOGLE_CLIENT_ID og GOOGLE_CLIENT_SECRET.
// Tabellen google_tokens (supabase/006_google.sql) kan kun læses af funktionen selv.
// Deploy: Supabase → Edge Functions → Deploy a new function → Via Editor,
// navn "google-token", indsæt filen, og lad "Verify JWT" være slået TIL.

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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (!Deno.env.get('GOOGLE_CLIENT_ID') || !Deno.env.get('GOOGLE_CLIENT_SECRET')) return json({ error: 'missing_secret' }, 500)

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: auth } = await db.auth.getUser(jwt)
  const user = auth?.user
  if (!user) return json({ error: 'not_logged_in' }, 401)

  let body: { action?: string; code?: string } = {}
  try {
    body = await req.json()
  } catch {
    /* tomt kald */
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
