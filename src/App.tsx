import { useEffect, useState } from 'react'
import { BottomNav, type Tab } from './components/BottomNav'
import { Kalender } from './views/Kalender'
import { Opskrifter } from './views/Opskrifter'
import { Indkob } from './views/Indkob'
import { Budget } from './views/Budget'
import { Profil } from './views/Profil'
import { RecipeDetail } from './views/RecipeDetail'
import { takeRecipeList } from './lib/recipeNav'
import { RecipeEditor } from './views/RecipeEditor'
import { allRecipes, getData, useData } from './store'
import { canonicalId } from './data/duplicates'
import { useSync } from './sync/sync'
import { Login, NewPassword } from './views/Login'
import { HouseholdSetup } from './views/HouseholdSetup'
import { useCalendarAutoSync } from './google/autoSync'
import { useAwayDetection } from './google/away'
import { FriendPage } from './views/FriendPage'
import { useFriendPull } from './sync/friends'
import { HapsProvider } from './components/Haps'
import { Moved } from './components/Moved'
import { atOldAddress, MOVED, NEW_HOME } from './move'

const tabFromHash = (): Tab => {
  const h = location.hash.replace('#', '') as Tab
  if ((h as string) === 'tilbud' || (h as string) === 'indkob/tilbud' || (h as string) === 'indkob/basis') return 'indkob'
  if ((h as string) === 'sog') return 'opskrifter'
  if ((h as string) === 'naesteuge') return 'kalender'
  if ((h as string) === 'indkob/handler') return 'indkob'
  if ((h as string) === 'indkob/koel') return 'indkob'
  if ((h as string) === 'indkob/fryser') return 'indkob'
  if ((h as string) === 'opskrifter/saeson') return 'opskrifter'
  const base = h.split('/')[0] as Tab
  return ['kalender', 'opskrifter', 'indkob', 'budget', 'profil'].includes(base) ? base : 'kalender'
}

/** Opskrift fra et delt link (#opskrift/<id>). Huskes, så den kan åbnes efter login */
const sharedFromHash = () => {
  const m = /^#opskrift\/([^/?#]+)/.exec(location.hash)
  return m ? decodeURIComponent(m[1]) : null
}
let pendingRecipe: string | null = sharedFromHash()
const knownRecipe = (id: string) => allRecipes(getData()).some((r) => r.id === id || r.id === canonicalId(id))
const takePendingRecipe = () => {
  const id = pendingRecipe
  pendingRecipe = null
  return id
}

const STAY_KEY = 'hapzer:bliv'

export default function App() {
  const [stay, setStay] = useState(() => !MOVED || !atOldAddress || sessionStorage.getItem(STAY_KEY) === '1')
  // Links, andre har fået tilsendt (en ret eller en vens side), går direkte til den nye adresse
  const forward = !stay && /^#(ven|opskrift)\//.test(location.hash)
  useEffect(() => {
    if (forward) location.replace(NEW_HOME + location.hash)
  }, [forward])
  if (forward) return <main className="auth" aria-busy="true" />
  if (!stay)
    return (
      <Moved
        onStay={() => {
          sessionStorage.setItem(STAY_KEY, '1')
          setStay(true)
        }}
      />
    )
  return <CurrentApp />
}

function CurrentApp() {
  const friendToken = /^#ven\/([0-9a-f-]{36})$/i.exec(location.hash)?.[1]
  if (friendToken) return <FriendPage token={friendToken} />
  return <HouseholdApp />
}

function HouseholdApp() {
  const { phase, localOnly } = useSync()
  const [shared, setShared] = useState(() => (pendingRecipe && knownRecipe(pendingRecipe) ? pendingRecipe : null))
  if (phase === 'recovery') return <NewPassword />
  if (!localOnly) {
    if (phase === 'starting') return <main className="auth" aria-busy="true" />
    if (phase === 'signed-out' && shared)
      return (
        <SharedRecipe
          id={shared}
          onDone={() => {
            pendingRecipe = null
            history.replaceState(null, '', location.pathname)
            setShared(null)
          }}
        />
      )
    if (phase === 'signed-out') return <Login />
    if (phase === 'no-household') return <HouseholdSetup />
  }
  return <MainApp />
}

/** En delt opskrift for en, der ikke er logget ind: kun visning, og "Prøv Hapzer" går videre til login */
function SharedRecipe({ id, onDone }: { id: string; onDone: () => void }) {
  return (
    <div className="app">
      <main />
      <RecipeDetail id={id} shared onTry={onDone} onClose={onDone} onEdit={() => undefined} />
    </div>
  )
}

function MainApp() {
  const [first] = useState(takePendingRecipe)
  const [tab, setTab] = useState<Tab>(() => (first ? 'opskrifter' : tabFromHash()))
  const [openId, setOpenId] = useState<string | null>(first)
  const [openServings, setOpenServings] = useState<number | undefined>()
  const [openKey, setOpenKey] = useState<string | undefined>()
  // Listen, retten blev åbnet fra, så man kan swipe til næste/forrige ret
  const [openList, setOpenList] = useState<string[]>([])
  const [enter, setEnter] = useState<1 | -1 | undefined>()
  const openRecipe = (id: string, servings?: number, planKey?: string) => {
    setOpenList(takeRecipeList())
    setEnter(undefined)
    setOpenServings(servings)
    setOpenKey(planKey)
    setOpenId(id)
  }
  const [editing, setEditing] = useState<{ id?: string } | null>(null)
  const remaining = useData((d) => d.shopping.filter((i) => !i.checked).length)
  useCalendarAutoSync()
  useAwayDetection()
  useFriendPull()

  useEffect(() => {
    if (first) history.replaceState(null, '', '#opskrifter')
    const onHash = () => {
      const shared = sharedFromHash()
      if (shared) {
        history.replaceState(null, '', '#opskrifter')
        setTab('opskrifter')
        openRecipe(shared)
      } else setTab(tabFromHash())
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [first])

  const go = (t: Tab) => {
    history.replaceState(null, '', `#${t}`)
    setTab(t)
    window.scrollTo({ top: 0 })
  }

  // Haps fører hen til et sted i appen. Er man der allerede, tegnes siden igen, så den rigtige fane eller det rigtige ark åbner
  const [visit, setVisit] = useState(0)
  const goTo = (hash: string) => {
    history.replaceState(null, '', `#${hash}`)
    setOpenId(null)
    setTab(tabFromHash())
    setVisit((v) => v + 1)
    window.scrollTo({ top: 0 })
  }

  return (
    <HapsProvider tab={tab} onGo={goTo} onOpenRecipe={openRecipe}>
    <div className="app">
      <main key={visit}>
        {tab === 'kalender' && <Kalender onOpenRecipe={openRecipe} onGoShopping={() => go('indkob')} />}
        {tab === 'opskrifter' && <Opskrifter onOpenRecipe={openRecipe} onNewRecipe={() => setEditing({})} />}
        {tab === 'indkob' && <Indkob onOpenRecipe={openRecipe} />}
        {tab === 'budget' && <Budget />}
        {tab === 'profil' && <Profil onOpenRecipe={openRecipe} />}
      </main>

      <BottomNav active={tab} onChange={go} badge={remaining} />

      {openId && !editing && (
        <RecipeDetail
          key={`${openId}-${openServings ?? ""}-${openKey ?? ""}`}
          id={openId}
          startServings={openServings}
          planKey={openKey}
          enter={enter}
          onSwipe={
            openList.length > 1 && openList.includes(openId)
              ? (dir) => {
                  const next = openList[openList.indexOf(openId) + dir]
                  if (!next) return
                  setEnter(dir)
                  setOpenId(next)
                }
              : undefined
          }
          canSwipe={(dir) => !!openList[openList.indexOf(openId) + dir]}
          onOpenRecipe={(rid) => openRecipe(rid)} onClose={() => setOpenId(null)} onEdit={() => setEditing({ id: openId })} />
      )}
      {editing && (
        <RecipeEditor
          id={editing.id}
          onClose={() => setEditing(null)}
          onSaved={(id) => {
            setEditing(null)
            openRecipe(id)
          }}
        />
      )}
    </div>
    </HapsProvider>
  )
}
