import { useMemo, useState } from 'react'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { RecipeImage } from './RecipeImage'
import { approveWeek, rerollDay, restoreDays, useData, useRecipes } from '../store'
import { WeekPrefsSheet } from './WeekPrefsSheet'
import { addDays, dayName, shortDate, startOfWeek, toKey, weekDays, weekNumber } from '../lib/dates'
import { perServingOn } from '../lib/prices'
import { leftoverCovered } from '../lib/leftovers'
import { prefsOf } from '../lib/planner'
import type { MealPlan, Recipe } from '../types'

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Mandagen i næste uge */
export const nextMonday = (today = new Date()) => addDays(startOfWeek(today), 7)

/** Retter, I aldrig har haft på madplanen før næste uge eller bedømt */
function untried(plan: MealPlan, ratings: Record<string, Record<string, unknown>> | undefined, monday: string) {
  const tried = new Set<string>()
  for (const [k, m] of Object.entries(plan)) if (m.recipeId && k < monday) tried.add(m.recipeId)
  for (const [id, v] of Object.entries(ratings ?? {})) if (Object.keys(v).length) tried.add(id)
  return (id: string) => !tried.has(id)
}

/** Næste uges retter med pris, til kortet og overblikket */
export function useNextWeek() {
  const plan = useData((d) => d.plan)
  const recipes = useRecipes()
  const ratings = useData((d) => d.settings.ratings) as Record<string, Record<string, unknown>> | undefined
  const fallback = useData((d) => d.settings.defaultServings)
  const approved = useData((d) => d.settings.approvedWeeks)
  const budget = prefsOf(useData((d) => d.settings.planPrefs)).weeklyBudget
  return useMemo(() => {
    const monday = nextMonday()
    const keys = weekDays(monday).map(toKey)
    const byId = new Map(recipes.map((r) => [r.id, r]))
    const isNew = untried(plan, ratings, keys[0])
    const days = keys.map((k) => {
      const meal = plan[k]
      const recipe: Recipe | undefined = meal?.recipeId ? byId.get(meal.recipeId) : undefined
      const kr = recipe ? perServingOn(recipe, (ing) => leftoverCovered(ing, k, plan, byId)) * (meal?.servings || fallback) : 0
      return { key: k, meal, recipe, kr, isNew: !!recipe && isNew(recipe.id) }
    })
    const total = days.reduce((s, d) => s + d.kr, 0)
    return {
      monday,
      keys,
      days,
      total,
      budget,
      dishes: days.filter((d) => d.recipe).length,
      newCount: days.filter((d) => d.isNew).length,
      approved: (approved ?? []).includes(keys[0]),
    }
  }, [plan, recipes, ratings, fallback, approved, budget])
}

/** Kort øverst i Kalender fredag-søndag, indtil næste uge er godkendt */
export function NextWeekCard({ onOpen }: { onOpen: () => void }) {
  const w = useNextWeek()
  const dow = new Date().getDay()
  if (w.approved || !(dow === 0 || dow === 5 || dow === 6)) return null
  return (
    <button className="next-week-card" onClick={onOpen}>
      <span className="next-week-icon" aria-hidden="true">
        <Icon name="kalender" size={22} />
      </span>
      <span className="next-week-text">
        <strong>Næste uge er klar</strong>
        <span>
          {w.dishes} {w.dishes === 1 ? 'ret' : 'retter'} · ca. {Math.round(w.total).toLocaleString('da-DK')} kr.
          {w.newCount > 0 && ` · ${w.newCount} ${w.newCount === 1 ? 'ny' : 'nye'}`}
        </span>
      </span>
      <span className="next-week-go">Se ugen</span>
    </button>
  )
}

/** Søndagsoverblikket: næste uges retter, byt en ret, og godkend ugen */
export function NextWeekSheet({ onClose, onOpenRecipe }: { onClose: () => void; onOpenRecipe: (id: string) => void }) {
  const w = useNextWeek()
  const over = w.total > w.budget
  const [undo, setUndo] = useState<{ before: MealPlan; text: string; from: number } | null>(null)
  const [adjusting, setAdjusting] = useState(false)
  const own = useData((d) => Object.keys(d.settings.weekPrefs?.[w.keys[0]] ?? {}).length > 0)
  return (
    <Sheet title={`Næste uge · uge ${weekNumber(w.monday)}`} onClose={onClose}>
      <button className="week-adjust" onClick={() => setAdjusting(true)}>
        <span className="week-adjust-icon" aria-hidden="true">
          <Icon name="filter" size={20} />
        </span>
        <span className="week-adjust-text">
          <strong>Tilpas ugen</strong>
          <span>{own ? 'Ugen har sine egne indstillinger' : 'Pris, sundhed, tid og temadage'}</span>
        </span>
        <Icon name="chevronRight" size={18} />
      </button>
      {adjusting && (
        <WeekPrefsSheet
          keys={w.keys}
          week={weekNumber(w.monday)}
          cost={w.total}
          onClose={() => setAdjusting(false)}
          onDone={(before, text) => {
            setUndo({ before, text, from: w.total })
            setAdjusting(false)
          }}
        />
      )}
      {undo && (
        <p className="next-week-undo">
          <span>
            {undo.text}
            {Math.round(undo.from) !== Math.round(w.total) && ` (${Math.round(undo.from).toLocaleString('da-DK')} → ${Math.round(w.total).toLocaleString('da-DK')} kr.)`}
          </span>
          <button
            className="text-btn small"
            onClick={() => {
              restoreDays(w.keys, undo.before)
              setUndo(null)
            }}
          >
            Fortryd
          </button>
        </p>
      )}
      <ul className="next-week-list">
        {w.days.map((d) => {
          const date = new Date(d.key + 'T12:00')
          return (
            <li key={d.key}>
              <span className="next-week-day">
                <strong>{cap(dayName(date)).slice(0, 3)}</strong>
                <span>{shortDate(date).split(' ')[0]}</span>
              </span>
              {d.recipe ? (
                <button className="next-week-dish" onClick={() => onOpenRecipe(d.recipe!.id)}>
                  <RecipeImage recipe={d.recipe} size="xs" />
                  <span className="next-week-title">
                    {d.recipe.title}
                    <span className="next-week-meta">
                      {Math.round(d.kr).toLocaleString('da-DK')} kr.
                      {d.isNew && <span className="next-week-new">Ny</span>}
                    </span>
                  </span>
                </button>
              ) : (
                <span className="next-week-dish empty">{d.meal?.note ?? 'Ingen ret endnu'}</span>
              )}
              {!d.meal?.note && (
                <button className="btn secondary icon-only small" aria-label={d.recipe ? `Byt ${d.recipe.title}` : 'Foreslå en ret'} onClick={() => rerollDay(d.key)}>
                  <Icon name="refresh" size={18} />
                </button>
              )}
            </li>
          )
        })}
      </ul>
      <div className={`next-week-total${over ? ' over' : ''}`}>
        <span>I alt ca.</span>
        <strong>{Math.round(w.total).toLocaleString('da-DK')} kr.</strong>
        <span className="hint">af {w.budget.toLocaleString('da-DK')} kr. i budget</span>
      </div>
      {w.approved ? (
        <p className="hint center">Ugen er godkendt. Du kan stadig bytte retter.</p>
      ) : (
        <button
          className="btn primary full"
          onClick={() => {
            approveWeek(w.keys)
            onClose()
          }}
        >
          <Icon name="check" size={18} /> Godkend ugen
        </button>
      )}
    </Sheet>
  )
}
