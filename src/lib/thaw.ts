import type { Recipe } from '../types'

/**
 * Skal noget tages op af fryseren dagen før? Gætter ud fra ingredienserne:
 * kød og fisk købes ofte på tilbud og fryses ned. Samme liste bruges i
 * supabase/functions/push-reminders, så hold dem ens.
 */
export const THAW_WORDS = [
  'hakket', 'kylling', 'oksekød', 'svinekød', 'kalvekød', 'lammekød', 'kalkun', 'and ', 'mørbrad', 'kotelet',
  'flæsk', 'medister', 'pølse', 'bøf', 'steak', 'culotte', 'filet', 'laks', 'torsk', 'sej', 'rødspætte',
  'fisk', 'rejer', 'muslinger',
]

const NOT_THAW = ['bouillon', 'fond', 'fiskesauce', 'tun (dåse)', 'tun i vand']

export const needsThawing = (r: Pick<Recipe, 'ingredients'>) =>
  r.ingredients.some((i) => {
    const n = ` ${i.name.toLowerCase()} `
    return !NOT_THAW.some((w) => n.includes(w)) && THAW_WORDS.some((w) => n.includes(w))
  })
