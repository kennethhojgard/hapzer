import { useMemo, useState } from 'react'
import type { Recipe } from '../types'
import { useData, useRecipes, useSuitable, pantryOf, addShoppingItem } from '../store'
import { FreezerCard } from './FreezerCard'
import { cap, guessAisle, inPantry, shopName } from '../lib/ingredients'
import { IngredientIcon } from './IngredientIcon'
import { groupOf } from '../lib/ingredientGroups'
import { isLeftoverDish } from '../lib/leftovers'
import { CUPBOARD_KEY, FRIDGE_KEY, freezerTerm, ingredientHas as has, loadCupboard, loadFridge } from '../lib/fridge'
import { Icon } from './Icon'
import { RecipeCard } from './RecipeCard'
import { Sheet } from './Sheet'
import { StaplesCard } from './StaplesCard'
import { StapleStock, useHomeCount, askToBuy, useListedStaples, useStaplesAtHome } from './StapleStock'
import { foodStaples, stapleName, type HomePlace } from '../lib/staples'

// Det, de fleste har liggende og gerne vil bruge op
const QUICK_FRIDGE = ['kylling', 'hakket oksekød', 'æg', 'mælk', 'smør', 'ost', 'fløde', 'bacon', 'laks', 'broccoli', 'gulerødder', 'kartofler']
const QUICK_CUPBOARD = ['ris', 'pasta', 'nudler', 'havregryn', 'mel', 'linser', 'kikærter', 'hakkede tomater', 'kokosmælk', 'couscous', 'bulgur', 'tun']

type Sub = 'koel' | 'frys' | 'skab'
interface Hit {
  recipe: Recipe
  got: string[]
  missing: string[]
}

function useWordList(key: string, load: () => string[]) {
  const [items, setItems] = useState<string[]>(load)
  const save = (next: string[]) => {
    setItems(next)
    localStorage.setItem(key, JSON.stringify(next))
  }
  return [items, save] as const
}

/**
 * "Derhjemme" under Indkøb: tre faner (køleskab, fryser, skab). Retterne vises først, når man beder om dem,
 * så listerne er det vigtigste på siden.
 */
export function FridgeFinder({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const [sub, setSub] = useState<Sub>(() => (location.hash === '#indkob/fryser' ? 'frys' : 'koel'))
  const [fridge, saveFridge] = useWordList(FRIDGE_KEY, loadFridge)
  const [cupboard, saveCupboard] = useWordList(CUPBOARD_KEY, loadCupboard)
  const [staples, setStaples] = useState(() => location.hash === '#indkob/basis')
  const [search, setSearch] = useState<{ title: string; terms: string[]; stock: string[] } | null>(null)
  const freezer = useData((d) => d.settings.freezer)
  const home = [...new Set([...fridge, ...cupboard, ...(freezer ?? []).map((it) => freezerTerm(it.line)).filter(Boolean)])]
  // Basisvarer, der ikke står på indkøbslisten, har I. De tæller ikke som "mangler" i retterne
  const stock = useStaplesAtHome()
  const fridgeCount = useHomeCount('koel', fridge)
  const cupboardCount = useHomeCount('skab', cupboard)
  const freezerCount = useHomeCount('frys', (freezer ?? []).map((it) => freezerTerm(it.line) ?? it.line))

  return (
    <>
      {home.length > 0 && (
        <button className="btn primary full" onClick={() => setSearch({ title: 'Retter med det, I har', terms: home, stock })}>
          <Icon name="sog" size={18} /> Find retter med det, I har
        </button>
      )}
      <div className="segmented compact home-tabs">
        <button className={sub === 'koel' ? 'on' : ''} onClick={() => setSub('koel')}>
          Køleskab{fridgeCount ? ` (${fridgeCount})` : ''}
        </button>
        <button className={sub === 'frys' ? 'on' : ''} onClick={() => setSub('frys')}>
          Fryser{freezerCount ? ` (${freezerCount})` : ''}
        </button>
        <button className={sub === 'skab' ? 'on' : ''} onClick={() => setSub('skab')}>
          Skabet{cupboardCount ? ` (${cupboardCount})` : ''}
        </button>

      </div>

      {sub === 'koel' && (
        <WordPanel
          emoji="🥕"
          title="I køleskabet"
          hint="Skriv det, I har og gerne vil bruge op. Det står også som Derhjemme på indkøbslisten."
          placeholder="Fx kylling, broccoli, mælk"
          place="koel"
          quick={QUICK_FRIDGE}
          items={fridge}
          save={saveFridge}
        />
      )}
      {sub === 'skab' && (
        <WordPanel
          emoji="🫙"
          title="I skabet"
          hint="Det tørre, dåser, krydderier og drikkevarer. Tryk på en vare, når den slipper op."
          split
          placeholder="Fx ris, linser, kokosmælk"
          place="skab"
          quick={QUICK_CUPBOARD}
          items={cupboard}
          save={saveCupboard}
        />
      )}
      {sub === 'frys' && <FreezerCard />}

      <button className="btn secondary full staples-edit-btn" onClick={() => setStaples(true)}>
        <Icon name="edit" size={18} /> Ret jeres basisvarer
      </button>
      {staples && (
        <Sheet title="Basisvarer" onClose={() => setStaples(false)}>
          <StaplesCard />
        </Sheet>
      )}


      {search && (
        <Sheet title={search.title} onClose={() => setSearch(null)}>
          <HomeRecipes
            terms={search.terms}
            stock={search.stock}
            onOpen={(id) => {
              setSearch(null)
              onOpenRecipe(id)
            }}
          />
        </Sheet>
      )}
    </>
  )
}

/**
 * Samme knap som øverst i Derhjemme, til brug andre steder, fx på en Rester-dag i Kalender (Kenneth 27/12).
 * Vises kun, når der står noget i køleskab, skab eller fryser.
 */
export function FindHomeRecipesButton({ onOpenRecipe, withFreezer = true }: { onOpenRecipe: (id: string) => void; withFreezer?: boolean }) {
  const [open, setOpen] = useState(false)
  const freezer = useData((d) => d.settings.freezer)
  const stock = useStaplesAtHome()
  // Frosset kød kan ikke bruges samme dag (Kenneth 27/12), så fryseren tæller kun, når der er tid til at tø op
  const frozen = withFreezer ? (freezer ?? []).map((it) => freezerTerm(it.line)).filter((x): x is string => !!x) : []
  const home = [...new Set([...loadFridge(), ...loadCupboard(), ...frozen])]
  if (!home.length) return null
  return (
    <>
      <button className="btn secondary full" onClick={() => setOpen(true)}>
        <Icon name="sog" size={18} /> Find retter med det, I har
      </button>
      {open && (
        <Sheet title="Retter med det, I har" onClose={() => setOpen(false)}>
          <HomeRecipes
            terms={home}
            stock={stock}
            onOpen={(id) => {
              setOpen(false)
              onOpenRecipe(id)
            }}
          />
        </Sheet>
      )}
    </>
  )
}

/** Skabet deles op: det tørre og dåserne, krydderier og smagsgivere, drikkevarer */
const SPICE_SUBS = ['smag', 'krydderier']
const isSpice = (w: string) => guessAisle(w) === 'krydderier' || groupOf(w) === 'smag'
const CUPBOARD_SECTIONS: { tab: string; placeholder: string; subs: (sub: string) => boolean; word: (w: string) => boolean }[] = [
  { tab: 'Tørvarer', placeholder: 'Fx ris, linser, kokosmælk', subs: (x) => !SPICE_SUBS.includes(x) && x !== 'drikke', word: (w) => !isSpice(w) && guessAisle(w) !== 'drikke' },
  { tab: 'Krydderier', placeholder: 'Fx sumak, kardemomme', subs: (x) => SPICE_SUBS.includes(x), word: isSpice },
  { tab: 'Drikke', placeholder: 'Fx portvin, kakao', subs: (x) => x === 'drikke', word: (w) => guessAisle(w) === 'drikke' },
]

function WordPanel(props: { emoji: string; title: string; hint: string; placeholder: string; place: HomePlace; quick: string[]; items: string[]; save: (next: string[]) => void; split?: boolean }) {
  const { items, save } = props
  const listed = useListedStaples()
  const settings = useData((d) => d.settings)
  const stapleNames = foodStaples(settings).map((x) => stapleName(x.line))
  // Fjernet fra Derhjemme = brugt op. Spørg, om det skal på indkøbslisten
  const remove = (w: string) => {
    save(items.filter((x) => x !== w))
    if (!listed.has(w)) void askToBuy(w, () => addShoppingItem({ name: w, aisle: guessAisle(w) }))
  }
  const [text, setText] = useState('')
  // Underfaner i skabet. Et nyt ord, der hører til en anden fane, skifter dertil, så man ser det
  const [tab, setTab] = useState(0)
  const show = (w: string) => {
    if (!props.split) return
    const i = CUPBOARD_SECTIONS.findIndex((sec) => sec.word(w))
    if (i >= 0) setTab(i)
  }
  const sec = props.split ? CUPBOARD_SECTIONS[tab] : null
  const addWord = (w: string) => {
    const t = w.toLowerCase().trim()
    if (t && !items.includes(t)) save([...items, t])
  }
  const add = () => {
    const words = text
      .toLowerCase()
      .split(/[,\n]+/)
      .map((w) => w.trim())
      .filter((w) => w && !items.includes(w))
    if (words.length) save([...items, ...words])
    if (words.length === 1) show(words[0])
    setText('')
  }
  const chip = (w: string) => (
    <button key={w} className="fridge-item" onClick={() => remove(w)} aria-label={`${w} er sluppet op`}>
      <IngredientIcon name={w} size="small" />
      <span>{cap(w)}</span>
    </button>
  )
  const suggestions = (sec && tab > 0 ? [] : props.quick).filter((w) => !items.includes(w) && !stapleNames.includes(w)).slice(0, items.length ? 6 : 12)

  return (
    <section className="panel fridge-panel">
      <h3>
        <span aria-hidden="true">{props.emoji}</span> {props.title}
      </h3>
      <p className="hint">{props.hint}</p>
      <form
        className="add-row"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input className="input" placeholder={sec?.placeholder ?? props.placeholder} value={text} onChange={(e) => setText(e.target.value)} aria-label="Tilføj noget I har" />
        <button className="btn primary icon-only" aria-label="Tilføj">
          <Icon name="plus" />
        </button>
      </form>
      {/* Én liste: det I selv har skrevet og jeres basisvarer. Tryk, når noget slipper op */}
      {sec ? (
        <>
          <div className="segmented compact cupboard-tabs">
            {CUPBOARD_SECTIONS.map((x, i) => (
              <button key={x.tab} className={i === tab ? 'on' : ''} onClick={() => setTab(i)}>
                {x.tab}
              </button>
            ))}
          </div>
          <StapleStock
            key={sec.tab}
            place={props.place}
            skip={items}
            subs={sec.subs}
            onClear={() => save(items.filter((w) => !sec.word(w)))}
            lead={items.filter(sec.word).map(chip)}
            empty="Intet her endnu. Skriv det, I har, i feltet ovenfor."
          />
        </>
      ) : (
        <StapleStock place={props.place} skip={items} onClear={() => save([])} lead={items.map(chip)} />
      )}
      {suggestions.length > 0 && (
        <>
          <p className="fridge-sub">{items.length ? 'Har I også' : 'Hurtigt valg'}</p>
          <div className="fridge-items">
            {suggestions.map((w) => (
              <button key={w} className="fridge-item add" onClick={() => addWord(w)} aria-label={`Tilføj ${w}`}>
                <IngredientIcon name={w} size="small" />
                <span>{cap(w)}</span>
                <Icon name="plus" size={14} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

/** Retter der bruger noget af det, I har. Salt, olie og krydderier tæller som "altid hjemme" */
function HomeRecipes({ terms, stock = [], onOpen }: { terms: string[]; stock?: string[]; onOpen: (id: string) => void }) {
  const all = useRecipes()
  const pantry = useData((d) => pantryOf(d.settings))
  const suitable = useSuitable()

  const hits = useMemo<Hit[]>(() => {
    const out: Hit[] = []
    const seen = new Set<string>()
    for (const r of all) {
      if (isLeftoverDish(r)) continue
      // Samme ret kan findes både som jeres egen og i kogebogen
      const t = r.title.toLowerCase()
      if (!suitable(r) || seen.has(t)) continue
      seen.add(t)
      const got = new Set<string>()
      const missing: string[] = []
      for (const ing of r.ingredients) {
        if (ing.leftover) continue
        const clean = shopName(ing.name)
        const name = clean.name
        if (!name || inPantry(name, pantry) || inPantry(ing.name, pantry)) continue
        const match = terms.find((w) => has(name, w) || has(ing.name, w))
        if (match) got.add(match)
        else if (stock.some((w) => has(name, w) || has(ing.name, w))) continue
        // Krydderier og urter står ikke som "mangler": dem har man som regel, eller kan undvære
        else if (!clean.spice && !missing.includes(name)) missing.push(name)
      }
      if (got.size) out.push({ recipe: r, got: [...got], missing })
    }
    // Færrest ting at købe først; ved lige mange: flest af jeres ting brugt
    return out.sort((a, b) => a.missing.length - b.missing.length || b.got.length - a.got.length || a.recipe.title.localeCompare(b.recipe.title, 'da')).slice(0, 40)
  }, [terms, stock, all, pantry, suitable])

  if (!hits.length) return <p className="hint">Ingen retter bruger det. Prøv et andet ord, fx "kylling" i stedet for "kyllingebryst".</p>
  return (
    <>
      <p className="result-count">{hits.length >= 40 ? 'De 40 retter, der passer bedst' : `${hits.length} retter bruger noget af det`}</p>
      <div className="card-list">
        {hits.map((h) => (
          <div key={h.recipe.id} className="fridge-hit">
            <RecipeCard recipe={h.recipe} onClick={() => onOpen(h.recipe.id)} />
            <p className={`fridge-line${h.missing.length ? '' : ' ready'}`}>
              {h.missing.length ? (
                <>
                  <strong>Mangler {h.missing.length}:</strong> {h.missing.slice(0, 5).join(', ')}
                  {h.missing.length > 5 ? ' …' : ''}
                </>
              ) : (
                <>
                  <Icon name="check" size={14} /> I har det hele
                </>
              )}
            </p>
          </div>
        ))}
      </div>
    </>
  )
}
