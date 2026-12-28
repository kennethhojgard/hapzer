import type { FreezerItem, Recipe } from '../types'

/**
 * Skal noget tages op af fryseren dagen før? Gætter ud fra ingredienserne:
 * kød og fisk købes ofte på tilbud og fryses ned. Påmindelsen kommer kun, når varen
 * står på husstandens liste over fryseren. Samme regler ligger i
 * supabase/functions/push-reminders, så hold dem ens.
 */
const THAW_WORDS = [
  'hakket', 'kylling', 'oksekød', 'svinekød', 'kalvekød', 'lammekød', 'kalkun', 'and ', 'mørbrad', 'kotelet',
  'flæsk', 'medister', 'pølse', 'bøf', 'steak', 'culotte', 'filet', 'laks', 'torsk', 'sej', 'rødspætte',
  'fisk', 'rejer', 'muslinger',
]

const NOT_THAW = ['bouillon', 'fond', 'fiskesauce', 'tun (dåse)', 'tun i vand']

const isThawWord = (name: string) => {
  const n = ` ${name.toLowerCase()} `
  return !NOT_THAW.some((w) => n.includes(w)) && THAW_WORDS.some((w) => n.includes(w))
}

/** Fisk, hvor "laksefilet" i fryseren også dækker "laks" eller "laksestykker" i retten */
const SAME_FISH = ['laks', 'torsk', 'rødspætte', 'rejer', 'muslinger']
/** Mængder og ord om tilstanden siger ikke, hvad varen er */
const NOT_NAME = /^([\d.,½¼¾/]+(g|kg|ml|dl|l|cl)?|g|kg|ml|dl|cl|l|stk|styk|pk|pakker?|poser?|bakker?|ca|frosne?|frossent?|frost|ferske?|optøede?|økologiske?|øko|store?|små|lille|tynde?|tykke?|til|i|af|med|uden|skind|ben|og|eller|dåse)$/
const nameWords = (t: string) => t.toLowerCase().split(/[\s,;()–-]+/).map((w) => w.replace(/\.$/, '')).filter((w) => w && !NOT_NAME.test(w))
const sameWord = (a: string, b: string) => {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a]
  return short.length >= 4 || short === 'kød' ? long.includes(short) : long.startsWith(short)
}
/** Er det samme vare? "500 g hakket oksekød" passer til "hakket oksekød 8-12 %", "kyllingelår" passer ikke til "kyllingebryst" */
const sameItem = (frozen: string, ingredient: string) => {
  const a = nameWords(frozen)
  const b = nameWords(ingredient)
  if (!a.length || !b.length) return false
  if (SAME_FISH.some((f) => a.some((w) => w.includes(f)) && b.some((w) => w.includes(f)))) return true
  return a.every((w) => b.some((x) => sameWord(w, x))) || b.every((w) => a.some((x) => sameWord(w, x)))
}

/** Bruger retten kød eller fisk, der kan være frosset? */
export const needsThawing = (r: Pick<Recipe, 'ingredients'>) => r.ingredients.some((i) => !i.leftover && isThawWord(i.name))

/** Det, der ligger i fryseren og skal tages op til retten. Tom liste betyder ingen påmindelse (Kenneth 28/12) */
export const toThaw = (r: Pick<Recipe, 'ingredients'>, freezer: FreezerItem[] | undefined): string[] => {
  const meats = r.ingredients.filter((i) => !i.leftover && isThawWord(i.name))
  return (freezer ?? []).filter((f) => meats.some((i) => sameItem(f.line, i.name))).map((f) => f.line)
}

/** Teksten i påmindelsen, fx "500 g laks til Ovnbagt laks i morgen" */
export const thawText = (lines: string[], title: string) => `${lines.join(', ')} til ${title} i morgen`
