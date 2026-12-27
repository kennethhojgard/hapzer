import { useEffect, useRef, type ReactNode, type TouchEvent } from 'react'
import { Icon } from './Icon'

/** Bundark (modal der glider op fra bunden) */
/** tall: arket har altid fuld højde, så det ikke hopper, når indholdet skifter (fx faner) */
/** onSwipe: arket følger fingeren vandret og glider ud til siden; canSwipe siger, om der er en ret i den retning (ellers giver det kun lidt efter). Vandret swipe på selve arket (ikke i ark ovenpå) giver 1 = næste, -1 = forrige. enter: arket glider ind fra siden i stedet for nedefra */
/** bare: ingen top med titel og luk-knap, så indholdet (fx et billede) kan gå helt til kanten. Indholdet har selv en luk-knap */
export function Sheet({ title, onClose, children, tall, bare, onSwipe, canSwipe, enter }: { title: string; onClose: () => void; children: ReactNode; tall?: boolean; bare?: boolean; onSwipe?: (dir: 1 | -1) => void; canSwipe?: (dir: 1 | -1) => boolean; enter?: 1 | -1 }) {
  const drag = useDrag(onSwipe, canSwipe)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div className={`sheet-backdrop${enter ? ' instant' : ''}`} onClick={onClose}>
      <div
        className={`sheet${tall ? ' tall' : ''}${bare ? ' bare' : ''}${onSwipe ? ' swipeable' : ''}${enter ? (enter > 0 ? ' enter-next' : ' enter-prev') : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={onSwipe && drag.start}
        onTouchMove={onSwipe && drag.move}
        onTouchEnd={onSwipe && drag.end}
        onTouchCancel={onSwipe && drag.end}
      >
        {!bare && (
          <>
            <div className="sheet-handle" />
            <header className="sheet-header">
              <h2>{title}</h2>
              <button className="icon-btn" onClick={onClose} aria-label="Luk">
                <Icon name="close" />
              </button>
            </header>
          </>
        )}
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}

/** Vandret træk: arket følger fingeren. Slippes det langt nok (eller hurtigt), glider det ud, og onSwipe kaldes; ellers fjedrer det tilbage */
function useDrag(onSwipe?: (dir: 1 | -1) => void, canSwipe?: (dir: 1 | -1) => boolean) {
  const st = useRef<{ x: number; y: number; t: number; mode: 'h' | 'v' | null; dx: number } | null>(null)
  const ok = (dir: 1 | -1) => (canSwipe ? canSwipe(dir) : true)
  return {
    start: (e: TouchEvent<HTMLDivElement>) => {
      // Kun træk, der starter på dette ark (ikke i et ark eller en dialog ovenpå) og ikke i en vandret rulleliste
      const el = e.target as Element
      if (el.closest('[role="dialog"]') !== e.currentTarget || el.closest('.scroll, input, textarea')) return void (st.current = null)
      st.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), mode: null, dx: 0 }
    },
    move: (e: TouchEvent<HTMLDivElement>) => {
      const s = st.current
      if (!s || s.mode === 'v') return
      const dx = e.touches[0].clientX - s.x
      const dy = e.touches[0].clientY - s.y
      if (!s.mode) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
        s.mode = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'h' : 'v'
        if (s.mode === 'v') return
      }
      s.dx = dx
      // Ingen ret i den retning: giver kun lidt efter
      const d = ok(dx < 0 ? 1 : -1) ? dx : dx * 0.25
      const el = e.currentTarget
      el.style.transition = 'none'
      el.style.transform = `translateX(${d}px)`
      el.style.opacity = String(1 - Math.min(Math.abs(d) / el.offsetWidth, 1) * 0.35)
    },
    end: (e: TouchEvent<HTMLDivElement>) => {
      const s = st.current
      st.current = null
      if (!s || s.mode !== 'h') return
      const el = e.currentTarget
      const dir: 1 | -1 = s.dx < 0 ? 1 : -1
      const fast = Math.abs(s.dx) / Math.max(Date.now() - s.t, 1) > 0.5
      if (onSwipe && ok(dir) && (Math.abs(s.dx) > el.offsetWidth * 0.25 || (fast && Math.abs(s.dx) > 40))) {
        el.style.transition = 'transform .17s ease-in, opacity .17s ease-in'
        el.style.transform = `translateX(${-dir * 105}%)`
        el.style.opacity = '0.4'
        setTimeout(() => onSwipe(dir), 160)
      } else {
        el.style.transition = 'transform .3s cubic-bezier(.2, .9, .3, 1.15), opacity .3s'
        el.style.transform = ''
        el.style.opacity = ''
      }
    },
  }
}
