import { useMemo, useState } from 'react'
import { askConfirm } from './Dialog'
import { deleteReceipt, useData } from '../store'
import { useSync } from '../sync/sync'
import { inflation, monthlySpend, observations, weeklySpend } from '../receipts/learned'
import { formatKr } from '../lib/prices'
import { prefsOf } from '../lib/planner'
import { fromKey, shortDate, toKey } from '../lib/dates'
import { ReceiptSheet } from './ReceiptSheet'
import type { Receipt } from '../types'
import { sortReceipts } from '../sync/entries'
import './shopping-extras.css'

const monthShort = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']
const pct = (x: number) => `${x > 0 ? '+' : ''}${(x * 100).toLocaleString('da-DK', { maximumFractionDigits: 1 })} %`
const perLabel = { kg: 'kg', l: 'l', stk: 'stk', pak: 'pk' } as const
const empty: Receipt[] = []

/** Forbrug og prisudvikling ud fra kvitteringerne */
export function ReceiptsPanel() {
  const raw = useData((d) => d.receipts) ?? empty
  const receipts = useMemo(() => sortReceipts(raw), [raw])
  const budget = prefsOf(useData((d) => d.settings.planPrefs)).weeklyBudget
  const blocked = useSync().receiptsBlocked
  const [adding, setAdding] = useState<null | 'scan' | 'manual'>(null)
  const [showAll, setShowAll] = useState(false)
  const today = toKey(new Date())

  const stats = useMemo(() => {
    const obs = observations(receipts)
    return { months: monthlySpend(receipts), weekly: weeklySpend(receipts, today), infl: inflation(obs, today) }
  }, [receipts, today])
  const maxMonth = Math.max(1, ...stats.months.map((m) => m.total))
  const shown = showAll ? receipts : receipts.slice(0, 5)

  return (
    <div className="panel">
      <h3>Forbrug og priser</h3>
      <p className="subtle">
        Gem kvitteringen efter indkøb. Så regner madplanen med jeres egne priser, og I kan følge prisudviklingen.
      </p>
      <div className="action-row">
        <button className="btn primary" onClick={() => setAdding('scan')}>
          Scan kvittering
        </button>
        <button className="btn secondary" onClick={() => setAdding('manual')}>
          Indtast forbrug
        </button>
      </div>
      {blocked && (
        <p className="status-msg error-msg">Kvitteringerne er kun gemt på denne telefon, indtil 004_kvitteringer.sql er kørt i Supabase.</p>
      )}

      {receipts.length > 0 && (
        <>
          <div className="spend-bars" aria-label="Forbrug pr. måned">
            {stats.months.map((m) => (
              <div key={m.month} title={`${formatKr(m.total)}`}>
                <span>{m.total ? Math.round(m.total).toLocaleString('da-DK') : ''}</span>
                <i style={{ height: `${(m.total / maxMonth) * 70}%` }} />
                <span>{monthShort[Number(m.month.slice(5)) - 1]}</span>
              </div>
            ))}
          </div>
          <div className="field-row">
            <span>Snit pr. uge (4 uger)</span>
            <strong>
              {formatKr(stats.weekly)}
              {budget > 0 && <span className="subtle"> · budget {formatKr(budget)}</span>}
            </strong>
          </div>
          {stats.infl.change != null && stats.infl.since && (
            <div className="field-row">
              <span>Prisudvikling siden {shortDate(fromKey(stats.infl.since))}</span>
              <strong className={stats.infl.change > 0 ? 'up' : 'down'}>{pct(stats.infl.change)}</strong>
            </div>
          )}
          {stats.infl.vsStandard != null && (
            <p className="subtle small">
              {stats.infl.known} varer har jeres egen pris. I betaler {pct(stats.infl.vsStandard)} i forhold til Hapzers standardpriser.
            </p>
          )}
          {stats.infl.items.length > 0 && (
            <ul className="price-list">
              {stats.infl.items.slice(0, 5).map((i) => (
                <li key={`${i.key}|${i.per}`}>
                  <span>
                    {i.key} <span className="subtle">{Math.round(i.last).toLocaleString('da-DK')} kr./{perLabel[i.per]}</span>
                  </span>
                  <span className={i.change > 0.005 ? 'up' : i.change < -0.005 ? 'down' : ''}>{pct(i.change)}</span>
                </li>
              ))}
            </ul>
          )}

          <h4 className="small-heading">Kvitteringer</h4>
          <ul className="receipt-history">
            {shown.map((r) => (
              <li key={r.id}>
                <span>
                  {shortDate(fromKey(r.date))}
                  {r.store ? ` · ${r.store}` : ''}
                  <span className="subtle"> {r.items.length ? `${r.items.length} varer` : 'kun beløb'}</span>
                </span>
                <span className="field-row">
                  <strong>{formatKr(r.total)}</strong>
                  <button className="text-btn danger" onClick={() => void askConfirm('Slet kvitteringen?').then((ok): unknown => ok && deleteReceipt(r.id))}>
                    Slet
                  </button>
                </span>
              </li>
            ))}
          </ul>
          {receipts.length > 5 && (
            <button className="text-btn" onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Vis færre' : `Vis alle ${receipts.length}`}
            </button>
          )}
        </>
      )}
      {adding && <ReceiptSheet startManual={adding === 'manual'} onClose={() => setAdding(null)} />}
    </div>
  )
}
