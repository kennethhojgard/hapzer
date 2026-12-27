import type { Recipe } from '../types'
import { isSea, proteinOf } from './planner'
import { restIds } from './leftovers'

/** Faste temadage i madplanen, fx fiskefredag eller kødløs mandag */
export type ThemeId = 'fisk' | 'vegetar' | 'kylling' | 'okse' | 'svin' | 'lam' | 'ekspres' | 'hurtig' | 'klassisk' | 'nem' | 'alt-i-en' | 'suppe' | 'ovn' | 'salat' | 'hygge' | 'weekend'

/**
 * Temaer og filtre er den samme liste: temadage i madplanen og "Protein"/"Type" i filteret i Opskrifter.
 * Inden for en gruppe er det enten-eller, mellem grupperne skal begge passe.
 * icon = tegnet ikon (sti under public/, uden .webp). Mangler det, bruges emoji.
 */
export type ThemeGroup = 'protein' | 'type'
export const THEME_GROUPS: { id: ThemeGroup; label: string }[] = [
  { id: 'protein', label: 'Protein' },
  { id: 'type', label: 'Type' },
]

export const THEMES: { id: ThemeId; group: ThemeGroup; label: string; emoji: string; icon?: string; hint: string }[] = [
  { id: 'fisk', group: 'protein', label: 'Fisk', emoji: '🐟', icon: 'ingredients/torsk', hint: 'Fisk eller skaldyr' },
  { id: 'vegetar', group: 'protein', label: 'Vegetar', emoji: '🥕', icon: 'ingredients/broccoli', hint: 'Uden kød og fisk' },
  { id: 'kylling', group: 'protein', label: 'Kylling', emoji: '🍗', icon: 'ingredients/kyllingelaar', hint: 'Kylling og andet fjerkræ' },
  { id: 'okse', group: 'protein', label: 'Okse', emoji: '🥩', icon: 'ingredients/oksekoed', hint: 'Okse- og kalvekød' },
  { id: 'svin', group: 'protein', label: 'Svin', emoji: '🥓', icon: 'ingredients/svinekoed', hint: 'Svinekød' },
  { id: 'lam', group: 'protein', label: 'Lam', emoji: '🍖', icon: 'ingredients/lammekoed', hint: 'Lammekød' },
  // Typerne er Kenneths egen liste (27/12)
  { id: 'ekspres', group: 'type', label: 'Ekspresmåltider', emoji: '⚡', hint: 'Færdige på højst 15 minutter' },
  { id: 'hurtig', group: 'type', label: 'Hurtig hverdagsmad', emoji: '⏱️', hint: 'Nemme retter på 15-30 minutter', icon: 'themes/hurtig' },
  { id: 'klassisk', group: 'type', label: 'Klassiske hverdagsretter', emoji: '🍽️', hint: 'Velkendte og velsmagende retter til hele familien' },
  { id: 'nem', group: 'type', label: 'Nem madlavning', emoji: '🥄', hint: 'Enkle retter med få ingredienser og minimal opvask' },
  { id: 'alt-i-en', group: 'type', label: 'Alt-i-en-retter', emoji: '🍳', hint: 'Hele måltidet i én gryde, pande eller fad' },
  { id: 'suppe', group: 'type', label: 'Supper og gryderetter', emoji: '🍲', hint: 'Varme, fyldige retter og simremad', icon: 'themes/suppe' },
  { id: 'ovn', group: 'type', label: 'Ovnbagte retter', emoji: '🥧', hint: 'Tærter, gratin, lasagne og andre ovnretter' },
  { id: 'salat', group: 'type', label: 'Salater og bowls', emoji: '🥗', icon: 'ingredients/salat', hint: 'Friske, lune og mættende måltider' },
  { id: 'hygge', group: 'type', label: 'Livretter og hygge', emoji: '🍕', hint: 'Pizza, burger, tacos og andre populære favoritter', icon: 'themes/hygge' },
  { id: 'weekend', group: 'type', label: 'Weekend og gæstemad', emoji: '🥂', hint: 'Mere tidskrævende retter og mad til særlige lejligheder', icon: 'themes/luksus' },
]

/** Gamle typer fra før 27/12, der er gået op i de nye */
const OLD: Record<string, ThemeId> = { luksus: 'weekend', slow: 'weekend' }
export const themeOf = (id?: string) => THEMES.find((t) => t.id === (id && OLD[id] ? OLD[id] : id))


const LUX = /oksemørbrad|svinemørbrad|roastbeef|flanksteak|saltimbocca|porchetta|coq au vin|andesteg|lammeskank|bøf bearnaise|tun ?steak|entrecote|ribeye|rib-eye|tournedos|wellington|culotte|andebryst|kammusling|hummer|jomfruhummer|krabbe|lammekølle|lammekrone|osso buc|kalvefilet|kalvemørbrad|hjort|rådyr|vildt|helleflynder|pighvar|trøffel|østers(?!sauce)/
const STEW = /suppe|chowder|ramen|pho\b|bouillabaisse|minestrone|gazpacho|gryde|stew|gullasch|chili con carne|stroganoff|tagine|ragu|ragù|bourguignon|coq au vin|karry|curry|dal\b|daal|stifado|cassoulet|pot-au-feu|fårikål|labskovs|boller i karry|tikka masala|korma|rogan josh|vindaloo|massaman|rendang|biksemad(?!.)/
const OVEN = /tærte|quiche|gratin|lasagne|moussaka|pie\b|ovnbagt|ovnstegt|i ovn|bagt |bagte |enchiladas|cannelloni|pastitsio|frittata|flæskesteg|andesteg|porchetta|hel kylling|kalkun|lammekølle|langtidsbagt|fad\b|pizza/
const SALAD = /salat|bowl|poke|bibimbap|tabouleh|fattoush|buddha|larb|nicoise|niçoise|caesar/
const CLASSIC = /frikadeller|kødsovs|bolognese|boller i karry|kylling i karry|hakkebøf|stegt flæsk|mørbradgryde|forloren hare|karbonader|millionbøf|biksemad|pasta med kødsovs|lasagne|gullasch|stroganoff|fiskefrikadeller|fiskefilet|rødspætte|kogt torsk|kartoffelsuppe|gule ærter|æggekage|hamburgerryg|kyllingelår|kylling med|tarteletter|medisterpølse|brændende kærlighed|skipperlabskovs|wienerschnitzel|koteletter|chili con carne|tacos|kalkun|pølseret|grønkål/
const ONEPOT = /samme gryde|samme pande|samme fad|én gryde|en gryde|bradepande|i fadet|ét fad|one.?pot|traybake|risotto|paella|jambalaya|biryani|pilaf|frittata|shakshuka|stegte ris|fried rice|nasi goreng|wok/
const HYGGE = /pizza|burger(?!ryg)|taco|nachos|quesadilla|burrito|hotdog|kebab|shawarma|fish ?n ?chips|fajitas|wraps|pommes|schnitzel/
// Hovedretten i titlen (før " med "), så "Köfte med kålsalat" ikke er en salat
const head = (r: Recipe) => r.title.toLowerCase().split(' med ')[0]
// Varer der skal købes ind (ikke salt, peber, olie og krydderier)
const shopCount = (r: Recipe) => r.ingredients.filter((i) => !i.leftover && !/^(salt|peber|vand|olie|olivenolie|rapsolie|smør|sukker)\b|krydderi|stødt|tørret|bouillon/.test(i.name.toLowerCase())).length

/** Passer retten til temaet */
export function fitsTheme(r: Recipe, id: ThemeId, minutes = r.timeMinutes ?? 0, all?: Recipe[]): boolean {
  const title = r.title.toLowerCase()
  const leftover = r.ingredients.some((i) => i.leftover)
  switch (id) {
    case 'fisk':
      return isSea(proteinOf(r))
    case 'vegetar':
      return proteinOf(r) === 'vegetar'
    case 'kylling':
    case 'okse':
    case 'svin':
    case 'lam':
      return proteinOf(r) === id
    case 'ekspres':
      return minutes > 0 && minutes <= 15
    case 'hurtig':
      return minutes > 15 && minutes <= 30
    case 'klassisk':
      return !leftover && minutes <= 75 && !r.tags.includes('weekend') && (CLASSIC.test(title) || (r.cuisine === 'Dansk' && minutes <= 60))
    case 'nem':
      return minutes > 0 && minutes <= 40 && shopCount(r) <= 7
    case 'alt-i-en':
      return ONEPOT.test(`${title} ${r.steps.join(' ').toLowerCase()}`)
    case 'suppe':
      return STEW.test(head(r))
    case 'ovn':
      return OVEN.test(head(r)) || /^(bag|steg) .* i ovnen/i.test(r.steps.join(' '))
    case 'salat':
      return SALAD.test(head(r))
    case 'hygge':
      return HYGGE.test(title)
    case 'weekend':
      if (leftover || /rester|sandwich|panini|ostebrød|tortas/.test(title)) return false
      return r.tags.includes('weekend') || minutes >= 90 || LUX.test(title) || (all ? restIds(all).has(r.id) && minutes >= 60 : false)
  }
}
