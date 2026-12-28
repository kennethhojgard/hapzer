import { timeColor, timeLabel } from '../lib/timeLabel'
import { Icon } from './Icon'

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
