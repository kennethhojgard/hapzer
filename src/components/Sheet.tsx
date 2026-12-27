import { useEffect, type ReactNode } from 'react'
import { Icon } from './Icon'

/** Bundark (modal der glider op fra bunden) */
/** tall: arket har altid fuld højde, så det ikke hopper, når indholdet skifter (fx faner) */
/** bare: ingen top med titel og luk-knap, så indholdet (fx et billede) kan gå helt til kanten. Indholdet har selv en luk-knap */
export function Sheet({ title, onClose, children, tall, bare }: { title: string; onClose: () => void; children: ReactNode; tall?: boolean; bare?: boolean }) {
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
    <div className="sheet-backdrop" onClick={onClose}>
      <div className={`sheet${tall ? ' tall' : ''}${bare ? ' bare' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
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
