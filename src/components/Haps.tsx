import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { addShoppingItem, getData, removeShoppingItem, useData, useRecipes } from '../store'
import { askHaps, HAPS_ASK, type HapsAnswer, type HapsTab } from '../lib/haps'
import { loadChanges, markChangesSeen } from '../lib/hapsChanges'
import { GUIDES, guidesDone, guidesShown, markGuideDone, markGuidesShown, type Guide } from '../lib/hapsGuides'
import { hapsMessages, saveSeen, seenMessages, type HapsMessage } from '../lib/hapsMessages'
import { useSync } from '../sync/sync'
import { splitItems } from '../lib/itemList'
import { cap, guessAisle, parseIngredientLine } from '../lib/ingredients'
import { onWalletChange, walletHidden, walletWaiting } from '../lib/walletNative'
import { useOffers } from '../offers/offers'
import { HapsArt } from './HapsArt'
import { HapsTour } from './HapsTour'
import { Icon } from './Icon'
import { RecipeCard } from './RecipeCard'
import { Sheet } from './Sheet'
import './haps.css'

interface HapsState {
  open: () => void
  count: number
  /** Guiderne er aldrig åbnet på denne telefon: giver en prik på knappen */
  newGuides: boolean
  messages: HapsMessage[]
  seen: string[]
  markSeen: () => void
  go: (hash: string) => void
}
const HapsContext = createContext<HapsState | null>(null)
export const useHaps = () => useContext(HapsContext)

/** Den firkantede knap øverst til venstre i banneret. Tallet er nye beskeder, der venter på jer. Prikken er guider, en ny bruger ikke har opdaget */
export function HapsButton() {
  const haps = useContext(HapsContext)
  if (!haps) return null
  return (
    <button className="banner-btn primary haps-btn" onClick={haps.open} aria-label={haps.count ? `Spørg Haps. ${haps.count} nye beskeder` : haps.newGuides ? 'Spørg Haps. Nye guider' : 'Spørg Haps'} title="Spørg Haps">
      <HapsArt pose="hoved" />
      {haps.count > 0 ? <span className="nav-badge haps-count">{haps.count}</span> : haps.newGuides && <span className="new-dot haps-btn-dot" />}
    </button>
  )
}

function useMessages(): HapsMessage[] {
  const data = useData((d) => d)
  const recipes = useRecipes()
  const offers = useOffers()
  const { members } = useSync()
  const waiting = useSyncExternalStore(onWalletChange, walletWaiting)
  const hidden = useSyncExternalStore(onWalletChange, walletHidden)
  // offers er med, fordi tilbudspriserne skifter, når tilbuddene er hentet
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => hapsMessages(data, recipes, waiting, hidden, loadChanges(), (id) => members.find((m) => m.user_id === id)?.display_name ?? undefined), [data, recipes, offers, waiting, hidden, members])
}

/** Ligger om hele appen: holder styr på beskederne og viser arket */
export function HapsProvider({ tab, onGo, onOpenRecipe, children }: { tab: HapsTab; onGo: (hash: string) => void; onOpenRecipe: (id: string, servings?: number, planKey?: string) => void; children: ReactNode }) {
  const messages = useMessages()
  const [seen, setSeen] = useState(seenMessages)
  const [open, setOpen] = useState(false)
  const [chat, setChat] = useState<Turn[]>([])
  const [guide, setGuide] = useState<Guide | null>(null)
  const [newGuides, setNewGuides] = useState(() => !guidesShown())
  const guidesSeen = useCallback(() => {
    markGuidesShown()
    setNewGuides(false)
  }, [])
  const closeGuide = useCallback(
    (finished: boolean) => {
      if (finished && guide) {
        markGuideDone(guide.id)
        setNewGuides(false)
      }
      setGuide(null)
    },
    [guide],
  )
  const count = messages.filter((m) => m.kind !== 'tip' && !seen.includes(m.id)).length
  const markSeen = useCallback(() => {
    const ids = messages.map((m) => m.id)
    saveSeen(ids)
    markChangesSeen()
    setSeen(ids)
  }, [messages])
  const ctx = useMemo(() => ({ open: () => setOpen(true), count, newGuides, messages, seen, markSeen, go: onGo }), [count, newGuides, messages, seen, markSeen, onGo])
  return (
    <HapsContext.Provider value={ctx}>
      {/* Før resten af appen, så en opskrift, der åbnes fra et svar, lægger sig ovenpå */}
      {open && (
        <HapsSheet
          tab={tab}
          messages={messages}
          seen={seen}
          onSeen={markSeen}
          onGuidesSeen={guidesSeen}
          startOn={count > 0 ? 'beskeder' : newGuides ? 'guider' : 'spoerg'}
          chat={chat}
          setChat={setChat}
          onClose={() => setOpen(false)}
          onGo={(hash) => {
            setOpen(false)
            onGo(hash)
          }}
          onOpenRecipe={onOpenRecipe}
          onGuide={(g) => {
            setOpen(false)
            onGo(g.steps[0].hash)
            setGuide(g)
          }}
        />
      )}
      {children}
      {guide && <HapsTour guide={guide} onGo={onGo} onClose={closeGuide} />}
    </HapsContext.Provider>
  )
}

interface Turn {
  id: number
  q: string
  a: HapsAnswer
  /** Varer skrevet på listen, så de kan fortrydes */
  added?: string[]
}

/** Beskederne delt op efter, hvem der skal gøre noget. Bruges i Spørg Haps og i notifikationscentret */
export function HapsMessages({ messages, fresh, onGo }: { messages: HapsMessage[]; fresh: string[]; onGo: (hash: string) => void }) {
  return GROUPS.map((g) => ({ ...g, items: messages.filter((m) => m.kind === g.kind) }))
    .filter((g) => g.items.length)
    .map((g) => (
      <Fragment key={g.kind}>
        <h3 className="haps-group">{g.title}</h3>
        <ul className="haps-messages">
          {g.items.map((m) => (
            <li key={m.id}>
              <button className="next-week-card" onClick={() => onGo(m.hash)}>
                <span className="next-week-icon" aria-hidden="true">
                  <Icon name={m.icon} size={22} />
                </span>
                <span className="next-week-text">
                  <strong>
                    {m.title}
                    {fresh.includes(m.id) && m.kind !== 'tip' && <span className="haps-new">Ny</span>}
                  </strong>
                  <span>{m.text}</span>
                </span>
                <Icon name="chevronRight" size={18} />
              </button>
            </li>
          ))}
        </ul>
      </Fragment>
    ))
}
const GROUPS = [
  { title: 'Venter på jer', kind: 'svar' },
  { title: 'Nyt fra de andre', kind: 'nyt' },
  { title: 'Godt at vide', kind: 'tip' },
]

type HapsMode = 'spoerg' | 'beskeder' | 'guider'
function HapsSheet({
  tab,
  messages,
  seen,
  onSeen,
  onGuidesSeen,
  startOn,
  chat,
  setChat,
  onClose,
  onGo,
  onOpenRecipe,
  onGuide,
}: {
  tab: HapsTab
  messages: HapsMessage[]
  seen: string[]
  onSeen: () => void
  onGuidesSeen: () => void
  startOn: HapsMode
  chat: Turn[]
  setChat: (f: (c: Turn[]) => Turn[]) => void
  onClose: () => void
  onGo: (hash: string) => void
  onOpenRecipe: (id: string, servings?: number, planKey?: string) => void
  onGuide: (g: Guide) => void
}) {
  const [mode, setMode] = useState<HapsMode>(startOn)
  // Prikkerne bliver stående, mens man kigger, men mærket på knappen er væk
  const [fresh] = useState(() => messages.filter((m) => !seen.includes(m.id)).map((m) => m.id))
  const [done] = useState(guidesDone)
  const unseenGuides = GUIDES.filter((g) => !done.includes(g.id)).length
  const [text, setText] = useState('')
  const recipes = useRecipes()
  const offers = useOffers()
  const last = useRef<HTMLLIElement>(null)
  const count = chat.length

  useEffect(() => {
    if (mode === 'beskeder') onSeen()
    if (mode === 'guider') onGuidesSeen()
    // Kun når fanen vises
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])
  useEffect(() => {
    if (count && mode === 'spoerg') last.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [count, mode])

  const ask = (q: string) => {
    if (!q.trim()) return
    const a = askHaps(q, { data: getData(), recipes, offers, tab })
    let added: string[] | undefined
    if (a.add) {
      const before = new Set(getData().shopping.map((i) => i.id))
      const names = splitItems(a.add).map((line) => {
        const ing = parseIngredientLine(line)
        addShoppingItem({ name: ing.name, amount: ing.amount, unit: ing.unit, aisle: guessAisle(ing.name) })
        return cap(ing.name)
      })
      added = getData().shopping.filter((i) => !before.has(i.id)).map((i) => i.id)
      a.text = `${names.length > 1 ? `${names.slice(0, -1).join(', ')} og ${names[names.length - 1].toLowerCase()}` : names[0]} står nu på indkøbslisten.`
    }
    setChat((c) => [...c, { id: (c[c.length - 1]?.id ?? 0) + 1, q: q.trim(), a, added }])
    setText('')
    setMode('spoerg')
  }
  const undo = (t: Turn) => {
    t.added?.forEach(removeShoppingItem)
    setChat((c) => c.map((x) => (x.id === t.id ? { ...x, added: undefined, a: { ...x.a, text: 'Fortrudt. Varerne er taget af listen igen.' } } : x)))
  }

  return (
    <Sheet title="Spørg Haps" onClose={onClose} tall>
      <div className="segmented">
        <button className={mode === 'spoerg' ? 'on' : ''} onClick={() => setMode('spoerg')}>
          Spørg
        </button>
        <button className={mode === 'beskeder' ? 'on' : ''} onClick={() => setMode('beskeder')}>
          Beskeder{messages.length ? ` (${messages.length})` : ''}
        </button>
        <button className={mode === 'guider' ? 'on' : ''} onClick={() => setMode('guider')}>
          Guider
          {unseenGuides > 0 && (
            <span className="new-dot" role="img" aria-label={`${unseenGuides} nye`} />
          )}
        </button>
      </div>

      {mode === 'guider' ? (
        <>
          <p className="subtle">Vælg en guide, så viser Haps vej på skærmen.</p>
          <ul className="haps-messages">
            {GUIDES.map((g) => (
              <li key={g.id}>
                <button className="next-week-card" onClick={() => onGuide(g)}>
                  <span className="next-week-icon" aria-hidden="true">
                    <Icon name={g.icon} size={22} />
                  </span>
                  <span className="next-week-text">
                    <strong>{g.title}</strong>
                    <span className={done.includes(g.id) ? 'haps-done' : ''}>
                      {g.steps.length} trin{done.includes(g.id) ? ' · set' : <span className="haps-new">Ny</span>}
                    </span>
                  </span>
                  <Icon name="chevronRight" size={18} />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : mode === 'beskeder' ? (
        messages.length ? (
          <HapsMessages messages={messages} fresh={fresh} onGo={onGo} />
        ) : (
          <div className="empty-state">
            <HapsArt pose="sover" className="haps-figure" />
            <p>Der er ikke noget, der venter på jer. Haps tager en lur.</p>
          </div>
        )
      ) : (
        <>
          <div className="haps-hello">
            <HapsArt pose="vink" className="haps-figure" />
            <p>
              <strong>Hvad skal jeg finde?</strong>
              Jeg slår op i jeres madplan, opskrifter, lister og budget. Korte spørgsmål virker bedst.
            </p>
          </div>
          <Chips items={HAPS_ASK[tab]} onPick={ask} />
          {chat.length > 0 && (
            <ol className="haps-chat" aria-live="polite">
              {chat.map((t, i) => (
                <li key={t.id} ref={i === chat.length - 1 ? last : undefined}>
                  <p className="haps-q">{t.q}</p>
                  <Answer turn={t} last={i === chat.length - 1} onAsk={ask} onGo={onGo} onOpenRecipe={onOpenRecipe} onGuide={onGuide} onUndo={() => undo(t)} />
                </li>
              ))}
            </ol>
          )}
          <form
            className="sheet-footer haps-ask"
            onSubmit={(e) => {
              e.preventDefault()
              ask(text)
            }}
          >
            <input id="haps-felt" className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Skriv til Haps" aria-label="Skriv til Haps" autoComplete="off" enterKeyHint="send" />
            <button className="btn primary icon-only" aria-label="Spørg" disabled={!text.trim()}>
              <Icon name="chevronRight" />
            </button>
          </form>
        </>
      )}
    </Sheet>
  )
}

function Chips({ items, onPick }: { items: string[]; onPick: (q: string) => void }) {
  return (
    <div className="chip-row haps-chips">
      {items.map((q) => (
        <button key={q} className="chip" onClick={() => onPick(q)}>
          {q}
        </button>
      ))}
    </div>
  )
}

const FIRST = 3
function Answer({ turn, last, onAsk, onGo, onOpenRecipe, onGuide, onUndo }: { turn: Turn; last: boolean; onAsk: (q: string) => void; onGo: (hash: string) => void; onOpenRecipe: (id: string, servings?: number, planKey?: string) => void; onGuide: (g: Guide) => void; onUndo: () => void }) {
  const { a, added } = turn
  const guide = GUIDES.find((g) => g.id === a.guide)
  const recipes = useRecipes()
  const [all, setAll] = useState(false)
  // Dage i madplanen vises alle; ved forslag er tre nok til at begynde med
  const limit = a.dishes?.some((d) => d.planKey) ? 7 : FIRST
  const dishes = (a.dishes ?? []).slice(0, all ? undefined : limit)
  const more = (a.dishes?.length ?? 0) - dishes.length
  return (
    <div className="haps-a">
      <div className="haps-bubble">
        <div className="haps-says">
          <HapsArt pose="hoved" className="haps-face" />
          <p>{a.text}</p>
        </div>
        {a.rows && a.rows.length > 0 && (
          <ul className="haps-rows">
            {a.rows.map((r) => (
              <li key={r.label + r.value}>
                <strong>{r.label}</strong>
                {r.value && <span>{r.value}</span>}
              </li>
            ))}
          </ul>
        )}
        {dishes.map((d) => {
          const r = recipes.find((x) => x.id === d.id)
          return (
            r && (
              <div key={(d.planKey ?? '') + d.id} className="haps-dish">
                {d.note && <span className="haps-note">{d.note}</span>}
                <RecipeCard recipe={r} compact servings={d.servings} onClick={() => onOpenRecipe(d.id, d.servings, d.planKey)} />
              </div>
            )
          )
        })}
        {more > 0 && (
          <button className="text-btn" onClick={() => setAll(true)}>
            Vis {more} mere
          </button>
        )}
        {(a.link || added || guide) && (
          <div className="haps-links">
            {guide && (
              <button className="btn primary" onClick={() => onGuide(guide)}>
                Vis mig det
              </button>
            )}
            {a.link && (
              <button className="btn secondary" onClick={() => onGo(a.link!.hash)}>
                {a.link.label}
              </button>
            )}
            {added && (
              <button className="btn ghost" onClick={onUndo}>
                Fortryd
              </button>
            )}
          </div>
        )}
        {last && a.ask && a.ask.length > 0 && <Chips items={a.ask} onPick={onAsk} />}
      </div>
    </div>
  )
}
