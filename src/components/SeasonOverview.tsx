import { useMemo, useState } from 'react'
import type { Recipe } from '../types'
import { useRecipes, useSuitable } from '../store'
import { isLeftoverDish } from '../lib/leftovers'
import { cap } from '../lib/ingredients'
import { monthNamesLong, seasonItems, seasonYear } from '../lib/season'
import { Icon } from './Icon'
import { IngredientIcon } from './IngredientIcon'
import { RecipeCard } from './RecipeCard'

interface Hit {
  recipe: Recipe
  share: number
  inNow: string[]
}

/** Hvad er i dansk sæson i en måned, og hvilke retter passer bedst til den */
export function SeasonOverview({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const recipes = useRecipes().filter((r) => !isLeftoverDish(r))
  const suitable = useSuitable()
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [pick, setPick] = useState<string | null>(null)
  const items = seasonItems(month)
  const step = (d: number) => {
    setMonth(((month - 1 + d + 12) % 12) + 1)
    setPick(null)
  }

  const hits = useMemo<Hit[]>(() => {
    const out: Hit[] = []
    const seen = new Set<string>()
    for (const r of recipes) {
      const t = r.title.toLowerCase()
      if (seen.has(t) || !suitable(r)) continue
      const y = seasonYear(r)
      const share = y.share[month - 1]
      // Kun retter med sæsonvarer, og hvor måneden er blandt de bedste eller mindst halvdelen er i sæson
      if (!y.items.length && !r.months?.length) continue
      if (!(y.best.includes(month) || share >= 0.5)) continue
      const inNow = y.items.filter((i) => i.months.includes(month)).map((i) => i.label)
      if (pick && !inNow.includes(pick)) continue
      seen.add(t)
      out.push({ recipe: r, share, inNow })
    }
    return out.sort((a, b) => b.share - a.share || b.inNow.length - a.inNow.length).slice(0, 40)
  }, [recipes, suitable, month, pick])

  return (
    <>
      <div className="season-head">
        <button className="icon-btn small" onClick={() => step(-1)} aria-label="Forrige måned">
          <Icon name="chevronLeft" />
        </button>
        <h2>{cap(monthNamesLong[month - 1])}</h2>
        <button className="icon-btn small" onClick={() => step(1)} aria-label="Næste måned">
          <Icon name="chevronRight" />
        </button>
      </div>

      <section className="panel season-now-card">
        <h3>I dansk sæson</h3>
        <p className="hint">Bedst og billigst nu. Tryk på en vare for at se retter med den.</p>
        <div className="season-items">
          {items.map((i) => (
            <button key={i.label} className={`season-item${pick === i.label ? ' on' : ''}`} onClick={() => setPick(pick === i.label ? null : i.label)} aria-pressed={pick === i.label}>
              <IngredientIcon name={i.label} />
              <span className="season-item-name">{cap(i.label)}</span>
              {i.tag && <span className={`season-tag ${i.tag === 'Ny' ? 'new' : 'last'}`}>{i.tag}</span>}
            </button>
          ))}
        </div>
      </section>

      <p className="result-count">
        {hits.length
          ? pick
            ? `${hits.length} retter med ${pick} i ${monthNamesLong[month - 1]}`
            : `${hits.length >= 40 ? 'De 40' : hits.length} retter, der passer bedst til ${monthNamesLong[month - 1]}`
          : pick
            ? `Ingen retter med ${pick} passer til ${monthNamesLong[month - 1]} endnu.`
            : 'Ingen sæsonretter fundet.'}
      </p>
      <div className="card-list">
        {hits.map((h) => (
          <div key={h.recipe.id} className="fridge-hit">
            <RecipeCard recipe={h.recipe} onClick={() => onOpenRecipe(h.recipe.id)} />
            {h.inNow.length > 0 && (
              <p className="fridge-line ready">
                <Icon name="check" size={14} /> {cap(h.inNow.length > 1 ? `${h.inNow.slice(0, -1).join(', ')} og ${h.inNow[h.inNow.length - 1]}` : h.inNow[0])} i sæson
              </p>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
