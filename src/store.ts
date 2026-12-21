import { useSyncExternalStore } from 'react'
import type { AppData, MealPlan, PlannedMeal, Recipe, Settings, ShoppingItem } from './types'
import { seedRecipes } from './seed'
import { uid } from './lib/id'
import { buildPlanItems } from './lib/ingredients'

/**
 * Datalagring. Alt går gennem dette modul. Data gemmes altid i localStorage,
 * så appen virker uden net, og sync/ sender ændringer videre til husstanden.
 */
const KEY = 'hapzer:data:v1'

const defaults = (): AppData => ({
  version: 1,
  recipes: seedRecipes(),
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
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* fx privat browsing */
  }
  listeners.forEach((l) => l())
  if (origin === 'local') onLocalCommit?.(prev, next)
}

/** Data fra husstanden (Supabase). Sendes ikke tilbage igen. */
export const applyRemote = (next: AppData) => commit(next, 'remote')

window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    state = load()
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
  commit({ ...state, recipes: state.recipes.filter((r) => r.id !== id), plan })
}

export const toggleFavorite = (id: string) =>
  commit({ ...state, recipes: state.recipes.map((r) => (r.id === id ? { ...r, favorite: !r.favorite } : r)) })

// ---------- Madplan ----------
export const setMeal = (dateKey: string, meal: PlannedMeal | null) => {
  const plan = { ...state.plan }
  if (meal) plan[dateKey] = meal
  else delete plan[dateKey]
  commit({ ...state, plan })
}

/**
 * Fyld tomme dage med retter, og undgå gentagelser og samme køkken to dage i træk.
 * Retter brugt de seneste 14 dage nedprioriteres.
 */
export const suggestWeek = (dateKeys: string[]) => {
  const { recipes, plan, settings } = state
  if (!recipes.length) return
  const recent = new Set(
    Object.entries(plan)
      .filter(([k]) => {
        const diff = (Date.parse(dateKeys[0]) - Date.parse(k)) / 86400000
        return diff > 0 && diff <= 14
      })
      .map(([, v]) => v.recipeId),
  )
  const used = new Set(dateKeys.map((k) => plan[k]?.recipeId).filter(Boolean))
  const next = { ...plan }
  let lastCuisine = ''
  for (const k of dateKeys) {
    const existing = next[k]
    if (existing?.recipeId || existing?.note) {
      lastCuisine = recipes.find((r) => r.id === existing.recipeId)?.cuisine ?? ''
      continue
    }
    const score = (r: Recipe) =>
      (used.has(r.id) ? 100 : 0) +
      (recent.has(r.id) ? 10 : 0) +
      (r.cuisine === lastCuisine ? 5 : 0) -
      (r.favorite ? 2 : 0) +
      Math.random() * 4
    const pick = [...recipes].sort((a, b) => score(a) - score(b))[0]
    used.add(pick.id)
    lastCuisine = pick.cuisine
    next[k] = { recipeId: pick.id, servings: settings.defaultServings }
  }
  commit({ ...state, plan: next })
}

export const clearWeek = (dateKeys: string[]) => {
  const plan = { ...state.plan }
  dateKeys.forEach((k) => delete plan[k])
  commit({ ...state, plan })
}

// ---------- Indkøb ----------
/** Erstatter varer fra madplanen, men beholder manuelle varer og afkrydsninger */
export const generateShopping = (dateKeys: string[]) => {
  const fresh = buildPlanItems(state.plan, state.recipes, dateKeys)
  const checkedNames = new Set(
    state.shopping.filter((i) => i.source === 'plan' && i.checked).map((i) => i.name.toLowerCase()),
  )
  const planItems = fresh.map((i) => ({ ...i, checked: checkedNames.has(i.name.toLowerCase()) }))
  commit({ ...state, shopping: [...planItems, ...state.shopping.filter((i) => i.source === 'manual')] })
  return planItems.length
}

export const addShoppingItem = (item: Omit<ShoppingItem, 'id' | 'checked' | 'source'>) =>
  commit({ ...state, shopping: [...state.shopping, { ...item, id: uid(), checked: false, source: 'manual' }] })

export const toggleShoppingItem = (id: string) =>
  commit({ ...state, shopping: state.shopping.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)) })

export const removeShoppingItem = (id: string) =>
  commit({ ...state, shopping: state.shopping.filter((i) => i.id !== id) })

export const clearChecked = () => commit({ ...state, shopping: state.shopping.filter((i) => !i.checked) })
export const clearShopping = () => commit({ ...state, shopping: [] })

// ---------- Profil ----------
export const updateSettings = (s: Partial<Settings>) => commit({ ...state, settings: { ...state.settings, ...s } })

export const exportData = () => JSON.stringify(state, null, 2)

export const importData = (json: string) => {
  const parsed = JSON.parse(json) as AppData
  if (!parsed || !Array.isArray(parsed.recipes)) throw new Error('Ugyldig fil')
  commit({ ...defaults(), ...parsed })
}

export const resetData = () => commit(defaults())

/** Tomme data uden eksempelopskrifter, bruges når man forlader en husstand */
export const emptyData = (): AppData => ({ ...defaults(), recipes: [] })
