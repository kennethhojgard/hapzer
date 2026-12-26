import type { Recipe } from '../types'
import { Sheet } from './Sheet'
import { CuisineIcon } from './CuisineIcon'
import { CUISINES } from '../data/cuisines'
import { originFor } from '../data/origins'

/** Tryk på landet i en opskrift: rettens oprindelse og historie, og hvad der er typisk for køkkenet */
export function OriginSheet({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const origin = originFor(recipe.title)
  const about = CUISINES[recipe.cuisine]
  return (
    <Sheet title="Rettens oprindelse" onClose={onClose}>
      <div className="origin-hero">
        <span className="origin-flag">
          <CuisineIcon cuisine={recipe.cuisine} />
        </span>
        <span className="origin-hero-text">
          <span className="origin-kicker">{recipe.cuisine} køkken</span>
          <strong className="origin-where">{origin?.region ?? recipe.cuisine}</strong>
          <span className="origin-dish">{recipe.title}</span>
        </span>
      </div>
      {origin && (
        <section className="origin-card">
          <h3>Historien bag retten</h3>
          <p>{origin.text}</p>
        </section>
      )}
      {about && (
        <section className="origin-card soft">
          <h3>Om {recipe.cuisine.toLowerCase()} mad</h3>
          <p>{about}</p>
        </section>
      )}
      {!origin && !about && <p className="subtle">Vi har ingen beskrivelse af denne ret endnu.</p>}
    </Sheet>
  )
}
