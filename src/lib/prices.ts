import type { Ingredient, Recipe } from '../types'

/**
 * Prisoverslag for retter. Hver ingrediens slås op i en tabel med normalpriser
 * (kr., dansk supermarked, cirka 2026). Tilbudspriser fra tilbudsaviser lægges
 * ovenpå med setOffers(), og så bruger madplanen dem automatisk.
 */
export type PriceUnit = 'kg' | 'l' | 'stk' | 'pak'

interface BasePrice {
  kg?: number
  l?: number
  stk?: number
  /** Dåse, glas, pose, bundt, bakke */
  pak?: number
  /** Gram pr. stk, så "200 g" kan prissættes ud fra stykpris og omvendt */
  w?: number
  /** Krydderier og andet man har i skabet: fast lav pris pr. brug */
  pantry?: number
}

const base: Record<string, BasePrice> = {
  // Kød og fisk
  'hakket svinekød': { kg: 60 },
  'hakket oksekød': { kg: 95 },
  'hakket kalv og flæsk': { kg: 70 },
  'hakket lam': { kg: 130 },
  'hakket kylling': { kg: 85 },
  hakket: { kg: 75 },
  kyllingebryst: { kg: 100 },
  kyllingelår: { kg: 45, stk: 12, w: 250 },
  kyllingeoverlår: { kg: 75 },
  'hel kylling': { stk: 60, kg: 45, w: 1400 },
  kylling: { kg: 80 },
  kalkun: { kg: 110 },
  andebryst: { kg: 180 },
  'hel and': { stk: 160, w: 2800 },
  svinemørbrad: { kg: 110 },
  mørbrad: { kg: 110 },
  nakkekotelet: { kg: 75 },
  kotelet: { kg: 75 },
  flæskesteg: { kg: 65 },
  stegeflæsk: { kg: 85 },
  flæsk: { kg: 85 },
  bacon: { kg: 120, pak: 15 },
  medister: { kg: 65 },
  pølse: { kg: 80, stk: 6, w: 80 },
  'pulled pork': { kg: 75 },
  svinekam: { kg: 75 },
  svinekød: { kg: 70 },
  skinke: { kg: 120, pak: 18 },
  hamburgerryg: { kg: 90 },
  chorizo: { kg: 160 },
  oksekød: { kg: 160 },
  oksesteg: { kg: 180 },
  oksebov: { kg: 130 },
  højreb: { kg: 300 },
  bøf: { kg: 220 },
  lammekølle: { kg: 140 },
  lammekød: { kg: 150 },
  lam: { kg: 150 },
  laks: { kg: 190 },
  torsk: { kg: 170 },
  sej: { kg: 120 },
  kulmule: { kg: 120 },
  rødspætte: { kg: 140 },
  fiskefars: { kg: 90 },
  fisk: { kg: 130 },
  rejer: { kg: 160 },
  muslinger: { kg: 60 },
  tun: { pak: 15, kg: 120 },
  makrel: { pak: 12, kg: 90 },
  sild: { kg: 90 },

  // Mejeri og æg
  æg: { stk: 2.5, w: 60 },
  mælk: { l: 12 },
  piskefløde: { l: 45 },
  madlavningsfløde: { l: 30 },
  fløde: { l: 40 },
  'creme fraiche': { pak: 14, l: 50 },
  'græsk yoghurt': { l: 30 },
  yoghurt: { l: 20 },
  skyr: { l: 25 },
  smør: { kg: 90 },
  parmesan: { kg: 220 },
  mozzarella: { stk: 10, w: 125 },
  feta: { kg: 75, pak: 15, w: 200 },
  halloumi: { stk: 25, w: 200 },
  ricotta: { kg: 80 },
  mascarpone: { kg: 90 },
  hytteost: { kg: 45 },
  flødeost: { kg: 70 },
  ost: { kg: 85 },
  kokosmælk: { pak: 12, l: 30 },

  // Frugt og grønt
  'nye kartofler': { kg: 25 },
  'søde kartofler': { kg: 25, stk: 8, w: 350 },
  'sød kartoffel': { kg: 25, stk: 8, w: 350 },
  kartof: { kg: 12, stk: 1.5, w: 120 },
  hvidløg: { stk: 1, pak: 5, w: 5 },
  rødløg: { kg: 15, stk: 2, w: 120 },
  forårsløg: { pak: 8, stk: 1.5, w: 20 },
  skalotteløg: { kg: 30, stk: 1.5, w: 40 },
  løg: { kg: 12, stk: 1.5, w: 130 },
  gulerød: { kg: 10, stk: 1, w: 90 },
  porre: { stk: 6, w: 250 },
  knoldselleri: { stk: 15, w: 700 },
  bladselleri: { stk: 15, pak: 15, w: 400 },
  selleri: { stk: 15, w: 700 },
  pastinak: { kg: 25, stk: 4, w: 180 },
  persillerod: { kg: 30, stk: 4, w: 150 },
  rødbede: { kg: 15, stk: 2, w: 150 },
  græskar: { kg: 20, stk: 25, w: 1200 },
  butternut: { kg: 20, stk: 22, w: 1000 },
  grønkål: { kg: 40, pak: 15 },
  rosenkål: { kg: 35 },
  rødkål: { kg: 12, stk: 15, w: 1200 },
  spidskål: { stk: 15, w: 800 },
  hvidkål: { kg: 10, stk: 15, w: 1500 },
  kål: { kg: 12, stk: 15, w: 1200 },
  broccoli: { stk: 12, w: 400 },
  blomkål: { stk: 18, w: 800 },
  spinat: { kg: 75, pak: 15, w: 200 },
  salathoved: { stk: 12 },
  rucola: { pak: 15, kg: 150 },
  salat: { stk: 12, pak: 15 },
  tomater: { kg: 25, stk: 3, w: 110 },
  cherrytomater: { pak: 15, kg: 50 },
  tomat: { kg: 25, stk: 3, w: 110 },
  agurk: { stk: 8, w: 350 },
  peberfrugt: { stk: 6, w: 180 },
  squash: { stk: 8, w: 350 },
  aubergine: { stk: 10, w: 350 },
  champignon: { kg: 50, pak: 15, w: 250 },
  svampe: { kg: 80, pak: 20 },
  asparges: { kg: 100, pak: 35 },
  'grønne bønner': { kg: 50 },
  bønnespirer: { pak: 12 },
  majs: { pak: 8, stk: 6 },
  avocado: { stk: 8, w: 180 },
  citron: { stk: 3, w: 120 },
  lime: { stk: 3, w: 80 },
  æble: { stk: 3, kg: 20, w: 150 },
  pære: { stk: 4, w: 170 },
  ingefær: { stk: 4, kg: 50, w: 50 },
  chili: { stk: 2, w: 15 },
  bundt: { pak: 10 },
  persille: { pak: 10 },
  dild: { pak: 10 },
  koriander: { pak: 12 },
  basilikum: { pak: 15 },
  purløg: { pak: 10 },
  mynte: { pak: 12 },
  timian: { pak: 12, pantry: 1 },
  rosmarin: { pak: 12, pantry: 1 },
  rabarber: { kg: 40 },
  fennikel: { stk: 10, w: 300 },
  radise: { pak: 10 },
  granatæble: { stk: 10 },
  kerner: { kg: 80 },
  svesker: { kg: 70 },
  'tørrede abrikoser': { kg: 80 },
  ramsløg: { pak: 20 },

  // Frost
  'frosne ærter': { kg: 25 },
  ærter: { kg: 25 },
  'frossen spinat': { kg: 30 },
  edamame: { kg: 50 },

  // Brød
  rugbrød: { stk: 22 },
  burgerboller: { stk: 4, pak: 20 },
  pitabrød: { stk: 3 },
  pita: { stk: 3 },
  tortilla: { stk: 2.5, pak: 20 },
  naan: { stk: 6 },
  flutes: { stk: 12 },
  brød: { stk: 25 },
  pizzadej: { pak: 15 },
  butterdej: { pak: 15 },
  tærtedej: { pak: 15 },
  rasp: { kg: 30, pantry: 2 },

  // Kolonial
  spaghetti: { kg: 15 },
  lasagneplader: { kg: 30, pak: 15 },
  gnocchi: { kg: 40, pak: 15 },
  pasta: { kg: 15 },
  ægnudler: { kg: 45 },
  risnudler: { kg: 45 },
  nudler: { kg: 40 },
  jasminris: { kg: 22 },
  risottoris: { kg: 35 },
  sushiris: { kg: 35 },
  ris: { kg: 20 },
  couscous: { kg: 25 },
  bulgur: { kg: 25 },
  quinoa: { kg: 60 },
  'røde linser': { kg: 30 },
  linser: { kg: 30 },
  'gule ærter': { kg: 25 },
  kikærter: { pak: 7, kg: 25 },
  kidneybønner: { pak: 7 },
  'sorte bønner': { pak: 7 },
  'hvide bønner': { pak: 7 },
  bønner: { pak: 7, kg: 25 },
  'flåede tomater': { pak: 6 },
  'hakkede tomater': { pak: 6 },
  passata: { pak: 12, l: 20 },
  tomatpuré: { kg: 60, pak: 8 },
  havregryn: { kg: 15 },
  hvedemel: { kg: 8 },
  mel: { kg: 8 },
  sukker: { kg: 12, pantry: 0.5 },
  honning: { kg: 70, pantry: 2 },
  sennep: { pantry: 1 },
  ketchup: { pantry: 1 },
  mayonnaise: { pantry: 2 },
  remoulade: { pantry: 3 },
  pesto: { pak: 20 },
  oliven: { kg: 80, pak: 15 },
  kapers: { pak: 15, pantry: 2 },
  'syltede rødbeder': { pak: 15 },
  rødbeder: { pak: 15 },
  'syltede agurker': { pak: 15 },
  tacokrydderi: { pak: 8 },
  salsa: { pak: 15 },
  karrypasta: { pak: 15, pantry: 4 },
  tahin: { pantry: 4 },
  peanutbutter: { pantry: 3 },
  jordnødder: { kg: 50 },
  cashewnødder: { kg: 120 },
  nødder: { kg: 120 },
  mandler: { kg: 120 },
  rosiner: { kg: 40 },
  vin: { l: 60 },
  øl: { stk: 8 },
  bouillon: { pantry: 2, l: 4, stk: 2 },
  ribsgelé: { pak: 18, pantry: 3 },
  barbecuesauce: { l: 50, pak: 20 },
  rispapir: { stk: 1 },
  'brun farin': { kg: 20, pantry: 0.5 },
  vand: { pantry: 0 },
  fiskefond: { l: 25 },
  fond: { l: 20, pantry: 3 },

  // Krydderier og olie
  salt: { pantry: 0.2 },
  peber: { pantry: 0.3 },
  olivenolie: { l: 60, pantry: 1 },
  rapsolie: { l: 25, pantry: 0.5 },
  olie: { l: 30, pantry: 0.5 },
  sesamolie: { pantry: 1.5 },
  eddike: { pantry: 0.5 },
  soja: { pantry: 1 },
  fiskesauce: { pantry: 1 },
  østerssauce: { pantry: 1.5 },
  sriracha: { pantry: 1 },
  'garam masala': { pantry: 1 },
  karry: { pantry: 0.8 },
  paprika: { pantry: 0.8 },
  spidskommen: { pantry: 0.8 },
  kanel: { pantry: 0.8 },
  oregano: { pantry: 0.8 },
  chiliflager: { pantry: 0.8 },
  laurbær: { pantry: 0.5 },
  muskat: { pantry: 0.5 },
  gurkemeje: { pantry: 0.8 },
  allehånde: { pantry: 0.5 },
  sesamfrø: { pantry: 1 },
  worcestershire: { pantry: 1 },
  stjerneanis: { pantry: 1 },
  kanelstang: { pantry: 1 },
  peberkorn: { pantry: 0.3 },
  maizena: { pantry: 0.5 },
  majsstivelse: { pantry: 0.5 },
  bagepulver: { pantry: 0.5 },
  gær: { pantry: 2 },
}

const keys = Object.keys(base).sort((a, b) => b.length - a.length)

// ---------- Tilbud ----------
export interface Offer {
  /** Nøgleord der matcher ingrediensnavnet, fx "hakket oksekød" */
  match: string
  price: number
  per: PriceUnit
  store?: string
  /** YYYY-MM-DD */
  validTo?: string
  /** Varens navn i tilbudsavisen */
  title?: string
  /** Normalpris i samme enhed, til "spar"-visning */
  normal?: number
}

let offers: Offer[] = []
const offerListeners = new Set<() => void>()

/** Kaldes af tilbudsavis-modulet når ugens tilbud er hentet */
export const setOffers = (list: Offer[]) => {
  offers = [...list].sort((a, b) => b.match.length - a.match.length)
  offerListeners.forEach((l) => l())
}
export const getOffers = () => offers
export const subscribeOffers = (l: () => void) => {
  offerListeners.add(l)
  return () => offerListeners.delete(l)
}

// ---------- Beregning ----------
const toGrams: Record<string, number> = { g: 1, gram: 1, kg: 1000, tsk: 5, spsk: 15, knivspids: 0.5 }
const toMl: Record<string, number> = { ml: 1, cl: 10, dl: 100, l: 1000, liter: 1000 }
const packUnits = ['dåse', 'dåser', 'glas', 'pose', 'pakke', 'pk', 'bakke', 'bundt', 'håndfuld']
const pieceUnits = ['', 'stk', 'fed', 'skive', 'skiver']

const DEFAULT_UNKNOWN = 8

const findBase = (name: string) => {
  const n = name.toLowerCase()
  const k = keys.find((key) => n.includes(key))
  if (!k) return undefined
  const l = learned[k]
  return { key: k, price: l ? { ...base[k], ...l } : base[k] }
}

// ---------- Husstandens egne priser fra kvitteringer ----------
export type LearnedPrices = Record<string, Partial<Record<PriceUnit, number>>>
let learned: LearnedPrices = {}

/** Kaldes når kvitteringerne ændres. Priserne bruges i stedet for standardprisen */
export const setLearnedPrices = (l: LearnedPrices) => {
  learned = l
  offerListeners.forEach((fn) => fn())
}

/** Standardprisen uden husstandens egne priser, fx til at sammenligne med */
export function basePriceOf(key: string): Partial<Record<PriceUnit, number>> | undefined {
  const p = base[key]
  if (!p) return undefined
  const out: Partial<Record<PriceUnit, number>> = {}
  for (const u of ['kg', 'l', 'stk', 'pak'] as const) if (p[u] != null) out[u] = p[u]
  if (out.kg == null && p.stk != null && p.w) out.kg = (p.stk / p.w) * 1000
  if (out.stk == null && p.kg != null && p.w) out.stk = (p.kg * p.w) / 1000
  return out
}

/** Alle nøgleord i pristabellen, længste først */
export const priceKeys = () => keys

/** Normalpris for 1 kg, 1 l, 1 stk eller 1 pakke af en vare i pristabellen */
export function normalUnitPrice(key: string, per: PriceUnit): number | undefined {
  const p = base[key]
  if (!p || (p.pantry != null && p.kg == null && p.l == null && p.stk == null && p.pak == null)) return undefined
  const ing: Ingredient = per === 'kg' ? { name: key, amount: 1, unit: 'kg' } : per === 'l' ? { name: key, amount: 1, unit: 'l' } : per === 'stk' ? { name: key, amount: 1, unit: 'stk' } : { name: key, amount: 1, unit: 'pakke' }
  return priceWith(p, ing)
}

/** Ugens bedste tilbud på en vare, fx til indkøbslisten */
export const offerFor = (name: string, today = new Date().toISOString().slice(0, 10)) => findOffer(name, today)

const findOffer = (name: string, today: string) => {
  const n = name.toLowerCase()
  return offers.find((o) => n.includes(o.match.toLowerCase()) && (!o.validTo || o.validTo >= today))
}

/** Pris for en mængde ud fra en pristabel. undefined hvis den ikke kan regnes ud */
function priceWith(p: BasePrice, ing: Ingredient): number | undefined {
  const unit = (ing.unit ?? '').toLowerCase()
  const amount = ing.amount ?? 1
  const grams = toGrams[unit] != null ? amount * toGrams[unit] : undefined
  const ml = toMl[unit] != null ? amount * toMl[unit] : undefined

  // Skabsvarer: en skefuld eller et drys koster næsten ingenting
  if (p.pantry != null && (unit === 'tsk' || unit === 'spsk' || unit === 'knivspids' || ing.amount == null)) return p.pantry
  if (grams != null) {
    if (p.kg != null) return (grams / 1000) * p.kg
    if (p.l != null) return (grams / 1000) * p.l
    if (p.stk != null && p.w) return (grams / p.w) * p.stk
    if (p.pak != null && p.w) return (grams / p.w) * p.pak
    if (p.pantry != null) return p.pantry
  }
  if (ml != null) {
    if (p.l != null) return (ml / 1000) * p.l
    if (p.kg != null) return (ml / 1000) * p.kg
    if (p.pak != null) return Math.max(1, ml / 400) * p.pak
    if (p.pantry != null) return p.pantry * Math.max(1, ml / 50)
  }
  if (packUnits.includes(unit)) {
    if (p.pak != null) return amount * p.pak
    if (p.stk != null) return amount * p.stk
    if (p.kg != null) return amount * 0.4 * p.kg
  }
  if (pieceUnits.includes(unit)) {
    if (p.stk != null) return amount * p.stk
    if (p.pak != null) return amount * p.pak
    if (p.kg != null && p.w) return ((amount * p.w) / 1000) * p.kg
    if (p.kg != null) return amount * 0.15 * p.kg
    if (p.l != null) return amount * 0.25 * p.l
    if (p.pantry != null) return p.pantry
  }
  return undefined
}

const offerAsBase = (o: Offer, fallback?: BasePrice): BasePrice => ({
  w: fallback?.w,
  [o.per]: o.price,
})

export interface IngredientPrice {
  price: number
  known: boolean
  onOffer?: Offer
  /** Hvad den ville koste uden tilbud */
  normal: number
}

export function priceIngredient(ing: Ingredient, today = new Date().toISOString().slice(0, 10)): IngredientPrice {
  const label = ing.name
  const b = findBase(label)
  const normal = b ? (priceWith(b.price, ing) ?? DEFAULT_UNKNOWN) : DEFAULT_UNKNOWN
  const offer = findOffer(label, today)
  if (offer) {
    const p = priceWith(offerAsBase(offer, b?.price), ing)
    if (p != null && p < normal) return { price: p, known: true, onOffer: offer, normal }
  }
  return { price: normal, known: !!b, normal }
}

export interface RecipeCost {
  /** Hele retten som den står i opskriften */
  total: number
  perServing: number
  /** Spares på tilbud, for hele retten */
  saved: number
  onOffer: string[]
  unknown: string[]
}

const costCache = new WeakMap<Recipe, { offers: Offer[]; learned: LearnedPrices; cost: RecipeCost }>()

export function recipeCost(recipe: Recipe): RecipeCost {
  const hit = costCache.get(recipe)
  if (hit && hit.offers === offers && hit.learned === learned) return hit.cost
  let total = 0
  let saved = 0
  const onOffer: string[] = []
  const unknown: string[] = []
  for (const ing of recipe.ingredients) {
    const p = priceIngredient(ing)
    total += p.price
    saved += p.normal - p.price
    if (p.onOffer) onOffer.push(ing.name)
    if (!p.known) unknown.push(ing.name)
  }
  const cost = { total, perServing: total / (recipe.servings || 1), saved, onOffer, unknown }
  costCache.set(recipe, { offers, learned, cost })
  return cost
}

/** Pris for en planlagt ret med et givet antal personer */
export const mealCost = (recipe: Recipe, servings: number) => recipeCost(recipe).perServing * servings

export const formatKr = (n: number) => `${Math.round(n).toLocaleString('da-DK')} kr.`
