import { useState, type FormEvent } from 'react'
import { sendReset, setLocalOnly, setNewPassword, signIn, signUp } from '../sync/sync'

type Mode = 'login' | 'signup' | 'reset'

const danish = (msg: string) => {
  if (/invalid login credentials/i.test(msg)) return 'Forkert e-mail eller adgangskode.'
  if (/email not confirmed/i.test(msg)) return 'Bekræft din e-mail først. Tjek din indbakke.'
  if (/already registered/i.test(msg)) return 'Der findes allerede en konto med den e-mail. Log ind i stedet.'
  if (/at least 6|password should/i.test(msg)) return 'Adgangskoden skal være mindst 6 tegn.'
  if (/rate limit|too many/i.test(msg)) return 'For mange forsøg. Vent lidt og prøv igen.'
  if (/fetch|network/i.test(msg)) return 'Ingen forbindelse. Tjek internettet og prøv igen.'
  return msg
}

function Brand({ subtitle }: { subtitle: string }) {
  return (
    <div className="auth-brand">
      <img src={`${import.meta.env.BASE_URL}app-ikon-192.png`} alt="" width={72} height={72} className="auth-logo" />
      <h1>Hapzer</h1>
      <p>{subtitle}</p>
    </div>
  )
}

export function Login() {
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    try {
      if (mode === 'login') await signIn(email.trim(), password)
      else if (mode === 'signup') {
        const mustConfirm = await signUp(name.trim(), email.trim(), password)
        if (mustConfirm) {
          setInfo('Vi har sendt en mail til dig. Tryk på linket i mailen, og log så ind her.')
          setMode('login')
        }
      } else {
        await sendReset(email.trim())
        setInfo('Hvis der findes en konto, har vi sendt et link til at vælge ny adgangskode.')
      }
    } catch (err) {
      setError(danish(err instanceof Error ? err.message : String(err)))
    } finally {
      setBusy(false)
    }
  }

  const switchTo = (m: Mode) => {
    setMode(m)
    setError('')
    setInfo('')
  }

  return (
    <main className="auth">
      <Brand subtitle="Husstandens madplan, opskrifter og indkøbsliste. Samme liste på alle jeres telefoner." />

      <form className="auth-card" onSubmit={submit}>
        {mode !== 'reset' ? (
          <div className="segmented" role="tablist">
            <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => switchTo('login')}>
              Log ind
            </button>
            <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'on' : ''} onClick={() => switchTo('signup')}>
              Opret konto
            </button>
          </div>
        ) : (
          <div>
            <h2 className="auth-title">Glemt adgangskode</h2>
            <p className="subtle">Skriv din e-mail, så sender vi et link.</p>
          </div>
        )}

        {mode === 'signup' && (
          <label>
            Dit navn
            <input className="input" autoComplete="given-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Fx Kenneth" />
          </label>
        )}
        <label>
          E-mail
          <input className="input" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {mode !== 'reset' && (
          <label>
            Adgangskode
            <input
              className="input"
              type="password"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              minLength={6}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {mode === 'signup' && <span className="hint">Mindst 6 tegn.</span>}
          </label>
        )}

        {error && <p className="status-msg error-msg" role="alert">{error}</p>}
        {info && <p className="status-msg success-msg" role="status">{info}</p>}

        <button className="btn primary full" disabled={busy}>
          {busy ? 'Et øjeblik …' : mode === 'login' ? 'Log ind' : mode === 'signup' ? 'Opret konto' : 'Send link'}
        </button>

        {mode === 'login' && (
          <button type="button" className="text-btn" onClick={() => switchTo('reset')}>
            Glemt adgangskode?
          </button>
        )}
        {mode === 'reset' && (
          <button type="button" className="text-btn" onClick={() => switchTo('login')}>
            Tilbage til log ind
          </button>
        )}
      </form>

      <button className="btn ghost full auth-skip" onClick={() => setLocalOnly(true)}>
        Brug kun på denne telefon
      </button>
      <p className="subtle center auth-foot">Uden konto gemmes alt kun her, og I kan ikke dele madplanen.</p>
      <p className="center auth-links">
        <a href={`${import.meta.env.BASE_URL}om.html`}>Om Hapzer</a>
        <a href={`${import.meta.env.BASE_URL}privatliv.html`}>Privatlivspolitik</a>
      </p>
    </main>
  )
}

export function NewPassword() {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <main className="auth">
      <Brand subtitle="Vælg en ny adgangskode til din konto." />
      <form
        className="auth-card"
        onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true)
          setError('')
          try {
            await setNewPassword(password)
          } catch (err) {
            setError(danish(err instanceof Error ? err.message : String(err)))
          } finally {
            setBusy(false)
          }
        }}
      >
        <label>
          Ny adgangskode
          <input className="input" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="status-msg error-msg" role="alert">{error}</p>}
        <button className="btn primary full" disabled={busy}>
          {busy ? 'Gemmer …' : 'Gem adgangskode'}
        </button>
      </form>
    </main>
  )
}
