import { useEffect, useMemo, useState } from 'react'
import { useData, useRecipes, useRemoteLoaded, useSuitable, setMeal, suggestWeek, clearWeek, generateShopping, rerollDay, autofillUpcoming } from '../store'
import { useSync } from '../sync/sync'
import { holidayOf, prefsOf, summarizeWeek } from '../lib/planner'
import { formatKr } from '../lib/prices'
import { inSeasonNow, monthNamesLong } from '../lib/season'
import { CookidooWeek } from '../components/CookidooWeek'
import { addDays, dayName, isSameDay, shortDate, startOfWeek, toKey, weekDays, weekNumber } from '../lib/dates'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { RecipeCard } from '../components/RecipeCard'
import { BusyLine, CalendarWeekBar } from '../components/CalendarWeek'
import { WeekHealth } from '../components/WeekHealth'
import { RatingButtons } from '../components/RatingButtons'
import type { PlannedMeal } from '../types'
import { EatersField, type Eating } from '../components/EatersField'

const quickNotes = ['Rester', 'Ude at spise', 'Takeaway', 'Hos familie']

export function Kalender({ onOpenRecipe, onGoShopping }: { onOpenRecipe: (id: string) => void; onGoShopping: () => void }) {
  const [monday, setMonday] = useState(() => startOfWeek(new Date()))
  const [picking, setPicking] = useState<string | null>(null)
  const plan = useData((d) => d.plan)
  const recipes = useRecipes()
  const defaultServings = useData((d) => d.settings.defaultServings)
  const planPrefs = useData((d) => d.settings.planPrefs)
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

  // Præudfyld denne og næste uge. I en husstand venter vi til husstandens madplan er hentet,
  // så vi ikke fylder dage ud som en anden allerede har planlagt.
  const { phase, localOnly } = useSync()
  const remoteLoaded = useRemoteLoaded()
  const canAutofill = phase === 'disabled' || localOnly || (phase === 'ready' && remoteLoaded)
  useEffect(() => {
    if (canAutofill) autofillUpcoming()
  }, [canAutofill])

  const makeList = () => {
    const n = generateShopping(keys)
    if (n > 0) onGoShopping()
    else alert('Der er ingen retter i ugens madplan endnu.')
  }

  return (
    <section className="view">
      <header className="view-header">
        <div>
          <p className="eyebrow">Madplan</p>
          <h1>Uge {weekNumber(monday)}</h1>
          <p className="subtle">
            {shortDate(days[0])} – {shortDate(days[6])}
          </p>
        </div>
        <div className="week-nav">
          <button className="icon-btn" aria-label="Forrige uge" onClick={() => setMonday(addDays(monday, -7))}>
            <Icon name="chevronLeft" />
          </button>
          <button className="text-btn" onClick={() => setMonday(startOfWeek(new Date()))}>
            I dag
          </button>
          <button className="icon-btn" aria-label="Næste uge" onClick={() => setMonday(addDays(monday, 7))}>
            <Icon name="chevronRight" />
          </button>
        </div>
      </header>

      <div className="action-row">
        <button className="btn secondary" onClick={() => suggestWeek(keys, { replaceAuto: true })} disabled={!autoCount}>
          <Icon name="sparkle" size={18} /> Nye forslag
        </button>
        <button className="btn primary" onClick={makeList} disabled={!plannedCount}>
          <Icon name="indkob" size={18} /> Indkøbsliste
        </button>
      </div>
      <CalendarWeekBar dateKeys={keys} />

      {summary.meals > 0 && (
        <div className="week-summary">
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
          <p className="season-line">
            <strong>I sæson i {monthNamesLong[month - 1]}:</strong> {seasonal.join(', ')}
          </p>
        </div>
      )}

      <ol className="day-list">
        {days.map((d, i) => {
          const key = keys[i]
          const meal = plan[key]
          const recipe = meal?.recipeId ? recipes.find((r) => r.id === meal.recipeId) : undefined
          const isToday = isSameDay(d, today)
          const holiday = holidayOf(key)
          const past = key < todayKey
          return (
            <li key={key} className={`day-card${isToday ? ' today' : ''}${past ? ' past' : ''}`}>
              <div className="day-label">
                <span className="day-name">{dayName(d)}</span>
                <span className="day-date">{shortDate(d)}</span>
                {holiday && <span className="day-tag">{holiday.label}</span>}
                {!holiday && meal?.auto && recipe && <span className="day-tag soft">Forslag</span>}
              </div>
              <BusyLine dateKey={key} />
              {recipe ? (
                <div className="day-meal">
                  <RecipeCard recipe={recipe} compact servings={meal?.servings} onClick={() => onOpenRecipe(recipe.id)} />
                  <div className="day-actions">
                    {!past && (
                      <button className="icon-btn small" aria-label="Foreslå en anden ret" onClick={() => rerollDay(key)}>
                        <Icon name="refresh" size={16} />
                      </button>
                    )}
                    <button className="icon-btn small" aria-label="Vælg selv" onClick={() => setPicking(key)}>
                      <Icon name="edit" size={16} />
                    </button>
                  </div>
                </div>
              ) : meal?.note ? (
                <div className="day-meal">
                  <span className="note-pill">{meal.note}</span>
                  <button className="icon-btn small" aria-label="Skift" onClick={() => setPicking(key)}>
                    <Icon name="edit" size={18} />
                  </button>
                </div>
              ) : (
                <button className="add-meal" onClick={() => setPicking(key)}>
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
        })}
      </ol>

      <CookidooWeek recipes={recipes} plan={plan} dateKeys={keys} />

      {plannedCount > 0 && (
        <button className="text-btn danger center" onClick={() => confirm('Ryd hele ugens madplan?') && clearWeek(keys)}>
          Ryd ugen
        </button>
      )}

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
  const matching = recipes.filter((r) => (r.title + ' ' + r.cuisine + ' ' + r.tags.join(' ')).toLowerCase().includes(q.toLowerCase()))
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
