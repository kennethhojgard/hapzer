import type { Recipe } from '../types'

/**
 * Fotos af retterne fra Wikimedia Commons (frit licenserede: CC BY, CC BY-SA, CC0 eller public domain).
 * Billederne ligger ikke i appen; de hentes direkte fra upload.wikimedia.org i passende størrelse
 * og gemmes af service workeren. Fotograf og licens vises under billedet i opskriften (PhotoCredit).
 * Retter uden et godt match beholder ingrediens-ikonet.
 *
 * Genereret med et engangsscript, der søgte på Commons og hvor hvert billede er gennemset.
 * file = stien under /wikipedia/commons/, w = originalens bredde, similar = en lignende ret, ikke præcis den samme.
 */
export interface RecipePhoto {
  file: string
  w: number
  by: string
  lic: string
  similar?: boolean
}

const photos: Record<string, RecipePhoto> = {
}

/** Opskriftens id → foto-nøgle. Flere retter kan dele et foto. */
const byRecipe: Record<string, string> = {
}

const BASE = 'https://upload.wikimedia.org/wikipedia/commons/'
/** Wikimedias faste thumbnail-bredder (andre bredder bliver afvist eller er langsomme) */
const WIDTHS = [120, 250, 330, 500, 960]

export function photoFor(recipe: Pick<Recipe, 'id'>): RecipePhoto | undefined {
  const key = byRecipe[recipe.id]
  return key ? photos[key] : undefined
}

export function photoSrc(p: RecipePhoto, width: number): string {
  if (width >= p.w) return BASE + encodePath(p.file)
  const name = p.file.slice(p.file.lastIndexOf('/') + 1)
  return `${BASE}thumb/${encodePath(p.file)}/${width}px-${encodeURIComponent(name)}`
}

export function photoSrcSet(p: RecipePhoto): string {
  const ws = WIDTHS.filter((w) => w < p.w)
  return [...ws.map((w) => `${photoSrc(p, w)} ${w}w`), ...(ws.length < WIDTHS.length ? [`${photoSrc(p, p.w)} ${p.w}w`] : [])].join(', ')
}

export function photoPage(p: RecipePhoto): string {
  return 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(p.file.slice(p.file.lastIndexOf('/') + 1))
}

const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/')
