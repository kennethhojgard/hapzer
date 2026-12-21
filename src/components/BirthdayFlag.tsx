import { useData } from '../store'
import { birthdayLabel, birthdaysOn } from '../lib/birthdays'

/** Lille dannebrog på en flagstang */
export function FlagIcon({ size = 18 }: { size?: number }) {
  return (
    <svg className="flag-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="2" width="1.8" height="20" rx=".9" fill="currentColor" opacity=".55" />
      <rect x="4.8" y="3" width="16" height="11" rx="1" fill="#C8102E" />
      <rect x="9.3" y="3" width="2.2" height="11" fill="#fff" />
      <rect x="4.8" y="7.4" width="16" height="2.2" fill="#fff" />
    </svg>
  )
}

export function useBirthdays(dateKey: string) {
  const people = useData((d) => d.settings.people)
  const fromCalendar = useData((d) => d.settings.birthdays)
  return birthdaysOn(dateKey, people, fromCalendar)
}

/** Flag og navn i dagens kort: "Anna fylder 40" */
export function BirthdayLine({ dateKey }: { dateKey: string }) {
  const list = useBirthdays(dateKey)
  if (!list.length) return null
  return (
    <p className="birthday-line">
      <FlagIcon />
      <span>{birthdayLabel(list)}</span>
    </p>
  )
}

/** Kun flaget, til månedsoversigten */
export function BirthdayMini({ dateKey }: { dateKey: string }) {
  const list = useBirthdays(dateKey)
  if (!list.length) return null
  return (
    <span className="birthday-mini" title={birthdayLabel(list)}>
      <FlagIcon size={14} />
    </span>
  )
}
