import { useState } from 'react'
import { askConfirm } from './Dialog'
import type { ActivityLevel, Allergen, Person } from '../types'
import { setPeople, useData } from '../store'
import { activityLabels, ageLabel, formatPortions, householdPortions, personFactor } from '../lib/portions'
import { ALLERGENS, allergenLabel } from '../lib/allergens'
import { DISLIKE_GROUPS, dislikeById } from '../lib/dislikes'
import { uid } from '../lib/id'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import './household.css'

const toggle = <T,>(list: T[] | undefined, v: T): T[] => {
  const l = list ?? []
  return l.includes(v) ? l.filter((x) => x !== v) : [...l, v]
}

/** Personerne i husstanden: alder, aktivitet, allergier og fravalg. Styrer portioner og forslag */
export function PeoplePanel() {
  const people = useData((d) => d.settings.people) ?? []
  const [editing, setEditing] = useState<Person | null>(null)
  const total = householdPortions(people)

  const save = (p: Person) => {
    const exists = people.some((x) => x.id === p.id)
    setPeople(exists ? people.map((x) => (x.id === p.id ? p : x)) : [...people, p])
  }

  return (
    <div className="panel">
      <h3>Personer i husstanden</h3>
      <p className="subtle">
        Med alder og aktivitet bliver portionerne i madplanen og på indkøbslisten realistiske, så en 4-årig ikke tæller som en voksen. Allergier og
        fravalg holder retterne ude af forslagene.
      </p>
      {people.length > 0 && (
        <ul className="person-list">
          {people.map((p) => {
            const notes = [
              ageLabel(p.birthDate),
              p.activity && p.activity !== 'normal' ? activityLabels[p.activity].toLowerCase() : '',
              ...(p.allergens ?? []).map(allergenLabel),
              ...(p.dislikes ?? []).map((d) => `ikke ${dislikeById(d)?.label.toLowerCase() ?? d}`),
            ].filter(Boolean)
            return (
              <li key={p.id}>
                <button className="person-row" onClick={() => setEditing(p)}>
                  <span className="person-avatar">{p.name.charAt(0).toUpperCase() || '?'}</span>
                  <span className="person-info">
                    <strong>{p.name || 'Uden navn'}</strong>
                    <span className="hint">{notes.join(' · ') || 'Tryk for at tilføje alder'}</span>
                  </span>
                  <span className="portion-badge">{formatPortions(personFactor(p))}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {total != null && (
        <div className="portion-total">
          <span>Portioner til en aftensmad</span>
          <strong>{formatPortions(total)}</strong>
        </div>
      )}
      <button className="btn secondary" onClick={() => setEditing({ id: uid(), name: '', activity: 'normal' })}>
        <Icon name="plus" size={18} /> Tilføj person
      </button>
      {editing && (
        <PersonSheet
          person={editing}
          isNew={!people.some((p) => p.id === editing.id)}
          onSave={(p) => {
            save(p)
            setEditing(null)
          }}
          onDelete={() => {
            setPeople(people.filter((p) => p.id !== editing.id))
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

function PersonSheet({
  person,
  isNew,
  onSave,
  onDelete,
  onClose,
}: {
  person: Person
  isNew: boolean
  onSave: (p: Person) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [p, setP] = useState<Person>(person)
  const set = (patch: Partial<Person>) => setP((x) => ({ ...x, ...patch }))
  const factor = personFactor(p)
  const today = new Date().toISOString().slice(0, 10)

  return (
    <Sheet title={isNew ? 'Ny person' : p.name || 'Person'} onClose={onClose}>
      <div className="form">
        <label>
          Navn
          <input className="input" value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder="Fx Kenneth" autoFocus={isNew} />
        </label>
        <label>
          Fødselsdato <span className="hint">alderen regnes ud, så portionen vokser med barnet</span>
          <input className="input" type="date" max={today} value={p.birthDate ?? ''} onChange={(e) => set({ birthDate: e.target.value || undefined })} />
        </label>
        <div className="field-row">
          <span>
            Køn <span className="hint">kun til portioner fra 14 år</span>
          </span>
          <div className="segmented compact">
            {([[undefined, 'Ikke angivet'], ['k', 'Kvinde'], ['m', 'Mand']] as const).map(([v, l]) => (
              <button key={l} className={p.sex === v ? 'on' : ''} onClick={() => set({ sex: v })}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="fact-label">Dagligt aktivitetsniveau</span>
          <div className="segmented compact">
            {(Object.keys(activityLabels) as ActivityLevel[]).map((a) => (
              <button key={a} className={(p.activity ?? 'normal') === a ? 'on' : ''} onClick={() => set({ activity: a })}>
                {activityLabels[a]}
              </button>
            ))}
          </div>
        </div>
        <p className="toast-inline">
          {p.name || 'Personen'} spiser ca. {formatPortions(factor)} {factor === 1 ? 'voksenportion' : 'voksenportioner'}
          {p.birthDate ? ` (${ageLabel(p.birthDate)})` : ''}.
        </p>

        <h3>Allergier</h3>
        <p className="hint">Retter med disse ingredienser bliver ikke foreslået, når personen spiser med. Tjek altid varedeklarationen.</p>
        <div className="chip-row">
          {ALLERGENS.map((a) => (
            <button
              key={a.id}
              className={`chip${p.allergens?.includes(a.id) ? ' on' : ''}`}
              title={a.hint}
              onClick={() => set({ allergens: toggle<Allergen>(p.allergens, a.id) })}
            >
              {a.label}
            </button>
          ))}
        </div>

        <h3>Kan ikke lide</h3>
        <p className="hint">Fx friske tomater, selvom tomatsauce er fint. Retter med fravalg kommer ikke med i forslagene.</p>
        {DISLIKE_GROUPS.map((g) => (
          <div key={g.group}>
            <p className="group-title">{g.group}</p>
            <div className="chip-row">
              {g.items.map((d) => (
                <button key={d.id} className={`chip${p.dislikes?.includes(d.id) ? ' on' : ''}`} onClick={() => set({ dislikes: toggle(p.dislikes, d.id) })}>
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        ))}

        <button className="btn primary full" disabled={!p.name.trim()} onClick={() => onSave({ ...p, name: p.name.trim() })}>
          Gem
        </button>
        {!isNew && (
          <button className="btn ghost danger full" onClick={() => void askConfirm(`Fjern ${p.name} fra husstanden?`).then((ok): unknown => ok && onDelete())}>
            <Icon name="trash" size={18} /> Fjern person
          </button>
        )}
      </div>
    </Sheet>
  )
}
