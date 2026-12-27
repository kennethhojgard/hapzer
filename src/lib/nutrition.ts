import type { Ingredient, MealPlan, Recipe } from '../types'
import { healthOf, proteinOf, isRed, isSea } from './planner'

/**
 * Groft overslag over hvor sund ugens aftensmad er, målt mod Fødevarestyrelsens kostråd.
 * Vi har ikke næringsdata for hver vare, så mængderne regnes ud fra ingredienslisten
 * med typiske vægte. Det er et pejlemærke, ikke en præcis beregning.
 */

// Typisk vægt i gram for 1 stk eller 1 pakke
const pieceWeights: [string, number][] = [
  ['hvidløg', 5],
  ['forårsløg', 20],
  ['rødløg', 100],
  ['løg', 100],
  ['gulerod', 80],
  ['gulerødder', 80],
  ['cherrytomat', 15],
  ['tomat', 100],
  ['peberfrugt', 150],
  ['agurk', 350],
  ['broccoli', 400],
  ['blomkål', 600],
  ['squash', 300],
  ['aubergine', 300],
  ['avocado', 150],
  ['porre', 200],
  ['spidskål', 600],
  ['rødkål', 1000],
  ['hvidkål', 1000],
  ['grønkål', 300],
  ['kål', 800],
  ['salat', 200],
  ['spinat', 200],
  ['champignon', 250],
  ['svampe', 250],
  ['selleri', 600],
  ['bladselleri', 300],
  ['pastinak', 150],
  ['rødbede', 150],
  ['sød kartoffel', 300],
  ['æble', 150],
  ['banan', 120],
  ['mango', 300],
  ['ananas', 900],
  ['majs', 250],
  ['ærter', 300],
  ['asparges', 250],
  ['rosenkål', 400],
  ['bønnespirer', 200],
  ['græskar', 1000],
  ['bønner', 240],
  ['linser', 240],
  ['kikærter', 240],
  ['edamame', 250],
]

const notVeg = ['kartof', 'citron', 'lime', 'ingefær', 'chili', 'persille', 'koriander', 'basilikum', 'mynte', 'dild', 'purløg', 'timian', 'rosmarin', 'pulver', 'flager', 'pasta', 'puré', 'sauce', 'ketchup', 'chips', 'eddike', 'kerner', 'salatost', 'stivelse', 'tortilla', 'juice']
const legumes = ['bønner', 'linser', 'kikærter', 'edamame', 'hummus', 'falafel', 'gule ærter', 'splitærter']
const notLegume = ['bønnespirer', 'grønne bønner', 'haricots']
const wholegrain = ['rugbrød', 'fuldkorn', 'brune ris', 'havregryn', 'bulgur', 'quinoa', 'perlebyg', 'byg', 'grahams', 'speltkerner']
const vegWords = pieceWeights.map(([w]) => w).concat(['tomater', 'grøntsager', 'rodfrugter', 'flåede', 'passata', 'hakkede tomater', 'frugt', 'bær'])

export const gramsOf = (ing: Ingredient, pieceWeight: number): number => {
  const u = (ing.unit ?? '').toLowerCase()
  const a = ing.amount ?? 1
  if (u === 'g' || u === 'gram') return a
  if (u === 'kg') return a * 1000
  if (u === 'dl') return a * 100
  if (u === 'l' || u === 'liter') return a * 1000
  if (u === 'ml') return a
  if (u === 'spsk') return a * 15
  if (u === 'tsk' || u === 'fed') return a * 5
  if (u === 'håndfuld') return a * 30
  if (u === 'skive' || u === 'skiver') return a * 30
  const n = ing.name.toLowerCase()
  if (!u && /^(skive|skiver)\b/.test(n)) return a * 30
  if (!u && /^ark\b/.test(n)) return a * 15
  if (!u && /^(kvist|kviste|blad|blade)\b|blade?\b/.test(n)) return a * 1
  if (!u && /^cm\b/.test(n)) return a * 5
  if (!u && /^(stilk|stilke)\b/.test(n)) return a * 40
  if (u === 'bundt') return Math.min(pieceWeight, 100) * a
  // Små dåser (ansjoser 50 g) vejer det, varen gør. Ellers en almindelig dåse eller glas
  if ((u === 'dåse' || u === 'dåser') && pieceWeight < 100) return a * pieceWeight
  if (['dåse', 'dåser', 'glas'].includes(u)) return a * 250
  if (['pose', 'pakke', 'pk', 'bakke'].includes(u)) return a * Math.max(200, Math.min(pieceWeight, 400))
  return a * pieceWeight
}

/** Typisk vægt i gram for 1 stk af varen, hvis den kendes (fx løg 100 g) */
export const pieceWeightOf = (name: string): number | undefined => pieceWeights.find(([w]) => name.toLowerCase().includes(w))?.[1]

/** Omtrentlig vægt i gram af en ingredienslinje, fx "2 løg" = 200 g */
export const ingredientGrams = (ing: Ingredient): number => {
  const n = ing.name.toLowerCase()
  const pw = pieceWeights.find(([w]) => n.includes(w))
  return gramsOf(ing, pw?.[1] ?? 100)
}

export interface DishNutrition {
  /** Gram frugt og grønt pr. person (uden kartofler) */
  veg: number
  /** Gram rødt kød pr. person, råvægt */
  redMeat: number
  /** Gram fisk og skaldyr pr. person */
  fish: number
  legumes: boolean
  wholegrain: boolean
}

const cache = new WeakMap<Recipe, DishNutrition>()

export function dishNutrition(r: Recipe): DishNutrition {
  const hit = cache.get(r)
  if (hit) return hit
  const servings = r.servings || 1
  const p = proteinOf(r)
  let veg = 0
  let meat = 0
  let hasLegumes = false
  let hasWhole = false
  for (const ing of r.ingredients) {
    const n = ing.name.toLowerCase()
    if (legumes.some((w) => n.includes(w)) && !notLegume.some((w) => n.includes(w))) hasLegumes = true
    if (wholegrain.some((w) => n.includes(w))) hasWhole = true
    if (!notVeg.some((w) => n.includes(w))) {
      const pw = pieceWeights.find(([w]) => n.includes(w))
      if (pw || vegWords.some((w) => n.includes(w))) veg += gramsOf(ing, pw?.[1] ?? 100)
    }
    if ((isRed(p) || isSea(p)) && isMainProtein(n, p)) {
      // Muslinger vejes med skal, kun ca. en fjerdedel er kød
      meat += gramsOf(ing, isSea(p) ? 150 : 120) * (n.includes('muslinger') ? 0.25 : 1)
    }
  }
  const out: DishNutrition = {
    veg: veg / servings,
    redMeat: isRed(p) ? meat / servings : 0,
    fish: isSea(p) ? meat / servings : 0,
    legumes: hasLegumes,
    wholegrain: hasWhole,
  }
  cache.set(r, out)
  return out
}

const redWords = ['okse', 'svin', 'flæsk', 'bacon', 'pølse', 'medister', 'skinke', 'mørbrad', 'kotelet', 'chorizo', 'hamburgerryg', 'lam', 'kalv', 'hakket', 'bøf', 'højreb', 'pulled pork', 'serrano', 'pancetta', 'salami']
const seaWords = ['laks', 'torsk', 'sej', 'rødspætte', 'fisk', 'tun', 'makrel', 'sild', 'kulmule', 'rejer', 'muslinger', 'hummer', 'krabbe', 'blæksprutte', 'ørred', 'pangasius']
const isMainProtein = (n: string, p: ReturnType<typeof proteinOf>) =>
  (isSea(p) ? seaWords : redWords).some((w) => n.includes(w)) && !n.includes('bouillon') && !n.includes('fond') && !n.includes('sauce')

// ---------- Ugen ----------
/** Fødevarestyrelsens kostråd, omregnet til aftensmad pr. person */
export const goals = {
  /** 600 g om dagen i alt. Omkring en tredjedel, 200 g, bør komme fra aftensmaden */
  vegPerDinner: 200,
  /** 350 g fisk om ugen */
  fishPerWeek: 350,
  /** Højst 350 g tilberedt rødt kød om ugen, ca. 500 g råvægt */
  redMeatPerWeek: 500,
  legumeDays: 2,
  wholegrainDays: 2,
  maxCosyDays: 2,
}

export interface WeekNutrition {
  dinners: number
  /** Gennemsnit pr. aftensmad pr. person */
  vegAvg: number
  fish: number
  redMeat: number
  legumeDays: number
  wholegrainDays: number
  cosyDays: number
  cuisines: string[]
  proteins: number
}

export function weekNutrition(recipes: Recipe[], plan: MealPlan, dateKeys: string[]): WeekNutrition {
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const out: WeekNutrition = { dinners: 0, vegAvg: 0, fish: 0, redMeat: 0, legumeDays: 0, wholegrainDays: 0, cosyDays: 0, cuisines: [], proteins: 0 }
  const proteins = new Set<string>()
  let veg = 0
  for (const k of dateKeys) {
    const id = plan[k]?.recipeId
    const r = id ? byId.get(id) : undefined
    if (!r) continue
    const n = dishNutrition(r)
    out.dinners++
    veg += n.veg
    out.fish += n.fish
    out.redMeat += n.redMeat
    if (n.legumes) out.legumeDays++
    if (n.wholegrain) out.wholegrainDays++
    if (healthOf(r) === 1) out.cosyDays++
    if (!out.cuisines.includes(r.cuisine)) out.cuisines.push(r.cuisine)
    proteins.add(proteinOf(r))
  }
  out.vegAvg = out.dinners ? veg / out.dinners : 0
  out.proteins = proteins.size
  return out
}

export interface HealthCheck {
  label: string
  value: string
  /** 0-1, hvor langt man er mod målet */
  progress: number
  ok: boolean
  goal: string
}

/** Kostrådene som en liste, skaleret til det antal dage der er planlagt aftensmad */
export function healthChecks(w: WeekNutrition): HealthCheck[] {
  const share = Math.min(1, w.dinners / 7)
  const fishGoal = goals.fishPerWeek * share
  const redMax = goals.redMeatPerWeek * share
  const g = (n: number) => `${Math.round(n / 10) * 10} g`
  return [
    {
      label: 'Grønt',
      value: `${g(w.vegAvg)} pr. måltid`,
      progress: w.vegAvg / goals.vegPerDinner,
      ok: w.vegAvg >= goals.vegPerDinner * 0.9,
      goal: `mål ${goals.vegPerDinner} g`,
    },
    {
      label: 'Fisk',
      value: `${g(w.fish)} pr. person`,
      progress: fishGoal ? w.fish / fishGoal : 1,
      ok: w.fish >= fishGoal * 0.85,
      goal: `mål ${g(fishGoal)}`,
    },
    {
      label: 'Rødt kød',
      value: `${g(w.redMeat)} pr. person`,
      progress: redMax ? w.redMeat / redMax : 0,
      ok: w.redMeat <= redMax * 1.1,
      goal: `højst ${g(redMax)}`,
    },
    {
      label: 'Bælgfrugter',
      value: `${w.legumeDays} ${w.legumeDays === 1 ? 'dag' : 'dage'}`,
      progress: w.legumeDays / goals.legumeDays,
      ok: w.legumeDays >= goals.legumeDays,
      goal: `mål ${goals.legumeDays}`,
    },
    {
      label: 'Fuldkorn',
      value: `${w.wholegrainDays} ${w.wholegrainDays === 1 ? 'dag' : 'dage'}`,
      progress: w.wholegrainDays / goals.wholegrainDays,
      ok: w.wholegrainDays >= goals.wholegrainDays,
      goal: `mål ${goals.wholegrainDays}`,
    },
    {
      label: 'Hyggemad',
      value: `${w.cosyDays} ${w.cosyDays === 1 ? 'dag' : 'dage'}`,
      progress: w.cosyDays / goals.maxCosyDays,
      ok: w.cosyDays <= goals.maxCosyDays,
      goal: `højst ${goals.maxCosyDays}`,
    },
  ]
}

/** Et konkret råd til den vigtigste ting ugen mangler */
export function healthTip(w: WeekNutrition): string | undefined {
  const share = Math.min(1, w.dinners / 7)
  if (!w.dinners) return undefined
  if (w.redMeat > goals.redMeatPerWeek * share * 1.1) return 'Byt en ret med rødt kød ud med fisk, kylling eller en ret med bønner eller linser.'
  if (w.vegAvg < goals.vegPerDinner * 0.7) return 'Server en salat eller ekstra grønt ved siden af, eller vælg en ret med flere grøntsager.'
  if (w.fish < goals.fishPerWeek * share * 0.5) return 'Prøv at få fisk på bordet et par gange om ugen, gerne laks eller makrel.'
  if (w.legumeDays < 1) return 'Bønner, linser og kikærter er billige og mætter godt. Prøv en dal eller chili sin carne.'
  if (w.cuisines.length <= 2 && w.dinners >= 5) return 'Ugen er lidt ensformig. Prøv en ret fra et køkken I ikke har smagt endnu.'
  return undefined
}
