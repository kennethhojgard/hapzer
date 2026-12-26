/**
 * Henter ugens tilbud fra kædernes egne hjemmesider og gemmer dem i public/offers.json.
 * Køres af GitHub Actions hver morgen før appen bygges, så telefonerne bare henter en fil.
 * Lige nu: Rema 1000 (avisvarer på shop.rema1000.dk) Nemlig.com (/tilbud) og Lidl (ugens temasider). robots.txt tillader dem.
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
    .replace(/hakket grise og kalvekød/g, 'hakket kalv og flæsk')
    .replace(/hakket lammekød/g, 'hakket lam')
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
        url: `${base}/varer/${p.id}`,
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

/** Nemlig.com: siden /tilbud har varerne som data i siden (robots.txt tillader den, crawl-delay 10) */
async function nemlig() {
  const html = await get('https://www.nemlig.com/tilbud')
  const m = html.match(/<script id="ng-state" type="application\/json">([\s\S]*?)<\/script>/)
  if (!m) throw new Error('ingen data på siden')
  const found = new Map()
  const walk = (o) => {
    if (Array.isArray(o)) return o.forEach(walk)
    if (!o || typeof o !== 'object') return
    if ('priceOriginal' in o && 'title' in o && 'price' in o) found.set(o.id, o)
    Object.values(o).forEach(walk)
  }
  walk(JSON.parse(m[1]))
  // Siden viser ikke slutdatoen, men den hentes igen hver morgen
  const d = new Date(Date.now() + 36 * 3600 * 1000)
  const validTo = d.toISOString().slice(0, 10)
  const perOf = { Weight: 'kg', Volume: 'l', Pieces: 'stk' }
  const out = []
  for (const p of found.values()) {
    if (!(p.priceDiscount > 0) || !(p.price > 0)) continue
    const u = p.pricePerUnit && perOf[p.pricePerUnit.unitType]
    out.push({
      id: `nemlig-${p.id}`,
      chain: 'nemlig',
      title: nice(p.title),
      url: `https://www.nemlig.com/produkt/${p.id}`,
      description: String(p.description ?? '').split('/')[0].trim().toLowerCase(),
      price: p.price / 100,
      before: p.priceOriginal > p.price ? p.priceOriginal / 100 : undefined,
      validTo,
      unitPrice: u && p.pricePerUnit.value > 0 ? { value: p.pricePerUnit.value / 100, per: u } : undefined,
    })
  }
  return out
}

/** Lidl: ugens temasider (/c/store/…) fra forsiden har varerne som data i siden */
async function lidl() {
  const base = 'https://www.lidl.dk'
  const front = await get(base + '/')
  const pages = [...new Set([...front.matchAll(/href="(?:https:\/\/www\.lidl\.dk)?(\/c\/store\/[a-z0-9-]+\/a\d+)"/g)].map((m) => m[1]))]
  const unesc = (t) => t.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  const day = (sec) => (sec ? new Date(sec * 1000 + 3600 * 1000).toISOString().slice(0, 10) : undefined)
  const unitOf = (txt) => {
    const m = String(txt ?? '').match(/pr\.?\s*(kg|l|stk)\.?\s*([\d.]+,\d{2}|\d+)/i)
    return m ? { value: parseFloat(m[2].replace(/\./g, '').replace(',', '.')), per: m[1].toLowerCase() } : undefined
  }
  const byId = new Map()
  for (const path of pages) {
    await sleep(800)
    let html
    try {
      html = await get(base + path)
    } catch (e) {
      console.warn('lidl', path, e.message)
      continue
    }
    for (const m of html.matchAll(/data-grid-data="([^"]+)"/g)) {
      let it
      try {
        it = JSON.parse(unesc(m[1]))
      } catch {
        continue
      }
      if (!['Food', 'F+V'].includes(it.category)) continue
      const std = it.price ?? {}
      const plus = it.lidlPlus?.[0]?.price ?? {}
      const usePlus = !(std.price > 0) && plus.price > 0
      const p = usePlus ? plus : std
      if (!(p.price > 0)) continue
      const pack = p.packaging?.text ?? std.packaging?.text ?? ''
      const unit = unitOf(p.basePrice?.text) ?? (/^stk\.?$/i.test(pack) ? { value: p.price, per: 'stk' } : undefined)
      const period = it.stockAvailability?.badgeInfoV2?.[0] ?? {}
      byId.set(it.productId ?? it.erpNumber ?? it.fullTitle, {
        id: `lidl-${it.productId ?? it.erpNumber}`,
        chain: 'lidl',
        title: nice(it.fullTitle) + (usePlus ? ' (Lidl Plus)' : ''),
        url: it.canonicalPath ? base + it.canonicalPath : undefined,
        description: pack.toLowerCase(),
        price: p.price,
        before: p.oldPrice > p.price ? p.oldPrice : undefined,
        validFrom: day(period.validFrom ?? it.storeStartDate),
        validTo: day(period.validUntil ?? it.storeEndDate),
        unitPrice: unit,
      })
    }
  }
  return [...byId.values()]
}

const chains = { rema1000: rema, nemlig, lidl }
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
