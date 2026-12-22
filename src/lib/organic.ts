/**
 * Økologi. Husstanden vælger i madplanens indstillinger:
 * 0 = ligegyldigt, 1 = det vigtigste (mejeri, æg, rodfrugter, frugt med skræl, kød),
 * 2 = så meget som muligt.
 * Merprisen er et skøn ud fra typiske danske supermarkedspriser.
 */
export type OrganicLevel = 0 | 1 | 2

export const organicLabels = ['Ligeglad', 'Det vigtigste', 'Mest muligt']

type Group = { words: string[]; premium: number; level: 1 | 2 }

// Rækkefølgen betyder noget: første gruppe der passer, vinder
const GROUPS: Group[] = [
  // Ingen økologisk fisk at tale om, og tørre krydderier køber man ikke efter det
  { words: ['laks', 'torsk', 'fisk', 'rejer', 'tun', 'sej', 'rødspætte', 'makrel', 'sild', 'muslinger', 'blæksprutte', 'kokosmælk'], premium: 1, level: 2 },
  { words: ['æg'], premium: 1.6, level: 1 },
  { words: ['kylling', 'kalkun', 'and', 'andebryst', 'andelår'], premium: 2, level: 1 },
  { words: ['hakket', 'oksekød', 'svinekød', 'bacon', 'pølse', 'skinke', 'mørbrad', 'kotelet', 'flæsk', 'medister', 'hamburgerryg', 'lam', 'lamme', 'culotte', 'steak', 'roastbeef', 'kalv', 'svinekam', 'nakke'], premium: 1.6, level: 1 },
  { words: ['mælk', 'fløde', 'smør', 'yoghurt', 'skyr', 'creme fraiche', 'cremefraiche', 'kvark', 'ymer'], premium: 1.25, level: 1 },
  { words: ['ost', 'parmesan', 'mozzarella', 'feta', 'mascarpone', 'ricotta', 'halloumi'], premium: 1.3, level: 2 },
  { words: ['kartof', 'gulerod', 'gulerødder', 'æble', 'banan', 'citron', 'lime', 'appelsin', 'pære', 'druer', 'bær', 'jordbær', 'hindbær', 'blåbær', 'spinat', 'salat', 'havregryn'], premium: 1.35, level: 1 },
  { words: ['løg', 'tomat', 'agurk', 'peberfrugt', 'squash', 'aubergine', 'broccoli', 'blomkål', 'kål', 'porre', 'champignon', 'svampe', 'selleri', 'rødbede', 'pastinak', 'majs', 'ærter', 'ingefær', 'avocado', 'mango', 'persille', 'dild', 'basilikum', 'koriander', 'purløg', 'mynte', 'chili', 'bønnespirer', 'asparges', 'græskar'], premium: 1.35, level: 2 },
  { words: ['pasta', 'spaghetti', 'ris', 'mel', 'sukker', 'linser', 'bønner', 'kikærter', 'flåede', 'tomatpuré', 'passata', 'nudler', 'couscous', 'bulgur', 'quinoa', 'lasagneplader', 'honning', 'olivenolie'], premium: 1.3, level: 2 },
  { words: ['brød', 'boller', 'tortilla', 'pita', 'rugbrød'], premium: 1.2, level: 2 },
]

const hasWord = (n: string, w: string) => {
  // "and" og "lam" skal være hele ord, ikke "mandler" eller "flamme"
  if (w.length <= 3) return new RegExp(`(^|[\\s-])${w}(e|en|ene|et|s)?($|[\\s,-])`).test(n)
  return n.includes(w)
}

/** Krydderier, saucer og pastaer på glas køber man ikke efter økologi */
const SKIP = /stødt|tørret|tørrede|flager|bouillon|sirup|citrongræs|stivelse|\p{L}pasta|krydder|eddike|sauce|ketchup|sennep|essens|pulver/u

const groupOf = (name: string) => {
  const n = name.toLowerCase()
  if (SKIP.test(n)) return undefined
  return GROUPS.find((g) => g.words.some((w) => hasWord(n, w)))
}

/** Skal varen købes økologisk ud fra husstandens valg? */
export const wantsOrganic = (name: string, level: OrganicLevel | undefined) => {
  if (!level) return false
  const g = groupOf(name)
  return !!g && g.premium > 1 && g.level <= level
}

/** Hvor meget dyrere varen bliver, fx 1.35. 1 hvis den ikke skal være økologisk */
export const organicFactor = (name: string, level: OrganicLevel | undefined) => (wantsOrganic(name, level) ? groupOf(name)!.premium : 1)
