/**
 * Mængder på indkøbslisten: altid med enhed og rundet op til noget, man kan købe.
 * Opskrifter skaleres til husstandens portioner, så "1,95 gulerødder" bliver til "2 stk.",
 * og 430 g bliver til 450 g.
 */

const countUnits = ['dåse', 'dåser', 'glas', 'pakke', 'pakker', 'pk', 'pose', 'poser', 'bakke', 'bakker', 'bundt', 'skive', 'skiver', 'håndfuld', 'fed', 'spsk', 'tsk', 'knivspids', 'flaske', 'rulle', 'net']

const toBase: Record<string, { base: 'g' | 'ml'; factor: number }> = {
  g: { base: 'g', factor: 1 },
  gram: { base: 'g', factor: 1 },
  kg: { base: 'g', factor: 1000 },
  ml: { base: 'ml', factor: 1 },
  cl: { base: 'ml', factor: 10 },
  dl: { base: 'ml', factor: 100 },
  l: { base: 'ml', factor: 1000 },
  liter: { base: 'ml', factor: 1000 },
}

// Små rundingsfejl fra skaleringen (2,02 stk.) skal ikke give en ekstra vare
const ceil = (n: number, step: number) => Math.max(step, Math.ceil(n / step - 0.03) * step)

/** Rund en mængde op til noget man kan købe, og giv den altid en enhed */
export const buyable = (amount: number | undefined, unit: string | undefined): { amount?: number; unit?: string } => {
  const u = (unit ?? '').trim().toLowerCase().replace(/\.$/, '')
  if (amount == null || Number.isNaN(amount)) return { amount: undefined, unit: unit || undefined }
  const b = toBase[u]
  if (b) {
    const x = amount * b.factor
    if (b.base === 'g') {
      const g = x <= 100 ? ceil(x, 25) : x <= 500 ? ceil(x, 50) : x < 1000 ? ceil(x, 100) : ceil(x, 250)
      return g >= 1000 ? { amount: g / 1000, unit: 'kg' } : { amount: g, unit: 'g' }
    }
    const ml = x < 1000 ? ceil(x, 50) : ceil(x, 250)
    return ml >= 1000 ? { amount: ml / 1000, unit: 'l' } : ml >= 100 ? { amount: ml / 100, unit: 'dl' } : { amount: ml, unit: 'ml' }
  }
  if (!u || u === 'stk') return { amount: ceil(amount, 1), unit: 'stk.' }
  if (countUnits.includes(u)) return { amount: ceil(amount, 1), unit: u }
  // Ukendt enhed: rund op til hele
  return { amount: ceil(amount, 1), unit: u }
}

/**
 * Typiske pakkestørrelser i danske supermarkeder. Man kan ikke købe 50 g smør,
 * så listen viser den pakke, man skal tage, og hvor meget der bliver til overs.
 * Løse varer (frugt, grønt, kød fra slagteren) er ikke med.
 */
/** keep: dage en åbnet pakke holder i køleskabet. Uden keep holder varen længe (ris, pasta, smør, ost) */
type Pack = { re: RegExp; base: 'g' | 'ml' | 'stk' | 'skiver'; sizes: number[]; label?: string; keep?: number }
const PACKS: Pack[] = [
  { re: /^smør$|^usaltet smør$/, base: 'g', sizes: [250] },
  { re: /fløde/, base: 'ml', sizes: [250, 500], keep: 4 },
  { re: /creme fraiche/, base: 'ml', sizes: [200, 500], keep: 5 },
  { re: /^(let)?mælk$|^sødmælk$|^minimælk$|^skummetmælk$/, base: 'ml', sizes: [500, 1000], keep: 5 },
  { re: /yoghurt|skyr/, base: 'ml', sizes: [500, 1000], keep: 5 },
  { re: /kokosmælk/, base: 'ml', sizes: [400], keep: 3 },
  { re: /\bvin$|hvidvin|rødvin/, base: 'ml', sizes: [750], keep: 4 },
  { re: /^revet ost$|^revet mozzarella$|pizzaost/, base: 'g', sizes: [175, 400] },
  { re: /parmesan/, base: 'g', sizes: [100, 200] },
  { re: /^mozzarella$|mozzarellakugle/, base: 'g', sizes: [125], keep: 2 },
  { re: /feta/, base: 'g', sizes: [150, 200], keep: 5 },
  { re: /mascarpone|ricotta|hytteost|flødeost|philadelphia/, base: 'g', sizes: [250], keep: 3 },
  { re: /^hakket (okse|svine|kalv|lamme|kalve- og flæske|grise|kylling|kylling)|^hakket kød$|oksefars|svinefars/, base: 'g', sizes: [400, 500], keep: 2 },
  { re: /^bacon|baconskiver|baconterninger/, base: 'g', sizes: [150], keep: 5 },
  { re: /tørrede tomater|soltørrede tomater/, base: 'g', sizes: [280] },
  { re: /champignon/, base: 'g', sizes: [250], keep: 4 },
  { re: /cherrytomat/, base: 'g', sizes: [250, 500], keep: 5 },
  { re: /babyspinat|^spinat$/, base: 'g', sizes: [100, 200], keep: 3 },
  { re: /rucola/, base: 'g', sizes: [65], keep: 2 },
  { re: /^pasta$|spaghetti|penne|fusilli|tagliatelle|makaroni|lasagneplader/, base: 'g', sizes: [500] },
  { re: /^ris$|jasminris|basmatiris|risottoris/, base: 'g', sizes: [1000] },
  { re: /nudler/, base: 'g', sizes: [250] },
  { re: /^brød$|franskbrød|rugbrød|toastbrød/, base: 'skiver', sizes: [20], label: '1 brød', keep: 4 },
  { re: /^æg$/, base: 'stk', sizes: [6, 10, 15, 30] },
  { re: /tortilla/, base: 'stk', sizes: [8] },
  { re: /^frosne ærter$|^ærter$|^majs$/, base: 'g', sizes: [450] },
  { re: /pinjekerner/, base: 'g', sizes: [70] },
  { re: /^kikærter$|kidneybønner|sorte bønner|hvide bønner|^hakkede tomater$|flåede tomater/, base: 'g', sizes: [400], keep: 3 },
]

const baseOf = (amount: number, unit: string): { x: number; base: Pack['base'] } | undefined => {
  const u = unit.trim().toLowerCase().replace(/\.$/, '')
  const b = toBase[u]
  if (b) return { x: amount * b.factor, base: b.base }
  if (!u || u === 'stk') return { x: amount, base: 'stk' }
  if (u === 'skive' || u === 'skiver') return { x: amount, base: 'skiver' }
  return undefined
}

const fmt = (x: number, base: Pack['base']) =>
  base === 'g' ? (x >= 1000 ? `${String(+(x / 1000).toFixed(2)).replace('.', ',')} kg` : `${x} g`)
  : base === 'ml' ? (x >= 1000 ? `${String(+(x / 1000).toFixed(2)).replace('.', ',')} l` : x >= 100 ? `${String(x / 100).replace('.', ',')} dl` : `${x} ml`)
  : base === 'skiver' ? `${x} skiver` : `${x} stk.`

/**
 * Den pakke man skal købe, når varen kun fås i faste størrelser.
 * buy er fx "250 g" eller "2 × 500 g", rest fx "200 g" (kun hvis en del bliver til overs).
 */
export const packFor = (name: string, amount: number | undefined, unit: string | undefined): { buy: string; rest?: string; restX?: number; key?: string; keep?: number } | undefined => {
  if (amount == null || Number.isNaN(amount)) return undefined
  const n = name.trim().toLowerCase()
  const p = PACKS.find((q) => q.re.test(n))
  const b = p && baseOf(amount, unit ?? '')
  if (!p || !b || b.base !== p.base) return undefined
  const need = b.x
  const big = p.sizes[p.sizes.length - 1]
  const one = p.sizes.find((s) => s >= need * 0.97)
  const count = one ? 1 : Math.ceil(need / big - 0.03)
  const size = one ?? big
  const total = count * size
  const buy = p.label && count === 1 ? p.label : p.label ? `${count} ${p.label.replace(/^1 /, '')}` : count > 1 ? `${count} × ${fmt(size, p.base)}` : fmt(size, p.base)
  const left = total - need
  // Små rester (under en femtedel af en pakke) er ikke værd at nævne
  if (left < size * 0.2) return { buy }
  const restX = p.base === 'skiver' || p.base === 'stk' ? Math.floor(left) : Math.round(left / 25) * 25
  return restX > 0 ? { buy, rest: fmt(restX, p.base), restX, key: p.re.source, keep: p.keep } : { buy }
}

/** Varer i faste pakker: hvilken pakketype (key), hvor meget der skal bruges (x) og pakkernes størrelser */
export const packNeed = (name: string, amount: number | undefined, unit: string | undefined): { key: string; x: number; sizes: number[]; keep?: number } | undefined => {
  if (amount == null || Number.isNaN(amount)) return undefined
  const p = PACKS.find((q) => q.re.test(name.trim().toLowerCase()))
  const b = p && baseOf(amount, unit ?? '')
  if (!p || !b || b.base !== p.base) return undefined
  return { key: p.re.source, x: b.x, sizes: p.sizes, keep: p.keep }
}

/** Hvor meget der er tilbage af de pakker, man har købt for at dække et samlet forbrug */
export const packLeft = (need: number, sizes: number[]) => {
  if (need <= 0) return 0
  const big = sizes[sizes.length - 1]
  const one = sizes.find((s) => s >= need * 0.97)
  return (one ?? Math.ceil(need / big - 0.03) * big) - need
}
