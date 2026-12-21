import { useMemo, useState } from 'react'
import type { Recipe } from '../types'
import { useData, useRecipes, useSuitable, pantryOf } from '../store'
import { FreezerCard } from './FreezerCard'
import { inPantry, shopName } from '../lib/ingredients'
import { isLeftoverDish } from '../lib/leftovers'
import { Icon } from './Icon'
import { RecipeCard } from './RecipeCard'

const KEY = 'hapzer:fridge'
const load = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** "gulerødder" finder også "gulerod" i en opskrift: sammenlign på ordets stamme */
const stem = (w: string) => (w.length >= 5 ? w.replace(/(erne|ene|er|e|r)$/, '') : w)
const split = (t: string) => t.toLowerCase().split(/[\s,()/-]+/).filter(Boolean)
/** Alle ord i søgningen skal passe, så "hakket oksekød" også finder "oksekød, hakket" */
const has = (ingredient: string, term: string) => {
  const parts = split(ingredient)
  return split(term).every((word) => {
    const s = stem(word)
    return parts.some((x) => x.startsWith(word) || (s.length >= 3 && x.startsWith(s)))
  })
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
      <FreezerCard onSearch={addWord} searching={items} />
      <p className="hint">Skriv det, I har i køleskab, fryser eller skab, der skal bruges. Så finder appen retter, og viser hvad I mangler. Salt, olie og krydderier regnes som noget, I har.</p>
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
        <div className="chip-row">
          {items.map((w) => (
            <button key={w} className="chip small active-filter" onClick={() => save(items.filter((x) => x !== w))} aria-label={`Fjern ${w}`}>
              {w} <Icon name="close" size={12} />
            </button>
          ))}
          <button className="text-btn small" onClick={() => save([])}>
            Ryd alt
          </button>
        </div>
      )}
      {items.length > 0 && (
        <p className="result-count">{hits.length ? (hits.length >= 40 ? 'De 40 retter, der passer bedst' : `${hits.length} retter bruger noget af det`) : 'Ingen retter bruger det. Prøv et andet ord, fx "kylling" i stedet for "kyllingebryst".'}</p>
      )}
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
    </>
  )
}
