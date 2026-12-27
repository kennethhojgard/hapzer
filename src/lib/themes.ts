import type { Recipe } from '../types'
import { healthOf, isSea, proteinOf } from './planner'
import { recipeCost } from './prices'
import { restIds } from './leftovers'

/** Faste temadage i madplanen, fx fiskefredag eller kødløs mandag */
export type ThemeId = 'fisk' | 'vegetar' | 'kylling' | 'okse' | 'svin' | 'lam' | 'suppe' | 'pasta' | 'sund' | 'hygge' | 'hurtig' | 'cheat' | 'luksus' | 'rester' | 'slow'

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
  { id: 'suppe', group: 'type', label: 'Suppe', emoji: '🍲', hint: 'Supper og gryder med ske', icon: 'themes/suppe' },
  { id: 'pasta', group: 'type', label: 'Pasta', emoji: '🍝', icon: 'ingredients/spaghetti', hint: 'Pasta, lasagne og gnocchi' },
  { id: 'sund', group: 'type', label: 'Let og sund', emoji: '🥗', icon: 'ingredients/salat', hint: 'Lette retter med masser af grønt' },
  { id: 'hygge', group: 'type', label: 'Hyggemad', emoji: '🍕', hint: 'Pizza, burger, tacos og andet hyggemad', icon: 'themes/hygge' },
  { id: 'hurtig', group: 'type', label: 'Hurtig mad', emoji: '⏱️', hint: 'Retter på højst 25 minutter', icon: 'themes/hurtig' },
  { id: 'cheat', group: 'type', label: 'Cheat day', emoji: '🍟', icon: 'ingredients/pommes-frites', hint: 'Fed og lækker mad, sundheden holder fri' },
  { id: 'rester', group: 'type', label: 'Bedst med rester', emoji: '♻️', hint: 'Store stykker kød og retterne, resterne bliver til dagen efter' },
  { id: 'slow', group: 'type', label: 'Slow food', emoji: '🫕', hint: 'Retter, der får lov at simre eller stå i ovnen i timevis' },
  { id: 'luksus', group: 'type', label: 'Luksus', emoji: '🥂', hint: 'Fine retter, hvor budgettet må strækkes', icon: 'themes/luksus' },
]

export const themeOf = (id?: string) => THEMES.find((t) => t.id === id)

const words = (r: Recipe) => `${r.title} ${r.ingredients.map((i) => i.name).join(' ')}`.toLowerCase()

const CHEAT = /pommes|fritter|stegt flæsk|bearnaise|cordon bleu|schnitzel|flæskesvær|mac ?(n|and|&) ?cheese|friteret|fried|wienerschnitzel|tarteletter|burgerbøf/
const LUX = /oksemørbrad|svinemørbrad|roastbeef|flanksteak|saltimbocca|porchetta|coq au vin|andesteg|lammeskank|bøf bearnaise|tun ?steak|entrecote|ribeye|rib-eye|tournedos|wellington|culotte|andebryst|kammusling|hummer|jomfruhummer|krabbe|lammekølle|lammekrone|osso buc|kalvefilet|kalvemørbrad|hjort|rådyr|vildt|helleflynder|pighvar|trøffel|østers(?!sauce)/

// Langtidsretter (Kenneth 27/12: Slow food som type)
const SLOW = /langtids|braiser|pulled|confit|osso buc|carnitas|gullasch|bourguignon|ragù|ragu|stifado|tagine|cassoulet|daube|ribs|spareribs|oksebryst|svinebov|lammeskank|coq au vin|birria|rendang|nihari|cochinita|barbacoa/

/** Passer retten til temaet */
export function fitsTheme(r: Recipe, id: ThemeId, minutes = r.timeMinutes ?? 0, all?: Recipe[]): boolean {
  const title = r.title.toLowerCase()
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
    case 'suppe':
      return /suppe|chowder|ramen|pho\b|bouillabaisse|minestrone|gazpacho/.test(title)
    case 'pasta':
      return /(?<!karry|curry|chili|miso|sesam|reje|tamarind)pasta|spaghetti|lasagne|tagliatelle|penne|makaroni|gnocchi|ravioli|tortellini|carbonara|bolognese|fusilli|rigatoni|linguine|orzo/.test(words(r))
    case 'hygge':
      return /pizza|burger(?!ryg)|taco|nachos|quesadilla|burrito|hotdog|kebab|shawarma|fish ?n ?chips|fajitas|wraps/.test(title)
    case 'hurtig':
      return minutes > 0 && minutes <= 25
    case 'slow':
      if (r.ingredients.some((i) => i.leftover)) return false
      return minutes >= 120 || (minutes >= 60 && SLOW.test(title))
    case 'sund':
      return healthOf(r) === 3
    case 'cheat':
      return healthOf(r) === 1 || CHEAT.test(title) || (fitsTheme(r, 'hygge') && healthOf(r) < 3 && !/kisir|salat/.test(title))
    case 'rester':
      return all ? restIds(all).has(r.id) : r.ingredients.some((i) => i.leftover)
    case 'luksus':
      if (/rester|sandwich|panini|ostebrød|tortas|chili|^lun .*salat/.test(title)) return false
      return LUX.test(title) || (r.tags.includes('weekend') && recipeCost(r).perServing >= 45)
  }
}
