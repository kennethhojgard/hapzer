import type { Receipt, ReceiptItem } from '../types'
import { basePriceOf, setLearnedPrices, type LearnedPrices, type PriceUnit } from '../lib/prices'
import { matchPriceKey } from './match'
import { sizeOf } from './parse'

/**
 * Husstandens egne priser ud fra kvitteringerne: hvad varerne faktisk koster pr. kg, l eller stk.
 * Madplanens prisoverslag bruger dem i stedet for standardpriserne, og over tid kan vi se,
 * hvordan priserne udvikler sig (inflation).
 */
export interface PriceObservation {
  key: string
  per: PriceUnit
  value: number
  date: string
  /** Hvad der blev betalt for linjen, bruges til at vægte */
  paid: number
}

/** Hvad én linje på bonen siger om prisen pr. enhed */
export function observe(item: ReceiptItem, date: string): PriceObservation | undefined {
  const key = item.key ?? matchPriceKey(item.text)
  if (!key || !(item.price > 0)) return undefined
  const base = basePriceOf(key)
  if (!base) return undefined
  let per: PriceUnit
  let value: number
  const size = sizeOf(item.text)
  if (item.unit === 'kg' && item.qty) {
    per = 'kg'
    value = item.price / item.qty
  } else if (size) {
    per = size.unit
    value = item.price / (size.amount * (item.unit === 'stk' && item.qty ? item.qty : 1))
  } else {
    const n = item.unit === 'stk' && item.qty ? item.qty : 1
    per = base.stk != null ? 'stk' : 'pak'
    value = item.price / n
  }
  // Mælk sælges i liter, men står i prislisten pr. liter eller kg; byt hvis kun den anden findes
  if (per === 'l' && base.l == null && base.kg != null) per = 'kg'
  else if (per === 'kg' && base.kg == null && base.l != null) per = 'l'
  const ref = base[per]
  if (ref == null) return undefined
  // Meget skæve priser er nok en læsefejl eller en forkert vare
  const ratio = value / ref
  if (ratio < 0.25 || ratio > 4) return undefined
  return { key, per, value, date, paid: item.price }
}

export function observations(receipts: Receipt[]): PriceObservation[] {
  const out: PriceObservation[] = []
  for (const r of receipts) for (const i of r.items) {
    const o = observe(i, r.date)
    if (o) out.push(o)
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

const daysBetween = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 86400000

const groupBy = (obs: PriceObservation[]) => {
  const g = new Map<string, PriceObservation[]>()
  for (const o of obs) {
    const k = `${o.key}|${o.per}`
    const list = g.get(k) ?? []
    list.push(o)
    g.set(k, list)
  }
  return g
}

/** Seneste pris pr. vare: medianen af de sidste 3 køb inden for et halvt år */
export function learnedPrices(obs: PriceObservation[], today: string): LearnedPrices {
  const out: LearnedPrices = {}
  for (const list of groupBy(obs).values()) {
    const recent = list.filter((o) => daysBetween(o.date, today) <= 183).slice(-3)
    if (!recent.length) continue
    const { key, per } = recent[0]
    ;(out[key] ??= {})[per] = median(recent.map((o) => o.value))
  }
  return out
}

export interface PriceChange {
  key: string
  per: PriceUnit
  first: number
  last: number
  /** 0.05 = 5 % dyrere */
  change: number
  since: string
}

export interface InflationReport {
  /** Vægtet prisudvikling for varer købt mindst to gange med mindst 4 ugers mellemrum */
  change?: number
  since?: string
  items: PriceChange[]
  /** Jeres priser i forhold til Hapzers standardpriser (vægtet) */
  vsStandard?: number
  /** Antal varer med egen pris */
  known: number
}

export function inflation(obs: PriceObservation[], today: string): InflationReport {
  const items: PriceChange[] = []
  let wSum = 0
  let cSum = 0
  let since: string | undefined
  let sSum = 0
  let sW = 0
  const groups = groupBy(obs)
  for (const list of groups.values()) {
    const { key, per } = list[0]
    const last = list[list.length - 1]
    const ref = basePriceOf(key)?.[per]
    const weight = list.reduce((s, o) => s + o.paid, 0)
    if (ref) {
      sSum += (last.value / ref - 1) * weight
      sW += weight
    }
    const first = list[0]
    if (list.length < 2 || daysBetween(first.date, last.date) < 28 || daysBetween(last.date, today) > 365) continue
    const change = last.value / first.value - 1
    items.push({ key, per, first: first.value, last: last.value, change, since: first.date })
    wSum += weight
    cSum += change * weight
    if (!since || first.date < since) since = first.date
  }
  items.sort((a, b) => b.change - a.change)
  return {
    change: wSum ? cSum / wSum : undefined,
    since,
    items,
    vsStandard: sW ? sSum / sW : undefined,
    known: groups.size,
  }
}

/** Forbrug pr. måned (YYYY-MM → kr.) for de sidste `months` måneder */
export function monthlySpend(receipts: Receipt[], now = new Date(), months = 6) {
  const out: { month: string; total: number }[] = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    out.push({ month: m, total: receipts.filter((r) => r.date.startsWith(m)).reduce((s, r) => s + r.total, 0) })
  }
  return out
}

/** Gennemsnitligt forbrug pr. uge de sidste 4 uger */
export function weeklySpend(receipts: Receipt[], today: string) {
  const recent = receipts.filter((r) => daysBetween(r.date, today) < 28 && r.date <= today)
  return recent.reduce((s, r) => s + r.total, 0) / 4
}

let last: Receipt[] | undefined
let lastDay = ''
/** Kaldes når data ændres. Billig når kvitteringerne er de samme */
export function applyReceiptPrices(receipts: Receipt[] | undefined, today: string) {
  if (receipts === last && today === lastDay) return
  last = receipts
  lastDay = today
  setLearnedPrices(receipts?.length ? learnedPrices(observations(receipts), today) : {})
}
