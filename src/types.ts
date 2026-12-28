import type { ThemeId } from './lib/themes'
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
  /**
   * Rester fra en tidligere ret, fx "kylling". Tæller med i prisen og på
   * indkøbslisten, medmindre en ret med det navn står i madplanen dagene før.
   */
  leftover?: string
  /** Resten skal gemmes rå, fx köftefars til arayes, der steges i brødet */
  leftoverRaw?: boolean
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
  /** Livretter (opskrift-id'er). Vælges automatisk på personens fødselsdag */
  favoriteRecipes?: string[]
  /** Ugedage med frokost fra husstandens køkken: madpakke eller hjemmearbejde (1 = mandag … 5 = fredag). Tom = madordning eller kantine */
  lunchbox?: number[]
  /** Ferier og fridage uden frokost hjemmefra (YYYY-MM-DD, til og med). Helligdage springes altid over */
  lunchOff?: { from: string; to: string }[]
  /** Ven eller familie uden for husstanden. Spiser kun med, når de er valgt på dagen */
  friend?: boolean
  /** Fx mormor eller nabo. Kun for venner og familie, deles ikke med vennen */
  relation?: { type: string; /** Person-id'er i husstanden, relationen gælder */ of?: string[] }
  /** Hemmelig nøgle til linket, hvor vennen selv retter sine præferencer (tabellen friend_profiles) */
  shareToken?: string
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
  /** Hele husstanden spiser ude: ingen madlavning og ingen indkøb til dagen */
  away?: { from: 'calendar' | 'manual'; title?: string; /** Telefonen hvis kalender fandt aftalen */ device?: string }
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
  /** Hvem der lagde varen i kurven (vises i "Jeg handler nu") */
  checkedBy?: string
  /** Opskriften, varen blev lagt på fra, så rettens varer kan tages af igen */
  recipeId?: string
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
  /** Mandage for uger, som husstanden har godkendt i søndagsoverblikket */
  approvedWeeks?: string[]
  /** Indstillinger for én uge (mandag → ændringer i forhold til planPrefs), fra "Tilpas ugen" */
  weekPrefs?: Record<string, Partial<PlanPrefs>>
  /** Retter, der er skiftet ud med "byt ret" (mandag → opskrifts-id'er), så de ikke kommer igen samme uge */
  skippedRecipes?: Record<string, string[]>
  /** Tilbud husstanden selv har tastet ind fra ugens aviser */
  customOffers?: CustomOffer[]
  /** Postnummer til madspild-tilbud fra Netto, Føtex og Bilka */
  offerZip?: string
  /** Bedømmelser: opskrift-id → person → bedømmelse. Madplanen lærer husstandens smag heraf */
  ratings?: Record<string, Record<string, Rating>>
  /** Personerne i husstanden. Når der er personer, regnes portionerne ud fra deres alder og aktivitet */
  people?: Person[]
  /** Venner og familie med deres præferencer. Vælges som spisende på en dag */
  friends?: Person[]
  /** Husstandens køkkenudstyr. Mangler = alle opskrifter vises */
  equipment?: EquipmentId[]
  /** Faste indkøbsdage */
  shopDays?: ShopDays
  /** Mine butikker: kæde-id'er man handler i fysisk, og nethandler (chains.ts) */
  stores?: { physical?: string[]; online?: string[] }
  /** Fødselsdage fundet i Google Kalender: "MM-DD" → navne. Vises som flag i madplanen */
  birthdays?: Record<string, string[]>
  /** Dage hvor en automatisk "ude"-markering fra kalenderen er fortrudt */
  awayDismissed?: string[]
  /** Basisvarer, fx "2 l mælk". auto = kommer med, når listen hentes fra madplanen. Mangler = standardlisten */
  staples?: Staple[]
  /** Basisvarer husstanden selv har tilføjet */
  staplesAdded?: Staple[]
  /** Standard-basisvarer husstanden har fjernet (navne, små bogstaver) */
  staplesRemoved?: string[]
  /** Basisvarer der kommer med hver gang, listen hentes fra madplanen (navne) */
  staplesAuto?: string[]
  /** Varer man altid har hjemme (salt, olie …). Kommer ikke med fra madplanen. Mangler = standardlisten */
  pantry?: string[]
  /** Det der ligger i fryseren, ældst først. Deles i husstanden */
  freezer?: FreezerItem[]
  /** Det husstanden har skrevet under Køleskab i Derhjemme (små bogstaver). Læses med fridgeOf i lib/fridge.ts */
  fridge?: string[]
  /** Det samme for Skabet. Læses med cupboardOf */
  cupboard?: string[]
  /** Dagene (YYYY-MM-DD), indkøbslisten sidst blev lavet ud fra med "Fra madplan" */
  shopFor?: string[]
  /** Retter lagt på indkøbslisten direkte fra en opskrift (vises i "Du handler ind til") */
  shopRecipes?: string[]
}

export interface FreezerItem {
  /** Fx "500 g hakket oksekød" */
  line: string
  /** Dato den kom i fryseren, YYYY-MM-DD */
  added: string
}

export interface Staple {
  line: string
  auto?: boolean
  /** Gruppe og undergruppe i lib/staples.ts, fx 'mad' og 'smag' */
  group?: 'mad' | 'hygiejne' | 'rengoering' | 'praktisk'
  sub?: string
}

export interface ShopDays {
  /** Ugedage (0 = søndag … 6 = lørdag) */
  days: number[]
  /** I butik eller online (levering) */
  mode: 'butik' | 'online'
  /**
   * Er varerne hjemme til aftensmaden samme dag? Butik: ja som standard. Online: nej som standard,
   * så turen dækker fra dagen efter og til og med næste indkøbsdag.
   */
  sameEvening?: boolean
  /** Faste dage der springes over (YYYY-MM-DD) */
  skip?: string[]
  /** Ekstra indkøbsdage (YYYY-MM-DD) */
  extra?: string[]
}

/** En kvittering eller et manuelt indtastet indkøb */
export interface Receipt {
  id: string
  /** YYYY-MM-DD */
  date: string
  store?: string
  /** Hvad der blev betalt i alt */
  total: number
  items: ReceiptItem[]
  /** wallet = hentet automatisk fra Google Wallet i Android-appen */
  source: 'scan' | 'manual' | 'wallet'
  createdAt: number
}

export interface ReceiptItem {
  /** Teksten som den står på bonen, fx "HK. OKSEKØD 8-12%" */
  text: string
  /** Betalt for linjen (efter rabat) */
  price: number
  /** Antal eller kg */
  qty?: number
  unit?: 'stk' | 'kg' | 'g' | 'l'
  /** Varen i Hapzers prisliste, fx "hakket oksekød" */
  key?: string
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
  healthFocus: number // 0, 1 eller 2 i indstillingerne. "Sundere uge" bruger midlertidigt mere
  /** Ord der ikke må indgå, fx "svampe" eller "koriander" */
  avoid: string[]
  /** Antal retter pr. uge I ikke har smagt før */
  newPerWeek: number
  /** Økologi: 0 = ligeglad, 1 = det vigtigste, 2 = mest muligt */
  organic?: 0 | 1 | 2
  /** Faste temadage: ugedag (0 = søndag) → tema, fx fiskefredag */
  themeDays?: Partial<Record<number, ThemeId>>
}

export interface AppData {
  version: 1
  recipes: Recipe[]
  plan: MealPlan
  shopping: ShoppingItem[]
  settings: Settings
  /** Kvitteringer, nyeste først */
  receipts?: Receipt[]
}
