import { useSyncExternalStore } from 'react'
import type { AppData, CustomOffer, MealPlan, Person, PlannedMeal, PlanPrefs, Rating, Receipt, Recipe, Settings, ShopDays, ShoppingItem, Staple, FreezerItem } from './types'
import { notAName } from './lib/birthdays'
import { catalog } from './data/catalog'
import { planWeek, prefsOf, summarizeWeek } from './lib/planner'
import { leftoverCovered } from './lib/leftovers'
import { addDays, fromKey, startOfWeek, toKey, weekDays } from './lib/dates'
import { uid } from './lib/id'
import { withoutDish, withoutRecipe } from './lib/dishItems'
import { buildPlanItems, DEFAULT_PANTRY, guessAisle, parseIngredientLine } from './lib/ingredients'
import { lunchboxItems } from './lib/lunchbox'
import { recipeCost, setPriceOrganic, setPricePantry } from './lib/prices'
import { stapleAisle, stapleEdits, staplesFor } from './lib/staples'
import { cupboardOf, fridgeOf, freezerTerm, freezerUses, forgetOld, clearOldHome, homeHas, homeOf, parentAtHome } from './lib/fridge'
import { applyCustomOffers } from './offers/offers'
import { storeChains } from './offers/chains'
import { buildTaste } from './lib/taste'
import { canonicalId } from './data/duplicates'
import { everyone, householdPortions, portionsFor } from './lib/portions'
import { canMake } from './lib/equipment'
import { fitsHousehold } from './lib/allergens'
import { applyReceiptPrices } from './receipts/learned'

/**
 * Datalagring. Alt går gennem dette modul. Data gemmes altid i localStorage,
 * så appen virker uden net, og sync/ sender ændringer videre til husstanden.
 */
const KEY = 'hapzer:data:v1'

const defaults = (): AppData => ({
  version: 1,
  // Standardopskrifterne kommer fra data/catalog.ts, her ligger kun husstandens egne
  recipes: [],
  plan: {},
  shopping: [],
  settings: { householdName: 'Vores husstand', defaultServings: 4, members: [] },
})

const load = (): AppData => {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...defaults(), ...(JSON.parse(raw) as AppData) }
  } catch {
    /* ignorer ødelagte data */
  }
  return defaults()
}

let state: AppData = load()
// Husstandens egne tilbud bruges af madplanen og indkøbslisten
applyCustomOffers(state.settings.customOffers, storeChains(state.settings.stores))
applyReceiptPrices(state.receipts, toKey(new Date()))
setPricePantry(state.settings.pantry ?? DEFAULT_PANTRY)
setPriceOrganic(state.settings.planPrefs?.organic)
const listeners = new Set<() => void>()

type CommitHook = (prev: AppData, next: AppData) => void
let onLocalCommit: CommitHook | null = null
/** sync/ lytter med her og sender lokale ændringer til Supabase */
export const setCommitHook = (h: CommitHook | null) => {
  onLocalCommit = h
}

const commit = (next: AppData, origin: 'local' | 'remote' = 'local') => {
  const prev = state
  state = next
  applyCustomOffers(state.settings.customOffers, storeChains(state.settings.stores))
  applyReceiptPrices(state.receipts, toKey(new Date()))
  setPricePantry(state.settings.pantry ?? DEFAULT_PANTRY)
  setPriceOrganic(state.settings.planPrefs?.organic)
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* fx privat browsing */
  }
  listeners.forEach((l) => l())
  if (origin === 'local') onLocalCommit?.(prev, next)
}

let remoteSeen = false
/** Data fra husstanden (Supabase). Sendes ikke tilbage igen. */
export const applyRemote = (next: AppData) => {
  remoteSeen = true
  commit(next, 'remote')
}

window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    state = load()
    applyCustomOffers(state.settings.customOffers, storeChains(state.settings.stores))
    applyReceiptPrices(state.receipts, toKey(new Date()))
  setPricePantry(state.settings.pantry ?? DEFAULT_PANTRY)
  setPriceOrganic(state.settings.planPrefs?.organic)
    listeners.forEach((l) => l())
  }
})

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useData<T>(select: (d: AppData) => T): T {
  return useSyncExternalStore(subscribe, () => select(state))
}

export const getData = () => state
/** Lyt med uden for React (fx påmindelserne i Android-appen) */
export const onDataChange = subscribe

/** Er husstandens data hentet mindst én gang siden appen startede */
export const useRemoteLoaded = () => useSyncExternalStore(subscribe, () => remoteSeen)

// ---------- Alle opskrifter: egne + Hapzers kogebog ----------
const norm = (t: string) => t.trim().toLowerCase()
const catalogByTitle = new Map(catalog().map((r) => [norm(r.title), r]))
const catalogById = new Map(catalog().map((r) => [r.id, r]))

/** Standardopskriften som en egen opskrift stammer fra (samme id, eller samme navn fra den gamle eksempelliste) */
export const catalogMatch = (r: Recipe) => catalogById.get(r.id) ?? catalogByTitle.get(norm(r.title))

let mergedCache: { recipes: Recipe[]; hidden?: string[]; out: Recipe[] } | null = null

/** Egne opskrifter og kogebogens, uden dubletter. Egne vinder og får kogebogens sæson- og prisdata med */
export const allRecipes = (d: AppData): Recipe[] => {
  const hidden = d.settings.hiddenRecipes
  if (mergedCache && mergedCache.recipes === d.recipes && mergedCache.hidden === hidden) return mergedCache.out
  const hiddenSet = new Set(hidden ?? [])
  const taken = new Set<string>()
  const own = d.recipes.map((r) => {
    const c = catalogMatch(r)
    if (!c) return r
    taken.add(c.id)
    return { protein: c.protein, health: c.health, months: c.months, ...r }
  })
  const fromCatalog = catalog().filter((r) => !taken.has(r.id) && !hiddenSet.has(r.id))
  const out = [...own, ...fromCatalog]
  mergedCache = { recipes: d.recipes, hidden, out }
  return out
}

export const useRecipes = () => useData(allRecipes)
export const useRecipe = (id: string | undefined) =>
  useData((d) => (id ? allRecipes(d).find((r) => r.id === id) ?? allRecipes(d).find((r) => r.id === canonicalId(id)) : undefined))

// ---------- Opskrifter ----------
export const saveRecipe = (r: Omit<Recipe, 'id' | 'createdAt'> & { id?: string; createdAt?: number }) => {
  const recipe: Recipe = { ...r, id: r.id ?? uid(), createdAt: r.createdAt ?? Date.now() }
  const exists = state.recipes.some((x) => x.id === recipe.id)
  commit({
    ...state,
    recipes: exists ? state.recipes.map((x) => (x.id === recipe.id ? recipe : x)) : [recipe, ...state.recipes],
  })
  return recipe.id
}

export const deleteRecipe = (id: string) => {
  const plan: MealPlan = {}
  for (const [k, v] of Object.entries(state.plan)) if (v.recipeId !== id) plan[k] = v
  const target = allRecipes(state).find((r) => r.id === id)
  const fromCatalog = target && catalogMatch(target)
  const settings = fromCatalog
    ? { ...state.settings, hiddenRecipes: [...new Set([...(state.settings.hiddenRecipes ?? []), fromCatalog.id])] }
    : state.settings
  commit({ ...state, recipes: state.recipes.filter((r) => r.id !== id), plan, settings })
}

export const restoreHiddenRecipes = () => updateSettings({ hiddenRecipes: [] })

/** En standardopskrift kopieres ind i husstandens egne, første gang den ændres */
export const toggleFavorite = (id: string) => {
  if (state.recipes.some((r) => r.id === id)) {
    commit({ ...state, recipes: state.recipes.map((r) => (r.id === id ? { ...r, favorite: !r.favorite } : r)) })
    return
  }
  const r = allRecipes(state).find((x) => x.id === id)
  if (r) commit({ ...state, recipes: [{ ...r, favorite: true }, ...state.recipes] })
}

/** Hjertet på opskriften: favorit + "elsker", så madplanen lærer af det */
export const setLoved = (id: string, person: string, on: boolean) => {
  const r = allRecipes(state).find((x) => x.id === id)
  if (r && !!r.favorite !== on) toggleFavorite(id)
  const mine = state.settings.ratings?.[id]?.[person]
  if (on) rateRecipe(id, person, 3)
  else if (mine === 3) rateRecipe(id, person, null)
}

// ---------- Madplan ----------
export const setMeal = (dateKey: string, meal: PlannedMeal | null) => {
  const plan = { ...state.plan }
  if (meal) plan[dateKey] = meal
  else delete plan[dateKey]
  commit({ ...state, plan })
}

/** firstKey: ugens første dag. Retter fra før den dag tæller som smagt */
const planContext = (firstKey: string) => {
  const recipes = allRecipes(state)
  const settings = state.settings
  return {
    recipes,
    servings: defaultPortions(settings),
    prefs: { ...prefsOf(settings.planPrefs), ...settings.weekPrefs?.[firstKey] },
    taste: buildTaste(recipes, settings.ratings, state.plan, firstKey),
    // Retter husstanden ikke kan lave (udstyr) eller nogen ikke tåler eller har fravalgt
    allowed: (r: Recipe) => isSuitable(r, settings),
    freezer: freezerUses(settings.freezer, toKey(new Date())),
  }
}

/**
 * Livretter på fødselsdage: dato → opskrift. Har personen flere livretter, skiftes der fra år til år.
 * Har to fødselsdag samme dag, vælges den første persons livret
 */
export const birthdayFavorites = (dateKeys: string[], recipes: Recipe[], people = state.settings.people): Record<string, string> => {
  const ids = new Set(recipes.map((r) => r.id))
  const out: Record<string, string> = {}
  for (const p of people ?? []) {
    if (p.friend || !p.birthDate) continue
    const favs = (p.favoriteRecipes ?? []).map(canonicalId).filter((id) => ids.has(id))
    if (!favs.length) continue
    for (const k of dateKeys) {
      if (k.slice(5) !== p.birthDate.slice(5) || out[k]) continue
      out[k] = favs[Number(k.slice(0, 4)) % favs.length]
    }
  }
  return out
}

/**
 * Læg livretten ind på fødselsdagene det næste år, hvis dagen er tom eller kun har et automatisk
 * forslag. Ændrer plan direkte og siger om noget blev ændret
 */
const placeBirthdayFavorites = (plan: Record<string, PlannedMeal>, people: Person[] | undefined, servings: number) => {
  const today = fromKey(todayKey())
  const year = Array.from({ length: 366 }, (_, i) => toKey(addDays(today, i)))
  let changed = false
  for (const [k, id] of Object.entries(birthdayFavorites(year, allRecipes(state), people))) {
    const m = plan[k]
    if (m && (!m.auto || m.away || m.note || m.recipeId === id)) continue
    plan[k] = { ...m, recipeId: id, servings: m?.servings ?? servings, auto: true }
    changed = true
  }
  return changed
}

/** Kaldes når appen åbner, så livretter også kommer på fødselsdage længere ude */
export const applyBirthdayFavorites = () => {
  const plan = { ...state.plan }
  if (placeBirthdayFavorites(plan, state.settings.people, defaultPortions(state.settings))) commit({ ...state, plan })
}

// ---------- Husstandens personer, udstyr og allergier ----------
/** Portioner til en almindelig aftensmad: udregnet fra personerne, ellers det man har valgt */
export const defaultPortions = (s: Settings) => householdPortions(s.people) ?? s.defaultServings

/** Kan husstanden lave retten, og passer den til dem der spiser med */
export const isSuitable = (r: Recipe, s: Settings, eaters?: string[]) => canMake(r, s.equipment) && fitsHousehold(r, s, eaters)

/** Hook: funktion der siger om en ret passer til husstanden */
export const useSuitable = () => {
  const settings = useData((d) => d.settings)
  return (r: Recipe, eaters?: string[]) => isSuitable(r, settings, eaters)
}

/**
 * Gem husstandens personer. Standardportionerne regnes om, og kommende dage i madplanen
 * der bare brugte standarden (ingen valgte spisende eller gæster), følger med.
 */
export const setPeople = (people: Person[], friends = state.settings.friends) => {
  const oldDefault = defaultPortions(state.settings)
  const settings: Settings = { ...state.settings, people, friends }
  const all = everyone(settings)
  const newDefault = defaultPortions(settings)
  settings.defaultServings = newDefault
  const today = todayKey()
  const plan = { ...state.plan }
  const ids = new Set(all.map((p) => p.id))
  for (const [k, m] of Object.entries(plan)) {
    if (k < today) continue
    if (m.eaters) {
      // Fjern personer der ikke findes mere, og regn portionerne om
      const eaters = m.eaters.filter((id) => ids.has(id))
      plan[k] = { ...m, eaters, servings: people.length ? portionsFor(all, eaters, m.guests ?? 0) : m.servings }
    } else if (m.guests) {
      plan[k] = { ...m, servings: people.length ? portionsFor(all, undefined, m.guests) : m.servings }
    } else if (m.servings === oldDefault && newDefault !== oldDefault) {
      plan[k] = { ...m, servings: newDefault }
    }
  }
  placeBirthdayFavorites(plan, people, newDefault)
  commit({ ...state, settings, plan })
}

/** Gem venner og familie. Dage hvor en ven er fjernet, regnes om */
export const setFriends = (friends: Person[]) => setPeople(state.settings.people ?? [], friends.map((f) => ({ ...f, friend: true })))

/** Alderen ændrer sig. Kaldes ved opstart, så portionerne følger med når børnene vokser */
export const refreshPortions = () => {
  const p = householdPortions(state.settings.people)
  if (p != null && p !== state.settings.defaultServings) setPeople(state.settings.people!)
  if (p == null) return
  // Kommende dage uden valgte spisende eller gæster følger altid husstanden (Kenneth 27/12: næste uge stod til 4 pers. i stedet for 2,6)
  const today = todayKey()
  const stale = Object.entries(state.plan).filter(([k, m]) => k >= today && m.recipeId && !m.eaters && !m.guests && m.servings !== p)
  if (!stale.length) return
  const plan = { ...state.plan }
  for (const [k, m] of stale) plan[k] = { ...m, servings: p }
  commit({ ...state, plan })
}

/** Dage hvor kalenderen viser travlhed. Sættes af Google Kalender-modulet */
let busyDays = new Set<string>()
const todayKey = () => toKey(new Date())
export const setBusyDays = (keys: Iterable<string>) => {
  busyDays = new Set(keys)
}
/** Travle aftener fra Google Kalender blandt dagene (ikke weekend) */
export const busyAmong = (dateKeys: string[]) => dateKeys.filter((k) => busyDays.has(k) && ![0, 6].includes(fromKey(k).getDay()))

/**
 * Fyld ugen med forslag: tomme dage, og hvis replaceAuto også dage der selv blev foreslået.
 * Dage en person har valgt, og dage der er gået, røres ikke.
 */
export const suggestWeek = (dateKeys: string[], opts: { replaceAuto?: boolean; seed?: string } = {}) => {
  const today = todayKey()
  const fillKeys = dateKeys.filter((k) => {
    if (k < today) return false
    const m = state.plan[k]
    return !m || (opts.replaceAuto && m.auto)
  })
  if (!fillKeys.length) return 0
  const ctx = planContext(dateKeys[0])
  const fixed = birthdayFavorites(dateKeys, ctx.recipes)
  const picks = planWeek({ ...ctx, plan: state.plan, dateKeys, fillKeys, fixed, seed: opts.seed ?? `${dateKeys[0]}:${Date.now()}`, busyDays })
  const plan = { ...state.plan }
  for (const p of picks) {
    // Behold hvem der spiser med, hvis det allerede er valgt for dagen
    const cur = state.plan[p.key]
    plan[p.key] = cur?.eaters || cur?.guests
      ? { recipeId: p.recipeId, servings: cur.servings, eaters: cur.eaters, guests: cur.guests, auto: true }
      : { recipeId: p.recipeId, servings: ctx.servings, auto: true }
  }
  commit({ ...state, plan })
  return picks.length
}

/** Ugens egne indstillinger: de faste fra Profil med ugens ændringer ovenpå */
export const weekPrefsOf = (monday: string) => ({ ...prefsOf(state.settings.planPrefs), ...state.settings.weekPrefs?.[monday] })

/**
 * Lav en hel uge om med indstillinger, der kun gælder den uge (Kenneth 27/12: "Tilpas ugen").
 * Profilens faste indstillinger ændres ikke. Dage med en note (ude at spise osv.) og fødselsdagens livret bliver,
 * og hvem der spiser med, beholdes. fresh: ingen af ugens nuværende retter igen.
 * Giver den gamle plan for dagene tilbage, så det kan fortrydes
 */
export const replanWeek = (dateKeys: string[], prefs: PlanPrefs, fresh: boolean): MealPlan => {
  const today = todayKey()
  const monday = dateKeys[0]
  const before: MealPlan = {}
  for (const k of dateKeys) if (state.plan[k]) before[k] = state.plan[k]
  // Gem kun det, der er anderledes end de faste indstillinger
  const base = prefsOf(state.settings.planPrefs) as unknown as Record<string, unknown>
  const diff: Partial<PlanPrefs> = {}
  for (const [k, v] of Object.entries(prefs)) if (JSON.stringify(v) !== JSON.stringify(base[k])) (diff as Record<string, unknown>)[k] = v
  const weekPrefs = Object.fromEntries(Object.entries({ ...state.settings.weekPrefs, [monday]: diff }).filter(([m, d]) => m >= toKey(addDays(new Date(), -28)) && Object.keys(d).length))
  const settings = { ...state.settings, weekPrefs }
  const ctx = { ...planContext(monday), prefs }
  const fixed = birthdayFavorites(dateKeys, ctx.recipes)
  const fillKeys = dateKeys.filter((k) => k >= today && !state.plan[k]?.note && !state.plan[k]?.away && !fixed[k])
  const without = { ...state.plan }
  for (const k of fillKeys) delete without[k]
  const current = new Set(fillKeys.map((k) => state.plan[k]?.recipeId).filter(Boolean))
  // Retter, der er skiftet ud den uge, kommer heller ikke igen her
  const skipped = new Set(state.settings.skippedRecipes?.[monday] ?? [])
  const recipes = ctx.recipes.filter((r) => !skipped.has(r.id) && !(fresh && current.has(r.id)))
  // Budgettet er kun en vægt i planlæggeren. Er det sat ned, prøves et par forslag, og det første, der holder budgettet, vælges (ellers det billigste)
  const tries = prefs.weeklyBudget < weekPrefsOf(monday).weeklyBudget || prefs.weeklyBudget < prefsOf(state.settings.planPrefs).weeklyBudget ? 5 : 1
  const kr = (ps: { key: string; recipeId: string }[]) =>
    ps.reduce((sum, pk) => {
      const r = ctx.recipes.find((x) => x.id === pk.recipeId)
      return sum + (r ? recipeCost(r).perServing * (state.plan[pk.key]?.servings ?? ctx.servings) : 0)
    }, 0)
  let picks: { key: string; recipeId: string }[] = []
  let best = Infinity
  for (let t = 0; t < tries && fillKeys.length; t++) {
    const ps = planWeek({ ...ctx, recipes, plan: without, dateKeys, fillKeys, fixed, seed: `${monday}:${Date.now()}:${t}`, busyDays })
    const c = kr(ps)
    if (c < best) (best = c), (picks = ps)
    if (c <= prefs.weeklyBudget) break
  }
  const plan = { ...state.plan }
  for (const pk of picks) {
    const cur = state.plan[pk.key]
    plan[pk.key] = { recipeId: pk.recipeId, servings: cur?.eaters || cur?.guests ? cur.servings : ctx.servings, eaters: cur?.eaters, guests: cur?.guests, auto: true }
  }
  commit({ ...state, plan, settings })
  return before
}

/**
 * Tryllestaven (Kenneth 27/12): lav ugens automatiske dage om, så de giver mest for pengene,
 * rammer flere sæsonvarer og bruger rester. Retter I selv har valgt, dage ude og fødselsdage røres ikke.
 * Prøver flere forslag og tager det bedste. Er intet bedre end ugen nu, ændres intet.
 */
/** Tal til tryllestavens fire bokse: før og efter */
export interface WeekStats {
  cost: number
  saved: number
  season: number
  leftovers: number
}

/** De fire tal for en uge: pris, sparet på tilbud, sæsonvarer og dage med rester */
const statsOf = (plan: MealPlan, s: ReturnType<typeof summarizeWeek>, dateKeys: string[], recipes: Recipe[]): WeekStats => {
  const byId = new Map(recipes.map((r) => [r.id, r]))
  return {
    cost: Math.round(s.cost),
    saved: Math.round(s.saved),
    season: s.inSeason.length,
    leftovers: dateKeys.filter((k) => {
      const r = plan[k]?.recipeId ? byId.get(plan[k].recipeId!) : undefined
      return !!r?.ingredients.some((i) => i.leftover && leftoverCovered(i, k, plan, byId))
    }).length,
  }
}

/** Ugens tal som de er nu (vises altid i Tilpas ugen, så man har en reference, Kenneth 27/12) */
export const weekStats = (dateKeys: string[]): WeekStats => {
  const ctx = planContext(dateKeys[0])
  return statsOf(state.plan, summarizeWeek(ctx.recipes, state.plan, dateKeys, ctx.servings), dateKeys, ctx.recipes)
}

export const optimizeWeek = (dateKeys: string[], prefs?: PlanPrefs): { before: MealPlan; text: string; stats: { from: WeekStats; to: WeekStats; created: boolean } } | null => {
  const today = todayKey()
  const monday = dateKeys[0]
  const ctx = { ...planContext(monday), prefs: prefs ?? weekPrefsOf(monday) }
  const fixed = birthdayFavorites(dateKeys, ctx.recipes)
  const empty = !dateKeys.some((k) => state.plan[k]?.recipeId)
  const fillKeys = dateKeys.filter((k) => {
    const m = state.plan[k]
    return k >= today && !m?.note && !m?.away && !fixed[k] && (!m?.recipeId || m.auto)
  })
  if (!fillKeys.length) return null
  const skipped = new Set(state.settings.skippedRecipes?.[monday] ?? [])
  const recipes = ctx.recipes.filter((r) => !skipped.has(r.id))
  const without = { ...state.plan }
  for (const k of fillKeys) delete without[k]
  const value = (plan: MealPlan) => {
    const s = summarizeWeek(ctx.recipes, plan, dateKeys, ctx.servings)
    // Flere fiske-, vegetar- eller køddage end valgt er en dårlig uge, uanset prisen (Kenneth 27/12)
    const over = Math.max(0, s.fish - ctx.prefs.fishDays) + Math.max(0, s.veg - ctx.prefs.veggieDays) + Math.max(0, s.red - ctx.prefs.maxRedMeatDays)
    return { s, over, score: s.cost - 8 * s.inSeason.length + 150 * over }
  }
  const now = value(state.plan)
  const stats = (plan: MealPlan, v: ReturnType<typeof value>): WeekStats => statsOf(plan, v.s, dateKeys, ctx.recipes)
  let best: { plan: MealPlan; v: ReturnType<typeof value> } | null = null
  for (let t = 0; t < 6; t++) {
    const ps = planWeek({ ...ctx, recipes, plan: without, dateKeys, fillKeys, fixed, seed: `${monday}:magi:${Date.now()}:${t}`, busyDays, focus: 'value' })
    const plan = { ...state.plan }
    for (const pk of ps) {
      const cur = state.plan[pk.key]
      plan[pk.key] = { recipeId: pk.recipeId, servings: cur?.eaters || cur?.guests ? cur.servings : ctx.servings, eaters: cur?.eaters, guests: cur?.guests, auto: true }
    }
    const v = value(plan)
    if (!best || v.score < best.v.score) best = { plan, v }
  }
  if (!best || (!empty && best.v.score >= now.score - 5)) return null
  const before: MealPlan = {}
  for (const k of dateKeys) if (state.plan[k]) before[k] = state.plan[k]
  const st = { from: stats(state.plan, now), to: stats(best.plan, best.v), created: empty }
  commit({ ...state, plan: best.plan })
  if (empty) return { before, text: 'Madplanen for ugen er lavet', stats: st }
  const kr = Math.round(now.s.cost - best.v.s.cost)
  const season = best.v.s.inSeason.length - now.s.inSeason.length
  const fixedDays = now.over - best.v.over
  const parts = [fixedDays > 0 ? 'passer nu med jeres antal fiske-, vegetar- og køddage' : '', kr >= 5 ? `ca. ${kr} kr billigere` : '', season > 0 ? `${season} flere sæsonvarer` : ''].filter(Boolean)
  return { before, text: parts.length ? `Ugen er optimeret: ${parts.join(' og ')}` : 'Ugen er optimeret', stats: st }
}

/** Fortryd en justering: læg de gamle dage tilbage */
export const restoreDays = (dateKeys: string[], before: MealPlan) => {
  const plan = { ...state.plan }
  for (const k of dateKeys) {
    if (before[k]) plan[k] = before[k]
    else delete plan[k]
  }
  commit({ ...state, plan })
}

/** Find et nyt forslag til én dag, forskelligt fra det nuværende */
export const rerollDay = (dateKey: string) => {
  const monday = startOfWeek(fromKey(dateKey))
  const dateKeys = weekDays(monday).map(toKey)
  const current = state.plan[dateKey]?.recipeId
  const ctx = planContext(dateKeys[0])
  // Retter, der er skiftet ud i ugen, kommer ikke igen den uge (Kenneth 27/12)
  const week = dateKeys[0]
  const skipped = [...new Set([...(state.settings.skippedRecipes?.[week] ?? []), ...(current ? [current] : [])])]
  const without = { ...state.plan }
  delete without[dateKey]
  const eaters = state.plan[dateKey]?.eaters
  const allowed = (r: Recipe) => isSuitable(r, state.settings, eaters)
  const pickFrom = (recipes: Recipe[]) => planWeek({ ...ctx, allowed, recipes, plan: without, dateKeys, fillKeys: [dateKey], seed: `${dateKey}:${Date.now()}`, busyDays })[0]
  // Er alle passende retter skiftet ud, må de komme igen (dog ikke den, der står der nu)
  const pick = pickFrom(ctx.recipes.filter((r) => !skipped.includes(r.id))) ?? pickFrom(ctx.recipes.filter((r) => r.id !== current))
  const cur = state.plan[dateKey]
  if (!pick) return
  const since = toKey(addDays(new Date(), -14))
  const skippedRecipes = Object.fromEntries(Object.entries({ ...state.settings.skippedRecipes, [week]: skipped }).filter(([m]) => m >= since))
  commit({
    ...state,
    plan: { ...state.plan, [dateKey]: { recipeId: pick.recipeId, servings: cur?.eaters || cur?.guests ? cur.servings : ctx.servings, eaters: cur?.eaters, guests: cur?.guests, auto: true } },
    settings: { ...state.settings, skippedRecipes },
  })
}

/**
 * Søndagsoverblikket: godkend næste uge. Forslagene bliver til valgte retter, så de ikke byttes
 * ud af sig selv, og ugen huskes som godkendt (kortet i Kalender forsvinder)
 */
export const approveWeek = (dateKeys: string[]) => {
  const plan = { ...state.plan }
  for (const k of dateKeys) if (plan[k]?.auto) plan[k] = { ...plan[k], auto: false }
  const approved = [...new Set([...(state.settings.approvedWeeks ?? []), dateKeys[0]])].sort().slice(-12)
  commit({ ...state, plan, settings: { ...state.settings, approvedWeeks: approved } })
}

/** Flyt madplan og vurderinger fra opskrifter der er slået sammen (data/duplicates.ts) */
export const mergeDuplicates = () => {
  const ownIds = new Set(state.recipes.map((r) => r.id))
  const moved = (id?: string) => !!id && !ownIds.has(id) && canonicalId(id) !== id
  const planKeys = Object.keys(state.plan).filter((k) => moved(state.plan[k].recipeId))
  const ratingKeys = Object.keys(state.settings.ratings ?? {}).filter((id) => moved(id))
  if (!planKeys.length && !ratingKeys.length) return
  const plan = { ...state.plan }
  for (const k of planKeys) plan[k] = { ...plan[k], recipeId: canonicalId(plan[k].recipeId!) }
  let settings = state.settings
  if (ratingKeys.length) {
    const ratings = { ...settings.ratings }
    for (const id of ratingKeys) {
      const to = canonicalId(id)
      ratings[to] = { ...ratings[id], ...ratings[to] }
      delete ratings[id]
    }
    settings = { ...settings, ratings }
  }
  commit({ ...state, plan, settings })
}

/**
 * Præudfyld denne og næste uge, én gang pr. uge. Ugen huskes i indstillingerne, så en
 * uge man selv har ryddet ikke fyldes igen. Seed er ugens dato, så to telefoner i
 * husstanden der gør det samtidig, foreslår det samme.
 */
export const autofillUpcoming = (weeks = 2) => {
  mergeDuplicates()
  refreshPortions()
  const filled = new Set(state.settings.filledWeeks ?? [])
  const mondays = Array.from({ length: weeks }, (_, i) => toKey(addDays(startOfWeek(new Date()), i * 7)))
  const todo = mondays.filter((m) => !filled.has(m))
  applyBirthdayFavorites()
  if (!todo.length) return
  for (const m of todo) suggestWeek(weekDays(fromKey(m)).map(toKey), { seed: m })
  const keep = [...filled, ...todo].sort().slice(-12)
  updateSettings({ filledWeeks: keep })
}

export const clearWeek = (dateKeys: string[]) => {
  const plan = { ...state.plan }
  dateKeys.forEach((k) => delete plan[k])
  commit({ ...state, plan })
}

// ---------- Bedømmelser ----------
/** Én persons bedømmelse af en ret. null fjerner den */
export const rateRecipe = (recipeId: string, person: string, rating: Rating | null) => {
  const all = { ...(state.settings.ratings ?? {}) }
  const mine = { ...(all[recipeId] ?? {}) }
  if (rating) mine[person] = rating
  else delete mine[person]
  if (Object.keys(mine).length) all[recipeId] = mine
  else delete all[recipeId]
  updateSettings({ ratings: all })
}

let tasteCache: { recipes: Recipe[]; ratings: Settings['ratings']; plan: MealPlan; day: string; out: ReturnType<typeof buildTaste> } | null = null

/** Husstandens smag lige nu: bedømmelser og retter der har været på madplanen før i dag */
export const useTaste = () =>
  useData((d) => {
    const recipes = allRecipes(d)
    const day = todayKey()
    const c = tasteCache
    if (c && c.recipes === recipes && c.ratings === d.settings.ratings && c.plan === d.plan && c.day === day) return c.out
    const out = buildTaste(recipes, d.settings.ratings, d.plan, day)
    tasteCache = { recipes, ratings: d.settings.ratings, plan: d.plan, day, out }
    return out
  })

// ---------- Indkøb ----------
/** Erstatter varer fra madplanen, men beholder manuelle varer og afkrydsninger */
export const generateShopping = (dateKeys: string[]): { added: number; skipped: string[] } => {
  const skipped = new Set<string>()
  // Det, I har derhjemme (køleskab, skab, fryser, basisvarer), kommer ikke med
  const atHomeNow = homeChecker()
  const fresh = buildPlanItems(state.plan, allRecipes(state), dateKeys, pantryOf(state.settings), skipped).filter((i) => {
    if (!atHomeNow(i.name)) return true
    skipped.add(i.name.toLowerCase())
    return false
  })
  const checkedNames = new Set(
    state.shopping.filter((i) => i.source === 'plan' && i.checked).map((i) => i.name.toLowerCase()),
  )
  // Madpakker til dem, der har madpakke med på dagene
  for (const l of lunchboxItems(state.settings.people, dateKeys)) {
    const same = fresh.find((i) => i.name.toLowerCase() === l.name && i.unit === l.unit)
    if (same) same.amount = (same.amount ?? 0) + l.amount
    else fresh.push({ id: uid(), ...l, aisle: guessAisle(l.name), checked: false, source: 'plan' })
  }
  // Basisvarer, der skal med hver gang
  const manual = state.shopping.filter((i) => i.source === 'manual')
  const have = new Set([...fresh, ...manual].map((i) => i.name.toLowerCase()))
  for (const st of staplesOf(state.settings)) {
    if (!st.auto) continue
    const ing = parseIngredientLine(st.line)
    if (have.has(ing.name.toLowerCase())) continue
    have.add(ing.name.toLowerCase())
    fresh.push({ id: uid(), name: ing.name, amount: ing.amount, unit: ing.unit, aisle: stapleAisle(st), checked: false, source: 'plan' })
  }
  const planItems = fresh.map((i) => ({ ...i, checked: checkedNames.has(i.name.toLowerCase()) }))
  const shopFor = dateKeys.filter((k) => state.plan[k]?.recipeId)
  commit({ ...state, shopping: [...planItems, ...manual], settings: { ...state.settings, shopFor } })
  const listed = new Set(planItems.map((i) => i.name.toLowerCase()))
  return { added: planItems.length, skipped: [...skipped].filter((n) => !listed.has(n)).sort() }
}

export const settingsNow = () => state.settings
export const shoppingNow = () => state.shopping
export const pantryOf = (s: Settings): string[] => s.pantry ?? DEFAULT_PANTRY
/**
 * Har I det derhjemme? Køleskab, skabet, fryseren og basisvarer, der ikke står på indkøbslisten.
 * Så kommer det ikke på listen, når en ret lægges på (Kenneth 27/12)
 */
export const homeWords = (s: Settings = state.settings, shopping = state.shopping): string[] => {
  const listed = new Set(shopping.filter((i) => !i.checked).map((i) => i.name.toLowerCase()))
  return [
    ...homeOf(s),
    ...staplesFor(s).filter((x) => x.group === 'mad').map((x) => parseIngredientLine(x.line).name.toLowerCase()).filter((n) => !listed.has(n)),
    ...(s.freezer ?? []).map((it) => freezerTerm(it.line)).filter((t): t is string => !!t),
  ]
}
export const homeChecker = (s: Settings = state.settings, shopping = state.shopping) => {
  const words = homeWords(s, shopping)
  return (name: string) => words.find((w) => homeHas(name, w))
}
/** "Du har pasta": varer, hvor I har overbegrebet derhjemme. Navn → overbegreb */
export const parentSwaps = (names: string[]): Map<string, string> => {
  const words = homeWords()
  const out = new Map<string, string>()
  for (const n of names) {
    const p = parentAtHome(n, words)
    if (p) out.set(n, p)
  }
  return out
}
export const setPantry = (pantry: string[] | undefined) => updateSettings({ pantry })

export const setFreezer = (freezer: FreezerItem[]) => updateSettings({ freezer })
export const setFridge = (fridge: string[]) => {
  forgetOld('fridge', fridge)
  updateSettings({ fridge })
}
export const setCupboard = (cupboard: string[]) => {
  forgetOld('cupboard', cupboard)
  updateSettings({ cupboard })
}

// ---------- Basisvarer ----------
export const staplesOf = (s: Settings): Staple[] => staplesFor(s)
export const setStapleEdits = (e: { staplesAdded?: Staple[]; staplesRemoved?: string[]; staplesAuto?: string[] }) => {
  const cur = stapleEdits(state.settings)
  updateSettings({ staples: undefined, staplesAdded: cur.added, staplesRemoved: cur.removed, staplesAuto: cur.auto, ...e })
}
export const resetStaples = () => updateSettings({ staples: undefined, staplesAdded: undefined, staplesRemoved: undefined, staplesAuto: undefined })

export const addShoppingItem = (item: Omit<ShoppingItem, 'id' | 'checked' | 'source'>) =>
  commit({ ...state, shopping: [...state.shopping, { ...item, id: uid(), checked: false, source: 'manual' }] })

export const toggleShoppingItem = (id: string, by?: string) =>
  commit({ ...state, shopping: state.shopping.map((i) => (i.id === id ? { ...i, checked: !i.checked, checkedBy: i.checked ? undefined : by } : i)) })

export const removeShoppingItem = (id: string) =>
  commit({ ...state, shopping: state.shopping.filter((i) => i.id !== id) })

export const clearChecked = () => commit({ ...state, shopping: state.shopping.filter((i) => !i.checked) })
export const clearShopping = () => commit({ ...state, shopping: [], settings: { ...state.settings, shopFor: undefined, shopRecipes: undefined } })
/**
 * Tag en rets varer af indkøbslisten (Kenneth 28/12). day er dagen i madplanen; uden day er retten lagt på fra opskriften.
 * Madplanen ændres ikke. Returnerer, hvor mange varer der røg, og en fortryd
 */
export const removeDishItems = (recipeId: string, day?: string): { removed: number; less: number; undo: () => void } => {
  const old = state.shopping
  const { shopFor, shopRecipes } = state.settings
  const recipes = allRecipes(state)
  const recipe = recipes.find((r) => r.id === recipeId)
  let list = old
  let days = shopFor
  if (day) {
    const items = (keys: string[]) => buildPlanItems(state.plan, recipes, keys, pantryOf(state.settings))
    days = (shopFor ?? []).filter((k) => k !== day)
    list = withoutDish(list, items(shopFor ?? []), items(days))
  }
  if (recipe && shopRecipes?.includes(recipeId)) list = withoutRecipe(list, recipe)
  // En fast basisvare, som retten dækkede, skal stadig købes
  const names = (l: ShoppingItem[]) => new Set(l.map((i) => i.name.toLowerCase()))
  const had = names(old)
  const has = names(list)
  for (const st of staplesOf(state.settings)) {
    const ing = parseIngredientLine(st.line)
    const n = ing.name.toLowerCase()
    if (!st.auto || !had.has(n) || has.has(n)) continue
    list = [...list, { id: uid(), name: ing.name, amount: ing.amount, unit: ing.unit, aisle: stapleAisle(st), checked: false, source: 'plan' }]
  }
  const added = list.filter((i) => !old.some((o) => o.id === i.id)).map((i) => i.id)
  const touched = old.filter((o) => !list.includes(o))
  commit({ ...state, shopping: list, settings: { ...state.settings, shopFor: days, shopRecipes: shopRecipes?.filter((x) => x !== recipeId) } })
  return {
    less: touched.filter((o) => list.some((i) => i.id === o.id)).length,
    removed: touched.filter((o) => !list.some((i) => i.id === o.id)).length - added.length,
    // Det, der er sket med listen siden, bliver stående
    undo: () => {
      const back = new Map(touched.map((i) => [i.id, i]))
      const now = state.shopping.filter((i) => !added.includes(i.id)).map((i) => (back.has(i.id) ? { ...back.get(i.id)!, checked: i.checked, checkedBy: i.checkedBy } : i))
      const gone = touched.filter((i) => !now.some((x) => x.id === i.id))
      commit({ ...state, shopping: [...now, ...gone], settings: { ...state.settings, shopFor, shopRecipes } })
    },
  }
}
export const addShopRecipe = (id: string) =>
  commit({ ...state, settings: { ...state.settings, shopRecipes: [...(state.settings.shopRecipes ?? []).filter((x) => x !== id), id] } })

// ---------- Profil ----------
export const updateSettings = (s: Partial<Settings>) => commit({ ...state, settings: { ...state.settings, ...s } })

// ---------- Egne tilbud ----------
export const addCustomOffer = (o: Omit<CustomOffer, 'id'>) =>
  updateSettings({ customOffers: [...(state.settings.customOffers ?? []), { ...o, id: uid() }] })

export const removeCustomOffer = (id: string) =>
  updateSettings({ customOffers: (state.settings.customOffers ?? []).filter((o) => o.id !== id) })

/** Fjern tilbud der er udløbet for mere end en uge siden, så listen ikke vokser */
export const pruneCustomOffers = () => {
  const cutoff = toKey(addDays(new Date(), -7))
  const list = state.settings.customOffers ?? []
  const keep = list.filter((o) => !o.validTo || o.validTo >= cutoff)
  if (keep.length !== list.length) updateSettings({ customOffers: keep })
}

export const exportData = () =>
  JSON.stringify({ ...state, settings: { ...state.settings, fridge: fridgeOf(state.settings), cupboard: cupboardOf(state.settings) } }, null, 2)

export const importData = (json: string) => {
  const parsed = JSON.parse(json) as AppData
  if (!parsed || !Array.isArray(parsed.recipes)) throw new Error('Ugyldig fil')
  // Kopier fra før 28/12 kender ikke køleskab og skab. Så beholdes det, der står der nu
  const { fridge, cupboard } = state.settings
  commit({ ...defaults(), ...parsed, settings: { fridge, cupboard, ...defaults().settings, ...parsed.settings } })
}

export const resetData = () => {
  clearOldHome()
  commit(defaults())
}

/** Ved log ud: enheden starter forfra, og næste login venter på kontoens data, før noget udfyldes */
export const forgetData = () => {
  resetData()
  remoteSeen = false
}

/** Tomme data uden eksempelopskrifter, bruges når man forlader en husstand */
export const emptyData = (): AppData => ({ ...defaults(), recipes: [] })

// ---------- Husstandens madplan fra regnearket ----------
/**
 * Lægger husstandens egen madplan ind i kalenderen. Dage fra i dag og frem, som er tomme
 * eller kun har et automatisk forslag, udfyldes. Dage en person selv har valgt røres ikke.
 * entries: dato → opskrift-id, eller "!tekst" for en dag med en note.
 */
export const importPlanEntries = (entries: Record<string, string>) => {
  const today = todayKey()
  const known = new Set(allRecipes(state).map((r) => r.id))
  const plan = { ...state.plan }
  let n = 0
  for (const [k, v] of Object.entries(entries)) {
    if (k < today) continue
    const cur = plan[k]
    if (cur && !cur.auto) continue
    const servings = defaultPortions(state.settings)
    if (v.startsWith('!')) plan[k] = { note: v.slice(1), servings }
    else if (known.has(canonicalId(v))) plan[k] = { recipeId: canonicalId(v), servings }
    else continue
    n++
  }
  if (n) commit({ ...state, plan })
  return n
}

// ---------- Fravær ----------
export const AWAY_NOTE = 'Ude at spise'

/** Markér at hele husstanden spiser ude. Dagen får ingen ret og kommer ikke på indkøbslisten */
export const markAway = (dateKey: string, title?: string, from: 'calendar' | 'manual' = 'manual') =>
  setMeal(dateKey, { note: AWAY_NOTE, servings: state.settings.defaultServings, away: { from, title } })

/**
 * Fortryd "ude". En markering fra kalenderen huskes som fortrudt, så den ikke kommer igen,
 * og dagen får et nyt forslag.
 */
export const clearAway = (dateKey: string, meal?: PlannedMeal) => {
  const cur = state.plan[dateKey]
  if (cur?.away?.from === 'calendar') {
    const dismissed = new Set(state.settings.awayDismissed ?? [])
    dismissed.add(dateKey)
    const today = todayKey()
    updateSettings({ awayDismissed: [...dismissed].filter((k) => k >= today).sort() })
  }
  if (meal) return setMeal(dateKey, meal)
  // Behold hvem der spiser med, og find en ret til dem
  setMeal(dateKey, cur ? { servings: cur.servings, eaters: cur.eaters, guests: cur.guests, auto: true } : null)
  if (dateKey >= todayKey()) rerollDay(dateKey)
  else setMeal(dateKey, null)
}

/**
 * Læg kalenderens "spiser ude"-aftaler ind i madplanen. found: dato → aftalens titel for de dage
 * kalenderen er læst. Dage en person selv har valgt en ret til, røres ikke (de får et forslag i
 * dagkortet i stedet). Forsvinder aftalen fra kalenderen, fjernes markeringen igen.
 * device: denne telefons id, så en markering kun fjernes af den telefon der satte den.
 */
export const applyAwayFromCalendar = (checked: string[], found: Record<string, string>, device: string) => {
  const today = todayKey()
  const dismissed = new Set(state.settings.awayDismissed ?? [])
  const plan = { ...state.plan }
  const refill: string[] = []
  let changed = false
  for (const k of checked) {
    if (k < today) continue
    const cur = plan[k]
    const title = found[k]
    if (title && !dismissed.has(k)) {
      if (cur?.away) {
        if (cur.away.from === 'calendar' && cur.away.device === device && cur.away.title !== title) {
          plan[k] = { ...cur, away: { from: 'calendar', title, device } }
          changed = true
        }
      } else if (!cur || cur.auto) {
        plan[k] = { note: AWAY_NOTE, servings: state.settings.defaultServings, away: { from: 'calendar', title, device } }
        changed = true
      }
    } else if (!title && cur?.away?.from === 'calendar' && cur.away.device === device) {
      // Kun den telefon der fandt aftalen, kan se at den er væk (de andre læser måske andre kalendere)
      delete plan[k]
      refill.push(k)
      changed = true
    }
  }
  if (changed) commit({ ...state, plan })
  refill.forEach(rerollDay)
}

/**
 * Fødselsdage fra Google Kalender gemmes i husstandens indstillinger (dag og måned), så alle
 * i husstanden ser flaget. Der lægges kun til: en anden telefon læser måske andre kalendere.
 */
export const addCalendarBirthdays = (found: Record<string, string[]>) => {
  const cur = state.settings.birthdays ?? {}
  const next = { ...cur }
  let changed = false
  for (const [key, names] of Object.entries(found)) {
    const md = key.slice(5)
    const list = [...(next[md] ?? [])]
    for (const n of names) {
      if (notAName(n)) continue
      const first = n.toLowerCase().split(' ')[0]
      if (!list.some((x) => x.toLowerCase() === n.toLowerCase() || x.toLowerCase().split(' ')[0] === first)) {
        list.push(n)
        changed = true
      }
    }
    next[md] = list
  }
  if (changed) updateSettings({ birthdays: next })
}

/** Fjern en fødselsdag fra kalenderen igen (fx hvis navnet er læst forkert) */
export const removeCalendarBirthday = (md: string, name: string) => {
  const cur = state.settings.birthdays ?? {}
  const list = (cur[md] ?? []).filter((n) => n !== name)
  const next = { ...cur }
  if (list.length) next[md] = list
  else delete next[md]
  updateSettings({ birthdays: next })
}

// ---------- Faste indkøbsdage ----------
export const updateShopDays = (s: Partial<ShopDays>) => {
  const cur: ShopDays = state.settings.shopDays ?? { days: [], mode: 'butik' }
  const today = todayKey()
  const next = { ...cur, ...s }
  // Ryd gamle undtagelser
  next.skip = next.skip?.filter((k) => k >= today)
  next.extra = next.extra?.filter((k) => k >= today)
  updateSettings({ shopDays: next })
}

// ---------- Kvitteringer ----------
export const saveReceipt = (r: Omit<Receipt, 'id' | 'createdAt'> & { id?: string; createdAt?: number }) => {
  const receipt: Receipt = { ...r, id: r.id ?? uid(), createdAt: r.createdAt ?? Date.now() }
  const list = state.receipts ?? []
  const exists = list.some((x) => x.id === receipt.id)
  const receipts = exists ? list.map((x) => (x.id === receipt.id ? receipt : x)) : [receipt, ...list]
  receipts.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
  commit({ ...state, receipts })
  return receipt.id
}

export const deleteReceipt = (id: string) => commit({ ...state, receipts: (state.receipts ?? []).filter((r) => r.id !== id) })
