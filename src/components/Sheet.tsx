import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'

/** Bundark (modal der glider op fra bunden) */
/** tall: arket har altid fuld højde, så det ikke hopper, når indholdet skifter (fx faner) */
/** onSwipe: vandret swipe på selve arket (ikke i ark ovenpå) giver 1 = næste, -1 = forrige. enter: arket glider ind fra siden i stedet for nedefra */
/** bare: ingen top med titel og luk-knap, så indholdet (fx et billede) kan gå helt til kanten. Indholdet har selv en luk-knap */
export function Sheet({ title, onClose, children, tall, bare, onSwipe, enter }: { title: string; onClose: () => void; children: ReactNode; tall?: boolean; bare?: boolean; onSwipe?: (dir: 1 | -1) => void; enter?: 1 | -1 }) {
  const start = useRef<{ x: number; y: number } | null>(null)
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
        className={`sheet${tall ? ' tall' : ''}${bare ? ' bare' : ''}${enter ? (enter > 0 ? ' enter-next' : ' enter-prev') : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={
          onSwipe &&
          ((e) => {
            // Kun swipe, der starter på dette ark (ikke i et ark eller en dialog ovenpå) og ikke i en vandret rulleliste
            const el = e.target as Element
            if (el.closest('[role="dialog"]') !== e.currentTarget || el.closest('.scroll, input, textarea')) return void (start.current = null)
            start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
          })
        }
        onTouchEnd={
          onSwipe &&
          ((e) => {
            const s0 = start.current
            start.current = null
            if (!s0) return
            const t = e.changedTouches[0]
            const dx = t.clientX - s0.x
            const dy = t.clientY - s0.y
            if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) onSwipe(dx < 0 ? 1 : -1)
          })
        }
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
