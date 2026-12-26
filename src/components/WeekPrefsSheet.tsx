import { useState } from 'react'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { PrefsFields } from './PlanPrefsPanel'
import { prefsOf } from '../lib/planner'
import { replanWeek, useData, weekPrefsOf } from '../store'
import type { MealPlan, PlanPrefs } from '../types'

type Quick = 'billigere' | 'sundere' | 'hurtigere'

/** Hurtige valg, der stiller felterne nedenfor. Man kan rette dem bagefter */
const QUICK: { id: Quick; label: string; hint: string; icon: 'coin' | 'heart' | 'clock' }[] = [
  { id: 'billigere', label: 'Billigere', hint: 'Ca. 25 % lavere pris', icon: 'coin' },
  { id: 'sundere', label: 'Sundere', hint: 'Mere fisk og grønt', icon: 'heart' },
  { id: 'hurtigere', label: 'Hurtigere', hint: 'Højst 25 min på hverdage', icon: 'clock' },
]

const quickPatch = (q: Quick, base: PlanPrefs, cost: number): Partial<PlanPrefs> => {
  if (q === 'billigere') return { weeklyBudget: Math.max(100, Math.round((Math.min(base.weeklyBudget || cost, cost || base.weeklyBudget) * 0.75) / 25) * 25) }
  if (q === 'sundere') return { healthFocus: 2, veggieDays: Math.min(4, base.veggieDays + 1), fishDays: Math.min(3, base.fishDays + 1), maxRedMeatDays: Math.max(0, base.maxRedMeatDays - 1) }
  return { weekdayMaxMinutes: Math.min(base.weekdayMaxMinutes, 25) }
}

/**
 * "Tilpas ugen" (Kenneth 27/12): de samme valg som madplanens indstillinger i Profil, men kun for én uge.
 * Intet ændres, før man trykker "Lav ugen om"
 */
export function WeekPrefsSheet({ keys, week, cost, onClose, onDone }: { keys: string[]; week: number; cost: number; onClose: () => void; onDone: (before: MealPlan, text: string) => void }) {
  const monday = keys[0]
  const base = prefsOf(useData((d) => d.settings.planPrefs))
  const hadOwn = !!Object.keys(useData((d) => d.settings.weekPrefs?.[monday]) ?? {}).length
  const [start, setStart] = useState(() => weekPrefsOf(monday))
  const [manual, setManual] = useState<Partial<PlanPrefs>>({})
  const [quick, setQuick] = useState<Quick[]>([])
  const [fresh, setFresh] = useState(false)
  const prefs: PlanPrefs = { ...start, ...Object.assign({}, ...quick.map((q) => quickPatch(q, start, cost))), ...manual }
  const toggle = (q: Quick) => {
    const patch = quickPatch(q, start, cost)
    // Det, man selv har rettet i de samme felter, giver plads til det hurtige valg
    setManual((m) => Object.fromEntries(Object.entries(m).filter(([k]) => !(k in patch))))
    setQuick((cur) => (cur.includes(q) ? cur.filter((x) => x !== q) : [...cur, q]))
  }
  const apply = () => {
    const before = replanWeek(keys, prefs, fresh)
    const what = quick.map((q) => QUICK.find((x) => x.id === q)!.label.toLowerCase())
    onDone(before, what.length ? `Ugen er lavet om: ${what.join(', ')}` : fresh ? 'Her er en helt ny uge' : 'Ugen er lavet om')
  }
  const isBase = JSON.stringify(prefs) === JSON.stringify(base)
  return (
    <Sheet title={`Tilpas uge ${week}`} onClose={onClose}>
      <p className="hint week-prefs-intro">Gælder kun denne uge. Jeres faste indstillinger i Profil bliver, som de er. Dage med en note og fødselsdage røres ikke.</p>
      <div className="week-quick">
        {QUICK.map((q) => (
          <button key={q.id} className={`week-quick-btn${quick.includes(q.id) ? ' on' : ''}`} aria-pressed={quick.includes(q.id)} onClick={() => toggle(q.id)}>
            <span className="week-quick-icon" aria-hidden="true">
              <Icon name={quick.includes(q.id) ? 'check' : q.icon} size={20} />
            </span>
            <strong>{q.label}</strong>
            <small>{q.hint}</small>
          </button>
        ))}
      </div>
      <PrefsFields prefs={prefs} set={(p) => setManual((m) => ({ ...m, ...p }))} week />
      <label className="field-row week-fresh">
        <span>
          Skift alle retter ud
          <small>Ingen af ugens retter nu kommer igen</small>
        </span>
        <input type="checkbox" checked={fresh} onChange={(e) => setFresh(e.target.checked)} />
      </label>
      <button className="btn primary week-apply" onClick={apply}>
        <Icon name="refresh" size={18} /> Lav ugen om
      </button>
      {(hadOwn || !isBase) && (
        <button
          className="text-btn week-reset"
          onClick={() => {
            setStart(base)
            setManual({})
            setQuick([])
          }}
        >
          Start fra jeres faste indstillinger
        </button>
      )}
    </Sheet>
  )
}
