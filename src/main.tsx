import './move'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans'
import './index.css'
import App from './App.tsx'
import { DialogHost } from './components/Dialog'
import { startSync } from './sync/sync'
import { receiveCalendarLogin } from './google/calendar'
import { receiveGoogleLogin } from './google/login'
import { loadAutoOffers } from './offers/auto'
import { rememberNotificationTheme } from './push/theme'
import { startWalletSync } from './lib/walletNative'
import { startReminders } from './push/push'
import { startWidget } from './lib/widgetNative'

// Den synlige højde i px. På Android-telefoner kan 100dvh i en installeret app være højere
// end skærmen, så korte sider kunne scrolles (Kenneth 27/12)
const setAppHeight = () => document.documentElement.style.setProperty('--app-h', `${window.innerHeight}px`)
setAppHeight()
window.addEventListener('resize', setAppHeight)

startSync()
receiveGoogleLogin()
receiveCalendarLogin()
rememberNotificationTheme()
// Android-appen: Wallet-køb lander automatisk i Budget
startWalletSync()
// Android-appen: telefonen viser selv påmindelserne
startReminders()
// Android-appen: aftenens ret og indkøbslisten til widgetten på hjemmeskærmen
startWidget()
// Ugens tilbud fra jeres kæder: hentes ved start og når appen åbnes igen
void loadAutoOffers()
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void loadAutoOffers()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <DialogHost />
  </StrictMode>,
)
