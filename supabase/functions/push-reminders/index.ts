// Hapzer: push-notifikationer (Supabase Edge Function, Deno)
//
// Kaldes hvert 10. minut af pg_cron (se supabase/003_push.sql) og sender påmindelser,
// der er "forfaldne": tag op af fryseren aftenen før (kun når varen står på listen over fryseren), hvad der er til aftensmad, og
// husstandens faste indkøbsdage.
// Hver påmindelse sendes kun én gang (tabellen push_log).
//
// Andre kald fra appen:
//   { action: "key" }               → offentlig VAPID-nøgle til at tilmelde telefonen
//   { action: "test", endpoint }    → send en prøve-notifikation til én telefon
//
// VAPID-nøglerne laves automatisk første gang og gemmes i tabellen app_secrets,
// som kun funktionen (service role) kan læse. Der er ingen hemmeligheder i koden.
//
// Deploy: Supabase → Edge Functions → Deploy a new function → Via Editor,
// navn "push-reminders", indsæt filen, og slå "Verify JWT" fra.

import { createClient } from 'npm:@supabase/supabase-js@2'
import * as webpush from 'jsr:@negrel/webpush@0.5.0'

const TZ = 'Europe/Copenhagen'
const CONTACT = 'https://app.hapzer.dk/'
const APP_URL = 'https://app.hapzer.dk/#kalender'
/** Hvor længe efter det valgte tidspunkt en påmindelse stadig må sendes */
const WINDOW_MIN = 45

// Samme ord som src/lib/thaw.ts
const THAW_WORDS = [
  'hakket', 'kylling', 'oksekød', 'svinekød', 'kalvekød', 'lammekød', 'kalkun', 'and ', 'mørbrad', 'kotelet',
  'flæsk', 'medister', 'pølse', 'bøf', 'steak', 'culotte', 'filet', 'laks', 'torsk', 'sej', 'rødspætte',
  'fisk', 'rejer', 'muslinger',
]
const NOT_THAW = ['bouillon', 'fond', 'fiskesauce', 'tun (dåse)', 'tun i vand']

interface Recipe { id: string; title: string; timeMinutes?: number; ingredients?: { name: string; leftover?: boolean }[] }
interface Meal { recipeId?: string; note?: string; servings?: number }
interface Prefs { thaw?: boolean; thawTime?: string; dinner?: boolean; dinnerTime?: string; shop?: boolean; shopTime?: string; week?: boolean; weekTime?: string }
interface ShopDays { days?: number[]; mode?: 'butik' | 'online'; sameEvening?: boolean; skip?: string[]; extra?: string[] }
interface Sub { endpoint: string; household_id: string; p256dh: string; auth: string; prefs: Prefs }

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
}
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const db = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } },
)

let appServerPromise: Promise<{ server: webpush.ApplicationServer; publicKey: string }> | null = null

async function loadKeys() {
  const { data } = await db.from('app_secrets').select('value').eq('name', 'vapid').maybeSingle()
  let exported = data?.value as webpush.ExportedVapidKeys | undefined
  if (!exported) {
    exported = await webpush.exportVapidKeys(await webpush.generateVapidKeys({ extractable: true }))
    // ignoreDuplicates: hvis to kald laver nøgler samtidig, vinder den første
    await db.from('app_secrets').upsert({ name: 'vapid', value: exported }, { onConflict: 'name', ignoreDuplicates: true })
    const again = await db.from('app_secrets').select('value').eq('name', 'vapid').single()
    exported = again.data!.value as webpush.ExportedVapidKeys
  }
  const vapidKeys = await webpush.importVapidKeys(exported, { extractable: false })
  const server = await webpush.ApplicationServer.new({ contactInformation: CONTACT, vapidKeys })
  return { server, publicKey: await webpush.exportApplicationServerKey(vapidKeys) }
}
const appServer = () => (appServerPromise ??= loadKeys().catch((e) => { appServerPromise = null; throw e }))

async function send(sub: Sub, payload: Record<string, unknown>) {
  const { server } = await appServer()
  try {
    await server
      .subscribe({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } })
      .pushTextMessage(JSON.stringify(payload), { ttl: 6 * 3600, urgency: webpush.Urgency.High })
    return true
  } catch (e) {
    const status = e instanceof webpush.PushMessageError ? e.response.status : 0
    if (status === 404 || status === 410) await db.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
    console.error('push fejlede', status, String(e))
    return false
  }
}

/** Dato (YYYY-MM-DD) og minutter efter midnat i dansk tid */
function local(d: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  )
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) }
}
const toMin = (t: string | undefined, fallback: string) => {
  const [h, m] = (t || fallback).split(':').map(Number)
  return h * 60 + (m || 0)
}
const due = (now: number, at: number) => now >= at && now < at + WINDOW_MIN

// Samme regler som src/lib/thaw.ts
const isThawWord = (name: string) => {
  const n = ` ${name.toLowerCase()} `
  return !NOT_THAW.some((w) => n.includes(w)) && THAW_WORDS.some((w) => n.includes(w))
}

/** Fisk, hvor "laksefilet" i fryseren også dækker "laks" eller "laksestykker" i retten */
const SAME_FISH = ['laks', 'torsk', 'rødspætte', 'rejer', 'muslinger']
/** Mængder og ord om tilstanden siger ikke, hvad varen er */
const NOT_NAME = /^([\d.,½¼¾/]+(g|kg|ml|dl|l|cl)?|g|kg|ml|dl|cl|l|stk|styk|pk|pakker?|poser?|bakker?|ca|frosne?|frossent?|frost|ferske?|optøede?|økologiske?|øko|store?|små|lille|tynde?|tykke?|til|i|af|med|uden|skind|ben|og|eller|dåse)$/
const nameWords = (t: string) => t.toLowerCase().split(/[\s,;()–-]+/).map((w) => w.replace(/\.$/, '')).filter((w) => w && !NOT_NAME.test(w))
const sameWord = (a: string, b: string) => {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a]
  return short.length >= 4 || short === 'kød' ? long.includes(short) : long.startsWith(short)
}
/** Er det samme vare? "500 g hakket oksekød" passer til "hakket oksekød 8-12 %", "kyllingelår" passer ikke til "kyllingebryst" */
const sameItem = (frozen: string, ingredient: string) => {
  const a = nameWords(frozen)
  const b = nameWords(ingredient)
  if (!a.length || !b.length) return false
  if (SAME_FISH.some((f) => a.some((w) => w.includes(f)) && b.some((w) => w.includes(f)))) return true
  return a.every((w) => b.some((x) => sameWord(w, x))) || b.every((w) => a.some((x) => sameWord(w, x)))
}
/** Det, der ligger i fryseren og skal tages op til retten. Tom liste betyder ingen påmindelse */
const toThaw = (r: Recipe, freezer: { line: string }[]) => {
  const meats = (r.ingredients ?? []).filter((i) => !i.leftover && isThawWord(i.name))
  return freezer.filter((f) => meats.some((i) => sameItem(f.line, i.name))).map((f) => f.line)
}

async function householdFreezer(hid: string) {
  const { data: st } = await db.from('entries').select('data').eq('household_id', hid).eq('kind', 'settings').eq('id', 'settings').eq('deleted', false).maybeSingle()
  return (st?.data as { freezer?: { line: string }[] } | undefined)?.freezer ?? []
}

async function householdDay(hid: string, date: string) {
  const { data: plan } = await db.from('entries').select('data').eq('household_id', hid).eq('kind', 'plan').eq('id', date).eq('deleted', false).maybeSingle()
  const meal = plan?.data as Meal | undefined
  if (!meal) return { meal: undefined, recipe: undefined }
  let recipe: Recipe | undefined
  if (meal.recipeId) {
    const { data } = await db.from('entries').select('data').eq('household_id', hid).eq('kind', 'recipe').eq('id', meal.recipeId).eq('deleted', false).maybeSingle()
    recipe = data?.data as Recipe | undefined
    // Kogebogens egne retter ligger ikke som 'recipe', men appen lægger et udtryk op som 'dish'
    if (!recipe) {
      const { data: dish } = await db.from('entries').select('data').eq('household_id', hid).eq('kind', 'dish').eq('id', meal.recipeId).eq('deleted', false).maybeSingle()
      recipe = dish?.data ? ({ id: meal.recipeId, ...(dish.data as Omit<Recipe, 'id'>) } as Recipe) : undefined
    }
  }
  return { meal, recipe }
}

/** Søndagsoverblik: hvor mange dage i næste uge der har en ret, og om ugen allerede er godkendt */
async function householdNextWeek(hid: string, today: string) {
  const d = new Date(today + 'T12:00:00Z')
  const keys = Array.from({ length: 7 }, (_, i) => new Date(d.getTime() + (i + 1) * 24 * 3600 * 1000).toISOString().slice(0, 10))
  const { data: st } = await db.from('entries').select('data').eq('household_id', hid).eq('kind', 'settings').eq('id', 'settings').eq('deleted', false).maybeSingle()
  const approved = ((st?.data as { approvedWeeks?: string[] } | undefined)?.approvedWeeks ?? []).includes(keys[0])
  const { data: plan } = await db.from('entries').select('id, data').eq('household_id', hid).eq('kind', 'plan').eq('deleted', false).in('id', keys)
  const dishes = (plan ?? []).filter((r) => (r.data as Meal | undefined)?.recipeId).length
  return { approved, dishes }
}

/** Husstandens faste indkøbsdage og hvor mange varer der mangler på listen */
async function householdShop(hid: string) {
  const { data: st } = await db.from('entries').select('data').eq('household_id', hid).eq('kind', 'settings').eq('id', 'settings').eq('deleted', false).maybeSingle()
  const shopDays = (st?.data as { shopDays?: ShopDays } | undefined)?.shopDays
  if (!shopDays) return { shopDays: undefined, missing: 0 }
  const { data: items } = await db.from('entries').select('data').eq('household_id', hid).eq('kind', 'shopping').eq('deleted', false)
  const missing = (items ?? []).filter((r) => !(r.data as { checked?: boolean } | null)?.checked).length
  return { shopDays, missing }
}

/** Samme regel som src/lib/shopDays.ts isShopDay */
const isShopDay = (s: ShopDays, date: string) => {
  if (s.extra?.includes(date)) return true
  if (s.skip?.includes(date)) return false
  return (s.days ?? []).includes(new Date(`${date}T12:00:00Z`).getUTCDay())
}

/** Sæt en påmindelse som sendt. Returnerer false hvis den allerede var sendt. */
async function claim(key: string) {
  const { error } = await db.from('push_log').insert({ key })
  return !error
}

async function run() {
  const now = new Date()
  const today = local(now)
  const tomorrow = local(new Date(now.getTime() + 24 * 3600 * 1000)).date
  const { data: subs, error } = await db.from('push_subscriptions').select('endpoint, household_id, p256dh, auth, prefs')
  if (error) throw error
  const cache = new Map<string, Awaited<ReturnType<typeof householdDay>>>()
  const day = async (hid: string, date: string) => {
    const k = `${hid}:${date}`
    if (!cache.has(k)) cache.set(k, await householdDay(hid, date))
    return cache.get(k)!
  }
  const shopCache = new Map<string, Awaited<ReturnType<typeof householdShop>>>()
  const shop = async (hid: string) => {
    if (!shopCache.has(hid)) shopCache.set(hid, await householdShop(hid))
    return shopCache.get(hid)!
  }
  let sent = 0
  for (const sub of (subs ?? []) as Sub[]) {
    const p = sub.prefs ?? {}
    if (p.shop !== false && due(today.minutes, toMin(p.shopTime, '09:00'))) {
      const { shopDays, missing } = await shop(sub.household_id)
      if (shopDays && isShopDay(shopDays, today.date) && (await claim(`shop:${today.date}:${sub.endpoint}`))) {
        const list = missing ? `${missing} ${missing === 1 ? 'vare' : 'varer'} på listen.` : 'Lav indkøbslisten i Hapzer.'
        const payload = shopDays.mode === 'online'
          ? { title: '🛒 Bestil varer i dag', body: list }
          : { title: '🛒 Indkøbsdag i dag', body: list }
        if (await send(sub, { ...payload, tag: `shop-${today.date}`, url: APP_URL.replace('#kalender', '#indkob') })) sent++
      }
    }
    // Søndag: overblik over næste uge, så den kan godkendes eller rettes til
    const isSunday = new Date(today.date + 'T12:00:00Z').getUTCDay() === 0
    if (isSunday && p.week !== false && due(today.minutes, toMin(p.weekTime, '17:00'))) {
      const { approved, dishes } = await householdNextWeek(sub.household_id, today.date)
      if (!approved && (await claim(`week:${today.date}:${sub.endpoint}`))) {
        const body = dishes
          ? `${dishes} ${dishes === 1 ? 'ret er' : 'retter er'} klar. Se ugen, byt det I ikke har lyst til, og godkend.`
          : 'Der er ingen retter på næste uge endnu. Åbn Hapzer og få forslag.'
        if (await send(sub, { title: '📅 Næste uge', body, tag: `week-${today.date}`, url: APP_URL.replace('#kalender', '#naesteuge') })) sent++
      }
    }
    if (p.thaw !== false && due(today.minutes, toMin(p.thawTime, '20:00'))) {
      const { recipe } = await day(sub.household_id, tomorrow)
      const frozen = recipe ? toThaw(recipe, await householdFreezer(sub.household_id)) : []
      if (recipe && frozen.length && (await claim(`thaw:${tomorrow}:${sub.endpoint}`))) {
        if (await send(sub, { title: '🧊 Tag op af fryseren', body: `${frozen.join(', ')} til ${recipe.title} i morgen`, tag: `thaw-${tomorrow}`, url: APP_URL })) sent++
      }
    }
    if (p.dinner !== false && due(today.minutes, toMin(p.dinnerTime, '16:00'))) {
      const { meal, recipe } = await day(sub.household_id, today.date)
      if (await claim(`dinner:${today.date}:${sub.endpoint}`)) {
        const payload = recipe
          ? { title: `🍽 I aften: ${recipe.title}`, body: recipe.timeMinutes ? `Tager ca. ${recipe.timeMinutes} min.` : 'Velbekomme!' }
          : meal?.note
            ? { title: `🍽 I aften: ${meal.note}`, body: 'Ingen madlavning i dag.' }
            : meal?.recipeId
              ? { title: '🍽 Aftensmad i aften', body: 'Se aftenens ret i Hapzer.' }
              : { title: '🍽 Hvad skal I have i aften?', body: 'Der er ingen ret på madplanen i dag.' }
        if (await send(sub, { ...payload, tag: `dinner-${today.date}`, url: APP_URL })) sent++
      }
    }
  }
  // Ryd gammel log
  await db.from('push_log').delete().lt('sent_at', new Date(now.getTime() - 7 * 24 * 3600 * 1000).toISOString())
  return { subscriptions: subs?.length ?? 0, sent }
}

/** Databasens tidsplan sender en nøgle med (supabase/007_koder.sql). Uden en gemt nøgle kræves den ikke */
async function fromSchedule(req: Request) {
  const { data, error } = await db.from('app_secrets').select('value').eq('name', 'cron').maybeSingle()
  if (error) throw error
  return !data || req.headers.get('x-hapzer-cron') === data.value
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {}
    const action = body.action ?? new URL(req.url).searchParams.get('action') ?? 'run'
    if (action === 'key') return json({ publicKey: (await appServer()).publicKey })
    if (action === 'test') {
      const { data } = await db.from('push_subscriptions').select('endpoint, household_id, p256dh, auth, prefs').eq('endpoint', body.endpoint ?? '').maybeSingle()
      if (!data) return json({ error: 'Telefonen er ikke tilmeldt' }, 404)
      const ok = await send(data as Sub, { title: 'Hapzer', body: 'Notifikationer virker 🎉', tag: 'test', url: APP_URL })
      return json({ ok }, ok ? 200 : 502)
    }
    if (!(await fromSchedule(req))) return json({ error: 'forbidden' }, 403)
    return json(await run())
  } catch (e) {
    console.error(e)
    return json({ error: String(e) }, 500)
  }
})
