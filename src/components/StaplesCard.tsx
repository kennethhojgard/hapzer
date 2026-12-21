import { useState } from 'react'
import { useData, addShoppingItem, removeShoppingItem, setStapleEdits, resetStaples, staplesOf, pantryOf, setPantry } from '../store'
import { DEFAULT_PANTRY, parseIngredientLine } from '../lib/ingredients'
import { STAPLE_GROUPS, householdWho, removedStaples, stapleAisle, stapleEdits, stapleName, type StapleGroup } from '../lib/staples'
import { Icon } from './Icon'
import { askConfirm } from './Dialog'
import type { Staple } from '../types'

const whoNote = { kvinde: 'fordi der er en kvinde i husstanden', baby: 'fordi der er en baby i husstanden', barn: 'fordi der er børn i husstanden' } as const

/**
 * Basisvarer i grupper (Fødevarer med undergrupper, Hygiejne, Rengøring, Praktiske småting).
 * Tryk "Mangler", så kommer varen på indkøbslisten. Varer til kvinder, baby og børn følger husstanden.
 */
export function StaplesCard() {
  const settings = useData((d) => d.settings)
  const items = useData((d) => d.shopping)
  const staples = staplesOf(settings)
  const removed = removedStaples(settings)
  const who = householdWho(settings.people)
  const [edit, setEdit] = useState(false)
  const listed = new Map(items.filter((i) => !i.checked).map((i) => [i.name.toLowerCase(), i.id]))

  const toggle = (st: Staple) => {
    const ing = parseIngredientLine(st.line)
    const id = listed.get(ing.name.toLowerCase())
    if (id) removeShoppingItem(id)
    else addShoppingItem({ name: ing.name, amount: ing.amount, unit: ing.unit, aisle: stapleAisle(st) })
  }
  const edits = stapleEdits(settings)
  const remove = (st: Staple) => {
    const n = stapleName(st.line)
    if (edits.added.some((x) => stapleName(x.line) === n)) setStapleEdits({ staplesAdded: edits.added.filter((x) => stapleName(x.line) !== n) })
    else setStapleEdits({ staplesRemoved: [...edits.removed, n] })
  }
  const restore = (st: Staple) => setStapleEdits({ staplesRemoved: edits.removed.filter((n) => n !== stapleName(st.line)) })
  const toggleAuto = (st: Staple) => {
    const n = stapleName(st.line)
    setStapleEdits({ staplesAuto: edits.auto.includes(n) ? edits.auto.filter((x) => x !== n) : [...edits.auto, n] })
  }
  const add = (group: StapleGroup, sub: string, line: string) => {
    const t = line.trim()
    if (!t || staples.some((x) => stapleName(x.line) === stapleName(t))) return
    setStapleEdits({ staplesAdded: [...edits.added, { line: t, group, sub }], staplesRemoved: edits.removed.filter((n) => n !== stapleName(t)) })
  }

  const onListCount = (list: Staple[]) => list.filter((x) => listed.has(stapleName(x.line))).length

  const row = (st: Staple) => {
    const on = listed.has(stapleName(st.line))
    const name = parseIngredientLine(st.line).name
    return (
      <li key={st.line} className="staple-row">
        <span className="staple-name">
          {name}
          {st.auto && <span className="staple-auto-tag" title="Kommer med hver gang">↻</span>}
        </span>
        {edit ? (
          <>
            <button className={`chip small${st.auto ? ' on' : ''}`} onClick={() => toggleAuto(st)} aria-pressed={!!st.auto}>
              <Icon name="refresh" size={14} /> Hver gang
            </button>
            <button className="icon-btn small subtle" onClick={() => remove(st)} aria-label={`Fjern ${name} fra basisvarer`}>
              <Icon name="close" size={16} />
            </button>
          </>
        ) : (
          <button className={`btn small staple-btn${on ? ' on' : ''}`} onClick={() => toggle(st)} aria-pressed={on}>
            {on ? (
              <>
                <Icon name="check" size={16} /> På listen
              </>
            ) : (
              'Mangler'
            )}
          </button>
        )}
      </li>
    )
  }

  return (
    <div className="panel staples-panel">
      <div className="staples-head">
        <h3>Basisvarer</h3>
        <button className="text-btn" onClick={() => setEdit(!edit)}>
          {edit ? 'Færdig' : 'Ret'}
        </button>
      </div>
      <p className="hint">
        {edit
          ? 'Fjern det, I ikke ser som basisvarer, og tilføj jeres egne. "Hver gang" lægger varen på listen, hver gang den hentes fra madplanen.'
          : 'Tryk "Mangler", så kommer varen på indkøbslisten.'}
      </p>
      {STAPLE_GROUPS.map((g) => {
        const inGroup = staples.filter((x) => (x.group ?? 'mad') === g.id)
        const subs = g.subs.filter((sub) => !sub.who || who.has(sub.who))
        const n = onListCount(inGroup)
        const single = g.subs.length === 1
        return (
          <details key={g.id} className="staple-group" open={g.id === 'mad'}>
            <summary>
              <span aria-hidden="true">{g.emoji}</span> {g.label}
              {n > 0 && <span className="staple-count">{n} på listen</span>}
            </summary>
            {subs.map((sub) => {
              const list = inGroup.filter((x) => (x.sub ?? 'andet') === sub.id || (single && g.id !== 'mad'))
              const gone = removed.filter((x) => x.group === g.id && x.sub === sub.id)
              if (!list.length && !edit) return null
              const body = (
                <>
                  {sub.who && <p className="hint small">Vises {whoNote[sub.who]}.</p>}
                  <ul className="staple-list">{list.map(row)}</ul>
                  {edit && gone.length > 0 && (
                    <div className="chip-row staple-removed">
                      {gone.map((x) => (
                        <button key={x.line} className="chip small" onClick={() => restore(x)}>
                          <Icon name="plus" size={12} /> {parseIngredientLine(x.line).name}
                        </button>
                      ))}
                    </div>
                  )}
                  {edit && <AddStaple onAdd={(line) => add(g.id, sub.id, line)} />}
                </>
              )
              if (single) return <div key={sub.id}>{body}</div>
              const m = onListCount(list)
              return (
                <details key={sub.id} className="staple-sub">
                  <summary>
                    <span aria-hidden="true">{sub.emoji}</span> {sub.label}
                    {m > 0 && <span className="staple-count">{m}</span>}
                  </summary>
                  {body}
                </details>
              )
            })}
          </details>
        )
      })}
      {edit && (
        <button
          className="text-btn align-start"
          onClick={() => void askConfirm('Gå tilbage til standardlisten? Jeres egne rettelser forsvinder.', { ok: 'Brug standardlisten' }).then((ok): unknown => ok && resetStaples())}
        >
          Brug standardlisten igen
        </button>
      )}
    </div>
  )
}

function AddStaple({ onAdd }: { onAdd: (line: string) => void }) {
  const [text, setText] = useState('')
  return (
    <form
      className="add-row staple-add"
      onSubmit={(e) => {
        e.preventDefault()
        onAdd(text)
        setText('')
      }}
    >
      <input className="input" placeholder="Tilføj, fx 1 pakke kaffefiltre" value={text} onChange={(e) => setText(e.target.value)} aria-label="Tilføj basisvare" />
      <button className="btn primary icon-only" aria-label="Tilføj" disabled={!text.trim()}>
        <Icon name="plus" />
      </button>
    </form>
  )
}

/** Varer man altid har hjemme. De kommer ikke på listen fra madplanen */
export function PantryEditor() {
  const settings = useData((d) => d.settings)
  const pantry = pantryOf(settings)
  const [text, setText] = useState('')
  const add = () => {
    const v = text.trim().toLowerCase()
    if (v && !pantry.includes(v)) setPantry([...pantry, v])
    setText('')
  }
  return (
    <div className="panel pantry-editor">
      <h3>Har vi altid hjemme</h3>
      <p className="hint">Kommer ikke på listen, når den hentes fra madplanen. Tryk på en vare for at fjerne den.</p>
      <div className="chip-row">
        {pantry.map((p) => (
          <button key={p} className="chip small active-filter" onClick={() => setPantry(pantry.filter((x) => x !== p))} aria-label={`Fjern ${p}`}>
            {p} <Icon name="close" size={12} />
          </button>
        ))}
      </div>
      <form
        className="add-row"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input className="input" placeholder="Fx sojasauce" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn primary icon-only" aria-label="Tilføj">
          <Icon name="plus" />
        </button>
      </form>
      <button className="text-btn align-start" onClick={() => setPantry(DEFAULT_PANTRY)}>
        Brug standardlisten igen
      </button>
    </div>
  )
}
