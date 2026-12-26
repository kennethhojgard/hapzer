import { guessAisle } from './ingredients'
import type { Ingredient, MealPlan, Recipe } from '../types'
import { addDays, fromKey, toKey } from './dates'
import { priceKeys } from './prices'

/**
 * Rester-retter, dvs. retter med "rester" i navnet (fx "Pasta med mørbradgryde-rester").
 * De giver kun mening dagen efter grundretten, så de står i madplanen, men vises ikke
 * under Opskrifter og foreslås ikke af sig selv.
 */
/**
 * Rester gemmes kun til dagen efter (Kenneth): tilberedt kød må ikke stå længe
 * eller varmes op mere end én gang.
 */
export const LEFTOVER_DAYS = 1

export const isLeftoverDish = (r: Recipe) => /rester/i.test(r.title)

/**
 * Gør en linje som "rester af kylling (ca. 300 g)" eller
 * "rester af köfte eller 300 g hakket oksekød" til en ingrediens, der kan
 * prissættes og købes, hvis der ikke er rester.
 */
export function leftoverIngredient(line: string, parse: (l: string) => Ingredient): Ingredient {
  const body = line.replace(/^rester\s+(af\s+)?/i, '').trim()
  const [what, alt] = body.split(/\s+eller\s+/i)
  const instead = body.match(/\(i stedet for (?:frisk\s+)?([^)]+)\)/i)?.[1]
  const grams = Number(body.match(/ca\.\s*(\d+)\s*g/i)?.[1] ?? 400)
  const label = what.replace(/\s*\([^)]*\)/g, '').trim()
  const raw = /\(rå( fars)?\)/i.test(what) ? { leftoverRaw: true } : {}
  if (alt && /\d/.test(alt)) return { ...parse(alt), leftover: label, ...raw }
  return { name: instead ? instead.trim() : label, amount: grams, unit: 'g', leftover: label, ...raw }
}

/** Fried rice og stegte ris er bedst med kolde ris fra dagen før: "kogte ris" bliver en rest af ris */
const FRIED_RICE = /fried rice|stegte? ris|nasi goreng|kimchi-?ris/i
export function withRiceLeftover(title: string, ings: Ingredient[]): Ingredient[] {
  if (!FRIED_RICE.test(title)) return ings
  return ings.map((i) => (!i.leftover && /^kogte ris\b/i.test(i.name) ? { ...i, name: 'kogte ris', leftover: 'ris' } : i))
}
/** Kog ris i en ret dagen før (ikke de kogte ris i en anden fried rice) */
const cooksRice = (base: Recipe) => !FRIED_RICE.test(base.title) && base.ingredients.some((i) => !i.leftover && /^(ris|jasminris|basmatiris|brune ris|sushiris)$/i.test(i.name.trim()))

const STOP = new Set(['rester', 'eller', 'med', 'og', 'ris', 'fyld', 'sauce', 'den', 'det', 'til', 'fra', 'hel', 'evt'])
const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[^a-zæøåäöüé]+/)
    .filter((w) => w.length >= 3 && !STOP.has(w))

/**
 * Er der lavet en ret dagene før, som resterne kan komme fra? Fx "kylling"
 * dækkes af "Hel kylling med kartofler" i går.
 */
export function leftoverCovered(ing: Ingredient, dateKey: string, plan: MealPlan, byId: Map<string, Recipe>, days = LEFTOVER_DAYS): boolean {
  return leftoverSource(ing, dateKey, plan, byId, days) != null
}

/** Kan retten give rester til ingrediensen? Fx "Hel kylling med rodfrugter" giver rester af kylling */
export function coversLeftover(base: Recipe, ing: Ingredient): boolean {
  if (!ing.leftover || isLeftoverDish(base)) return false
  if (ing.leftover === 'ris') return cooksRice(base)
  // Det før "og" er hovedsagen: "gullasch og kartoffelmos" kommer fra en gullasch.
  // Alle ordene skal passe, så "pulled pork" ikke dækkes af "pulled chicken"
  const want = words(ing.leftover.split(/\s+og\s+/i)[0])
  if (!want.length) return false
  const have = words(base.title)
  // En ret, der selv laves af resterne (tarteletter med hamburgerryg), giver ikke nye rester af det samme
  if (base.ingredients.some((i) => i.leftover && words(i.leftover).some((w) => want.includes(w)))) return false
  // Kun lidt kød i retten (fx 300 g hamburgerryg i en suppe) giver ingen rester
  const main = base.ingredients.find((i) => !i.leftover && want.every((w) => i.name.toLowerCase().includes(w)))
  if (main?.amount != null && guessAisle(main.name) === 'koed-fisk' && ((main.unit === 'g' && main.amount < 350) || (main.unit === 'kg' && main.amount < 0.35))) return false
  return want.every((w) => have.some((t) => t.startsWith(w) || (t.length >= 6 && w.startsWith(t.slice(0, -1)))))
}

/** Datoen for den nærmeste ret dagene før, som resterne kan komme fra */
export function leftoverSource(ing: Ingredient, dateKey: string, plan: MealPlan, byId: Map<string, Recipe>, days = LEFTOVER_DAYS): string | undefined {
  if (!ing.leftover) return undefined
  for (let i = 1; i <= days; i++) {
    const k = toKey(addDays(fromKey(dateKey), -i))
    const m = plan[k]
    const r = m?.recipeId ? byId.get(m.recipeId) : undefined
    if (r && coversLeftover(r, ing)) return k
  }
  return undefined
}

/**
 * Kun det af resten, som dagens ret faktisk har. "and og ris" fra en and med brunede
 * kartofler bliver til "and", for der er ingen ris at gemme
 */
function fromBase(base: Recipe, label: string): string {
  const parts = label.split(/\s+og\s+|,\s*/i).map((p) => p.trim()).filter(Boolean)
  if (parts.length < 2) return label
  const text = `${base.title} ${base.ingredients.map((i) => i.name).join(' ')}`.toLowerCase()
  const has = (part: string) => {
    const ws = part.toLowerCase().split(/[^a-zæøåäöüé]+/).filter((w) => w.length >= 2)
    return ws.length > 0 && ws.every((w) => new RegExp(`(^|[^a-zæøå])${w}`).test(text))
  }
  const kept = parts.filter((p, i) => i === 0 || has(p))
  return kept.length > 1 ? `${kept.slice(0, -1).join(', ')} og ${kept[kept.length - 1]}` : kept[0]
}

export interface LeftoverTip {
  /** Hvad der skal gemmes, fx "ca. 300 g kylling" */
  what: string
  /** Dagen resterne skal bruges */
  key: string
  recipe: Recipe
}

/**
 * Hvad skal gemmes fra dagens ret til de kommende dage? Fx "Gem ca. 300 g
 * kylling til torsdag (Albansk suppe)".
 */
export function leftoverTips(dateKey: string, plan: MealPlan, byId: Map<string, Recipe>, days = LEFTOVER_DAYS): LeftoverTip[] {
  const out: LeftoverTip[] = []
  const todayId = plan[dateKey]?.recipeId
  const base = todayId ? byId.get(todayId) : undefined
  for (let i = 1; i <= days; i++) {
    const k = toKey(addDays(fromKey(dateKey), i))
    const m = plan[k]
    const r = m?.recipeId ? byId.get(m.recipeId) : undefined
    if (!r) continue
    for (const ing of r.ingredients) {
      if (!ing.leftover || leftoverSource(ing, k, plan, byId, days) !== dateKey) continue
      const factor = (m!.servings || r.servings) / (r.servings || 1)
      const amt = ing.amount != null ? ing.amount * factor : undefined
      const label = base ? fromBase(base, ing.leftover) : ing.leftover
      const g = ing.unit === 'g' && amt != null ? `ca. ${Math.max(50, Math.round(amt / 50) * 50)} g ` : ''
      // Rå fars gemmes, før retten formes og steges (arayes steger kødet inde i brødet)
      const what = ing.leftover === 'ris' ? `${g}kogte ris ekstra (kolde ris er bedst til fried rice),` : ing.leftoverRaw ? `${g}af den rå ${label}fars, før du former og steger,` : `${g}${label}`
      out.push({ what, key: k, recipe: r })
    }
  }
  return out
}

/** Ekstra til resterne. Enten mere af én ingrediens (index/amount, i ingrediensens enhed) eller ekstra portioner af hele retten */
export interface LeftoverExtra {
  index: number
  amount: number
  unit: string
  /** Hele retten laves større (fx 400 g butter chicken til nachos dagen efter) */
  servings: number
  /** Dagen resterne bruges, og retten */
  key: string
  recipe: Recipe
}

const WEIGHT: Record<string, number> = { g: 1, kg: 1000, ml: 1, dl: 100, l: 1000 }

/**
 * Når en ret dagen efter bygger på resterne, skal grundretten laves stor nok (Kenneth 27/12).
 * Kun i madplanen: opskriften selv ændres ikke. Kogt kød vejer ca. 25 % mindre end råt, kogte ris ca. 2,5 gange
 * mere end rå. Er der allerede rigeligt (en stor steg), lægges der ikke noget til
 */
export function leftoverExtras(dateKey: string, plan: MealPlan, byId: Map<string, Recipe>, days = LEFTOVER_DAYS): LeftoverExtra[] {
  const meal = plan[dateKey]
  const base = meal?.recipeId ? byId.get(meal.recipeId) : undefined
  if (!base) return []
  const baseServ = meal!.servings || base.servings || 1
  const scale = baseServ / (base.servings || 1)
  const isG = (bi: Ingredient) => bi.unit === 'g' || bi.unit === 'kg'
  const gramsOf = (bi: Ingredient) => (bi.amount ?? 0) * (WEIGHT[bi.unit ?? ''] ?? 0)
  const out: LeftoverExtra[] = []
  for (let i = 1; i <= days; i++) {
    const k = toKey(addDays(fromKey(dateKey), i))
    const m = plan[k]
    const r = m?.recipeId ? byId.get(m.recipeId) : undefined
    if (!r) continue
    for (const ing of r.ingredients) {
      if (!ing.leftover || leftoverSource(ing, k, plan, byId, days) !== dateKey) continue
      if (ing.amount == null || !isG(ing)) continue
      const grams = ing.amount * (ing.unit === 'kg' ? 1000 : 1) * ((m!.servings || r.servings) / (r.servings || 1))
      // En hel ret som rest (butter chicken, chili con carne): lav flere portioner af hele retten
      if (ing.leftover !== 'ris' && !ing.leftoverRaw && !buyableLeftover(ing)) {
        const perServing = base.ingredients.filter((bi) => !bi.leftover).reduce((s, bi) => s + gramsOf(bi), 0) / (base.servings || 1)
        if (perServing > 0) out.push({ index: -1, amount: 0, unit: '', servings: Math.round((grams / perServing) * 10) / 10, key: k, recipe: r })
        continue
      }
      let idx = -1
      let raw = grams
      let perPortion = 175
      if (ing.leftover === 'ris') {
        idx = base.ingredients.findIndex((bi) => !bi.leftover && isG(bi) && /(^|[\s-])\S*ris(\s|,|$)/i.test(bi.name) && !/riseddike|risnudl|rispapir/i.test(bi.name))
        raw = grams / 2.5
        perPortion = 75
      } else {
        const want = words(ing.leftover.split(/\s+og\s+/i)[0])
        idx = base.ingredients.findIndex((bi) => !bi.leftover && isG(bi) && want.every((w) => bi.name.toLowerCase().includes(w)))
        // Ellers rettens tungeste kød eller fisk (köftefars → hakket oksekød)
        if (idx < 0) {
          let best = 0
          base.ingredients.forEach((bi, j) => {
            if (bi.leftover || !isG(bi) || guessAisle(bi.name) !== 'koed-fisk') return
            if (gramsOf(bi) > best) (best = gramsOf(bi)), (idx = j)
          })
        }
        raw = ing.leftoverRaw ? grams : grams / 0.75
      }
      if (idx < 0) continue
      const bi = base.ingredients[idx]
      // Det, der allerede er mere end aftensmaden skal bruge, tæller med
      const slack = Math.max(0, gramsOf(bi) * scale - perPortion * baseServ)
      const need = Math.max(0, raw - slack)
      if (need < 50) continue
      const rounded = Math.round(need / 50) * 50
      out.push({ index: idx, amount: bi.unit === 'kg' ? rounded / 1000 : rounded, unit: bi.unit!, servings: 0, key: k, recipe: r })
    }
  }
  return out
}

/**
 * Kan resterne købes som en almindelig vare, hvis de ikke findes? Ja for fx
 * "kylling" eller "300 g hakket oksekød", nej for en hel ret som "tikka masala".
 */
export function buyableLeftover(ing: Ingredient): boolean {
  if (!ing.leftover) return true
  const n = ing.name.toLowerCase().trim()
  if (n !== ing.leftover.toLowerCase().trim()) return true
  return priceKeys().includes(n)
}

/** Skal ingrediensen købes til retten på denne dag? */
export const needsBuying = (ing: Ingredient, dateKey: string, plan: MealPlan, byId: Map<string, Recipe>) =>
  !ing.leftover || (!leftoverCovered(ing, dateKey, plan, byId) && buyableLeftover(ing))

/**
 * Ekstra minutter, hvis resterne skal laves fra bunden i stedet for at blive
 * varmet op. Almindelige råvarer (kylling, laks, hakket oksekød) tager den tid
 * det tager at stege dem. En hel ret (fx tikka masala) tager den tid grundretten
 * tager, hvis vi har den, ellers 45 min.
 */
const QUICK: [RegExp, number][] = [
  [/^(roastbeef|pålæg|grøntsager|hvidkål|berbere|færdige)/, 0],
  [/^(hakket|fars)/, 15],
  [/^(kylling|teriyaki-kylling|laks|fisk|steak|flanksteak|oksekød|svinekam|svinemørbrad|rejer)\b/, 20],
  [/^(en hel and|and|andebryst)\b/, 25],
  [/^frikadeller\b/, 30],
  [/^pastasauce\b/, 15],
  [/^(kogte )?ris$/, 15],
]

const baseTimeCache = new WeakMap<Recipe[], Map<string, number | null>>()

function baseTime(ing: Ingredient, all: Recipe[]): number | null {
  let cache = baseTimeCache.get(all)
  if (!cache) baseTimeCache.set(all, (cache = new Map()))
  const k = ing.leftover!.toLowerCase()
  if (cache.has(k)) return cache.get(k)!
  const times = all
    .filter((b) => !b.ingredients.some((i) => i.leftover) && coversLeftover(b, ing))
    .map((b) => b.timeMinutes)
    .filter((t) => t > 0)
  const t = times.length ? Math.min(...times) : null
  cache.set(k, t)
  return t
}

export function freshExtra(ing: Ingredient, all: Recipe[]): number {
  if (!ing.leftover) return 0
  const label = ing.leftover.toLowerCase().trim()
  const name = ing.name.toLowerCase().trim()
  for (const [re, min] of QUICK) if (re.test(name) || re.test(label)) return min
  return baseTime(ing, all) ?? 45
}

/**
 * Tilberedningstiden for retten. Med rester (fx kylling fra i går) er det tiden
 * i opskriften. Uden rester lægges tiden til, det tager at lave dem fra bunden.
 * covered siger, hvilke rester der er dækket. Uden covered regnes alt fra bunden.
 */
export function cookMinutes(r: Recipe, all: Recipe[], covered?: (ing: Ingredient) => boolean): number {
  let extra = 0
  for (const ing of r.ingredients) {
    if (!ing.leftover || covered?.(ing)) continue
    extra = Math.max(extra, freshExtra(ing, all))
  }
  return r.timeMinutes + extra
}

/** Tiden på en bestemt dag i madplanen: med rester, hvis grundretten er lavet dagene før */
export const cookMinutesOn = (r: Recipe, dateKey: string, plan: MealPlan, byId: Map<string, Recipe>) =>
  cookMinutes(r, [...byId.values()], (ing) => leftoverCovered(ing, dateKey, plan, byId))

/** Et stort stykke (hel kylling, steg, hamburgerryg på 1 kg eller mere), som man sjældent spiser op på én dag */
function bigPiece(base: Recipe, ing: Ingredient): boolean {
  const want = words((ing.leftover ?? '').split(/\s+og\s+/i)[0])
  const main = base.ingredients.find((i) => !i.leftover && want.every((w) => i.name.toLowerCase().includes(w)))
  if (!main) return false
  if (/(^|\s)hel(e)?\s/i.test(main.name)) return true
  const g = main.unit === 'kg' ? (main.amount ?? 0) * 1000 : main.unit === 'g' ? (main.amount ?? 0) : 0
  return g >= 1000
}

const restCache = new WeakMap<Recipe[], Set<string>>()
/**
 * Retter, der hører til et rester-par: grundretter, der giver rester (glaseret hamburgerryg),
 * og retter, der laves af dem (tarteletter med hamburgerryg). Til filteret "Bedst med rester".
 */
export function restIds(all: Recipe[]): Set<string> {
  const hit = restCache.get(all)
  if (hit) return hit
  const out = new Set<string>()
  for (const u of all) {
    const rest = u.ingredients.filter((i) => i.leftover)
    if (!rest.length || isLeftoverDish(u)) continue
    if (rest.some((i) => i.leftover === 'ris')) out.add(u.id)
    for (const b of all) {
      if (b.id === u.id || !rest.some((i) => coversLeftover(b, i) && bigPiece(b, i))) continue
      out.add(u.id)
      out.add(b.id)
    }
  }
  restCache.set(all, out)
  return out
}
