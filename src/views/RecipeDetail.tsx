import { useState } from 'react'
import { useData, useRecipe, toggleFavorite, deleteRecipe, setMeal, addShoppingItem } from '../store'
import { Sheet } from '../components/Sheet'
import { Icon } from '../components/Icon'
import { ThermomixBadge, recipeLinkLabel } from '../components/ThermomixBadge'
import { formatAmount, guessAisle, scaleIngredient } from '../lib/ingredients'
import { addDays, dayName, shortDate, toKey } from '../lib/dates'
import { formatKr, recipeCost } from '../lib/prices'
import { seasonInfo } from '../lib/season'
import { healthOf, proteinLabels, proteinOf } from '../lib/planner'
import { dishNutrition } from '../lib/nutrition'
import { OthersRatings, RatingButtons } from '../components/RatingButtons'
import { RecipeImage } from '../components/RecipeImage'

const healthText = { 1: 'Hyggemad', 2: 'Almindelig', 3: 'Let og sund' } as const

export function RecipeDetail({ id, onClose, onEdit }: { id: string; onClose: () => void; onEdit: () => void }) {
  const recipe = useRecipe(id)
  const defaultServings = useData((d) => d.settings.defaultServings)
  const [servings, setServings] = useState<number | null>(null)
  const [planned, setPlanned] = useState<string | null>(null)
  if (!recipe) return null
  const s = servings ?? recipe.servings
  const factor = s / (recipe.servings || 1)
  const next7 = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i))
  const cost = recipeCost(recipe)
  const season = seasonInfo(recipe, new Date().getMonth() + 1)
  const nut = dishNutrition(recipe)
  const nutBits = [
    `ca. ${Math.round(nut.veg / 10) * 10} g grønt pr. person`,
    nut.fish > 0 && `${Math.round(nut.fish / 10) * 10} g fisk`,
    nut.redMeat > 0 && `${Math.round(nut.redMeat / 10) * 10} g rødt kød`,
    nut.legumes && 'bælgfrugter',
    nut.wholegrain && 'fuldkorn',
  ].filter(Boolean)

  const addToList = () => {
    recipe.ingredients.forEach((ing) => {
      const sc = scaleIngredient(ing, factor)
      addShoppingItem({ name: sc.name, amount: sc.amount, unit: sc.unit, aisle: guessAisle(sc.name) })
    })
    setPlanned('Ingredienserne er lagt på indkøbslisten.')
  }

  return (
    <Sheet title={recipe.title} onClose={onClose}>
      <RecipeImage recipe={recipe} size="hero" />
      <div className="detail-meta">
        {recipe.thermomix && <ThermomixBadge large />}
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

      {recipe.url && (
        <a className="btn primary full recipe-link" href={recipe.url} target="_blank" rel="noopener noreferrer">
          {recipeLinkLabel(recipe.url)}
        </a>
      )}

      <div className="facts">
        <div>
          <span className="fact-label">Pris</span>
          <strong>{formatKr(cost.perServing * s)}</strong>
          <span className="hint">ca. {formatKr(cost.perServing)} pr. person</span>
        </div>
        <div>
          <span className="fact-label">Hovedingrediens</span>
          <strong>{proteinLabels[proteinOf(recipe)]}</strong>
          <span className="hint">{healthText[healthOf(recipe)]}</span>
        </div>
      </div>
      {(season.inSeason.length > 0 || season.outOfSeason.length > 0 || season.seasonalDish) && (
        <p className="season-line">
          {season.seasonalDish && <strong>Sæsonret lige nu. </strong>}
          {season.inSeason.length > 0 && <>I sæson: {season.inSeason.join(', ')}. </>}
          {season.outOfSeason.length > 0 && <>Ikke dansk sæson nu: {season.outOfSeason.join(', ')}.</>}
        </p>
      )}
      <p className="season-line">
        <strong>Sundhed:</strong> {nutBits.join(', ')}.
      </p>
      {cost.onOffer.length > 0 && <p className="season-line offer-text">På tilbud: {cost.onOffer.join(', ')}</p>}

      <div className="detail-actions">
        <button className={`btn secondary${recipe.favorite ? ' fav-on' : ''}`} onClick={() => toggleFavorite(recipe.id)}>
          <Icon name="heart" size={18} filled={recipe.favorite} /> {recipe.favorite ? 'Favorit' : 'Gør til favorit'}
        </button>
        <button className="btn secondary" onClick={onEdit}>
          <Icon name="edit" size={18} /> Rediger
        </button>
      </div>

      <h3>Hvad synes du?</h3>
      <RatingButtons recipeId={recipe.id} />
      <OthersRatings recipeId={recipe.id} />
      <p className="hint">Madplanen lærer af jeres bedømmelser: flere retter som dem I elsker, og ikke dem I siger nej tak til.</p>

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
      {recipe.tags.includes('vores madplan') && !recipe.steps.length && (
        <p className="hint">Ingredienserne er gættet ud fra rettens navn, så indkøbslisten og prisen bliver cirka rigtige. Ret dem til under Rediger.</p>
      )}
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
      {recipe.steps.length ? (
        <ol className="step-list">
          {recipe.steps.map((st, i) => (
            <li key={i}>{st}</li>
          ))}
        </ol>
      ) : (
        <p className="subtle">
          {recipe.url
            ? `Fremgangsmåden står i opskriften. Tryk "${recipeLinkLabel(recipe.url)}" øverst.`
            : 'Der er ingen fremgangsmåde endnu. Tryk Rediger for at skrive den eller tilføje et link.'}
        </p>
      )}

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
