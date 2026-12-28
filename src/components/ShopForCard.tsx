import { useState } from 'react'
import type { Recipe } from '../types'
import { useData, useRecipes } from '../store'
import { dayName, fromKey, shortDate, toKey } from '../lib/dates'
import { RecipeImage } from './RecipeImage'
import { Icon } from './Icon'

/** "Du handler ind til": de retter, indkøbslisten blev lavet ud fra (seneste "Fra madplan") */
export function ShopForCard({ onOpenRecipe, onRemove }: { onOpenRecipe: (id: string) => void; onRemove: (r: Recipe, day?: string) => void }) {
  const keys = useData((d) => d.settings.shopFor)
  const extra = useData((d) => d.settings.shopRecipes)
  const plan = useData((d) => d.plan)
  const recipes = useRecipes()
  const [open, setOpen] = useState(false)
  const today = toKey(new Date())
  const rows = (keys ?? [])
    .filter((k) => k >= today)
    .map((k) => ({ k, r: recipes.find((r) => r.id === plan[k]?.recipeId) }))
    .filter((x): x is { k: string; r: NonNullable<typeof x.r> } => !!x.r && !plan[x.k]?.away)
  // Retter lagt på direkte fra en opskrift, som ikke allerede er med fra madplanen
  const extras = (extra ?? [])
    .filter((id) => !rows.some((x) => x.r.id === id))
    .map((id) => recipes.find((r) => r.id === id))
    .filter((r): r is NonNullable<typeof r> => !!r)
  const count = rows.length + extras.length
  if (!count) return null
  const label = (k: string) => (k === today ? 'I dag' : `${cap(dayName(fromKey(k)))} ${shortDate(fromKey(k))}`)
  const span = rows.length
    ? (rows[0].k === rows[rows.length - 1].k ? label(rows[0].k) : `${label(rows[0].k)} til ${label(rows[rows.length - 1].k).toLowerCase()}`) +
      (extras.length ? ` + ${extras.length} fra opskrifter` : '')
    : 'Lagt på fra opskrifter'
  return (
    <section className="panel shop-for">
      <button className="shop-for-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="shop-for-text">
          <strong>
            Du handler ind til {count} {count === 1 ? 'ret' : 'retter'}
          </strong>
          <small>{span}</small>
        </span>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} size={20} />
      </button>
      {open && (
        <>
          <ul>
            {[...rows.map(({ k, r }) => ({ key: k, day: k, when: label(k), r })), ...extras.map((r) => ({ key: r.id, day: undefined, when: 'Fra opskrift', r }))].map(({ key, day, when, r }) => (
              <li key={key}>
                <button className="shop-for-dish" onClick={() => onOpenRecipe(r.id)}>
                  <RecipeImage recipe={r} size="xs" />
                  <span className="shop-for-text">
                    <small>{when}</small>
                    <strong>{r.title}</strong>
                  </span>
                </button>
                <button className="icon-btn small subtle" onClick={() => onRemove(r, day)} aria-label={`Fjern varerne til ${r.title} fra listen`}>
                  <Icon name="close" size={16} />
                </button>
              </li>
            ))}
          </ul>
          <p className="hint">Krydset fjerner rettens varer fra listen. Madplanen bliver, som den er.</p>
        </>
      )}
    </section>
  )
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
