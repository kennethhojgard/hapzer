import { useState, type FormEvent } from 'react'
import { Icon } from '../components/Icon'
import logo from '../../brand/logo-moerk-klar.svg'
import kitchen from '../assets/login.webp'
import { googleLoginAvailable, startGoogleLogin, useGoogleLogin } from '../google/login'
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

/** Googles eget mærke, som deres regler for login-knapper kræver */
function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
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
  const google = useGoogleLogin()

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
        {googleLoginAvailable && mode !== 'reset' && (
          <>
            <button type="button" className="btn login-google" disabled={google.busy} onClick={() => void startGoogleLogin()}>
              <GoogleMark />
              {google.busy ? 'Logger ind …' : 'Fortsæt med Google'}
            </button>
            {google.error && <p className="status-msg error-msg" role="alert">{google.error}</p>}
            <p className="login-or">eller med e-mail</p>
          </>
        )}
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
              <input id="login-name" className="input" autoComplete="given-name" required value={name} onChange={(e) => setName(e.target.value)} />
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
