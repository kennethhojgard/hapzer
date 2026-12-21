import { useState } from 'react'
import type { FreezerItem } from '../types'
import { useData, setFreezer } from '../store'
import { parseIngredientLine, shopName } from '../lib/ingredients'
import { Icon } from './Icon'

const NONE: FreezerItem[] = []
const today = () => new Date().toLocaleDateString('sv-SE')
const daysSince = (iso: string) => Math.max(0, Math.round((Date.parse(today()) - Date.parse(iso)) / 86_400_000))
const age = (days: number) =>
  days === 0 ? 'i dag' : days < 14 ? `${days} ${days === 1 ? 'dag' : 'dage'}` : days < 60 ? `${Math.round(days / 7)} uger` : `${Math.round(days / 30)} mdr.`
/** Navnet man søger på: "500 g hakket oksekød" → "hakket oksekød" */
export const freezerTerm = (line: string) => shopName(parseIngredientLine(line).name).name.toLowerCase()

/**
 * Fryseren er et venteværelse: det der ligger der, står altid øverst i "På køl", ældst først,
 * så det bliver brugt, før det bliver glemt. Deles med hele husstanden.
 */
export function FreezerCard({ onSearch, searching }: { onSearch: (term: string) => void; searching: string[] }) {
  const items = useData((d) => d.settings.freezer ?? NONE)
  const [text, setText] = useState('')
  const sorted = [...items].sort((a, b) => a.added.localeCompare(b.added))

  const add = () => {
    const lines = text.split(/[,\n]+/).map((l) => l.trim()).filter(Boolean)
    if (lines.length) setFreezer([...items, ...lines.map((line): FreezerItem => ({ line, added: today() }))])
    setText('')
  }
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
            const on = searching.includes(term)
            return (
              <li key={`${it.line}|${it.added}`}>
                <span className="freezer-name">{it.line}</span>
                <span className={`freezer-age${d >= 90 ? ' old' : ''}`}>{age(d)}</span>
                <button className={`icon-btn small subtle${on ? ' on' : ''}`} onClick={() => onSearch(term)} disabled={on} aria-label={`Find retter med ${term}`}>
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
      {sorted.length > 0 && <p className="hint">Tryk på luppen for at finde retter med det. Tryk × når det er brugt. Det ældste står øverst.</p>}
    </div>
  )
}
