import type { Aisle, Person, Settings, Staple } from '../types'
import { guessAisle, parseIngredientLine } from './ingredients'
import { ageOn } from './portions'

export type StapleGroup = 'mad' | 'hygiejne' | 'rengoering' | 'praktisk'
/** Hvem varen kun er relevant for. Mangler = alle husstande */
export type StapleWho = 'kvinde' | 'baby' | 'barn'

export interface StapleSub {
  id: string
  label: string
  icon: string
  who?: StapleWho
}

export const STAPLE_GROUPS: { id: StapleGroup; label: string; icon: string; subs: StapleSub[] }[] = [
  {
    id: 'mad',
    label: 'Fødevarer',
    icon: 'staples/foedevarer',
    subs: [
      { id: 'mejeri', label: 'Mejeri og køl', icon: 'ingredients/maelk' },
      { id: 'broed', label: 'Brød', icon: 'ingredients/rugbroed' },
      { id: 'frugt', label: 'Frugt og grønt', icon: 'ingredients/aeble' },
      { id: 'kolonial', label: 'Kolonial', icon: 'ingredients/pasta' },
      { id: 'smag', label: 'Smagsgivere', icon: 'ingredients/salt' },
      { id: 'krydderier', label: 'Krydderier', icon: 'ingredients/paprikapulver' },
      { id: 'gryn', label: 'Gryn og bagning', icon: 'ingredients/mel' },
      { id: 'konserves', label: 'Konserves', icon: 'ingredients/daasetomater' },
      { id: 'drikke', label: 'Drikkevarer', icon: 'ingredients/kaffe' },
      { id: 'frost', label: 'Frost', icon: 'ingredients/vand-is' },
      { id: 'andet', label: 'Andet', icon: 'staples/andet' },
    ],
  },
  {
    id: 'hygiejne',
    label: 'Hygiejne',
    icon: 'staples/hygiejne',
    subs: [
      { id: 'pleje', label: 'Personlig pleje', icon: 'staples/pleje' },
      { id: 'kvinde', label: 'Til kvinder', icon: 'staples/kvinde', who: 'kvinde' },
      { id: 'baby', label: 'Baby', icon: 'staples/baby', who: 'baby' },
      { id: 'barn', label: 'Børn', icon: 'staples/barn', who: 'barn' },
    ],
  },
  { id: 'rengoering', label: 'Rengøring', icon: 'staples/rengoering', subs: [{ id: 'rengoering', label: 'Rengøring', icon: 'staples/rengoering' }] },
  { id: 'praktisk', label: 'Praktiske småting', icon: 'staples/praktisk', subs: [{ id: 'praktisk', label: 'Praktiske småting', icon: 'staples/praktisk' }] },
]

const C = (group: StapleGroup, sub: string, lines: string[]): Staple[] => lines.map((line) => ({ line, group, sub }))

/** Standardlisten. Varer til kvinder, baby og børn kommer kun med, når husstanden har dem */
export const STAPLE_CATALOG: Staple[] = [
  ...C('mad', 'mejeri', ['2 l mælk', '250 g smør', '10 æg', '1 pakke ost i skiver', '2 pk pålæg', '1 l yoghurt', '1 bæger creme fraiche', '1 pose revet ost']),
  ...C('mad', 'broed', ['1 rugbrød', '1 franskbrød', '1 pakke knækbrød', '1 pakke tortillas']),
  ...C('mad', 'frugt', ['1 bundt bananer', '1 kg æbler', '1 net løg', '1 net hvidløg', '1 kg gulerødder', '2 kg kartofler', '2 citroner']),
  ...C('mad', 'kolonial', ['500 g pasta', '1 kg ris', '1 pakke nudler', '1 glas marmelade', '1 glas peanutbutter']),
  ...C('mad', 'smag', ['1 pakke salt', '1 glas peber', '1 flaske olie', '1 flaske olivenolie', '1 flaske ketchup', '1 tube sennep', '1 glas mayonnaise', '1 flaske sojasauce', '1 pakke bouillonterninger', '1 flaske eddike', '1 glas honning']),
  ...C('mad', 'krydderier', ['1 glas paprikapulver', '1 glas spidskommen', '1 glas karry', '1 glas kanel', '1 glas oregano', '1 glas timian', '1 glas chiliflager', '1 glas gurkemeje', '1 glas garam masala', '1 pakke laurbærblade', '1 glas muskatnød']),
  ...C('mad', 'gryn', ['1 kg havregryn', '1 pakke müsli', '1 kg hvedemel', '1 kg sukker', '1 pakke bagepulver', '1 pakke gær', '1 pose rasp']),
  ...C('mad', 'konserves', ['2 dåser hakkede tomater', '1 tube tomatpuré', '1 dåse kokosmælk', '1 dåse kikærter', '1 dåse tun', '1 dåse majs']),
  ...C('mad', 'drikke', ['1 pose kaffe', '1 pakke te', '1 l juice', '1 flaske saftevand', '1 pk danskvand', '1 flaske rødvin', '1 flaske hvidvin']),
  ...C('mad', 'frost', ['1 pose frosne ærter', '1 pose frossen spinat', '1 pose frosne bær']),
  ...C('hygiejne', 'pleje', ['1 pakke toiletpapir', '1 tube tandpasta', '2 tandbørster', '1 flaske shampoo', '1 flaske balsam', '1 flaske håndsæbe', '1 flaske bodyshampoo', '1 deodorant', '1 pakke bomuldspinde', '1 pakke plastre', '1 pakke barberblade']),
  ...C('hygiejne', 'kvinde', ['1 pakke tamponer', '1 pakke bind', '1 pakke trusseindlæg']),
  ...C('hygiejne', 'baby', ['1 pakke bleer', '1 pakke vådservietter', '1 tube babycreme', '1 flaske babyshampoo']),
  ...C('hygiejne', 'barn', ['1 tube børnetandpasta', '2 børnetandbørster']),
  ...C('rengoering', 'rengoering', ['1 flaske opvaskemiddel', '1 pakke opvasketabs', '1 flaske vaskemiddel', '1 flaske skyllemiddel', '1 pakke karklude', '1 pakke svampe', '1 flaske rengøringsmiddel', '1 flaske toiletrens', '1 rulle affaldsposer']),
  ...C('praktisk', 'praktisk', ['1 pakke køkkenrulle', '1 rulle alufolie', '1 rulle bagepapir', '1 rulle husholdningsfilm', '1 pakke fryseposer', '1 pakke madpakkeposer', '1 pakke batterier', '1 pakke stearinlys', '1 æske tændstikker']),
]

/** Den gamle liste fra før grupperne. Bruges til at flytte husstandens egne rettelser over */
const LEGACY_DEFAULT = ['mælk', 'rugbrød', 'franskbrød', 'smør', 'æg', 'ost i skiver', 'pålæg', 'yoghurt', 'havregryn', 'bananer', 'æbler', 'kaffe', 'salt', 'peber', 'køkkenrulle', 'toiletpapir']

export const stapleName = (line: string) => parseIngredientLine(line).name.toLowerCase()

/**
 * Egne tegnede ikoner til basisvarer (public/staples/<slug>.webp). Ikke-madvarer bruger kun disse,
 * så fx "svampe" (rengøring) ikke får champignon-ikonet. Navn → slug.
 */
const STAPLE_ICONS: Record<string, string> = {
  toiletpapir: 'toiletpapir',
  tandpasta: 'tandpasta',
  tandbørster: 'tandboerster',
  shampoo: 'shampoo',
  balsam: 'balsam',
  håndsæbe: 'haandsaebe',
  bodyshampoo: 'bodyshampoo',
  deodorant: 'deodorant',
  bomuldspinde: 'bomuldspinde',
  plastre: 'plastre',
  tamponer: 'tamponer',
  bind: 'bind',
  trusseindlæg: 'trusseindlaeg',
  barberblade: 'barberblade',
  pålæg: 'paalaeg',
  knækbrød: 'knaekbroed',
  müsli: 'muesli',
  te: 'te',
  juice: 'juice',
  saftevand: 'saftevand',
  bleer: 'bleer',
  vådservietter: 'vaadservietter',
  babycreme: 'babycreme',
  babyshampoo: 'babyshampoo',
  børnetandpasta: 'boernetandpasta',
  børnetandbørster: 'boernetandboerster',
  opvaskemiddel: 'opvaskemiddel',
  opvasketabs: 'opvasketabs',
  vaskemiddel: 'vaskemiddel',
  skyllemiddel: 'skyllemiddel',
  karklude: 'karklude',
  svampe: 'svampe',
  rengøringsmiddel: 'rengoeringsmiddel',
  toiletrens: 'toiletrens',
  affaldsposer: 'affaldsposer',
  køkkenrulle: 'koekkenrulle',
  alufolie: 'alufolie',
  bagepapir: 'bagepapir',
  husholdningsfilm: 'husholdningsfilm',
  fryseposer: 'fryseposer',
  madpakkeposer: 'madpakkeposer',
  batterier: 'batterier',
  stearinlys: 'stearinlys',
  tændstikker: 'taendstikker',
}
export const stapleIcon = (name: string): string | undefined => {
  const slug = STAPLE_ICONS[name.toLowerCase()]
  return slug ? `${import.meta.env.BASE_URL}staples/${slug}.webp` : undefined
}

/**
 * Ikon til en vare på indkøbslisten. Husholdningsvarer bruger kun basisvarernes egne ikoner,
 * så "svampe" (rengøring) ikke bliver en champignon. Madvarer får kun et basisvare-ikon,
 * hvis varen også er en madvare i basisvarerne. undefined = brug det almindelige madikon,
 * null = intet ikon.
 */
export function shopItemIcon(name: string, aisle: string): string | null | undefined {
  const n = name.toLowerCase()
  const household = aisle === 'husholdning'
  const st = STAPLE_CATALOG.find((x) => stapleName(x.line) === n)
  const own = st && ((st.group ?? 'mad') !== 'mad') === household ? stapleIcon(n) : undefined
  if (own) return own
  return household ? null : undefined
}

/** Hvem bor i husstanden: kvinder (12-55 år), baby (under 3) og børn (3-12) */
export function householdWho(people: Person[] | undefined, on = new Date()): Set<StapleWho> {
  const out = new Set<StapleWho>()
  for (const p of people ?? []) {
    const age = ageOn(p.birthDate, on)
    if (p.sex === 'k' && (age == null || (age >= 12 && age <= 55))) out.add('kvinde')
    if (age != null && age < 3) out.add('baby')
    if (age != null && age >= 3 && age < 13) out.add('barn')
  }
  return out
}

const subOf = (s: Staple) => STAPLE_GROUPS.find((g) => g.id === s.group)?.subs.find((x) => x.id === s.sub)

/** Husstandens egne rettelser: tilføjede, fjernede og dem der skal med hver gang. Flytter den gamle liste over */
export function stapleEdits(s: Settings) {
  const added = s.staplesAdded ?? []
  let removed = s.staplesRemoved ?? []
  let auto = s.staplesAuto ?? []
  let legacyAdded: Staple[] = []
  if (s.staples && !s.staplesAdded && !s.staplesRemoved) {
    const names = new Set(s.staples.map((x) => stapleName(x.line)))
    const known = new Set(STAPLE_CATALOG.map((x) => stapleName(x.line)))
    legacyAdded = s.staples.filter((x) => !known.has(stapleName(x.line))).map((x) => ({ line: x.line, group: 'mad', sub: 'andet' }))
    removed = LEGACY_DEFAULT.filter((n) => !names.has(n))
    auto = s.staples.filter((x) => x.auto).map((x) => stapleName(x.line))
  }
  return { added: [...legacyAdded, ...added], removed, auto }
}

/** Basisvarerne for husstanden, med gruppe, i katalogets rækkefølge og de tilføjede til sidst */
export function staplesFor(s: Settings, on = new Date()): Staple[] {
  const who = householdWho(s.people, on)
  const { added, removed, auto } = stapleEdits(s)
  const gone = new Set(removed)
  const autoSet = new Set(auto)
  return [...STAPLE_CATALOG.filter((x) => !subOf(x)?.who || who.has(subOf(x)!.who!)), ...added]
    .filter((x) => !gone.has(stapleName(x.line)))
    .map((x) => ({ ...x, auto: autoSet.has(stapleName(x.line)) || undefined }))
}

/** Fjernede standardvarer, så de kan vises igen */
export function removedStaples(s: Settings, on = new Date()): Staple[] {
  const who = householdWho(s.people, on)
  const gone = new Set(stapleEdits(s).removed)
  return STAPLE_CATALOG.filter((x) => gone.has(stapleName(x.line)) && (!subOf(x)?.who || who.has(subOf(x)!.who!)))
}

export const stapleAisle = (s: Staple): Aisle => (s.group && s.group !== 'mad' ? 'husholdning' : guessAisle(parseIngredientLine(s.line).name))

/** Hvor en fødevare-basisvare står derhjemme: køleskab, fryser eller skabet */
export type HomePlace = 'koel' | 'frys' | 'skab'
const PLACE: Record<string, HomePlace> = { mejeri: 'koel', frugt: 'koel', frost: 'frys' }
export const placeOf = (s: Staple): HomePlace => PLACE[s.sub ?? ''] ?? 'skab'

/** Fødevare-basisvarer: står de ikke på indkøbslisten, har I dem derhjemme */
export const foodStaples = (s: Settings, on = new Date()) => staplesFor(s, on).filter((x) => (x.group ?? 'mad') === 'mad')
