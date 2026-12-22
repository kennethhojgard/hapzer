import { useMemo, useState } from 'react'
import type { Recipe } from '../types'
import { useData, useRecipes, useSuitable, pantryOf } from '../store'
import { FreezerCard } from './FreezerCard'
import { cap, inPantry, shopName } from '../lib/ingredients'
import { IngredientIcon } from './IngredientIcon'
import { isLeftoverDish } from '../lib/leftovers'
import { ingredientHas as has } from '../lib/fridge'
import { Icon } from './Icon'
import { RecipeCard } from './RecipeCard'

const KEY = 'hapzer:fridge'
// Det, de fleste har liggende og gerne vil bruge op
const QUICK = ['kylling', 'hakket oksekød', 'æg', 'kartofler', 'ris', 'pasta', 'broccoli', 'gulerødder', 'fløde', 'ost', 'laks', 'bacon']
const load = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

interface Hit {
  recipe: Recipe
  got: string[]
  missing: string[]
}

/** Find retter ud fra det, I har i køleskabet. Salt, olie og krydderier tæller som "altid hjemme" */
export function FridgeFinder({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const recipes = useRecipes().filter((r) => !isLeftoverDish(r))
  const pantry = useData((d) => pantryOf(d.settings))
  const suitable = useSuitable()
  const [items, setItems] = useState<string[]>(load)
  const [text, setText] = useState('')

  const save = (next: string[]) => {
    setItems(next)
    localStorage.setItem(KEY, JSON.stringify(next))
  }
  const addWord = (w: string) => {
    const t = w.toLowerCase().trim()
    if (t && !items.includes(t)) save([...items, t])
  }
  const add = () => {
    const words = text
      .toLowerCase()
      .split(/[,\n]+/)
      .map((w) => w.trim())
      .filter((w) => w && !items.includes(w))
    if (words.length) save([...items, ...words])
    setText('')
  }

  const suggestions = QUICK.filter((w) => !items.includes(w)).slice(0, items.length ? 6 : 12)

  const hits = useMemo<Hit[]>(() => {
    if (!items.length) return []
    const out: Hit[] = []
    const seen = new Set<string>()
    for (const r of recipes) {
      // Samme ret kan findes både som jeres egen og i kogebogen
      const t = r.title.toLowerCase()
      if (!suitable(r) || seen.has(t)) continue
      seen.add(t)
      const got = new Set<string>()
      const missing: string[] = []
      for (const ing of r.ingredients) {
        if (ing.leftover) continue
        const clean = shopName(ing.name)
        const name = clean.name
        if (!name || inPantry(name, pantry) || inPantry(ing.name, pantry)) continue
        const match = items.find((w) => has(name, w) || has(ing.name, w))
        if (match) got.add(match)
        // Krydderier og urter står ikke som "mangler": dem har man som regel, eller kan undvære
        else if (!clean.spice && !missing.includes(name)) missing.push(name)
      }
      if (got.size) out.push({ recipe: r, got: [...got], missing })
    }
    // Flest af jeres ting brugt og færrest ting at købe først
    return out.sort((a, b) => a.missing.length - a.got.length * 2 - (b.missing.length - b.got.length * 2) || a.recipe.title.localeCompare(b.recipe.title, 'da')).slice(0, 40)
  }, [items, recipes, pantry, suitable])

  return (
    <>
      <section className="panel fridge-panel">
        <h3>
          <span aria-hidden="true">🥕</span> I køleskabet{items.length ? ` (${items.length})` : ''}
        </h3>
        <p className="hint">Vælg det, I har og gerne vil bruge, så finder appen retter og viser, hvad I mangler. Salt, olie og krydderier har I altid.</p>
        <form
          className="add-row"
          onSubmit={(e) => {
            e.preventDefault()
            add()
          }}
        >
          <input className="input" placeholder="Fx kylling, broccoli, ris" value={text} onChange={(e) => setText(e.target.value)} aria-label="Tilføj noget I har" />
          <button className="btn primary icon-only" aria-label="Tilføj">
            <Icon name="plus" />
          </button>
        </form>
        {items.length > 0 && (
          <div className="fridge-items">
            {items.map((w) => (
              <button key={w} className="fridge-item" onClick={() => save(items.filter((x) => x !== w))} aria-label={`Fjern ${w}`}>
                <IngredientIcon name={w} size="small" />
                <span>{cap(w)}</span>
                <Icon name="close" size={14} />
              </button>
            ))}
            <button className="text-btn small" onClick={() => save([])}>
              Ryd alt
            </button>
          </div>
        )}
        {suggestions.length > 0 && (
          <>
            <p className="fridge-sub">{items.length ? 'Har I også' : 'Hurtigt valg'}</p>
            <div className="fridge-items">
              {suggestions.map((w) => (
                <button key={w} className="fridge-item add" onClick={() => addWord(w)} aria-label={`Tilføj ${w}`}>
                  <IngredientIcon name={w} size="small" />
                  <span>{cap(w)}</span>
                  <Icon name="plus" size={14} />
                </button>
              ))}
            </div>
          </>
        )}
      </section>
      {items.length > 0 && (
        <p className="result-count">{hits.length ? (hits.length >= 40 ? 'De 40 retter, der passer bedst' : `${hits.length} retter bruger noget af det`) : 'Ingen retter bruger det. Prøv et andet ord, fx "kylling" i stedet for "kyllingebryst".'}</p>
      )}
      {hits.length > 0 && (
      <div className="card-list">
        {hits.map((h) => (
          <div key={h.recipe.id} className="fridge-hit">
            <RecipeCard recipe={h.recipe} onClick={() => onOpenRecipe(h.recipe.id)} />
            <p className={`fridge-line${h.missing.length ? '' : ' ready'}`}>
              {h.missing.length ? (
                <>
                  <strong>Mangler {h.missing.length}:</strong> {h.missing.slice(0, 5).join(', ')}
                  {h.missing.length > 5 ? ' …' : ''}
                </>
              ) : (
                <>
                  <Icon name="check" size={14} /> I har det hele
                </>
              )}
            </p>
          </div>
        ))}
      </div>
      )}
      <FreezerCard onSearch={addWord} searching={items} />
    </>
  )
}
