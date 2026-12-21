import type { EquipmentId, Recipe } from '../types'

/** Køkkenudstyr man kan vælge på profilen, i den rækkefølge det vises */
export const EQUIPMENT: { id: EquipmentId; label: string; emoji: string }[] = [
  { id: 'komfur', label: 'Komfur', emoji: '🔥' },
  { id: 'ovn', label: 'Ovn', emoji: '♨️' },
  { id: 'thermomix', label: 'Thermomix', emoji: '🥣' },
  { id: 'grill', label: 'Grill', emoji: '🍖' },
  { id: 'vaffeljern', label: 'Vaffeljern', emoji: '🧇' },
  { id: 'airfryer', label: 'Airfryer', emoji: '🍟' },
  { id: 'blender', label: 'Blender eller stavblender', emoji: '🥤' },
  { id: 'foodprocessor', label: 'Foodprocessor', emoji: '🔪' },
  { id: 'mikroovn', label: 'Mikroovn', emoji: '📦' },
  { id: 'wok', label: 'Wok', emoji: '🥘' },
  { id: 'gryde-stoebejern', label: 'Støbejernsgryde', emoji: '🍲' },
  { id: 'riskoger', label: 'Riskoger', emoji: '🍚' },
  { id: 'sous-vide', label: 'Sous vide', emoji: '🌡️' },
  { id: 'pizzaovn', label: 'Pizzaovn', emoji: '🍕' },
]

export const equipmentLabel = (id: EquipmentId) => EQUIPMENT.find((e) => e.id === id)?.label ?? id

/**
 * Hvad retten kræver, hvis den ikke selv siger det. Gættet ud fra fremgangsmåde, titel og tags.
 * Kun udstyr man ikke kan undvære kommer med. En wok kan fx erstattes af en pande, så den kræves ikke.
 */
const rules: [EquipmentId, RegExp][] = [
  ['ovn', /\bovn(en)?\b|\bbag(es|e|t)?\b.*grader|\d+\s*grader|\bgratin|\bovnbag|\bovnstegt|\bflæskesteg|\bandesteg|\blasagne|\bpizza(?!ovn)|\bkage\b|\btærte/],
  ['thermomix', /\bthermomix\b/],
  ['grill', /\bgrill(en|et|es|ede|spyd)?\b(?!\s*fra\b)|\bbbq\b|\bbarbecue/],
  ['vaffeljern', /\bvaffel|\bvafler/],
  ['airfryer', /\bairfryer/],
  ['blender', /\bblend(er|es)?\b|\bstavblender|\bsmoothie|\bpurér/],
  ['foodprocessor', /\bfoodprocessor/],
  ['sous-vide', /\bsous.?vide/],
  ['pizzaovn', /\bpizzaovn/],
  ['komfur', /\bpande(n)?\b|\bgryde(n)?\b|\bkog(es|e|t)?\b|\bsteg(es|e)?\b|\bsimre|\bsvits|\bbrun(es)?\b|\bwok/],
]

// "Grillet" om ovnens grill-funktion eller købt grillkylling kræver ikke en grill
const notGrill = /grill(kylling|pølse)|under (ovnens )?grill|grill(funktion|en i ovnen)|grillstegt i ovn/

let cache = new WeakMap<Recipe, EquipmentId[]>()

/** Udstyr retten kræver. recipe.equipment vinder, ellers gættes det */
export const recipeEquipment = (r: Recipe): EquipmentId[] => {
  if (r.equipment) return r.equipment
  const hit = cache.get(r)
  if (hit) return hit
  const text = [r.title, ...r.tags, ...r.steps].join(' ').toLowerCase()
  const out = new Set<EquipmentId>()
  for (const [id, re] of rules) {
    if (id === 'grill' && notGrill.test(text)) continue
    if (re.test(text)) out.add(id)
  }
  // Thermomix-opskrifter fra Cookidoo laves i maskinen. Har man ikke en, kan man ikke følge opskriften
  if (r.thermomix) out.add('thermomix')
  // Retter uden fremgangsmåde (kun et link) kræver som regel et komfur
  if (!r.steps.length && !out.size) out.add('komfur')
  const list = [...out]
  cache.set(r, list)
  return list
}

/** Kan husstanden lave retten med det udstyr de har. Uden udstyrsliste kan alt laves */
export const canMake = (r: Recipe, equipment: EquipmentId[] | undefined) =>
  !equipment || recipeEquipment(r).every((e) => equipment.includes(e))

/** Det udstyr husstanden mangler til retten */
export const missingEquipment = (r: Recipe, equipment: EquipmentId[] | undefined): EquipmentId[] =>
  equipment ? recipeEquipment(r).filter((e) => !equipment.includes(e)) : []

/** Kun til test: glem gættene */
export const resetEquipmentCache = () => {
  cache = new WeakMap()
}
