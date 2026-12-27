import type { Allergen, Person, Recipe, Settings } from '../types'
import { dislikeHit } from './dislikes'

/** De 14 allergener, i den rækkefølge de vises */
export const ALLERGENS: { id: Allergen; label: string; hint: string; icon?: string }[] = [
  { id: 'gluten', icon: 'hvedeaks', label: 'Gluten', hint: 'hvede, rug, byg, spelt, havre' },
  { id: 'maelk', icon: 'mælk', label: 'Mælk', hint: 'også laktose, ost, smør og fløde' },
  { id: 'aeg', icon: 'æg', label: 'Æg', hint: '' },
  { id: 'fisk', icon: 'torsk', label: 'Fisk', hint: '' },
  { id: 'krebsdyr', icon: 'rejer', label: 'Krebsdyr', hint: 'rejer, krabber, hummer' },
  { id: 'bloeddyr', icon: 'blåmuslinger', label: 'Bløddyr', hint: 'muslinger, blæksprutte, østers' },
  { id: 'jordnoedder', icon: 'peanuts', label: 'Jordnødder', hint: '' },
  { id: 'noedder', icon: 'mandler', label: 'Nødder', hint: 'mandler, hasselnød, cashew, valnød' },
  { id: 'soja', icon: 'sojasauce', label: 'Soja', hint: '' },
  { id: 'selleri', icon: 'bladselleri', label: 'Selleri', hint: '' },
  { id: 'sennep', icon: 'sennep', label: 'Sennep', hint: '' },
  { id: 'sesam', icon: 'sesamfrø', label: 'Sesam', hint: '' },
  { id: 'sulfit', icon: 'rødvin', label: 'Svovldioxid og sulfit', hint: 'vin, tørret frugt' },
  { id: 'lupin', icon: 'lupin', label: 'Lupin', hint: '' },
]

export const allergenLabel = (a: Allergen) => ALLERGENS.find((x) => x.id === a)?.label ?? a

/**
 * Ord i ingrediensnavne der afslører et allergen. Et ord der starter med ^ skal stå forrest
 * i et ord (så "mel" ikke rammer "karamel"). except: ingredienser der ligner, men ikke er det.
 */
const words: Record<Allergen, { hit: string[]; except?: string[] }> = {
  gluten: {
    hit: ['^mel', 'hvede', 'rugmel', 'speltmel', 'grahamsmel', 'pasta', 'spaghetti', 'penne', 'fusilli', 'tagliatelle', 'lasagne', 'tortellini', 'ravioli', 'makaroni', 'brød', 'boller', '^øl', '^dej', 'pizzadej', 'baguette', 'flute', 'tortilla', 'wraps', 'pita', 'naan', 'couscous', 'bulgur', 'rasp', 'paneret', 'nudler', 'butterdej', 'kiks', 'kage', 'soja', 'teriyaki', 'perlebyg', '^byg', 'havregryn', 'gnocchi', 'croutoner', 'tærtedej', 'pizzadej', 'seitan', 'udon', 'ramen'],
    except: ['rismel', 'majsmel', 'majsstivelse', 'kartoffelmel', 'risnudler', 'glasnudler', 'glutenfri', 'majstortilla', 'risboller', 'kikærtemel', 'tamari', 'melon', 'melis', 'karrypasta', 'currypasta', 'chilipasta', 'tandooripasta'],
  },
  maelk: {
    hit: ['mælk', 'fløde', 'smør', '^ost', 'cheddar', 'parmesan', 'mozzarella', 'feta', 'mascarpone', 'ricotta', 'hytteost', 'flødeost', 'yoghurt', 'skyr', 'creme fraiche', 'crème fraîche', 'cremefraiche', 'kvark', 'halloumi', 'burrata', 'gruyère', 'brie', 'pesto', 'bechamel', 'salatost', 'ghee', 'tzatziki', 'ymer', 'kærnemælk'],
    except: ['kokosmælk', 'havremælk', 'sojamælk', 'mandelmælk', 'rismælk', 'kokosfløde', 'havrefløde', 'jordnøddesmør', 'peanutbutter', 'plantesmør', 'vegansk', 'ostrich'],
  },
  aeg: { hit: ['^æg', 'æggeblomme', 'æggehvide', 'mayonnaise', 'mayo', 'remoulade', 'ægnudler', 'aioli', 'hollandaise', 'bearnaise', 'tortellini', 'frisk pasta', 'pandekage'] },
  fisk: { hit: ['fisk', 'laks', 'torsk', '^tun', 'makrel', 'sild', 'ansjos', 'rødspætte', 'kuller', '^sej', 'ørred', 'pangasius', 'hellefisk', 'fiskesauce', 'fiskefilet', 'rogn', 'kaviar', 'sardin', 'worcestershire'], except: ['fiskekrydderi'] },
  krebsdyr: { hit: ['rejer', 'reje', 'krabbe', 'hummer', 'jomfruhummer', 'krebs', 'langust', 'scampi'] },
  bloeddyr: { hit: ['musling', 'blæksprutte', 'calamari', 'østers', 'kammusling', 'snegle', 'østerssauce'] },
  jordnoedder: { hit: ['jordnød', 'peanut', 'satay'] },
  noedder: { hit: ['nødder', 'mandel', 'mandler', 'hasselnød', 'cashew', 'valnød', 'pekan', 'pistacie', 'paranød', 'macadamia', 'marcipan', 'nutella', 'pesto'], except: ['jordnød', 'muskatnød', 'kokosnød'] },
  soja: { hit: ['soja', 'tofu', 'edamame', 'miso', 'tempeh', 'teriyaki', 'hoisin', 'tamari'] },
  selleri: { hit: ['selleri', 'bouillon', 'fond'], except: ['grøntsagsbouillon uden selleri'] },
  sennep: { hit: ['sennep', 'dijon', 'remoulade'] },
  sesam: { hit: ['sesam', 'tahin', 'hummus', 'za\'atar'] },
  sulfit: { except: ['vindruer', 'vinter'], hit: ['^vin', 'hvidvin', 'rødvin', 'portvin', 'sherry', 'marsala', 'svesker', 'rosiner', 'tørrede abrikoser', 'abrikoser (tørrede)', 'balsamico', 'eddike', 'syltede'] },
  lupin: { hit: ['lupin'] },
}

const escape = (s: string) => s.replace(/[.*+?()[\]{}|\\]/g, '\\$&')
const compiled = Object.fromEntries(
  Object.entries(words).map(([a, { hit, except }]) => [
    a,
    {
      hit: new RegExp(hit.map((w) => (w.startsWith('^') ? `(?:^|[\\s,(/-])${escape(w.slice(1))}` : escape(w))).join('|')),
      except: except?.length ? new RegExp(except.map(escape).join('|'), 'g') : undefined,
    },
  ]),
) as Record<Allergen, { hit: RegExp; except?: RegExp }>

/** Allergener i én ingrediens ud fra navnet */
export const ingredientAllergens = (name: string): Allergen[] => {
  const n = name.toLowerCase()
  const out: Allergen[] = []
  for (const { id } of ALLERGENS) {
    const c = compiled[id]
    const text = c.except ? n.replace(c.except, ' ') : n
    if (c.hit.test(text)) out.push(id)
  }
  return out
}

let cache = new WeakMap<Recipe, Allergen[]>()

/** Allergener retten indeholder. Gættet ud fra ingredienserne, så tjek altid emballagen */
export const recipeAllergens = (r: Recipe): Allergen[] => {
  const hit = cache.get(r)
  if (hit) return hit
  const set = new Set<Allergen>()
  for (const i of r.ingredients) for (const a of ingredientAllergens(i.name)) set.add(a)
  const out = ALLERGENS.map((a) => a.id).filter((a) => set.has(a))
  cache.set(r, out)
  return out
}

/** Hvorfor passer retten ikke til nogen i husstanden. Tom liste = den passer */
export interface Conflict {
  person: string
  reason: string
}

export const recipeConflicts = (r: Recipe, people: Person[] | undefined, eaters?: string[]): Conflict[] => {
  if (!people?.length) return []
  const who = eaters ? people.filter((p) => eaters.includes(p.id)) : people.filter((p) => !p.friend)
  const allergens = recipeAllergens(r)
  const out: Conflict[] = []
  for (const p of who) {
    for (const a of p.allergens ?? []) if (allergens.includes(a)) out.push({ person: p.name, reason: allergenLabel(a) })
    for (const d of dislikeHit(r, p.dislikes ?? [])) out.push({ person: p.name, reason: d })
  }
  return out
}

/** Passer retten til alle der spiser med (allergier og fravalg) */
export const fitsHousehold = (r: Recipe, settings: Pick<Settings, 'people' | 'friends'>, eaters?: string[]) =>
  recipeConflicts(r, [...(settings.people ?? []), ...(settings.friends ?? [])], eaters).length === 0

/** Kun til test */
export const resetAllergenCache = () => {
  cache = new WeakMap()
}
