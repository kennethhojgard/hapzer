import type { MealPlan, Recipe } from '../types'
import { dayName } from '../lib/dates'
import { ThermomixBadge, recipeLinkLabel, useHasThermomix } from './ThermomixBadge'

/**
 * Ugens retter der har en Cookidoo-opskrift. Cookidoo har ingen åben forbindelse, så I
 * åbner hver ret og trykker "Tilføj til Min uge" i Cookidoo. Så ligger den klar på Thermomixen.
 */
export function CookidooWeek({ recipes, plan, dateKeys }: { recipes: Recipe[]; plan: MealPlan; dateKeys: string[] }) {
  const tm = useHasThermomix()
  const byId = new Map(recipes.map((r) => [r.id, r]))
  const rows = dateKeys
    .map((k) => ({ k, r: plan[k]?.recipeId ? byId.get(plan[k].recipeId!) : undefined }))
    .filter((x): x is { k: string; r: Recipe } => !!x.r?.url && !!x.r.thermomix)
  if (!tm || !rows.length) return null
  return (
    <div className="panel cookidoo-week">
      <div className="field-row">
        <h3>Ugens Thermomix-retter</h3>
        <ThermomixBadge />
      </div>
      <p className="subtle">Åbn retten og tryk "Tilføj til Min uge" i Cookidoo, så ligger den klar på Thermomixen.</p>
      <ul>
        {rows.map(({ k, r }) => (
          <li key={k}>
            <span>
              <strong>{dayName(new Date(k + 'T12:00')).slice(0, 3)}</strong> {r.title}
            </span>
            <a className="btn ghost small" href={r.url} target="_blank" rel="noopener noreferrer">
              {recipeLinkLabel(r.url!)}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
