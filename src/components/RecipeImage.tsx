import { useState } from 'react'
import type { Recipe, Protein } from '../types'
import { proteinOf } from '../lib/planner'
import { recipeIcon } from '../lib/ingredientIcons'
import { photoFor, photoId, photoSrc, photoSrcSet, photoPage } from '../data/recipePhotos'

const emoji: Record<Protein, string> = {
  vegetar: '🥦',
  fisk: '🐟',
  skaldyr: '🦐',
  kylling: '🍗',
  okse: '🥩',
  svin: '🥓',
  lam: '🍖',
}

const sizes = { xs: '48px', sm: '64px', hero: '(min-width: 700px) 640px, 100vw' } as const

/**
 * Billede af retten, i denne rækkefølge:
 * 1. husstandens eget foto (recipe.image)
 * 2. et billede fra data/recipePhotos.ts: husstandens egne (public/recipe-photos/) eller et frit licenseret
 *    foto fra Wikimedia Commons, hentet direkte fra Wikimedia
 * 3. hovedingrediensens ikon på en flade i madkategoriens farve (designsystemet afsnit 1.4), ellers en emoji.
 * Kan fotoet ikke hentes (fx offline første gang), vises ikonet i stedet.
 * size: 'xs'/'sm' (lister), 'hero' (16:10 øverst i opskriften og i "I dag").
 */
export function RecipeImage({ recipe, size = 'sm', icon }: { recipe: Recipe; size?: 'xs' | 'sm' | 'hero'; icon?: string }) {
  const photo = recipe.image ? undefined : photoFor(recipe)
  const [failed, setFailed] = useState<string | null>(null)
  if (recipe.image) {
    return (
      <span className={`recipe-img ${size}`}>
        <img src={recipe.image} alt="" loading="lazy" decoding="async" />
      </span>
    )
  }
  const p = proteinOf(recipe)
  if (photo && failed !== photoId(photo)) {
    const w = size === 'hero' ? 500 : 120
    return (
      <span className={`recipe-img ${size} placeholder tone-${p}`} aria-hidden="true">
        <img
          className="recipe-img-photo"
          src={photoSrc(photo, w)}
          srcSet={photoSrcSet(photo)}
          sizes={sizes[size]}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(photoId(photo))}
        />
      </span>
    )
  }
  const art = icon ?? recipeIcon(recipe)
  return (
    <span className={`recipe-img ${size} placeholder no-photo tone-${p}`} aria-hidden="true">
      {art ? <img className="recipe-img-icon" src={art} alt="" loading="lazy" /> : <span className="recipe-img-emoji">{emoji[p]}</span>}
    </span>
  )
}

/** Kreditering af et Wikimedia-foto, som licensen (fx CC BY-SA) kræver. Vises under billedet i opskriften. */
export function PhotoCredit({ recipe }: { recipe: Recipe }) {
  const photo = recipe.image ? undefined : photoFor(recipe)
  if (photo?.kind !== 'commons') return null
  return (
    <p className="photo-credit">
      Foto: {photo.by || 'ukendt'} · {photo.lic} ·{' '}
      <a href={photoPage(photo)} target="_blank" rel="noreferrer">
        Wikimedia Commons
      </a>
      {photo.similar && ' · lignende ret'}
    </p>
  )
}
