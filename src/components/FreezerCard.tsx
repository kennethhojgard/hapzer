import { useState } from 'react'
import type { FreezerItem } from '../types'
import { useData, setFreezer, addShoppingItem } from '../store'
import { freezerTerm } from '../lib/fridge'
import { shelfLife } from '../lib/shelfLife'
import { Icon } from './Icon'
import { IngredientIcon } from './IngredientIcon'
import { cap, guessAisle } from '../lib/ingredients'
import { StapleStock, askToBuy, useListedStaples } from './StapleStock'
import { askConfirm } from './Dialog'

// Det, de fleste har i fryseren
const QUICK = ['hakket oksekød', 'hakket svinekød', 'kyllingebryst', 'kyllingelår', 'hel kylling', 'flæskesteg', 'svinemørbrad', 'oksebov', 'lammekølle', 'medister', 'frikadeller', 'pølser', 'laks', 'torsk', 'rejer', 'ærter', 'spinat', 'majs', 'rugbrød', 'boller', 'blåbær', 'hindbær']

const NONE: FreezerItem[] = []
const today = () => new Date().toLocaleDateString('sv-SE')
const daysSince = (iso: string) => Math.max(0, Math.round((Date.parse(today()) - Date.parse(iso)) / 86_400_000))
const age = (days: number) =>
  days === 0 ? 'i dag' : days < 14 ? `${days} ${days === 1 ? 'dag' : 'dage'}` : days < 60 ? `${Math.round(days / 7)} uger` : `${Math.round(days / 30)} mdr.`

/**
 * Fryseren er et venteværelse: det der ligger der, har sin egen fane i "Derhjemme" (under Indkøb), ældst først,
 * så det bliver brugt, før det bliver glemt. Deles med hele husstanden.
 */
export function FreezerCard() {
  const items = useData((d) => d.settings.freezer ?? NONE)
  const [text, setText] = useState('')
  const sorted = [...items].sort((a, b) => a.added.localeCompare(b.added))

  // Varer, der ikke tåler frost (frost = 0 i holdbarheden), giver en lille advarsel først
  const okToFreeze = async (lines: string[]) => {
    const bad = lines.map((l) => ({ l, s: shelfLife(freezerTerm(l) || l) })).filter((x) => x.s?.frost === 0)
    if (!bad.length) return true
    const names = bad.map((x) => (freezerTerm(x.l) || x.l).toLowerCase())
    const what = `${cap(names.join(', ').replace(/, ([^,]*)$/, ' og $1'))} egner sig ikke til fryseren.`
    const tip = bad.length === 1 && bad[0].s?.tip ? ` ${bad[0].s.tip}` : ''
    return askConfirm(`${what}${tip}`, { ok: 'Frys alligevel', cancel: 'Fortryd', danger: false })
  }
  const add = async () => {
    const lines = text.split(/[,\n]+/).map((l) => l.trim()).filter(Boolean)
    if (!lines.length || !(await okToFreeze(lines))) return
    setFreezer([...items, ...lines.map((line): FreezerItem => ({ line, added: today() }))])
    setText('')
  }
  const addWord = (w: string) => setFreezer([...items, { line: cap(w), added: today() }])
  const have = new Set(items.flatMap((it) => [freezerTerm(it.line), it.line.toLowerCase()].filter(Boolean)))
  const [all, setAll] = useState(false)
  const missing = QUICK.filter((w) => !have.has(w))
  const suggestions = all ? missing : missing.slice(0, items.length ? 6 : 12)
  const listed = useListedStaples()
  // Brugt = væk fra fryseren. Spørg, om der skal købes nyt
  const remove = (it: FreezerItem) => {
    setFreezer(items.filter((x) => x !== it))
    const n = freezerTerm(it.line) || it.line.toLowerCase()
    if (!listed.has(n)) void askToBuy(n, () => addShoppingItem({ name: n, aisle: guessAisle(n) }))
  }

  return (
    <div className="panel freezer-panel">
      <h3>
        <span aria-hidden="true">❄️</span> I fryseren{items.length ? ` (${items.length})` : ''}
      </h3>
      <form
        className="add-row"
        onSubmit={(e) => {
          e.preventDefault()
          void add()
        }}
      >
        <input className="input" placeholder="Fx 500 g hakket oksekød" value={text} onChange={(e) => setText(e.target.value)} aria-label="Læg noget i fryseren" />
        <button className="btn primary icon-only" aria-label="Læg i fryseren">
          <Icon name="plus" />
        </button>
      </form>
      {sorted.length > 0 ? (
        <div className="fridge-items">
          {sorted.map((it) => {
            const d = daysSince(it.added)
            // Holdbarhed på frost for varen. Ukendt: 3 måneder
            const frost = shelfLife(freezerTerm(it.line) || it.line)?.frost ?? 0
            const max = (frost > 0 ? frost : 3) * 30
            return (
              <button key={`${it.line}|${it.added}`} className="fridge-item" onClick={() => remove(it)} aria-label={`${it.line} er brugt`}>
                <IngredientIcon name={freezerTerm(it.line) || it.line} size="small" />
                <span>
                  {it.line}{' '}
                  <small className={`freezer-age${d >= max ? ' old' : ''}`}>
                    {age(d)}
                    {d >= max ? ', brug snart' : ''}
                  </small>
                </span>
                <Icon name="close" size={14} />
              </button>
            )
          })}
        </div>
      ) : (
        <p className="hint">Skriv det, I lægger i fryseren, så står det her, til det er brugt.</p>
      )}
      <StapleStock place="frys" skip={[...have]} />
      {suggestions.length > 0 && (
        <>
          <p className="fridge-sub">{items.length ? 'Har I også' : 'Hurtigt valg'}</p>
          <div className="fridge-items">
            {suggestions.map((w) => (
              <button key={w} className="fridge-item add" onClick={() => addWord(w)} aria-label={`Læg ${w} i fryseren`}>
                <IngredientIcon name={w} size="small" />
                <span>{cap(w)}</span>
                <Icon name="plus" size={14} />
              </button>
            ))}
            {missing.length > suggestions.length && (
              <button className="text-btn" onClick={() => setAll(true)}>
                Vis flere ({missing.length - suggestions.length})
              </button>
            )}
          </div>
        </>
      )}
      {sorted.length > 0 && <p className="hint">Det ældste står først. Tryk på en vare, når den er brugt.</p>}
    </div>
  )
}
