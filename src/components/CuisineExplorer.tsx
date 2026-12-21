import { useMemo } from 'react'
import { CuisineLabel } from './CuisineIcon'
import { setMeal, useData, useRecipes, useSuitable, useTaste } from '../store'
import { weekChallenge } from '../lib/challenge'
import { isLeftoverDish } from '../lib/leftovers'
import { dayName, shortDate, startOfWeek, toKey, weekDays } from '../lib/dates'
import { Icon } from './Icon'
import { cuisineColor } from '../lib/cuisine'
import { averageRating, ratingEmoji } from '../lib/taste'
import { RecipeCard } from './RecipeCard'
import type { Rating } from '../types'

/** Alle køkkener i kogebogen, med hvad husstanden har prøvet, og en ugentlig udfordring */
export function CuisineExplorer({ onPickCuisine, onOpenRecipe }: { onPickCuisine: (c: string) => void; onOpenRecipe: (id: string) => void }) {
  const recipes = useRecipes().filter((r) => !isLeftoverDish(r))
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

  // Ugens udfordring hører til madplanen: den nye ret i ugens plan, ellers et forslag man kan lægge ind
  const plan = useData((d) => d.plan)
  const defaultServings = useData((d) => d.settings.defaultServings)
  const suitable = useSuitable()
  const todayKey = toKey(new Date())
  const weekKeys = useMemo(() => weekDays(startOfWeek(new Date())).map(toKey), [])
  const challenge = useMemo(() => weekChallenge(recipes, ratings, plan, weekKeys, (r) => suitable(r)), [recipes, ratings, plan, weekKeys, suitable])
  // Dage tilbage i ugen, hvor man kan lægge den ind. Ledige dage og forslag først
  const freeDays = weekKeys.filter((k) => k >= todayKey && !plan[k]?.away && (!plan[k] || plan[k].auto))

  const untried = cuisines.filter((c) => c.tried === 0).length

  return (
    <>
      {challenge && (
        <div className="challenge">
          <strong>Ugens udfordring</strong>
          <p className="subtle">
            {challenge.newCuisine ? `Et køkken I ikke har smagt før: ${challenge.recipe.cuisine}` : 'En ret I ikke har smagt før'}
          </p>
          <RecipeCard recipe={challenge.recipe} compact onClick={() => onOpenRecipe(challenge.recipe.id)} />
          {challenge.dateKey ? (
            <p className="challenge-day">
              <Icon name="kalender" size={16} /> Står på madplanen {dayName(new Date(challenge.dateKey + 'T12:00'))} {shortDate(new Date(challenge.dateKey + 'T12:00'))}
            </p>
          ) : freeDays.length ? (
            <>
              <p className="hint">Læg den på madplanen i denne uge:</p>
              <div className="chip-row">
                {freeDays.map((k) => {
                  const d = new Date(k + 'T12:00')
                  return (
                    <button key={k} className="chip" onClick={() => setMeal(k, { recipeId: challenge.recipe.id, servings: defaultServings })}>
                      {dayName(d).slice(0, 3)} {d.getDate()}.
                    </button>
                  )
                })}
              </div>
            </>
          ) : (
            <p className="hint">Ugens madplan er fuld. Åbn retten for at lægge den ind en anden dag.</p>
          )}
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
