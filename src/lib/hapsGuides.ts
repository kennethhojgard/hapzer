/**
 * Guiderne i Spørg Haps. Haps åbner det rigtige sted i appen og sætter en ring om den knap, trinnet handler om.
 * Flyttes eller omdøbes en knap, skal trinnet her rettes med. Findes knappen ikke på skærmen, vises teksten uden ring,
 * så et trin skal kunne forstås alene.
 */
export interface GuideStep {
  /** Stedet i appen (hash uden #). Samme hash som trinnet før betyder, at siden bliver stående */
  hash: string
  /** Det, ringen sættes om. Første synlige vinder */
  target?: string
  /** Kun elementer, der indeholder denne tekst */
  has?: string
  text: string
}
export interface Guide {
  id: string
  icon: string
  title: string
  /** Ord, der får Haps til at tilbyde guiden, når man spørger "hvordan ..." */
  words: RegExp
  steps: GuideStep[]
}

const DAY = '.day-hero:not(.past)'

export const GUIDES: Guide[] = [
  {
    id: 'rundtur',
    icon: 'sun',
    title: 'Rundtur i Hapzer',
    words: /hapzer|appen|kommer? (jeg |vi )?i gang|rundtur|starter/,
    steps: [
      { hash: 'profil', target: '.view .panel', text: 'Start med at skrive, hvem der spiser med. Alder giver de rigtige portioner, og allergier holder retter ude af forslagene. Med blyanten retter I en person.' },
      { hash: 'profil/koekken', target: '.view .panel', text: 'Vælg det køkkenudstyr, I har. Så får I ikke forslag til retter, I ikke kan lave.' },
      { hash: 'kalender', target: `${DAY}, .empty-week`, text: 'Her er ugens madplan. Hapzer foreslår en ret til hver dag, og I kan skifte alt ud.' },
      { hash: 'indkob', target: '.shop-actions .btn', has: 'Fra madplan', text: 'Fra madplan samler alle varer til ugens retter i én indkøbsliste, delt op efter butikkens afdelinger.' },
      { hash: 'budget', target: '.budget-card', text: 'Her ser I, hvad madplanen koster, og hvad I har brugt.' },
      { hash: 'kalender', target: '.haps-btn', text: 'Tryk på mig, når I er i tvivl. Et tal på knappen betyder, at der er en ny besked.' },
    ],
  },
  {
    id: 'skift-ret',
    icon: 'refresh',
    title: 'Skift en ret i madplanen',
    words: /(skift|byt|ændr|vælg|fjern|ret).*(ret|dag|aftensmad|madplan)|spiser? ude/,
    steps: [
      { hash: 'kalender', target: `${DAY} [aria-label="Foreslå en anden ret"]`, text: 'Den runde pil giver en ny ret til dagen. Tryk igen, til I finder en, I har lyst til.' },
      { hash: 'kalender', target: `${DAY} [aria-label="Vælg selv"]`, text: 'Med blyanten vælger I selv retten. Her kan I også skrive, at I spiser ude eller skal have rester.' },
      { hash: 'kalender', target: '.day-hero-img', text: 'Tryk på billedet for at se opskriften.' },
    ],
  },
  {
    id: 'tilpas-ugen',
    icon: 'filter',
    title: 'Tilpas hele ugen',
    words: /tilpas|hele ugen|ugen om|optimer|planlægger|næste uge/,
    steps: [
      { hash: 'kalender', target: '[aria-label="Tilpas ugen"], .empty-week .btn', text: 'Her laver I hele ugen om på én gang: budget, hvor mange dage med fisk, vegetar og kød, og hvilken type mad hver dag skal være.' },
      { hash: 'kalender', target: '[aria-label="Næste uge"]', text: 'Pilen fører til næste uge, så I kan planlægge i god tid.' },
      { hash: 'profil/madplan', target: '.view .panel', text: 'Det, I vælger her, gælder alle uger fremover.' },
    ],
  },
  {
    id: 'indkoebsliste',
    icon: 'indkob',
    title: 'Lav indkøbslisten',
    words: /indkøb|handle|varer|\bliste/,
    steps: [
      { hash: 'indkob', target: '.shop-actions .btn', has: 'Fra madplan', text: 'Tryk her, så kommer alle varer til ugens retter på listen.' },
      { hash: 'indkob', target: '.add-row', text: 'Skriv andre varer her. Mængden må gerne stå med, fx 2 l mælk.' },
      { hash: 'indkob', target: '.shop-now-btn', text: 'I butikken trykker du på Jeg handler nu. Knappen er her, når der er varer på listen.' },
      { hash: 'indkob', target: '[aria-label="Indstillinger for indkøb"]', text: 'Her vælger I faste indkøbsdage og de butikker, I handler i.' },
    ],
  },
  {
    id: 'derhjemme',
    icon: 'fridge',
    title: 'Brug det, I har derhjemme',
    words: /derhjemme|køleskab|fryser|skab|basisvare|rester|madspild/,
    steps: [
      { hash: 'indkob/koel', target: '.home-tabs', text: 'Skriv, hvad I har i køleskabet, fryseren og skabet. Hele husstanden ser den samme liste.' },
      { hash: 'indkob/koel', target: '.fridge-panel', text: 'Tryk på en vare, når den er brugt op.' },
      { hash: 'indkob/koel', target: '.haps-btn', text: 'Spørg mig: Hvad kan vi lave med det, vi har? Så finder jeg retter, hvor I mangler mindst.' },
    ],
  },
  {
    id: 'budget',
    icon: 'budget',
    title: 'Hold øje med budgettet',
    words: /budget|kvittering|\bbon\b|forbrug|penge/,
    steps: [
      { hash: 'budget', target: '[aria-label="Større budget"]', text: 'Sæt jeres budget for ugen med minus og plus. Forslagene til madplanen retter sig efter det.' },
      { hash: 'budget', target: '.budget-card .btn', has: 'Scan kvittering', text: 'Gem kvitteringen efter indkøb, så ser I, hvad I faktisk har brugt.' },
      { hash: 'budget', target: '.segmented button', has: 'Historik', text: 'Under Historik står uge for uge, måned for måned og hvordan priserne udvikler sig.' },
    ],
  },
  {
    id: 'find-opskrift',
    icon: 'opskrifter',
    title: 'Find eller tilføj en opskrift',
    words: /opskrift|favorit|søg/,
    steps: [
      { hash: 'opskrifter', target: '.search-row', text: 'Søg på en ret eller en råvare. Knappen ved siden af har filtre som tid, land og udstyr.' },
      { hash: 'opskrifter', target: '.chip-row .chip', has: 'Favoritter', text: 'Her er jeres favoritter. Tryk på hjertet på en opskrift for at gemme den.' },
      { hash: 'opskrifter', target: '[aria-label="Ny opskrift"]', text: 'Med plus skriver I jeres egne opskrifter ind.' },
    ],
  },
  {
    id: 'familien-med',
    icon: 'users',
    title: 'Få familien med',
    words: /inviter|familie|husstand|medlem|\bkode|partner|kæreste|påmind|notifikation|google/,
    steps: [
      { hash: 'profil', target: '[aria-label="Indstillinger"]', text: 'Husstanden ligger i indstillingerne under Profil.' },
      { hash: 'profil/indstillinger', target: '.sheet .invite', text: 'Send koden til dem, der skal være med. De opretter en konto og skriver koden, og så deler I madplan og indkøbsliste.' },
      { hash: 'profil/indstillinger', target: '.sheet .panel', has: 'Google Kalender', text: 'Forbind Google Kalender, så står madplanen også dér.' },
      { hash: 'profil/notifikationer', target: '.sheet .panel', has: 'Påmindelser', text: 'Bag klokken er beskeder og påmindelser samlet. Slå påmindelser til, fx når der skal tages kød op af fryseren.' },
    ],
  },
]

/** Guiden til et "hvordan"-spørgsmål. Rundturen kommer sidst, da "appen" også kan stå i de andre */
export const guideFor = (q: string) => [...GUIDES.slice(1), GUIDES[0]].find((g) => g.words.test(q))

const KEY = 'hapzer:haps-guider'
export const guidesDone = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
export const markGuideDone = (id: string) => {
  try {
    localStorage.setItem(KEY, JSON.stringify([...new Set([...guidesDone(), id])]))
  } catch {
    /* fluebenet er kun pynt */
  }
}

/** Sat, når fanen Guider har været åbnet, så prikken på Haps-knappen ikke bliver ved */
const SHOWN = 'hapzer:haps-guider-vist'
export const guidesShown = (): boolean => {
  try {
    return localStorage.getItem(SHOWN) === '1' || guidesDone().length > 0
  } catch {
    return true
  }
}
export const markGuidesShown = () => {
  try {
    localStorage.setItem(SHOWN, '1')
  } catch {
    /* så kommer prikken bare igen */
  }
}
