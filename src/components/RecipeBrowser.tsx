import { useMemo, useState } from 'react'
import { CuisineIcon, CuisineLabel } from './CuisineIcon'
import { useData, useRecipes, useSuitable } from '../store'
import { isFavorite } from '../lib/taste'
import { cookMinutes, isLeftoverDish } from '../lib/leftovers'
import { healthOf, proteinLabels, proteinOf } from '../lib/planner'
import { seasonInfo } from '../lib/season'
import type { EquipmentId, Protein, Recipe } from '../types'
import { EQUIPMENT, recipeEquipment } from '../lib/equipment'
import { RecipeCard } from './RecipeCard'
import { Icon } from './Icon'
import { Sheet } from './Sheet'
import { ThermomixBadge } from './ThermomixBadge'
import { timeColor } from './TimeChip'

type Quick = 'alle' | 'favoritter'
type Season = 'nu' | 'saesonret'

interface Filters {
  cuisines: string[]
  maxTime: number | null
  proteins: Protein[]
  health: (1 | 3)[]
  season: Season | null
  equipment: EquipmentId[]
}
const empty: Filters = { cuisines: [], maxTime: null, proteins: [], health: [], season: null, equipment: [] }

const quickLabels: Record<Quick, string> = { alle: 'Alle', favoritter: 'Favoritter' }
const times = [20, 30, 45, 60]
const healthLabels = { 3: 'Let og sund', 1: 'Hyggemad' } as const
const healthIcons = { 3: '🥗', 1: '🍕' } as const
const proteinIcons: Record<Protein, string> = { okse: '🐄', svin: '🐖', lam: '🐑', kylling: '🐔', fisk: '🐟', skaldyr: '🦐', vegetar: '🥦' }
const seasonIcons: Record<Season, string> = { nu: '🌱', saesonret: '🎄' }
const seasonLabels: Record<Season, string> = { nu: 'I sæson nu', saesonret: 'Sæsonretter (fx jul)' }

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
const countActive = (f: Filters) =>
  f.cuisines.length + f.proteins.length + f.health.length + (f.maxTime ? 1 : 0) + (f.season ? 1 : 0) + f.equipment.length

function matches(r: Recipe, f: Filters, month: number, all: Recipe[]) {
  if (f.cuisines.length && !f.cuisines.includes(r.cuisine)) return false
  if (f.maxTime && cookMinutes(r, all) > f.maxTime) return false
  if (f.proteins.length && !f.proteins.includes(proteinOf(r))) return false
  if (f.health.length && !f.health.includes(healthOf(r) as 1 | 3)) return false
  if (f.equipment.length && !f.equipment.some((e) => recipeEquipment(r).includes(e))) return false
  if (f.season) {
    const s = seasonInfo(r, month)
    if (f.season === 'saesonret' ? !s.seasonalDish : s.offSeasonDish || !(s.seasonalDish || s.score > 0.3)) return false
  }
  return true
}

/** Søgning og filtre i opskrifterne: køkken, tid, type, sæson og køkkenredskaber */
export function RecipeBrowser({ onOpenRecipe, cuisine }: { onOpenRecipe: (id: string) => void; cuisine?: string | null }) {
  // Rester-retter står kun i madplanen
  const allRecipes = useRecipes()
  const recipes = allRecipes.filter((r) => !isLeftoverDish(r))
  const ratings = useData((d) => d.settings.ratings)
  const [q, setQ] = useState('')
  const [quick, setQuick] = useState<Quick>('alle')
  const [filters, setFilters] = useState<Filters>(() => (cuisine ? { ...empty, cuisines: [cuisine] } : empty))
  const [open, setOpen] = useState(false)
  const month = new Date().getMonth() + 1
  // Retter husstanden ikke kan lave (udstyr) eller som nogen ikke tåler eller har fravalgt, skjules som standard
  const suitable = useSuitable()
  const [showAll, setShowAll] = useState(false)

  // Kun redskaber som mindst én ret bruger
  const tools = useMemo(() => {
    const used = new Set(recipes.flatMap(recipeEquipment))
    return EQUIPMENT.filter((e) => used.has(e.id))
  }, [recipes])
  const cuisines = useMemo(() => [...new Set(recipes.map((r) => r.cuisine))].sort((a, b) => a.localeCompare(b, 'da')), [recipes])
  // Flere ord = alle skal matche (titel, køkken, mærker eller ingredienser)
  const words = q.toLowerCase().split(/[\s,]+/).filter(Boolean)
  const list = recipes
    // Favoritter = retter med hjerte og retter I har givet "Elsker den"
    .filter((r) => (quick === 'favoritter' ? isFavorite(r, ratings) : true))
    .filter((r) => matches(r, filters, month, allRecipes))
    .filter((r) => {
      if (!words.length) return true
      const hay = [r.title, r.cuisine, ...r.tags, ...r.ingredients.map((i) => i.name)].join(' ').toLowerCase()
      return words.every((w) => hay.includes(w))
    })
  const unsuitable = showAll ? 0 : list.filter((r) => !suitable(r)).length
  const shown = (showAll ? list : list.filter((r) => suitable(r))).sort((a, b) => a.title.localeCompare(b.title, 'da'))
  const n = countActive(filters)

  // De valgte filtre som små chips, man kan fjerne enkeltvis
  const active: { label: string; cuisine?: string; clear: () => void }[] = [
    ...filters.cuisines.map((c) => ({ label: c, cuisine: c, clear: () => setFilters({ ...filters, cuisines: toggle(filters.cuisines, c) }) })),
    ...(filters.maxTime ? [{ label: `Under ${filters.maxTime} min`, clear: () => setFilters({ ...filters, maxTime: null }) }] : []),
    ...filters.proteins.map((p) => ({ label: proteinLabels[p], clear: () => setFilters({ ...filters, proteins: toggle(filters.proteins, p) }) })),
    ...filters.health.map((h) => ({ label: healthLabels[h], clear: () => setFilters({ ...filters, health: toggle(filters.health, h) }) })),
    ...(filters.season ? [{ label: seasonLabels[filters.season], clear: () => setFilters({ ...filters, season: null }) }] : []),
    ...filters.equipment.map((e) => ({ label: EQUIPMENT.find((x) => x.id === e)?.label ?? e, clear: () => setFilters({ ...filters, equipment: toggle(filters.equipment, e) }) })),
  ]

  return (
    <>
      <div className="search-row">
        <div className="search-box">
          <Icon name="sog" size={20} />
          <input placeholder="Søg ret eller ingrediens, fx kylling ris" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Søg i opskrifter" />
          {q && (
            <button className="icon-btn small subtle" onClick={() => setQ('')} aria-label="Ryd søgning">
              <Icon name="close" size={16} />
            </button>
          )}
        </div>
        <button className={`filter-btn${n ? ' on' : ''}`} onClick={() => setOpen(true)} aria-label={`Filtre${n ? `, ${n} valgt` : ''}`}>
          <Icon name="filter" size={20} />
          {n > 0 && <span className="filter-count">{n}</span>}
        </button>
      </div>

      <div className="chip-row scroll" aria-label="Vis">
        {(Object.keys(quickLabels) as Quick[]).map((k) => (
          <button key={k} aria-pressed={quick === k} className={`chip${quick === k ? ' on' : ''}`} onClick={() => setQuick(k)}>
            {quickLabels[k]}
          </button>
        ))}
        <button className={`chip${filters.season === 'nu' ? ' on' : ''}`} onClick={() => setFilters({ ...filters, season: filters.season === 'nu' ? null : 'nu' })}>
          I sæson
        </button>
      </div>

      {active.length > 0 && (
        <div className="chip-row">
          {active.map((a) => (
            <button key={a.label} className="chip small active-filter" onClick={a.clear} aria-label={`Fjern filter ${a.label}`}>
              {a.cuisine && <CuisineIcon cuisine={a.cuisine} />}
              {a.label} <Icon name="close" size={12} />
            </button>
          ))}
          <button className="text-btn small" onClick={() => setFilters(empty)}>
            Nulstil
          </button>
        </div>
      )}

      <p className="result-count">
        {shown.length === recipes.length ? `${recipes.length} opskrifter` : `${shown.length} af ${recipes.length} opskrifter`}
      </p>
      <div className="card-list">
        {shown.map((r) => (
          <RecipeCard key={r.id} recipe={r} onClick={() => onOpenRecipe(r.id)} />
        ))}
        {!shown.length && (
          <p className="empty">
            {n || words.length
              ? 'Ingen opskrifter matcher. Prøv færre filtre.'
              : quick === 'favoritter'
                ? 'Tryk på hjertet i en opskrift, eller giv den "Elsker den", så samles den her.'
                : 'Ingen opskrifter endnu.'}
          </p>
        )}
      </div>
      {(unsuitable > 0 || showAll) && (
        <button className="text-btn" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Skjul retter der ikke passer til jer' : `${unsuitable} retter er skjult (udstyr, allergier eller fravalg). Vis dem`}
        </button>
      )}

      {open && (
        <Sheet title="Filtrér opskrifter" onClose={() => setOpen(false)}>
          <fieldset className="filter-group">
            <legend>Tid</legend>
            <div className="chip-row">
              {times.map((t) => (
                <button key={t} className={`chip${filters.maxTime === t ? ' on' : ''}`} onClick={() => setFilters({ ...filters, maxTime: filters.maxTime === t ? null : t })}>
                  <span className="filter-clock" style={{ color: filters.maxTime === t ? undefined : timeColor(t).color }}>
                    <Icon name="clock" size={16} />
                  </span>
                  Under {t} min
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="filter-group">
            <legend>Type</legend>
            <div className="chip-row">
              {(Object.keys(proteinLabels) as Protein[]).map((p) => (
                <button key={p} className={`chip${filters.proteins.includes(p) ? ' on' : ''}`} onClick={() => setFilters({ ...filters, proteins: toggle(filters.proteins, p) })}>
                  <span aria-hidden="true">{proteinIcons[p]}</span> {proteinLabels[p]}
                </button>
              ))}
              {([3, 1] as const).map((h) => (
                <button key={h} className={`chip${filters.health.includes(h) ? ' on' : ''}`} onClick={() => setFilters({ ...filters, health: toggle(filters.health, h) })}>
                  <span aria-hidden="true">{healthIcons[h]}</span> {healthLabels[h]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="filter-group">
            <legend>Sæson</legend>
            <div className="chip-row">
              {(Object.keys(seasonLabels) as Season[]).map((s) => (
                <button key={s} className={`chip${filters.season === s ? ' on' : ''}`} onClick={() => setFilters({ ...filters, season: filters.season === s ? null : s })}>
                  <span aria-hidden="true">{seasonIcons[s]}</span> {seasonLabels[s]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="filter-group">
            <legend>Køkkenredskaber</legend>
            <div className="chip-row">
              {tools.map((e) => (
                <button key={e.id} className={`chip${filters.equipment.includes(e.id) ? ' on' : ''}`} onClick={() => setFilters({ ...filters, equipment: toggle(filters.equipment, e.id) })}>
                  {e.id === 'thermomix' ? <ThermomixBadge /> : <span aria-hidden="true">{e.emoji}</span>} {e.label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="filter-group">
            <legend>Køkken</legend>
            <div className="chip-row">
              {cuisines.map((c) => (
                <button key={c} className={`chip${filters.cuisines.includes(c) ? ' on' : ''}`} onClick={() => setFilters({ ...filters, cuisines: toggle(filters.cuisines, c) })}>
                  <CuisineLabel cuisine={c} />
                </button>
              ))}
            </div>
          </fieldset>
          <div className="sheet-footer">
            <button className="btn ghost" onClick={() => setFilters(empty)} disabled={!n}>
              Nulstil
            </button>
            <button className="btn primary" onClick={() => setOpen(false)}>
              Vis {shown.length} opskrifter
            </button>
          </div>
        </Sheet>
      )}
    </>
  )
}
