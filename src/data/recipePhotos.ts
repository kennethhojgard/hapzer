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
export interface CommonsPhoto {
  file: string
  w: number
  by: string
  lic: string
  similar?: boolean
}

/**
 * Husstandens egne billeder af retterne (fx AI-genererede i Hapzers faste stil), som ligger i appen
 * under public/recipe-photos/<opskrift-id>.webp. Tilføj opskriftens id her, når billedet er lagt ind.
 * De går forud for Wikimedia-fotoene.
 */
export const LOCAL_PHOTOS: readonly string[] = [
  'hz-v-albansk-kyllinge-og-spinatsuppe-med-broed-og-cit',
]
const local = new Set(LOCAL_PHOTOS)

export type RecipePhoto = ({ kind: 'local'; src: string } | ({ kind: 'commons' } & CommonsPhoto))

const photos: Record<string, CommonsPhoto> = {
}

/** Opskriftens id → foto-nøgle. Flere retter kan dele et foto. */
const byRecipe: Record<string, string> = {
}

const BASE = 'https://upload.wikimedia.org/wikipedia/commons/'
/** Wikimedias faste thumbnail-bredder (andre bredder bliver afvist eller er langsomme) */
const WIDTHS = [120, 250, 330, 500, 960]

export function photoFor(recipe: Pick<Recipe, 'id'>): RecipePhoto | undefined {
  if (local.has(recipe.id)) return { kind: 'local', src: `${import.meta.env.BASE_URL}recipe-photos/${recipe.id}.webp` }
  const key = byRecipe[recipe.id]
  return key ? { kind: 'commons', ...photos[key] } : undefined
}

/** En adresse der er ens for samme billede, til at huske om det fejlede */
export const photoId = (p: RecipePhoto) => (p.kind === 'local' ? p.src : p.file)

export function photoSrc(p: RecipePhoto, width: number): string {
  if (p.kind === 'local') return p.src
  if (width >= p.w) return BASE + encodePath(p.file)
  const name = p.file.slice(p.file.lastIndexOf('/') + 1)
  return `${BASE}thumb/${encodePath(p.file)}/${width}px-${encodeURIComponent(name)}`
}

export function photoSrcSet(p: RecipePhoto): string | undefined {
  if (p.kind === 'local') return undefined
  const ws = WIDTHS.filter((w) => w < p.w)
  return [...ws.map((w) => `${photoSrc(p, w)} ${w}w`), ...(ws.length < WIDTHS.length ? [`${photoSrc(p, p.w)} ${p.w}w`] : [])].join(', ')
}

export function photoPage(p: CommonsPhoto): string {
  return 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(p.file.slice(p.file.lastIndexOf('/') + 1))
}

const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/')
