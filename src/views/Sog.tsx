import { useState } from 'react'
import { RecipeBrowser } from '../components/RecipeBrowser'
import { OffersView } from '../components/OffersView'
import { CuisineExplorer } from '../components/CuisineExplorer'
import { TopBanner } from '../components/TopBanner'

export function Sog({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const [mode, setMode] = useState<'opskrifter' | 'koekkener' | 'tilbud'>(() => (location.hash === '#tilbud' ? 'tilbud' : 'opskrifter'))
  const [cuisine, setCuisine] = useState<string | null>(null)

  return (
    <section className="view">
      <TopBanner image="sog" eyebrow="Find inspiration" title="Søg" subtitle="Opskrifter, køkkener og ugens tilbud" />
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
        <RecipeBrowser key={cuisine ?? ''} onOpenRecipe={onOpenRecipe} cuisine={cuisine} />
      )}
    </section>
  )
}
