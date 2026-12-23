import type { Recipe } from '../types'
import { healthOf, isSea, proteinOf } from './planner'
import { recipeCost } from './prices'

/** Faste temadage i madplanen, fx fiskefredag eller kødløs mandag */
export type ThemeId = 'fisk' | 'vegetar' | 'kylling' | 'suppe' | 'pasta' | 'sund' | 'hygge' | 'hurtig' | 'cheat' | 'luksus'

/**
 * Temaer og ret-typer er den samme liste: temadage i madplanen og "Type" i filteret i Opskrifter.
 * icon = tegnet ikon (sti under public/, uden .webp). Mangler det, bruges emoji.
 */
export const THEMES: { id: ThemeId; label: string; emoji: string; icon?: string; hint: string }[] = [
  { id: 'fisk', label: 'Fisk', emoji: '🐟', icon: 'ingredients/torsk', hint: 'Fisk eller skaldyr' },
  { id: 'vegetar', label: 'Kødløs', emoji: '🥕', icon: 'ingredients/broccoli', hint: 'Vegetarretter' },
  { id: 'kylling', label: 'Kylling', emoji: '🍗', icon: 'ingredients/kyllingelaar', hint: 'Kylling og andet fjerkræ' },
  { id: 'suppe', label: 'Suppe', emoji: '🍲', hint: 'Supper og gryder med ske', icon: 'themes/suppe' },
  { id: 'pasta', label: 'Pasta', emoji: '🍝', icon: 'ingredients/spaghetti', hint: 'Pasta, lasagne og gnocchi' },
  { id: 'sund', label: 'Let og sund', emoji: '🥗', icon: 'ingredients/salat', hint: 'Lette retter med masser af grønt' },
  { id: 'hygge', label: 'Hyggemad', emoji: '🍕', hint: 'Pizza, burger, tacos og andet hyggemad', icon: 'themes/hygge' },
  { id: 'hurtig', label: 'Hurtig mad', emoji: '⏱️', hint: 'Retter på højst 25 minutter', icon: 'themes/hurtig' },
  { id: 'cheat', label: 'Cheat day', emoji: '🍟', icon: 'ingredients/pommes-frites', hint: 'Fed og lækker mad, sundheden holder fri' },
  { id: 'luksus', label: 'Luksus', emoji: '🥂', hint: 'Fine retter, hvor budgettet må strækkes', icon: 'themes/luksus' },
]

export const themeOf = (id?: string) => THEMES.find((t) => t.id === id)

const words = (r: Recipe) => `${r.title} ${r.ingredients.map((i) => i.name).join(' ')}`.toLowerCase()

const CHEAT = /pommes|fritter|stegt flæsk|bearnaise|cordon bleu|schnitzel|flæskesvær|mac ?(n|and|&) ?cheese|friteret|fried|wienerschnitzel|tarteletter|burgerbøf/
const LUX = /oksemørbrad|svinemørbrad|roastbeef|flanksteak|saltimbocca|porchetta|coq au vin|andesteg|lammeskank|bøf bearnaise|tun ?steak|entrecote|ribeye|rib-eye|tournedos|wellington|culotte|andebryst|kammusling|hummer|jomfruhummer|krabbe|lammekølle|lammekrone|osso buc|kalvefilet|kalvemørbrad|hjort|rådyr|vildt|helleflynder|pighvar|trøffel|østers(?!sauce)/

/** Passer retten til temaet */
export function fitsTheme(r: Recipe, id: ThemeId, minutes = r.timeMinutes ?? 0): boolean {
  const title = r.title.toLowerCase()
  switch (id) {
    case 'fisk':
      return isSea(proteinOf(r))
    case 'vegetar':
      return proteinOf(r) === 'vegetar'
    case 'kylling':
      return proteinOf(r) === 'kylling'
    case 'suppe':
      return /suppe|chowder|ramen|pho\b|bouillabaisse|minestrone|gazpacho/.test(title)
    case 'pasta':
      return /pasta|spaghetti|lasagne|tagliatelle|penne|makaroni|gnocchi|ravioli|tortellini|carbonara|bolognese|fusilli|rigatoni|linguine|orzo/.test(words(r))
    case 'hygge':
      return /pizza|burger(?!ryg)|taco|nachos|quesadilla|burrito|hotdog|kebab|shawarma|fish ?n ?chips|fajitas|wraps/.test(title)
    case 'hurtig':
      return minutes > 0 && minutes <= 25
    case 'sund':
      return healthOf(r) === 3
    case 'cheat':
      return healthOf(r) === 1 || CHEAT.test(title) || (fitsTheme(r, 'hygge') && healthOf(r) < 3 && !/kisir|salat/.test(title))
    case 'luksus':
      if (/rester|sandwich|panini|ostebrød|tortas|chili|^lun .*salat/.test(title)) return false
      return LUX.test(title) || (r.tags.includes('weekend') && recipeCost(r).perServing >= 45)
  }
}
