import { useState } from 'react'
import { importPlanEntries } from '../store'

/** Lægger husstandens egen madplan fra regnearket ind i kalenderen */
export function HouseholdPlanPanel() {
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const load = async () => {
    setBusy(true)
    // Hentes først når man trykker, så appen ikke bliver tungere at åbne
    const { householdPlan } = await import('../data/householdPlan')
    const entries: Record<string, string> = {}
    for (const [k, v] of Object.entries(householdPlan)) entries[k] = v.startsWith('!') ? v : `hz-v-${v}`
    const n = importPlanEntries(entries)
    setBusy(false)
    setMsg(n ? `${n} dage er lagt i kalenderen.` : 'Der var ingen tomme dage at fylde.')
  }

  return (
    <div className="panel">
      <h3>Vores madplan for 2027</h3>
      <p className="subtle">
        Jeres retter fra regnearket ligger nu i opskrifterne (mærket "vores madplan"). Her kan I også lægge hele årets plan ind i
        kalenderen. Dage I selv har valgt en ret til, bliver ikke ændret.
      </p>
      <button className="btn primary align-start" disabled={busy} onClick={load}>
        Læg vores madplan i kalenderen
      </button>
      {msg && <p className="toast-inline">{msg}</p>}
    </div>
  )
}
