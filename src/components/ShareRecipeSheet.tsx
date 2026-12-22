import { useState } from 'react'
import type { Recipe } from '../types'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { formatAmount, scaleIngredient } from '../lib/ingredients'

/** Link der åbner opskriften i Hapzer */
export const recipeLink = (id: string) => `${location.origin}${import.meta.env.BASE_URL}#opskrift/${encodeURIComponent(id)}`

/** Indbyggede opskrifter findes hos alle. Egne opskrifter kun i husstanden */
const builtIn = (id: string) => id.startsWith('hz-')

/** Hele opskriften som tekst, til en besked eller en mail */
export function recipeText(r: Recipe, factor: number, portions: string, story: string) {
  const lines = [r.title, '', story, '', `Ingredienser (${portions}):`]
  for (const ing of r.ingredients) {
    const sc = scaleIngredient(ing, factor)
    lines.push(`- ${[formatAmount(sc.amount, sc.unit), ing.name].filter(Boolean).join(' ')}${ing.leftover ? ` (eller rester af ${ing.leftover})` : ''}`)
  }
  if (r.steps.length) {
    lines.push('', 'Fremgangsmåde:')
    r.steps.forEach((s, i) => lines.push(`${i + 1}. ${s}`))
  }
  if (r.url) lines.push('', `Opskriften: ${r.url}`)
  if (builtIn(r.id)) lines.push('', `Se den i Hapzer: ${recipeLink(r.id)}`)
  return lines.join('\n')
}

export function ShareRecipeSheet({ recipe, text, onClose }: { recipe: Recipe; text: string; onClose: () => void }) {
  const [done, setDone] = useState<string | null>(null)
  const url = recipeLink(recipe.id)
  const canShare = typeof navigator.share === 'function'

  const share = async (data: ShareData, copy: string, msg: string) => {
    if (canShare) {
      try {
        await navigator.share(data)
        return
      } catch (e) {
        // Brugeren lukkede delingen
        if ((e as Error).name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(copy)
      setDone(msg)
    } catch {
      setDone('Kunne ikke kopiere. Prøv igen.')
    }
  }

  return (
    <Sheet title="Del opskriften" onClose={onClose}>
      <div className="share-actions">
        <button className="btn primary full" onClick={() => share({ title: recipe.title, text: recipe.title, url }, url, 'Linket er kopieret.')}>
          <Icon name="share" size={18} /> Del link
        </button>
        <button className="btn secondary full" onClick={() => share({ title: recipe.title, text }, text, 'Opskriften er kopieret som tekst.')}>
          <Icon name="list" size={18} /> Del hele opskriften som tekst
        </button>
        <button
          className="btn ghost full"
          onClick={() =>
            navigator.clipboard.writeText(url).then(
              () => setDone('Linket er kopieret.'),
              () => setDone('Kunne ikke kopiere. Prøv igen.'),
            )
          }
        >
          Kopiér link
        </button>
      </div>
      {done && <p className="toast-inline">{done}</p>}
      <p className="hint">
        {builtIn(recipe.id)
          ? 'Linket åbner opskriften i Hapzer. Den, du deler med, behøver ikke at være logget ind.'
          : 'Det er jeres egen opskrift, så linket virker kun for jeres husstand. Del den som tekst til andre.'}
      </p>
    </Sheet>
  )
}
