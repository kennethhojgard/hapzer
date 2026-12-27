import { TimeChip } from '../components/TimeChip'
import { askConfirm, showAlert } from '../components/Dialog'
import { PriceChip } from '../components/PriceChip'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { WeekPrefsSheet, type OptimizeStats } from '../components/WeekPrefsSheet'
import { CuisineIcon } from '../components/CuisineIcon'
import { offerLeftoverFollowUp } from '../components/leftoverFollowUp'
import {
  useData,
  useRecipes,
  useRemoteLoaded,
  useSuitable,
  setMeal,
  restoreDays,
  clearWeek,
  generateShopping,
  rerollDay,
  autofillUpcoming,
  clearAway,
} from '../store'
import { useSync } from '../sync/sync'
import { holidayOf, prefsOf, summarizeWeek } from '../lib/planner'
import { holidayName } from '../lib/holidays'
import { formatKr, perServingOn } from '../lib/prices'
import { inSeasonNow, monthNamesLong } from '../lib/season'
import { CookidooWeek } from '../components/CookidooWeek'
import { addDays, dayName, isSameDay, shortDate, startOfWeek, toKey, weekDays, weekNumber } from '../lib/dates'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { RecipeCard } from '../components/RecipeCard'
import { BusyLine, CalendarWeekBar } from '../components/CalendarWeek'
import { WeekHealth } from '../components/WeekHealth'
import { WeekShareSheet } from '../components/WeekShareSheet'
import { RatingButtons } from '../components/RatingButtons'
import type { Ingredient, MealPlan, PlannedMeal, Recipe } from '../types'
import { TopBanner } from '../components/TopBanner'
import { formatPortions } from '../lib/portions'
import { RecipeImage } from '../components/RecipeImage'
import { AbsenceBadge } from '../components/AbsenceBadge'
import { LeftoverTip } from '../components/LeftoverTip'
import { FreezerTip } from '../components/FreezerTip'
import { PrepAheadTip } from '../components/PrepAheadTip'
import { prepAhead } from '../lib/prepAhead'
import { BirthdayLine, BirthdayMini } from '../components/BirthdayFlag'
import { weekChallenge } from '../lib/challenge'
import { cookMinutes, isLeftoverDish, leftoverCovered } from '../lib/leftovers'
import { hasShopDays, shopTripKeys } from '../lib/shopDays'
import { EatersField, type Eating } from '../components/EatersField'
import { NextWeekCard, NextWeekSheet } from '../components/NextWeek'

const quickNotes = ['Rester', 'Ude at spise', 'Takeaway', 'Hos familie']
const OUT_NOTES = ['Ude at spise', 'Takeaway', 'Hos familie']
const NOTE_ICONS: Record<string, string> = { Rester: 'rester', 'Ude at spise': 'ude-at-spise', Takeaway: 'takeaway', 'Hos familie': 'hos-familie' }

// I dag vises allerede først i ugen, så den fane er erstattet af Overblik (Kenneth 27/12)
type Mode = 'uge' | 'maaned' | 'overblik'
const modeLabels: Record<Mode, string> = { uge: 'Uge', maaned: 'Måned', overblik: 'Overblik' }
const monthLong = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december']
const portionLabel = (n: number) => (Number.isInteger(n) ? `${n} pers.` : `${formatPortions(n)} port.`)
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function Kalender({
  onOpenRecipe,
  onGoShopping,
}: {
  onOpenRecipe: (id: string, servings?: number, planKey?: string) => void
  onGoShopping: () => void
}) {
  const [mode, setMode] = useState<Mode>('uge')
  const [anchor, setAnchor] = useState(() => new Date())
  const [picking, setPicking] = useState<string | null>(null)
  // Tilpas ugen (Kenneth 27/12: erstatter "Nye forslag")
  const [adjusting, setAdjusting] = useState(false)
  const [undo, setUndo] = useState<{ before: MealPlan; text: string; keys: string[]; stats?: OptimizeStats } | null>(null)
  const [sharing, setSharing] = useState(false)
  // Søndagsoverblikket åbnes fra kortet eller fra påmindelsen (#naesteuge)
  const [nextWeek, setNextWeek] = useState(() => location.hash === '#naesteuge')
  useEffect(() => {
    const check = () => {
      if (location.hash !== '#naesteuge') return
      history.replaceState(null, '', '#kalender')
      setNextWeek(true)
    }
    check()
    window.addEventListener('hashchange', check)
    return () => window.removeEventListener('hashchange', check)
  }, [])
  const [slide, setSlide] = useState<'' | 'next' | 'prev'>('')
  const plan = useData((d) => d.plan)
  const recipes = useRecipes()
  const defaultServings = useData((d) => d.settings.defaultServings)
  const planPrefs = useData((d) => d.settings.planPrefs)
  const monday = useMemo(() => startOfWeek(anchor), [anchor])
  const days = useMemo(() => weekDays(monday), [monday])
  const keys = useMemo(() => days.map(toKey), [days])
  const today = new Date()
  const todayKey = toKey(today)
  // I indeværende uge står i dag øverst, så de kommende dage og til sidst de dage, der er gået
  const weekOrder = useMemo(() => {
    const idx = days.map((_, i) => i)
    const t = days.findIndex((d) => toKey(d) === todayKey)
    return t > 0 ? [...idx.slice(t), ...idx.slice(0, t)] : idx
  }, [days, todayKey])
  const plannedCount = keys.filter((k) => plan[k]?.recipeId).length
  const futureDays = keys.filter((k) => k >= todayKey).length
  const emptyWeek = !plannedCount && futureDays > 0
  const budget = prefsOf(planPrefs).weeklyBudget
  const summary = useMemo(() => summarizeWeek(recipes, plan, keys, defaultServings), [recipes, plan, keys, defaultServings])
  const month = days[3].getMonth() + 1
  const seasonal = useMemo(() => inSeasonNow(month).slice(0, 8), [month])
  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes])
  const ratings = useData((d) => d.settings.ratings)
  // Ugens udfordring (en ny ret) markeres på sin dag
  const challengeKey = useMemo(() => weekChallenge(recipes, ratings, plan, keys)?.dateKey, [recipes, ratings, plan, keys])

  // Præudfyld denne og næste uge. I en husstand venter vi til husstandens madplan er hentet,
  // så vi ikke fylder dage ud som en anden allerede har planlagt.
  const { phase, localOnly } = useSync()
  const remoteLoaded = useRemoteLoaded()
  const canAutofill = phase === 'disabled' || localOnly || (phase === 'ready' && remoteLoaded)
  useEffect(() => {
    if (canAutofill) autofillUpcoming()
  }, [canAutofill])

  const shopDays = useData((d) => d.settings.shopDays)
  const makeList = () => {
    // Med faste indkøbsdage dækker listen næste indkøbstur, ellers den viste uge
    const { added: n } = generateShopping(hasShopDays(shopDays) ? shopTripKeys(shopDays) : keys)
    if (n > 0) onGoShopping()
    else showAlert('Der er ingen retter i ugens madplan endnu.')
  }

  const shift = (dir: 1 | -1) => {
    setSlide(dir > 0 ? 'next' : 'prev')
    if (mode !== 'maaned') setAnchor(addDays(anchor, 7 * dir))
    else setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1))
  }
  const goToday = () => {
    setSlide('')
    setAnchor(new Date())
  }
  const swipe = useSwipe(shift)

  const title = mode !== 'maaned' ? `Uge ${weekNumber(monday)}` : cap(monthLong[anchor.getMonth()])
  const subtitle = mode !== 'maaned' ? `${shortDate(days[0])} – ${shortDate(days[6])}` : String(anchor.getFullYear())
  const periodLabel = mode !== 'maaned' ? 'uge' : 'måned'
  const onCurrent =
    mode !== 'maaned' ? isSameDay(monday, startOfWeek(today)) : anchor.getMonth() === today.getMonth() && anchor.getFullYear() === today.getFullYear()

  return (
    <section className="view">
      <TopBanner
        image="kalender"
        title={title}
        subtitle={subtitle}
        topActions={
          /* Tilpas ugen og Indkøbsliste som firkantede knapper i billedet (Kenneth 27/12) */
          mode === 'uge' && !emptyWeek ? (
            <>
              <button className="banner-btn primary" aria-label="Tilpas ugen" title="Tilpas ugen" onClick={() => setAdjusting(true)} disabled={!futureDays}>
                <Icon name="filter" />
              </button>
              <button className="banner-btn primary" aria-label="Lav indkøbsliste" title="Indkøbsliste" onClick={makeList} disabled={!plannedCount}>
                <Icon name="indkob" />
              </button>
            </>
          ) : undefined
        }
        actions={
          <>
            <button className="banner-btn" aria-label={`Forrige ${periodLabel}`} onClick={() => shift(-1)}>
              <Icon name="chevronLeft" />
            </button>
            {!onCurrent && (
              <button className="banner-btn text" onClick={goToday}>
                I dag
              </button>
            )}
            <button className="banner-btn" aria-label={`Næste ${periodLabel}`} onClick={() => shift(1)}>
              <Icon name="chevronRight" />
            </button>
          </>
        }
      />

      <NextWeekCard onOpen={() => setNextWeek(true)} />
      {nextWeek && (
        <NextWeekSheet
          onClose={() => setNextWeek(false)}
          onOpenRecipe={(id) => {
            setNextWeek(false)
            onOpenRecipe(id)
          }}
        />
      )}

      <div className="segmented" role="tablist" aria-label="Visning">
        {(Object.keys(modeLabels) as Mode[]).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            className={mode === m ? 'on' : ''}
            onClick={() => {
              setSlide('')
              setMode(m)
            }}
          >
            {modeLabels[m]}
          </button>
        ))}
      </div>

      <div
        className={`period slide-${slide}`}
        key={`${mode}-${toKey(mode === 'maaned' ? new Date(anchor.getFullYear(), anchor.getMonth(), 1) : monday)}`}
        {...swipe}
      >
        {mode === 'uge' && (
          <>
            <WeekJump days={days} keys={keys} todayKey={todayKey} />
            {/* Tryllestaven: hvad optimeringen gjorde, i fire bokse (Kenneth 27/12) */}
            {undo?.stats && undo.keys[0] === keys[0] && (
              <OptimizeResult
                stats={undo.stats}
                onUndo={() => {
                  restoreDays(undo.keys, undo.before)
                  setUndo(null)
                }}
                onClose={() => setUndo(null)}
              />
            )}
            {/* En tom uge: Tilpas ugen øverst, så den er nem at planlægge (Kenneth 27/12) */}
            {emptyWeek && (
              <div className="empty-week">
                <span className="empty-week-icon" aria-hidden="true">
                  <Icon name="kalender" size={22} />
                </span>
                <span className="empty-week-text">
                  <strong>Ingen retter i uge {weekNumber(days[0])} endnu</strong>
                  <span>Vælg budget, proteiner og typer, så laver madplanen ugen.</span>
                </span>
                <button className="btn primary" onClick={() => setAdjusting(true)}>
                  <Icon name="filter" size={18} /> Planlæg ugen
                </button>
              </div>
            )}
            <ol className="day-list">
              {weekOrder.map((i) => {
                const d = days[i]
                const key = keys[i]
                const meal = plan[key]
                const recipe = meal?.recipeId ? byId.get(meal.recipeId) : undefined
                return (
                  <li key={key} id={`dag-${key}`} className="week-day">
                    <DayView
                      date={d}
                      meal={meal}
                      recipe={recipe}
                      todayKey={todayKey}
                      challenge={challengeKey === key}
                      inWeek
                      onOpenRecipe={onOpenRecipe}
                      onPick={setPicking}
                    />
                  </li>
                )
              })}
            </ol>
            {undo && !undo.stats && undo.keys[0] === keys[0] && (
              <p className="next-week-undo">
                <span>{undo.text}</span>
                <button
                  className="text-btn small"
                  onClick={() => {
                    restoreDays(undo.keys, undo.before)
                    setUndo(null)
                  }}
                >
                  Fortryd
                </button>
              </p>
            )}
          </>
        )}

        {mode === 'maaned' && (
          <MonthGrid
            anchor={anchor}
            todayKey={todayKey}
            plan={plan}
            byId={byId}
            onPickDay={(d) => {
              setSlide('')
              setAnchor(d)
              setMode('uge')
              // Hop ned til dagen i ugen
              setTimeout(() => document.getElementById(`dag-${toKey(d)}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
            }}
          />
        )}
        {mode === 'overblik' && (
          <section className="overview" aria-label={`Overblik for uge ${weekNumber(monday)}`}>
            <div className="week-summary">
              {summary.meals > 0 ? (
                <>
                  <div className="field-row">
                    <span className="week-cost">
                      Ca. {formatKr(summary.cost)}
                      {budget > 0 && <span className="subtle"> af {formatKr(budget)}</span>}
                    </span>
                    {summary.saved > 1 && <span className="chip small offer">Sparer {formatKr(summary.saved)}</span>}
                  </div>
                  {budget > 0 && (
                    <div className={`budget-bar${summary.cost > budget ? ' over' : ''}`}>
                      <span style={{ width: `${Math.min(100, (summary.cost / budget) * 100)}%` }} />
                    </div>
                  )}
                  <div className="chip-row">
                    <span className="chip small">{summary.fish}× fisk</span>
                    <span className="chip small">{summary.veg}× vegetar</span>
                    <span className="chip small">{summary.red}× rødt kød</span>
                  </div>
                  <WeekHealth recipes={recipes} plan={plan} dateKeys={keys} />
                </>
              ) : (
                <p className="subtle">Ingen retter i ugen endnu.</p>
              )}
              <p className="season-line">
                <strong>I sæson i {monthNamesLong[month - 1]}:</strong> {seasonal.join(', ')}
              </p>
            </div>
            <CalendarWeekBar dateKeys={keys} />
            <CookidooWeek recipes={recipes} plan={plan} dateKeys={keys} />
            {plannedCount > 0 && (
              <button className="btn secondary full" onClick={() => setSharing(true)}>
                <Icon name="share" size={18} /> Del eller print ugens madplan
              </button>
            )}
            {plannedCount > 0 && (
              <button
                className="text-btn danger center"
                onClick={() => void askConfirm('Ryd hele ugens madplan?').then((ok): unknown => ok && clearWeek(keys))}
              >
                Ryd ugen
              </button>
            )}
          </section>
        )}
      </div>
      {/* Uden for den skiftende uge, så arket bliver stående, når man swiper (Kenneth 27/12) */}
      {mode === 'uge' && adjusting && (
        <div {...swipe}>
          <WeekPrefsSheet
            keys={keys}
            week={weekNumber(startOfWeek(new Date(keys[0] + 'T12:00')))}
            onClose={() => setAdjusting(false)}
            onDone={(before, text, stats) => {
              setUndo({ before, text, keys, stats })
              setAdjusting(false)
            }}
          />
        </div>
      )}

      {sharing && <WeekShareSheet keys={keys} plan={plan} byId={byId} onClose={() => setSharing(false)} />}
      {picking && <MealPicker dateKey={picking} current={plan[picking]} defaultServings={defaultServings} onClose={() => setPicking(null)} />}
    </section>
  )
}

function OptimizeResult({ stats, onUndo, onClose }: { stats: OptimizeStats; onUndo: () => void; onClose: () => void }) {
  const { from, to, created } = stats
  // Forskellen vises kun, når ugen er optimeret (ikke når den er lavet fra en tom uge)
  const delta = (d: number, unit: string, goodWhenLower = false) => {
    if (created) return null
    if (!d) return <small>Uændret</small>
    const good = goodWhenLower ? d < 0 : d > 0
    return <small className={good ? 'good' : 'bad'}>{`${d > 0 ? '+' : '−'}${Math.abs(d)}${unit}`}</small>
  }
  const boxes: [string, string, ReactNode][] = [
    ['Pris for ugen', formatKr(to.cost), delta(to.cost - from.cost, ' kr', true)],
    ['Sparet på tilbud', formatKr(to.saved), delta(to.saved - from.saved, ' kr')],
    ['Sæsonvarer', String(to.season), delta(to.season - from.season, '')],
    ['Dage med rester', String(to.leftovers), delta(to.leftovers - from.leftovers, '')],
  ]
  return (
    <section className="opt-result">
      <header>
        <span className="opt-result-icon" aria-hidden="true">
          <Icon name="wand" size={18} />
        </span>
        <strong>{created ? 'Madplanen er lavet' : 'Ugen er optimeret'}</strong>
        <button className="icon-btn small" onClick={onClose} aria-label="Luk">
          <Icon name="close" size={16} />
        </button>
      </header>
      <div className="opt-stats">
        {boxes.map(([label, value, d]) => (
          <div key={label} className="opt-stat">
            <span>{label}</span>
            <strong>{value}</strong>
            {d}
          </div>
        ))}
      </div>
      <button className="text-btn small" onClick={onUndo}>
        Fortryd
      </button>
    </section>
  )
}

/** Vandret swipe (mindst 60 px og mest vandret) skifter periode */
function useSwipe(onSwipe: (dir: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number } | null>(null)
  return {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0]
      start.current = { x: t.clientX, y: t.clientY }
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s0 = start.current
      start.current = null
      if (!s0) return
      const t = e.changedTouches[0]
      const dx = t.clientX - s0.x
      const dy = t.clientY - s0.y
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) onSwipe(dx < 0 ? 1 : -1)
    },
  }
}

type DayProps = {
  date: Date
  meal?: PlannedMeal
  recipe?: Recipe
  todayKey: string
  /** Dagens ret er ugens udfordring */
  challenge?: boolean
  onOpenRecipe: (id: string, servings?: number, planKey?: string) => void
  onPick: (key: string) => void
}

/** "I dag"-visningen: dagens ret stort med billede */
function DayView({ date, meal, recipe, todayKey, challenge, inWeek, onOpenRecipe, onPick }: DayProps & { inWeek?: boolean }) {
  const key = toKey(date)
  const red = holidayName(key)
  const holiday = holidayOf(key) ?? (red ? { tag: '', label: red } : undefined)
  const past = key < todayKey
  const plan = useData((d) => d.plan)
  const recipes = useRecipes()
  const [perServing, minutes] = useMemo(() => {
    if (!recipe) return [null, 0]
    const byId = new Map(recipes.map((r) => [r.id, r]))
    const covered = (ing: Ingredient) => leftoverCovered(ing, key, plan, byId)
    return [perServingOn(recipe, covered), cookMinutes(recipe, recipes, covered)]
  }, [recipe, recipes, plan, key])
  // Dage hvor I ikke spiser hjemme får et fælles billede i stedet for en ret
  const outNote = meal?.away ? 'Ude at spise' : meal?.note && OUT_NOTES.includes(meal.note) ? meal.note : meal?.note === 'Rester' ? 'Rester' : null
  // I ugevisningen står dagen øverst på hvert kort
  const dateLabel = inWeek ? (
    <span className="day-hero-date">
      {key === todayKey ? 'I dag' : cap(dayName(date))} {date.getDate()}.
    </span>
  ) : null
  return (
    <div className={`day-hero${inWeek ? ' in-week' : ''}${key === todayKey ? ' today' : ''}${past ? ' past' : ''}`}>
      {recipe ? (
        <>
          <button className="day-hero-img" onClick={() => onOpenRecipe(recipe.id, meal?.servings, key)} aria-label={`Åbn ${recipe.title}`}>
            <RecipeImage recipe={recipe} size="hero" />
            {dateLabel}
            {(holiday || challenge || meal?.auto) && (
              <span className="day-hero-tag">{holiday ? holiday.label : challenge ? 'Ugens udfordring' : 'Forslag'}</span>
            )}
          </button>
          <div className="day-hero-body">
            <h2 className="day-hero-title">{recipe.title}</h2>
            <div className="recipe-meta">
              <span className="chip small cuisine-chip" title={recipe.cuisine} aria-label={recipe.cuisine}>
                <CuisineIcon cuisine={recipe.cuisine} />
              </span>
              <TimeChip minutes={minutes} small ahead={!!prepAhead(recipe)} />
              <span className="chip small portion-chip">
                <Icon name="users" size={14} /> {portionLabel(meal?.servings ?? 1)}
              </span>
              {perServing != null && <PriceChip kr={perServing * (meal?.servings ?? 1)} small />}
            </div>
            <LeftoverTip dateKey={key} />
            <FreezerTip dateKey={key} />
            <PrepAheadTip dateKey={key} />
            <BirthdayLine dateKey={key} />
            <BusyLine dateKey={key} />
            <AbsenceBadge dateKey={key} />
            <div className="action-row">
              <button className="btn primary" onClick={() => onOpenRecipe(recipe.id, meal?.servings, key)}>
                Se opskriften
              </button>
              {!past && (
                <button className="btn secondary icon-only" aria-label="Foreslå en anden ret" onClick={() => rerollDay(key)}>
                  <Icon name="refresh" size={18} />
                </button>
              )}
              <button className="btn secondary icon-only" aria-label="Vælg selv" onClick={() => onPick(key)}>
                <Icon name="edit" size={18} />
              </button>
            </div>
            {key <= todayKey && (
              <div className="day-rate">
                <span>Hvordan smagte det?</span>
                <RatingButtons recipeId={recipe.id} compact />
              </div>
            )}
          </div>
        </>
      ) : outNote ? (
        <>
          <div className="day-hero-img out-banner">
            <img src={`${import.meta.env.BASE_URL}notes/${NOTE_ICONS[outNote] ?? 'ude-at-spise'}-banner.webp`} alt="" />
            {dateLabel}
            <span className="day-hero-tag">{holiday ? `${holiday.label} · ${outNote}` : outNote}</span>
          </div>
          <div className="day-hero-body">
            <BirthdayLine dateKey={key} />
            <BusyLine dateKey={key} />
            <AbsenceBadge dateKey={key} />
            <div className="action-row">
              <button className="btn primary" onClick={() => onPick(key)}>
                <Icon name="edit" size={18} /> Skift
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="day-hero-body empty-day">
          {inWeek && (
            <div className="day-hero-head">
              {dateLabel}
              {holiday && <span className="day-tag">{holiday.label}</span>}
            </div>
          )}
          <BirthdayLine dateKey={key} />
          <BusyLine dateKey={key} />
          <AbsenceBadge dateKey={key} />
          {meal?.note ? (
            <p className="note-pill">{meal.note}</p>
          ) : (
            <p className="subtle">Der er ikke valgt en ret til {key === todayKey ? 'i dag' : 'denne dag'}.</p>
          )}
          <button className="btn primary" onClick={() => onPick(key)}>
            <Icon name={meal?.note ? 'edit' : 'plus'} size={18} /> {meal?.note ? 'Skift' : 'Vælg ret'}
          </button>
        </div>
      )}
    </div>
  )
}

/** Månedsoversigt: én celle pr. dag med et lille billede af retten */
function MonthGrid({
  anchor,
  todayKey,
  plan,
  byId,
  onPickDay,
}: {
  anchor: Date
  todayKey: string
  plan: Record<string, PlannedMeal>
  byId: Map<string, Recipe>
  onPickDay: (d: Date) => void
}) {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  const start = startOfWeek(first)
  const weeks = Math.ceil((((first.getDay() + 6) % 7) + new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate()) / 7)
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i))
  return (
    <div className="month">
      <div className="month-head" aria-hidden="true">
        {['man', 'tir', 'ons', 'tor', 'fre', 'lør', 'søn'].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="month-grid">
        {cells.map((d) => {
          const key = toKey(d)
          const meal = plan[key]
          const recipe = meal?.recipeId ? byId.get(meal.recipeId) : undefined
          const out = d.getMonth() !== anchor.getMonth()
          return (
            <button
              key={key}
              className={`month-cell${out ? ' out' : ''}${key === todayKey ? ' today' : ''}${key < todayKey ? ' past' : ''}`}
              onClick={() => onPickDay(d)}
              aria-label={`${dayName(d)} ${shortDate(d)}${recipe ? `: ${recipe.title}` : meal?.note ? `: ${meal.note}` : ''}`}
            >
              <span className={`month-num${holidayName(key) ? ' red-day' : ''}`} title={holidayName(key)}>
                {d.getDate()}
              </span>
              <BirthdayMini dateKey={key} />
              {recipe ? (
                <RecipeImage recipe={recipe} size="xs" />
              ) : meal?.note ? (
                <span className="month-note">{meal.note.slice(0, 5)}</span>
              ) : (
                <span className="month-empty" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function MealPicker({ dateKey, current, defaultServings, onClose }: { dateKey: string; current?: PlannedMeal; defaultServings: number; onClose: () => void }) {
  const recipes = useRecipes()
  const [q, setQ] = useState('')
  const people = useData((d) => d.settings.people)
  const friends = useData((d) => d.settings.friends)
  const suitable = useSuitable()
  const [eating, setEating] = useState<Eating>({ servings: current?.servings ?? defaultServings, eaters: current?.eaters, guests: current?.guests })
  const hasMeal = !!(current?.recipeId || current?.note)
  const sameIds = (a?: string[], b?: string[]) => (a ?? []).slice().sort().join() === (b ?? []).slice().sort().join() && !a === !b
  const eatersChanged =
    !sameIds(eating.eaters, current?.eaters) || (eating.guests ?? 0) !== (current?.guests ?? 0) || eating.servings !== (current?.servings ?? defaultServings)
  const [showAll, setShowAll] = useState(false)
  const date = new Date(dateKey + 'T12:00')
  const matching = recipes.filter((r) => !isLeftoverDish(r) && (r.title + ' ' + r.cuisine + ' ' + r.tags.join(' ')).toLowerCase().includes(q.toLowerCase()))
  const unsuitable = matching.filter((r) => !suitable(r, eating.eaters)).length
  const filtered = matching
    .filter((r) => showAll || suitable(r, eating.eaters))
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || a.title.localeCompare(b.title, 'da'))

  // Dagen er sat til ude/takeaway/hos familie: man kan altid fortryde og spise hjemme
  const outDay = !current?.recipeId && !!(current?.away || (current?.note && OUT_NOTES.includes(current.note)))
  const choose = (meal: PlannedMeal | null) => {
    if (outDay && meal?.recipeId) clearAway(dateKey, meal)
    else setMeal(dateKey, meal)
    onClose()
    const r = meal?.recipeId && meal.recipeId !== current?.recipeId ? recipes.find((x) => x.id === meal.recipeId) : undefined
    if (r) void offerLeftoverFollowUp(dateKey, r)
  }

  return (
    <Sheet title={`${dayName(date)} ${shortDate(date)}`} onClose={onClose}>
      {outDay && (
        <button
          className="btn primary full"
          onClick={() => {
            setMeal(dateKey, { ...current, ...eating })
            clearAway(dateKey)
            onClose()
          }}
        >
          <Icon name="refresh" size={18} /> Vi spiser hjemme alligevel
        </button>
      )}
      <EatersField people={people} friends={friends} value={eating} onChange={setEating} />
      {eatersChanged && (
        <button
          className="btn primary full"
          onClick={() => {
            if (hasMeal) choose({ ...current, ...eating })
            else {
              // Gem hvem der spiser med, og find en ret der passer til netop dem
              setMeal(dateKey, { ...eating, auto: true })
              rerollDay(dateKey)
              onClose()
            }
          }}
        >
          <Icon name="check" size={18} /> {hasMeal ? 'Gem' : 'Gem og foreslå en ret'}
        </button>
      )}
      <div className="note-tiles">
        {quickNotes.map((n) => (
          <button
            key={n}
            className={`note-tile${current?.note === n && !current.recipeId ? ' on' : ''}`}
            aria-pressed={current?.note === n && !current.recipeId}
            onClick={() => {
              // Tryk igen på den valgte = fortryd, og spis hjemme med et forslag
              if (current?.note === n && !current.recipeId) {
                setMeal(dateKey, { ...current, ...eating })
                clearAway(dateKey)
                onClose()
              } else choose({ note: n, ...eating })
            }}
          >
            <img src={`${import.meta.env.BASE_URL}notes/${NOTE_ICONS[n]}.webp`} alt="" />
            <span>{n}</span>
          </button>
        ))}
      </div>
      <input className="input" placeholder="Søg i opskrifter…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="picker-list">
        {filtered.map((r) => (
          <RecipeCard key={r.id} recipe={r} compact onClick={() => choose({ recipeId: r.id, ...eating })} />
        ))}
        {!filtered.length && <p className="empty">Ingen opskrifter matcher.</p>}
      </div>
      {unsuitable > 0 && (
        <button className="text-btn" onClick={() => setShowAll(!showAll)}>
          {showAll ? 'Skjul retter der ikke passer' : `Vis ${unsuitable} retter der ikke passer (udstyr, allergier eller fravalg)`}
        </button>
      )}
      {current && (
        <button className="btn ghost danger full" onClick={() => choose(null)}>
          <Icon name="trash" size={18} /> Fjern fra dagen
        </button>
      )}
    </Sheet>
  )
}

/** Ugens dage som en lille menu øverst. Et tryk hopper ned til dagen */
function WeekJump({ days, keys, todayKey }: { days: Date[]; keys: string[]; todayKey: string }) {
  const [active, setActive] = useState(() => (keys.includes(todayKey) ? todayKey : keys[0]))
  useEffect(() => {
    const onScroll = () => {
      // Dagene står ikke altid i datoorden, så find den dag, der ligger længst nede men stadig over kanten
      let cur = ''
      let best = -Infinity
      for (const k of keys) {
        const top = document.getElementById(`dag-${k}`)?.getBoundingClientRect().top
        if (top !== undefined && top < 140 && top > best) {
          best = top
          cur = k
        }
      }
      if (!cur) {
        best = Infinity
        for (const k of keys) {
          const top = document.getElementById(`dag-${k}`)?.getBoundingClientRect().top
          if (top !== undefined && top < best) {
            best = top
            cur = k
          }
        }
      }
      if (cur) setActive(cur)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [keys])
  const jump = (k: string) => {
    setActive(k)
    document.getElementById(`dag-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return (
    <nav className="week-jump" aria-label="Hop til dag">
      {days.map((d, i) => {
        const k = keys[i]
        return (
          <button
            key={k}
            className={`${active === k ? 'on' : ''}${k === todayKey ? ' today' : ''}`}
            aria-current={active === k ? 'true' : undefined}
            onClick={() => jump(k)}
          >
            <span>{dayName(d).slice(0, 2)}</span>
            <strong>{d.getDate()}</strong>
          </button>
        )
      })}
    </nav>
  )
}
