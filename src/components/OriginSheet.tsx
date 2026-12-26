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
    <Sheet title={recipe.cuisine} onClose={onClose}>
      <div className="origin-head">
        <span className="origin-flag">
          <CuisineIcon cuisine={recipe.cuisine} />
        </span>
        <strong>{recipe.title}</strong>
      </div>
      {origin && (
        <section className="shelf-life">
          <h3>Rettens historie</h3>
          {origin.region && (
            <p className="origin-region">
              Fra <strong>{origin.region}</strong>
            </p>
          )}
          <p className="origin-text">{origin.text}</p>
        </section>
      )}
      {about && (
        <section className="shelf-life">
          <h3>Om {recipe.cuisine.toLowerCase()} mad</h3>
          <p className="origin-text">{about}</p>
        </section>
      )}
      {!origin && !about && <p className="subtle">Vi har ingen beskrivelse af denne ret endnu.</p>}
    </Sheet>
  )
}
