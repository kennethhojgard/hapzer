import { useMemo, useState } from 'react'
import { setRecipeList } from '../lib/recipeNav'
import type { Ingredient, Recipe } from '../types'
import { Sheet } from './Sheet'
import { IngredientIcon } from './IngredientIcon'
import { RecipeCard } from './RecipeCard'
import { dailyReference, foodFor } from '../data/foods'
import { ingredientNutrients } from '../lib/foodNutrition'
import { allergenLabel, ingredientAllergens } from '../lib/allergens'
import { formatAmount, inPantry } from '../lib/ingredients'
import { keepsLong, placeLabel, shelfLife } from '../lib/shelfLife'
import { ingredientSeason, monthNamesLong, monthSpan, seasonYear } from '../lib/season'
import { basePriceOf, findBase, offerFor, priceIngredient, type PriceUnit } from '../lib/prices'
import { packFor } from '../lib/buyable'
import { ingredientIconSlug } from '../lib/ingredientIcons'
import { isLeftoverDish } from '../lib/leftovers'
import { pantryOf, useData, useRecipes, useSuitable } from '../store'
import { Icon } from './Icon'
import './household.css'

const fmt = (n: number, digits = 1) => n.toLocaleString('da-DK', { maximumFractionDigits: n >= 10 ? 0 : digits })
const kr = (n: number) => `${n < 10 ? fmt(n, 1) : Math.round(n).toLocaleString('da-DK')} kr.`
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

const macros: { key: 'kcal' | 'protein' | 'fat' | 'carbs'; label: string; unit: string }[] = [
  { key: 'kcal', label: 'Energi', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'fat', label: 'Fedt', unit: 'g' },
  { key: 'carbs', label: 'Kulhydrat', unit: 'g' },
]
const micros: { key: keyof typeof dailyReference; label: string; unit: string }[] = [
  { key: 'fiber', label: 'Kostfibre', unit: 'g' },
  { key: 'vitC', label: 'C-vitamin', unit: 'mg' },
  { key: 'vitD', label: 'D-vitamin', unit: 'µg' },
  { key: 'b12', label: 'B12-vitamin', unit: 'µg' },
  { key: 'folate', label: 'Folat', unit: 'µg' },
  { key: 'iron', label: 'Jern', unit: 'mg' },
  { key: 'calcium', label: 'Calcium', unit: 'mg' },
]

const letters = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const UNIT_LABEL: Record<PriceUnit, string> = { kg: 'Pr. kg', l: 'Pr. liter', stk: 'Pr. stk.', pak: 'Pr. pakke' }

export type Tab = 'vare' | 'pris' | 'retter' | 'naering'
const TABS: { id: Tab; label: string }[] = [
  { id: 'vare', label: 'Råvaren' },
  { id: 'pris', label: 'Pris' },
  { id: 'retter', label: 'Retter' },
  { id: 'naering', label: 'Næring' },
]

/** Alt om én ingrediens: sæson og holdbarhed, pris, andre retter med den og næringsindhold */
export function IngredientInfoSheet({
  ingredient,
  onClose,
  recipeId,
  onOpenRecipe,
  startTab = 'vare',
  seasonLabel,
  seasonMonth,
}: {
  ingredient: Ingredient
  onClose: () => void
  /** Retten arket er åbnet fra, så den ikke står under "Retter" */
  recipeId?: string
  onOpenRecipe?: (id: string) => void
  /** Fanen arket åbner på. Fra Sæson og Råvarer er det "Retter" */
  startTab?: Tab
  /** Åbnet fra Sæson: "Retter" viser alle retter med sæsonvaren (fx alle bær eller svampe) */
  seasonLabel?: string
  /** Måneden i Sæson-fanen (1-12): retterne, der passer bedst til den, står først */
  seasonMonth?: number
}) {
  const [tab, setTab] = useState<Tab>(startTab)
  const food = foodFor(ingredient.name)
  const inDish = ingredientNutrients(ingredient)
  const allergens = ingredientAllergens(ingredient.name)
  const pack = packFor(ingredient.name, ingredient.amount, ingredient.unit)

  return (
    <Sheet title={cap(ingredient.name)} onClose={onClose} tall>
      <div className="ing-head">
        <IngredientIcon name={ingredient.name} size="large" />
        <div>
          {food ? <strong>{food.name}</strong> : <strong>{cap(ingredient.name)}</strong>}
          {ingredient.amount != null && (
            <p className="subtle">
              I retten: {formatAmount(ingredient.amount, ingredient.unit)}
              {inDish && ` · ca. ${fmt(inDish.grams, 0)} g · ${fmt(inDish.n.kcal, 0)} kcal`}
            </p>
          )}
        </div>
      </div>
      {allergens.length > 0 && <p className="allergen-line">Kan indeholde: {allergens.map(allergenLabel).join(', ')}</p>}
      <div className="segmented four ing-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'vare' && <AboutTab name={ingredient.name} />}
      {tab === 'pris' && <PriceTab ingredient={ingredient} pack={pack} />}
      {tab === 'retter' && (
        <DishesTab
          name={ingredient.name}
          seasonLabel={seasonLabel}
          seasonMonth={seasonMonth}
          recipeId={recipeId}
          rest={pack?.rest}
          restX={pack?.restX}
          onOpen={
            onOpenRecipe &&
            ((id) => {
              onClose()
              onOpenRecipe(id)
            })
          }
        />
      )}
      {tab === 'naering' && <NutritionTab food={food} />}
    </Sheet>
  )
}

function AboutTab({ name }: { name: string }) {
  const season = ingredientSeason(name)
  const life = shelfLife(name)
  const now = new Date().getMonth() + 1
  const next = (now % 12) + 1
  const prev = ((now + 10) % 12) + 1
  const m = season?.months ?? []
  const status = !season
    ? undefined
    : m.length >= 12
      ? 'Kan købes dansk hele året.'
      : m.includes(now) && !m.includes(next)
        ? 'Sidste chance: sæsonen slutter med denne måned.'
        : m.includes(now) && !m.includes(prev)
          ? 'Ny i sæson: den er lige kommet i butikkerne.'
          : m.includes(now)
            ? 'I sæson nu. Billigst og bedst lige nu.'
            : `Ikke i dansk sæson nu. Sæsonen starter i ${monthNamesLong[firstAfter(m, now) - 1]}.`
  return (
    <>
      <section className="shelf-life" aria-label="Sæson">
        <h3>Sæson</h3>
        {season ? (
          <>
            <p className="season-best">
              Dansk sæson i <strong>{monthSpan(m)}</strong>.
            </p>
            <div className="season-months" role="img" aria-label={`I sæson i ${monthSpan(m)}`}>
              {letters.map((l, i) => (
                <div key={i} className={`season-month${i + 1 === now ? ' now' : ''}`}>
                  <span className="season-bar short" style={{ ['--s' as string]: m.includes(i + 1) ? 1 : 0 }} data-best={m.includes(i + 1) || undefined} />
                  <span className="season-letter">{l}</span>
                </div>
              ))}
            </div>
            <p className="shelf-tip">
              <Icon name="sun" size={18} />
              <span>{status}</span>
            </p>
          </>
        ) : (
          <p className="shelf-empty">Følger ikke sæsonen. Den kan købes hele året.</p>
        )}
      </section>
      {life ? (
        <section className="shelf-life" aria-label="Holdbarhed">
          <h3>Holdbarhed</h3>
          <div className="shelf-tiles">
            <div className="shelf-tile">
              <Icon name={life.place === 'køl' ? 'fridge' : 'pantry'} size={20} />
              <small>{placeLabel[life.place]}</small>
              <strong>{life.keep}</strong>
            </div>
            {life.opened && (
              <div className="shelf-tile">
                <Icon name="open" size={20} />
                <small>Åbnet</small>
                <strong>{life.opened}</strong>
              </div>
            )}
            <div className={`shelf-tile frost${life.frost > 0 ? '' : ' no'}`}>
              <Icon name="snow" size={20} />
              <small>Fryser</small>
              <strong>{life.frost > 0 ? `${life.frost} mdr.` : life.frost < 0 ? 'Ikke nødvendigt' : 'Ikke egnet'}</strong>
            </div>
          </div>
          {life.tip && (
            <p className="shelf-tip">
              <Icon name="bulb" size={18} />
              <span>{life.tip}</span>
            </p>
          )}
          <p className="hint">Vejledende. Datoen på pakken og jeres sanser går forud.</p>
        </section>
      ) : (
        <section className="shelf-life" aria-label="Holdbarhed">
          <h3>Holdbarhed</h3>
          <p className="shelf-empty">{keepsLong(name) ? 'Holder længe. Se datoen på pakken.' : 'Vi har ingen holdbarhed for denne vare endnu. Se datoen på pakken.'}</p>
        </section>
      )}
    </>
  )
}

/** Første måned (1-12) efter now, hvor varen er i sæson */
const firstAfter = (months: number[], now: number) => {
  for (let i = 1; i <= 12; i++) {
    const m = ((now - 1 + i) % 12) + 1
    if (months.includes(m)) return m
  }
  return now
}

function PriceTab({ ingredient, pack }: { ingredient: Ingredient; pack: ReturnType<typeof packFor> }) {
  const pantry = useData((d) => pantryOf(d.settings))
  const name = ingredient.name
  const b = findBase(name)
  const units = b ? basePriceOf(b.key) : undefined
  const isPantry = inPantry(name.toLowerCase(), pantry)
  const offer = offerFor(name)
  const inDish = ingredient.amount != null && !ingredient.leftover ? priceIngredient(ingredient) : undefined
  const perUnit = (['kg', 'l', 'stk', 'pak'] as const)
    .filter((u) => units?.[u] != null)
    .filter((u, _, all) => !(u === 'pak' && all.length > 1))
    .slice(0, 2)
    .map((u) => ({ u, p: priceIngredient({ name, amount: 1, unit: u === 'pak' ? 'pakke' : u }) }))

  if (!b) {
    return (
      <section className="shelf-life">
        <h3>Pris</h3>
        <p className="shelf-empty">Vi kender ikke prisen på denne vare endnu. Scan en kvittering, så lærer appen den.</p>
      </section>
    )
  }
  return (
    <section className="shelf-life" aria-label="Pris">
      <h3>Pris</h3>
      <div className="shelf-tiles">
        {perUnit.map(({ u, p }) => (
          <div key={u} className="shelf-tile">
            <Icon name="coin" size={20} />
            <small>{UNIT_LABEL[u]}</small>
            <strong>
              {p.onOffer && <s className="was">{kr(p.normal)}</s>} {kr(p.price)}
            </strong>
          </div>
        ))}
        {pack && (
          <div className="shelf-tile">
            <Icon name="list" size={20} />
            <small>I køber</small>
            <strong>{pack.buy}</strong>
          </div>
        )}
        {inDish && (
          <div className={`shelf-tile${isPantry ? ' no' : ''}`}>
            <Icon name="budget" size={20} />
            <small>I retten</small>
            <strong>{isPantry ? 'Basisvare' : kr(inDish.price)}</strong>
          </div>
        )}
      </div>
      {offer && (
        <p className="shelf-tip">
          <Icon name="sparkle" size={18} />
          <span>
            På tilbud{offer.store ? ` i ${offer.store}` : ''}: {kr(offer.price)} {UNIT_LABEL[offer.per].replace('Pr.', 'pr.')}
            {offer.validTo ? ` til ${new Date(offer.validTo).toLocaleDateString('da-DK', { day: 'numeric', month: 'long' })}` : ''}.
          </span>
        </p>
      )}
      {pack?.rest && (
        <p className="shelf-tip">
          <Icon name="bulb" size={18} />
          <span>Der bliver ca. {pack.rest} til overs. Se fanen Retter for idéer til resten.</span>
        </p>
      )}
      {isPantry && (
        <p className="shelf-tip">
          <Icon name="pantry" size={18} />
          <span>Står som basisvare, så den tælles ikke med i rettens pris.</span>
        </p>
      )}
      <p className="hint">Vejledende normalpriser. Jeres kvitteringer og ugens tilbud gør dem mere præcise.</p>
    </section>
  )
}

const keyOf = (name: string) => {
  const n = name.toLowerCase().split(',')[0].trim()
  return ingredientIconSlug(n) ?? findBase(n)?.key
}

function DishesTab({
  name,
  seasonLabel,
  seasonMonth,
  recipeId,
  rest,
  restX,
  onOpen,
}: {
  name: string
  seasonLabel?: string
  seasonMonth?: number
  recipeId?: string
  rest?: string
  restX?: number
  onOpen?: (id: string) => void
}) {
  const recipes = useRecipes()
  const suitable = useSuitable()
  const [all, setAll] = useState(false)
  const key = keyOf(name)
  const list = useMemo(() => {
    if (!key && !seasonLabel) return []
    const match = (n: string) => (seasonLabel ? ingredientSeason(n)?.label === seasonLabel : keyOf(n) === key)
    const seen = new Set<string>()
    const out: { r: Recipe; grams: number; fit: number }[] = []
    for (const r of recipes) {
      const t = r.title.toLowerCase()
      if (r.id === recipeId || seen.has(t) || isLeftoverDish(r) || !suitable(r)) continue
      const ing = r.ingredients.find((i) => !i.leftover && match(i.name))
      if (!ing) continue
      seen.add(t)
      out.push({ r, grams: ingredientNutrients(ing)?.grams ?? 0, fit: seasonMonth ? seasonYear(r).share[seasonMonth - 1] : 0 })
    }
    // Med en rest: de retter der bruger omtrent resten først. Ellers dem hvor varen fylder mest
    return out
      .sort((a, b) => (restX ? Math.abs(a.grams - restX) - Math.abs(b.grams - restX) : b.fit - a.fit || b.grams - a.grams))
      .map((x) => x.r)
  }, [recipes, suitable, key, seasonLabel, seasonMonth, recipeId, restX])

  if (!list.length) {
    return (
      <section className="shelf-life">
        <h3>{recipeId ? 'Andre retter' : 'Retter'}</h3>
        <p className="shelf-empty">{recipeId ? 'Ingen andre retter i kogebogen bruger den endnu.' : 'Ingen retter i kogebogen bruger den endnu.'}</p>
      </section>
    )
  }
  const shown = all ? list : list.slice(0, 6)
  return (
    <>
      <p className="subtle ing-dishes-intro">
        {rest ? `Brug de ca. ${rest}, der bliver til overs, i en af ` : recipeId ? 'Den bruges også i ' : 'Den bruges i '}
        {list.length} {recipeId ? (list.length === 1 ? 'anden ret' : 'andre retter') : list.length === 1 ? 'ret' : 'retter'}.
      </p>
      <div className="card-list">
        {shown.map((r) => (
          <RecipeCard key={r.id} recipe={r} onClick={() => (setRecipeList(list.map((x) => x.id)), onOpen?.(r.id))} />
        ))}
      </div>
      {list.length > shown.length && (
        <button className="btn secondary full ing-more" onClick={() => setAll(true)}>
          Vis alle {list.length}
        </button>
      )}
    </>
  )
}

function NutritionTab({ food }: { food: ReturnType<typeof foodFor> }) {
  if (!food) {
    return (
      <section className="shelf-life">
        <h3>Næring</h3>
        <p className="shelf-empty">Vi har ikke næringsdata for denne vare endnu.</p>
      </section>
    )
  }
  return (
    <section className="shelf-life" aria-label="Næring">
      <h3>Pr. 100 g</h3>
      <div className="nutri-macros">
        {macros.map((m) => {
          const v = food[m.key]
          return (
            <div key={m.key} className="nutri-macro">
              <strong>
                {v < 0 ? '–' : fmt(v)}
                {v >= 0 && <span className="unit"> {m.unit}</span>}
              </strong>
              <small>{m.label}</small>
            </div>
          )
        })}
      </div>
      <div className="shelf-tiles nutri-rows">
        {micros.map((r) => {
          const v = food[r.key]
          const ref = dailyReference[r.key]
          const pct = ref && v >= 0 ? Math.round((v / ref) * 100) : undefined
          return (
            <div key={r.key} className="nutri-row">
              <div className="nutri-row-top">
                <small>{r.label}</small>
                <strong>{v < 0 ? 'ikke målt' : `${fmt(v)} ${r.unit}`}</strong>
                <span className="nutri-pct">{pct != null ? `${pct} %` : ''}</span>
              </div>
              {pct != null && (
                <span className="nutri-bar">
                  <span style={{ width: `${Math.min(100, pct)}%` }} />
                </span>
              )}
            </div>
          )
        })}
      </div>
      <p className="hint">
        Procent af en voksens dagsbehov efter de nordiske anbefalinger.{' '}
        {food.fridaId
          ? '© Den Danske Fødevaredatabase, version 6.1 (maj 2026), DTU Fødevareinstituttet.'
          : 'Varen findes ikke i Fødevaredatabasen. Tallene er et skøn ud fra indholdet (varedeklarationer og lignende varer).'}
      </p>
    </section>
  )
}
