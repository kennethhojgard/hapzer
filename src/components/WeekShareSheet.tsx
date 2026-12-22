import { useEffect, useMemo, useState } from 'react'
import type { MealPlan, Recipe } from '../types'
import { dayName, fromKey, weekNumber } from '../lib/dates'
import { monthNamesLong } from '../lib/season'
import { cookMinutesOn } from '../lib/leftovers'
import { Sheet } from './Sheet'
import { Icon } from './Icon'
import { showAlert } from './Dialog'

interface Row {
  day: string
  date: string
  title: string
  meta: string
  muted: boolean
}

const timeLabel = (m: number) => (m < 90 ? `${m} min` : `${Math.floor(Math.round(m / 30) / 2)}${(Math.round(m / 30) / 2) % 1 ? '½' : ''} t`)
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function weekRows(keys: string[], plan: MealPlan, byId: Map<string, Recipe>): Row[] {
  return keys.map((k) => {
    const d = fromKey(k)
    const m = plan[k]
    const r = m?.recipeId ? byId.get(m.recipeId) : undefined
    const title = r ? r.title : m?.away ? 'Ude at spise' : m?.note || '–'
    return { day: cap(dayName(d)), date: `${d.getDate()}/${d.getMonth() + 1}`, title, meta: r ? timeLabel(cookMinutesOn(r, k, plan, byId)) : '', muted: !r }
  })
}

export const weekTitle = (keys: string[]) => {
  const a = fromKey(keys[0])
  const b = fromKey(keys[keys.length - 1])
  const range = a.getMonth() === b.getMonth() ? `${a.getDate()}.–${b.getDate()}. ${monthNamesLong[b.getMonth()]}` : `${a.getDate()}. ${monthNamesLong[a.getMonth()]} – ${b.getDate()}. ${monthNamesLong[b.getMonth()]}`
  return { week: `Uge ${weekNumber(a)}`, range }
}

const FONT = "'Plus Jakarta Sans', system-ui, sans-serif"

/** Del ord i linjer, der kan være i bredden. Højst maxLines linjer, resten bliver til … */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number) {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const t = line ? `${line} ${w}` : w
    if (ctx.measureText(t).width <= width) line = t
    else {
      if (line) lines.push(line)
      line = w
    }
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const cut = lines.slice(0, maxLines)
    let last = cut[maxLines - 1]
    while (ctx.measureText(last + ' …').width > width && last.includes(' ')) last = last.slice(0, last.lastIndexOf(' '))
    cut[maxLines - 1] = last + ' …'
    return cut
  }
  return lines
}

/** Tegn ugens madplan som et billede (1080 × 1350, passer til telefon og print) */
async function drawWeek(rows: Row[], title: { week: string; range: string }): Promise<HTMLCanvasElement> {
  await document.fonts?.ready
  const W = 1080
  const H = 1350
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#F6F4DC'
  ctx.fillRect(0, 0, W, H)
  // Top
  ctx.fillStyle = '#266533'
  ctx.fillRect(0, 0, W, 230)
  ctx.fillStyle = '#C9D96A'
  ctx.font = `700 34px ${FONT}`
  ctx.fillText('MADPLAN', 72, 92)
  ctx.fillStyle = '#F6F4DC'
  ctx.font = `800 76px ${FONT}`
  ctx.fillText(title.week, 72, 172)
  ctx.font = `500 34px ${FONT}`
  ctx.textAlign = 'right'
  ctx.fillText(title.range, W - 72, 172)
  ctx.textAlign = 'left'
  // Dage
  const top = 270
  const rowH = (H - top - 90) / rows.length
  rows.forEach((r, i) => {
    const y = top + i * rowH
    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.roundRect(56, y, W - 112, rowH - 16, 28)
    ctx.fill()
    ctx.fillStyle = '#266533'
    ctx.font = `800 34px ${FONT}`
    ctx.fillText(r.day, 92, y + 56)
    ctx.fillStyle = '#6B7468'
    ctx.font = `500 28px ${FONT}`
    ctx.fillText(r.date, 92, y + 96)
    ctx.fillStyle = r.muted ? '#6B7468' : '#172219'
    ctx.font = `${r.muted ? 500 : 700} 36px ${FONT}`
    const lines = wrap(ctx, r.title, W - 112 - 300 - 150, 2)
    const lineY = y + (rowH - 16) / 2 - ((lines.length - 1) * 44) / 2 + 12
    lines.forEach((l, j) => ctx.fillText(l, 300, lineY + j * 44))
    if (r.meta) {
      ctx.fillStyle = '#6B7468'
      ctx.font = `600 28px ${FONT}`
      ctx.textAlign = 'right'
      ctx.fillText(r.meta, W - 92, y + (rowH - 16) / 2 + 10)
      ctx.textAlign = 'left'
    }
  })
  ctx.fillStyle = '#6B7468'
  ctx.font = `600 26px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText('Hapzer', W / 2, H - 36)
  return c
}

/** Ugens madplan som et billede, man kan dele med familien eller printe til køleskabet */
export function WeekShareSheet({ keys, plan, byId, onClose }: { keys: string[]; plan: MealPlan; byId: Map<string, Recipe>; onClose: () => void }) {
  const rows = useMemo(() => weekRows(keys, plan, byId), [keys, plan, byId])
  const title = useMemo(() => weekTitle(keys), [keys])
  const [url, setUrl] = useState<string>()
  const [blob, setBlob] = useState<Blob>()

  useEffect(() => {
    let alive = true
    void drawWeek(rows, title).then((c) =>
      c.toBlob((b) => {
        if (!alive || !b) return
        setBlob(b)
        setUrl(URL.createObjectURL(b))
      }, 'image/png'),
    )
    return () => {
      alive = false
    }
  }, [rows, title])
  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url])

  const name = `madplan-${title.week.toLowerCase().replace(' ', '-')}.png`
  const share = async () => {
    if (!blob) return
    const file = new File([blob], name, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `Madplan ${title.week}` })
      } catch {
        /* Delingen blev lukket */
      }
      return
    }
    download()
  }
  const download = () => {
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
  }
  const print = () => {
    if (!url) return
    // Print kun billedet, i en usynlig ramme, så resten af appen ikke kommer med
    const frame = document.createElement('iframe')
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'
    document.body.appendChild(frame)
    const doc = frame.contentDocument
    if (!doc) {
      void showAlert('Print virker ikke her. Gem billedet, og print det i stedet.')
      return
    }
    doc.open()
    doc.write(`<!doctype html><title>Madplan ${title.week}</title><style>@page{margin:10mm}html,body{margin:0}img{width:100%;height:auto;display:block}</style><img src="${url}">`)
    doc.close()
    const img = doc.querySelector('img')!
    const go = () => {
      frame.contentWindow?.focus()
      frame.contentWindow?.print()
      setTimeout(() => frame.remove(), 1000)
    }
    if (img.complete) go()
    else img.onload = go
  }

  return (
    <Sheet title={`Del madplanen for ${title.week.toLowerCase()}`} onClose={onClose}>
      {url ? <img className="week-share-img" src={url} alt={`Madplan for ${title.week}`} /> : <p className="hint">Laver billedet …</p>}
      <div className="sheet-footer">
        <button className="btn secondary" onClick={print} disabled={!url}>
          <Icon name="print" size={18} /> Print
        </button>
        <button className="btn primary" onClick={() => void share()} disabled={!blob}>
          <Icon name="share" size={18} /> Del billede
        </button>
      </div>
      <button className="text-btn center" onClick={download} disabled={!url}>
        Gem billedet på telefonen
      </button>
    </Sheet>
  )
}
