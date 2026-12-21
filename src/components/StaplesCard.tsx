import { useState } from 'react'
import { useData, addShoppingItem, setStaples, staplesOf, DEFAULT_STAPLES, pantryOf, setPantry } from '../store'
import { DEFAULT_PANTRY } from '../lib/ingredients'
import { guessAisle, parseIngredientLine } from '../lib/ingredients'
import { Icon } from './Icon'
import { Sheet } from './Sheet'
import type { Staple } from '../types'

const nameOf = (line: string) => parseIngredientLine(line).name.toLowerCase()

/** Faste basisvarer (mælk, brød, æg …), der kan lægges på listen med et tryk */
export function StaplesCard() {
  const settings = useData((d) => d.settings)
  const items = useData((d) => d.shopping)
  const staples = staplesOf(settings)
  const [edit, setEdit] = useState(false)
  const onList = new Set(items.filter((i) => !i.checked).map((i) => i.name.toLowerCase()))

  const add = (st: Staple) => {
    const ing = parseIngredientLine(st.line)
    if (onList.has(ing.name.toLowerCase())) return
    addShoppingItem({ name: ing.name, amount: ing.amount, unit: ing.unit, aisle: guessAisle(ing.name) })
  }
  const missing = staples.filter((s) => !onList.has(nameOf(s.line)))

  return (
    <div className="panel staples-panel">
      <div className="staples-head">
        <h3>Basisvarer</h3>
        <button className="text-btn" onClick={() => setEdit(true)}>
          Ret
        </button>
      </div>
      {staples.length ? (
        <div className="chip-row">
          {staples.map((s) => {
            const has = onList.has(nameOf(s.line))
            return (
              <button key={s.line} className={`chip small staple-chip${has ? ' on' : ''}`} onClick={() => add(s)} aria-pressed={has}>
                <Icon name={has ? 'check' : s.auto ? 'refresh' : 'plus'} size={14} /> {parseIngredientLine(s.line).name}
              </button>
            )
          })}
        </div>
      ) : (
        <p className="hint">Ingen basisvarer. Tryk Ret for at tilføje.</p>
      )}
      {missing.length > 1 && (
        <button className="btn ghost small align-start" onClick={() => missing.forEach(add)}>
          <Icon name="plus" size={16} /> Læg alle {missing.length} på listen
        </button>
      )}
      {staples.some((s) => s.auto) && <p className="hint">Varer med ↻ kommer automatisk med, når du trykker Fra madplanen.</p>}
      {edit && <StaplesSheet staples={staples} onClose={() => setEdit(false)} />}
    </div>
  )
}

function StaplesSheet({ staples, onClose }: { staples: Staple[]; onClose: () => void }) {
  const [text, setText] = useState('')
  const save = (next: Staple[]) => setStaples(next)
  const addLine = () => {
    const line = text.trim()
    if (!line || staples.some((s) => nameOf(s.line) === nameOf(line))) return setText('')
    save([...staples, { line }])
    setText('')
  }
  return (
    <Sheet title="Basisvarer" onClose={onClose}>
      <p className="hint">
        Varer I næsten altid skal have. Slå "Hver gang" til, så kommer varen med, når listen hentes fra madplanen.
      </p>
      <form
        className="add-row"
        onSubmit={(e) => {
          e.preventDefault()
          addLine()
        }}
      >
        <input className="input" placeholder="Fx 1 pakke kaffe" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn primary icon-only" aria-label="Tilføj">
          <Icon name="plus" />
        </button>
      </form>
      <ul className="staples-list">
        {staples.map((s, i) => (
          <li key={s.line}>
            <span className="staple-line">{s.line}</span>
            <label className="staple-auto">
              <input type="checkbox" checked={!!s.auto} onChange={(e) => save(staples.map((x, j) => (j === i ? { ...x, auto: e.target.checked || undefined } : x)))} />
              Hver gang
            </label>
            <button className="icon-btn small subtle" aria-label={`Fjern ${s.line}`} onClick={() => save(staples.filter((_, j) => j !== i))}>
              <Icon name="close" size={16} />
            </button>
          </li>
        ))}
      </ul>
      <button className="text-btn align-start" onClick={() => save(DEFAULT_STAPLES)}>
        Brug standardlisten igen
      </button>
      <PantryEditor />
    </Sheet>
  )
}

/** Varer man altid har hjemme. De kommer ikke på listen fra madplanen */
function PantryEditor() {
  const settings = useData((d) => d.settings)
  const pantry = pantryOf(settings)
  const [text, setText] = useState('')
  const add = () => {
    const v = text.trim().toLowerCase()
    if (v && !pantry.includes(v)) setPantry([...pantry, v])
    setText('')
  }
  return (
    <div className="pantry-editor">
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
