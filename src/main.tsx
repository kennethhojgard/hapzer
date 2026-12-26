import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans'
import './index.css'
import App from './App.tsx'
import { DialogHost } from './components/Dialog'
import { startSync } from './sync/sync'
import { loadAutoOffers } from './offers/auto'

startSync()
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
