import type { Ingredient, Recipe } from '../types'
import { formatAmount } from './ingredients'
import { coversLeftover, freshExtra, isLeftoverDish } from './leftovers'

/**
 * Trin til at lave en rest fra bunden, når der ikke er rester. Fx bliver
 * "rester af kylling" til "Steg kyllingen ... i 12 min". Tiden står i trinet,
 * så Tilbered kan starte en timer.
 */
export function freshStep(ing: Ingredient, all: Recipe[], factor = 1): string | undefined {
  if (!ing.leftover || freshExtra(ing, all) === 0) return undefined
  const label = ing.leftover.toLowerCase()
  const name = ing.name.toLowerCase()
  const both = `${name} ${label}`
  const amt = formatAmount(ing.amount != null ? ing.amount * factor : undefined, ing.unit)
  const what = [amt, name].filter(Boolean).join(' ')
  // En hel ret ("kylling og raja", "fisk, chermoula og couscous"): lav grundretten først
  // Den grundret, hvis navn passer bedst på hele resten, fx "fisk, chermoula og couscous"
  const want = label.split(/[^a-zæøåäöüé]+/).filter((w) => w.length >= 3 && !['med', 'og', 'ris'].includes(w))
  const score = (b: Recipe) => want.filter((w) => b.title.toLowerCase().includes(w.slice(0, Math.max(3, w.length - 1)))).length
  const base = all
    .filter((b) => !isLeftoverDish(b) && !b.ingredients.some((i) => i.leftover) && coversLeftover(b, ing))
    .sort((a, b) => score(b) - score(a))[0]
  const dish = base ? `Lav først "${base.title}" (find den under Opskrifter), og brug ${what || label} herfra.` : `Lav først ${label} fra bunden, og brug ${what || label} herfra.`
  // Hele retten kun, hvis grundretten passer på alle ordene. Ellers steges kødet bare
  if (base && /\s(og|i|med)\s|,/.test(label) && score(base) === want.length) return dish
  if (/^(hakket|fars)/.test(name) || /^(hakket|fars)/.test(label))
    return `Brun ${what} på en varm pande i 10 min, til kødet er gennemstegt. Smag til med salt og peber.`
  if (/\b(kylling|teriyaki-kylling)/.test(both))
    return `Skær ${what} i mindre stykker, og steg dem i lidt olie på en pande i 12 min, til de er gennemstegte. Smag til med salt og peber.`
  if (/\b(laks|fisk)/.test(both)) return `Læg ${what} i et ovnfast fad, drys med salt, og bag ved 200 grader i 15 min. Del fisken i stykker.`
  if (/\b(steak|flanksteak|oksekød)/.test(both))
    return `Steg ${what} på en meget varm pande, ca. 4 min på hver side, og lad det hvile 5 min. Skær det i tynde skiver.`
  if (/\b(svinekam|svinemørbrad)/.test(both)) return `Steg ${what} på en pande i 15 min, til det er gennemstegt. Lad det hvile lidt, og skær det i skiver.`
  if (/\brejer/.test(both)) return `Steg ${what} på en varm pande i 3 min, til de er lyserøde hele vejen igennem.`
  if (/\b(and|andebryst)\b/.test(both))
    return `Steg ${what} med skindsiden nedad på en pande i 10 min, vend og steg 8 min mere. Lad kødet hvile, og skær det i skiver.`
  if (/^frikadeller/.test(label)) return `Rør farsen, form frikadeller${amt ? ` af ${amt} fars` : ''}, og steg dem på en pande i 20 min, til de er gennemstegte.`
  if (/^ris$/.test(label)) return `Kog ${amt ? `${amt} ` : ''}ris efter anvisningen, bred dem ud på en bakke og lad dem køle helt af, så de ikke klistrer på panden.`
  if (/^pastasauce/.test(label)) return 'Svits hakket løg og hvidløg i olie, tilsæt flåede tomater, og lad saucen simre i 15 min. Smag til med salt og peber.'
  return dish
}

/** Rester i retten, der skal laves fra bunden, hvis man ikke har dem */
export const needsPrep = (r: Recipe, all: Recipe[]) => r.ingredients.filter((i) => i.leftover && freshExtra(i, all) > 0)
