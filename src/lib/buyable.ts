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
