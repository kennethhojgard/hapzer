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

/** Hovedingrediens, bruges til variation og sundhed i madplanen */
export type Protein = 'okse' | 'svin' | 'lam' | 'kylling' | 'fisk' | 'skaldyr' | 'vegetar'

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
  /** Gættes ud fra ingredienserne, hvis den mangler */
  protein?: Protein
  /** 1 = hygge, 2 = almindelig, 3 = let og sund */
  health?: 1 | 2 | 3
  /** Måneder (1-12) hvor retten hører til, fx julemad. Tom = hele året */
  months?: number[]
  /** Fra Hapzers egen kogebog */
  builtin?: boolean
  /** Link til den fulde opskrift, fx på Cookidoo */
  url?: string
  /** Kan laves i Thermomix (typisk en Cookidoo-opskrift) */
  thermomix?: boolean
  /** Foto af retten (nedskaleret JPEG som data-URL) eller et billed-link */
  image?: string
}

export interface PlannedMeal {
  recipeId?: string
  note?: string
  servings: number
  /** Foreslået automatisk og ikke valgt af en person endnu */
  auto?: boolean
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
  planPrefs?: Partial<PlanPrefs>
  /** Standardopskrifter man har slettet */
  hiddenRecipes?: string[]
  /** Uger (mandagens dato) der allerede er præudfyldt */
  filledWeeks?: string[]
  /** Tilbud husstanden selv har tastet ind fra ugens aviser */
  customOffers?: CustomOffer[]
  /** Postnummer til madspild-tilbud fra Netto, Føtex og Bilka */
  offerZip?: string
  /** Bedømmelser: opskrift-id → person → bedømmelse. Madplanen lærer husstandens smag heraf */
  ratings?: Record<string, Record<string, Rating>>
}

/** 1 = nej tak, 2 = god, 3 = elsker den */
export type Rating = 1 | 2 | 3

export interface CustomOffer {
  id: string
  /** Varen, fx "Hakket oksekød" */
  name: string
  /** Kr. for hele mængden */
  price: number
  amount?: number
  /** g, kg, ml, l, stk */
  unit?: string
  /** Kæde-id eller butiksnavn */
  chain?: string
  /** YYYY-MM-DD, sidste dag tilbuddet gælder */
  validTo?: string
}

export interface PlanPrefs {
  /** Kr. til aftensmad pr. uge for hele husstanden */
  weeklyBudget: number
  fishDays: number
  veggieDays: number
  maxRedMeatDays: number
  /** Max tilberedningstid mandag-torsdag */
  weekdayMaxMinutes: number
  /** 0 = ligeglad, 1 = lidt, 2 = meget */
  healthFocus: 0 | 1 | 2
  /** Ord der ikke må indgå, fx "svampe" eller "koriander" */
  avoid: string[]
  /** Antal retter pr. uge I ikke har smagt før */
  newPerWeek: number
}

export interface AppData {
  version: 1
  recipes: Recipe[]
  plan: MealPlan
  shopping: ShoppingItem[]
  settings: Settings
}
