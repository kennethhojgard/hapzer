import type { Person } from '../types'
import { formatPortions, portionsFor } from '../lib/portions'
import './household.css'

export interface Eating {
  servings: number
  eaters?: string[]
  guests?: number
}

/**
 * Hvem spiser med i dag. Uden personer i husstanden er det bare et antal personer.
 * Med personer vælger man hvem der er hjemme og evt. gæster, og portionerne regnes ud.
 */
export function EatersField({
  people,
  friends,
  value,
  onChange,
}: {
  people: Person[] | undefined
  friends?: Person[]
  value: Eating
  onChange: (v: Eating) => void
}) {
  if (!people?.length) {
    return (
      <div className="field-row">
        <label className="stepper-label">Personer</label>
        <div className="stepper">
          <button onClick={() => onChange({ servings: Math.max(1, value.servings - 1) })} aria-label="Færre">
            −
          </button>
          <span>{value.servings}</span>
          <button onClick={() => onChange({ servings: value.servings + 1 })} aria-label="Flere">
            +
          </button>
        </div>
      </div>
    )
  }

  const eaters = value.eaters ?? people.map((p) => p.id)
  const guests = value.guests ?? 0
  const pals = friends ?? []
  const everybody = [...people, ...pals]
  const update = (nextEaters: string[], nextGuests: number) => {
    const all = people.every((p) => nextEaters.includes(p.id)) && !pals.some((f) => nextEaters.includes(f.id))
    const e = all ? undefined : nextEaters
    onChange({ eaters: e, guests: nextGuests || undefined, servings: Math.max(0.5, portionsFor(everybody, e, nextGuests)) })
  }
  const chip = (p: Person) => {
    const on = eaters.includes(p.id)
    return (
      <button
        key={p.id}
        className={`chip${on ? ' on' : ''}`}
        aria-pressed={on}
        onClick={() => update(on ? eaters.filter((x) => x !== p.id) : [...eaters, p.id], guests)}
      >
        {p.name}
      </button>
    )
  }

  return (
    <div className="eaters">
      <span className="fact-label">Hvem spiser med</span>
      <div className="chip-row">{people.map(chip)}</div>
      {pals.length > 0 && (
        <>
          <span className="fact-label">Venner og familie</span>
          <div className="chip-row">{pals.map(chip)}</div>
        </>
      )}
      <div className="field-row">
        <span>{pals.length ? 'Andre gæster' : 'Gæster'}</span>
        <div className="stepper">
          <button onClick={() => update(eaters, Math.max(0, guests - 1))} aria-label="Færre gæster">
            −
          </button>
          <span>{guests}</span>
          <button onClick={() => update(eaters, guests + 1)} aria-label="Flere gæster">
            +
          </button>
        </div>
      </div>
      <p className="hint">Laves til {formatPortions(value.servings)} voksenportioner.</p>
    </div>
  )
}
