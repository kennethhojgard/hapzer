export type Aisle =
  | 'frugt-groent'
  | 'koed-fisk'
  | 'mejeri'
  | 'broed'
  | 'kolonial'
  | 'frost'
  | 'krydderier'
  | 'drikke'
  | 'husholdning'
  | 'andet'

export interface Ingredient {
  name: string
  amount?: number
  unit?: string
}

export interface Recipe {
  id: string
  title: string
  cuisine: string
  servings: number
  timeMinutes: number
  ingredients: Ingredient[]
  steps: string[]
  tags: string[]
  favorite: boolean
  createdAt: number
}

export interface PlannedMeal {
  recipeId?: string
  note?: string
  servings: number
}

/** Nøgle: dato som YYYY-MM-DD */
export type MealPlan = Record<string, PlannedMeal>

export interface ShoppingItem {
  id: string
  name: string
  amount?: number
  unit?: string
  aisle: Aisle
  checked: boolean
  source: 'plan' | 'manual'
}

export interface Settings {
  householdName: string
  defaultServings: number
  members: string[]
}

export interface AppData {
  version: 1
  recipes: Recipe[]
  plan: MealPlan
  shopping: ShoppingItem[]
  settings: Settings
}
