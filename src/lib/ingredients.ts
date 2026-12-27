import type { Aisle, Ingredient, MealPlan, Recipe, ShoppingItem } from '../types'
import { uid } from './id'
import { buyable, packFor } from './buyable'
import { needsBuying, leftoverExtras } from './leftovers'
import { pieceWeightOf } from './nutrition'

/** Stort begyndelsesbogstav til visning (data gemmes uændret) */
export const cap = (s: string) => (s ? s.charAt(0).toLocaleUpperCase('da-DK') + s.slice(1) : s)

export const aisleLabels: Record<Aisle, string> = {
  'frugt-groent': 'Frugt og grønt',
  'koed-fisk': 'Kød og fisk',
  mejeri: 'Mejeri og æg',
  broed: 'Brød og bageri',
  kolonial: 'Kolonial',
  frost: 'Frost',
  krydderier: 'Krydderier og olie',
  drikke: 'Drikkevarer',
  husholdning: 'Husholdning',
  andet: 'Andet',
}

/** Rækkefølge som man typisk går gennem et supermarked */
export const aisleOrder: Aisle[] = [
  'frugt-groent',
  'broed',
  'koed-fisk',
  'mejeri',
  'kolonial',
  'krydderier',
  'frost',
  'drikke',
  'husholdning',
  'andet',
]

// Særtilfælde der ellers ville ramme et forkert nøgleord (fx "peber" i peberfrugt)
const overrides: [Aisle, string[]][] = [
  ['husholdning', ['tandpasta', 'tandbørste', 'shampoo', 'hårbalsam', 'sæbe', 'deodorant', 'bleer', 'vatpinde', 'barberblade']],
  ['frugt-groent', ['peberfrugt', 'peberrod', 'sukkerært', 'sneært']],
  ['kolonial', ['laksapasta', 'kikærter', 'flåede tomater', 'tomatpuré', 'hakkede tomater', 'soltørrede', 'ægnudler', 'kokosmælk', 'karrypasta', 'kidneybønner', 'sorte bønner', 'majs (dåse)']],
  ['krydderier', ['chiliflager', 'chilipulver', 'bouillon']],
]

const keywords: [Aisle, string[]][] = [
  ...overrides,
  ['krydderier', ['salt', 'peber', 'muskat', 'olie', 'eddike', 'karry', 'paprika', 'spidskommen', 'kanel', 'oregano', 'timian', 'bouillon', 'chiliflager', 'garam masala', 'gurkemeje', 'soja', 'fiskesauce', 'sriracha', 'laurbær']],
  ['frost', ['frost', 'frosne', ' is ', 'ærter']],
  ['koed-fisk', ['rødspætte', 'hakket', 'kylling', 'oksekød', 'svinekød', 'svine', 'okse', 'lamme', 'kalveskank', 'kalvekød', 'inderlår', 'tyndsteg', 'entrecote', 'flanksteak', 'roastbeef', 'andebryst', 'andelår', ' sej', 'rogn', 'muslinger', 'bacon', 'pølse', 'laks', 'torsk', 'fisk', 'rejer', 'skinke', 'kalkun', 'lam', 'mørbrad', 'kotelet', 'tun', 'chorizo', 'flæsk', 'medister', 'hamburgerryg']],
  ['mejeri', ['mælk', 'fløde', 'smør', 'ost', 'yoghurt', 'skyr', 'æg', 'creme fraiche', 'cremefraiche', 'parmesan', 'mozzarella', 'feta', 'kokosmælk', 'mascarpone', 'ricotta']],
  ['broed', ['flute', 'brød', 'boller', 'tortilla', 'pita', 'naan', 'rugbrød', 'burgerboller', 'wraps']],
  ['frugt-groent', ['rabarber', 'asparges', 'radise', 'brændenælde', 'løg', 'hvidløg', 'gulerod', 'gulerødder', 'kartof', 'tomat', 'agurk', 'salat', 'peberfrugt', 'squash', 'aubergine', 'broccoli', 'blomkål', 'spinat', 'citron', 'lime', 'æble', 'banan', 'avocado', 'ingefær', 'chili', 'koriander', 'persille', 'basilikum', 'porre', 'champignon', 'svampe', 'selleri', 'kål', 'majs', 'forårsløg', 'bønnespirer', 'mynte', 'dild', 'purløg', 'rødbede', 'pastinak', 'sød kartoffel', 'bladselleri', 'ærter', 'jordskok', 'salvie', 'persillerod', 'appelsin']],
  ['kolonial', ['farin', 'filodej', 'pasta', 'spaghetti', 'ris', 'mel', 'sukker', 'linser', 'bønner', 'kikærter', 'flåede', 'tomatpuré', 'passata', 'nudler', 'havregryn', 'honning', 'sennep', 'ketchup', 'mayonnaise', 'pesto', 'couscous', 'bulgur', 'quinoa', 'nødder', 'mandler', 'tacokrydderi', 'salsa', 'kapers', 'oliven', 'lasagneplader', 'rasp', 'perlebyg', 'kerner']],
  ['drikke', ['vin', 'øl', 'juice', 'sodavand', 'vand', 'kaffe']],
  ['husholdning', ['folie', 'bagepapir', 'opvask', 'køkkenrulle', 'poser', 'toiletpapir', 'opvasketabs', 'vaskemiddel', 'skraldeposer']],
]

export const guessAisle = (name: string): Aisle => {
  const n = ` ${name.toLowerCase()} `
  for (const [aisle, words] of keywords) if (words.some((w) => n.includes(w))) return aisle
  return 'andet'
}

// Normalisering af enheder så "500 g" + "1 kg" lægges sammen
const unitMap: Record<string, { base: string; factor: number }> = {
  g: { base: 'g', factor: 1 },
  gram: { base: 'g', factor: 1 },
  kg: { base: 'g', factor: 1000 },
  ml: { base: 'ml', factor: 1 },
  cl: { base: 'ml', factor: 10 },
  dl: { base: 'ml', factor: 100 },
  l: { base: 'ml', factor: 1000 },
  liter: { base: 'ml', factor: 1000 },
}

const normalize = (amount: number | undefined, unit: string | undefined) => {
  const u = (unit ?? '').trim().toLowerCase()
  const m = unitMap[u]
  if (m && amount != null) return { amount: amount * m.factor, unit: m.base }
  return { amount, unit: u }
}

const prettify = (amount: number | undefined, unit: string) => {
  if (amount == null) return { amount, unit }
  if (unit === 'g' && amount >= 1000) return { amount: amount / 1000, unit: 'kg' }
  if (unit === 'ml' && amount >= 1000) return { amount: amount / 1000, unit: 'l' }
  if (unit === 'ml' && amount >= 100) return { amount: amount / 100, unit: 'dl' }
  return { amount, unit }
}

/**
 * Pæne tal i køkkenet: 98 g → 100 g, 1,3 citron → 1,5, 1,95 fed → 2, 0,98 l → 1 l.
 * Gram og ml til nærmeste 5 (10 over 100, 50 over 1000), stk. og skefulde til hele eller halve.
 */
export const niceAmount = (amount: number, unit?: string) => {
  if (amount <= 0) return amount
  const u = (unit ?? '').toLowerCase()
  const step = (n: number, s: number) => Math.max(s, Math.round(n / s) * s)
  if (u === 'g' || u === 'ml') return amount < 10 ? step(amount, 1) : amount < 100 ? step(amount, 5) : amount < 1000 ? step(amount, 10) : step(amount, 50)
  if (u === 'kg' || u === 'l') return step(amount, 0.1)
  if (u === 'dl') return step(amount, 0.5)
  if (u === 'knivspids' || u === 'knivspidser') return step(amount, 1)
  if ((u === 'tsk' || u === 'spsk') && amount < 1) return step(amount, 0.25)
  return amount >= 5 ? Math.round(amount) : step(amount, 0.5)
}

export const formatAmount = (amount?: number, unit?: string) => {
  if (amount == null || Number.isNaN(amount)) return unit ?? ''
  const rounded = niceAmount(amount, unit)
  const s = rounded.toLocaleString('da-DK', { maximumFractionDigits: 2 })
  return unit ? `${s} ${unit}` : s
}

export const scaleIngredient = (ing: Ingredient, factor: number): Ingredient => ({
  ...ing,
  amount: ing.amount != null ? ing.amount * factor : undefined,
})

// ---------- Rene navne til indkøbslisten ----------
const MEASURE = /^(kvist|kviste|kvister|stilk|stilke|blad|blade|cm|skive|skiver|ark|terning|terninger|knivspids|knivspidser|håndfuld|drys|skvæt|stk\.?)\s+/i
const LEADING = /^(frisk|friske|friskt|tørret|tørrede|stødt|stødte|hel|hele)\s+(?=\S)/i
const HERB_SUFFIX = /^(persille|basilikum|koriander|mynte|salvie|estragon|dild|timian|rosmarin|oregano)(blade?|kviste?|stilke?)$/i
const SPOON = new Set(['tsk', 'spsk', 'knivspids', 'knivspidser'])

/**
 * Gør et opskriftsnavn til et varenavn: "kvist bredbladet persille, frisk" → "bredbladet persille",
 * "sort peber, stødt" → "sort peber", "basilikumblade" → "basilikum".
 * measured = navnet startede med en mængde (kvist, cm, blade …), så tallet giver ikke mening at købe.
 */
export function shopName(raw: string): { name: string; measured: boolean; spice: boolean } {
  let n = raw.trim()
  const spice = /,\s*(stødt|stødte|tørret|tørrede|knust|knuste)\b/i.test(n)
  n = n.replace(/\s*\([^)]*\)/g, '').split(',')[0].trim()
  let measured = false
  if (MEASURE.test(n)) {
    n = n.replace(MEASURE, '')
    measured = true
  }
  if (!/^tørrede? (tomater|abrikoser|frugt|bønner)/i.test(n)) n = n.replace(LEADING, '')
  const herb = n.match(HERB_SUFFIX)
  if (herb) {
    n = herb[1]
    measured = true
  }
  return { name: n.toLowerCase() || raw.trim().toLowerCase(), measured, spice }
}

/** Skabsvarer de fleste altid har hjemme. Kan rettes under Basisvarer */
export const DEFAULT_PANTRY = [
  'salt', 'havsalt', 'flagesalt', 'peber', 'olie', 'olivenolie', 'jomfruolivenolie', 'sukker', 'mel', 'hvedemel', 'eddike', 'bagepulver', 'natron',
  'laurbær', 'laurbærblade', 'laurbærblad', 'kanel', 'paprika', 'spidskommen', 'oregano', 'karry', 'gurkemeje', 'muskat', 'muskatnød',
  'chiliflager', 'cayennepeber', 'garam masala', 'vand', 'isterninger',
]

/** Har husstanden altid varen hjemme? "sort peber" og "vegetabilsk olie" passer på "peber" og "olie" */
export const inPantry = (name: string, pantry: string[]) => {
  const n = name.toLowerCase().trim()
  return pantry.some((p) => {
    const q = p.toLowerCase().trim()
    return q && (n === q || n.endsWith(' ' + q))
  })
}

/** Væsker købes i ml/dl/l: "100 g hvidvin" bliver til "1 dl hvidvin" (olie vejer ca. 0,92 g pr. ml) */
const LIQUID_WORDS = /(^|\s)(\S*vin|\S*mælk|\S*fløde|bouillon|vand|juice|\S*saft|sherry|øl|\S*eddike|\S*olie|\S*sauce|\S*yoghurt|creme fraiche|skyr|kefir)(\s|$)/i
export const liquidToMl = (ing: Ingredient): Ingredient => {
  if ((ing.unit !== 'g' && ing.unit !== 'kg') || ing.amount == null || !LIQUID_WORDS.test(ing.name)) return ing
  // Ost, smør og kød er ikke væsker, selvom navnet indeholder fx "mælk"
  if (/ost|smør|chokolade|pulver|kød|bønner|nudler|kokosolie/i.test(ing.name)) return ing
  const g = ing.amount * (ing.unit === 'kg' ? 1000 : 1)
  const ml = g / (/olie/i.test(ing.name) ? 0.92 : 1)
  return { ...ing, amount: Math.max(5, Math.round(ml / 5) * 5), unit: 'ml' }
}

/** Saml ingredienser fra madplanen i et datointerval til indkøbslinjer */
export const buildPlanItems = (
  plan: MealPlan,
  recipes: Recipe[],
  dateKeys: string[],
  pantry: string[] = DEFAULT_PANTRY,
  skipped?: Set<string>,
): ShoppingItem[] => {
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const acc = new Map<string, { name: string; amount?: number; unit: string; hasAmount: boolean }>()

  for (const key of dateKeys) {
    const meal = plan[key]
    const recipe = meal?.recipeId ? byId.get(meal.recipeId) : undefined
    if (!recipe) continue
    // Ekstra til en ret dagen efter, der bygger på resterne: mere af én vare, eller flere portioner af hele retten
    const extra = new Map<number, number>()
    let more = 0
    for (const x of leftoverExtras(key, plan, byId)) {
      if (x.index < 0) more += x.servings
      else extra.set(x.index, (extra.get(x.index) ?? 0) + x.amount)
    }
    const factor = ((meal!.servings || recipe.servings) + more) / (recipe.servings || 1)
    for (const [idx, ing] of recipe.ingredients.entries()) {
      if (!ing.name.trim() || !needsBuying(ing, key, plan, byId)) continue
      const clean = shopName(ing.name)
      const name = clean.name
      if (inPantry(name, pantry) || (clean.spice && SPOON.has((ing.unit ?? '').toLowerCase()))) {
        skipped?.add(name)
        continue
      }
      const scaled = scaleIngredient(liquidToMl(ing), factor)
      if (extra.has(idx) && scaled.amount != null) scaled.amount += extra.get(idx)!
      // En kvist, en skefuld eller "3 cm" køber man ikke: vis kun varen
      const plain = clean.measured || SPOON.has((scaled.unit ?? '').toLowerCase())
      const n = plain ? { amount: undefined, unit: '' } : normalize(scaled.amount, scaled.unit)
      const k = `${name}|${n.unit}`.replace(/(dåse|pose|pakke|bakke|bundt|glas)(r|er)?$/, '$1').replace(/\|stk\.?$/, '|')
      const prev = acc.get(k)
      if (prev) {
        if (n.amount != null) {
          prev.amount = (prev.amount ?? 0) + n.amount
          prev.hasAmount = true
        }
      } else {
        acc.set(k, { name, amount: n.amount, unit: k.slice(k.indexOf('|') + 1), hasAmount: n.amount != null })
      }
    }
  }
  // Samme vare i forskellige enheder (fx "2 løg" og "75 g løg"): læg dem sammen til én linje
  const toG: Record<string, number> = { g: 1, kg: 1000 }
  const toMl: Record<string, number> = { ml: 1, dl: 100, l: 1000 }
  const PIECE = new Set(['', 'stk', 'fed', 'bundt', 'dåse'])
  // Mejerivarer o.l. vejer ca. 1 g pr. ml
  const LIQUID = /mælk|yoghurt|fløde|creme fraiche|skyr|kefir|kærnemælk|bouillon|vand|juice|saft|vin\b/
  // Typisk vægt pr. stk for varer, som næringsberegningen ikke har
  const EXTRA_PW: [string, number][] = [['kartof', 100], ['lime', 70], ['citron', 100], ['ingefær', 50]]
  const byName = new Map<string, string[]>()
  for (const [k, v] of acc) if (v.hasAmount) byName.set(v.name, [...(byName.get(v.name) ?? []), k])
  for (const [name, keys] of byName) {
    if (keys.length < 2) continue
    const entries = keys.map((k) => ({ k, v: acc.get(k)! }))
    const piece = entries.find((e) => PIECE.has(e.v.unit))
    const pw = pieceWeightOf(name) ?? EXTRA_PW.find(([w]) => name.includes(w))?.[1]
    const liquid = LIQUID.test(name)
    if (piece) {
      const per = piece.v.unit === 'bundt' ? 50 : piece.v.unit === 'fed' ? 5 : piece.v.unit === 'dåse' ? 400 : pw
      for (const e of entries) {
        if (e === piece || !acc.has(e.k)) continue
        // Et bæger creme fraiche o.l. er ca. 2 dl
        const g = toG[e.v.unit] != null ? (e.v.amount ?? 0) * toG[e.v.unit] : liquid && toMl[e.v.unit] != null ? (e.v.amount ?? 0) * toMl[e.v.unit] : undefined
        const perHere = liquid && toMl[e.v.unit] != null && !piece.v.unit ? 200 : per
        if (perHere && g != null) {
          // Gram om til stk/fed/bundt ud fra en typisk vægt
          piece.v.amount = (piece.v.amount ?? 0) + g / perHere
          acc.delete(e.k)
        }
      }
    }
    // Gram og kilo, ml/dl/l: saml i den mindste enhed. Væsker i gram regnes om til ml
    for (const [table, unit] of [[toG, 'g'], [toMl, 'ml']] as const) {
      const fits = (u: string) => table[u] != null || (unit === 'ml' && liquid && toG[u] != null)
      const same = entries.filter((e) => acc.has(e.k) && fits(e.v.unit))
      if (same.length < 2) continue
      const total = same.reduce((sum, e) => sum + (e.v.amount ?? 0) * (table[e.v.unit] ?? toG[e.v.unit]), 0)
      same.forEach((e) => acc.delete(e.k))
      const n = normalize(total, unit)
      acc.set(`${name}|${n.unit}`, { name, amount: n.amount, unit: n.unit, hasAmount: true })
    }
  }
  // Samme vare med og uden mængde: behold kun den med mængde
  for (const [k, v] of acc) {
    if (v.hasAmount || v.unit) continue
    if ([...acc.values()].some((o) => o !== v && o.name === v.name)) acc.delete(k)
  }

  return [...acc.values()].map((v) => {
    const p = v.hasAmount ? buyable(v.amount, v.unit) : prettify(undefined, v.unit)
    return {
      id: uid(),
      name: v.name,
      amount: p.amount,
      unit: p.unit || undefined,
      aisle: guessAisle(v.name),
      checked: false,
      source: 'plan' as const,
    }
  })
}

/** Fortolk en fritekst-linje som "500 g hakket oksekød" eller "2 løg" */
export const parseIngredientLine = (line: string): Ingredient => {
  const t = line.trim()
  const m = t.match(/^(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)\s*([a-zA-ZæøåÆØÅ.]+)?\s+(.*)$/)
  if (!m) return { name: t }
  let amount: number
  if (m[1].includes('/')) {
    const [a, b] = m[1].split('/').map((x) => parseFloat(x.replace(',', '.')))
    amount = a / b
  } else amount = parseFloat(m[1].replace(',', '.'))
  const knownUnits = ['g', 'kg', 'ml', 'cl', 'dl', 'l', 'liter', 'gram', 'stk', 'stk.', 'tsk', 'tsk.', 'spsk', 'spsk.', 'fed', 'dåse', 'dåser', 'pakke', 'pk', 'bundt', 'knivspids', 'håndfuld', 'skiver', 'skive', 'glas', 'pose', 'bakke', 'flaske', 'flasker', 'tube', 'rulle', 'ruller', 'net', 'bæger', 'æske', 'pakker']
  const maybeUnit = m[2]?.toLowerCase()
  if (maybeUnit && knownUnits.includes(maybeUnit)) return { amount, unit: maybeUnit.replace(/\.$/, ''), name: m[3] }
  return { amount, name: [m[2], m[3]].filter(Boolean).join(' ') }
}

export const ingredientToLine = (i: Ingredient) =>
  [i.amount != null ? (Math.round(i.amount * 100) / 100).toLocaleString('da-DK', { maximumFractionDigits: 2 }) : '', i.unit ?? '', i.name].filter(Boolean).join(' ')

/** Mængde til indkøbslisten: rundet op til noget man kan købe og altid med enhed, fx "2 stk." */
export const formatBuyAmount = (amount?: number, unit?: string, name?: string) => {
  const pack = name ? packFor(name, amount, unit) : undefined
  if (pack) return pack.buy
  const b = buyable(amount, unit)
  return formatAmount(b.amount, b.unit)
}
