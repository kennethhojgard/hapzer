import { useEffect, useState } from 'react'
import { BottomNav, type Tab } from './components/BottomNav'
import { Kalender } from './views/Kalender'
import { Opskrifter } from './views/Opskrifter'
import { Indkob } from './views/Indkob'
import { Budget } from './views/Budget'
import { Profil } from './views/Profil'
import { RecipeDetail } from './views/RecipeDetail'
import { RecipeEditor } from './views/RecipeEditor'
import { useData } from './store'
import { useSync } from './sync/sync'
import { Login, NewPassword } from './views/Login'
import { HouseholdSetup } from './views/HouseholdSetup'
import { useCalendarAutoSync } from './google/autoSync'
import { useAwayDetection } from './google/away'

const tabFromHash = (): Tab => {
  const h = location.hash.replace('#', '') as Tab
  if ((h as string) === 'tilbud') return 'budget'
  if ((h as string) === 'sog') return 'opskrifter'
  return ['kalender', 'opskrifter', 'indkob', 'budget', 'profil'].includes(h) ? h : 'kalender'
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
  useCalendarAutoSync()
  useAwayDetection()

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
        {tab === 'budget' && <Budget onOpenRecipe={setOpenId} />}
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
