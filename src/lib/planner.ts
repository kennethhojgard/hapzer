import type { MealPlan, PlanPrefs, Protein, Recipe } from '../types'
import { seasonInfo } from './season'
import { perServingOn, recipeCost } from './prices'
import { usesTerm, type FreezerUse } from './fridge'
import { cookMinutes, coversLeftover, isLeftoverDish, leftoverCovered } from './leftovers'
import { fromKey } from './dates'
import { packLeft, packNeed } from './buyable'
import { shopName } from './ingredients'
import type { Taste } from './taste'
import { holidayName } from './holidays'
import { fitsTheme, themeOf } from './themes'

export const defaultPrefs: PlanPrefs = {
  weeklyBudget: 600,
  fishDays: 2,
  veggieDays: 2,
  // Fødevarestyrelsen anbefaler højst 350 g rødt kød om ugen
  maxRedMeatDays: 2,
  weekdayMaxMinutes: 40,
  healthFocus: 1,
  avoid: [],
  newPerWeek: 1,
}

export const prefsOf = (p?: Partial<PlanPrefs>): PlanPrefs => ({ ...defaultPrefs, ...p })

const RED: Protein[] = ['okse', 'svin', 'lam']
const SEA: Protein[] = ['fisk', 'skaldyr']
/** Straf for en dag ud over ugens valgte antal fisk/vegetar/kød */
const OVER = 30

export const proteinLabels: Record<Protein, string> = {
  okse: 'Okse',
  svin: 'Svin',
  lam: 'Lam',
  kylling: 'Fjerkræ',
  fisk: 'Fisk',
  skaldyr: 'Skaldyr',
  vegetar: 'Vegetar',
}

/** Gæt hovedingrediensen for egne opskrifter uden protein-felt */
export function proteinOf(r: Recipe): Protein {
  if (r.protein) return r.protein
  const text = r.ingredients.map((i) => i.name.toLowerCase()).join(' | ')
  const has = (...w: string[]) => w.some((x) => text.includes(x))
  if (has('laks', 'torsk', 'sej', 'rødspætte', 'fisk', 'tun', 'makrel', 'sild', 'kulmule')) return 'fisk'
  if (has('rejer', 'muslinger', 'hummer', 'krabbe')) return 'skaldyr'
  if (has('kylling', 'kalkun', 'and ', 'andebryst')) return 'kylling'
  if (has('lam')) return 'lam'
  if (has('okse', 'bøf', 'kalv')) return 'okse'
  if (has('svin', 'flæsk', 'bacon', 'pølse', 'medister', 'skinke', 'mørbrad', 'kotelet', 'chorizo', 'hamburgerryg')) return 'svin'
  if (has('hakket')) return 'okse'
  return 'vegetar'
}

export function healthOf(r: Recipe): 1 | 2 | 3 {
  if (r.health) return r.health
  const t = r.tags.map((x) => x.toLowerCase())
  if (t.includes('sund') || t.includes('let')) return 3
  if (t.includes('hygge') || t.includes('fredag')) return 1
  const p = proteinOf(r)
  return SEA.includes(p) || p === 'vegetar' ? 3 : 2
}

export const isRed = (p: Protein) => RED.includes(p)
export const isSea = (p: Protein) => SEA.includes(p)

// ---------- Tilfældighed der kan gentages ----------
/** Samme uge og samme data giver samme forslag på alle husstandens telefoner */
export function seededRandom(seed: string) {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------- Højtider ----------
/** Dage hvor en bestemt slags ret hører til, uanset hverdag og budget */
export const holidayOf = (key: string): { tag: string; label: string } | undefined => {
  const md = key.slice(5)
  if (md === '12-24') return { tag: 'jul', label: 'Juleaften' }
  if (md === '12-31') return { tag: 'nytår', label: 'Nytårsaften' }
  return undefined
}

// ---------- Planlægning ----------
export interface PlanInput {
  recipes: Recipe[]
  plan: MealPlan
  /** Datoerne der skal planlægges, i rækkefølge (hele ugen, også dage der allerede har en ret) */
  dateKeys: string[]
  /** Datoer der må udfyldes. Andre dage tæller med i variation og budget, men røres ikke */
  fillKeys: string[]
  servings: number
  prefs: PlanPrefs
  seed: string
  /** Dage hvor kalenderen viser travlhed om aftenen: vælg hurtige retter */
  busyDays?: Set<string>
  /** Husstandens bedømmelser og hvad de har smagt før */
  taste?: Taste
  /** Retter der må foreslås (udstyr, allergier og fravalg). Mangler = alle */
  allowed?: (r: Recipe) => boolean
  /** Det der ligger i fryseren. Retter der bruger det, foreslås gerne, det ældste først */
  freezer?: FreezerUse[]
  /** Faste retter på bestemte dage, fx en livret på en fødselsdag */
  fixed?: Record<string, string>
  /** Tryllestaven (Kenneth 27/12): tilbud, sæson, rester og pris vejer meget mere, og der er mindre tilfældighed */
  focus?: 'value'
}

interface WeekState {
  proteins: Protein[]
  cuisines: string[]
  ids: Set<string>
  cost: number
  fish: number
  veg: number
  red: number
  meals: number
  /** Retter i ugen husstanden ikke har smagt før */
  fresh: number
}

const avoidHit = (r: Recipe, avoid: string[]) => {
  if (!avoid.length) return false
  const text = (r.title + ' ' + r.ingredients.map((i) => i.name).join(' ')).toLowerCase()
  return avoid.some((w) => w.trim() && text.includes(w.trim().toLowerCase()))
}

const recentIds = (plan: MealPlan, firstKey: string, days: number) => {
  const start = fromKey(firstKey).getTime()
  const out = new Map<string, number>()
  for (const [k, v] of Object.entries(plan)) {
    if (!v.recipeId) continue
    const diff = (start - fromKey(k).getTime()) / 86400000
    if (diff > 0 && diff <= days) out.set(v.recipeId, Math.min(out.get(v.recipeId) ?? 99, diff))
  }
  return out
}

/** En valgt ret til en dato */
export interface PlanPick {
  key: string
  recipeId: string
}

// Madspild: en hel pakke, der bliver til overs, giver 3 strafpoint (en brugt rest giver tilsvarende bonus)
const WASTE_W = 3
export function planWeek(input: PlanInput): PlanPick[] {
  const { recipes, plan, dateKeys, fillKeys, servings, prefs, seed, busyDays, taste, allowed, freezer = [], fixed = {}, focus } = input
  // Vægt på værdi for pengene, sæson og rester
  const V = focus === 'value' ? 2 : 1
  // Rester-retter foreslås kun, når grundretten er valgt dagene før
  const pool = recipes.filter((r) => !avoidHit(r, prefs.avoid) && (!allowed || allowed(r)))
  if (!pool.some((r) => !isLeftoverDish(r))) return []
  // Retter der kan give rester til en anden ret i puljen (fx hel kylling → kyllingesuppe)
  const leftoverUsers = pool.filter((r) => r.ingredients.some((i) => i.leftover))
  const givesLeftovers = new Set(
    pool.filter((b) => leftoverUsers.some((u) => u.id !== b.id && u.ingredients.some((i) => coversLeftover(b, i)))).map((b) => b.id),
  )
  const rand = seededRandom(seed)
  const fill = new Set(fillKeys)
  const recent = recentIds(plan, dateKeys[0], 21)
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const daysToPlan = dateKeys.length
  // Hver ting fra fryseren skal kun bruges én gang i ugen
  const frozenLeft = new Set(freezer.map((f) => f.term))
  const frozenIn = new Map<string, FreezerUse[]>()
  const frozenOf = (r: Recipe) => {
    let hit = frozenIn.get(r.id)
    if (!hit) frozenIn.set(r.id, (hit = freezer.filter((f) => usesTerm(r, f.term))))
    return hit
  }
  const budget = prefs.weeklyBudget
  // Åbnede pakker i ugen (fx 250 g smør, hvor der kun bruges 50 g): samlet forbrug pr. pakketype
  const packUse = new Map<string, { day: number; x: number }[]>()
  const dayOf = (k: string) => Math.round(fromKey(k).getTime() / 864e5)
  const packsOf = (r: Recipe, s: number) =>
    r.ingredients.flatMap((i) => {
      if (i.leftover || !i.name.trim()) return []
      const n = packNeed(shopName(i.name).name, i.amount != null ? (i.amount * s) / (r.servings || 1) : undefined, i.unit)
      // Kun friske varer bliver til spild: ris, pasta, smør og ost holder længe
      return n?.keep ? [n] : []
    })

  // Hvad ligger der allerede i ugen
  const st: WeekState = { proteins: [], cuisines: [], ids: new Set(), cost: 0, fish: 0, veg: 0, red: 0, meals: 0, fresh: 0 }
  const add = (r: Recipe, s: number, key: string) => {
    const p = proteinOf(r)
    st.ids.add(r.id)
    st.proteins.push(p)
    st.meals++
    st.cuisines.push(r.cuisine)
    st.cost += recipeCost(r).perServing * s
    if (isSea(p)) st.fish++
    if (p === 'vegetar') st.veg++
    if (isRed(p)) st.red++
    if (taste && !taste.tried.has(r.id)) st.fresh++
    for (const n of packsOf(r, s)) {
      packUse.set(n.key, [...(packUse.get(n.key) ?? []), { day: dayOf(key), x: n.x }])
    }
  }
  for (const k of dateKeys) {
    const m = plan[k]
    if (fill.has(k)) continue
    const r = m?.recipeId ? byId.get(m.recipeId) : undefined
    if (r) {
      add(r, m!.servings || servings, k)
      frozenOf(r).forEach((f) => frozenLeft.delete(f.term))
    }
  }
  // Dage med "Rester" eller "Ude at spise" koster ikke noget fra budgettet
  const mealDays = Math.max(1, daysToPlan - dateKeys.filter((k) => !fill.has(k) && plan[k]?.note).length)

  // Madplanen som den ser ud undervejs, så rester kan følge grundretten
  const vplan: MealPlan = { ...plan }
  for (const k of fillKeys) delete vplan[k]
  let leftoverDays = 0
  const picks: PlanPick[] = []
  let prevProtein: Protein | undefined
  let prevCuisine: string | undefined
  let remainingFill = fillKeys.length

  for (const key of dateKeys) {
    const existing = plan[key]
    if (!fill.has(key)) {
      const r = existing?.recipeId ? byId.get(existing.recipeId) : undefined
      prevProtein = r ? proteinOf(r) : undefined
      prevCuisine = r?.cuisine
      continue
    }
    const date = fromKey(key)
    const month = date.getMonth() + 1
    const dow = date.getDay() // 0 søndag
    const weekend = dow === 5 || dow === 6
    const holiday = holidayOf(key)
    const busy = !holiday && (busyDays?.has(key) ?? false)
    const theme = holiday ? undefined : themeOf(prefs.themeDays?.[dow])?.id
    const maxMin = holiday || theme === 'weekend' ? 600 : busy ? Math.min(25, prefs.weekdayMaxMinutes) : weekend || dow === 0 || holidayName(key) ? 240 : prefs.weekdayMaxMinutes

    // Hvad mangler vi stadig for at nå ugens mål
    const needFish = Math.max(0, prefs.fishDays - st.fish)
    const needVeg = Math.max(0, prefs.veggieDays - st.veg)
    const needNew = taste ? Math.max(0, prefs.newPerWeek - st.fresh) : 0
    const redLeft = prefs.maxRedMeatDays - st.red
    const budgetLeft = budget - st.cost
    const daysLeft = Math.max(1, mealDays - st.meals)
    const target = budgetLeft / daysLeft / Math.max(1, servings)

    const score = (r: Recipe) => {
      const p = proteinOf(r)
      const rest = r.ingredients.filter((i) => i.leftover)
      const covered = rest.filter((i) => leftoverCovered(i, key, vplan, byId))
      const usesLeftovers = rest.length > 0 && covered.length === rest.length
      if (isLeftoverDish(r) && !usesLeftovers) return Infinity
      const cost = rest.length ? perServingOn(r, (i) => covered.includes(i)) : recipeCost(r).perServing
      const season = seasonInfo(r, month)
      let s = 0
      // Rester: brug dem dagene efter grundretten, og vælg gerne grundretter der giver rester
      if (usesLeftovers) s -= leftoverDays < 2 ? 18 * V : 1
      else if (rest.length) s += 3
      if (givesLeftovers.has(r.id) && remainingFill > 1 && leftoverDays < 2) s -= 5 * V
      // Fryseren er et venteværelse: brug det der ligger der, og det ældste først
      for (const f of frozenOf(r)) if (frozenLeft.has(f.term)) s -= 9 + Math.min(6, f.days / 15)
      // Madspild: brug gerne resten af en frisk pakke, der er åbnet få dage før eller efter,
      // og undgå at åbne en ny pakke, hvor det meste bliver til overs
      let waste = 0
      const today = dayOf(key)
      for (const n of packsOf(r, servings)) {
        const near = (packUse.get(n.key) ?? []).filter((u) => Math.abs(u.day - today) <= (n.keep ?? 0)).reduce((sum, u) => sum + u.x, 0)
        const before = packLeft(near, n.sizes)
        const after = packLeft(near + n.x, n.sizes)
        waste += (after - before) / n.sizes[0]
      }
      s += Math.max(-8 * V, Math.min(8 * V, waste * WASTE_W * V))
      // Gentagelser
      if (st.ids.has(r.id)) s += 100
      const ago = recent.get(r.id)
      if (ago != null) s += ago <= 7 ? 40 : ago <= 14 ? 18 : 6
      // Variation
      if (p === prevProtein && !usesLeftovers) s += 7
      if (r.cuisine === prevCuisine) s += 5
      s += st.cuisines.filter((c) => c === r.cuisine).length * 2.5
      s += st.proteins.filter((x) => x === p).length * 2
      // Sundhed og ugens mål
      const urgency = (n: number) => (n / Math.max(1, remainingFill)) * 10
      // Antallet af fiske-, vegetar- og køddage er et loft, ikke kun et mål (Kenneth 27/12:
      // to fiskedage selvom han valgte én). Straffen er stor nok til at slå tilbud og sæson i optimeringen
      if (isSea(p)) s += needFish > 0 ? -urgency(needFish) : OVER
      if (p === 'vegetar') s += needVeg > 0 ? -urgency(needVeg) : OVER
      if (isRed(p)) s += redLeft <= 0 ? OVER : 0
      // Cheat day: sundheden holder fri den dag
      if (theme !== 'hygge') s -= (healthOf(r) - 2) * (1 + prefs.healthFocus * 1.5)
      // Årstid
      s -= season.score * 4 * V
      if (season.seasonalDish) s -= 4 * V
      if (season.offSeasonDish) s += 30
      // Tid: med rester fra dagene før er det hurtigere end fra bunden
      const min = cookMinutes(r, pool, (i) => covered.includes(i))
      if (min > maxMin) s += busy ? 12 : 6 + (min - maxMin) / 15
      if (weekend && min > 60) s -= 1.5
      if (dow === 5 && r.tags.includes('fredag')) s -= 3
      if (busy && min <= 25) s -= 3
      // Faste temadage, fx fiskefredag. Helligdage går forud
      if (theme && fitsTheme(r, theme, min, pool)) s -= 25
      // Budget: dyrere end hvad der er råd til giver strafpoint, billigere en lille bonus
      if (holiday) s += r.tags.includes(holiday.tag) ? -40 : 0
      else if (budget > 0 && target > 0) {
        const over = (cost - target) / target
        // Luksusdag: budgettet må strækkes, så dyre retter straffes langt mindre
        s += over > 0 ? over * (theme === 'weekend' ? 1.5 : 8) : over * 2 * V * V
      }
      // Tilbud: jo større en del af retten der er på tilbud, jo mere trækker den
      const c = recipeCost(r)
      if (c.saved > 0) s -= Math.min(8 * V * V, (c.saved / 10 + (c.saved / Math.max(1, c.total)) * 10) * V)
      if (r.favorite) s -= 1.5
      // Smag: hvad husstanden har bedømt, og nye retter når ugen mangler dem
      if (taste) {
        s += taste.recipePenalty(r)
        const isNew = !taste.tried.has(r.id)
        if (isNew && needNew > 0) {
          s -= urgency(needNew) * 0.8
          if (!taste.triedCuisines.has(r.cuisine)) s -= 2
        } else if (isNew) s += 2
      }
      // Lidt tilfældighed, så ugerne ikke ligner hinanden
      s += rand() * (focus ? 1.5 : 3)
      return s
    }

    // En livret på en fødselsdag vinder over alt andet
    const forced = fixed[key] ? byId.get(fixed[key]) : undefined
    let best = forced ?? pool[0]
    let bestScore = forced ? -Infinity : Infinity
    for (const r of forced ? [] : pool) {
      const sc = score(r)
      if (sc < bestScore) {
        bestScore = sc
        best = r
      }
    }
    picks.push({ key, recipeId: best.id })
    vplan[key] = { recipeId: best.id, servings }
    if (best.ingredients.some((i) => i.leftover && leftoverCovered(i, key, vplan, byId))) leftoverDays++
    add(best, servings, key)
    frozenOf(best).forEach((f) => frozenLeft.delete(f.term))
    prevProtein = proteinOf(best)
    prevCuisine = best.cuisine
    remainingFill--
  }
  return picks
}

// ---------- Opsummering af en uge ----------
export interface WeekSummary {
  cost: number
  saved: number
  meals: number
  fish: number
  veg: number
  red: number
  inSeason: string[]
}

export function summarizeWeek(recipes: Recipe[], plan: MealPlan, dateKeys: string[], fallbackServings: number): WeekSummary {
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const out: WeekSummary = { cost: 0, saved: 0, meals: 0, fish: 0, veg: 0, red: 0, inSeason: [] }
  for (const k of dateKeys) {
    const m = plan[k]
    const r = m?.recipeId ? byId.get(m.recipeId) : undefined
    if (!r) continue
    const s = m!.servings || fallbackServings
    const c = recipeCost(r)
    out.cost += perServingOn(r, (ing) => leftoverCovered(ing, k, plan, byId)) * s
    out.saved += (c.saved / (r.servings || 1)) * s
    out.meals++
    const p = proteinOf(r)
    if (isSea(p)) out.fish++
    if (p === 'vegetar') out.veg++
    if (isRed(p)) out.red++
    for (const x of seasonInfo(r, fromKey(k).getMonth() + 1).inSeason) if (!out.inSeason.includes(x)) out.inSeason.push(x)
  }
  return out
}
