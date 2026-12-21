import type { ReceiptItem } from '../types'

/**
 * Læser teksten fra en dansk kassebon (fra OCR eller indsat) og finder varelinjer,
 * total, dato og butik. Bonerne ser forskellige ud, så alt kan rettes bagefter.
 */
export interface ParsedReceipt {
  store?: string
  /** YYYY-MM-DD */
  date?: string
  total?: number
  items: ReceiptItem[]
}

const STORES: [RegExp, string][] = [
  [/netto/i, 'Netto'],
  [/f[øo0]tex/i, 'Føtex'],
  [/bilka/i, 'Bilka'],
  [/rema\s*1000|rema/i, 'Rema 1000'],
  [/lidl/i, 'Lidl'],
  [/kvickly/i, 'Kvickly'],
  [/superbrugsen/i, 'SuperBrugsen'],
  [/dagli.?brugsen/i, "Dagli'Brugsen"],
  [/coop\s*365|365\s*discount/i, 'Coop 365'],
  [/meny/i, 'Meny'],
  [/spar\b/i, 'Spar'],
  [/l[øo]vbjerg/i, 'Løvbjerg'],
  [/aldi/i, 'Aldi'],
  [/nemlig/i, 'Nemlig.com'],
  [/irma/i, 'Irma'],
  [/brugsen/i, 'Brugsen'],
]

const TOTAL_WORDS = /\b(total|i alt|ialt|at betale|til betaling|beløb|sum)\b/i
const SKIP_WORDS =
  /(subtotal|moms|dankort|visa|master\s*card|mobile\s*pay|mobilepay|kontant|byttepenge|retur|betalt|kortnr|kort\b|terminal|ekspedient|kasse|bon\s*nr|cvr|tlf|telefon|antal varer|saldo|point|du spare|sparet|i alt spare|rabat i alt|æ?ndret|kvittering|godkendt|aut\.?\s*kode|ref\.?\s*nr|åbningstid|tak for|velkommen|www\.|@)/i
const DISCOUNT = /(rabat|tilbud|mængderabat|medlemsrabat|kupon|bonus)/i
const DEPOSIT = /\bpant\b/i

/** Beløb sidst på linjen, fx "45,00", "1.234,50", "-5,00", "12.95 A" */
const PRICE_END = /(-?\s?\d{1,3}(?:[. ]\d{3})*[.,]\d{2})\s*-?\s*(?:kr\.?|dkk|[a-c])?\s*$/i
/** "2 x 12,95" eller "2 stk à 12,95" */
const QTY = /(\d+)\s*(?:stk\.?)?\s*[x×*à@]\s*(\d+[.,]\d{2})/i
/** "0,842 kg x 18,00" */
const WEIGHT = /(\d+[.,]\d{1,3})\s*kg\s*[x×*à@]\s*(\d+[.,]\d{2})/i
/** Størrelse i varenavnet, fx "500G", "1L", "1,5 KG" */
const SIZE = /(\d+(?:[.,]\d+)?)\s*(kg|g|gr|l|ltr|cl|ml)\b/i

export const toNumber = (s: string) => {
  const t = s.replace(/\s/g, '')
  // "1.234,50" → 1234.50, "12.95" → 12.95
  if (/,\d{2}$/.test(t)) return Number(t.replace(/\./g, '').replace(',', '.'))
  return Number(t.replace(/,/g, ''))
}

/** Typiske OCR-fejl i tal: O→0, l/I→1, S→5 når de står mellem cifre */
const fixDigits = (line: string) =>
  line
    .replace(/(?<=\d)[Oo](?=[\d,.])/g, '0')
    .replace(/(?<=[\d,.])[Oo](?=\d|\b)/g, '0')
    .replace(/(?<=\d)[lI](?=\d)/g, '1')
    .replace(/(\d)\s*,\s*(\d{2})\b/g, '$1,$2')

const cleanName = (s: string) =>
  s
    .replace(/[|_*#=~]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s.:-]+|[\s.:-]+$/g, '')
    .trim()

/** Mængde og enhed ud fra størrelsen i navnet, fx "MÆLK 1L" → 1 l */
export function sizeOf(text: string): { amount: number; unit: 'kg' | 'l' } | undefined {
  const m = text.match(SIZE)
  if (!m) return undefined
  const n = Number(m[1].replace(',', '.'))
  if (!n) return undefined
  const u = m[2].toLowerCase()
  if (u === 'kg') return { amount: n, unit: 'kg' }
  if (u === 'g' || u === 'gr') return { amount: n / 1000, unit: 'kg' }
  if (u === 'l' || u === 'ltr') return { amount: n, unit: 'l' }
  if (u === 'cl') return { amount: n / 100, unit: 'l' }
  return { amount: n / 1000, unit: 'l' }
}

function findDate(text: string): string | undefined {
  const m = text.match(/\b(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{2,4})\b/)
  if (m) {
    const d = Number(m[1])
    const mo = Number(m[2])
    let y = Number(m[3])
    if (y < 100) y += 2000
    if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12 && y >= 2020 && y <= 2100)
      return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  }
  const iso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/)
  return iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : undefined
}

export function parseReceipt(raw: string): ParsedReceipt {
  const lines = raw.split(/\r?\n/).map((l) => fixDigits(l.trim())).filter(Boolean)
  const out: ParsedReceipt = { items: [] }
  for (const l of lines.slice(0, 8)) {
    const s = STORES.find(([re]) => re.test(l))
    if (s) {
      out.store = s[1]
      break
    }
  }
  out.store ??= STORES.find(([re]) => re.test(raw))?.[1]
  out.date = findDate(raw)

  let pendingName: string | undefined
  let totals: number[] = []
  let stopped = false

  for (const line of lines) {
    const pm = line.match(PRICE_END)
    const price = pm ? toNumber(pm[1]) : undefined
    const before = pm ? line.slice(0, pm.index).trim() : line

    if (TOTAL_WORDS.test(line) && !/subtotal/i.test(line)) {
      if (price != null && price > 0) totals.push(price)
      // Efter totalen kommer betaling og moms, ikke flere varer
      if (price != null) stopped = true
      pendingName = undefined
      continue
    }
    if (stopped) continue
    if (SKIP_WORDS.test(line)) {
      pendingName = undefined
      continue
    }

    const weight = line.match(WEIGHT)
    const qty = weight ? null : line.match(QTY)

    if (price == null) {
      // En linje med kun tekst: varenavnet står ofte over "2 x 12,95"
      const name = cleanName(line)
      if (/[a-zæøå]{3,}/i.test(name) && !weight && !qty) pendingName = name
      continue
    }

    // Rabat og negative beløb trækkes fra varen ovenover
    if (price < 0 || (DISCOUNT.test(before) && out.items.length)) {
      const last = out.items[out.items.length - 1]
      if (last) last.price = Math.max(0, Math.round((last.price - Math.abs(price)) * 100) / 100)
      pendingName = undefined
      continue
    }
    if (DEPOSIT.test(before)) {
      pendingName = undefined
      continue
    }

    let name = cleanName(
      before
        .replace(WEIGHT, '')
        .replace(QTY, '')
        .replace(/kr\.?\s*\/\s*kg/i, ''),
    )
    const nameIsReal = /[a-zæøå]{3,}/i.test(name)
    if (!nameIsReal) {
      if (!pendingName) continue
      name = pendingName
    } else if ((weight || qty) && pendingName && name.length < 4) {
      name = pendingName
    }
    pendingName = undefined

    const item: ReceiptItem = { text: name, price: Math.round(price * 100) / 100 }
    if (weight) {
      item.qty = Number(weight[1].replace(',', '.'))
      item.unit = 'kg'
    } else if (qty) {
      item.qty = Number(qty[1])
      item.unit = 'stk'
    }
    out.items.push(item)
  }

  if (totals.length) out.total = Math.max(...totals)
  return out
}

export const sumItems = (items: ReceiptItem[]) => Math.round(items.reduce((s, i) => s + (i.price || 0), 0) * 100) / 100
