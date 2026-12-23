import { themeOf } from '../lib/themes'

/** Ikonet for et tema / en ret-type: tegnet ikon, når det findes, ellers emoji */
export function ThemeIcon({ id, className = 'theme-icon' }: { id: string; className?: string }) {
  const t = themeOf(id)
  if (!t) return null
  if (!t.icon) return <span className={`${className} emoji`} aria-hidden="true">{t.emoji}</span>
  return <img className={className} src={`${import.meta.env.BASE_URL}${t.icon}.webp`} alt="" loading="lazy" decoding="async" />
}
