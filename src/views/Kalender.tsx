import { useEffect, useMemo, useRef, useState } from 'react'
import { CuisineLabel } from '../components/CuisineIcon'
import { useData, useRecipes, useRemoteLoaded, useSuitable, setMeal, suggestWeek, clearWeek, generateShopping, rerollDay, autofillUpcoming } from '../store'
import { useSync } from '../sync/sync'
import { holidayOf, prefsOf, summarizeWeek } from '../lib/planner'
import { formatKr, recipeCost } from '../lib/prices'
import { inSeasonNow, monthNamesLong } from '../lib/season'
import { CookidooWeek } from '../components/CookidooWeek'
import { addDays, dayName, isSameDay, shortDate, startOfWeek, toKey, weekDays, weekNumber } from '../lib/dates'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { RecipeCard } from '../components/RecipeCard'
import { BusyLine, CalendarWeekBar } from '../components/CalendarWeek'
import { WeekHealth } from '../components/WeekHealth'
import { RatingButtons } from '../components/RatingButtons'
import type { PlannedMeal, Recipe } from '../types'
import { TopBanner } from '../components/TopBanner'
import { formatPortions } from '../lib/portions'
import { RecipeImage } from '../components/RecipeImage'
import { AbsenceBadge } from '../components/AbsenceBadge'
import { BirthdayLine, BirthdayMini } from '../components/BirthdayFlag'
import { weekChallenge } from '../lib/challenge'
import { isLeftoverDish } from '../lib/leftovers'
import { hasShopDays, shopTripKeys } from '../lib/shopDays'
import { EatersField, type Eating } from '../components/EatersField'

const quickNotes = ['Rester', 'Ude at spise', 'Takeaway', 'Hos familie']

type Mode = 'dag' | 'uge' | 'maaned'
const modeLabels: Record<Mode, string> = { dag: 'I dag', uge: 'Uge', maaned: 'Måned' }
const monthLong = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december']
const portionLabel = (n: number) => (Number.isInteger(n) ? `${n} pers.` : `${formatPortions(n)} port.`)
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function Kalender({ onOpenRecipe, onGoShopping }: { onOpenRecipe: (id: string) => void; onGoShopping: () => void }) {
  const [mode, setMode] = useState<Mode>('uge')
  const [anchor, setAnchor] = useState(() => new Date())
  const [picking, setPicking] = useState<string | null>(null)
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
  const plannedCount = keys.filter((k) => plan[k]?.recipeId).length
  const autoCount = keys.filter((k) => k >= todayKey && (!plan[k] || plan[k].auto)).length
  const budget = prefsOf(planPrefs).weeklyBudget
  const summary = useMemo(() => summarizeWeek(recipes, plan, keys, defaultServings), [recipes, plan, keys, defaultServings])
  const month = days[3].getMonth() + 1
  const seasonal = useMemo(() => inSeasonNow(month).slice(0, 8), [month])
  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes])
  const ratings = useData((d) => d.settings.ratings)
  // Ugens udfordring (en ny ret) markeres på sin dag, så den hænger sammen med Opskrifter → Køkkener
  const challengeKey = useMemo(() => weekChallenge(recipes, ratings, plan, keys)?.dateKey, [recipes, ratings, plan, keys])
  const dayAnchorKeys = useMemo(() => weekDays(startOfWeek(anchor)).map(toKey), [anchor])
  const dayChallengeKey = useMemo(() => weekChallenge(recipes, ratings, plan, dayAnchorKeys)?.dateKey, [recipes, ratings, plan, dayAnchorKeys])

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
    const n = generateShopping(hasShopDays(shopDays) ? shopTripKeys(shopDays) : keys)
    if (n > 0) onGoShopping()
    else alert('Der er ingen retter i ugens madplan endnu.')
  }

  const shift = (dir: 1 | -1) => {
    setSlide(dir > 0 ? 'next' : 'prev')
    if (mode === 'dag') setAnchor(addDays(anchor, dir))
    else if (mode === 'uge') setAnchor(addDays(anchor, 7 * dir))
    else setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1))
  }
  const goToday = () => {
    setSlide('')
    setAnchor(new Date())
  }
  const swipe = useSwipe(shift)

  const title =
    mode === 'dag'
      ? isSameDay(anchor, today)
        ? 'I dag'
        : cap(dayName(anchor))
      : mode === 'uge'
        ? `Uge ${weekNumber(monday)}`
        : cap(monthLong[anchor.getMonth()])
  const subtitle =
    mode === 'dag'
      ? `${cap(dayName(anchor))} ${shortDate(anchor)}`
      : mode === 'uge'
        ? `${shortDate(days[0])} – ${shortDate(days[6])}`
        : String(anchor.getFullYear())
  const periodLabel = mode === 'dag' ? 'dag' : mode === 'uge' ? 'uge' : 'måned'
  const onCurrent = mode === 'dag' ? isSameDay(anchor, today) : mode === 'uge' ? isSameDay(monday, startOfWeek(today)) : anchor.getMonth() === today.getMonth() && anchor.getFullYear() === today.getFullYear()

  return (
    <section className="view">
      <TopBanner
        image="kalender"
        title={title}
        subtitle={subtitle}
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
              if (m === 'dag' && !keys.includes(toKey(anchor))) setAnchor(new Date())
            }}
          >
            {modeLabels[m]}
          </button>
        ))}
      </div>

      <div className={`period slide-${slide}`} key={`${mode}-${toKey(mode === 'maaned' ? new Date(anchor.getFullYear(), anchor.getMonth(), 1) : mode === 'uge' ? monday : anchor)}`} {...swipe}>
        {mode === 'dag' && (
          <DayView
            date={anchor}
            meal={plan[toKey(anchor)]}
            recipe={plan[toKey(anchor)]?.recipeId ? byId.get(plan[toKey(anchor)]!.recipeId!) : undefined}
            todayKey={todayKey}
            challenge={dayChallengeKey === toKey(anchor)}
            onOpenRecipe={onOpenRecipe}
            onPick={setPicking}
          />
        )}

        {mode === 'uge' && (
          <>
            <div className="action-row">
              <button className="btn secondary" onClick={() => suggestWeek(keys, { replaceAuto: true })} disabled={!autoCount}>
                <Icon name="sparkle" size={18} /> Nye forslag
              </button>
              <button className="btn primary" onClick={makeList} disabled={!plannedCount}>
                <Icon name="indkob" size={18} /> Indkøbsliste
              </button>
            </div>
            <ol className="day-list">
              {days.map((d, i) => {
                const key = keys[i]
                const meal = plan[key]
                const recipe = meal?.recipeId ? byId.get(meal.recipeId) : undefined
                return (
                  <DayCard
                    key={key}
                    date={d}
                    dateKey={key}
                    meal={meal}
                    recipe={recipe}
                    todayKey={todayKey}
                    challenge={challengeKey === key}
                    onOpenRecipe={onOpenRecipe}
                    onPick={setPicking}
                  />
                )
              })}
            </ol>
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
              setMode('dag')
            }}
          />
        )}
      </div>

      <section className="overview" aria-label={`Overblik for uge ${weekNumber(monday)}`}>
        <h2 className="section-title">Overblik · uge {weekNumber(monday)}</h2>
        {mode !== 'uge' && (
          <button className="btn primary full" onClick={makeList} disabled={!plannedCount}>
            <Icon name="indkob" size={18} /> Lav indkøbsliste
          </button>
        )}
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
          <button className="text-btn danger center" onClick={() => confirm('Ryd hele ugens madplan?') && clearWeek(keys)}>
            Ryd ugen
          </button>
        )}
      </section>

      {picking && (
        <MealPicker
          dateKey={picking}
          current={plan[picking]}
          defaultServings={defaultServings}
          onClose={() => setPicking(null)}
        />
      )}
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
  onOpenRecipe: (id: string) => void
  onPick: (key: string) => void
}

function DayCard({ date, dateKey: key, meal, recipe, todayKey, challenge, onOpenRecipe, onPick }: DayProps & { dateKey: string }) {
  const isToday = key === todayKey
  const holiday = holidayOf(key)
  const past = key < todayKey
  return (
    <li className={`day-card${isToday ? ' today' : ''}${past ? ' past' : ''}`}>
      <div className="day-label">
        <span className="day-name">{dayName(date).slice(0, 3)}</span>
        <span className="day-num">{date.getDate()}</span>
        {holiday && <span className="day-tag">{holiday.label}</span>}
        {!holiday && challenge && recipe && <span className="day-tag challenge-tag">Udfordring</span>}
        {!holiday && !challenge && meal?.auto && recipe && <span className="day-tag soft">Forslag</span>}
      </div>
      <BirthdayLine dateKey={key} />
      <BusyLine dateKey={key} />
      <AbsenceBadge dateKey={key} />
      {recipe ? (
        <div className="day-meal">
          <RecipeCard recipe={recipe} compact servings={meal?.servings} onClick={() => onOpenRecipe(recipe.id)} />
          <div className="day-actions">
            {!past && (
              <button className="icon-btn small" aria-label="Foreslå en anden ret" onClick={() => rerollDay(key)}>
                <Icon name="refresh" size={16} />
              </button>
            )}
            <button className="icon-btn small" aria-label="Vælg selv" onClick={() => onPick(key)}>
              <Icon name="edit" size={16} />
            </button>
          </div>
        </div>
      ) : meal?.note ? (
        <div className="day-meal">
          <span className="note-pill">{meal.note}</span>
          <button className="icon-btn small" aria-label="Skift" onClick={() => onPick(key)}>
            <Icon name="edit" size={16} />
          </button>
        </div>
      ) : (
        <button className="add-meal" onClick={() => onPick(key)}>
          <Icon name="plus" size={18} /> Vælg ret
        </button>
      )}
      {recipe && key <= todayKey && (
        <div className="day-rate">
          <span>Hvordan smagte det?</span>
          <RatingButtons recipeId={recipe.id} compact />
        </div>
      )}
    </li>
  )
}

/** "I dag"-visningen: dagens ret stort med billede */
function DayView({ date, meal, recipe, todayKey, challenge, onOpenRecipe, onPick }: DayProps) {
  const key = toKey(date)
  const holiday = holidayOf(key)
  const past = key < todayKey
  const cost = recipe ? recipeCost(recipe) : null
  return (
    <div className="day-hero">
      {recipe ? (
        <>
          <button className="day-hero-img" onClick={() => onOpenRecipe(recipe.id)} aria-label={`Åbn ${recipe.title}`}>
            <RecipeImage recipe={recipe} size="hero" />
            {(holiday || challenge || meal?.auto) && (
              <span className="day-hero-tag">{holiday ? holiday.label : challenge ? 'Ugens udfordring' : 'Forslag'}</span>
            )}
          </button>
          <div className="day-hero-body">
            <h2 className="day-hero-title">{recipe.title}</h2>
            <div className="recipe-meta">
              <span className="chip small">
                <CuisineLabel cuisine={recipe.cuisine} />
              </span>
              <span className="meta">
                <Icon name="clock" size={14} /> {recipe.timeMinutes} min
              </span>
              <span className="meta">
                <Icon name="users" size={14} /> {portionLabel(meal?.servings ?? 1)}
              </span>
              {cost && <span className="meta num">{formatKr(cost.perServing * (meal?.servings ?? 1))}</span>}
            </div>
            <BirthdayLine dateKey={key} />
            <BusyLine dateKey={key} />
            <AbsenceBadge dateKey={key} />
            <div className="action-row">
              <button className="btn primary" onClick={() => onOpenRecipe(recipe.id)}>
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
      ) : (
        <div className="day-hero-body empty-day">
          <BirthdayLine dateKey={key} />
          <BusyLine dateKey={key} />
          <AbsenceBadge dateKey={key} />
          {meal?.note ? <p className="note-pill">{meal.note}</p> : <p className="subtle">Der er ikke valgt en ret til {key === todayKey ? 'i dag' : 'denne dag'}.</p>}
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
  const weeks = Math.ceil(((first.getDay() + 6) % 7 + new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate()) / 7)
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
              <span className="month-num">{d.getDate()}</span>
              <BirthdayMini dateKey={key} />
              {recipe ? <RecipeImage recipe={recipe} size="xs" /> : meal?.note ? <span className="month-note">{meal.note.slice(0, 5)}</span> : <span className="month-empty" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function MealPicker({
  dateKey,
  current,
  defaultServings,
  onClose,
}: {
  dateKey: string
  current?: PlannedMeal
  defaultServings: number
  onClose: () => void
}) {
  const recipes = useRecipes()
  const [q, setQ] = useState('')
  const people = useData((d) => d.settings.people)
  const suitable = useSuitable()
  const [eating, setEating] = useState<Eating>({ servings: current?.servings ?? defaultServings, eaters: current?.eaters, guests: current?.guests })
  const { servings } = eating
  const [showAll, setShowAll] = useState(false)
  const date = new Date(dateKey + 'T12:00')
  const matching = recipes.filter((r) => !isLeftoverDish(r) && (r.title + ' ' + r.cuisine + ' ' + r.tags.join(' ')).toLowerCase().includes(q.toLowerCase()))
  const unsuitable = matching.filter((r) => !suitable(r, eating.eaters)).length
  const filtered = matching
    .filter((r) => showAll || suitable(r, eating.eaters))
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || a.title.localeCompare(b.title, 'da'))

  const choose = (meal: PlannedMeal | null) => {
    setMeal(dateKey, meal)
    onClose()
  }

  return (
    <Sheet title={`${dayName(date)} ${shortDate(date)}`} onClose={onClose}>
      <EatersField people={people} value={eating} onChange={setEating} />
      <div className="chip-row">
        {quickNotes.map((n) => (
          <button key={n} className="chip" onClick={() => choose({ note: n, servings })}>
            {n}
          </button>
        ))}
      </div>
      <input className="input" placeholder="Søg i opskrifter…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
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
