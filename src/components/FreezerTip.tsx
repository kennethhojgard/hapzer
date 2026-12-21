import { useData, useRecipes } from '../store'
import type { FreezerItem } from '../types'
import { freezerTerm, usesTerm } from '../lib/fridge'

const NONE: FreezerItem[] = []

/** "Fra fryseren: 500 g hakket oksekød. Tag det op aftenen før" */
export function FreezerTip({ dateKey }: { dateKey: string }) {
  const id = useData((d) => d.plan[dateKey]?.recipeId)
  const freezer = useData((d) => d.settings.freezer ?? NONE)
  const recipe = useRecipes().find((r) => r.id === id)
  if (!recipe || !freezer.length) return null
  const hits = freezer.filter((f) => usesTerm(recipe, freezerTerm(f.line)))
  if (!hits.length) return null
  return (
    <div className="leftover-tip freezer-tip">
      <span aria-hidden="true">❄️</span>
      <span>
        Fra fryseren: {hits.map((h) => h.line).join(', ')}. Tag det op aftenen før.
      </span>
    </div>
  )
}
