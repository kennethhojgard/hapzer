import { useState } from 'react'
import { setRecipeList } from '../lib/recipeNav'
import { useData, useRecipes } from '../store'
import { averageRating, isFavorite } from '../lib/taste'
import { isLeftoverDish } from '../lib/leftovers'
import { RecipeCard } from './RecipeCard'

const SHOW = 4

/** Husstandens favoritretter (❤️ eller høj bedømmelse) som et modul under Hjem (Kenneth 27/12) */
export function FavoritesPanel({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const recipes = useRecipes()
  const ratings = useData((d) => d.settings.ratings)
  const [all, setAll] = useState(false)
  const favs = recipes
    .filter((r) => !isLeftoverDish(r) && isFavorite(r, ratings))
    .sort((a, b) => (averageRating(ratings, b.id) ?? 0) - (averageRating(ratings, a.id) ?? 0) || a.title.localeCompare(b.title, 'da'))
  const shown = all ? favs : favs.slice(0, SHOW)

  return (
    <div className="panel favorites-panel">
      <h3>Favoritretter</h3>
      {favs.length === 0 ? (
        <p className="subtle">Tryk på hjertet på en opskrift, så samles jeres favoritter her.</p>
      ) : (
        <>
          <div className="card-list">
            {shown.map((r) => (
              <RecipeCard key={r.id} recipe={r} onClick={() => (setRecipeList(favs.map((x) => x.id)), onOpenRecipe(r.id))} />
            ))}
          </div>
          {favs.length > SHOW && (
            <button className="text-btn" onClick={() => setAll(!all)}>
              {all ? 'Vis færre' : `Vis alle ${favs.length}`}
            </button>
          )}
        </>
      )}
    </div>
  )
}
