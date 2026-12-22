import { useState } from 'react'
import type { Person } from '../types'
import { formatPortions, portionsFor } from '../lib/portions'
import { setFriends } from '../store'
import { uid } from '../lib/id'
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

  return <HouseholdEaters people={people} friends={friends ?? []} value={value} onChange={onChange} />
}

function HouseholdEaters({ people, friends: pals, value, onChange }: { people: Person[]; friends: Person[]; value: Eating; onChange: (v: Eating) => void }) {
  const [name, setName] = useState('')
  const eaters = value.eaters ?? people.map((p) => p.id)
  const guests = value.guests ?? 0
  const update = (nextEaters: string[], nextGuests: number, everybody = [...people, ...pals]) => {
    const all = people.every((p) => nextEaters.includes(p.id)) && !everybody.some((f) => f.friend && nextEaters.includes(f.id))
    const e = all ? undefined : nextEaters
    onChange({ eaters: e, guests: nextGuests || undefined, servings: Math.max(0.5, portionsFor(everybody, e, nextGuests)) })
  }
  // En gæst med navn bliver gemt under Venner og familie og vælges på dagen i stedet for en anonym gæst
  const saveGuest = () => {
    const n = name.trim()
    if (!n) return
    const known = pals.find((f) => f.name.toLowerCase() === n.toLowerCase())
    const friend: Person = known ?? { id: uid(), name: n, activity: 'normal', friend: true }
    if (!known) setFriends([...pals, friend])
    setName('')
    if (eaters.includes(friend.id)) return
    update([...eaters, friend.id], Math.max(0, guests - 1), [...people, ...pals, ...(known ? [] : [friend])])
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
      {guests > 0 && (
        <div className="guest-names">
          <span className="fact-label">Er det nogen fra Venner og familie?</span>
          <p className="hint">Skriv navnet, så husker appen dem næste gang og regner med deres allergier og fravalg.</p>
          <form
            className="guest-name-row"
            onSubmit={(e) => {
              e.preventDefault()
              saveGuest()
            }}
          >
            <input className="input" placeholder="Fx Mormor" value={name} onChange={(e) => setName(e.target.value)} enterKeyHint="done" />
            <button className="btn secondary" type="submit" disabled={!name.trim()}>
              Gem
            </button>
          </form>
        </div>
      )}
      <p className="hint">Laves til {formatPortions(value.servings)} voksenportioner.</p>
    </div>
  )
}
