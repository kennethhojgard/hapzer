import { useState } from 'react'
import { useData } from '../store'
import { RecipeCard } from '../components/RecipeCard'
import { Icon } from '../components/Icon'

export function Opskrifter({ onOpenRecipe, onNewRecipe }: { onOpenRecipe: (id: string) => void; onNewRecipe: () => void }) {
  const recipes = useData((d) => d.recipes)
  const [filter, setFilter] = useState<'alle' | 'favoritter'>('alle')
  const list = recipes
    .filter((r) => filter === 'alle' || r.favorite)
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
      </div>
      <div className="card-list">
        {list.map((r) => (
          <RecipeCard key={r.id} recipe={r} onClick={() => onOpenRecipe(r.id)} />
        ))}
        {!list.length && (
          <p className="empty">
            {filter === 'favoritter' ? 'Tryk på hjertet i en opskrift for at gøre den til favorit.' : 'Ingen opskrifter endnu.'}
          </p>
        )}
      </div>
    </section>
  )
}
