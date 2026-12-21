import type { Aisle, Ingredient, MealPlan, Recipe, ShoppingItem } from '../types'
import { uid } from './id'
import { buyable } from './buyable'
import { needsBuying } from './leftovers'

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
  ['frugt-groent', ['peberfrugt', 'peberrod']],
  ['kolonial', ['kikærter', 'flåede tomater', 'tomatpuré', 'hakkede tomater', 'soltørrede', 'ægnudler', 'kokosmælk', 'karrypasta', 'kidneybønner', 'sorte bønner', 'majs (dåse)']],
  ['krydderier', ['chiliflager', 'chilipulver', 'bouillon']],
]

const keywords: [Aisle, string[]][] = [
  ...overrides,
  ['krydderier', ['salt', 'peber', 'olie', 'eddike', 'karry', 'paprika', 'spidskommen', 'kanel', 'oregano', 'timian', 'bouillon', 'chiliflager', 'garam masala', 'gurkemeje', 'soja', 'fiskesauce', 'sriracha', 'laurbær']],
  ['frost', ['frost', 'frosne', ' is ', 'ærter']],
  ['koed-fisk', ['hakket', 'kylling', 'oksekød', 'svinekød', 'bacon', 'pølse', 'laks', 'torsk', 'fisk', 'rejer', 'skinke', 'kalkun', 'lam', 'mørbrad', 'kotelet', 'tun', 'chorizo', 'flæsk', 'medister', 'hamburgerryg']],
  ['mejeri', ['mælk', 'fløde', 'smør', 'ost', 'yoghurt', 'skyr', 'æg', 'creme fraiche', 'cremefraiche', 'parmesan', 'mozzarella', 'feta', 'kokosmælk', 'mascarpone', 'ricotta']],
  ['broed', ['brød', 'boller', 'tortilla', 'pita', 'naan', 'rugbrød', 'burgerboller', 'wraps']],
  ['frugt-groent', ['løg', 'hvidløg', 'gulerod', 'gulerødder', 'kartof', 'tomat', 'agurk', 'salat', 'peberfrugt', 'squash', 'aubergine', 'broccoli', 'blomkål', 'spinat', 'citron', 'lime', 'æble', 'banan', 'avocado', 'ingefær', 'chili', 'koriander', 'persille', 'basilikum', 'porre', 'champignon', 'svampe', 'selleri', 'kål', 'majs', 'forårsløg', 'bønnespirer', 'mynte', 'dild', 'purløg', 'rødbede', 'pastinak', 'sød kartoffel', 'bladselleri', 'ærter']],
  ['kolonial', ['pasta', 'spaghetti', 'ris', 'mel', 'sukker', 'linser', 'bønner', 'kikærter', 'flåede', 'tomatpuré', 'passata', 'nudler', 'havregryn', 'honning', 'sennep', 'ketchup', 'mayonnaise', 'pesto', 'couscous', 'bulgur', 'quinoa', 'nødder', 'mandler', 'tacokrydderi', 'salsa', 'kapers', 'oliven', 'lasagneplader', 'rasp']],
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

export const formatAmount = (amount?: number, unit?: string) => {
  if (amount == null || Number.isNaN(amount)) return unit ?? ''
  const rounded = amount >= 10 ? Math.round(amount) : Math.round(amount * 100) / 100
  const s = rounded.toLocaleString('da-DK', { maximumFractionDigits: 2 })
  return unit ? `${s} ${unit}` : s
}

export const scaleIngredient = (ing: Ingredient, factor: number): Ingredient => ({
  ...ing,
  amount: ing.amount != null ? ing.amount * factor : undefined,
})

/** Saml ingredienser fra madplanen i et datointerval til indkøbslinjer */
export const buildPlanItems = (
  plan: MealPlan,
  recipes: Recipe[],
  dateKeys: string[],
): ShoppingItem[] => {
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const acc = new Map<string, { name: string; amount?: number; unit: string; hasAmount: boolean }>()

  for (const key of dateKeys) {
    const meal = plan[key]
    const recipe = meal?.recipeId ? byId.get(meal.recipeId) : undefined
    if (!recipe) continue
    const factor = (meal!.servings || recipe.servings) / (recipe.servings || 1)
    for (const ing of recipe.ingredients) {
      const name = ing.name.trim()
      if (!name || !needsBuying(ing, key, plan, byId)) continue
      const scaled = scaleIngredient(ing, factor)
      const n = normalize(scaled.amount, scaled.unit)
      const k = `${name.toLowerCase()}|${n.unit}`
      const prev = acc.get(k)
      if (prev) {
        if (n.amount != null) {
          prev.amount = (prev.amount ?? 0) + n.amount
          prev.hasAmount = true
        }
      } else {
        acc.set(k, { name, amount: n.amount, unit: n.unit, hasAmount: n.amount != null })
      }
    }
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
  const knownUnits = ['g', 'kg', 'ml', 'cl', 'dl', 'l', 'liter', 'gram', 'stk', 'stk.', 'tsk', 'tsk.', 'spsk', 'spsk.', 'fed', 'dåse', 'dåser', 'pakke', 'pk', 'bundt', 'knivspids', 'håndfuld', 'skiver', 'skive', 'glas', 'pose', 'bakke']
  const maybeUnit = m[2]?.toLowerCase()
  if (maybeUnit && knownUnits.includes(maybeUnit)) return { amount, unit: maybeUnit.replace(/\.$/, ''), name: m[3] }
  return { amount, name: [m[2], m[3]].filter(Boolean).join(' ') }
}

export const ingredientToLine = (i: Ingredient) =>
  [i.amount != null ? formatAmount(i.amount) : '', i.unit ?? '', i.name].filter(Boolean).join(' ')

/** Mængde til indkøbslisten: rundet op til noget man kan købe og altid med enhed, fx "2 stk." */
export const formatBuyAmount = (amount?: number, unit?: string) => {
  const b = buyable(amount, unit)
  return formatAmount(b.amount, b.unit)
}
