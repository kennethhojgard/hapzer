import { useState } from 'react'
import { useData, addShoppingItem, removeShoppingItem, setStapleEdits, resetStaples, staplesOf } from '../store'
import { cap, guessAisle, parseIngredientLine } from '../lib/ingredients'
import { STAPLE_GROUPS, householdWho, removedStaples, stapleAisle, stapleEdits, stapleIcon, stapleName, type StapleGroup } from '../lib/staples'
import { Icon } from './Icon'
import { IngredientIcon } from './IngredientIcon'
import { ingredientIcon } from '../lib/ingredientIcons'
import { askConfirm } from './Dialog'
import type { Staple } from '../types'

const whoNote = { kvinde: 'fordi der er en kvinde i husstanden', baby: 'fordi der er en baby i husstanden', barn: 'fordi der er børn i husstanden' } as const

/**
 * Basisvarer i grupper (Fødevarer med undergrupper, Hygiejne, Rengøring, Praktiske småting).
 * Tryk på en vare (chip), så kommer den på indkøbslisten. Varer til kvinder, baby og børn følger husstanden.
 */
export function StaplesCard() {
  const settings = useData((d) => d.settings)
  const items = useData((d) => d.shopping)
  const staples = staplesOf(settings)
  const removed = removedStaples(settings)
  const who = householdWho(settings.people)
  const [edit, setEdit] = useState(false)
  const [q, setQ] = useState('')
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

  // Søgning på tværs af alle grupper (kun varer, husstanden kan se)
  const visible = staples.filter((x) => {
    const sub = STAPLE_GROUPS.find((g) => g.id === (x.group ?? 'mad'))?.subs.find((y) => y.id === (x.sub ?? 'andet'))
    return !sub?.who || who.has(sub.who)
  })
  const term = q.trim().toLowerCase()
  const hits = term ? visible.filter((x) => stapleName(x.line).includes(term)) : []
  const addFree = () => {
    const ing = parseIngredientLine(q.trim())
    if (!ing.name || listed.has(ing.name.toLowerCase())) return
    addShoppingItem({ name: ing.name, amount: ing.amount, unit: ing.unit, aisle: guessAisle(ing.name) })
    setQ('')
  }

  const onListCount = (list: Staple[]) => list.filter((x) => listed.has(stapleName(x.line))).length

  const row = (st: Staple) => {
    const name = parseIngredientLine(st.line).name
    return (
      <li key={st.line} className="staple-row">
        <span className="staple-name">
          {cap(name)}
          {st.auto && <span className="staple-auto-tag" title="Kommer med hver gang">↻</span>}
        </span>
        <button className={`chip small${st.auto ? ' on' : ''}`} onClick={() => toggleAuto(st)} aria-pressed={!!st.auto}>
          <Icon name="refresh" size={14} /> Hver gang
        </button>
        <button className="icon-btn small subtle" onClick={() => remove(st)} aria-label={`Fjern ${name} fra basisvarer`}>
          <Icon name="close" size={16} />
        </button>
      </li>
    )
  }
  // Samme chips som i Derhjemme: tryk = mangler (grøn med flueben), tryk igen = fjern fra listen
  const chip = (st: Staple) => {
    const on = listed.has(stapleName(st.line))
    const name = parseIngredientLine(st.line).name
    const own = stapleIcon(name)
    const food = (st.group ?? 'mad') === 'mad'
    const icon = own ?? (food ? ingredientIcon(name) : undefined)
    return (
      <button key={st.line} className={`fridge-item${on ? '' : ' add'}${icon ? '' : ' no-icon'}`} onClick={() => toggle(st)} aria-pressed={on}>
        {own ? (
          <span className="ing-icon small" aria-hidden="true">
            <img src={own} alt="" loading="lazy" decoding="async" />
          </span>
        ) : (
          icon && <IngredientIcon name={name} size="small" />
        )}
        <span>{cap(name)}</span>
        <Icon name={on ? 'check' : 'plus'} size={14} />
      </button>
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
          : 'Tryk på det, I mangler, så kommer det på indkøbslisten. Grøn = på listen.'}
      </p>
      {!edit && (
        <form
          className="search-box staple-search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            if (hits.length === 1) {
              if (!listed.has(stapleName(hits[0].line))) toggle(hits[0])
              setQ('')
            } else if (!hits.length) addFree()
          }}
        >
          <Icon name="sog" size={20} />
          <input placeholder="Søg i basisvarer" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Søg i basisvarer" enterKeyHint="search" />
          {q && (
            <button type="button" className="icon-btn small subtle" onClick={() => setQ('')} aria-label="Ryd søgning">
              <Icon name="close" size={16} />
            </button>
          )}
        </form>
      )}
      {!edit && term && (
        <div className="staple-hits">
          {hits.length > 0 ? (
            <div className="fridge-items staple-chips">{hits.map(chip)}</div>
          ) : (
            <>
              <p className="hint">Ingen basisvare hedder "{q.trim()}".</p>
              {listed.has(parseIngredientLine(q.trim()).name.toLowerCase()) ? (
                <p className="hint">Den står allerede på indkøbslisten.</p>
              ) : (
                <button className="btn secondary full" onClick={addFree}>
                  <Icon name="plus" size={18} /> Sæt {cap(parseIngredientLine(q.trim()).name)} på listen
                </button>
              )}
            </>
          )}
        </div>
      )}
      {!(term && !edit) && STAPLE_GROUPS.map((g) => {
        const inGroup = staples.filter((x) => (x.group ?? 'mad') === g.id)
        const subs = g.subs.filter((sub) => !sub.who || who.has(sub.who))
        const n = onListCount(inGroup)
        const single = g.subs.length === 1
        return (
          <details key={g.id} className="staple-group" open={g.id === 'mad'}>
            <summary>
              <StapleIcon icon={g.icon} /> {g.label}
              {n > 0 && <span className="staple-count">{n} på listen</span>}
            </summary>
            {subs.map((sub) => {
              const list = inGroup.filter((x) => (x.sub ?? 'andet') === sub.id || (single && g.id !== 'mad'))
              const gone = removed.filter((x) => x.group === g.id && x.sub === sub.id)
              if (!list.length && !edit) return null
              const body = (
                <>
                  {sub.who && <p className="hint small">Vises {whoNote[sub.who]}.</p>}
                  {edit ? <ul className="staple-list">{list.map(row)}</ul> : <div className="fridge-items staple-chips">{list.map(chip)}</div>}
                  {edit && gone.length > 0 && (
                    <div className="chip-row staple-removed">
                      {gone.map((x) => (
                        <button key={x.line} className="chip small" onClick={() => restore(x)}>
                          <Icon name="plus" size={12} /> {cap(parseIngredientLine(x.line).name)}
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
                    <StapleIcon icon={sub.icon} /> {sub.label}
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

function StapleIcon({ icon }: { icon: string }) {
  return <img className="staple-icon" src={`${import.meta.env.BASE_URL}${icon}.webp`} alt="" aria-hidden="true" />
}
