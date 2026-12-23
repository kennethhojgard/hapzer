import type { Ingredient } from '../types'
import { Sheet } from './Sheet'
import { IngredientIcon } from './IngredientIcon'
import { dailyReference, foodFor } from '../data/foods'
import { ingredientNutrients } from '../lib/foodNutrition'
import { allergenLabel, ingredientAllergens } from '../lib/allergens'
import { formatAmount } from '../lib/ingredients'
import { placeLabel, shelfLife } from '../lib/shelfLife'
import { Icon } from './Icon'
import './household.css'

const fmt = (n: number, digits = 1) => n.toLocaleString('da-DK', { maximumFractionDigits: n >= 10 ? 0 : digits })

const rows: { key: keyof typeof dailyReference | 'fat' | 'carbs'; label: string; unit: string }[] = [
  { key: 'kcal', label: 'Energi', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'fat', label: 'Fedt', unit: 'g' },
  { key: 'carbs', label: 'Kulhydrat', unit: 'g' },
  { key: 'fiber', label: 'Kostfibre', unit: 'g' },
  { key: 'vitC', label: 'C-vitamin', unit: 'mg' },
  { key: 'vitD', label: 'D-vitamin', unit: 'µg' },
  { key: 'b12', label: 'B12-vitamin', unit: 'µg' },
  { key: 'folate', label: 'Folat', unit: 'µg' },
  { key: 'iron', label: 'Jern', unit: 'mg' },
  { key: 'calcium', label: 'Calcium', unit: 'mg' },
]

/** Næringsindhold for én ingrediens, pr. 100 g og i den mængde retten bruger */
export function IngredientInfoSheet({ ingredient, onClose }: { ingredient: Ingredient; onClose: () => void }) {
  const food = foodFor(ingredient.name)
  const inDish = ingredientNutrients(ingredient)
  const allergens = ingredientAllergens(ingredient.name)
  const life = shelfLife(ingredient.name)
  return (
    <Sheet title={ingredient.name.charAt(0).toUpperCase() + ingredient.name.slice(1)} onClose={onClose}>
      <div className="ing-head">
        <IngredientIcon name={ingredient.name} size="large" />
        <div>
          {food ? <strong>{food.name}</strong> : <strong>{ingredient.name}</strong>}
          {ingredient.amount != null && (
            <p className="subtle">
              I retten: {formatAmount(ingredient.amount, ingredient.unit)}
              {inDish && ` · ca. ${fmt(inDish.grams, 0)} g · ${fmt(inDish.n.kcal, 0)} kcal`}
            </p>
          )}
        </div>
      </div>
      {allergens.length > 0 && <p className="allergen-line">Kan indeholde: {allergens.map(allergenLabel).join(', ')}</p>}
      {life && (
        <section className="shelf-life" aria-label="Holdbarhed">
          <h3>Holdbarhed</h3>
          <div className="shelf-tiles">
            <div className="shelf-tile">
              <Icon name={life.place === 'køl' ? 'fridge' : 'pantry'} size={20} />
              <small>{placeLabel[life.place]}</small>
              <strong>{life.keep}</strong>
            </div>
            {life.opened && (
              <div className="shelf-tile">
                <Icon name="open" size={20} />
                <small>Åbnet</small>
                <strong>{life.opened}</strong>
              </div>
            )}
            <div className={`shelf-tile frost${life.frost > 0 ? '' : ' no'}`}>
              <Icon name="snow" size={20} />
              <small>Fryser</small>
              <strong>{life.frost > 0 ? `${life.frost} mdr.` : life.frost < 0 ? 'Ikke nødvendigt' : 'Ikke egnet'}</strong>
            </div>
          </div>
          {life.tip && (
            <p className="shelf-tip">
              <Icon name="bulb" size={18} />
              <span>{life.tip}</span>
            </p>
          )}
          <p className="hint">Vejledende. Datoen på pakken og jeres sanser går forud.</p>
        </section>
      )}
      {food ? (
        <>
          <table className="nutri-table">
            <tbody>
              <tr>
                <td>
                  <strong>Pr. 100 g</strong>
                </td>
                <td />
                <td className="hint">af dagsbehov</td>
              </tr>
              {rows.map((r) => {
                const v = food[r.key]
                const ref = r.key in dailyReference ? dailyReference[r.key as keyof typeof dailyReference] : undefined
                return (
                  <tr key={r.key}>
                    <td>{r.label}</td>
                    <td>{v < 0 ? 'ikke målt' : `${fmt(v)} ${r.unit}`}</td>
                    <td>{ref && v >= 0 ? `${Math.round((v / ref) * 100)} %` : ''}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="hint">
            {food.fridaId
              ? '© Den Danske Fødevaredatabase, version 6.1 (maj 2026), DTU Fødevareinstituttet.'
              : 'Skøn ud fra varedeklarationer, varen findes ikke i Fødevaredatabasen.'}{' '}
            Dagsbehov er for en voksen efter de nordiske anbefalinger.
          </p>
        </>
      ) : (
        <p className="subtle">Vi har ikke næringsdata for denne vare endnu.</p>
      )}
    </Sheet>
  )
}
