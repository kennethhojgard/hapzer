import { useState } from 'react'
import type { FreezerItem } from '../types'
import { useData, setFreezer } from '../store'
import { freezerTerm } from '../lib/fridge'
import { Icon } from './Icon'
import { IngredientIcon } from './IngredientIcon'
import { cap } from '../lib/ingredients'

// Det, de fleste har i fryseren
const QUICK = ['hakket oksekød', 'kyllingebryst', 'kyllingelår', 'laks', 'torsk', 'ærter', 'spinat', 'majs', 'rugbrød', 'boller', 'blåbær', 'hindbær']

const NONE: FreezerItem[] = []
const today = () => new Date().toLocaleDateString('sv-SE')
const daysSince = (iso: string) => Math.max(0, Math.round((Date.parse(today()) - Date.parse(iso)) / 86_400_000))
const age = (days: number) =>
  days === 0 ? 'i dag' : days < 14 ? `${days} ${days === 1 ? 'dag' : 'dage'}` : days < 60 ? `${Math.round(days / 7)} uger` : `${Math.round(days / 30)} mdr.`

/**
 * Fryseren er et venteværelse: det der ligger der, har sin egen fane i "Derhjemme" (under Indkøb), ældst først,
 * så det bliver brugt, før det bliver glemt. Deles med hele husstanden.
 */
export function FreezerCard({ onSearch }: { onSearch: (term: string) => void }) {
  const items = useData((d) => d.settings.freezer ?? NONE)
  const [text, setText] = useState('')
  const sorted = [...items].sort((a, b) => a.added.localeCompare(b.added))

  const add = () => {
    const lines = text.split(/[,\n]+/).map((l) => l.trim()).filter(Boolean)
    if (lines.length) setFreezer([...items, ...lines.map((line): FreezerItem => ({ line, added: today() }))])
    setText('')
  }
  const addWord = (w: string) => setFreezer([...items, { line: cap(w), added: today() }])
  const have = new Set(items.map((it) => freezerTerm(it.line) || it.line.toLowerCase()))
  const suggestions = QUICK.filter((w) => !have.has(w)).slice(0, items.length ? 6 : 12)
  const remove = (it: FreezerItem) => setFreezer(items.filter((x) => x !== it))

  return (
    <div className="panel freezer-panel">
      <h3>
        <span aria-hidden="true">❄️</span> I fryseren{items.length ? ` (${items.length})` : ''}
      </h3>
      {sorted.length > 0 ? (
        <ul className="freezer-list">
          {sorted.map((it) => {
            const d = daysSince(it.added)
            const term = freezerTerm(it.line)
            return (
              <li key={`${it.line}|${it.added}`}>
                <span className="freezer-name">{it.line}</span>
                <span className={`freezer-age${d >= 90 ? ' old' : ''}`}>{age(d)}</span>
                <button className="icon-btn small subtle" onClick={() => onSearch(term)} aria-label={`Find retter med ${term}`}>
                  <Icon name="sog" size={16} />
                </button>
                <button className="icon-btn small subtle" onClick={() => remove(it)} aria-label={`${it.line} er brugt`}>
                  <Icon name="close" size={16} />
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="hint">Skriv det, I lægger i fryseren, så står det her, til det er brugt.</p>
      )}
      <form
        className="add-row"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input className="input" placeholder="Fx 500 g hakket oksekød" value={text} onChange={(e) => setText(e.target.value)} aria-label="Læg noget i fryseren" />
        <button className="btn primary icon-only" aria-label="Læg i fryseren">
          <Icon name="plus" />
        </button>
      </form>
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
          </div>
        </>
      )}
      {sorted.length > 0 && <p className="hint">Tryk på luppen for at finde retter med det. Tryk × når det er brugt. Det ældste står øverst.</p>}
    </div>
  )
}
