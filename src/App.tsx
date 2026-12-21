import { useEffect, useState } from 'react'
import { BottomNav, type Tab } from './components/BottomNav'
import { Kalender } from './views/Kalender'
import { Opskrifter } from './views/Opskrifter'
import { Indkob } from './views/Indkob'
import { Sog } from './views/Sog'
import { Profil } from './views/Profil'
import { RecipeDetail } from './views/RecipeDetail'
import { RecipeEditor } from './views/RecipeEditor'
import { useData } from './store'
import { useSync } from './sync/sync'
import { Login, NewPassword } from './views/Login'
import { HouseholdSetup } from './views/HouseholdSetup'
import { useCalendarAutoSync } from './google/autoSync'
import { loadOffers } from './offers/offers'

const tabFromHash = (): Tab => {
  const h = location.hash.replace('#', '') as Tab
  if ((h as string) === 'tilbud') return 'sog'
  return ['kalender', 'opskrifter', 'indkob', 'sog', 'profil'].includes(h) ? h : 'kalender'
}

export default function App() {
  const { phase, localOnly } = useSync()
  if (phase === 'recovery') return <NewPassword />
  if (!localOnly) {
    if (phase === 'starting') return <main className="auth" aria-busy="true" />
    if (phase === 'signed-out') return <Login />
    if (phase === 'no-household') return <HouseholdSetup />
  }
  return <MainApp />
}

function MainApp() {
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const [openId, setOpenId] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ id?: string } | null>(null)
  const remaining = useData((d) => d.shopping.filter((i) => !i.checked).length)
  const offerChains = useData((d) => d.settings.offerChains)
  useCalendarAutoSync()

  // Ugens tilbud: hent når appen åbnes, når kæderne skiftes, og når appen kommer frem igen
  const chainKey = (offerChains ?? []).join(',')
  useEffect(() => {
    loadOffers(offerChains)
    const onShow = () => document.visibilityState === 'visible' && loadOffers(offerChains)
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [chainKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onHash = () => setTab(tabFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (t: Tab) => {
    history.replaceState(null, '', `#${t}`)
    setTab(t)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="app">
      <main>
        {tab === 'kalender' && <Kalender onOpenRecipe={setOpenId} onGoShopping={() => go('indkob')} />}
        {tab === 'opskrifter' && <Opskrifter onOpenRecipe={setOpenId} onNewRecipe={() => setEditing({})} />}
        {tab === 'indkob' && <Indkob />}
        {tab === 'sog' && <Sog onOpenRecipe={setOpenId} />}
        {tab === 'profil' && <Profil />}
      </main>

      <BottomNav active={tab} onChange={go} badge={remaining} />

      {openId && !editing && (
        <RecipeDetail id={openId} onClose={() => setOpenId(null)} onEdit={() => setEditing({ id: openId })} />
      )}
      {editing && (
        <RecipeEditor
          id={editing.id}
          onClose={() => setEditing(null)}
          onSaved={(id) => {
            setEditing(null)
            setOpenId(id)
          }}
        />
      )}
    </div>
  )
}
