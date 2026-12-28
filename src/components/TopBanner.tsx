import type { ReactNode } from 'react'
import kalender from '../assets/banners/kalender.webp'
import opskrifter from '../assets/banners/opskrifter.webp'
import indkob from '../assets/banners/indkob.webp'
import profil from '../assets/banners/profil.webp'
import budget from '../assets/banners/budget.webp'
import { HapsButton } from './Haps'

const images = { kalender, opskrifter, indkob, profil, budget } as const

/** Illustreret topbanner øverst på hver fane, med overskrift og evt. knapper */
export function TopBanner({
  image,
  eyebrow,
  title,
  subtitle,
  actions,
  topActions,
}: {
  image: keyof typeof images
  eyebrow?: string
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  /** Firkantede knapper øverst til højre i billedet */
  topActions?: ReactNode
}) {
  return (
    <header className={`top-banner banner-${image}`}>
      <img className="top-banner-img" src={images[image]} alt="" aria-hidden="true" />
      <div className="top-banner-haps">
        <HapsButton />
      </div>
      {topActions && <div className="top-banner-top">{topActions}</div>}
      <div className="top-banner-content">
        <div className="top-banner-text">
          {eyebrow && <p className="top-banner-eyebrow">{eyebrow}</p>}
          <h1>{title}</h1>
          {subtitle && <p className="top-banner-sub">{subtitle}</p>}
        </div>
        {actions && <div className="top-banner-actions">{actions}</div>}
      </div>
    </header>
  )
}
