import { useState } from 'react'
import { useData, useRecipes, useSuitable, useTaste } from '../store'
import { averageRating } from '../lib/taste'
import { RecipeCard } from '../components/RecipeCard'
import { Icon } from '../components/Icon'

export function Opskrifter({ onOpenRecipe, onNewRecipe }: { onOpenRecipe: (id: string) => void; onNewRecipe: () => void }) {
  const recipes = useRecipes()
  const taste = useTaste()
  const ratings = useData((d) => d.settings.ratings)
  const [filter, setFilter] = useState<'alle' | 'favoritter' | 'elsket' | 'nye'>('alle')
  // Retter husstanden ikke kan lave (udstyr) eller som nogen ikke tåler, skjules som standard
  const suitable = useSuitable()
  const [showAll, setShowAll] = useState(false)
  const unsuitable = recipes.filter((r) => !suitable(r)).length
  const list = recipes
    .filter((r) => showAll || suitable(r))
    .filter((r) =>
      filter === 'favoritter' ? r.favorite : filter === 'elsket' ? (averageRating(ratings, r.id) ?? 0) >= 2.5 : filter === 'nye' ? !taste.tried.has(r.id) : true,
    )
    .sort((a, b) => a.title.localeCompare(b.title, 'da'))

  return (
    <section className="view">
      <header className="view-header">
        <div>
          <p className="eyebrow">Samlingen</p>
          <h1>Opskrifter</h1>
          <p className="subtle">{recipes.length} retter</p>
        </div>
        <button className="fab-inline" onClick={onNewRecipe} aria-label="Ny opskrift">
          <Icon name="plus" />
        </button>
      </header>
      <div className="segmented">
        <button className={filter === 'alle' ? 'on' : ''} onClick={() => setFilter('alle')}>
          Alle
        </button>
        <button className={filter === 'favoritter' ? 'on' : ''} onClick={() => setFilter('favoritter')}>
          Favoritter
        </button>
        <button className={filter === 'elsket' ? 'on' : ''} onClick={() => setFilter('elsket')}>
          Elsket
        </button>
        <button className={filter === 'nye' ? 'on' : ''} onClick={() => setFilter('nye')}>
          Ikke smagt
        </button>
      </div>
      <div className="card-list">
        {list.map((r) => (
          <RecipeCard key={r.id} recipe={r} onClick={() => onOpenRecipe(r.id)} />
        ))}
        {!list.length && (
          <p className="empty">
            {filter === 'favoritter'
              ? 'Tryk på hjertet i en opskrift for at gøre den til favorit.'
              : filter === 'elsket'
                ? 'Giv retter ❤️ efter I har spist dem, så samles de her.'
                : filter === 'nye'
                  ? 'I har smagt alle retterne.'
                  : 'Ingen opskrifter endnu.'}
          </p>
        )}
      </div>
      {unsuitable > 0 && (
        <button className="text-btn" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Skjul retter der ikke passer til jer' : `${unsuitable} retter er skjult (udstyr, allergier eller fravalg). Vis dem`}
        </button>
      )}
    </section>
  )
}
