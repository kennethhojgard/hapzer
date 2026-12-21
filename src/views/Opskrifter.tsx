import { useRecipes } from '../store'
import { Icon } from '../components/Icon'
import { TopBanner } from '../components/TopBanner'
import { RecipeBrowser } from '../components/RecipeBrowser'

export function Opskrifter({ onOpenRecipe, onNewRecipe }: { onOpenRecipe: (id: string) => void; onNewRecipe: () => void }) {
  const count = useRecipes().length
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
      <RecipeBrowser onOpenRecipe={onOpenRecipe} />
    </section>
  )
}
