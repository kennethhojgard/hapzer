import { useMemo, useState } from 'react'
import { askConfirm } from './Dialog'
import { deleteReceipt, useData, useRecipes } from '../store'
import { useSync } from '../sync/sync'
import { inflation, monthlySpend, observations, weeklySpend } from '../receipts/learned'
import { formatKr } from '../lib/prices'
import { prefsOf, summarizeWeek } from '../lib/planner'
import { addDays, fromKey, shortDate, startOfWeek, toKey, weekDays, weekNumber } from '../lib/dates'
import { ReceiptSheet } from './ReceiptSheet'
import { WalletWaiting } from './WalletCard'
import type { Receipt } from '../types'
import { sortReceipts } from '../sync/entries'
import './shopping-extras.css'

const monthShort = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec']
const pct = (x: number) => `${x > 0 ? '+' : ''}${(x * 100).toLocaleString('da-DK', { maximumFractionDigits: 1 })} %`
const perLabel = { kg: 'kg', l: 'l', stk: 'stk', pak: 'pk' } as const
const empty: Receipt[] = []

/** Gem en kvittering eller et beløb efter indkøb. Historikken står under Budget → Historik */
export function ReceiptsPanel({ compact }: { compact?: boolean } = {}) {
  const blocked = useSync().receiptsBlocked
  const [adding, setAdding] = useState<null | 'scan' | 'manual'>(null)
  const buttons = (
    <div className="action-row">
      <button className="btn primary" onClick={() => setAdding('scan')}>
        Scan kvittering
      </button>
      <button className="btn secondary" onClick={() => setAdding('manual')}>
        Indtast forbrug
      </button>
    </div>
  )
  const rest = (
    <>
      {blocked && (
        <p className="status-msg error-msg">Kvitteringerne er kun gemt på denne telefon, indtil 004_kvitteringer.sql er kørt i Supabase.</p>
      )}
      {adding && <ReceiptSheet startManual={adding === 'manual'} onClose={() => setAdding(null)} />}
      <WalletWaiting />
    </>
  )
  // Kompakt: kun knapperne, inde i ugens budgetkort, så Overblik fylder én skærm (Kenneth 27/12)
  if (compact)
    return (
      <>
        {buttons}
        {rest}
      </>
    )
  return (
    <div className="panel">
      <h3>Kvitteringer</h3>
      <p className="subtle">
        Gem kvitteringen efter indkøb. Så regner madplanen med jeres egne priser, og I kan følge forbrug og priser under Historik.
      </p>
      {buttons}
      {rest}
    </div>
  )
}

/** Historik: forbrug uge for uge og pr. måned, prisudvikling og alle kvitteringer */
export function BudgetHistory() {
  const raw = useData((d) => d.receipts) ?? empty
  const receipts = useMemo(() => sortReceipts(raw), [raw])
  const planPrefs = useData((d) => d.settings.planPrefs)
  const budget = prefsOf(planPrefs).weeklyBudget
  const recipes = useRecipes()
  const plan = useData((d) => d.plan)
  const defaultServings = useData((d) => d.settings.defaultServings)
  const [showAll, setShowAll] = useState(false)
  const today = toKey(new Date())

  const stats = useMemo(() => {
    const obs = observations(receipts)
    return { months: monthlySpend(receipts), weekly: weeklySpend(receipts, today), infl: inflation(obs, today) }
  }, [receipts, today])

  // De sidste 12 uger, nyeste først. Uger uden madplan og kvitteringer springes over
  const weeks = useMemo(() => {
    const monday = startOfWeek(new Date())
    const out: { monday: Date; plan: number; meals: number; spent: number }[] = []
    for (let i = 0; i < 12; i++) {
      const m = addDays(monday, -7 * i)
      const keys = weekDays(m).map(toKey)
      const sum = summarizeWeek(recipes, plan, keys, defaultServings)
      const spent = receipts.filter((r) => keys.includes(r.date)).reduce((t, r) => t + r.total, 0)
      if (sum.meals || spent) out.push({ monday: m, plan: sum.cost, meals: sum.meals, spent })
    }
    return out
  }, [recipes, plan, defaultServings, receipts])

  const maxMonth = Math.max(1, ...stats.months.map((m) => m.total))
  const maxWeek = Math.max(1, budget, ...weeks.map((w) => Math.max(w.plan, w.spent)))
  const shown = showAll ? receipts : receipts.slice(0, 5)

  return (
    <>
      <div className="panel">
        <h3>Uge for uge</h3>
        {weeks.length === 0 ? (
          <p className="subtle">Her kommer jeres uger, når der har været en madplan eller en kvittering.</p>
        ) : (
          <ul className="week-history">
            {weeks.map((w) => {
              const used = w.spent || w.plan
              const diff = budget > 0 ? budget - used : null
              return (
                <li key={toKey(w.monday)}>
                  <div className="field-row">
                    <span>
                      <strong>Uge {weekNumber(w.monday)}</strong>{' '}
                      <span className="subtle">
                        {shortDate(w.monday)} – {shortDate(addDays(w.monday, 6))}
                      </span>
                    </span>
                    {diff != null && (
                      <span className={`status-pill${diff < 0 ? ' error' : ''}`}>{diff < 0 ? `${formatKr(-diff)} over` : `${formatKr(diff)} under`}</span>
                    )}
                  </div>
                  <div className="week-history-bars">
                    <span className="lbl">Plan</span>
                    <div className="budget-bar">
                      <span style={{ width: `${(w.plan / maxWeek) * 100}%` }} />
                    </div>
                    <span className="num">{formatKr(w.plan)}</span>
                    <span className="lbl">Brugt</span>
                    <div className="budget-bar spent">
                      <span style={{ width: `${(w.spent / maxWeek) * 100}%` }} />
                    </div>
                    <span className="num">{w.spent ? formatKr(w.spent) : '–'}</span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        {budget > 0 && <p className="hint">Budget: {formatKr(budget)} pr. uge. "Brugt" er fra jeres kvitteringer, ellers bruges madplanens pris.</p>}
      </div>

      {receipts.length > 0 && (
        <div className="panel">
          <h3>Pr. måned</h3>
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
        </div>
      )}

      {(stats.infl.change != null || stats.infl.items.length > 0) && (
        <div className="panel">
          <h3>Prisudvikling</h3>
          {stats.infl.change != null && stats.infl.since && (
            <div className="field-row">
              <span>Siden {shortDate(fromKey(stats.infl.since))}</span>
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
        </div>
      )}

      {receipts.length > 0 && (
        <div className="panel">
          <h3>Kvitteringer</h3>
          <ul className="receipt-history">
            {shown.map((r) => (
              <li key={r.id}>
                <span>
                  {shortDate(fromKey(r.date))}
                  {r.store ? ` · ${r.store}` : ''}
                  <span className="subtle"> {r.items.length ? `${r.items.length} varer` : r.source === 'wallet' ? 'fra Wallet' : 'kun beløb'}</span>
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
        </div>
      )}
    </>
  )
}
