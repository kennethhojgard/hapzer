import { useState } from 'react'
import { displayName, leaveHousehold, setLocalOnly, signOut, syncLabel, useSync } from '../sync/sync'

export function HouseholdPanel() {
  const st = useSync()
  const [copied, setCopied] = useState(false)

  if (st.phase === 'disabled') return null

  if (st.phase !== 'ready' || !st.household) {
    return (
      <div className="panel">
        <h3>Fælles husstand</h3>
        <p className="subtle">Lige nu gemmes alt kun på denne telefon. Log ind, så hele husstanden ser samme madplan og indkøbsliste.</p>
        <button className="btn primary" onClick={() => setLocalOnly(false)}>
          Log ind og del
        </button>
      </div>
    )
  }

  const code = st.household.invite_code
  const share = async () => {
    const text = `Deltag i vores madplan i Hapzer: ${location.origin}${location.pathname}\nKode: ${code}`
    try {
      if (navigator.share) await navigator.share({ title: 'Hapzer', text })
      else {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {
      /* brugeren lukkede delingen */
    }
  }

  const me = st.session?.user.id
  return (
    <div className="panel">
      <div className="field-row">
        <h3>Fælles husstand</h3>
        <span className={`status-pill ${st.sync}`}>{syncLabel(st.sync)}</span>
      </div>

      <div className="invite">
        <div>
          <span className="hint">Invitationskode</span>
          <strong className="invite-code">{code}</strong>
        </div>
        <button className="btn secondary" onClick={share}>
          {copied ? 'Kopieret' : 'Del kode'}
        </button>
      </div>

      <ul className="member-list">
        {st.members.map((m) => (
          <li key={m.user_id}>
            <span className="avatar" aria-hidden="true">{(m.display_name ?? '?').slice(0, 1).toUpperCase()}</span>
            <span>{m.display_name ?? 'Ukendt'}</span>
            {m.user_id === me && <span className="chip small">Dig</span>}
          </li>
        ))}
      </ul>

      {st.sync === 'error' && st.lastError && <p className="status-msg error-msg">Kunne ikke gemme i skyen: {st.lastError}</p>}

      <p className="subtle">Logget ind som {displayName(st.session)} ({st.session?.user.email}).</p>
      <div className="action-row">
        <button className="btn ghost" onClick={() => void signOut()}>
          Log ud
        </button>
        <button
          className="btn ghost danger"
          onClick={() =>
            confirm('Forlad husstanden? Du kan deltage igen med koden. Data bliver liggende hos de andre.') &&
            leaveHousehold().catch((e: Error) => alert(e.message))
          }
        >
          Forlad husstand
        </button>
      </div>
    </div>
  )
}
