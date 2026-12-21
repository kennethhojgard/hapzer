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
  /** Køkkenudstyr retten kræver. Mangler det, gættes det ud fra trin og tags (lib/equipment.ts) */
  equipment?: EquipmentId[]
}

/** Husstandens køkkenmaskiner og redskaber */
export type EquipmentId =
  | 'komfur'
  | 'ovn'
  | 'thermomix'
  | 'grill'
  | 'vaffeljern'
  | 'airfryer'
  | 'blender'
  | 'foodprocessor'
  | 'mikroovn'
  | 'wok'
  | 'gryde-stoebejern'
  | 'riskoger'
  | 'sous-vide'
  | 'pizzaovn'

/** De 14 allergener fødevarer skal mærkes med i EU */
export type Allergen =
  | 'gluten'
  | 'krebsdyr'
  | 'aeg'
  | 'fisk'
  | 'jordnoedder'
  | 'soja'
  | 'maelk'
  | 'noedder'
  | 'selleri'
  | 'sennep'
  | 'sesam'
  | 'sulfit'
  | 'lupin'
  | 'bloeddyr'

/** 'lav' = mest stillesiddende, 'normal' = almindelig hverdag, 'hoej' = fysisk arbejde eller meget sport */
export type ActivityLevel = 'lav' | 'normal' | 'hoej'

/** En person i husstanden. Ligger kun i husstandens data (Supabase), aldrig i koden */
export interface Person {
  id: string
  name: string
  /** YYYY-MM-DD. Alderen regnes ud fra den */
  birthDate?: string
  /** Bruges kun til at skalere portioner for teenagere og voksne */
  sex?: 'k' | 'm'
  activity?: ActivityLevel
  allergens?: Allergen[]
  /** Fravalg fra lib/dislikes.ts, fx 'friske-tomater' eller 'lever' */
  dislikes?: string[]
}

export interface PlannedMeal {
  recipeId?: string
  note?: string
  servings: number
  /** Foreslået automatisk og ikke valgt af en person endnu */
  auto?: boolean
  /** Hvem i husstanden spiser med (person-id'er). Mangler = alle. servings er så deres portioner */
  eaters?: string[]
  /** Gæster ud over husstanden, regnes som voksne */
  guests?: number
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
  /** Personerne i husstanden. Når der er personer, regnes portionerne ud fra deres alder og aktivitet */
  people?: Person[]
  /** Husstandens køkkenudstyr. Mangler = alle opskrifter vises */
  equipment?: EquipmentId[]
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
