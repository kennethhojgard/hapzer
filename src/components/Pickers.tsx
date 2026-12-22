import { useState } from 'react'
import { Icon } from './Icon'
import './pickers.css'

const MONTHS = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december']
const SHORT = ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.', 'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.']
const pad = (n: number) => String(n).padStart(2, '0')
const keyOf = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`

/** Et lille klokkeslæt-felt i appens eget design i stedet for telefonens ur. Tryk åbner timer og minutter lige under */
export function TimeField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label?: string }) {
  const [open, setOpen] = useState(false)
  const [h, m] = (value || '00:00').split(':').map(Number)
  const minutes = [0, 15, 30, 45].includes(m) ? [0, 15, 30, 45] : [0, 15, 30, 45, m].sort((a, b) => a - b)
  return (
    <div className="picker">
      <button type="button" className={`picker-btn${open ? ' open' : ''}`} aria-expanded={open} aria-label={label ?? 'Vælg tidspunkt'} onClick={() => setOpen(!open)}>
        <Icon name="clock" size={18} />
        <span>{`${pad(h)}.${pad(m)}`}</span>
      </button>
      {open && (
        <div className="picker-pop" onClick={(e) => e.preventDefault()}>
          <span className="picker-label">Time</span>
          <div className="picker-grid hours">
            {Array.from({ length: 24 }, (_, i) => (
              <button type="button" key={i} className={i === h ? 'on' : ''} onClick={() => onChange(`${pad(i)}:${pad(m)}`)}>
                {pad(i)}
              </button>
            ))}
          </div>
          <span className="picker-label">Minut</span>
          <div className="picker-grid minutes">
            {minutes.map((x) => (
              <button type="button" key={x} className={x === m ? 'on' : ''} onClick={() => { onChange(`${pad(h)}:${pad(x)}`); setOpen(false) }}>
                .{pad(x)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/** Dato i appens eget design. Tryk på måneden for at vælge år og måned hurtigt (fx fødselsdage) */
export function DateField({
  value,
  onChange,
  min,
  max,
  placeholder = 'Vælg dato',
  clearable,
  label,
}: {
  value: string
  onChange: (v: string) => void
  min?: string
  max?: string
  placeholder?: string
  clearable?: boolean
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const today = new Date()
  const start = value ? new Date(value + 'T12:00') : max && max < keyOf(today.getFullYear(), today.getMonth(), today.getDate()) ? new Date(max + 'T12:00') : today
  const [view, setView] = useState({ y: start.getFullYear(), m: start.getMonth() })
  const [mode, setMode] = useState<'days' | 'years' | 'months'>('days')
  const ok = (k: string) => (!min || k >= min) && (!max || k <= max)
  const shown = value ? (() => { const d = new Date(value + 'T12:00'); return `${d.getDate()}. ${SHORT[d.getMonth()]} ${d.getFullYear()}` })() : placeholder

  const first = new Date(view.y, view.m, 1)
  const lead = (first.getDay() + 6) % 7
  const days = new Date(view.y, view.m + 1, 0).getDate()
  const move = (n: number) => setView(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const minY = min ? +min.slice(0, 4) : today.getFullYear() - 100
  const maxY = max ? +max.slice(0, 4) : today.getFullYear() + 5
  const years = Array.from({ length: maxY - minY + 1 }, (_, i) => maxY - i)

  return (
    <div className="picker">
      <button type="button" className={`picker-btn date${open ? ' open' : ''}${value ? '' : ' empty'}`} aria-expanded={open} aria-label={label ?? 'Vælg dato'} onClick={() => { setOpen(!open); setMode('days') }}>
        <Icon name="kalender" size={18} />
        <span>{shown}</span>
      </button>
      {open && (
        <div className="picker-pop" onClick={(e) => e.preventDefault()}>
          <div className="cal-head">
            <button type="button" className="icon-btn" aria-label="Forrige måned" onClick={() => move(-1)} disabled={mode !== 'days'}>
              <Icon name="chevronLeft" size={18} />
            </button>
            <button type="button" className="cal-title" onClick={() => setMode(mode === 'days' ? 'years' : 'days')}>
              {MONTHS[view.m]} {view.y} <span aria-hidden>▾</span>
            </button>
            <button type="button" className="icon-btn" aria-label="Næste måned" onClick={() => move(1)} disabled={mode !== 'days'}>
              <Icon name="chevronRight" size={18} />
            </button>
          </div>
          {mode === 'years' && (
            <div className="picker-grid years">
              {years.map((y) => (
                <button type="button" key={y} className={y === view.y ? 'on' : ''} onClick={() => { setView({ y, m: view.m }); setMode('months') }}>
                  {y}
                </button>
              ))}
            </div>
          )}
          {mode === 'months' && (
            <div className="picker-grid months">
              {SHORT.map((s, i) => (
                <button type="button" key={s} className={i === view.m ? 'on' : ''} onClick={() => { setView({ y: view.y, m: i }); setMode('days') }}>
                  {s}
                </button>
              ))}
            </div>
          )}
          {mode === 'days' && (
            <div className="cal-grid">
              {['ma', 'ti', 'on', 'to', 'fr', 'lø', 'sø'].map((d) => (
                <span key={d} className="cal-dow">{d}</span>
              ))}
              {Array.from({ length: lead }, (_, i) => <span key={'x' + i} />)}
              {Array.from({ length: days }, (_, i) => {
                const k = keyOf(view.y, view.m, i + 1)
                const isToday = k === keyOf(today.getFullYear(), today.getMonth(), today.getDate())
                return (
                  <button type="button" key={k} disabled={!ok(k)} className={`${k === value ? 'on' : ''}${isToday ? ' today' : ''}`} onClick={() => { onChange(k); setOpen(false) }}>
                    {i + 1}
                  </button>
                )
              })}
            </div>
          )}
          {clearable && value && (
            <button type="button" className="text-btn" onClick={() => { onChange(''); setOpen(false) }}>
              Fjern dato
            </button>
          )}
        </div>
      )}
    </div>
  )
}
