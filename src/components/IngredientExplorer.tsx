import { softLong } from '../lib/softHyphen'
import { useMemo, useState } from 'react'
import type { Recipe } from '../types'
import { useData, useRecipes, useSuitable, pantryOf } from '../store'
import { isLeftoverDish } from '../lib/leftovers'
import { cap, inPantry } from '../lib/ingredients'
import { ingredientIconSlug } from '../lib/ingredientIcons'
import { IngredientIcon } from './IngredientIcon'
import { Sheet } from './Sheet'
import { IngredientInfoSheet } from './IngredientInfoSheet'
import { Icon } from './Icon'
import { ingredientSeason } from '../lib/season'
import { GROUPS, cleanLabel, groupOf, sameThing, type Group } from '../lib/ingredientGroups'

interface Item {
  key: string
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
      // Flere råvarer kan dele et ikon (entrecote og flanksteak, sej og kulmule). De skal hver have deres egen plads.
      // Navnet de fleste retter bruger bliver navnet, fx "kyllingebryst" frem for "kyllingebryst uden skind"
      const clusters: { label: string; names: string[] }[] = []
      for (const [name] of [...e.names].sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)) {
        const c = clusters.find((c) => sameThing(c.label, name))
        if (c) c.names.push(name)
        else clusters.push({ label: cleanLabel(name), names: [name] })
      }
      for (const c of clusters) {
        const group = groupOf(c.label)
        if (!group) continue
        const list = [...e.recipes.values()].filter((r) => r.ingredients.some((i) => c.names.includes(i.name.toLowerCase().split(',')[0].trim())))
        if (!list.length) continue
        out.push({ key: `${slug}:${c.label}`, slug, label: cap(c.label), group, recipes: list })
      }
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
                <button key={i.key} className="ing-tile" onClick={() => setPick(i)}>
                  <IngredientIcon name={i.label} size="large" />
                  <strong>{softLong(i.label)}</strong>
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
      {pick && <IngredientInfoSheet ingredient={{ name: pick.label.toLowerCase() }} startTab="retter" onClose={() => setPick(null)} onOpenRecipe={onOpenRecipe} />}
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
