import { useMemo, useState } from 'react'
import { setRecipeList } from '../lib/recipeNav'
import { CuisineIcon, CuisineLabel } from './CuisineIcon'
import { useData, useRecipes, useSuitable } from '../store'
import { isFavorite } from '../lib/taste'
import { cookMinutes, isLeftoverDish } from '../lib/leftovers'
import { THEMES, THEME_GROUPS, fitsTheme, themeOf, type ThemeId } from '../lib/themes'
import { ThemeIcon } from './ThemeIcon'
import { seasonInfo } from '../lib/season'
import type { EquipmentId, Recipe } from '../types'
import { EQUIPMENT, recipeEquipment } from '../lib/equipment'
import { RecipeCard } from './RecipeCard'
import { Icon } from './Icon'
import { Sheet } from './Sheet'
import { timeColor } from '../lib/timeLabel'
import { REGIONS, OTHER, regionOf } from '../lib/regions'

type Quick = 'alle' | 'favoritter'
type Season = 'nu' | 'saesonret'

interface Filters {
  regions: string[]
  cuisines: string[]
  maxTime: number | null
  types: ThemeId[]
  season: Season | null
  equipment: EquipmentId[]
}
const empty: Filters = { regions: [], cuisines: [], maxTime: null, types: [], season: null, equipment: [] }

const quickLabels: Record<Quick, string> = { alle: 'Alle', favoritter: 'Favoritter' }
const times = [20, 30, 45, 60, -60]
// Kød, der ikke har sit eget tema. Fisk, kylling og kødløs ligger under Type (samme liste som temadagene)
const seasonIcons: Record<Season, string> = { nu: '🌱', saesonret: '🎄' }
const seasonLabels: Record<Season, string> = { nu: 'I sæson nu', saesonret: 'Sæsonretter (fx jul)' }

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
const timeLabelOf = (t: number) => (t > 0 ? `Under ${t} min` : 'Over 1 time')

const countActive = (f: Filters) =>
  f.regions.length + f.cuisines.length + f.types.length + (f.maxTime ? 1 : 0) + (f.season ? 1 : 0) + f.equipment.length

function matches(r: Recipe, f: Filters, month: number, all: Recipe[]) {
  // Område og land: et valgt land snævrer sit område ind, ellers tæller hele området
  if (f.regions.length || f.cuisines.length) {
    const reg = regionOf(r.cuisine)
    const narrowed = f.cuisines.some((c) => regionOf(c).id === reg.id)
    const ok = narrowed ? f.cuisines.includes(r.cuisine) : f.regions.includes(reg.id)
    if (!ok) return false
  }
  // Negativ = over, fx -60 er retter over 1 time
  if (f.maxTime && (f.maxTime > 0 ? cookMinutes(r, all) > f.maxTime : cookMinutes(r, all) <= -f.maxTime)) return false
  // Flere typer = én af dem skal passe
  for (const g of THEME_GROUPS) {
    const picked = f.types.filter((t) => themeOf(t)?.group === g.id)
    if (picked.length && !picked.some((t) => fitsTheme(r, t, cookMinutes(r, all), all))) return false
  }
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
  const [filters, setFilters] = useState<Filters>(() => (cuisine ? { ...empty, regions: [regionOf(cuisine).id], cuisines: [cuisine] } : empty))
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
  // Områder med antal retter, og landene i hvert område (flest retter først)
  const regions = useMemo(() => {
    const count = new Map<string, number>()
    for (const r of recipes) count.set(r.cuisine, (count.get(r.cuisine) ?? 0) + 1)
    return [...REGIONS, OTHER]
      .map((reg) => {
        const cs = [...count.keys()].filter((c) => regionOf(c).id === reg.id).sort((a, b) => count.get(b)! - count.get(a)! || a.localeCompare(b, 'da'))
        return { ...reg, list: cs, n: cs.reduce((t, c) => t + count.get(c)!, 0) }
      })
      .filter((reg) => reg.n > 0)
  }, [recipes])
  const toggleRegion = (id: string) => {
    const on = filters.regions.includes(id)
    // Slås et område fra, forsvinder dets lande også
    setFilters({ ...filters, regions: toggle(filters.regions, id), cuisines: on ? filters.cuisines.filter((c) => regionOf(c).id !== id) : filters.cuisines })
  }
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
    ...filters.regions
      .filter((id) => !filters.cuisines.some((c) => regionOf(c).id === id))
      .map((id) => ({ label: regions.find((x) => x.id === id)?.label ?? id, clear: () => toggleRegion(id) })),
    ...filters.cuisines.map((c) => ({ label: c, cuisine: c, clear: () => setFilters({ ...filters, cuisines: toggle(filters.cuisines, c) }) })),
    ...(filters.maxTime ? [{ label: timeLabelOf(filters.maxTime), clear: () => setFilters({ ...filters, maxTime: null }) }] : []),
    ...filters.types.map((t) => ({ label: themeOf(t)?.label ?? t, clear: () => setFilters({ ...filters, types: toggle(filters.types, t) }) })),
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
          <RecipeCard key={r.id} recipe={r} onClick={() => (setRecipeList(shown.map((x) => x.id)), onOpenRecipe(r.id))} />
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
                  <span className="filter-clock" style={{ color: filters.maxTime === t ? undefined : timeColor(t > 0 ? t : 120).color }}>
                    <Icon name="clock" size={16} />
                  </span>
                  {timeLabelOf(t)}
                </button>
              ))}
            </div>
          </fieldset>
          {THEME_GROUPS.map((g) => (
            <fieldset key={g.id} className="filter-group">
              <legend>{g.label}</legend>
              <div className="chip-row">
                {THEMES.filter((t) => t.group === g.id).map((t) => (
                  <button key={t.id} className={`chip${filters.types.includes(t.id) ? ' on' : ''}`} onClick={() => setFilters({ ...filters, types: toggle(filters.types, t.id) })}>
                    <ThemeIcon id={t.id} className="chip-equip-img" /> {t.label}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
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
            <legend>Område</legend>
            <div className="chip-row">
              {regions.map((reg) => (
                <button key={reg.id} className={`chip region-chip${filters.regions.includes(reg.id) ? ' on' : ''}`} onClick={() => toggleRegion(reg.id)}>
                  {reg.label}
                  <span className="chip-count">{reg.n}</span>
                </button>
              ))}
            </div>
            {regions
              .filter((reg) => filters.regions.includes(reg.id) && reg.list.length > 1)
              .map((reg) => (
                <div key={reg.id} className="region-sub">
                  <p className="muted small">Vælg lande i {reg.label} (valgfrit)</p>
                  <div className="chip-row">
                    {reg.list.map((c) => (
                      <button key={c} className={`chip small${filters.cuisines.includes(c) ? ' on' : ''}`} onClick={() => setFilters({ ...filters, cuisines: toggle(filters.cuisines, c) })}>
                        <CuisineLabel cuisine={c} />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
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
