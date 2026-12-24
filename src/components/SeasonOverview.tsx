import { useMemo, useState } from 'react'
import type { Recipe } from '../types'
import { useRecipes, useSuitable } from '../store'
import { isLeftoverDish } from '../lib/leftovers'
import { cap } from '../lib/ingredients'
import { monthNamesLong, monthSpan, seasonItems, seasonYear } from '../lib/season'
import { Icon } from './Icon'
import { IngredientIcon } from './IngredientIcon'
import { RecipeCard } from './RecipeCard'
import { Sheet } from './Sheet'

interface Hit {
  recipe: Recipe
  share: number
  inNow: string[]
}

const joinList = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} og ${xs[xs.length - 1]}` : xs[0] ?? '')

function HitList({ hits, onOpen }: { hits: Hit[]; onOpen: (id: string) => void }) {
  return (
    <div className="card-list">
      {hits.map((h) => (
        <div key={h.recipe.id} className="fridge-hit">
          <RecipeCard recipe={h.recipe} onClick={() => onOpen(h.recipe.id)} />
          {h.inNow.length > 0 && (
            <p className="fridge-line ready">
              <Icon name="check" size={14} /> {cap(joinList(h.inNow))} i sæson
            </p>
          )}
        </div>
      ))}
    </div>
  )
}

/** Hvad er i dansk sæson i en måned, og hvilke retter passer bedst til den */
// Lange sammensatte ord deles ved sammensætningen (med bindestreg), aldrig midt i et ord
const JOINTS = ['brænde|nælde', 'jomfru|hummer', 'stenbider|rogn', 'torske|rogn', 'persille|rod', 'knold|selleri', 'stikkels|bær', 'peber|frugt', 'butter|nut', 'forårs|løg', 'rosen|kål', 'savoj|kål', 'spids|kål', 'blom|kål', 'grøn|kål', 'hvid|kål', 'rød|kål', 'rød|bede', 'rød|spætte', 'jord|skok', 'jord|bær', 'gule|rødder', 'rod|frugt', 'brom|bær', 'hind|bær', 'blå|bær', 'sol|bær', 'kirse|bær']
const soft = (label: string) => {
  const hit = JOINTS.find((j) => label.toLowerCase().endsWith(j.replace('|', '')))
  if (!hit) return label
  const tail = hit.split('|')[1]
  return `${label.slice(0, label.length - tail.length)}\u00AD${label.slice(label.length - tail.length)}`
}

export function SeasonOverview({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const recipes = useRecipes().filter((r) => !isLeftoverDish(r))
  const suitable = useSuitable()
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [pick, setPick] = useState<{ label: string; months: number[] } | null>(null)
  const items = seasonItems(month)
  const monthName = monthNamesLong[month - 1]
  const step = (d: number) => setMonth(((month - 1 + d + 12) % 12) + 1)

  // Alle egnede retter med sæsonvarer, én gang pr. titel
  const scored = useMemo(() => {
    const out: (Hit & { best: boolean; labels: string[] })[] = []
    const seen = new Set<string>()
    for (const r of recipes) {
      const t = r.title.toLowerCase()
      if (seen.has(t) || !suitable(r)) continue
      const y = seasonYear(r)
      if (!y.items.length && !r.months?.length) continue
      seen.add(t)
      out.push({
        recipe: r,
        share: y.share[month - 1],
        best: y.best.includes(month),
        inNow: y.items.filter((i) => i.months.includes(month)).map((i) => i.label),
        labels: y.items.map((i) => i.label),
      })
    }
    return out.sort((a, b) => b.share - a.share || b.inNow.length - a.inNow.length)
  }, [recipes, suitable, month])

  // Retter der passer bedst til måneden
  const hits = scored.filter((h) => h.best || h.share >= 0.5).slice(0, 40)
  // Alle retter med den valgte vare, bedst egnede først
  const pickHits = pick ? scored.filter((h) => h.labels.includes(pick.label)) : []

  const open = (id: string) => {
    setPick(null)
    onOpenRecipe(id)
  }

  return (
    <>
      <div className="season-head">
        <button className="icon-btn small" onClick={() => step(-1)} aria-label="Forrige måned">
          <Icon name="chevronLeft" />
        </button>
        <h2>{cap(monthName)}</h2>
        <button className="icon-btn small" onClick={() => step(1)} aria-label="Næste måned">
          <Icon name="chevronRight" />
        </button>
      </div>

      <section className="panel season-now-card">
        <h3>I dansk sæson</h3>
        <p className="hint">Bedst og billigst nu. Tryk på en vare for at se retter med den.</p>
        <div className="season-items">
          {items.map((i) => (
            <button key={i.label} className="season-item" onClick={() => setPick({ label: i.label, months: i.months })}>
              <IngredientIcon name={i.label} />
              <span className={`season-item-name${i.label.length >= 10 ? ' long' : ''}`}>{soft(cap(i.label))}</span>
              {i.tag && <span className={`season-tag ${i.tag === 'Ny' ? 'new' : 'last'}`}>{i.tag}</span>}
            </button>
          ))}
        </div>
      </section>

      <p className="result-count">{hits.length ? `${hits.length >= 40 ? 'De 40' : hits.length} retter, der passer bedst til ${monthName}` : 'Ingen sæsonretter fundet.'}</p>
      <HitList hits={hits} onOpen={onOpenRecipe} />

      {pick && (
        <Sheet title={cap(pick.label)} onClose={() => setPick(null)}>
          <div className="season-pick-head">
            <IngredientIcon name={pick.label} size="large" />
            <p>
              I dansk sæson i <strong>{monthSpan(pick.months)}</strong>.
            </p>
          </div>
          <p className="result-count">{pickHits.length ? `${pickHits.length} ${pickHits.length === 1 ? 'ret' : 'retter'} med ${pick.label}` : `Ingen retter med ${pick.label} endnu.`}</p>
          <HitList hits={pickHits} onOpen={open} />
        </Sheet>
      )}
    </>
  )
}
