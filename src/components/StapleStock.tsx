import type { ReactNode } from 'react'
import { useData, addShoppingItem, removeShoppingItem } from '../store'
import { cap, parseIngredientLine } from '../lib/ingredients'
import { foodStaples, placeOf, stapleAisle, stapleIcon, stapleName, type HomePlace } from '../lib/staples'
import type { Staple } from '../types'
import { askConfirm } from './Dialog'
import { Icon } from './Icon'
import { IngredientIcon } from './IngredientIcon'

/** Basisvarer på indkøbslisten (ikke krydset af), efter navn → varens id */
export function useListedStaples() {
  const items = useData((d) => d.shopping)
  return new Map(items.filter((i) => !i.checked).map((i) => [i.name.toLowerCase(), i.id]))
}

/** Fødevare-basisvarer, I har derhjemme: alle dem, der ikke står på indkøbslisten */
export function useStaplesAtHome(): string[] {
  const settings = useData((d) => d.settings)
  const listed = useListedStaples()
  return foodStaples(settings).map((x) => stapleName(x.line)).filter((n) => !listed.has(n))
}

/** Hvor mange ting I har et sted: det I selv har skrevet + basisvarerne der, som ikke står på indkøbslisten */
export function useHomeCount(place: HomePlace, words: string[]): number {
  const settings = useData((d) => d.settings)
  const listed = useListedStaples()
  const staples = foodStaples(settings).filter((x) => placeOf(x) === place).map((x) => stapleName(x.line))
  return words.length + staples.filter((n) => !listed.has(n) && !words.includes(n)).length
}

/** Spørg, om det, der er sluppet op, skal på indkøbslisten */
export async function askToBuy(name: string, add: () => void) {
  const ok = await askConfirm(`Er I løbet tør for ${name}? Skal det på indkøbslisten?`, { ok: 'Ja, sæt på listen', cancel: 'Nej tak', danger: false })
  if (ok) add()
}

/**
 * Basisvarerne i Derhjemme. Står en basisvare ikke på indkøbslisten, har I den.
 * Tryk på den, når den slipper op, så kan den komme på listen. Det er de samme varer som under Basisvarer.
 */
export function StapleStock({ place, skip = [], lead, onClear, subs, heading }: {
  place: HomePlace
  skip?: string[]
  lead?: ReactNode[]
  onClear?: () => void
  /** Kun basisvarer fra disse undergrupper (fx krydderier), så skabet kan deles op */
  subs?: (sub: string) => boolean
  /** Overskrift i stedet for "Det har I" */
  heading?: string
}) {
  const settings = useData((d) => d.settings)
  const listed = useListedStaples()
  const mine = foodStaples(settings).filter((x) => placeOf(x) === place && (!subs || subs(x.sub ?? '')) && !skip.includes(stapleName(x.line)))
  if (!mine.length && !lead?.length) return null
  const have = mine.filter((x) => !listed.has(stapleName(x.line)))
  const out = mine.filter((x) => listed.has(stapleName(x.line)))

  const buy = (st: Staple) => {
    const ing = parseIngredientLine(st.line)
    void askToBuy(ing.name, () => addShoppingItem({ name: ing.name, amount: ing.amount, unit: ing.unit, aisle: stapleAisle(st) }))
  }

  return (
    <>
      {heading ? (
        <h4 className="fridge-section">{heading}</h4>
      ) : lead ? (
        <p className="fridge-sub">Det har I · tryk, når noget slipper op</p>
      ) : (
        <p className="fridge-sub">Basisvarer I har · tryk, når noget slipper op</p>
      )}
      {have.length > 0 || lead?.length ? (
        <div className="fridge-items">
          {lead}
          {have.map((st) => {
            const n = stapleName(st.line)
            return (
              <button key={st.line} className="fridge-item" onClick={() => buy(st)} aria-label={`${n} er sluppet op`}>
                <IngredientIcon name={n} icon={stapleIcon(n)} size="small" />
                <span>{cap(n)}</span>
              </button>
            )
          })}
          {onClear && !!lead?.length && (
            <button className="text-btn small" onClick={onClear}>
              Ryd det tilføjede
            </button>
          )}
        </div>
      ) : (
        <p className="hint">Alle basisvarerne her står på indkøbslisten.</p>
      )}
      {out.length > 0 && (
        <>
          <p className="fridge-sub">På indkøbslisten</p>
          <div className="fridge-items">
            {out.map((st) => {
              const n = stapleName(st.line)
              return (
                <button key={st.line} className="fridge-item add" onClick={() => removeShoppingItem(listed.get(n)!)} aria-label={`I har ${n} alligevel`}>
                  <IngredientIcon name={n} icon={stapleIcon(n)} size="small" />
                  <span>{cap(n)}</span>
                  <Icon name="check" size={14} />
                </button>
              )
            })}
          </div>
        </>
      )}
    </>
  )
}

/** "Du har pasta derhjemme. Vil du bruge det i stedet for fusilli?" Giver de navne, der byttes */
export async function askUseInstead(swaps: Map<string, string>): Promise<Set<string>> {
  const yes = new Set<string>()
  for (const [name, parent] of swaps) {
    const n = name.toLowerCase()
    const ok = await askConfirm(`Du har ${parent} derhjemme. Vil du bruge det i stedet for ${n}?`, { ok: `Ja, brug ${parent}`, cancel: `Nej, køb ${n}`, danger: false })
    if (ok) yes.add(name)
  }
  return yes
}
