// Bruges af blog.mjs: retterne fra appen i den form, hjemmesidens pop-up viser dem i
import { originFor } from '../src/data/origins'
import { catalog } from '../src/data/catalog'
import { STORIES } from '../src/data/stories'
import { ingredientIconSlug } from '../src/lib/ingredientIcons'
import { recipeCost } from '../src/lib/prices'
import type { Recipe } from '../src/types'

// Køkken i appen → land og flag. Et køkken uden ét land har intet flag
const LAND: Record<string, [string, string?]> = {
  Amerikansk: ['USA', 'us'], Dansk: ['Danmark', 'dk'], Egyptisk: ['Egypten', 'eg'], Fransk: ['Frankrig', 'fr'], Græsk: ['Grækenland', 'gr'], Indisk: ['Indien', 'in'],
  Italiensk: ['Italien', 'it'], Japansk: ['Japan', 'jp'], Kinesisk: ['Kina', 'cn'], Mellemøstlig: ['Mellemøsten'], Mexicansk: ['Mexico', 'mx'], Spansk: ['Spanien', 'es'],
  'Tex-Mex': ['Tex-Mex', 'tex-mex'], Thai: ['Thailand', 'th'], Tyrkisk: ['Tyrkiet', 'tr'], Vietnamesisk: ['Vietnam', 'vn'],
}
const stor = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

const ALLE: Recipe[] = catalog()

export function hent(id: string) {
  const r = ALLE.find((x) => x.id === `hz-${id}`)
  if (!r) throw new Error(`Retten "${id}" findes ikke i appen`)
  const land = LAND[r.cuisine]
  if (!land) throw new Error(`Skriv landet for "${r.cuisine}" ind i scripts/blog-retter.ts`)
  const [, navn, under = ''] = r.title.match(/^(.*?)(?: \((.*)\))?$/)!
  return {
    id, navn, under, land: land[0], flag: land[1] ?? '', min: r.timeMinutes, kr: Math.round(recipeCost(r).perServing), til: r.servings,
    fortalt: STORIES[id] ?? originFor(r.title)?.text ?? '',
    ing: r.ingredients.map((i) => [`${i.amount ? String(i.amount).replace('0.25', '¼').replace('0.5', '½').replace('.', ',') : ''} ${i.unit ?? ''}`.trim(), stor(i.name), ingredientIconSlug(i.name) ?? '']),
    trin: r.steps,
  }
}
