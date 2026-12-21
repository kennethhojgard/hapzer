import { useState } from 'react'
import { useData, toggleFavorite, deleteRecipe, setMeal, addShoppingItem } from '../store'
import { Sheet } from '../components/Sheet'
import { Icon } from '../components/Icon'
import { formatAmount, guessAisle, scaleIngredient } from '../lib/ingredients'
import { addDays, dayName, shortDate, toKey } from '../lib/dates'

export function RecipeDetail({ id, onClose, onEdit }: { id: string; onClose: () => void; onEdit: () => void }) {
  const recipe = useData((d) => d.recipes.find((r) => r.id === id))
  const defaultServings = useData((d) => d.settings.defaultServings)
  const [servings, setServings] = useState<number | null>(null)
  const [planned, setPlanned] = useState<string | null>(null)
  if (!recipe) return null
  const s = servings ?? recipe.servings
  const factor = s / (recipe.servings || 1)
  const next7 = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i))

  const addToList = () => {
    recipe.ingredients.forEach((ing) => {
      const sc = scaleIngredient(ing, factor)
      addShoppingItem({ name: sc.name, amount: sc.amount, unit: sc.unit, aisle: guessAisle(sc.name) })
    })
    setPlanned('Ingredienserne er lagt på indkøbslisten.')
  }

  return (
    <Sheet title={recipe.title} onClose={onClose}>
      <div className="detail-meta">
        <span className="chip">{recipe.cuisine}</span>
        <span className="meta">
          <Icon name="clock" size={16} /> {recipe.timeMinutes} min
        </span>
        {recipe.tags.map((t) => (
          <span key={t} className="chip outline">
            {t}
          </span>
        ))}
      </div>

      <div className="detail-actions">
        <button className={`btn secondary${recipe.favorite ? ' fav-on' : ''}`} onClick={() => toggleFavorite(recipe.id)}>
          <Icon name="heart" size={18} filled={recipe.favorite} /> {recipe.favorite ? 'Favorit' : 'Gør til favorit'}
        </button>
        <button className="btn secondary" onClick={onEdit}>
          <Icon name="edit" size={18} /> Rediger
        </button>
      </div>

      <div className="field-row">
        <h3>Ingredienser</h3>
        <div className="stepper">
          <button onClick={() => setServings(Math.max(1, s - 1))} aria-label="Færre personer">
            −
          </button>
          <span>{s} pers.</span>
          <button onClick={() => setServings(s + 1)} aria-label="Flere personer">
            +
          </button>
        </div>
      </div>
      <ul className="ingredient-list">
        {recipe.ingredients.map((ing, i) => {
          const sc = scaleIngredient(ing, factor)
          return (
            <li key={i}>
              <span className="amount">{formatAmount(sc.amount, sc.unit)}</span>
              <span>{ing.name}</span>
            </li>
          )
        })}
      </ul>
      <button className="btn ghost full" onClick={addToList}>
        <Icon name="indkob" size={18} /> Læg på indkøbslisten
      </button>

      <h3>Fremgangsmåde</h3>
      <ol className="step-list">
        {recipe.steps.map((st, i) => (
          <li key={i}>{st}</li>
        ))}
      </ol>

      <h3>Læg i madplanen</h3>
      <div className="chip-row">
        {next7.map((d) => (
          <button
            key={toKey(d)}
            className="chip"
            onClick={() => {
              setMeal(toKey(d), { recipeId: recipe.id, servings: servings ?? defaultServings })
              setPlanned(`Lagt i madplanen ${dayName(d)} ${shortDate(d)}.`)
            }}
          >
            {dayName(d).slice(0, 3)} {d.getDate()}.
          </button>
        ))}
      </div>
      {planned && <p className="toast-inline">{planned}</p>}

      <button
        className="btn ghost danger full"
        onClick={() => {
          if (confirm(`Slet "${recipe.title}"? Den fjernes også fra madplanen.`)) {
            deleteRecipe(recipe.id)
            onClose()
          }
        }}
      >
        <Icon name="trash" size={18} /> Slet opskrift
      </button>
    </Sheet>
  )
}
