import { useState } from 'react'
import { useRecipes } from '../store'
import { isLeftoverDish } from '../lib/leftovers'
import { Icon } from '../components/Icon'
import { TopBanner } from '../components/TopBanner'
import { RecipeBrowser } from '../components/RecipeBrowser'
import { CuisineExplorer } from '../components/CuisineExplorer'
import { FridgeFinder } from '../components/FridgeFinder'
import { SeasonOverview } from '../components/SeasonOverview'

export function Opskrifter({ onOpenRecipe, onNewRecipe }: { onOpenRecipe: (id: string) => void; onNewRecipe: () => void }) {
  const count = useRecipes().filter((r) => !isLeftoverDish(r)).length
  const [mode, setMode] = useState<'retter' | 'koeleskab' | 'saeson' | 'koekkener'>(location.hash === '#opskrifter/saeson' ? 'saeson' : 'retter')
  const [cuisine, setCuisine] = useState<string | null>(null)
  return (
    <section className="view">
      <TopBanner
        image="opskrifter"
        eyebrow="Samlingen"
        title="Opskrifter"
        subtitle={`${count} retter`}
        actions={
          <button className="banner-btn primary" onClick={onNewRecipe} aria-label="Ny opskrift">
            <Icon name="plus" />
          </button>
        }
      />
      <div className="segmented four">
        <button className={mode === 'retter' ? 'on' : ''} onClick={() => setMode('retter')}>
          Alle retter
        </button>
        <button className={mode === 'koeleskab' ? 'on' : ''} onClick={() => setMode('koeleskab')}>
          På køl
        </button>
        <button className={mode === 'saeson' ? 'on' : ''} onClick={() => setMode('saeson')}>
          Sæson
        </button>
        <button className={mode === 'koekkener' ? 'on' : ''} onClick={() => setMode('koekkener')}>
          Køkkener
        </button>
      </div>
      {mode === 'koeleskab' ? (
        <FridgeFinder onOpenRecipe={onOpenRecipe} />
      ) : mode === 'saeson' ? (
        <SeasonOverview onOpenRecipe={onOpenRecipe} />
      ) : mode === 'koekkener' ? (
        <CuisineExplorer
          onOpenRecipe={onOpenRecipe}
          onPickCuisine={(c) => {
            setCuisine(c)
            setMode('retter')
          }}
        />
      ) : (
        <RecipeBrowser key={cuisine ?? ''} onOpenRecipe={onOpenRecipe} cuisine={cuisine} />
      )}
    </section>
  )
}
