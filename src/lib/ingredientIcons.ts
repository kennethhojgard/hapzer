import type { Recipe } from '../types'
import { proteinOf } from './planner'

/**
 * Ikoner til ingredienser. Husstandens egne tegnede ikoner ligger i public/ingredients/<slug>.webp
 * (160 px). Har en ingrediens ikke sit eget ikon endnu, bruges en emoji, der ligner varen,
 * ellers en neutral kurv (fx porre, pastinak, knoldselleri, rødbede), hellere end en forkert grøntsag.
 * Nyt ikon: læg filen i public/ingredients og tilføj en linje i drawn herunder.
 */

/** [slug, ord i ingrediensnavnet]. De mest specifikke først */
const drawn: [string, string[]][] = [
  ['revet-mozzarella', ['revet mozzarella', 'pizzaost', 'revet ost']],
  ['mozzarella', ['mozzarella', 'burrata']],
  ['cherrytomater', ['cherrytomat', 'snacktomat', 'cocktailtomat']],
  ['soede-kartofler', ['sød kartoffel', 'søde kartofler', 'sødkartof', 'batat']],
  ['bacon-i-tern', ['bacon', 'pancetta', 'flæsketern']],
  ['daasetun', ['tun']],
  ['frisk-koriander', ['koriander']],
  ['hoensefond', ['hønsefond', 'kyllingefond', 'hønsebouillon', 'kyllingebouillon', 'fond', 'bouillon']],
  ['hel-kylling', ['kylling', 'høne']],
  ['hel-and', ['and ', 'andebryst', 'andelår', 'hel and', 'andesteg']],
  ['sorte-boenner', ['sorte bønner']],
  ['rosenkaal', ['rosenkål']],
  ['roedkaal', ['rødkål']],
  ['rugbroed', ['rugbrød']],
  ['guleroedder', ['gulerod', 'gulerødder']],
  ['kartofler', ['kartof']],
  ['agurk', ['agurk']],
  ['avokado', ['avocado', 'avokado', 'guacamole']],
  ['feta', ['feta', 'salatost']],
  ['parmesan', ['parmesan', 'grana padano', 'pecorino']],
  ['floede', ['fløde']],
  ['gnocchi', ['gnocchi']],
  ['laks', ['laks']],
  ['lime', ['lime']],
  ['paprika', ['peberfrugt', 'paprika']],
  ['pasta', ['pasta', 'spaghetti', 'penne', 'fusilli', 'tagliatelle', 'makaroni', 'tortellini', 'lasagneplader', 'rigatoni', 'farfalle', 'linguine']],
  ['ris', ['ris'], ],
  ['salat', ['salat', 'rucola', 'hjertesalat', 'iceberg', 'romaine']],
  ['sukker', ['sukker', 'flormelis', 'puddersukker']],
  ['svesker', ['svesker']],
  ['tomat', ['tomat']],
  ['tortillas', ['tortilla', 'wraps']],
  ['aeble', ['æble']],
  ['aeg', ['æg']],
]

// Ord der ligner, men ikke er ingrediensen (fx "ris" i "rismel" er fint, men ikke i "gris")
const notIcon: Record<string, string[]> = {
  ris: ['gris', 'pris', 'rispapir', 'risnudler', 'rismel', 'paris', 'ristede', 'ristet'],
  aeg: ['ægnudler'],
  tomat: ['tomatpuré', 'flåede', 'hakkede tomater', 'passata', 'ketchup', 'soltørrede', 'tomatsauce'],
  salat: ['salatost', 'tunsalat', 'kyllingesalat'],
  'daasetun': ['tunge'],
  'hel-kylling': ['kyllingefond', 'kyllingebouillon'],
}

/** Emoji til almindelige ingredienser uden eget ikon endnu */
const emoji: [string, string[]][] = [
  ['🥥', ['kokos']],
  ['🌱', ['asparges', 'bønnespirer', 'karse']],
  ['🧄', ['hvidløg']],
  ['🧅', ['løg', 'skalotte']],
  ['🌶️', ['chili', 'jalapeño']],
  ['🥦', ['broccoli', 'blomkål', 'romanesco']],
  ['🥬', ['kål', 'grønkål', 'pak choi', 'bladselleri', 'spinat']],
  ['🍄', ['svampe', 'champignon', 'kantarel', 'portobello', 'shiitake']],
  ['🌽', ['majs']],
  ['🫛', ['ærter', 'edamame', 'sukkerærter']],
  ['🫘', ['bønner', 'linser', 'kikærter']],
  ['🍆', ['aubergine']],
  ['🥒', ['squash', 'courgette']],
  ['🎃', ['græskar', 'butternut']],
  ['🍋', ['citron']],
  ['🍊', ['appelsin', 'mandarin', 'klementin']],
  ['🍌', ['banan']],
  ['🍓', ['jordbær', 'hindbær', 'bær']],
  ['🍍', ['ananas']],
  ['🥭', ['mango']],
  ['🍐', ['pære']],
  ['🫚', ['ingefær']],
  ['🌿', ['persille', 'basilikum', 'dild', 'mynte', 'timian', 'rosmarin', 'purløg', 'oregano', 'laurbær', 'salvie', 'estragon']],
  ['🥩', ['oksekød', 'okse', 'bøf', 'entrecote', 'kalv', 'hakket', 'lam', 'svinekød', 'svinekam', 'mørbrad', 'kotelet', 'svinenakke', 'flæsk', 'steg', 'hamburgerryg', 'roastbeef']],
  ['🌭', ['pølse', 'medister', 'chorizo', 'salami']],
  ['🍖', ['skinke', 'spareribs', 'ribben']],
  ['🐟', ['fisk', 'torsk', 'sej', 'rødspætte', 'makrel', 'sild', 'kuller', ' ørred', 'regnbueørred', 'pangasius']],
  ['🦐', ['rejer', 'reje', 'scampi', 'hummer', 'krabbe']],
  ['🦪', ['musling', 'østers']],
  ['🦑', ['blæksprutte', 'calamari']],
  ['🧈', ['smør', 'margarine']],
  ['🥛', ['mælk', 'yoghurt', 'skyr', 'creme fraiche', 'cremefraiche', 'kærnemælk', 'ymer']],
  ['🧀', ['ost', 'cheddar', 'mascarpone', 'ricotta', 'halloumi', 'brie', 'gorgonzola']],
  ['🍞', ['brød', 'boller', 'baguette', 'toast', 'pita', 'naan', 'flute', 'rasp']],
  ['🍜', ['nudler', 'ramen', 'udon']],
  ['🌾', ['mel', 'couscous', 'bulgur', 'havregryn', 'quinoa', 'perlebyg']],
  ['🥥', ['kokos']],
  ['🥜', ['jordnød', 'peanut', 'nødder', 'mandler', 'cashew', 'valnød', 'hasselnød', 'pistacie']],
  ['🫒', ['oliven', 'olie']],
  ['🍯', ['honning', 'sirup']],
  ['🍷', ['vin', 'portvin', 'sherry']],
  ['🍺', ['øl']],
  ['🧂', ['salt', 'peber', 'krydderi', 'karry', 'spidskommen', 'kanel', 'gurkemeje', 'garam masala', 'muskat', 'paprika']],
  ['🥫', ['dåse', 'flåede', 'passata', 'tomatpuré', 'hakkede tomater', 'kokosmælk', 'majs (dåse)']],
  ['🫙', ['sauce', 'pesto', 'sennep', 'ketchup', 'mayonnaise', 'soja', 'eddike', 'karrypasta', 'syltede', 'gelé', 'salsa', 'miso', 'tahin']],
  ['🧊', ['frost', 'frosne', 'is ']],
  ['🍫', ['chokolade', 'kakao']],
  ['🧆', ['falafel', 'hummus']],
  ['⬜', ['tofu']],
  ['🥟', ['dej', 'butterdej', 'rispapir']],
]

const base = (import.meta.env?.BASE_URL as string | undefined) ?? '/'

const match = (n: string, words: string[]) => words.some((w) => n.includes(w))

const iconCache = new Map<string, string | null>()

/** Slug for husstandens eget tegnede ikon, hvis der er et */
export const ingredientIconSlug = (name: string): string | undefined => {
  const key = name.toLowerCase()
  if (iconCache.has(key)) return iconCache.get(key) ?? undefined
  const n = ` ${key} `
  let out: string | null = null
  for (const [slug, words] of drawn) {
    if ((notIcon[slug] ?? []).some((w) => n.includes(w))) continue
    const cleaned = n
    // "ris" og "æg" skal stå som eget ord, ellers rammer de alt for meget
    if (slug === 'ris' ? /(^|[\s,(-])ris|jasminris|basmatiris|sushiris|risottoris|grødris/.test(cleaned) : slug === 'aeg' ? /(^|[\s,(-])æg/.test(cleaned) : match(cleaned, words)) {
      out = slug
      break
    }
  }
  iconCache.set(key, out)
  return out ?? undefined
}

/** URL til husstandens eget ikon for ingrediensen, eller undefined */
export const ingredientIcon = (name: string): string | undefined => {
  const slug = ingredientIconSlug(name)
  return slug ? `${base}ingredients/${slug}.webp` : undefined
}

/** Emoji til ingrediensen, når der ikke er et tegnet ikon. Altid en værdi */
export const ingredientEmoji = (name: string): string => {
  const n = ` ${name.toLowerCase()} `
  for (const [e, words] of emoji) if (match(n, words)) return e
  // Neutral kurv, når der hverken er et tegnet ikon eller en emoji, der ligner varen
  return '🧺'
}

/** Ikon for rettens hovedingrediens. Bruges som billede på opskrifter uden foto */
export const recipeIcon = (r: Recipe): string | undefined => {
  const p = proteinOf(r)
  const proteinWords: Record<string, string[]> = {
    kylling: ['kylling', 'and', 'høne'],
    fisk: ['laks', 'tun', 'fisk'],
    skaldyr: ['rejer'],
  }
  const preferred = proteinWords[p] ?? []
  const withIcon = r.ingredients.map((i) => ({ name: i.name, slug: ingredientIconSlug(i.name) })).filter((x) => x.slug)
  const main = withIcon.find((x) => preferred.some((w) => x.name.toLowerCase().includes(w))) ?? withIcon[0]
  return main?.slug ? `${base}ingredients/${main.slug}.webp` : undefined
}
