import { askConfirm } from '../components/Dialog'
import { useState } from 'react'
import { createHousehold, displayName, joinHousehold, signOut, useSync } from '../sync/sync'
import { useData } from '../store'
import { Icon } from '../components/Icon'

export function HouseholdSetup() {
  const { session } = useSync()
  const localName = useData((d) => d.settings.householdName)
  const recipeCount = useData((d) => d.recipes.length)
  const [name, setName] = useState(localName)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState<'create' | 'join' | null>(null)
  const [error, setError] = useState('')

  const run = async (kind: 'create' | 'join') => {
    setError('')
    setBusy(kind)
    try {
      if (kind === 'create') await createHousehold(name.trim())
      else await joinHousehold(code)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <main className="auth">
      <div className="auth-brand">
        <p className="eyebrow">Hej {displayName(session)}</p>
        <h1>Jeres husstand</h1>
        <p>Opret en ny husstand, eller deltag i en, som en anden i familien allerede har oprettet.</p>
        <p className="subtle">
          Du er logget ind som {session?.user.email}. Har du allerede en husstand under en anden e-mail, så tryk Log ud nederst og log ind med den.
        </p>
      </div>

      <form
        className="auth-card"
        onSubmit={(e) => {
          e.preventDefault()
          void run('create')
        }}
      >
        <div className="auth-card-head">
          <span className="auth-icon"><Icon name="users" /></span>
          <div>
            <h2 className="auth-title">Opret ny husstand</h2>
            <p className="subtle">De {recipeCount} opskrifter og madplanen på denne telefon følger med.</p>
          </div>
        </div>
        <label>
          Navn
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Fx Familien Hansen" />
        </label>
        <button className="btn primary full" disabled={!!busy}>
          {busy === 'create' ? 'Opretter …' : 'Opret husstand'}
        </button>
      </form>

      <form
        className="auth-card"
        onSubmit={(e) => {
          e.preventDefault()
          void askConfirm('Når du deltager, erstattes madplan, opskrifter og indkøbsliste på denne telefon med husstandens. Fortsæt?', { danger: false }).then((ok): unknown => ok && run('join'))
        }}
      >
        <div className="auth-card-head">
          <span className="auth-icon accent"><Icon name="plus" /></span>
          <div>
            <h2 className="auth-title">Deltag med kode</h2>
            <p className="subtle">Koden står under Profil hos den, der oprettede husstanden.</p>
          </div>
        </div>
        <input
          className="input code-input"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="ABC123"
          maxLength={6}
          autoCapitalize="characters"
          autoComplete="off"
          aria-label="Invitationskode"
          required
        />
        <button className="btn secondary full" disabled={!!busy || code.trim().length < 6}>
          {busy === 'join' ? 'Deltager …' : 'Deltag'}
        </button>
      </form>

      {error && <p className="status-msg error-msg" role="alert">{error}</p>}

      <button className="text-btn center" onClick={() => void signOut().catch((e: Error) => setError(e.message))}>
        Log ud
      </button>
    </main>
  )
}
