import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cap, formatAmount, scaleIngredient } from '../lib/ingredients'
import { IngredientIcon } from './IngredientIcon'
import { startAlarm, unlockAlarm } from '../lib/alarm'
import type { Ingredient, Recipe } from '../types'
import { useData, useRecipes } from '../store'
import { leftoverCovered } from '../lib/leftovers'
import { freshStep, needsPrep } from '../lib/freshPrep'
import { toKey } from '../lib/dates'
import './cookmode.css'

const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const words = (s: string) => s.toLowerCase().split(/[^a-zæøåäöüé]+/).filter((w) => w.length >= 3 || w === 'æg')
/** "kålen", "løgene", "tomaterne", "æbler" → "kål", "løg", "tomat", "æbl" */
const stem = (w: string) => IRREGULAR[w] ?? w.replace(/(erne|ene|en|et|ne|er|e)$/, '')
const IRREGULAR: Record<string, string> = { gulerødder: 'gulerod', gulerødderne: 'gulerod', gulerod: 'gulerod', guleroden: 'gulerod', æggene: 'æg', ægget: 'æg', æg: 'æg' }
/** Sammensatte ord, hvor sidste del ikke er den samme ting: "hvidløg" er ikke "løg" */
const notSame = new Set(['hvidløg'])
/** Ord der kan stå efter selve varen: "salathoved", "persilleblade" */
const tails = ['hoved', 'hoveder', 'blade', 'blad', 'buketter', 'stykker', 'ost']

/**
 * Ingredienser der nævnes i et trin. Et af navnets ord står i teksten ("citron"),
 * i en anden bøjning ("æble" → "æbler", "gulerødderne" → "gulerod"), eller som
 * sidste del af et sammensat navn ("kål" → "hvidkål", "salat" → "salathoved").
 */
export const mentioned = (step: string, recipe: Recipe) => {
  const text = step.toLowerCase()
  const stepWords = words(step)
  const stems = new Set(stepWords.map(stem).filter((w) => w.length >= 3 || w === 'æg'))
  return recipe.ingredients.filter((i) => {
    const name = words(i.name)
    if (name.some((w) => new RegExp(`(^|[^a-zæøå])${esc(w)}`).test(text))) return true
    return name.some((n) => {
      if (stems.has(stem(n))) return true
      if (notSame.has(n)) return false
      return [...stems].some(
        (w) => (n.length > w.length && n.endsWith(w)) || (n.startsWith(w) && tails.includes(n.slice(w.length))),
      )
    })
  })
}

/** Første tid i trinnet, fx "Bag 40 min" eller "simr i 1 time" → minutter */
export const stepMinutes = (step: string): number | null => {
  const m = /(\d+(?:[.,]\d+)?)(?:\s*[-–]\s*(\d+))?\s*(min|minutter|time|timer|t\b)/i.exec(step)
  if (!m) return null
  const n = parseFloat((m[2] ?? m[1]).replace(',', '.'))
  return /^t/i.test(m[3]) ? Math.round(n * 60) : Math.round(n)
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

const RING = 2 * Math.PI * 44

/** Fremgangsmåden ét trin ad gangen på hele skærmen. Skærmen holdes tændt imens */
export function CookMode({ recipe, factor, portions, onClose }: { recipe: Recipe; factor: number; portions: string; onClose: () => void }) {
  const all = useRecipes()
  const plan = useData((d) => d.plan)
  // Rester der skal laves fra bunden, hvis I ikke har dem. Står retten på madplanen i dag,
  // og er grundretten lavet dagene før, går vi ud fra, at I har resterne
  const prep = needsPrep(recipe, all)
  const [haveRest, setHaveRest] = useState(() => {
    const today = toKey(new Date())
    if (!prep.length || plan[today]?.recipeId !== recipe.id) return false
    const byId = new Map(all.map((r) => [r.id, r]))
    return prep.every((ing) => leftoverCovered(ing, today, plan, byId))
  })
  const extra = haveRest ? [] : prep.map((ing) => freshStep(ing, all, factor)).filter((x): x is string => !!x)
  const steps = [...extra, ...recipe.steps]
  /** "rester af kylling", når I har resterne. Ellers den friske vare */
  const label = (ing: Ingredient) => (ing.leftover && haveRest ? `rester af ${ing.leftover}` : ing.name)
  const total = steps.length + 1
  const [i, setI] = useState(0)
  const [timer, setTimer] = useState<{ step: number; end: number; total: number } | null>(null)
  const [now, setNow] = useState(Date.now())
  const touch = useRef<number | null>(null)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    let lock: { release: () => Promise<void> } | null = null
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    nav.wakeLock
      ?.request('screen')
      .then((l) => (lock = l))
      .catch(() => undefined)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setI((x) => Math.min(total - 1, x + 1))
      if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1))
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKey)
      void lock?.release().catch(() => undefined)
    }
  }, [onClose, total])

  useEffect(() => {
    if (!timer) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [timer])

  const left = timer ? Math.max(0, Math.round((timer.end - now) / 1000)) : 0
  useEffect(() => {
    if (!timer || left > 0) return
    return startAlarm()
  }, [timer, left])

  const step = i > 0 ? steps[i - 1] : null
  const used = step ? mentioned(step, recipe) : []
  const mins = step ? stepMinutes(step) : null
  const last = i === total - 1

  return createPortal(
    <div
      className="cook"
      role="dialog"
      aria-modal="true"
      aria-label={`Tilbered ${recipe.title}`}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return
        const dx = e.changedTouches[0].clientX - touch.current
        touch.current = null
        if (dx < -60) setI((x) => Math.min(total - 1, x + 1))
        if (dx > 60) setI((x) => Math.max(0, x - 1))
      }}
    >
      <header className="cook-top">
        <button className="cook-close" onClick={onClose} aria-label="Luk">
          ×
        </button>
        <span className="cook-count">{i === 0 ? 'Klar' : `${i} af ${total - 1}`}</span>
        {timer && (
          <button className={`cook-timer-pill${left === 0 ? ' done' : ''}`} onClick={() => (left === 0 ? setTimer(null) : setI(timer.step))}>
            ⏱ {left === 0 ? 'Stop alarm' : clock(left)}
          </button>
        )}
      </header>
      <div className="cook-progress">
        <span style={{ width: `${(i / (total - 1)) * 100}%` }} />
      </div>

      <article className="cook-card" key={i}>
        {i === 0 ? (
          <>
            <p className="cook-label">Det skal du bruge · {portions}</p>
            <h2>{recipe.title}</h2>
            {prep.length > 0 && (
              <div className="cook-rest">
                <span>Har I rester af {[...new Set(prep.map((p) => p.leftover!))].join(' og ')}?</span>
                <div className="segmented">
                  <button className={haveRest ? 'on' : ''} onClick={() => setHaveRest(true)}>
                    Ja, rester
                  </button>
                  <button className={haveRest ? '' : 'on'} onClick={() => setHaveRest(false)}>
                    Nej, fra bunden
                  </button>
                </div>
                {!haveRest && <p className="hint">Der er lagt {extra.length === 1 ? 'et trin' : `${extra.length} trin`} ind først, hvor det tilberedes fra bunden.</p>}
              </div>
            )}
            <ul className="cook-ingredients">
              {recipe.ingredients.map((ing, k) => {
                const sc = scaleIngredient(ing, factor)
                return (
                  <li key={k}>
                    <IngredientIcon name={ing.name} />
                    <span className="amount">{formatAmount(sc.amount, sc.unit)}</span>
                    <span>{cap(label(ing))}</span>
                  </li>
                )
              })}
            </ul>
          </>
        ) : (
          <>
            <p className="cook-label">Trin {i}</p>
            <p className="cook-step">{step}</p>
            {used.length > 0 && (
              <ul className="cook-used">
                {used.map((ing, k) => {
                  const sc = scaleIngredient(ing, factor)
                  const amt = formatAmount(sc.amount, sc.unit)
                  return (
                    <li key={k}>
                      <IngredientIcon name={ing.name} />
                      <span>{amt ? `${amt} ${label(ing)}` : label(ing)}</span>
                    </li>
                  )
                })}
              </ul>
            )}
            {mins != null && mins > 0 && (!timer || timer.step !== i) && (
              <button
                className="btn secondary cook-timer-btn"
                onClick={() => {
                  unlockAlarm()
                  setTimer({ step: i, end: Date.now() + mins * 60000, total: mins * 60 })
                }}
              >
                ⏱ Start {mins} min
              </button>
            )}
            {timer?.step === i && (
              <div className={`cook-timer${left === 0 ? ' done' : ''}`} role="timer" aria-live="polite">
                <svg className="cook-ring" viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r="44" className="track" />
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    className="bar"
                    strokeDasharray={RING}
                    strokeDashoffset={left === 0 ? 0 : RING * (1 - left / timer.total)}
                  />
                </svg>
                <div className="cook-timer-text">
                  <span className="cook-timer-label">{left === 0 ? 'Færdig' : 'Timer'}</span>
                  <strong>{left === 0 ? '0:00' : clock(left)}</strong>
                </div>
                <div className="cook-timer-actions">
                  {left > 0 && (
                    <button
                      className="cook-timer-add"
                      onClick={() => setTimer({ ...timer, end: timer.end + 60000, total: timer.total + 60 })}
                    >
                      +1 min
                    </button>
                  )}
                  <button className="cook-timer-stop" onClick={() => setTimer(null)}>
                    {left === 0 ? 'Stop alarm' : 'Stop'}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </article>

      <footer className="cook-actions">
        <button className="btn secondary" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0}>
          Tilbage
        </button>
        <button className="btn primary" onClick={() => (last ? onClose() : setI((x) => x + 1))}>
          {i === 0 ? 'Start' : last ? 'Velbekomme ✓' : 'Næste'}
        </button>
      </footer>
    </div>,
    document.body,
  )
}
