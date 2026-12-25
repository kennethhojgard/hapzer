import { useState } from 'react'
import { useData, useRecipes } from '../store'
import { dayName, fromKey, shortDate, toKey } from '../lib/dates'
import { RecipeImage } from './RecipeImage'
import { Icon } from './Icon'

/** "Du handler ind til": de retter, indkøbslisten blev lavet ud fra (seneste "Fra madplan") */
export function ShopForCard({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const keys = useData((d) => d.settings.shopFor)
  const plan = useData((d) => d.plan)
  const recipes = useRecipes()
  const [open, setOpen] = useState(false)
  const today = toKey(new Date())
  const rows = (keys ?? [])
    .filter((k) => k >= today)
    .map((k) => ({ k, r: recipes.find((r) => r.id === plan[k]?.recipeId) }))
    .filter((x): x is { k: string; r: NonNullable<typeof x.r> } => !!x.r && !plan[x.k]?.away)
  if (!rows.length) return null
  const label = (k: string) => (k === today ? 'I dag' : `${cap(dayName(fromKey(k)))} ${shortDate(fromKey(k))}`)
  const first = rows[0].k
  const last = rows[rows.length - 1].k
  const span = first === last ? label(first) : `${label(first)} til ${label(last).toLowerCase()}`
  return (
    <section className="panel shop-for">
      <button className="shop-for-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="shop-for-text">
          <strong>
            Du handler ind til {rows.length} {rows.length === 1 ? 'ret' : 'retter'}
          </strong>
          <small>{span}</small>
        </span>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} size={20} />
      </button>
      {open && (
        <ul>
          {rows.map(({ k, r }) => (
            <li key={k}>
              <button onClick={() => onOpenRecipe(r.id)}>
                <RecipeImage recipe={r} size="xs" />
                <span className="shop-for-text">
                  <small>{label(k)}</small>
                  <strong>{r.title}</strong>
                </span>
                <Icon name="chevronRight" size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
