import { useMemo, useState } from 'react'
import type { Recipe } from '../types'
import { useData, useRecipes, useSuitable, pantryOf } from '../store'
import { isLeftoverDish } from '../lib/leftovers'
import { cap, guessAisle, inPantry } from '../lib/ingredients'
import { ingredientIconSlug } from '../lib/ingredientIcons'
import { IngredientIcon } from './IngredientIcon'
import { RecipeCard } from './RecipeCard'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { ingredientSeason } from '../lib/season'

type Group = 'koed' | 'fjerkrae' | 'fisk' | 'groent' | 'frugt' | 'mejeri' | 'kolonial' | 'broed'

const GROUPS: { id: Group; label: string; chip: string; icon: string }[] = [
  { id: 'koed', label: 'Kød', chip: 'Kød', icon: 'oksebov' },
  { id: 'fjerkrae', label: 'Fjerkræ', chip: 'Fjerkræ', icon: 'kyllingebryst' },
  { id: 'fisk', label: 'Fisk og skaldyr', chip: 'Fisk', icon: 'laks' },
  { id: 'groent', label: 'Grøntsager og krydderurter', chip: 'Grønt', icon: 'broccoli' },
  { id: 'frugt', label: 'Frugt og bær', chip: 'Frugt', icon: 'aeble' },
  { id: 'mejeri', label: 'Mejeri og æg', chip: 'Mejeri', icon: 'maelk' },
  { id: 'kolonial', label: 'Pasta, ris, bønner og nødder', chip: 'Kolonial', icon: 'pasta' },
  { id: 'broed', label: 'Brød', chip: 'Brød', icon: 'rugbroed' },
]

const FOWL = /kylling|kalkun|^and\b|ande|perlehøne/
const SEA = /laks|torsk|sej|rødspætte|helleflynder|pighvar|makrel|sild|tun|rejer|muslinger|kammusling|hummer|krabbe|fisk|kulmule|ørred|blæksprutte|ansjos/
const FRUIT = /æble|pære|citron|lime|appelsin|banan|bær|mango|ananas|melon|granatæble|kiwi|blomme|fersken|abrikos|vindrue|rabarber|dadler|rosiner|svesker|figner/

function groupOf(name: string): Group | null {
  if (FOWL.test(name)) return 'fjerkrae'
  if (SEA.test(name)) return 'fisk'
  const aisle = guessAisle(name)
  if (aisle === 'koed-fisk') return 'koed'
  if (aisle === 'frugt-groent') return FRUIT.test(name) ? 'frugt' : 'groent'
  if (aisle === 'mejeri') return 'mejeri'
  if (aisle === 'broed') return 'broed'
  if (aisle === 'kolonial' || aisle === 'frost') return 'kolonial'
  return null
}

interface Item {
  slug: string
  label: string
  group: Group
  recipes: Recipe[]
}

/** Råvarerne i kogebogen, samlet efter ikon: tryk på en råvare og se retterne med den */
export function IngredientExplorer({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const recipes = useRecipes()
  const suitable = useSuitable()
  const pantry = useData((d) => pantryOf(d.settings))
  const [q, setQ] = useState('')
  const [pick, setPick] = useState<Item | null>(null)
  const [groups, setGroups] = useState<Group[]>([])
  const [open, setOpen] = useState(false)
  const [season, setSeason] = useState(false)

  const items = useMemo(() => {
    const bySlug = new Map<string, { names: Map<string, number>; recipes: Map<string, Recipe> }>()
    const seenTitle = new Set<string>()
    for (const r of recipes) {
      const t = r.title.toLowerCase()
      if (isLeftoverDish(r) || seenTitle.has(t) || !suitable(r)) continue
      seenTitle.add(t)
      for (const ing of r.ingredients) {
        if (ing.leftover) continue
        const name = ing.name.toLowerCase().split(',')[0].trim()
        if (!name || inPantry(name, pantry)) continue
        const slug = ingredientIconSlug(name)
        if (!slug) continue
        const e = bySlug.get(slug) ?? { names: new Map(), recipes: new Map() }
        e.names.set(name, (e.names.get(name) ?? 0) + 1)
        e.recipes.set(r.id, r)
        bySlug.set(slug, e)
      }
    }
    const out: Item[] = []
    for (const [slug, e] of bySlug) {
      if (e.recipes.size < 2) continue
      // Navnet de fleste retter bruger, fx "kyllingebryst" frem for "kyllingebryst uden skind"
      const label = [...e.names].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0]
      const group = groupOf(label)
      if (!group) continue
      out.push({
        slug,
        label: cap(label),
        group,
        recipes: [...e.recipes.values()],
      })
    }
    return out.sort((a, b) => b.recipes.length - a.recipes.length)
  }, [recipes, suitable, pantry])

  const needle = q.trim().toLowerCase()
  const month = new Date().getMonth() + 1
  const inSeason = (i: Item) => !!ingredientSeason(i.label)?.months.includes(month) && (ingredientSeason(i.label)?.months.length ?? 12) < 12
  const nFilters = groups.length + (season ? 1 : 0)
  const shown = items.filter((i) => (!needle || i.label.toLowerCase().includes(needle)) && (!groups.length || groups.includes(i.group)) && (!season || inSeason(i)))

  return (
    <>
      <div className="search-row">
        <div className="search-box">
          <Icon name="sog" size={20} />
          <input type="search" placeholder="Søg efter en råvare" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Søg efter en råvare" />
          {q && (
            <button className="icon-btn small subtle" onClick={() => setQ('')} aria-label="Ryd søgning">
              <Icon name="close" size={16} />
            </button>
          )}
        </div>
        <button className={`filter-btn${nFilters ? ' on' : ''}`} onClick={() => setOpen(true)} aria-label={`Filtre${nFilters ? `, ${nFilters} valgt` : ''}`}>
          <Icon name="filter" size={20} />
          {nFilters > 0 && <span className="filter-count">{nFilters}</span>}
        </button>
      </div>
      <div className="chip-row scroll" aria-label="Vis">
        <button aria-pressed={!season} className={`chip${!season ? ' on' : ''}`} onClick={() => setSeason(false)}>
          Alle
        </button>
        <button aria-pressed={season} className={`chip${season ? ' on' : ''}`} onClick={() => setSeason(true)}>
          I sæson
        </button>
      </div>
      {groups.length > 0 && (
        <div className="chip-row">
          {groups.map((g) => (
            <button
              key={g}
              className="chip small active-filter"
              onClick={() => setGroups(groups.filter((x) => x !== g))}
              aria-label={`Fjern filter ${GROUPS.find((x) => x.id === g)?.chip}`}
            >
              {GROUPS.find((x) => x.id === g)?.chip} <Icon name="close" size={12} />
            </button>
          ))}
        </div>
      )}
      <p className="subtle">{shown.length === items.length ? `${items.length} råvarer · tryk og se retterne med dem` : `${shown.length} af ${items.length} råvarer`}</p>
      {GROUPS.map((g) => {
        const list = shown.filter((i) => i.group === g.id)
        if (!list.length) return null
        return (
          <section key={g.id} className="ing-group">
            <h3>{g.label}</h3>
            <div className="ing-grid">
              {list.map((i) => (
                <button key={i.slug} className="ing-tile" onClick={() => setPick(i)}>
                  <IngredientIcon name={i.label} size="large" />
                  <strong>{i.label}</strong>
                  <small>
                    {i.recipes.length} {i.recipes.length === 1 ? 'ret' : 'retter'}
                  </small>
                </button>
              ))}
            </div>
          </section>
        )
      })}
      {!shown.length && <p className="hint">{needle ? `Ingen råvarer passer på "${q}".` : 'Ingen råvarer passer på filteret.'}</p>}
      {pick && (
        <Sheet title={pick.label} onClose={() => setPick(null)}>
          <p className="subtle">
            {pick.recipes.length} {pick.recipes.length === 1 ? 'ret' : 'retter'} med {pick.label.toLowerCase()}
          </p>
          <div className="card-list">
            {pick.recipes.map((r) => (
              <RecipeCard
                key={r.id}
                recipe={r}
                onClick={() => {
                  setPick(null)
                  onOpenRecipe(r.id)
                }}
              />
            ))}
          </div>
        </Sheet>
      )}
      {open && (
        <Sheet title="Filtrér råvarer" onClose={() => setOpen(false)}>
          <fieldset className="filter-group">
            <legend>Varegruppe</legend>
            <div className="chip-row">
              {GROUPS.map((g) => (
                <button
                  key={g.id}
                  className={`chip${groups.includes(g.id) ? ' on' : ''}`}
                  onClick={() => setGroups(groups.includes(g.id) ? groups.filter((x) => x !== g.id) : [...groups, g.id])}
                >
                  <img className="chip-equip-img" src={`${import.meta.env.BASE_URL}ingredients/${g.icon}.webp`} alt="" /> {g.chip}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="filter-group">
            <legend>Sæson</legend>
            <div className="chip-row">
              <button className={`chip${season ? ' on' : ''}`} onClick={() => setSeason(!season)}>
                <Icon name="sun" size={16} /> I dansk sæson nu
              </button>
            </div>
          </fieldset>
          <div className="sheet-footer">
            <button
              className="btn ghost"
              onClick={() => {
                setGroups([])
                setSeason(false)
              }}
              disabled={!nFilters}
            >
              Nulstil
            </button>
            <button className="btn primary" onClick={() => setOpen(false)}>
              Vis {shown.length} råvarer
            </button>
          </div>
        </Sheet>
      )}
    </>
  )
}
