import { useMemo } from 'react'
import { CuisineLabel } from './CuisineIcon'
import { useData, useRecipes, useTaste } from '../store'
import { cuisineColor } from '../lib/cuisine'
import { averageRating, ratingEmoji } from '../lib/taste'
import { RecipeCard } from './RecipeCard'
import type { Rating } from '../types'

/** Alle køkkener i kogebogen, med hvad husstanden har prøvet, og en ugentlig udfordring */
export function CuisineExplorer({ onPickCuisine, onOpenRecipe }: { onPickCuisine: (c: string) => void; onOpenRecipe: (id: string) => void }) {
  const recipes = useRecipes()
  const taste = useTaste()
  const ratings = useData((d) => d.settings.ratings)

  const cuisines = useMemo(() => {
    const m = new Map<string, { name: string; total: number; tried: number; votes: number[] }>()
    for (const r of recipes) {
      const c = m.get(r.cuisine) ?? { name: r.cuisine, total: 0, tried: 0, votes: [] }
      c.total++
      if (taste.tried.has(r.id)) c.tried++
      const avg = averageRating(ratings, r.id)
      if (avg != null) c.votes.push(avg)
      m.set(r.cuisine, c)
    }
    // Uprøvede køkkener først, så dem med flest retter
    return [...m.values()].sort((a, b) => Number(a.tried > 0) - Number(b.tried > 0) || b.total - a.total || a.name.localeCompare(b.name, 'da'))
  }, [recipes, taste, ratings])

  // Ugens udfordring: en ret fra et køkken I ikke har prøvet. Skifter hver uge
  const challenge = useMemo(() => {
    const fresh = recipes.filter((r) => !taste.triedCuisines.has(r.cuisine) && !taste.tried.has(r.id))
    const pool = fresh.length ? fresh : recipes.filter((r) => !taste.tried.has(r.id))
    if (!pool.length) return undefined
    const week = Math.floor(Date.now() / (7 * 86400000))
    return [...pool].sort((a, b) => a.id.localeCompare(b.id))[week % pool.length]
  }, [recipes, taste])

  const untried = cuisines.filter((c) => c.tried === 0).length

  return (
    <>
      {challenge && (
        <div className="challenge">
          <strong>Ugens udfordring</strong>
          <p className="subtle">
            {taste.triedCuisines.has(challenge.cuisine) ? 'En ret I ikke har smagt endnu' : `Et køkken I ikke har smagt endnu: ${challenge.cuisine}`}
          </p>
          <RecipeCard recipe={challenge} compact onClick={() => onOpenRecipe(challenge.id)} />
        </div>
      )}
      <p className="subtle">
        {cuisines.length} køkkener · {untried ? `${untried} I ikke har smagt endnu` : 'I har smagt dem alle'}
      </p>
      <div className="cuisine-grid">
        {cuisines.map((c) => {
          const avg = c.votes.length ? c.votes.reduce((a, b) => a + b, 0) / c.votes.length : undefined
          return (
            <button
              key={c.name}
              className={`cuisine-card${c.tried ? '' : ' new'}`}
              style={{ ['--c' as string]: cuisineColor(c.name) }}
              onClick={() => onPickCuisine(c.name)}
            >
              <strong className="cuisine-name">
                <CuisineLabel cuisine={c.name} />
              </strong>
              <span className="hint">
                {c.tried ? `Smagt ${c.tried} af ${c.total}` : `${c.total} ${c.total === 1 ? 'ret' : 'retter'} · nyt for jer`}
              </span>
              {avg != null && <span className="hint">{ratingEmoji[Math.round(avg) as Rating]} i snit</span>}
            </button>
          )
        })}
      </div>
    </>
  )
}
