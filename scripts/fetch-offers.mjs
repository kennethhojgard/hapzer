/**
 * Henter ugens tilbud fra kædernes egne hjemmesider og gemmer dem i public/offers.json.
 * Køres af GitHub Actions hver morgen før appen bygges, så telefonerne bare henter en fil.
 * Lige nu: Rema 1000 (avisvarer på shop.rema1000.dk, robots.txt tillader det).
 * Fejler en kæde, gemmes de andre alligevel.
 */
import { writeFileSync, mkdirSync } from 'node:fs'

const UA = 'Mozilla/5.0 (compatible; Hapzer madplan; +https://github.com/kennethhojgard/hapzer)'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const get = async (url) => {
  const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html' } })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.text()
}

/** Nuxt gemmer siden data som en flad liste, hvor tal peger på andre pladser i listen */
function nuxtData(html) {
  const m = html.match(/id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)
  if (!m) return []
  const a = JSON.parse(m[1])
  const seen = new Map()
  const r = (i, depth = 0) => {
    if (seen.has(i)) return seen.get(i)
    const v = a[i]
    if (depth > 8) return undefined
    let out = v
    if (Array.isArray(v)) {
      if (['ShallowReactive', 'Reactive', 'Ref', 'ShallowRef'].includes(v[0])) out = r(v[1], depth + 1)
      else out = v.map((x) => (typeof x === 'number' ? r(x, depth + 1) : x))
    } else if (v && typeof v === 'object') {
      out = {}
      for (const [k, x] of Object.entries(v)) out[k] = typeof x === 'number' ? r(x, depth + 1) : x
    }
    seen.set(i, out)
    return out
  }
  const products = []
  a.forEach((v, i) => {
    if (v && typeof v === 'object' && !Array.isArray(v) && 'prices' in v && 'underline' in v && 'name' in v) products.push(r(i))
  })
  return products
}

const day = (iso) => (iso ? iso.slice(0, 10) : undefined)
const per = (u) => (u === 'kg' ? 'kg' : u === 'l' || u === 'ltr' || u === 'liter' ? 'l' : u === 'stk' ? 'stk' : undefined)
const nice = (s) => {
  // Samme ord som opskrifterne bruger: "hk. grisekød" er hakket svinekød
  const t = s
    .toLowerCase()
    .replace(/\bhk\.\s*/g, 'hakket ')
    .replace(/hakket gris & kalv/g, 'hakket kalv og flæsk')
    .replace(/hakket grisekød/g, 'hakket svinekød')
    .replace(/\s+/g, ' ')
    .trim()
  return t.charAt(0).toUpperCase() + t.slice(1)
}

async function rema() {
  const base = 'https://shop.rema1000.dk'
  const front = await get(`${base}/avisvarer`)
  const depts = [...new Set([...front.matchAll(/href="\/avisvarer\/([a-z-]+)"/g)].map((m) => m[1]))]
  const byId = new Map()
  const add = (html) => {
    for (const p of nuxtData(html)) {
      const prices = Array.isArray(p.prices) ? p.prices : []
      const offer = prices.find((x) => x && x.is_advertised && x.ending_at && !x.ending_at.startsWith('2099'))
      if (!offer || !(offer.price > 0)) continue
      const normal = prices.find((x) => x && !x.is_advertised && !x.is_campaign && x.price > offer.price)
      const unit = per(offer.compare_unit)
      byId.set(p.id, {
        id: `rema-${p.id}`,
        chain: 'rema1000',
        title: nice(p.name),
        description: String(p.underline ?? '').split('/')[0].trim().toLowerCase(),
        price: offer.price,
        before: normal?.price,
        validFrom: day(offer.starting_at),
        validTo: day(offer.ending_at),
        unitPrice: unit && offer.compare_unit_price > 0 ? { value: offer.compare_unit_price, per: unit } : undefined,
      })
    }
  }
  add(front)
  for (const d of depts) {
    await sleep(800)
    try {
      add(await get(`${base}/avisvarer/${d}`))
    } catch (e) {
      console.warn('rema', d, e.message)
    }
  }
  return [...byId.values()]
}

const chains = { rema1000: rema }
const out = { fetchedAt: new Date().toISOString(), offers: [], chains: {} }
for (const [id, fn] of Object.entries(chains)) {
  try {
    const list = await fn()
    out.offers.push(...list)
    out.chains[id] = list.length
    console.log(id, list.length)
  } catch (e) {
    out.chains[id] = 0
    console.warn(id, 'fejlede:', e.message)
  }
}
mkdirSync('public', { recursive: true })
writeFileSync('public/offers.json', JSON.stringify(out))
