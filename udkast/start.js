/**
 * Kører før selve appen i udkastet på claude.ai. Appens egen kode er uændret.
 * 1. Gemte data ligger kun i hukommelsen, så udkastet altid starter med de samme eksempeldata.
 * 2. Billeder hentes fra pakkerne i faelles/, fordi et udkast ikke bør have 900 løse filer.
 * window.UDKAST = { pakker, ekstra } sættes af udkast/byg.mjs.
 */
;(() => {
  const lager = () => {
    const m = new Map()
    return {
      getItem: (k) => (m.has(String(k)) ? m.get(String(k)) : null),
      setItem: (k, v) => void m.set(String(k), String(v)),
      removeItem: (k) => void m.delete(String(k)),
      clear: () => m.clear(),
      key: (i) => [...m.keys()][i] ?? null,
      get length() {
        return m.size
      },
    }
  }
  Object.defineProperty(window, 'localStorage', { value: lager(), configurable: true })
  Object.defineProperty(window, 'sessionStorage', { value: lager(), configurable: true })

  /* ---------- Eksempeldata: en opdigtet familie ---------- */
  const dag = (n) => {
    const d = new Date()
    d.setDate(d.getDate() + n)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  const aar = new Date().getFullYear()
  const vare = (id, name, aisle, amount, unit, checked = false) => ({ id: `eks-${id}`, name, aisle, amount, unit, checked, source: 'manual' })
  const bon = (id, n, store, total) => ({ id: `eks-bon-${id}`, date: dag(n), store, total, items: [], source: 'manual', createdAt: Date.now() + n * 864e5 })
  localStorage.setItem(
    'hapzer:data:v1',
    JSON.stringify({
      version: 1,
      recipes: [],
      plan: {},
      shopping: [
        vare(1, 'mælk', 'mejeri', 2, 'l'),
        vare(2, 'rugbrød', 'broed', 1, 'stk'),
        vare(3, 'bananer', 'frugt-groent', 6, 'stk'),
        vare(4, 'gulerødder', 'frugt-groent', 1, 'kg'),
        vare(5, 'hakket oksekød', 'koed-fisk', 500, 'g'),
        vare(6, 'smør', 'mejeri', 1, 'stk', true),
      ],
      settings: {
        householdName: 'Familien',
        defaultServings: 4,
        members: [],
        people: [
          { id: 'eks-a', name: 'Voksen 1', birthDate: `${aar - 41}-03-14`, sex: 'k', activity: 'normal' },
          { id: 'eks-b', name: 'Voksen 2', birthDate: `${aar - 43}-09-02`, sex: 'm', activity: 'normal', lunchbox: [1, 3, 5] },
          { id: 'eks-c', name: 'Barn 1', birthDate: `${aar - 10}-06-21`, activity: 'normal', lunchbox: [1, 2, 3, 4, 5] },
          { id: 'eks-d', name: 'Barn 2', birthDate: `${aar - 6}-11-08`, activity: 'normal', dislikes: ['svampe'] },
        ],
        shopDays: { days: [1, 4], mode: 'butik' },
        stores: { physical: ['rema1000', 'lidl'], online: ['nemlig'] },
        freezer: [
          { line: '500 g hakket oksekød', added: dag(-40) },
          { line: '400 g laks', added: dag(-12) },
        ],
        fridge: ['æg', 'parmesan', 'gulerødder'],
        cupboard: ['ris', 'pasta', 'hakkede tomater'],
      },
      receipts: [bon(1, -1, 'Rema 1000', 312.5), bon(2, -5, 'Lidl', 248), bon(3, -9, 'Rema 1000', 405.75), bon(4, -16, 'Nemlig.com', 689)],
    }),
  )

  // På en computer ville rullebjælken gøre telefonen smallere, end den er
  const stil = document.createElement('style')
  stil.textContent = 'html{scrollbar-width:none}'
  document.head.append(stil)

  /* ---------- Billeder og tilbud ---------- */
  const { pakker, ekstra } = window.UDKAST
  const nye = new Set(ekstra)
  // Samme regel som pakkeNavn i byg.mjs
  const pakkeNavn = (sti) => {
    const mappe = sti.includes('/') ? sti.split('/')[0] : 'andet'
    const antal = pakker[mappe]
    if (!antal) return null
    let h = 0
    for (const c of sti) h = (h * 31 + c.charCodeAt(0)) >>> 0
    return `${mappe}-${h % antal}`
  }
  const hentet = new Map()
  const hent = (url) => {
    if (!hentet.has(url))
      hentet.set(
        url,
        rigtigFetch(url).then((r) => {
          if (!r.ok) throw new Error(`${r.status} ${url}`)
          return r.json()
        }),
      )
    return hentet.get(url)
  }
  const rigtigFetch = window.fetch.bind(window)
  const adresser = new Map()
  const blobAdresse = async (sti) => {
    if (adresser.has(sti)) return adresser.get(sti)
    const navn = pakkeNavn(sti)
    const data = nye.has(sti) ? (await hent('billeder.json'))[sti] : navn && (await hent(`../../faelles/${navn}.json`))[sti]
    if (!data) return null
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
    const type = sti.endsWith('.svg') ? 'image/svg+xml' : sti.endsWith('.png') ? 'image/png' : 'image/webp'
    const url = URL.createObjectURL(new Blob([bytes], { type }))
    adresser.set(sti, url)
    return url
  }
  const lokalSti = (src) => {
    const s = decodeURI(String(src)).split(/[?#]/)[0]
    return /^\.\/(?!assets\/).+\.(webp|png|svg)$/.test(s) ? s.slice(2) : null
  }

  window.fetch = (input, init) => {
    if (typeof input === 'string') {
      if (input.startsWith('./offers.json')) return rigtigFetch('../../faelles/offers.json')
      const sti = lokalSti(input)
      if (sti) return blobAdresse(sti).then((u) => rigtigFetch(u ?? input, init))
    }
    return rigtigFetch(input, init)
  }

  const proto = HTMLImageElement.prototype
  const srcFelt = Object.getOwnPropertyDescriptor(proto, 'src')
  const saetAttribut = Element.prototype.setAttribute
  const oensket = new WeakMap()
  const vis = async (img) => {
    const src = oensket.get(img)
    const url = await blobAdresse(lokalSti(src)).catch(() => null)
    // Mangler billedet, prøves den rigtige adresse, så appens egen reserve (ikonet) tager over
    if (oensket.get(img) === src) srcFelt.set.call(img, url ?? src)
  }
  // Billeder langt nede på siden hentes først, når de nærmer sig, ligesom loading="lazy"
  const naer = new IntersectionObserver(
    (alle) => {
      for (const e of alle)
        if (e.isIntersecting) {
          naer.unobserve(e.target)
          void vis(e.target)
        }
    },
    { rootMargin: '500px' },
  )
  const saet = (img, src) => {
    oensket.set(img, src)
    if (!lokalSti(src)) return srcFelt.set.call(img, src)
    queueMicrotask(() => (img.loading === 'lazy' ? naer.observe(img) : void vis(img)))
  }
  Object.defineProperty(proto, 'src', { ...srcFelt, set(v) { saet(this, v) } })
  proto.setAttribute = function (navn, v) {
    if (navn === 'src') saet(this, v)
    else saetAttribut.call(this, navn, v)
  }
})()
