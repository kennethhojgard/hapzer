/**
 * Ugens tilbudsaviser fra Tjek (tidligere eTilbudsavis). API'et er offentligt, kræver ingen
 * nøgle og må kaldes direkte fra browseren, så det koster ingenting og kræver ingen server.
 * Det er ikke officielt dokumenteret, så alt der læses, tjekkes forsigtigt.
 */
const API = 'https://squid-api.tjek.com/v2'
const LIMIT = 100
/** Tjek stopper almindelig bladring ved offset 1000 (fx Bilka). Så hentes avis for avis. */
const MAX_OFFSET = 1000

export interface Chain {
  id: string
  name: string
  dealerId: string
}

/** Danske dagligvarekæder på Tjek. Dealer-id'erne er faste. */
export const chains: Chain[] = [
  { id: 'netto', name: 'Netto', dealerId: '9ba51' },
  { id: 'rema1000', name: 'Rema 1000', dealerId: '11deC' },
  { id: 'lidl', name: 'Lidl', dealerId: '71c90' },
  { id: 'foetex', name: 'Føtex', dealerId: 'bdf5A' },
  { id: 'bilka', name: 'Bilka', dealerId: '93f13' },
  { id: '365discount', name: '365discount', dealerId: 'DWZE1w' },
  { id: 'loevbjerg', name: 'Løvbjerg', dealerId: '65caN' },
  { id: 'meny', name: 'Meny', dealerId: '267e1m' },
  { id: 'superbrugsen', name: 'SuperBrugsen', dealerId: '0b1e8' },
  { id: 'kvickly', name: 'Kvickly', dealerId: 'c1edq' },
  { id: 'brugsen', name: 'Dagli’Brugsen', dealerId: 'd311fg' },
  { id: 'spar', name: 'Spar', dealerId: '88ddE' },
  { id: 'abc-lavpris', name: 'ABC Lavpris', dealerId: '70d42L' },
  { id: 'min-koebmand', name: 'Min Købmand', dealerId: '603dfL' },
]

export const defaultChains = ['netto', 'rema1000', 'lidl', 'foetex', '365discount']

/** Et tilbud fra en avis, skåret ned til det appen bruger */
export interface RawOffer {
  id: string
  title: string
  description?: string
  price: number
  /** Førpris, hvis avisen oplyser den */
  before?: number
  chain: string
  /** YYYY-MM-DD */
  validFrom?: string
  validTo?: string
  image?: string
  /** Pris pr. kg, l eller stk, hvis den kan regnes ud */
  unitPrice?: { value: number; per: 'kg' | 'l' | 'stk' | 'pak' }
}

interface TjekOffer {
  id?: string
  heading?: string
  description?: string | null
  dealer_id?: string
  run_from?: string
  run_till?: string
  pricing?: { price?: number | null; pre_price?: number | null; currency?: string }
  quantity?: {
    unit?: { symbol?: string; si?: { symbol?: string; factor?: number } } | null
    size?: { from?: number | null; to?: number | null }
    pieces?: { from?: number | null; to?: number | null }
  }
  images?: { thumb?: string; view?: string }
}

// Safari kan ikke læse "+0000", kun "+00:00"
const parseDate = (s?: string) => (s ? new Date(s.replace(/([+-]\d{2})(\d{2})$/, '$1:$2')) : undefined)
const dayKey = (d?: Date) => {
  if (!d || isNaN(d.getTime())) return undefined
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const num = (s: string) => parseFloat(s.replace(/\s/g, '').replace(',', '.'))

/** Enhedsprisen som kæden selv har trykt: "Pr. kg 59,95", "kg-pris 59,95", "59,95/kg", "Literpris 12,00" */
export function printedUnitPrice(text: string): { value: number; per: 'kg' | 'l' } | undefined {
  const t = text.replace(/\n/g, ' ')
  const unit = (u: string): 'kg' | 'l' => (/^(l|liter|ltr)/i.test(u) ? 'l' : 'kg')
  const patterns: RegExp[] = [
    /(?:pr\.?|per)\s*(kg|kilo|l|liter|ltr)\.?\s*(?:max\.?\s*)?(?:kr\.?\s*)?(\d+[.,]\d{1,2})/i,
    /(kg|kilo|liter|l)[-\s]?pris:?\s*(?:max\.?\s*)?(?:kr\.?\s*)?(\d+[.,]\d{1,2})/i,
    /(\d+[.,]\d{1,2})\s*(?:kr\.?\s*)?(?:\/|pr\.?\s*|per\s*)(kg|kilo|l|liter|ltr)\b/i,
  ]
  for (const [i, re] of patterns.entries()) {
    const m = t.match(re)
    if (!m) continue
    const [u, v] = i === 2 ? [m[2], m[1]] : [m[1], m[2]]
    const value = num(v)
    if (value > 0) return { value, per: unit(u) }
  }
  return undefined
}

function unitPriceOf(o: TjekOffer, price: number): RawOffer['unitPrice'] {
  const printed = printedUnitPrice(`${o.description ?? ''}`)
  if (printed) return printed
  const q = o.quantity ?? {}
  const pieces = q.pieces?.from && q.pieces.from > 0 ? q.pieces.from : 1
  const si = q.unit?.si
  const from = q.size?.from ?? undefined
  const to = q.size?.to ?? undefined
  const size = from && to ? (from + to) / 2 : (from ?? to)
  if (si && (si.symbol === 'kg' || si.symbol === 'l') && size && size > 0) {
    const total = size * (si.factor ?? 1) * pieces
    if (total > 0) return { value: price / total, per: si.symbol }
  }
  if (['pcs', 'piece', 'stk'].includes(q.unit?.symbol ?? '') || pieces > 1) return { value: price / pieces, per: 'stk' }
  return { value: price, per: 'pak' }
}

function normalize(o: TjekOffer, chain: Chain): RawOffer | undefined {
  const price = o.pricing?.price
  if (!o.id || !o.heading || price == null || !(price > 0)) return undefined
  if (o.dealer_id && o.dealer_id !== chain.dealerId) return undefined
  if (o.pricing?.currency && o.pricing.currency !== 'DKK') return undefined
  const desc = o.description?.trim()
  return {
    id: o.id,
    title: o.heading.trim(),
    description: desc ? desc.slice(0, 160) : undefined,
    price,
    before: o.pricing?.pre_price && o.pricing.pre_price > price ? o.pricing.pre_price : undefined,
    chain: chain.id,
    validFrom: dayKey(parseDate(o.run_from)),
    validTo: dayKey(parseDate(o.run_till)),
    image: o.images?.thumb,
    unitPrice: unitPriceOf(o, price),
  }
}

async function getJSON<T>(path: string, params: Record<string, string | number>, signal?: AbortSignal): Promise<T> {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))
  const res = await fetch(`${API}/${path}?${qs}`, { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`Tjek svarede ${res.status}`)
  return res.json() as Promise<T>
}

async function pages<T>(path: string, params: Record<string, string>, signal?: AbortSignal): Promise<T[]> {
  const out: T[] = []
  for (let offset = 0; offset < MAX_OFFSET; offset += LIMIT) {
    const rows = await getJSON<T[]>(path, { ...params, limit: LIMIT, offset }, signal)
    if (!Array.isArray(rows)) throw new Error('Uventet svar fra Tjek')
    out.push(...rows)
    if (rows.length < LIMIT) return out
  }
  // Ramte grænsen: der er flere end der kan bladres til
  throw Object.assign(new Error('Grænsen for bladring er nået'), { truncated: out })
}

/** Alle aktuelle tilbud fra én kæde */
export async function fetchChain(chain: Chain, signal?: AbortSignal): Promise<RawOffer[]> {
  let rows: TjekOffer[]
  try {
    rows = await pages<TjekOffer>('offers', { dealer_id: chain.dealerId }, signal)
  } catch (e) {
    const truncated = (e as { truncated?: TjekOffer[] }).truncated
    if (!truncated) throw e
    // Store kæder: hent avis for avis i stedet
    const catalogs = await pages<{ id: string }>('catalogs', { dealer_id: chain.dealerId }, signal).catch(() => [])
    rows = [...truncated]
    for (const c of catalogs) {
      const more = await pages<TjekOffer>('offers', { dealer_id: chain.dealerId, catalog_id: c.id }, signal).catch(
        (err: { truncated?: TjekOffer[] }) => err.truncated ?? [],
      )
      rows.push(...more)
    }
  }
  const seen = new Set<string>()
  const out: RawOffer[] = []
  for (const r of rows) {
    const o = normalize(r, chain)
    if (o && !seen.has(o.id)) {
      seen.add(o.id)
      out.push(o)
    }
  }
  return out
}
