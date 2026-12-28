/**
 * Hapzers UI-bibliotek. Hvert element vises med appens egne komponenter og klasser, så biblioteket altid
 * ligner appen. `regel` er reglerne for brug. `node design/byg.mjs` laver UI-BIBLIOTEK.md og siden til Claude.
 */
import { useEffect, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans'
import '../src/index.css'
import '../src/lib/theme'
import '../src/components/pickers.css'
import '../src/components/shopping-extras.css'
import '../src/components/thermomix.css'
import '../src/components/cookmode.css'
import '../src/components/shopmode.css'
import '../src/components/household.css'
import './bibliotek.css'
import { Icon, iconNames } from '../src/components/Icon'
import { BottomNav } from '../src/components/BottomNav'
import { TopBanner } from '../src/components/TopBanner'
import { TimeChip } from '../src/components/TimeChip'
import { PriceChip } from '../src/components/PriceChip'
import { StoreBadge } from '../src/components/StoreBadge'
import { ThermomixBadge } from '../src/components/ThermomixBadge'
import { CuisineIcon, CuisineLabel } from '../src/components/CuisineIcon'
import { IngredientIcon } from '../src/components/IngredientIcon'
import { RecipeCard } from '../src/components/RecipeCard'
import { RecipeImage } from '../src/components/RecipeImage'
import { SeasonCard } from '../src/components/SeasonCard'
import { RatingButtons } from '../src/components/RatingButtons'
import { WeekStatsBoxes } from '../src/components/WeekStatsBoxes'
import { DateField, TimeField } from '../src/components/Pickers'
import { catalog } from '../src/data/catalog'
import { photoFor } from '../src/data/recipePhotos'

const nop = () => {}
const base = import.meta.env.BASE_URL
const all = catalog().filter((r) => photoFor(r))
const ret = (word: string, i = 0) => all.find((r) => r.title.toLowerCase().includes(word)) ?? all[i]
const retA = ret('bibimbap', 0)
const retB = ret('moqueca', 1)
const retC = catalog().find((r) => !photoFor(r)) ?? all[2]

function V({ t, n, bred, children }: { t: string; n?: string; bred?: boolean; children: ReactNode }) {
  return (
    <figure className={bred ? 'bred' : undefined}>
      <figcaption>
        <b>{t}</b>
        {n && <span>{n}</span>}
      </figcaption>
      {children}
    </figure>
  )
}

const Bid = () => (
  <svg viewBox="0 0 60 24" aria-hidden="true">
    <path d="M0 12H6A9 9 0 0 0 22 16A9 9 0 0 0 38 16A9 9 0 0 0 54 12H60" />
  </svg>
)

const Paneler = ({ midt }: { midt: ReactNode }) => (
  <div className="stak" style={{ gap: 14 }}>
    <div className="panel">
      <div className="field-row">
        <span>Fisk om ugen</span>
        <strong>2</strong>
      </div>
    </div>
    {midt}
    <div className="panel">
      <div className="field-row">
        <span>Budget pr. uge</span>
        <strong>900 kr.</strong>
      </div>
    </div>
  </div>
)

const Kant = ({ kant }: { kant: ReactNode }) => (
  <div className="kant-vis">
    <div className="oeverst">Passer til jeres kalender</div>
    <div className="nederst">
      {kant}
      Første måned med Plus er gratis
    </div>
  </div>
)

const NuNy = ({ nu, ny, dark }: { nu: ReactNode; ny: ReactNode; dark?: boolean }) => (
  <div className="nu-ny">
    <div data-theme={dark ? 'dark' : undefined}>
      <small>Nu</small>
      {nu}
    </div>
    <div data-theme={dark ? 'dark' : undefined}>
      <small>Forslag</small>
      {ny}
    </div>
  </div>
)

const flise = (id: string, label: string, on: boolean) => (
  <button key={id} data-valg className={`equip-btn${on ? ' on' : ''}`}>
    <img className="equip-img" src={`${base}equipment/${id}.webp`} alt="" />
    <span className="equip-label">{label}</span>
  </button>
)
const note = (id: string, label: string, on = false) => (
  <button key={id} data-valg className={`note-tile${on ? ' on' : ''}`}>
    <img src={`${base}notes/${id}.webp`} alt="" />
    <span>{label}</span>
  </button>
)
const vare = (navn: string, antal: string, ekstra?: ReactNode, checked?: boolean) => (
  <li className={checked ? 'checked' : ''}>
    <button className="check" aria-label={`Afkryds ${navn}`}>{checked && <Icon name="check" size={16} />}</button>
    <span className="shop-name">
      <IngredientIcon name={navn} size="small" />
      <span className="shop-label">
        <span className="shop-title">
          {navn} {ekstra}
        </span>
      </span>
      <span className="shop-amount">{antal}</span>
    </span>
    <button className="icon-btn small subtle" aria-label={`Fjern ${navn}`}>
      <Icon name="close" size={16} />
    </button>
  </li>
)

interface Element {
  id: string
  gruppe: string
  regel: string
  vis: ReactNode
}

const KNAP = 'Knapper og kontrolelementer'
const NAV = 'Navigation og status'
const KORT = 'Kort og moduler'
const CHIP = 'Chips, badges og ikoner'
const DIV = 'Sektions-dividere'
const FOR = 'Forslag'

export const elementer: Element[] = [
  {
    id: 'Knapper',
    gruppe: KNAP,
    regel: `Seks slags knapper, hver med sit formål.

| Knap | Klasse | Bruges til |
| --- | --- | --- |
| Primær | \`btn primary\` | Det vigtigste på skærmen. Højst én pr. kort eller ark |
| Sekundær | \`btn secondary\` | Et lige så godt valg ved siden af den primære |
| Accent | \`btn accent\` | Et særligt øjeblik, fx at gå i gang med at lave mad. Højst én pr. skærm |
| Omrids | \`btn ghost\` | Fortryd, annuller og mindre vigtige valg |
| Slet | \`btn danger-solid\` | Kun i en dialogboks, når noget slettes |
| Tekst | \`text-btn\` | Små handlinger inde i et kort, fx "Fortryd" |

- Knapper er 46 px høje. \`full\` fylder hele bredden.
- Teksten er et udsagnsord: "Gem", "Vælg ret", "Læg i madplanen". Ikke "OK", når der findes et bedre ord.
- Tekst må aldrig løbe ud over knappen. Tjek ved 320, 360 og 390 px.
- To knapper ved siden af hinanden står i \`action-row\`. Den primære står først i kort og sidst i dialogbokse.`,
    vis: (
      <>
        <V t="Primær" n="Det vigtigste valg">
          <div className="stak">
            <button className="btn primary full">Læg i madplanen</button>
            <button className="btn primary full" disabled>Ikke klar endnu</button>
          </div>
        </V>
        <V t="Sekundær og omrids" n="Andet valg, og det man kan springe over">
          <div className="stak">
            <button className="btn secondary full"><Icon name="refresh" size={18} /> Foreslå en anden ret</button>
            <button className="btn ghost full">Annuller</button>
          </div>
        </V>
        <V t="Accent og slet" n="Sjældne øjeblikke">
          <div className="stak">
            <button className="btn accent full">Start madlavning</button>
            <button className="btn danger-solid full">Slet opskriften</button>
          </div>
        </V>
        <V t="Tekstknap" n="Små handlinger inde i et kort">
          <div className="raekke">
            <button className="text-btn">Vælg alt</button>
            <button className="text-btn"><Icon name="plus" size={16} /> Tilføj</button>
            <button className="text-btn danger">Fjern</button>
          </div>
        </V>
        <V t="Knapper på række" n="Én bred og resten som ikoner">
          <div className="action-row">
            <button className="btn primary">Se opskriften</button>
            <button className="btn secondary icon-only" style={{ flex: 'none' }} aria-label="Foreslå en anden ret"><Icon name="refresh" size={18} /></button>
            <button className="btn secondary icon-only" style={{ flex: 'none' }} aria-label="Vælg selv"><Icon name="edit" size={18} /></button>
          </div>
        </V>
      </>
    ),
  },
  {
    id: 'Ikonknapper',
    gruppe: KNAP,
    regel: `Knapper uden tekst. Bruges kun, når ikonet er til at forstå alene: luk, rediger, del, filter.

- \`icon-btn\` (44 px) i ark og kort, \`icon-btn small\` (36 px) i rækker, \`icon-btn small subtle\` til krydset yderst i en række.
- \`filter-btn\` står altid til højre for søgefeltet og viser antal valgte filtre.
- \`hero-btn\` er rund og ligger oven på et foto. \`banner-btn\` ligger oven på topbanneret.
- \`info-btn\` (i) åbner en forklaring.
- Alle skal have \`aria-label\` med det, knappen gør.`,
    vis: (
      <>
        <V t="I kort og ark">
          <div className="raekke">
            <button className="icon-btn" aria-label="Luk"><Icon name="close" /></button>
            <button className="icon-btn small" aria-label="Rediger"><Icon name="edit" size={18} /></button>
            <button className="icon-btn small subtle" aria-label="Fjern"><Icon name="close" size={16} /></button>
            <button className="info-btn" aria-label="Forklaring">i</button>
          </div>
        </V>
        <V t="Filter" n="Med og uden valgte filtre">
          <div className="raekke">
            <button className="filter-btn" aria-label="Filtre"><Icon name="filter" /></button>
            <button className="filter-btn on" aria-label="Filtre, 3 valgt"><Icon name="filter" /><span className="filter-count">3</span></button>
          </div>
        </V>
        <V t="Oven på billeder" n="Rund på fotos, glas på bannere">
          <div className="raekke" style={{ background: '#1D4F27', padding: 14, borderRadius: 14 }}>
            <button className="hero-btn" aria-label="Del"><Icon name="share" /></button>
            <button className="hero-btn hero-heart on" aria-label="Favorit"><Icon name="heart" filled /></button>
            <button className="banner-btn" aria-label="Indstillinger"><Icon name="settings" /></button>
            <button className="banner-btn primary">I dag</button>
          </div>
        </V>
      </>
    ),
  },
  {
    id: 'Stepper',
    gruppe: KNAP,
    regel: `Minus og plus til små tal: personer, dage, budget.

- Bruges, når tallet er mellem 0 og cirka 20, eller når man skruer i faste trin (budget i trin af 50 kr.).
- Tallet står altid med enhed: "4 pers.", "900 kr.".
- Teksten står til venstre i en \`field-row\`, stepperen til højre.
- Knappen gråner ud, når man ikke kan komme længere.`,
    vis: (
      <>
        <V t="I en række">
          <div className="panel">
            <div className="field-row">
              <span>Antal personer</span>
              <div className="stepper"><button aria-label="Færre">−</button><span>4 pers.</span><button aria-label="Flere">+</button></div>
            </div>
          </div>
        </V>
        <V t="Ved grænsen">
          <div className="panel">
            <div className="field-row">
              <span>Fiskedage</span>
              <div className="stepper"><button aria-label="Færre" disabled>−</button><span>0 dage</span><button aria-label="Flere">+</button></div>
            </div>
          </div>
        </V>
      </>
    ),
  },
  {
    id: 'Kontakter',
    gruppe: KNAP,
    regel: `Kontakt til noget, der er til eller fra. Afkrydsning til noget, der er gjort.

- Kontakten er en almindelig \`<input type="checkbox">\`. Den får automatisk appens udseende.
- Den virker med det samme. Der skal ikke trykkes "Gem" bagefter.
- Teksten fortæller, hvad der sker, når den er slået til.
- Afkrydsning (\`check\`) bruges kun på indkøbslisten og lignende lister.`,
    vis: (
      <>
        <V t="Kontakt">
          <div className="panel">
            <label className="check-row"><input type="checkbox" defaultChecked /> Mind mig om at tage op af fryseren</label>
            <label className="check-row"><input type="checkbox" /> Vis kun retter i sæson</label>
          </div>
        </V>
        <V t="Afkrydsning" n="Tryk på en vare">
          <ul className="shop-list">
            {vare('Gulerødder', '500 g')}
            {vare('Løg', '3 stk.', undefined, true)}
          </ul>
        </V>
      </>
    ),
  },
  {
    id: 'Felter',
    gruppe: KNAP,
    regel: `Felter til tekst og søgning.

- Navnet på feltet står over det, aldrig kun som grå tekst inde i det.
- Teksten er 16 px. Er den mindre, zoomer iPhone ind.
- Hjælpetekst (\`hint\`) står under feltet. Fejl står samme sted i en \`error-msg\`.
- Tastaturet må ikke springe op af sig selv, når et ark åbner.
- Søgefeltet har forstørrelsesglas til venstre og filterknappen udenfor til højre.
- Eksempler i felter må ikke være rigtige navne på jer.`,
    vis: (
      <>
        <V t="Tekstfelt med hjælp">
          <div className="form">
            <label>Husstandens navn<input className="input" defaultValue="Køkkenet på 2. sal" /><span className="hint">Vises for alle i husstanden</span></label>
          </div>
        </V>
        <V t="Søgning med filter">
          <div className="search-row">
            <div className="search-box"><Icon name="sog" size={20} /><input aria-label="Søg" placeholder="Søg efter ret eller vare" /></div>
            <button className="filter-btn" aria-label="Filtre"><Icon name="filter" /></button>
          </div>
        </V>
        <V t="Tilføj til en liste">
          <div className="add-row">
            <input className="input" aria-label="Ny vare" placeholder="Fx 2 liter mælk" />
            <button className="btn primary icon-only" aria-label="Tilføj"><Icon name="plus" /></button>
          </div>
        </V>
      </>
    ),
  },
  {
    id: 'DatoOgTid',
    gruppe: KNAP,
    regel: `Appens egne vælgere til dato og klokkeslæt.

- Brug \`DateField\` og \`TimeField\` fra \`components/Pickers.tsx\`. Telefonens egne vælgere (\`type="date"\` og \`type="time"\`) bruges aldrig.
- Vælgeren folder sig ud lige under knappen og lukker, når der er valgt.`,
    vis: (
      <>
        <V t="Dato, foldet ud"><div className="field"><DateField value="2027-01-14" onChange={nop} /></div></V>
        <V t="Klokkeslæt"><div className="field"><TimeField value="17:30" onChange={nop} /></div></V>
        <V t="Tom"><div className="field"><DateField value="" onChange={nop} /></div></V>
      </>
    ),
  },
  {
    id: 'Bedoemmelse',
    gruppe: KNAP,
    regel: `Tre svar på, hvordan retten smagte: nej tak, god, elsker.

- Den lille udgave (\`compact\`) bruges i kalenderen, den store hvor der er plads.
- "Elsker" gør retten til favorit. Der skal ikke være en ekstra favoritknap ved siden af.`,
    vis: (
      <>
        <V t="Stor"><RatingButtons recipeId="eksempel" /></V>
        <V t="Lille"><div className="day-rate"><span>Hvordan smagte det?</span><RatingButtons recipeId="eksempel" compact /></div></V>
      </>
    ),
  },
  {
    id: 'Bundmenu',
    gruppe: NAV,
    regel: `Den flydende menu nederst: Kalender, Opskrifter, Indkøb, Budget, Profil.

- Altid fem punkter i den rækkefølge. Hver funktion bor kun ét sted.
- Tallet på Indkøb viser varer, der mangler at blive krydset af.
- Sider skal have luft nederst, så menuen ikke dækker indhold. Det klarer klassen \`view\`.
- Menuen gemmes i fuldskærm: "Jeg handler nu" og "Tilbered".`,
    vis: (
      <V t="Bundmenu" n="Tryk på et punkt">
        <div className="skaerm" style={{ height: 104 }}><BottomNav active="kalender" onChange={nop} badge={12} /></div>
      </V>
    ),
  },
  {
    id: 'Topbanner',
    gruppe: NAV,
    regel: `Illustreret top på hver af de fem hovedsider.

- Én linje overskrift, og eventuelt en lille gul linje over og en kort linje under.
- Teksten står nederst til venstre, hvor billedet er mørkest.
- Højst to knapper øverst til højre. De er altid \`banner-btn\`.
- Undersider og ark har ikke banner.`,
    vis: (
      <>
        <V t="Kalender">
          <div className="skaerm"><TopBanner image="kalender" eyebrow="Uge 1" title="Madplan" subtitle="4. til 10. januar" topActions={<button className="banner-btn" aria-label="Del"><Icon name="share" /></button>} /></div>
        </V>
        <V t="Indkøb">
          <div className="skaerm"><TopBanner image="indkob" title="Indkøb" subtitle="12 varer mangler" topActions={<button className="banner-btn" aria-label="Indstillinger"><Icon name="settings" /></button>} /></div>
        </V>
      </>
    ),
  },
  {
    id: 'Faner',
    gruppe: NAV,
    regel: `Faner (\`segmented\`) skifter mellem 2 til 4 visninger af det samme.

- Ét ord pr. fane, højst to. Ord må ikke knække.
- Fire faner bruger \`segmented four\` med lidt mindre skrift.
- Faner bruges ikke til at vælge filtre. Der bruges chips.
- "Hop til dag" (\`week-jump\`) bruges kun i ugevisningen og bliver siddende øverst, når man ruller.`,
    vis: (
      <>
        <V t="Tre faner"><div className="segmented"><button className="on">I dag</button><button>Uge</button><button>Måned</button></div></V>
        <V t="Fire faner"><div className="segmented four"><button className="on">Råvaren</button><button>Pris</button><button>Retter</button><button>Næring</button></div></V>
        <V t="Hop til dag" n="I dag er tonet, den valgte er fyldt">
          <div className="week-jump" style={{ position: 'static' }}>
            {['ma', 'ti', 'on', 'to', 'fr', 'lø', 'sø'].map((d, i) => (
              <button key={d} className={i === 2 ? 'today' : i === 3 ? 'on' : ''}><span>{d}</span><strong>{i + 4}</strong></button>
            ))}
          </div>
        </V>
      </>
    ),
  },
  {
    id: 'Bundark',
    gruppe: NAV,
    regel: `Ark, der glider op fra bunden. Bruges til alt, der åbner oven på en side.

- Brug komponenten \`Sheet\`. Titel til venstre, luk til højre.
- \`tall\`, når indholdet skifter højde (faner). \`bare\`, når et foto skal helt ud til kanten.
- Skal der gemmes, står knapperne i \`sheet-footer\` og bliver siddende i bunden.
- Højst ét ark oven på et andet.`,
    vis: (
      <V t="Ark med knapper i bunden">
        <div className="skaerm" style={{ height: 360 }}>
          <div className="sheet-backdrop">
            <div className="sheet">
              <div className="sheet-handle" />
              <header className="sheet-header"><h2>Filtre</h2><button className="icon-btn" aria-label="Luk"><Icon name="close" /></button></header>
              <div className="sheet-body">
                <fieldset className="filter-group"><legend>Type</legend><div className="chip-row"><button data-valg className="chip on">Suppe</button><button data-valg className="chip">Pasta</button><button data-valg className="chip">Hyggemad</button></div></fieldset>
                <div className="sheet-footer"><button className="btn ghost">Nulstil</button><button className="btn primary">Vis 37 retter</button></div>
              </div>
            </div>
          </div>
        </div>
      </V>
    ),
  },
  {
    id: 'Dialogboks',
    gruppe: NAV,
    regel: `Et kort spørgsmål midt på skærmen.

- Brug \`askConfirm()\` og \`showAlert()\` fra \`components/Dialog.tsx\`. Browserens egne bokse bruges aldrig.
- Bruges kun, når noget ikke kan fortrydes. Kan det fortrydes, så gør det og vis "Fortryd".
- Spørgsmålet siger, hvad der sker. Knappen gentager det: "Slet", ikke "OK".`,
    vis: (
      <V t="Bekræft sletning">
        <div className="skaerm" style={{ height: 240 }}>
          <div className="dialog-backdrop"><div className="dialog"><p>Vil du slette opskriften? Den forsvinder også fra madplanen.</p><div className="dialog-actions"><button className="btn ghost">Annuller</button><button className="btn danger-solid">Slet</button></div></div></div>
        </div>
      </V>
    ),
  },
  {
    id: 'Beskeder',
    gruppe: NAV,
    regel: `Svar på noget, man har gjort, og tilstand for forbindelsen.

- \`success-msg\` og \`error-msg\` står lige der, hvor man trykkede.
- En fejl siger, hvad der gik galt, og hvad man kan gøre. Ingen fejlkoder.
- \`status-pill\` bruges til tilstande, der varer ved: synkroniseret, venter, uden net.
- Farven står aldrig alene. Der er altid ord på.`,
    vis: (
      <>
        <V t="Beskeder">
          <div className="stak">
            <div className="status-msg success-msg">Madplanen er gemt.</div>
            <div className="status-msg error-msg">Der er ikke forbindelse. Prøv igen om lidt.</div>
            <div className="toast-inline">Lagt på indkøbslisten</div>
          </div>
        </V>
        <V t="Tilstand">
          <div className="raekke"><span className="status-pill synced">Synkroniseret</span><span className="status-pill pending">Venter</span><span className="status-pill offline">Uden net</span><span className="status-pill error">Fejl</span></div>
        </V>
      </>
    ),
  },
  {
    id: 'Fremdrift',
    gruppe: NAV,
    regel: `Bjælker, der viser, hvor langt man er, eller hvor meget der er brugt.

- \`progress\` til indkøbslisten, \`budget-bar\` til penge, \`health-bar\` til ugens kostråd.
- Er budgettet overskredet, bliver bjælken orange (\`over\`). Beløbet står altid ved siden af.`,
    vis: (
      <>
        <V t="Indkøb"><div className="stak"><span>8 af 12 varer</span><div className="progress"><span style={{ width: '66%' }} /></div></div></V>
        <V t="Budget">
          <div className="panel">
            <div className="field-row"><span>Brugt</span><strong>640 kr. af 900 kr.</strong></div>
            <div className="budget-bar"><span style={{ width: '71%' }} /></div>
            <div className="field-row"><span>Over budget</span><strong>980 kr. af 900 kr.</strong></div>
            <div className="budget-bar over"><span style={{ width: '100%' }} /></div>
          </div>
        </V>
      </>
    ),
  },
  {
    id: 'TomTilstand',
    gruppe: NAV,
    regel: `Det, man ser, når der ikke er noget endnu.

- Et ikon, én sætning om, hvad der kommer her, og den knap, der fylder det.
- Aldrig bare en tom side eller "Ingen data".`,
    vis: (
      <>
        <V t="Tom liste"><div className="empty-state"><Icon name="indkob" size={40} /><p>Tryk "Fra madplan", så samles varerne efter butikkens afdelinger.</p><button className="btn primary">Fra madplan</button></div></V>
        <V t="Tom uge"><div className="empty-week"><span className="empty-week-icon"><Icon name="kalender" /></span><span className="empty-week-text"><strong>Ugen er tom</strong><span>Få forslag til alle syv dage</span></span><button className="btn primary"><Icon name="wand" size={18} /> Planlæg ugen</button></div></V>
      </>
    ),
  },
  {
    id: 'Opskriftskort',
    gruppe: KORT,
    regel: `En ret i en liste. Brug komponenten \`RecipeCard\`.

- Billede, navn på højst to linjer, og én linje med land, tid og pris i den rækkefølge.
- Mangler der et foto, vises hovedingrediensen på en farvet flade efter type: fisk blå, kylling gul, kød brun, svin orange, grønt grøn.
- \`compact\` bruges, når kortet står inde i et andet kort.`,
    vis: (
      <>
        <V t="Med foto"><div className="card-list"><RecipeCard recipe={retA} onClick={nop} /><RecipeCard recipe={retB} onClick={nop} /></div></V>
        <V t="Uden foto"><RecipeCard recipe={retC} onClick={nop} /></V>
      </>
    ),
  },
  {
    id: 'Dagskort',
    gruppe: KORT,
    regel: `Dagens ret i kalenderen. Samme kort i "I dag" og "Uge".

- Rækkefølge: foto, navn, chips, tips, knapper, bedømmelse.
- Dags dato har grøn kant. Dage, der er gået, er dæmpede.
- Delene i kortet har 10 px imellem sig og ingen egne marginer.
- Højst én primær knap. Resten er ikonknapper.`,
    vis: (
      <>
        <V t="Dag med ret">
          <div className="day-hero today">
            <button className="day-hero-img" aria-label="Åbn retten"><RecipeImage recipe={retA} size="hero" /><span className="day-hero-date">I dag 6.</span><span className="day-hero-tag">Forslag</span></button>
            <div className="day-hero-body">
              <h2 className="day-hero-title">{retA.title}</h2>
              <div className="recipe-meta"><span className="chip small cuisine-chip"><CuisineIcon cuisine={retA.cuisine} /></span><TimeChip minutes={40} small /><span className="chip small portion-chip"><Icon name="users" size={14} /> 4 pers.</span><PriceChip kr={112} small /></div>
              <div className="action-row"><button className="btn primary">Se opskriften</button><button className="btn secondary icon-only" aria-label="Foreslå en anden ret"><Icon name="refresh" size={18} /></button><button className="btn secondary icon-only" aria-label="Vælg selv"><Icon name="edit" size={18} /></button></div>
            </div>
          </div>
        </V>
        <V t="Tom dag"><div className="day-hero"><div className="day-hero-body empty-day"><p className="subtle">Der er ikke valgt en ret til denne dag.</p><button className="btn primary"><Icon name="plus" size={18} /> Vælg ret</button></div></div></V>
      </>
    ),
  },
  {
    id: 'Panel',
    gruppe: KORT,
    regel: `Det almindelige hvide kort til indstillinger og oplysninger.

- Overskrift (\`h3\`), højst én linje forklaring, og så indholdet.
- 16 px luft indeni, 14 px mellem kort, 20 px runde hjørner.
- Et kort i et kort bruger den lysegrå flade (\`--surface-2\`) og ingen skygge.
- Mange små indstillinger samles i \`prefs-card\` med tynde linjer imellem.`,
    vis: (
      <>
        <V t="Panel"><section className="panel"><h3>Ugens budget</h3><p className="hint">Bruges, når Hapzer foreslår retter.</p><div className="field-row"><span>Beløb</span><div className="stepper"><button aria-label="Mindre">−</button><span>900 kr.</span><button aria-label="Mere">+</button></div></div></section></V>
        <V t="Indstillinger samlet"><section className="prefs-section"><h4 className="prefs-section-title">Hverdage</h4><div className="prefs-card"><div className="field-row"><span>Højst tid</span><div className="stepper"><button aria-label="Mindre">−</button><span>40 min</span><button aria-label="Mere">+</button></div></div><div className="field-row"><span>Nye retter</span><div className="stepper"><button aria-label="Færre">−</button><span>2 stk.</span><button aria-label="Flere">+</button></div></div></div></section></V>
      </>
    ),
  },
  {
    id: 'Indkoebsliste',
    gruppe: KORT,
    regel: `Varer samlet efter butikkens afdelinger.

- Rækkefølge i rækken: afkrydsning, ikon, navn med mærker, mængde, fjern.
- Afdelingens navn står over kortet med små versaler.
- En krydset vare bliver grå med streg over og mister sine mærker.
- Hele navnet kan trykkes på, ikke kun firkanten.`,
    vis: (
      <V t="Frugt og grønt" n="Tryk på varerne">
        <div className="aisle"><h3>Frugt og grønt</h3><ul className="shop-list">{vare('Gulerødder', '1 kg', <span className="organic-tag">Øko</span>)}{vare('Kartofler', '2 kg', <span className="home-tag">Derhjemme</span>)}{vare('Citron', '2 stk.', undefined, true)}</ul></div>
      </V>
    ),
  },
  {
    id: 'Talbokse',
    gruppe: KORT,
    regel: `Små bokse med ét tal hver.

- To eller fire bokse, altid to på række på telefonen.
- Navn øverst, tal i midten, forklaring nederst.
- Tal med enhed: "640 kr.", "35 min". Pris skrives altid med "ca.", når den er regnet ud.`,
    vis: (
      <>
        <V t="Ugens fire tal"><WeekStatsBoxes stats={{ cost: 742, saved: 86, season: 9, leftovers: 2 } as never} /></V>
        <V t="Pris og sundhed"><div className="facts"><div><span className="fact-label">Pris</span><strong>112 kr.</strong><span className="hint">ca. 28 kr. pr. person</span></div><div><span className="fact-label">Sundhed</span><strong>God</strong><span className="hint">Okse · ca. 610 kcal</span></div></div></V>
      </>
    ),
  },
  {
    id: 'Tipbokse',
    gruppe: KORT,
    regel: `Korte tips og påmindelser inde i et kort.

- Grøn: et godt råd. Blå: fryser og ting derhjemme. Gul: travl aften. Rosa: fødselsdag. Rød: allergi.
- Ét ikon, højst to linjer.
- Højst to tips på samme dagskort. Det vigtigste først.`,
    vis: (
      <>
        <V t="Råd og fryser">
          <div className="stak" style={{ gap: 0 }}>
            <div className="leftover-tip"><Icon name="bulb" size={18} /><span>Lav dobbelt portion, så er der til frokost i morgen.</span></div>
            <button className="leftover-tip freezer-tip"><Icon name="snow" size={18} /><span>Fra fryseren: 500 g hakket oksekød. Tag det op aftenen før.</span></button>
          </div>
        </V>
        <V t="Aftaler, dage og allergi">
          <div className="stak">
            <p className="busy-line busy"><strong>Travl aften:</strong> Fodbold 17.00</p>
            <p className="birthday-line"><Icon name="kalender" size={16} /><span>Mormor har fødselsdag</span></p>
            <div className="conflict-box">Indeholder nødder, som én af jer ikke tåler.</div>
          </div>
        </V>
      </>
    ),
  },
  {
    id: 'Genvejskort',
    gruppe: KORT,
    regel: `En bred række, der fører et andet sted hen.

- Ikon i en rund firkant, titel, én linje forklaring og pil til højre.
- \`next-week-card\` til almindelige genveje, \`week-magic\` (grøn kant) til tryllestaven. Der er kun én tryllestav pr. side.`,
    vis: (
      <>
        <V t="Genvej"><button className="next-week-card"><span className="next-week-icon"><Icon name="kalender" /></span><span className="next-week-text"><strong>Næste uge er klar</strong>7 retter, ca. 742 kr.</span><span className="next-week-go">Se</span></button></V>
        <V t="Tryllestav"><button className="week-magic"><span className="week-magic-icon"><Icon name="wand" /></span><span className="week-magic-text"><strong>Gør ugen bedre</strong><small>Billigere og mere i sæson</small></span><Icon name="chevronRight" size={20} /></button></V>
      </>
    ),
  },
  {
    id: 'Fliser',
    gruppe: KORT,
    regel: `Billede over tekst, når man vælger mellem ting, der er nemme at genkende.

- Fire på række på telefonen.
- Valgt: grøn kant og lysegrøn flade. Ikke valgt: dæmpet billede.
- Teksten er ét eller to ord.`,
    vis: (
      <>
        <V t="Køkkenudstyr"><div className="equip-grid">{flise('ovn', 'Ovn', true)}{flise('airfryer', 'Airfryer', true)}{flise('grill', 'Grill', false)}{flise('wok', 'Wok', false)}</div></V>
        <V t="Hurtige valg"><div className="note-tiles">{note('rester', 'Rester', true)}{note('takeaway', 'Takeaway')}{note('ude-at-spise', 'Ude at spise')}{note('hos-familie', 'Hos familie')}</div></V>
      </>
    ),
  },
  {
    id: 'Saesonkort',
    gruppe: KORT,
    regel: `Viser, hvornår på året en ret er bedst. Brug komponenten \`SeasonCard\`.

- Tolv søjler, én pr. måned. Mørkegrøn er bedst. Måneden nu har kant.
- Sætningen over søjlerne siger det samme med ord.`,
    vis: <V t="I sæson"><SeasonCard recipe={retA} /></V>,
  },
  {
    id: 'Filterchips',
    gruppe: CHIP,
    regel: `Chips, man kan trykke på for at vælge.

- \`chip\` er 38 px høj. Valgt er fyldt grøn (\`on\`).
- Valg i samme gruppe betyder "eller". Valg i forskellige grupper betyder "og".
- Rækken må rulle til siden (\`scroll\`), når der er mere end cirka fem.
- Valgte filtre vises bagefter som små chips med kryds (\`active-filter\`).`,
    vis: (
      <>
        <V t="Vælg flere"><div className="chip-row"><button data-valg className="chip on">Alle</button><button data-valg className="chip">Favoritter</button><button data-valg className="chip"><CuisineLabel cuisine="Italiensk" /></button><button data-valg className="chip"><CuisineLabel cuisine="Mexicansk" /></button></div></V>
        <V t="Valgte filtre"><div className="chip-row"><button className="chip small active-filter">Suppe <Icon name="close" size={14} /></button><button className="chip small active-filter">Under 40 min <Icon name="close" size={14} /></button></div></V>
      </>
    ),
  },
  {
    id: 'Infochips',
    gruppe: CHIP,
    regel: `Fakta om en ret. De kan ikke vælges, men nogle åbner en forklaring.

- Fast rækkefølge: land, tid, personer, pris. Altid på én linje.
- Tid (\`TimeChip\`) går fra mørkegrøn til mørkerød, jo længere retten tager. Et plus betyder forarbejde dagen før.
- Pris (\`PriceChip\`) er gul med mønt. En grøn prik betyder, at noget er på tilbud.
- Personer er grå. Land er et flag, med navn hvor der er plads.`,
    vis: (
      <>
        <V t="På kort"><div className="recipe-meta"><span className="chip small cuisine-chip"><CuisineIcon cuisine="Italiensk" /></span><TimeChip minutes={30} small /><span className="chip small portion-chip"><Icon name="users" size={14} /> 4 pers.</span><PriceChip kr={98} small offer /></div></V>
        <V t="Tid fra hurtig til lang"><div className="raekke"><TimeChip minutes={15} /><TimeChip minutes={30} /><TimeChip minutes={45} /><TimeChip minutes={75} /><TimeChip minutes={180} ahead /></div></V>
        <V t="Butik og Thermomix"><div className="raekke"><StoreBadge id="netto" size="large" /><StoreBadge id="rema1000" size="large" /><StoreBadge id="lidl" size="large" /><ThermomixBadge large /></div></V>
      </>
    ),
  },
  {
    id: 'Varechips',
    gruppe: CHIP,
    regel: `Varer med tegnet ikon: køleskab, fryser, skab og basisvarer.

- Fast grøn flade: I har den. Grå med plus: et forslag, der kan tilføjes.
- Et tryk er nok. Der er ingen ekstra knapper i chippen.
- Navnet starter med stort.`,
    vis: (
      <>
        <V t="Har I hjemme"><div className="fridge-items">{['Æg', 'Smør', 'Gulerødder'].map((n) => <button key={n} className="fridge-item"><IngredientIcon name={n} size="small" /><span>{n}</span><Icon name="close" size={14} /></button>)}</div></V>
        <V t="Forslag"><div className="fridge-items">{['Løg', 'Fløde', 'Citron'].map((n) => <button key={n} className="fridge-item add"><IngredientIcon name={n} size="small" /><span>{n}</span><Icon name="plus" size={14} /></button>)}</div></V>
      </>
    ),
  },
  {
    id: 'Maerker',
    gruppe: CHIP,
    regel: `Bittesmå mærker ved siden af et navn. De kan ikke trykkes på.

- Grøn: øko og nyt. Blå: derhjemme eller i fryseren. Gul: tilbud og sidste chance. Orange: helligdag.
- Ét ord, højst to. Højst to mærker på samme navn.
- Tal i menuen og på filterknappen er altid hvide på orange.`,
    vis: (
      <>
        <V t="Ved en vare"><div className="raekke"><span className="organic-tag">Øko</span><span className="home-tag">Derhjemme</span><span className="price-tag offer">Tilbud</span><span className="price-tag guess">Anslået</span></div></V>
        <V t="Ved en dag eller ret"><div className="raekke"><span className="day-tag" style={{ margin: 0 }}>Nytårsdag</span><span className="next-week-new">Ny</span><span className="season-tag new" style={{ position: 'static', transform: 'none' }}>Ny i sæson</span><span className="season-tag last" style={{ position: 'static', transform: 'none' }}>Sidste chance</span></div></V>
        <V t="Tal"><div className="raekke"><span className="nav-badge" style={{ position: 'static' }}>12</span><span className="filter-count" style={{ position: 'static' }}>3</span><span className="staple-count">4 på listen</span></div></V>
      </>
    ),
  },
  {
    id: 'UiIkoner',
    gruppe: CHIP,
    regel: `Appens streg-ikoner. Brug \`<Icon name="…" />\`.

- Tegnet på et felt på 24 gange 24 med streg på 1,8 og runde ender. Nye ikoner tegnes på samme måde i \`components/Icon.tsx\`.
- 22 px i menu og knapper, 18 px ved siden af tekst, 14 til 16 px i chips.
- Ikonet arver tekstens farve. Kun hjertet må være fyldt.
- Brug et ikon herfra, før der tegnes et nyt, og brug aldrig emoji til knapper.`,
    vis: <V bred t={`Alle ${iconNames.length} ikoner`} n="Navnet er det, der skrives i koden"><div className="ikoner">{iconNames.map((n) => <div key={n}><Icon name={n} size={26} /><span>{n}</span></div>)}</div></V>,
  },
  {
    id: 'Madikoner',
    gruppe: CHIP,
    regel: `Tegnede billeder af råvarer, udstyr og temaer.

- Råvarer vises med \`<IngredientIcon name="…" />\`, der selv finder den rigtige tegning.
- Ét ikon viser én ting. To forskellige varer må aldrig dele tegning.
- Hvid baggrund fjernes. Filen er 160 px webp.
- Tegningerne bruges til mad og ting. Handlinger bruger altid streg-ikonerne.`,
    vis: (
      <>
        <V bred t="Råvarer" n="Et udvalg"><div className="ikoner">{['Tomat', 'Avokado', 'Laks', 'Kyllingebryst', 'Feta', 'Broccoli', 'Pasta', 'Citron', 'Hvidløg', 'Smør'].map((n) => <div key={n}><IngredientIcon name={n} size="large" /><span>{n}</span></div>)}</div></V>
        <V bred t="Temaer og udstyr"><div className="ikoner">{[['themes/suppe', 'Suppe'], ['themes/hygge', 'Hyggemad'], ['themes/hurtig', 'Hurtig mad'], ['themes/luksus', 'Luksus'], ['equipment/ovn', 'Ovn'], ['equipment/gryde-stoebejern', 'Gryde']].map(([s, n]) => <div key={s}><img src={`${base}${s}.webp`} alt="" /><span>{n}</span></div>)}</div></V>
      </>
    ),
  },
  {
    id: 'DividereApp',
    gruppe: DIV,
    regel: `Fire måder at skille afsnit ad på i appen. A bruges i dag. B, C og D er nye forslag og er ikke i appen endnu.

| Variant | Hvornår |
| --- | --- |
| A. Luft og overskrift | Mellem almindelige kort. Bruges i dag |
| B. Titel med linje | Når en lang side har flere emner, fx Profil og Budget |
| C. Bid-linje | Én gang på en side, hvor noget slutter, og noget nyt begynder. Biden er den fra logoet |
| D. Råvare-linje | Ved sæson og opskrifter, hvor råvaren passer til indholdet |

- Brug højst én slags på samme side ud over luft.
- Inde i et kort bruges kun den tynde linje (\`--line\`), aldrig B, C eller D.
- Er der luft nok, skal der ikke også være en linje.`,
    vis: (
      <>
        <V t="A. Luft og overskrift" n="Sådan er appen i dag"><Paneler midt={<h3 style={{ marginTop: 12 }}>Økonomi</h3>} /></V>
        <V t="B. Titel med linje" n="Forslag til lange sider"><Paneler midt={<div className="divider"><h3>Økonomi</h3></div>} /></V>
        <V t="C. Bid-linje" n="Forslag, med biden fra logoet"><Paneler midt={<div className="divider midt" role="separator"><Bid /></div>} /></V>
        <V t="D. Råvare-linje" n="Forslag til sæson og opskrifter"><Paneler midt={<div className="divider midt" role="separator"><img src={`${base}ingredients/citron.webp`} alt="" /></div>} /></V>
        <V t="Inde i et kort" n="Altid en tynd linje"><div className="prefs-card"><div className="field-row"><span>Mandag</span><span className="subtle">Suppe</span></div><div className="field-row"><span>Fredag</span><span className="subtle">Hyggemad</span></div></div></V>
      </>
    ),
  },
  {
    id: 'DividereHjemmeside',
    gruppe: DIV,
    regel: `Overgange mellem farvede afsnit på hapzer.dk. Bakken bruges i dag. Bid og dugkant er nye forslag og er ikke på hjemmesiden endnu.

| Variant | Hvornår |
| --- | --- |
| 1. Bakke | Standard mellem to farver. Bruges i dag |
| 2. Bakke med grøntsager | Kun på forsidens top. Bruges i dag |
| 3. Bid | Ét sted på siden, lige før det vigtigste, fx priserne |
| 4. Dugkant | Ved afsnit om at spise sammen |

- To afsnit med samme farve skilles kun med luft.
- Højst én særlig kant (2, 3 eller 4) pr. skærmhøjde.
- Kanten er pynt og skal have \`aria-hidden="true"\`.`,
    vis: (
      <>
        <V t="1. Bakke" n="Standard i dag"><Kant kant={<svg className="kant kant-bakke" viewBox="0 0 1440 130" preserveAspectRatio="none" aria-hidden="true"><path d="M0 62C320 0 620 20 860 46s400 22 580-16v100H0z" /></svg>} /></V>
        <V t="2. Bakke med grøntsager" n="Forsidens top i dag"><Kant kant={<><svg className="kant kant-bakke" viewBox="0 0 1440 130" preserveAspectRatio="none" aria-hidden="true"><path d="M0 62C320 0 620 20 860 46s400 22 580-16v100H0z" /></svg><div className="kant kant-have" aria-hidden="true">{['guleroedder', 'broccoli', 'tomat', 'champignon'].map((n) => <img key={n} src={`${base}ingredients/${n}.webp`} alt="" />)}</div></>} /></V>
        <V t="3. Bid" n="Forslag, med biden fra logoet"><Kant kant={<svg className="kant kant-bid" viewBox="0 0 120 46" aria-hidden="true"><circle cx="24" cy="4" r="22" /><circle cx="58" cy="18" r="26" /><circle cx="94" cy="6" r="24" /></svg>} /></V>
        <V t="4. Dugkant" n="Forslag, som kanten på en dug"><Kant kant={<div className="kant kant-dug" aria-hidden="true" />} /></V>
      </>
    ),
  },
  {
    id: 'Oprydning',
    gruppe: FOR,
    regel: `Steder, hvor appen i dag ser forskellig ud uden grund. Intet af det er ændret endnu.

1. **Fortryd-bjælken i "Jeg handler nu"** har hvid tekst på cremefarvet bund i mørk tilstand og kan næsten ikke læses.
2. **Lyse bokse i mørk tilstand.** Fryser-tip, "Derhjemme", allergi, "Venter" og "Sidste chance" er stadig lyse, når resten er mørkt.
3. **Slet-knappen** er samme orange som accent-knappen i mørk tilstand, og teksten har kontrast 2,5. En mørkere rød (\`#C2410F\`) skiller dem ad.
4. **Små mærker** har tre skriftstørrelser (10, 11 og 12 px). Forslaget er 12 px overalt.
5. **Runde hjørner** findes i 12, 16 og 18 px ud over de aftalte 10, 14 og 20.
6. **Den grønne knap** har creme tekst med kontrast 3,4. Anbefalingen er 4,5. En lidt mørkere grøn (\`#2B7D44\`) når 4,6.
7. **Den grå hjælpetekst** har kontrast 3,9 på creme. En lidt mørkere grå (\`#5F6156\`) når 5,7.`,
    vis: (
      <>
        <V t="1. Fortryd-bjælken" n="Mørk tilstand"><NuNy dark
          nu={<div className="shopmode-undo" style={{ position: 'static', width: '100%', animation: 'none' }}><span>Løg krydset af</span></div>}
          ny={<div className="shopmode-undo" style={{ position: 'static', width: '100%', animation: 'none', color: '#101913' }}><span>Løg krydset af</span></div>} /></V>
        <V t="2. Lyse bokse" n="Mørk tilstand"><NuNy dark
          nu={<><div className="leftover-tip freezer-tip" style={{ margin: 0 }}>Fra fryseren: kylling</div><span className="home-tag" style={{ margin: 0 }}>Derhjemme</span></>}
          ny={<><div className="leftover-tip" style={{ margin: 0, background: '#1B3444', color: '#A9D3EE' }}>Fra fryseren: kylling</div><span className="home-tag" style={{ margin: 0, background: '#1B3444', color: '#A9D3EE' }}>Derhjemme</span></>} /></V>
        <V t="3. Slet og accent" n="Mørk tilstand"><NuNy dark
          nu={<><span className="btn accent full">Start</span><span className="btn danger-solid full">Slet</span></>}
          ny={<><span className="btn accent full">Start</span><span className="btn full" style={{ background: '#C2410F', color: '#fff' }}>Slet</span></>} /></V>
        <V t="4. Små mærker"><NuNy
          nu={<><span className="season-tag last" style={{ position: 'static', transform: 'none' }}>Sidste chance</span><span className="organic-tag" style={{ margin: 0 }}>Øko</span><span className="next-week-new">Ny</span></>}
          ny={<>{[['season-tag last', 'Sidste chance'], ['organic-tag', 'Øko'], ['next-week-new', 'Ny']].map(([c, t]) => <span key={t} className={c} style={{ position: 'static', transform: 'none', margin: 0, fontSize: 12, padding: '1px 8px', lineHeight: 1.45 }}>{t}</span>)}</>} /></V>
        <V t="5. Runde hjørner"><NuNy
          nu={<div className="raekke">{[10, 12, 14, 16, 18, 20].map((r) => <span key={r} style={{ width: 52, height: 52, borderRadius: r, background: 'var(--secondary)' }} />)}</div>}
          ny={<div className="raekke">{[10, 14, 20].map((r) => <span key={r} style={{ width: 52, height: 52, borderRadius: r, background: 'var(--secondary)' }} />)}</div>} /></V>
        <V t="6. Den grønne knap" n="Kun i lys tilstand"><NuNy
          nu={<span className="btn full" style={{ background: '#339551', color: '#F6F4DC' }}>Gem</span>}
          ny={<span className="btn full" style={{ background: '#2B7D44', color: '#F6F4DC' }}>Gem</span>} /></V>
        <V t="7. Grå hjælpetekst" n="Kun i lys tilstand"><div className="nu-ny">
          <div style={{ background: '#F6F4DC', color: '#172219' }}><small>Nu</small><span style={{ color: '#787A6D', fontSize: 13 }}>Vises for alle i husstanden</span></div>
          <div style={{ background: '#F6F4DC', color: '#172219' }}><small>Forslag</small><span style={{ color: '#5F6156', fontSize: 13 }}>Vises for alle i husstanden</span></div>
        </div></V>
      </>
    ),
  },
]

function Side() {
  useEffect(() => {
    // Datovælgeren vises foldet ud
    document.querySelector<HTMLButtonElement>('[data-element="DatoOgTid"] .picker-btn')?.click()
    const t = setTimeout(() => (document.body.dataset.klar = '1'), 1200)
    return () => clearTimeout(t)
  }, [])
  return (
    <>
      {elementer.map((e) => (
        <section key={e.id} data-element={e.id} style={{ marginBottom: 60 }}>
          <h2>{e.id}</h2>
          <div className="vis">{e.vis}</div>
        </section>
      ))}
    </>
  )
}

Object.assign(window, { bibliotek: elementer.map(({ id, gruppe, regel }) => ({ id, gruppe, regel })) })
createRoot(document.getElementById('root')!).render(<Side />)
