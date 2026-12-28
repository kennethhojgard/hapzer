import { useState, type FormEvent } from 'react'
import { Icon } from '../components/Icon'
import logo from '../../brand/logo-moerk.svg'
import kitchen from '../assets/login.webp'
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

/** Familien i køkkenet med logo og overskrift: øverst på telefonen, til venstre på en bred skærm */
function Hero({ title }: { title: string }) {
  return (
    <header className="login-hero">
      <img className="login-kitchen" src={kitchen} alt="" />
      <img className="login-logo" src={logo} alt="Hapzer" />
      <p>{title}</p>
    </header>
  )
}

function PasswordField({ label, value, onChange, isNew }: { label: string; value: string; onChange: (v: string) => void; isNew: boolean }) {
  const [shown, setShown] = useState(false)
  return (
    <div className="login-field">
      <label htmlFor="login-password">{label}</label>
      <div className="login-input">
        <Icon name="lock" size={20} />
        <input
          id="login-password"
          className="input"
          type={shown ? 'text' : 'password'}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          minLength={6}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button type="button" className="login-eye" aria-label={shown ? 'Skjul adgangskode' : 'Vis adgangskode'} onClick={() => setShown(!shown)}>
          <Icon name={shown ? 'eyeOff' : 'eye'} size={21} />
        </button>
      </div>
      {isNew && <span className="hint">Mindst 6 tegn.</span>}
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
    <main className="login">
      <Hero title="Ugens aftensmad, planlagt for hele husstanden" />

      <div className="login-sheet">
      <form className="login-form" onSubmit={submit}>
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
          <div className="login-field">
            <label htmlFor="login-name">Dit navn</label>
            <div className="login-input">
              <Icon name="profil" size={20} />
              <input id="login-name" className="input" autoComplete="given-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Fx Kenneth" />
            </div>
          </div>
        )}
        <div className="login-field">
          <label htmlFor="login-email">E-mail</label>
          <div className="login-input">
            <Icon name="mail" size={20} />
            <input id="login-email" className="input" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>
        {mode !== 'reset' && <PasswordField key={mode} label="Adgangskode" value={password} onChange={setPassword} isNew={mode === 'signup'} />}
        {mode === 'login' && (
          <button type="button" className="text-btn login-forgot" onClick={() => switchTo('reset')}>
            Glemt adgangskode?
          </button>
        )}

        {error && <p className="status-msg error-msg" role="alert">{error}</p>}
        {info && <p className="status-msg success-msg" role="status">{info}</p>}

        <button className="btn primary full" disabled={busy}>
          {busy ? 'Et øjeblik …' : mode === 'login' ? 'Log ind' : mode === 'signup' ? 'Opret konto' : 'Send link'}
        </button>

        {mode === 'reset' && (
          <button type="button" className="text-btn center" onClick={() => switchTo('login')}>
            Tilbage til log ind
          </button>
        )}
      </form>

      <button className="login-skip" onClick={() => setLocalOnly(true)}>
        <b>Brug kun på denne telefon</b>
        <span>Uden konto kan I ikke dele madplanen</span>
      </button>
      <p className="center login-links">
        <a href={`${import.meta.env.BASE_URL}om.html`}>Om Hapzer</a>
        <a href={`${import.meta.env.BASE_URL}privatliv.html`}>Privatlivspolitik</a>
      </p>
      </div>
    </main>
  )
}

export function NewPassword() {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <main className="login">
      <Hero title="Vælg en ny adgangskode til din konto" />
      <div className="login-sheet">
      <form
        className="login-form"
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
        <PasswordField label="Ny adgangskode" value={password} onChange={setPassword} isNew />
        {error && <p className="status-msg error-msg" role="alert">{error}</p>}
        <button className="btn primary full" disabled={busy}>
          {busy ? 'Gemmer …' : 'Gem adgangskode'}
        </button>
      </form>
      </div>
    </main>
  )
}
