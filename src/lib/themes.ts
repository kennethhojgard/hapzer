import type { Recipe } from '../types'
import { isSea, proteinOf } from './planner'

/** Faste temadage i madplanen, fx fiskefredag eller kødløs mandag */
export type ThemeId = 'fisk' | 'vegetar' | 'kylling' | 'suppe' | 'pasta' | 'hygge' | 'hurtig'

export const THEMES: { id: ThemeId; label: string; emoji: string; hint: string }[] = [
  { id: 'fisk', label: 'Fisk', emoji: '🐟', hint: 'Fisk eller skaldyr' },
  { id: 'vegetar', label: 'Kødløs', emoji: '🥕', hint: 'Vegetarretter' },
  { id: 'kylling', label: 'Kylling', emoji: '🍗', hint: 'Kylling og andet fjerkræ' },
  { id: 'suppe', label: 'Suppe', emoji: '🍲', hint: 'Supper og gryder med ske' },
  { id: 'pasta', label: 'Pasta', emoji: '🍝', hint: 'Pasta, lasagne og gnocchi' },
  { id: 'hygge', label: 'Hyggemad', emoji: '🍕', hint: 'Pizza, burger, tacos og andet hyggemad' },
  { id: 'hurtig', label: 'Hurtig mad', emoji: '⏱️', hint: 'Retter på højst 25 minutter' },
]

export const themeOf = (id?: string) => THEMES.find((t) => t.id === id)

const words = (r: Recipe) => `${r.title} ${r.ingredients.map((i) => i.name).join(' ')}`.toLowerCase()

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
  }
}
