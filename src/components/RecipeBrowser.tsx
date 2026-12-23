import { useMemo, useState } from 'react'
import { CuisineIcon, CuisineLabel } from './CuisineIcon'
import { useData, useRecipes, useSuitable } from '../store'
import { isFavorite } from '../lib/taste'
import { cookMinutes, isLeftoverDish } from '../lib/leftovers'
import { proteinOf } from '../lib/planner'
import { THEMES, fitsTheme, themeOf, type ThemeId } from '../lib/themes'
import { ThemeIcon } from './ThemeIcon'
import { seasonInfo } from '../lib/season'
import type { EquipmentId, Protein, Recipe } from '../types'
import { EQUIPMENT, recipeEquipment } from '../lib/equipment'
import { RecipeCard } from './RecipeCard'
import { Icon } from './Icon'
import { Sheet } from './Sheet'
import { timeColor } from './TimeChip'

type Quick = 'alle' | 'favoritter'
type Season = 'nu' | 'saesonret'

interface Filters {
  cuisines: string[]
  maxTime: number | null
  types: ThemeId[]
  meat: Meat[]
  season: Season | null
  equipment: EquipmentId[]
}
const empty: Filters = { cuisines: [], maxTime: null, types: [], meat: [], season: null, equipment: [] }

const quickLabels: Record<Quick, string> = { alle: 'Alle', favoritter: 'Favoritter' }
const times = [20, 30, 45, 60]
// Kød, der ikke har sit eget tema. Fisk, kylling og kødløs ligger under Type (samme liste som temadagene)
type Meat = Extract<Protein, 'okse' | 'svin' | 'lam'>
const MEAT: { id: Meat; label: string; icon: string }[] = [
  { id: 'okse', label: 'Okse', icon: 'oksekoed' },
  { id: 'svin', label: 'Svin', icon: 'svinekoed' },
  { id: 'lam', label: 'Lam', icon: 'lammekoed' },
]
const seasonIcons: Record<Season, string> = { nu: '🌱', saesonret: '🎄' }
const seasonLabels: Record<Season, string> = { nu: 'I sæson nu', saesonret: 'Sæsonretter (fx jul)' }

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
const countActive = (f: Filters) =>
  f.cuisines.length + f.types.length + f.meat.length + (f.maxTime ? 1 : 0) + (f.season ? 1 : 0) + f.equipment.length

function matches(r: Recipe, f: Filters, month: number, all: Recipe[]) {
  if (f.cuisines.length && !f.cuisines.includes(r.cuisine)) return false
  if (f.maxTime && cookMinutes(r, all) > f.maxTime) return false
  // Flere typer = én af dem skal passe
  if (f.types.length && !f.types.some((t) => fitsTheme(r, t, cookMinutes(r, all)))) return false
  if (f.meat.length && !f.meat.includes(proteinOf(r) as Meat)) return false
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
    ...filters.types.map((t) => ({ label: themeOf(t)?.label ?? t, clear: () => setFilters({ ...filters, types: toggle(filters.types, t) }) })),
    ...filters.meat.map((m) => ({ label: MEAT.find((x) => x.id === m)!.label, clear: () => setFilters({ ...filters, meat: toggle(filters.meat, m) }) })),
    ...(filters.season ? [{ label: seasonLabels[filters.season], clear: () => setFilters({ ...filters, season: null }) }] : []),
    ...filters.equipment.map((e) => ({ label: EQUIPMENT.find((x) => x.id === e)?.label ?? e, clear: () => setFilters({ ...filters, equipment: toggle(filters.equipment, e) }) })),
  ]

  return (
    <>
      <div className="search-row">
        <div className="search-box">
          <Icon name="sog" size={20} />
          <input placeholder="Søg ret eller ingrediens" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Søg i opskrifter" />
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
              {THEMES.map((t) => (
                <button key={t.id} className={`chip${filters.types.includes(t.id) ? ' on' : ''}`} onClick={() => setFilters({ ...filters, types: toggle(filters.types, t.id) })}>
                  <ThemeIcon id={t.id} className="chip-equip-img" /> {t.label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="filter-group">
            <legend>Kød</legend>
            <div className="chip-row">
              {MEAT.map((m) => (
                <button key={m.id} className={`chip${filters.meat.includes(m.id) ? ' on' : ''}`} onClick={() => setFilters({ ...filters, meat: toggle(filters.meat, m.id) })}>
                  <img className="chip-equip-img" src={`${import.meta.env.BASE_URL}ingredients/${m.icon}.webp`} alt="" /> {m.label}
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
                  <img className="chip-equip-img" src={`${import.meta.env.BASE_URL}equipment/${e.id}.webp`} alt="" /> {e.label}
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
