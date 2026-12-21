import type { MealPlan, Rating, Recipe } from '../types'
import { proteinOf } from './planner'

/**
 * Husstandens smag. Bygges ud fra bedømmelserne (nej tak / god / elsker) og ud fra
 * hvilke retter der har været på madplanen før. Madplanen bruger den til at vælge
 * flere af det I kan lide, undgå det I ikke vil have igen, og finde nye retter.
 */
export type Ratings = Record<string, Record<string, Rating>>

export const ratingLabels: Record<Rating, string> = { 1: 'Nej tak', 2: 'God', 3: 'Elsker' }
export const ratingEmoji: Record<Rating, string> = { 1: '👎', 2: '👍', 3: '❤️' }

export interface Taste {
  /** Strafpoint for en ret: negativ = vælg oftere, positiv = undgå */
  recipePenalty: (r: Recipe) => number
  /** Retter husstanden har spist eller bedømt */
  tried: Set<string>
  /** Køkkener husstanden har prøvet */
  triedCuisines: Set<string>
  /** Antal bedømmelser i alt */
  count: number
}

// Hvad en enkelt persons bedømmelse betyder for madplanen
const weight: Record<Rating, number> = { 1: 25, 2: -2, 3: -5 }

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

/** Gennemsnit for en ret, 1-3. undefined hvis ingen har bedømt den */
export const averageRating = (ratings: Ratings | undefined, id: string) => {
  const v = Object.values(ratings?.[id] ?? {})
  return v.length ? mean(v) : undefined
}

/** Favorit = hjerte på opskriften, eller husstanden har givet den "Elsker" */
export const isFavorite = (r: Recipe, ratings: Ratings | undefined) => r.favorite || (averageRating(ratings, r.id) ?? 0) >= 2.5

export function buildTaste(recipes: Recipe[], ratings: Ratings | undefined, plan: MealPlan, beforeKey: string): Taste {
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const tried = new Set<string>()
  for (const [k, m] of Object.entries(plan)) if (m.recipeId && k < beforeKey) tried.add(m.recipeId)

  // Hvor godt kan husstanden lide et køkken eller en slags kød. Få bedømmelser tæller mindre
  const cuisineVotes = new Map<string, number[]>()
  const proteinVotes = new Map<string, number[]>()
  const direct = new Map<string, number>()
  let count = 0
  for (const [id, byPerson] of Object.entries(ratings ?? {})) {
    const values = Object.values(byPerson)
    if (!values.length) continue
    tried.add(id)
    count += values.length
    direct.set(id, mean(values.map((v) => weight[v])))
    const r = byId.get(id)
    if (!r) continue
    const lean = values.map((v) => v - 2) // -1, 0 eller 1
    cuisineVotes.set(r.cuisine, [...(cuisineVotes.get(r.cuisine) ?? []), ...lean])
    const p = proteinOf(r)
    proteinVotes.set(p, [...(proteinVotes.get(p) ?? []), ...lean])
  }
  const affinity = (votes?: number[]) => (votes?.length ? (mean(votes) * votes.length) / (votes.length + 2) : 0)

  const triedCuisines = new Set<string>()
  for (const id of tried) {
    const r = byId.get(id)
    if (r) triedCuisines.add(r.cuisine)
  }

  const recipePenalty = (r: Recipe) => {
    const d = direct.get(r.id)
    if (d != null) return d
    return -(affinity(cuisineVotes.get(r.cuisine)) * 3 + affinity(proteinVotes.get(proteinOf(r))) * 2)
  }
  return { recipePenalty, tried, triedCuisines, count }
}
