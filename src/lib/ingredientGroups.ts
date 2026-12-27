import { guessAisle } from './ingredients'

export type Group = 'koed' | 'fjerkrae' | 'fisk' | 'groent' | 'frugt' | 'mejeri' | 'kolonial' | 'broed' | 'smag'

export const GROUPS: { id: Group; label: string; chip: string; icon: string }[] = [
  { id: 'koed', label: 'Kød', chip: 'Kød', icon: 'oksebov' },
  { id: 'fjerkrae', label: 'Fjerkræ', chip: 'Fjerkræ', icon: 'kyllingebryst' },
  { id: 'fisk', label: 'Fisk og skaldyr', chip: 'Fisk', icon: 'laks' },
  { id: 'groent', label: 'Grøntsager og krydderurter', chip: 'Grønt', icon: 'broccoli' },
  { id: 'frugt', label: 'Frugt og bær', chip: 'Frugt', icon: 'aeble' },
  { id: 'mejeri', label: 'Mejeri og æg', chip: 'Mejeri', icon: 'maelk' },
  { id: 'kolonial', label: 'Pasta, ris, bønner og nødder', chip: 'Kolonial', icon: 'pasta' },
  { id: 'broed', label: 'Brød og dej', chip: 'Brød', icon: 'rugbroed' },
  { id: 'smag', label: 'Smagsgivere', chip: 'Smagsgivere', icon: 'karry' },
]

const FOWL = /kylling|kalkun|(^|\s)and(\s|$)|(^|\s)ande(bryst|lår|fedt|steg|kølle)?(\s|$)|perlehøne/
// Ikke \b: ø og æ tæller ikke som bogstaver for \b, så \børred ville ramme "tørrede"
const SEA =
  /laks(?!a)|torsk|(^|\s)sej(\s|$)|rødspætte|helleflynder|pighvar|makrel|sild|(^|\s)tun(\s|$)|tunfisk|tunbøf|tunsteak|rejer|muslinger|kammusling|hummer|krabbe|fisk|kulmule|(^|\s)ørred|blæksprutte|ansjos|rogn/
const FRUIT = /mango|æble|pære|citron|lime|appelsin|banan|bær|ananas|melon|granatæble|kiwi|(^|\s)blommer?(\s|$)|fersken|abrikos|vindrue|rabarber|dadler|rosiner|svesker|figner/
// Det guessAisle ikke kender (giver "andet")
const MEAT = /pancetta|kalvefilet|flanksteg|flankesteg|ribeye|entrecote|hjort|rådyr|vildsvin|nakkesteg|pepperoni|salami|schnitzel|schnitzl|chorizo|spegepølse/
const DAIRY = /ghee|kvark|halloumi|cheddar|gruy|manchego|pecorino|gedeost|burrata|ricotta|mascarpone/
const HERB = /timian|rosmarin|estragon|salvie|oregano|urter|bouquet garni|karryblade|pandanblade|laurbærblade/
const VEG =
  /rucola|græskar(?!kerner)|fennikel(?!frø)|avocado|avokado|jalape|coleslaw|bladbede|gule beder|grøntsager|(?<!kik)ærter|grønne bønner|edamame|okra|artiskok|pak choi|kålrabi|daikon/
const DOUGH = /baguette|tacoskaller|tostadas|pizzadej|butterdej|tærtedej|filodej|tarteletskaller|kammerjunkere|croutoner|wonton|rispapir|boller/
const DRY =
  /orzo|fusilli|makaroni|linguine|pappardelle|tagliatelle|penne|gnocchi|tortellini|lasagne|gær|tahin|peanut|jordnød|tofu|hummus|nori|kakao|vanilje|falafel|kimchi|falafler|bonito|panko|kokoscreme|gelé|marmelade|chips/
const FLAVOR =
  /sauce|soja|soya|kecap|ketjap|shoyu|sriracha|sambal|olie|eddike|balsamico|(^|\s)vin$|hvidvin|rødvin|marsala|portvin|brandy|cognac|(^|\s)rom$|vermouth|(^|\s)cola$|(^|\s)øl$|krydderi|peberkorn|anis|kanel|sumak|ras el|za'atar|safran|allehånde|mirin|kardemomme|nellike|garam|masala|biryani|tandoori|bouillon|fond$|remoulade|bearnaise|brun sovs|chipotle|karrypasta|krydderpasta|misopasta|miso|bønnepasta|tamarind|worcestershire|salamblade|limeblade|citrongræs|enebær|chiliflager|chilipulver|frø$|pulver|majsmel|stivelse|syltet ingefær|wasabi|harissa|pesto|salsa|ketchup|mayonnaise|sennep|kapers|honning|sirup|sukker$|farin|palmesukker/

export function groupOf(name: string): Group | null {
  // Krydderblade og tørre krydderier, der ellers ligner kød eller grønt (Kenneth 27/12: ryd op i Råvarer)
  if (/salamblade|bouquet garni|pandanblade|stødt ingefær|ingefær, stødt/.test(name)) return 'smag'
  if (/kartoffelmel|majsstivelse/.test(name)) return 'kolonial'
  if (/leverpostej/.test(name)) return 'koed'
  // Krydderiblandinger, pasta af krydderier og smagsgivere, ikke råvarer til et måltid
  if (/khmeli suneli|laksapasta|bonitoflager|kakao|vaniljestang/.test(name)) return 'smag'
  if (FLAVOR.test(name) && !(guessAisle(name) === 'koed-fisk' && !/fond|bouillon|sauce/.test(name))) return 'smag'
  if (FOWL.test(name)) return 'fjerkrae'
  if (SEA.test(name)) return 'fisk'
  if (HERB.test(name)) return 'groent'
  if (MEAT.test(name)) return 'koed'
  if (DAIRY.test(name)) return 'mejeri'
  if (DOUGH.test(name) || /brød$|brød\s/.test(name)) return 'broed'
  if (VEG.test(name)) return 'groent'
  if (DRY.test(name)) return 'kolonial'
  const aisle = guessAisle(name)
  if (aisle === 'koed-fisk') return 'koed'
  if (aisle === 'frugt-groent' || FRUIT.test(name)) return FRUIT.test(name) && !/græs|blade/.test(name) ? 'frugt' : 'groent'
  if (aisle === 'mejeri') return 'mejeri'
  if (aisle === 'broed') return 'broed'
  if (aisle === 'kolonial' || aisle === 'frost') return 'kolonial'
  if (aisle === 'krydderier' || aisle === 'drikke') return 'smag'
  return null
}

/** Ord der ikke siger, hvad råvaren er */
const FILLER = new Set([
  'kviste',
  'kvist',
  'stilk',
  'stilke',
  'stængler',
  'bundter',
  'bundt',
  'frisk',
  'friske',
  'revet',
  'hakkede',
  'små',
  'store',
  'stor',
  'lille',
  'ristede',
  'kogte',
  'kogt',
  'tørret',
  'hele',
  'stødt',
  'eller',
  'uden',
  'med',
  'skind',
  'blade',
  'gerne',
  'rester',
  'valgfrit',
])
const plain = (s: string) =>
  s
    .replace(/avokado/g, 'avocado')
    .replace(/ø/g, 'o')
    .replace(/æ/g, 'a')
    .replace(/å/g, 'a')
    .replace(/[éè]/g, 'e')
const wordsOf = (s: string) =>
  plain(s)
    .split(/[^a-z]+/)
    .filter((w) => w.length >= 2 && !FILLER.has(w))
/**
 * Kun forskellige navne for præcis samme vare (stavemåder, dansk/engelsk).
 * Ægte varianter som piskefløde og madlavningsfløde får hver sit ikon (Kenneth 26/12)
 */
const SYNONYMS: [string, string[]][] = [
  ['savojkål', ['savoykål']],
  ['sojasauce', ['soja', 'soya', 'soyasauce', 'shoyu']],
  ['peanuts', ['jordnødder']],
  ['bouillon', ['fond']],
  ['hønsefond', ['hønsebouillon']],
  ['fiskefond', ['fiskebouillon']],
  ['oksefond', ['oksebouillon', 'flydende oksebouillon']],
  ['muslinger', ['blåmuslinger']],
  ['flanksteak', ['flankesteg']],
  ['svinenakke', ['nakkesteg']],
  ['bladselleri', ['selleristilk', 'selleristilke']],
  ['salat', ['salathoved', 'salatblade']],
  ['tunsteak', ['tunbøffer']],
  ['femkrydderi', ['5-krydderi', 'five spice']],
  ['æbleeddike', ['æblecidereddike']],
  ['prosciutto', ['parmaskinke']],
  ['mælk', ['sødmælk']],
  ['hvedemel', ['bagehvedemel']],
]
const canonOf = new Map(SYNONYMS.flatMap(([c, names]) => [[c, c] as const, ...names.map((n) => [n, c] as const)]))
const canon = (s: string) => canonOf.get(s.toLowerCase().trim())

/** Er det samme råvare? "rød peberfrugt" og "peberfrugter" ja, "entrecote" og "oksemørbrad" nej */
export function sameThing(a: string, b: string): boolean {
  const ca = canon(cleanLabel(a))
  if (ca && ca === canon(cleanLabel(b))) return true
  const wa = wordsOf(plain(a))
  const wb = wordsOf(plain(b))
  return wa.some((x) => wb.some((y) => x.startsWith(y.slice(0, 6)) || y.startsWith(x.slice(0, 6))))
}

/** Pænt navn til oversigten: "kviste timian" → "timian", "terning hønsebouillon (til 0" → "hønsebouillon" */
export function cleanLabel(name: string): string {
  const s = name
    .replace(/\s*\(.*$/, '')
    .replace(/^\S+-\s+eller\s+/, '')
    .replace(/\s+eller\s.*$/, '')
    .replace(/\s+i (strimler|stykker|tern|skiver|både)$/, '')
    .replace(/^(\d+-\d+\s+)?((kviste?|stilke?|stængler|bundter|bundt|med top|ark|cm|tørret|frisk|friske|små|stor|store|lille|blade|terning(?:er)?|skvæt)\s+)+/, '')
    .trim()
  return canon(s) ?? (s || name)
}
