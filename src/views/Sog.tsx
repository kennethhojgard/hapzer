import { useMemo, useState } from 'react'
import { useRecipes } from '../store'
import { RecipeCard } from '../components/RecipeCard'
import { Icon } from '../components/Icon'
import { OffersView } from '../components/OffersView'
import { CuisineExplorer } from '../components/CuisineExplorer'

const timeFilters = [20, 30, 45]

export function Sog({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const recipes = useRecipes()
  const [mode, setMode] = useState<'opskrifter' | 'koekkener' | 'tilbud'>(() => (location.hash === '#tilbud' ? 'tilbud' : 'opskrifter'))
  const [q, setQ] = useState('')
  const [cuisine, setCuisine] = useState<string | null>(null)
  const [maxTime, setMaxTime] = useState<number | null>(null)
  const [tag, setTag] = useState<string | null>(null)

  const cuisines = useMemo(() => [...new Set(recipes.map((r) => r.cuisine))].sort((a, b) => a.localeCompare(b, 'da')), [recipes])
  const tags = useMemo(() => [...new Set(recipes.flatMap((r) => r.tags))].sort((a, b) => a.localeCompare(b, 'da')), [recipes])

  // Flere ord = alle skal matche (titel, køkken, mærker eller ingredienser)
  const words = q.toLowerCase().split(/[\s,]+/).filter(Boolean)
  const results = recipes.filter((r) => {
    if (cuisine && r.cuisine !== cuisine) return false
    if (maxTime && r.timeMinutes > maxTime) return false
    if (tag && !r.tags.includes(tag)) return false
    const hay = [r.title, r.cuisine, ...r.tags, ...r.ingredients.map((i) => i.name)].join(' ').toLowerCase()
    return words.every((w) => hay.includes(w))
  })
  const active = words.length || cuisine || maxTime || tag

  return (
    <section className="view">
      <header className="view-header">
        <div>
          <p className="eyebrow">Find inspiration</p>
          <h1>Søg</h1>
        </div>
      </header>
      <div className="segmented">
        <button className={mode === 'opskrifter' ? 'on' : ''} onClick={() => setMode('opskrifter')}>
          Opskrifter
        </button>
        <button className={mode === 'koekkener' ? 'on' : ''} onClick={() => setMode('koekkener')}>
          Køkkener
        </button>
        <button className={mode === 'tilbud' ? 'on' : ''} onClick={() => setMode('tilbud')}>
          Ugens tilbud
        </button>
      </div>
      {mode === 'tilbud' ? (
        <OffersView onOpenRecipe={onOpenRecipe} />
      ) : mode === 'koekkener' ? (
        <CuisineExplorer
          onOpenRecipe={onOpenRecipe}
          onPickCuisine={(c) => {
            setCuisine(c)
            setMode('opskrifter')
          }}
        />
      ) : (
      <>
      <div className="search-box">
        <Icon name="sog" size={20} />
        <input
          placeholder="Ret, køkken eller ingrediens, fx kylling ris"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Søg"
        />
        {q && (
          <button className="icon-btn small" onClick={() => setQ('')} aria-label="Ryd søgning">
            <Icon name="close" size={16} />
          </button>
        )}
      </div>

      <p className="filter-label">Køkken</p>
      <div className="chip-row scroll">
        {cuisines.map((c) => (
          <button key={c} className={`chip${cuisine === c ? ' on' : ''}`} onClick={() => setCuisine(cuisine === c ? null : c)}>
            {c}
          </button>
        ))}
      </div>
      <p className="filter-label">Tid og type</p>
      <div className="chip-row scroll">
        {timeFilters.map((t) => (
          <button key={t} className={`chip${maxTime === t ? ' on' : ''}`} onClick={() => setMaxTime(maxTime === t ? null : t)}>
            Under {t} min
          </button>
        ))}
        {tags.map((t) => (
          <button key={t} className={`chip${tag === t ? ' on' : ''}`} onClick={() => setTag(tag === t ? null : t)}>
            {t}
          </button>
        ))}
      </div>

      <p className="subtle">{active ? `${results.length} resultater` : `Alle ${recipes.length} opskrifter`}</p>
      <div className="card-list">
        {results.map((r) => (
          <RecipeCard key={r.id} recipe={r} onClick={() => onOpenRecipe(r.id)} />
        ))}
        {!results.length && <p className="empty">Ingen opskrifter matcher. Prøv færre filtre.</p>}
      </div>
      </>
      )}
    </section>
  )
}
