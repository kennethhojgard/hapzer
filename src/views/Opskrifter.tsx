import { useState } from 'react'
import { useRecipes } from '../store'
import { isLeftoverDish } from '../lib/leftovers'
import { Icon } from '../components/Icon'
import { TopBanner } from '../components/TopBanner'
import { RecipeBrowser } from '../components/RecipeBrowser'
import { IngredientExplorer } from '../components/IngredientExplorer'
import { SeasonOverview } from '../components/SeasonOverview'

export function Opskrifter({ onOpenRecipe, onNewRecipe }: { onOpenRecipe: (id: string) => void; onNewRecipe: () => void }) {
  const count = useRecipes().filter((r) => !isLeftoverDish(r)).length
  const [mode, setMode] = useState<'retter' | 'saeson' | 'raavarer'>(location.hash === '#opskrifter/saeson' ? 'saeson' : 'retter')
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
      <div className="segmented">
        <button className={mode === 'retter' ? 'on' : ''} onClick={() => setMode('retter')}>
          Alle retter
        </button>
        <button className={mode === 'saeson' ? 'on' : ''} onClick={() => setMode('saeson')}>
          Sæson
        </button>
        <button className={mode === 'raavarer' ? 'on' : ''} onClick={() => setMode('raavarer')}>
          Råvarer
        </button>
      </div>
      {mode === 'saeson' ? (
        <SeasonOverview onOpenRecipe={onOpenRecipe} />
      ) : mode === 'raavarer' ? (
        <IngredientExplorer onOpenRecipe={onOpenRecipe} />
      ) : (
        <RecipeBrowser onOpenRecipe={onOpenRecipe} />
      )}
    </section>
  )
}
