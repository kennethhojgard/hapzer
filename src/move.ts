/**
 * Flytningen fra GitHub Pages til app.hapzer.dk.
 * Skal importeres som det allerførste i main.tsx: de andre moduler læser localStorage, når de indlæses,
 * så indstillingerne fra den gamle adresse skal være på plads inden.
 *
 * Browseren deler ikke gemte data mellem to adresser. Madplan og lister ligger på kontoen, men valg,
 * der kun gælder enheden (fx hvilken Google-kalender der skrives i), sendes med af public/flyt.html.
 */
export const NEW_HOME = 'https://app.hapzer.dk/'
const OLD_HOST = 'kennethhojgard.github.io'
/** Sættes til true, når den nye adresse er sat op og prøvet. Så beder den gamle adresse folk om at flytte med */
export const MOVED: boolean = false

export const atOldAddress = location.hostname === OLD_HOST
/** ?fra=/om.html får også en gammel service worker til at hente den rigtige side i stedet for appen */
const OLD_EXPORT = `https://${OLD_HOST}/hapzer/flyt.html?fra=/om.html`
export const goToNewHome = () => location.assign(OLD_EXPORT)

/** Skal passe med listen i public/flyt.html */
const KEYS = [
  'hapzer:google:v1',
  'hapzer:google-off:v1',
  'hapzer:bday-scan:v1',
  'hapzer:device:v1',
  'hapzer:push:v1',
  'hapzer:native-reminders:v1',
  'hapzer:shop',
  'hapzer:localOnly',
  'hapzer:data:v1',
]
const DONE_KEY = 'hapzer:flyttet:v1'

/** Læg det, den gamle adresse sendte med, ind. Noget, der allerede findes her, bliver ikke overskrevet */
function receive() {
  const m = /^#flyt=([\w-]*)$/.exec(location.hash)
  if (!m) return
  // Kun den gamle adresse må sende noget med, ikke et tilfældigt link
  const trusted = document.referrer.startsWith(`https://${OLD_HOST}/`) || localStorage.getItem(DONE_KEY) === 'venter'
  history.replaceState(null, '', location.pathname)
  if (!trusted) return
  try {
    const bytes = Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    const saved = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>
    for (const k of KEYS) {
      const v = saved[k]
      if (typeof v === 'string' && localStorage.getItem(k) === null) localStorage.setItem(k, v)
    }
  } catch {
    /* intet at hente */
  }
  localStorage.setItem(DONE_KEY, 'ja')
}

/** Android-appen starter direkte på den nye adresse og henter selv indstillingerne fra den gamle, én gang */
function fetchFromOldApp() {
  const native = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
  if (!native || location.origin !== new URL(NEW_HOME).origin || !navigator.onLine || localStorage.getItem(DONE_KEY)) return
  localStorage.setItem(DONE_KEY, 'venter')
  location.replace(OLD_EXPORT)
}

try {
  receive()
  fetchFromOldApp()
} catch {
  /* fx privat browsing */
}
