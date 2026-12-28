import type { AppData, PlannedMeal, Receipt, Recipe, Settings, ShoppingItem } from '../types'

/** AppData deles op i små rækker, så to telefoner kan rette forskellige ting samtidig. */
export type Kind = 'recipe' | 'plan' | 'shopping' | 'settings' | 'receipt' | 'dish'

/**
 * Kogebogens egne retter (hz-…) ligger kun i appen, ikke i databasen. Så påmindelserne kan sige
 * "I aften: <ret>", lægges et lille udtryk af de planlagte retter op som rækker af typen 'dish'.
 */
export interface DishSnapshot {
  title: string
  timeMinutes?: number
  ingredients: { name: string; leftover?: boolean }[]
}
export const dishSnapshot = (r: Recipe): DishSnapshot => ({ title: r.title, timeMinutes: r.timeMinutes, ingredients: r.ingredients.map((i) => (i.leftover ? { name: i.name, leftover: true } : { name: i.name })) })

export interface Entry {
  kind: Kind
  id: string
  data: unknown
  deleted?: boolean
}

export const entryKey = (kind: Kind, id: string) => `${kind}:${id}`

export function toEntryMap(d: AppData): Map<string, Entry> {
  const m = new Map<string, Entry>()
  for (const r of d.recipes) m.set(entryKey('recipe', r.id), { kind: 'recipe', id: r.id, data: r })
  for (const [k, v] of Object.entries(d.plan)) m.set(entryKey('plan', k), { kind: 'plan', id: k, data: v })
  for (const s of d.shopping) m.set(entryKey('shopping', s.id), { kind: 'shopping', id: s.id, data: s })
  m.set(entryKey('settings', 'settings'), { kind: 'settings', id: 'settings', data: d.settings })
  for (const r of d.receipts ?? []) m.set(entryKey('receipt', r.id), { kind: 'receipt', id: r.id, data: r })
  return m
}

/** Hvilke rækker er ændret, tilføjet eller fjernet mellem to versioner af data */
export function diff(prev: AppData, next: AppData): Entry[] {
  const a = toEntryMap(prev)
  const b = toEntryMap(next)
  const out: Entry[] = []
  for (const [k, e] of b) {
    const old = a.get(k)
    // Objekter er uforanderlige i store.ts, så samme reference betyder uændret.
    if (!old || (old.data !== e.data && JSON.stringify(old.data) !== JSON.stringify(e.data))) out.push(e)
  }
  for (const [k, e] of a) if (!b.has(k)) out.push({ ...e, data: null, deleted: true })
  return out
}

/** Læg ændringer oven i eksisterende data. Rækkefølgen bevares, nye ting kommer til sidst. */
export function applyEntries(base: AppData, changes: Entry[]): AppData {
  let recipes = base.recipes
  let shopping = base.shopping
  let plan = base.plan
  let settings = base.settings
  let receipts = base.receipts ?? []
  for (const c of changes) {
    if (c.kind === 'recipe') {
      const rest = recipes.filter((r) => r.id !== c.id)
      if (c.deleted) recipes = rest
      else {
        const r = c.data as Recipe
        const i = recipes.findIndex((x) => x.id === c.id)
        recipes = i >= 0 ? recipes.map((x) => (x.id === c.id ? r : x)) : [r, ...rest]
      }
    } else if (c.kind === 'shopping') {
      if (c.deleted) shopping = shopping.filter((s) => s.id !== c.id)
      else {
        const s = c.data as ShoppingItem
        shopping = shopping.some((x) => x.id === c.id) ? shopping.map((x) => (x.id === c.id ? s : x)) : [...shopping, s]
      }
    } else if (c.kind === 'plan') {
      plan = { ...plan }
      if (c.deleted) delete plan[c.id]
      else plan[c.id] = c.data as PlannedMeal
    } else if (c.kind === 'settings' && !c.deleted) {
      settings = { ...settings, ...(c.data as Settings) }
    } else if (c.kind === 'receipt') {
      const rest = receipts.filter((r) => r.id !== c.id)
      receipts = c.deleted ? rest : sortReceipts([...rest, c.data as Receipt])
    }
  }
  return { ...base, recipes, shopping, plan, settings, receipts }
}

/** Byg hele husstandens data ud fra rækkerne i databasen */
export function fromEntries(rows: Entry[], fallbackSettings: Settings): AppData {
  const live = rows.filter((r) => !r.deleted)
  const recipes = live
    .filter((r) => r.kind === 'recipe')
    .map((r) => r.data as Recipe)
    .sort((a, b) => b.createdAt - a.createdAt)
  const shopping = live.filter((r) => r.kind === 'shopping').map((r) => r.data as ShoppingItem)
  const plan: AppData['plan'] = {}
  for (const r of live) if (r.kind === 'plan') plan[r.id] = r.data as PlannedMeal
  const s = live.find((r) => r.kind === 'settings')
  const receipts = sortReceipts(live.filter((r) => r.kind === 'receipt').map((r) => r.data as Receipt))
  return { version: 1, recipes, plan, shopping, settings: { ...fallbackSettings, ...((s?.data as Settings) ?? {}) }, receipts }
}

/** Nyeste kvittering først */
export const sortReceipts = (list: Receipt[]) =>
  [...list].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
