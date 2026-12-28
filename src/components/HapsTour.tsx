import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Guide, GuideStep } from '../lib/hapsGuides'
import { HapsArt } from './HapsArt'
import { Icon } from './Icon'

const visible = (el: Element) => el.getClientRects().length > 0
const findTarget = ({ target, has }: GuideStep) => (target ? [...document.querySelectorAll(target)].find((el) => visible(el) && (!has || el.textContent?.includes(has))) : undefined)

const PAD = 6
interface Box {
  top: number
  left: number
  width: number
  height: number
}

/** En guide oven på appen: en ring om knappen og Haps' forklaring ved siden af. Resten af skærmen kan ikke trykkes på imens */
export function HapsTour({ guide, onGo, onClose }: { guide: Guide; onGo: (hash: string) => void; onClose: (finished: boolean) => void }) {
  const [i, setI] = useState(0)
  const step = guide.steps[i]
  const [box, setBox] = useState<Box | null>(null)
  const next = useRef<HTMLButtonElement>(null)

  const show = (n: number) => {
    if (guide.steps[n].hash !== guide.steps[i].hash) onGo(guide.steps[n].hash)
    setI(n)
  }

  useEffect(() => {
    next.current?.focus({ preventScroll: true })
    // Siden kan være ved at blive tegnet, og ark glider ind, så ringen følger med hele tiden
    let frame = 0
    let scrolled: Element | undefined
    const follow = () => {
      const el = findTarget(step)
      if (el && el !== scrolled) {
        scrolled = el
        const tall = el.getBoundingClientRect().height > innerHeight * 0.45
        el.scrollIntoView({ block: tall ? 'start' : 'center' })
      }
      const r = el?.getBoundingClientRect()
      setBox((b) => {
        if (!r) return null
        const n = { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 }
        return b && b.top === n.top && b.left === n.left && b.width === n.width && b.height === n.height ? b : n
      })
      frame = requestAnimationFrame(follow)
    }
    follow()
    return () => cancelAnimationFrame(frame)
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
  // Kortet står dér, hvor der er mest plads
  const onTop = !!box && Math.max(0, box.top) > Math.max(0, innerHeight - box.top - box.height)
  return createPortal(
    <div className={`haps-tour${box ? '' : ' plain'}`} role="dialog" aria-modal="true" aria-label={guide.title}>
      {box && <div className="haps-ring" style={box} />}
      <div className={`haps-tour-card${onTop ? ' on-top' : ''}`}>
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
