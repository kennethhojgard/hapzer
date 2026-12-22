import { Icon } from './Icon'

/** Farve efter tid: kort tid er mørkegrøn, lang tid mørkerød */
const steps: { max: number; color: string; label: string }[] = [
  { max: 20, color: '#1E6B34', label: 'hurtig' },
  { max: 35, color: '#4F7F1F', label: 'ret hurtig' },
  { max: 50, color: '#8A6A0A', label: 'mellem' },
  { max: 90, color: '#A8481A', label: 'tager tid' },
  { max: Infinity, color: '#8E1B1B', label: 'lang tid' },
]

/** 45 → "45 min", 100 → "1½ t", 150 → "2½ t", 240 → "4 t" */
export const timeLabel = (minutes: number) => {
  if (minutes < 90) return `${minutes} min`
  const h = Math.round(minutes / 30) / 2
  return `${Math.floor(h)}${h % 1 ? '½' : ''} t`
}

export const timeColor = (minutes: number) => steps.find((s) => minutes <= s.max)!

/** Tiden i en boks som køkkenet, farvet efter hvor hurtig retten er */
export function TimeChip({ minutes, small, ahead }: { minutes: number; small?: boolean; ahead?: boolean }) {
  const s = timeColor(minutes)
  return (
    <span className={`chip time-chip${small ? ' small' : ''}`} style={{ ['--t' as string]: s.color }} title={`${minutes} min, ${s.label}${ahead ? ', kræver forarbejde dagen før' : ''}`}>
      <Icon name="clock" size={small ? 14 : 16} /> {timeLabel(minutes)}
      {ahead && (
        <span className="time-ahead" aria-label="plus forarbejde dagen før">
          +
        </span>
      )}
    </span>
  )
}
