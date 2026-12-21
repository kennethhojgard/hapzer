// Hapzer: madspild-tilbud fra Salling Group (Supabase Edge Function, Deno)
//
// Henter nedsatte varer med kort holdbarhed fra Netto, Føtex og Bilka tæt på et postnummer
// via Salling Groups officielle og gratis "Anti Food Waste" API.
//
// Kald fra appen: { zip: "8000" }  →  { stores: [...], fetchedAt }
//
// API-nøglen ligger som hemmelighed i Supabase (SALLING_API_KEY), aldrig i koden.
// Deploy: Supabase → Edge Functions → Deploy a new function → Via Editor,
// navn "food-waste", indsæt filen, og lad "Verify JWT" være slået TIL.

const API = 'https://api.sallinggroup.com/v1/food-waste/'
const CACHE_MS = 15 * 60 * 1000

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

interface SgClearance {
  offer?: {
    newPrice?: number
    originalPrice?: number
    percentDiscount?: number
    endTime?: string
    stock?: number
    stockUnit?: string
    currency?: string
  }
  product?: { description?: string; image?: string | null; ean?: string }
}
interface SgStore {
  store?: { id?: string; name?: string; brand?: string; address?: { street?: string; city?: string; zip?: string } }
  clearances?: SgClearance[]
}

const cache = new Map<string, { at: number; body: unknown }>()

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const key = Deno.env.get('SALLING_API_KEY')
  if (!key) return json({ error: 'missing_key' }, 500)

  let zip = ''
  try {
    zip = String((await req.json()).zip ?? '').trim()
  } catch {
    /* tomt kald */
  }
  if (!/^\d{4}$/.test(zip)) return json({ error: 'bad_zip' }, 400)

  const hit = cache.get(zip)
  if (hit && Date.now() - hit.at < CACHE_MS) return json(hit.body)

  const res = await fetch(`${API}?zip=${zip}`, { headers: { Authorization: `Bearer ${key}` } })
  if (!res.ok) return json({ error: 'salling', status: res.status }, 502)
  const rows = (await res.json()) as SgStore[]

  const stores = rows
    .map((s) => ({
      id: s.store?.id ?? '',
      name: s.store?.name ?? '',
      brand: s.store?.brand ?? '',
      address: [s.store?.address?.street, s.store?.address?.city].filter(Boolean).join(', '),
      items: (s.clearances ?? [])
        .filter((c) => c.offer?.newPrice != null && c.product?.description)
        .map((c) => ({
          title: c.product!.description!,
          price: c.offer!.newPrice!,
          before: c.offer!.originalPrice,
          percent: c.offer!.percentDiscount,
          until: c.offer!.endTime,
          stock: c.offer!.stock,
          stockUnit: c.offer!.stockUnit,
          image: c.product!.image ?? undefined,
          ean: c.product!.ean,
        })),
    }))
    .filter((s) => s.items.length)

  const body = { stores, fetchedAt: new Date().toISOString() }
  cache.set(zip, { at: Date.now(), body })
  return json(body)
})
