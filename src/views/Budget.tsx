import { useMemo, useState } from 'react'
import { useData, useRecipes, updateSettings } from '../store'
import { prefsOf, summarizeWeek } from '../lib/planner'
import { formatKr } from '../lib/prices'
import { startOfWeek, toKey, weekDays, weekNumber } from '../lib/dates'
import { weeklySpend } from '../receipts/learned'
import { TopBanner } from '../components/TopBanner'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { WalletSettings } from '../components/WalletCard'
import { isNativeApp } from '../lib/walletNative'
import { BudgetHistory, ReceiptsPanel } from '../components/ReceiptsPanel'
import type { Receipt } from '../types'

const noReceipts: Receipt[] = []

/** Budget-fanen: ugens budget mod plan og forbrug, kvitteringer og prisudvikling */
export function Budget() {
  const [mode, setMode] = useState<'overblik' | 'historik'>('overblik')
  const [settings, setSettings] = useState(false)
  return (
    <section className="view">
      <TopBanner
        image="budget"
        eyebrow="Økonomi"
        title="Budget"
        subtitle="Forbrug og historik"
        actions={
          // Indstillingerne handler kun om Wallet, som kun findes i Android-appen
          isNativeApp() ? (
            <button className="banner-btn primary" onClick={() => setSettings(true)} aria-label="Indstillinger for budget">
              <Icon name="settings" />
            </button>
          ) : undefined
        }
      />
      {settings && (
        <Sheet title="Indstillinger for budget" onClose={() => setSettings(false)}>
          <WalletSettings />
        </Sheet>
      )}
      <div className="segmented">
        <button className={mode === 'overblik' ? 'on' : ''} onClick={() => setMode('overblik')}>
          Overblik
        </button>
        <button className={mode === 'historik' ? 'on' : ''} onClick={() => setMode('historik')}>
          Historik
        </button>
      </div>
      {mode === 'historik' ? (
        <BudgetHistory />
      ) : (
        <>
          <WeekBudget />
        </>
      )}
    </section>
  )
}

function WeekBudget() {
  const recipes = useRecipes()
  const plan = useData((d) => d.plan)
  const planPrefs = useData((d) => d.settings.planPrefs)
  const defaultServings = useData((d) => d.settings.defaultServings)
  const receipts = useData((d) => d.receipts) ?? noReceipts
  const [today] = useState(() => new Date())
  const monday = startOfWeek(today)
  const keys = useMemo(() => weekDays(monday).map(toKey), [monday])
  const prefs = prefsOf(planPrefs)
  const budget = prefs.weeklyBudget
  const summary = useMemo(() => summarizeWeek(recipes, plan, keys, defaultServings), [recipes, plan, keys, defaultServings])
  const spent = receipts.filter((r) => keys.includes(r.date)).reduce((s, r) => s + r.total, 0)
  const avg = weeklySpend(receipts, toKey(today))
  const left = budget - Math.max(spent, summary.cost)

  const setBudget = (v: number) => updateSettings({ planPrefs: { ...planPrefs, weeklyBudget: Math.max(0, v) } })
  const bar = (value: number, cls = '') =>
    budget > 0 && (
      <div className={`budget-bar${value > budget ? ' over' : ''}${cls}`}>
        <span style={{ width: `${Math.min(100, (value / budget) * 100)}%` }} />
      </div>
    )

  return (
    <div className="panel budget-card">
      <div className="field-row">
        <h3>Uge {weekNumber(monday)}</h3>
        {budget > 0 && (
          <span className={`status-pill${left < 0 ? ' error' : ''}`}>{left < 0 ? `${formatKr(-left)} over` : `${formatKr(left)} tilbage`}</span>
        )}
      </div>

      <div className="field-row">
        <span>Budget pr. uge</span>
        <div className="stepper">
          <button onClick={() => setBudget(budget - 50)} aria-label="Mindre budget">
            −
          </button>
          <span>{budget ? formatKr(budget) : 'Intet'}</span>
          <button onClick={() => setBudget(budget + 50)} aria-label="Større budget">
            +
          </button>
        </div>
      </div>

      <div className="budget-line">
        <div className="field-row">
          <span>Madplanen koster ca.</span>
          <strong className="num">{formatKr(summary.cost)}</strong>
        </div>
        {bar(summary.cost)}
        {summary.saved > 1 && <span className="hint">Tilbud sparer jer ca. {formatKr(summary.saved)} i ugens plan.</span>}
      </div>

      <div className="budget-line">
        <div className="field-row">
          <span>Brugt ifølge kvitteringer</span>
          <strong className="num">{formatKr(spent)}</strong>
        </div>
        {bar(spent, ' spent')}
        <span className="hint">
          {receipts.length ? `Snit de sidste 4 uger: ${formatKr(avg)} pr. uge.` : 'Gem kvitteringen efter indkøb, så ser I, hvad I faktisk bruger.'}
        </span>
      </div>
      <ReceiptsPanel compact />
    </div>
  )
}
