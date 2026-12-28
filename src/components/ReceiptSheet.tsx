import { DateField } from './Pickers'
import { useMemo, useRef, useState } from 'react'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { clearChecked, saveReceipt, useData } from '../store'
import { parseReceipt, sumItems } from '../receipts/parse'
import { matchPriceKey } from '../receipts/match'
import { readReceiptImage } from '../receipts/ocr'
import { chains } from '../offers/chains'
import { toKey } from '../lib/dates'
import { formatKr } from '../lib/prices'
import type { ReceiptItem } from '../types'
import './shopping-extras.css'

type Step = 'choose' | 'reading' | 'edit'

interface Line {
  id: number
  text: string
  price: string
  qty?: number
  unit?: ReceiptItem['unit']
}

let nextId = 1
const toLine = (i: ReceiptItem): Line => ({ id: nextId++, text: i.text, price: i.price.toFixed(2).replace('.', ','), qty: i.qty, unit: i.unit })
const num = (s: string) => {
  const n = Number(s.replace(/\s/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

/** Efter indkøb: scan kvitteringen (OCR i browseren) eller indtast forbruget selv */
export function ReceiptSheet({ onClose, startManual = false, startDate, onSaved }: { onClose: () => void; startManual?: boolean; startDate?: string; onSaved?: () => void }) {
  const [step, setStep] = useState<Step>(startManual ? 'edit' : 'choose')
  const [progress, setProgress] = useState({ label: '', progress: 0 })
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [rawText, setRawText] = useState('')
  const [showRaw, setShowRaw] = useState(false)
  const [source, setSource] = useState<'scan' | 'manual'>(startManual ? 'manual' : 'scan')
  const [date, setDate] = useState(startDate ?? toKey(new Date()))
  const [store, setStore] = useState('')
  const [lines, setLines] = useState<Line[]>([])
  const [total, setTotal] = useState('')
  const checkedCount = useData((d) => d.shopping.filter((i) => i.checked).length)
  const [clearList, setClearList] = useState(true)
  const fileRef = useRef<HTMLInputElement>(null)

  const items: ReceiptItem[] = useMemo(
    () =>
      lines
        .filter((l) => l.text.trim() && num(l.price) > 0)
        .map((l) => {
          const key = matchPriceKey(l.text)
          return { text: l.text.trim(), price: num(l.price), ...(l.qty ? { qty: l.qty, unit: l.unit } : {}), ...(key ? { key } : {}) }
        }),
    [lines],
  )
  const itemsSum = sumItems(items)
  const totalNum = total.trim() ? num(total) : itemsSum
  const mismatch = items.length > 0 && total.trim() !== '' && Math.abs(totalNum - itemsSum) > 1

  const read = async (file: File) => {
    setError(null)
    setPreview(URL.createObjectURL(file))
    setStep('reading')
    try {
      const text = await readReceiptImage(file, setProgress)
      setRawText(text)
      const p = parseReceipt(text)
      setLines(p.items.map(toLine))
      if (p.date && p.date <= toKey(new Date())) setDate(p.date)
      if (p.store) setStore(p.store)
      setTotal(p.total != null ? p.total.toFixed(2).replace('.', ',') : '')
      setSource('scan')
      setStep('edit')
      if (!p.items.length) setError('Jeg kunne ikke finde varelinjer. Tag evt. et skarpere billede tæt på, eller skriv dem selv herunder.')
    } catch (e) {
      setError(`Kvitteringen kunne ikke læses: ${(e as Error).message}. Tjek forbindelsen første gang (ordbogen skal hentes), eller indtast selv.`)
      setStep('choose')
    }
  }

  const update = (id: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)))

  const save = () => {
    if (!(totalNum > 0)) {
      setError('Skriv hvad I betalte i alt, eller tilføj varelinjer.')
      return
    }
    saveReceipt({ date, store: store.trim() || undefined, total: Math.round(totalNum * 100) / 100, items, source })
    if (clearList && checkedCount) clearChecked()
    onSaved?.()
    onClose()
  }

  return (
    <Sheet title="Efter indkøb" onClose={onClose}>
      {step === 'choose' && (
        <>
          <p className="subtle">
            Tag et billede af kvitteringen. Teksten læses på telefonen, og priserne bruges til at regne madplanens pris ud og følge
            prisudviklingen.
          </p>
          <button className="btn primary full" onClick={() => fileRef.current?.click()}>
            <Icon name="sparkle" size={18} /> Tag billede af kvitteringen
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) void read(f)
            }}
          />
          <button
            className="btn secondary full"
            onClick={() => {
              setSource('manual')
              setStep('edit')
            }}
          >
            <Icon name="edit" size={18} /> Indtast selv
          </button>
          {error && <p className="status-msg error-msg">{error}</p>}
        </>
      )}

      {step === 'reading' && (
        <>
          {preview && <img className="receipt-preview" src={preview} alt="Kvitteringen" />}
          <p className="subtle">{progress.label || 'Læser kvitteringen…'}</p>
          <div className="progress-line" aria-hidden="true">
            <span style={{ width: `${Math.round(progress.progress * 100)}%` }} />
          </div>
          <p className="subtle small">Første gang tager det lidt længere, fordi den danske ordbog skal hentes.</p>
        </>
      )}

      {step === 'edit' && (
        <>
          {error && <p className="status-msg error-msg">{error}</p>}
          <div className="field-row">
            <label className="grow">
              Dato
              <DateField value={date} max={toKey(new Date())} onChange={(v) => setDate(v)} />
            </label>
            <label className="grow">
              Butik
              <input className="input" list="receipt-stores" value={store} placeholder="Fx Netto" onChange={(e) => setStore(e.target.value)} />
              <datalist id="receipt-stores">
                {chains.map((c) => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </label>
          </div>

          <h4 className="small-heading">Varer {source === 'manual' && <span className="subtle">(valgfrit)</span>}</h4>
          <div className="receipt-lines">
            {lines.map((l) => {
              const key = l.text.trim() ? matchPriceKey(l.text) : undefined
              return (
                <div key={l.id} className="receipt-line">
                  <input className="input" value={l.text} placeholder="Vare" aria-label="Vare" onChange={(e) => update(l.id, { text: e.target.value })} />
                  <input
                    className="input"
                    inputMode="decimal"
                    value={l.price}
                    placeholder="kr."
                    aria-label="Pris"
                    onChange={(e) => update(l.id, { price: e.target.value })}
                  />
                  <button className="icon-btn small subtle" aria-label={`Fjern ${l.text}`} onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))}>
                    <Icon name="close" size={16} />
                  </button>
                  {l.text.trim() && (
                    <span className="match">
                      {key ? `Pris for ${key}${l.unit === 'kg' && l.qty ? ` (${l.qty.toLocaleString('da-DK')} kg)` : ''}` : 'Ikke genkendt, tæller kun med i forbruget'}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
          <button className="btn ghost" onClick={() => setLines((ls) => [...ls, { id: nextId++, text: '', price: '' }])}>
            <Icon name="plus" size={18} /> Tilføj vare
          </button>

          {items.length > 0 && (
            <div className={`receipt-sum${mismatch ? ' warn' : ''}`}>
              <span>Varerne giver</span>
              <span>{formatKr(itemsSum)}</span>
            </div>
          )}
          <label>
            Betalt i alt (kr.)
            <input className="input" inputMode="decimal" value={total} placeholder={itemsSum ? itemsSum.toFixed(2).replace('.', ',') : 'Fx 450'} onChange={(e) => setTotal(e.target.value)} />
          </label>
          {mismatch && <p className="subtle small">Varerne og totalen passer ikke helt. Ret en linje, hvis den er læst forkert, eller gem alligevel.</p>}

          {checkedCount > 0 && (
            <label className="check-row">
              <input type="checkbox" checked={clearList} onChange={(e) => setClearList(e.target.checked)} />
              Fjern de {checkedCount} afkrydsede varer fra indkøbslisten
            </label>
          )}

          <button className="btn primary full" onClick={save}>
            <Icon name="check" size={18} /> Gem
          </button>

          {rawText && (
            <>
              <button className="text-btn" onClick={() => setShowRaw(!showRaw)}>
                {showRaw ? 'Skjul den læste tekst' : 'Vis den læste tekst'}
              </button>
              {showRaw && <pre className="subtle small receipt-raw">{rawText}</pre>}
            </>
          )}
        </>
      )}
    </Sheet>
  )
}
