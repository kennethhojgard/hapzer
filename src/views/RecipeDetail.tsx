import { askConfirm } from '../components/Dialog'
import { askUseInstead } from '../components/StapleStock'
import { TimeChip } from '../components/TimeChip'
import { PriceChip } from '../components/PriceChip'
import { useState, useMemo } from 'react'
import { CuisineIcon } from '../components/CuisineIcon'
import { offerLeftoverFollowUp } from '../components/leftoverFollowUp'
import { useData, useRecipe, useRecipes, setLoved, deleteRecipe, setMeal, addShoppingItem, addShopRecipe, homeChecker, parentSwaps, pantryOf, settingsNow } from '../store'
import { Sheet } from '../components/Sheet'
import { BiteDivider, Divider } from '../components/Divider'
import { Icon } from '../components/Icon'
import { ThermomixBadge, recipeLinkLabel, useHasThermomix, visibleUrl } from '../components/ThermomixBadge'
import { inPantry, cap, formatAmount, guessAisle, scaleIngredient } from '../lib/ingredients'
import { buyable } from '../lib/buyable'
import { addDays, dayName, fromKey, shortDate, toKey } from '../lib/dates'
import { formatKr, recipeCost } from '../lib/prices'
import { leftoverExtras, buyableLeftover, cookMinutes } from '../lib/leftovers'
import { prepAhead } from '../lib/prepAhead'
import { LeftoverLinks } from '../components/LeftoverLinks'
import { LeftoverTip } from '../components/LeftoverTip'
import { SeasonCard } from '../components/SeasonCard'
import { healthOf, proteinLabels, proteinOf } from '../lib/planner'
import { useRater } from '../components/RatingButtons'
import { IngredientIcon } from '../components/IngredientIcon'
import { IngredientInfoSheet } from '../components/IngredientInfoSheet'
import { substituteFor } from '../data/substitutes'
import { allergenLabel, ingredientAllergens, recipeAllergens, recipeConflicts } from '../lib/allergens'
import { equipmentLabel, missingEquipment } from '../lib/equipment'
import { recipeNutrients } from '../lib/foodNutrition'
import { formatPortions } from '../lib/portions'
import type { Ingredient } from '../types'
import { PhotoCredit, RecipeImage } from '../components/RecipeImage'
import { CookMode } from '../components/CookMode'
import { PortionInfoSheet } from '../components/PortionInfoSheet'
import { TimeInfoSheet } from '../components/TimeInfoSheet'
import { PriceInfoSheet } from '../components/PriceInfoSheet'
import { OriginSheet } from '../components/OriginSheet'
import { ShareRecipeSheet, recipeText } from '../components/ShareRecipeSheet'
import { shortStory } from '../lib/summary'

const healthText = {
  1: 'Hyggemad',
  2: 'Almindelig',
  3: 'Let og sund',
} as const

/** shared: opskriften er åbnet fra et delt link af en, der ikke er logget ind. Kun visning */
/** startServings: portioner fra dagen i Kalenderen, så mængderne passer til dem, der spiser med */
export function RecipeDetail({ id, onClose, onEdit, shared, onTry, startServings, planKey, onOpenRecipe, onSwipe, canSwipe, enter }: { id: string; onSwipe?: (dir: 1 | -1) => void; canSwipe?: (dir: 1 | -1) => boolean; enter?: 1 | -1; onClose: () => void; onEdit: () => void; shared?: boolean; onTry?: () => void; startServings?: number; planKey?: string; onOpenRecipe?: (id: string) => void }) {
  const recipe = useRecipe(id)
  const defaultServings = useData((d) => d.settings.defaultServings)
  const people = useData((d) => d.settings.people)
  const equipment = useData((d) => d.settings.equipment)
  const hasPeople = !!people?.length
  // Fra en dag i madplanen: laves der ekstra til en ret dagen efter, der bygger på resterne (kun her, ikke i selve opskriften)
  const planNow = useData((d) => d.plan)
  const allRecipes = useRecipes()
  const extras = useMemo(
    () => (planKey && planNow[planKey]?.recipeId === id ? leftoverExtras(planKey, planNow, new Map(allRecipes.map((r) => [r.id, r]))) : []),
    [planKey, planNow, allRecipes, id],
  )
  const moreServings = extras.reduce((s, x) => s + x.servings, 0)
  const [servings, setServings] = useState<number | null>(startServings != null ? Math.round((startServings + moreServings) * 10) / 10 : null)
  const [planned, setPlanned] = useState<string | null>(null)
  const [info, setInfo] = useState<Ingredient | null>(null)
  const [cooking, setCooking] = useState(false)
  const [portionInfo, setPortionInfo] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [timeInfo, setTimeInfo] = useState(false)
  const [priceInfo, setPriceInfo] = useState(false)
  const [originInfo, setOriginInfo] = useState(false)
  const me = useRater()
  const tm = useHasThermomix()
  const all = useRecipes()
  const mine = useData((d) => d.settings.ratings?.[id]?.[me])
  if (!recipe) return null
  const loved = !!recipe.favorite || mine === 3
  // Tiden fra bunden. Med rester fra en tidligere ret går det hurtigere
  const fresh = cookMinutes(recipe, all)
  const ahead = prepAhead(recipe)
  const s = servings ?? (hasPeople ? defaultServings : recipe.servings)
  const conflicts = recipeConflicts(recipe, people)
  const missing = missingEquipment(recipe, equipment)
  const allergens = recipeAllergens(recipe)
  const myAllergens = new Set((people ?? []).flatMap((p) => p.allergens ?? []))
  const nutrients = recipeNutrients(recipe)
  const showKcal = nutrients.coverage >= 0.6 && nutrients.perPortion.kcal >= 150 && nutrients.perPortion.kcal <= 2000
  const factor = s / (recipe.servings || 1)
  const next7 = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i))
  const cost = recipeCost(recipe)
  const story = shortStory(recipe, all, tm)
  const link = visibleUrl(recipe.url, tm)
  const portionText = hasPeople ? `${formatPortions(s)} portioner` : `${formatPortions(s)} personer`

  const addToList = async () => {
    // Det, I har derhjemme eller altid har i skabet, kommer ikke på listen
    const home = homeChecker()
    const pantry = pantryOf(settingsNow())
    const all = recipe.ingredients.filter(buyableLeftover)
    const have = all.filter((ing) => inPantry(ing.name.toLowerCase(), pantry) || home(ing.name))
    // "Du har pasta derhjemme. Vil du bruge det i stedet for fusilli?"
    const swaps = parentSwaps(all.filter((ing) => !have.includes(ing)).map((ing) => ing.name))
    const swapped = swaps.size ? await askUseInstead(swaps) : new Set<string>()
    const list = all.filter((ing) => !have.includes(ing) && !swapped.has(ing.name))
    list.forEach((ing) => {
      const sc = scaleIngredient(ing, factor)
      const b = buyable(sc.amount, sc.unit)
      addShoppingItem({
        name: sc.name,
        amount: b.amount,
        unit: b.unit,
        aisle: guessAisle(sc.name),
        recipeId: recipe.id,
      })
    })
    addShopRecipe(recipe.id)
    const msg = `${list.length} ${list.length === 1 ? 'ingrediens er' : 'ingredienser er'} lagt på indkøbslisten.` + (have.length ? ` Det har I derhjemme: ${have.map((i) => i.name.toLowerCase()).join(', ')}.` : '') +
      (swapped.size ? ` I bruger ${[...swapped].map((n) => `${swaps.get(n)} i stedet for ${n.toLowerCase()}`).join(', ')}.` : '')
    const go = await askConfirm(msg, { ok: 'Gå til indkøbslisten', cancel: 'Bliv her', danger: false })
    if (go) {
      onClose()
      location.hash = 'indkob'
    }
  }

  // Autentisk navn stort, den danske forklaring i parentesen mindre under
  const m = recipe.title.match(/^(.+?) \((.+)\)$/)
  const heroTitle = m ? { main: m[1], sub: m[2] } : { main: recipe.title, sub: '' }

  return (
    <Sheet title={recipe.title} onClose={onClose} bare onSwipe={onSwipe} canSwipe={canSwipe} enter={enter}>
      <div className="detail-hero">
        <div className="hero-wrap">
          <RecipeImage recipe={recipe} size="hero" />
          <div className="hero-shade" />
          <div className="hero-handle" />
          <div className="hero-actions">
            <button className="hero-btn" aria-label="Del opskriften" onClick={() => setSharing(true)}>
              <Icon name="share" size={22} />
            </button>
            {!shared && (
              <button
                className={`hero-btn hero-heart${loved ? ' on' : ''}`}
                aria-pressed={loved}
                aria-label={loved ? 'Fjern fra favoritter' : 'Gør til favorit'}
                onClick={() => setLoved(recipe.id, me, !loved)}
              >
                <Icon name="heart" size={24} filled={loved} />
              </button>
            )}
          </div>
          <button className="hero-btn hero-close" aria-label="Luk" onClick={onClose}>
            <Icon name="close" size={22} />
          </button>
          <h2 className="hero-title">
            {heroTitle.main}
            {heroTitle.sub && <span className="hero-sub">{heroTitle.sub}</span>}
          </h2>
        </div>
        <PhotoCredit recipe={recipe} />
      </div>
      <div className="detail-meta detail-chips">
        <button className="chip-btn cuisine-btn" onClick={() => setOriginInfo(true)} aria-label={`Om retten og ${recipe.cuisine.toLowerCase()} mad`}>
          <span className="chip cuisine-chip">
            <CuisineIcon cuisine={recipe.cuisine} />
            <span className="cuisine-name">{recipe.cuisine}</span>
          </span>
        </button>
        <button className="chip-btn" onClick={() => setTimeInfo(true)} aria-label="Se hvordan tiden er regnet ud">
          <TimeChip minutes={fresh} ahead={!!ahead} />
        </button>
        <button className="chip-btn" onClick={() => setPriceInfo(true)} aria-label="Se hvordan prisen er regnet ud">
          <PriceChip kr={cost.perServing} perPerson offer={cost.onOffer.length > 0} />
        </button>
      </div>

      {shared && (
        <div className="shared-intro">
          <span>Delt med dig fra Hapzer, en gratis madplan til hele familien.</span>
          <button className="btn small primary" onClick={onTry}>
            Prøv Hapzer
          </button>
        </div>
      )}

      <div className="short-story">
        <span className="fact-label">Kort fortalt</span>
        <p>{story}</p>
      </div>

      {ahead && (
        <p className="hint time-hint">
          <strong>+ Forarbejde dagen før:</strong> {ahead}
        </p>
      )}

      {(conflicts.length > 0 || missing.length > 0) && (
        <div className="conflict-box">
          {conflicts.map((c, i) => (
            <span key={i}>
              {c.person}: {c.reason}
            </span>
          ))}
          {missing.length > 0 && <span>Kræver {missing.map(equipmentLabel).join(' og ').toLowerCase()}, som I ikke har valgt under Profil.</span>}
        </div>
      )}

      {recipe.steps.length > 0 && (
        <button className="btn primary full cook-btn" onClick={() => setCooking(true)}>
          <Icon name="list" size={20} /> Tilbered
        </button>
      )}
      {link && (
        <a className={`btn ${recipe.steps.length ? 'secondary' : 'primary'} full recipe-link`} href={link} target="_blank" rel="noopener noreferrer">
          {/* Thermomix-mærket står i knappen i stedet for som et tag (Kenneth 27/12) */}
          {(link.includes('cookidoo') || (recipe.thermomix && tm)) && <ThermomixBadge />}
          {recipeLinkLabel(link)}
        </a>
      )}

      <div className="field-row">
        <h3>Ingredienser</h3>
        <div className="stepper">
          <button onClick={() => setServings(Math.max(1, s - 1))} aria-label="Færre personer">
            −
          </button>
          <span>{formatPortions(s)} {hasPeople ? 'port.' : 'pers.'}</span>
          <button onClick={() => setServings(s + 1)} aria-label="Flere personer">
            +
          </button>
        </div>
      </div>
      {recipe.url?.includes('cookidoo') && <p className="hint">Ingredienserne er hentet fra Cookidoo og regnet om til 4 voksne portioner aftensmad.</p>}
      {moreServings > 0 && (
        <p className="hint">
          Inkl. {formatPortions(moreServings)} portion ekstra, så der er rester til {extras.filter((x) => x.servings).map((x) => `${dayName(fromKey(x.key)).toLowerCase()} (${x.recipe.title})`).join(' og ')}.
        </p>
      )}
      <ul className="ingredient-list">
        {recipe.ingredients.map((ing, i) => {
          const sc = scaleIngredient(ing, factor)
          const ex = extras.find((x) => x.index === i)
          if (ex && sc.amount != null) sc.amount += ex.amount
          const bad = ingredientAllergens(ing.name).filter((a) => myAllergens.has(a))
          return (
            <li key={i} className="with-icon" onClick={() => setInfo(sc)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setInfo(sc)}>
              <IngredientIcon name={ing.name} />
              <span className="amount">{formatAmount(sc.amount, sc.unit)}</span>
              <span>
                {cap(ing.name)}
                {ing.leftover && <span className="leftover-note">eller rester af {ing.leftover}</span>}
                {ex && (
                  <span className="leftover-note">
                    Inkl. {formatAmount(ex.amount, ex.unit)} ekstra til {dayName(fromKey(ex.key)).toLowerCase()}
                  </span>
                )}
                {!ing.leftover && substituteFor(ing.name, recipe.title) && <span className="leftover-note">Alternativ: {substituteFor(ing.name, recipe.title)}</span>}
              </span>
              {bad.length ? <span className="warn">{bad.map(allergenLabel).join(', ')}</span> : <span className="info-dot">ⓘ</span>}
            </li>
          )
        })}
      </ul>
      <p className="hint">Tryk på en ingrediens for at se kalorier, vitaminer og mineraler.</p>
      {cooking && <CookMode recipe={recipe} factor={factor} portions={portionText} onClose={() => setCooking(false)} />}
      {priceInfo && <PriceInfoSheet recipe={recipe} onClose={() => setPriceInfo(false)} />}
      {originInfo && <OriginSheet recipe={recipe} onClose={() => setOriginInfo(false)} />}
      {timeInfo && <TimeInfoSheet recipe={recipe} all={all} onClose={() => setTimeInfo(false)} />}
      {sharing && <ShareRecipeSheet recipe={recipe} text={recipeText(recipe, factor, portionText, story)} onClose={() => setSharing(false)} />}
      {portionInfo && <PortionInfoSheet recipe={recipe} onClose={() => setPortionInfo(false)} />}
      {info && <IngredientInfoSheet ingredient={info} recipeId={recipe.id} onOpenRecipe={shared ? undefined : onOpenRecipe} onClose={() => setInfo(null)} />}
      {!shared && (
        <button className="btn ghost full" onClick={addToList}>
          <Icon name="indkob" size={18} /> Læg på indkøbslisten
        </button>
      )}

      {!recipe.steps.length && (
        <>
          <h3>Fremgangsmåde</h3>
          <p className="subtle">
            {link
              ? `Fremgangsmåden står i opskriften. Tryk "${recipeLinkLabel(link)}" øverst.`
              : 'Der er ingen fremgangsmåde endnu. Tryk Rediger for at skrive den eller tilføje et link.'}
          </p>
        </>
      )}
      <BiteDivider />
      <LeftoverTip recipeId={recipe.id} prefix />
      {!shared && <LeftoverLinks recipe={recipe} onOpen={onOpenRecipe} />}
      <SeasonCard recipe={recipe} />

      {!shared && (
        <>
          <Divider title="Læg i madplanen" />
          <div className="chip-row">
            {next7.map((d) => (
              <button
                key={toKey(d)}
                className="chip"
                onClick={() => {
                  setMeal(toKey(d), {
                    recipeId: recipe.id,
                    servings: servings ?? defaultServings,
                  })
                  setPlanned(`Lagt i madplanen ${dayName(d)} ${shortDate(d)}.`)
                  void offerLeftoverFollowUp(toKey(d), recipe)
                }}
              >
                {dayName(d).slice(0, 3)} {d.getDate()}.
              </button>
            ))}
          </div>
          {planned && <p className="toast-inline">{planned}</p>}

          <div className="detail-actions">
            <button className="btn secondary" onClick={onEdit}>
              <Icon name="edit" size={18} /> Rediger
            </button>
          </div>
        </>
      )}

      <Divider
        title="Pris og sundhed"
        action={
          <button className="info-btn" onClick={() => setPortionInfo(true)} aria-label="Se hvor sund en portion er">
            i
          </button>
        }
      />
      <div className="facts">
        <div>
          <span className="fact-label">Pris</span>
          <strong>{formatKr(cost.perServing * s)}</strong>
          <span className="hint">ca. {formatKr(cost.perServing)} pr. person</span>
        </div>
        <button className="fact-btn" onClick={() => setPortionInfo(true)}>
          <span className="fact-label">Sundhed</span>
          <strong>{healthText[healthOf(recipe)]}</strong>
          <span className="hint">
            {proteinLabels[proteinOf(recipe)]}
            {showKcal && ` · ca. ${Math.round(nutrients.perPortion.kcal / 10) * 10} kcal`}
          </span>
        </button>
      </div>
      {allergens.length > 0 && (
        <p className="allergen-line">
          Indeholder sandsynligvis:{' '}
          {allergens.map((a, i) => (
            <span key={a} className={myAllergens.has(a) ? 'offer-text' : ''}>
              {i > 0 && ', '}
              {allergenLabel(a)}
            </span>
          ))}
        </p>
      )}
      {cost.onOffer.length > 0 && <p className="season-line offer-text">På tilbud: {cost.onOffer.join(', ')}</p>}

      {!shared && (
        <button
          className="btn ghost danger full"
          onClick={() => {
            void askConfirm(`Slet "${recipe.title}"? Den fjernes også fra madplanen.`).then((ok) => {
              if (!ok) return
              deleteRecipe(recipe.id)
              onClose()
            })
          }}
        >
          <Icon name="trash" size={18} /> Slet opskrift
        </button>
      )}
    </Sheet>
  )
}
