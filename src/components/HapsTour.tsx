import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Guide, GuideStep } from '../lib/hapsGuides'
import { HapsArt } from './HapsArt'
import { Icon } from './Icon'

const visible = (el: Element) => el.getClientRects().length > 0
const findTarget = ({ target, has }: GuideStep) => (target ? [...document.querySelectorAll(target)].find((el) => visible(el) && (!has || el.textContent?.includes(has))) : undefined)

const PAD = 6
/** Luft over og under det, ringen sidder om */
const GAP = 14
/** Så længe må siden rykke sig på plads: den kan være ved at blive tegnet, og ark glider ind */
const SETTLE = 1500

/** Det, der ruller, når elementet skal flyttes: et ark eller hele siden */
const scrollerOf = (el: Element): HTMLElement => {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p
  return document.documentElement
}
interface Box {
  top: number
  left: number
  width: number
  height: number
}

/** En guide oven på appen: en ring om knappen og Haps' forklaring nederst. Siden rykker op, så det, trinnet handler om, står frit over kortet. Resten af skærmen kan ikke trykkes på imens */
export function HapsTour({ guide, onGo, onClose }: { guide: Guide; onGo: (hash: string) => void; onClose: (finished: boolean) => void }) {
  const [i, setI] = useState(0)
  const step = guide.steps[i]
  const [box, setBox] = useState<Box | null>(null)
  const tour = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const next = useRef<HTMLButtonElement>(null)

  const show = (n: number) => {
    if (guide.steps[n].hash !== guide.steps[i].hash) onGo(guide.steps[n].hash)
    setI(n)
  }

  useEffect(() => {
    next.current?.focus({ preventScroll: true })
    const start = performance.now()
    let frame = 0
    let room: HTMLElement | undefined
    let oldPadding = ''
    // Ekstra luft i bunden, så også det nederste på siden kan rykke op over kortet
    const makeRoom = (scroller: HTMLElement) => {
      const el = scroller === document.documentElement ? document.querySelector('main') : scroller
      if (!(el instanceof HTMLElement) || el === room) return
      if (room) room.style.paddingBottom = oldPadding
      room = el
      oldPadding = el.style.paddingBottom
      el.style.paddingBottom = `${parseFloat(getComputedStyle(el).paddingBottom) + innerHeight * 0.7}px`
    }
    const follow = () => {
      const el = findTarget(step)
      // Fri plads mellem telefonens statuslinje og kortet
      const top = (tour.current ? parseFloat(getComputedStyle(tour.current).paddingTop) : 0) + GAP
      const bottom = (card.current?.getBoundingClientRect().top ?? innerHeight) - GAP
      if (el && performance.now() - start < SETTLE) {
        const scroller = scrollerOf(el)
        makeRoom(scroller)
        const r = el.getBoundingClientRect()
        const fits = r.height <= bottom - top
        // Er der ikke plads til det hele, vises det fra toppen
        const off = fits && r.top >= top - 1 && r.bottom <= bottom + 1 ? 0 : r.top - (fits ? top + (bottom - top - r.height) / 2 : top)
        if (Math.abs(off) > 1) scroller.scrollBy({ top: off, behavior: 'instant' })
      }
      const r = el?.getBoundingClientRect()
      setBox((b) => {
        if (!r) return null
        const n = { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: Math.min(r.bottom + PAD, bottom + PAD) - r.top + PAD }
        return b && b.top === n.top && b.left === n.left && b.width === n.width && b.height === n.height ? b : n
      })
      frame = requestAnimationFrame(follow)
    }
    follow()
    return () => {
      cancelAnimationFrame(frame)
      if (room) room.style.paddingBottom = oldPadding
    }
  }, [step])

  useEffect(() => {
    // Før arkets egen Escape, så kun guiden lukker
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      onClose(false)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const last = i === guide.steps.length - 1
  return createPortal(
    <div ref={tour} className={`haps-tour${box ? '' : ' plain'}`} role="dialog" aria-modal="true" aria-label={guide.title}>
      {box && <div className="haps-ring" style={box} />}
      <div ref={card} className="haps-tour-card">
        <div className="haps-tour-top">
          <span>
            {guide.title} · {i + 1} af {guide.steps.length}
          </span>
          <button className="icon-btn small" onClick={() => onClose(false)} aria-label="Luk guiden">
            <Icon name="close" size={16} />
          </button>
        </div>
        <div className="haps-says" aria-live="polite">
          <HapsArt pose="hoved" className="haps-face" />
          <p>{step.text}</p>
        </div>
        <div className="haps-tour-nav">
          {i > 0 && (
            <button className="btn secondary" onClick={() => show(i - 1)}>
              Tilbage
            </button>
          )}
          <button ref={next} className="btn primary" onClick={() => (last ? onClose(true) : show(i + 1))}>
            {last ? 'Færdig' : 'Næste'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
