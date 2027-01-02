Hapzer er en madplans-app til danske husstande. Den skal føles som et varmt køkken: rolig, grøn og til at forstå for alle i familien. Læs dette, før du laver en ny skærm, og brug elementerne i biblioteket, før du tegner noget nyt.

## Sådan bruger du biblioteket

1. Find elementet i en af de fire grupper: knapper og kontrolelementer, navigation og status, kort og moduler, chips, badges og ikoner. Haps, lyde og SoMe har deres egne grupper.
2. Brug den komponent eller klasse, der står i reglen. Farver og hjørner skrives altid med navn, fx `var(--primary)` og `var(--radius-md)`, aldrig som et tal.
3. Findes elementet ikke, så byg det af dem, der findes, og tilføj det til biblioteket i samme ændring.
4. Tjek i lys og mørk tilstand og ved 320, 360 og 390 px bredde. Tekst må aldrig løbe ud over en knap.
5. Elementer mærket "Forslag" er ikke godkendt endnu og bruges ikke i appen.

## Sprog

- Dansk, kort og venligt. Skriv til "I" og "jer", fordi en husstand er flere.
- Knapper er udsagnsord: "Læg i madplanen", "Vælg ret", "Fra madplan".
- Sætninger begynder med stort. Resten er med småt.
- Tal har enhed og dansk komma: "1½ t", "98 kr.", "2,5 dl".
- Retter hedder det, de hedder, med dansk forklaring i parentes: "Bò lúc lắc (Rystet oksekød med salat, tomat og ris)". Aldrig kolon.

## Farver

- `bg` er sidens creme bund. `surface` er kort. `surface-2` er en flade inde i et kort.
- `primary` er til det, man kan trykke på, og det, der er valgt. Teksten på den er `primary-ink`.
- `heading` er til overskrifter, `text` til brødtekst og `muted` til hjælpetekst.
- `accent` (orange) er til ét særligt øjeblik pr. skærm, tal-mærker og overskredet budget.
- `danger` er kun til sletning og fejl. `success-bg` med `success-ink` er til godt nyt.
- `tone-veg`, `tone-sea`, `tone-bird`, `tone-meat` og `tone-pork` er baggrunde for retter uden foto.
- Lys og mørk følger telefonen, eller det man har valgt under Profil → Indstillinger → Udseende. Skriv mørke regler med `@media (prefers-color-scheme: dark)` som før. Bygningen laver dem om, så begge dele virker. I kode bruges `useDark()` fra `src/lib/theme.ts`.
- Hver farve har en mørk udgave. Skriver du en farve direkte i koden, bliver den forkert i mørk tilstand.
- `primary` (#2B7D44) er lidt mørkere end logoets lyse grønne (#339551), så teksten på knapper kan læses. Logoet beholder sin egen farve.
- Tekst skal have kontrast 4,5 eller mere. `primary-ink` på `primary` har 4,6, og `muted` på `bg` har 5,7.

## Skrift

- Plus Jakarta Sans til overskrifter, telefonens egen skrift til resten.
- Sideoverskrift 30 px, ark 21 px, kort 17 px, brødtekst 15 px, hjælpetekst 12 til 14 px. Intet under 12 px. Eneste undtagelse er bogstaverne i butikkernes små runde mærker.
- Tal, der står under hinanden, bruger `tabular-nums`.

## Afstand og form

- 18 px til skærmens kant, 14 px mellem kort, 16 px inde i kort, 10 px mellem dele i et kort.
- Hjørner er kun 6, 10, 14, 20 eller 28 px og skrives altid med navn: `radius-xs` til afkrydsning, `radius-sm` til små felter og ikonflader, `radius-md` til knapper og felter, `radius-lg` til kort, `radius-xl` til ark og bannere. Chips er helt runde.
- Skygger er bløde og få. `elev-1` og `elev-2` til det, der ligger på siden, `elev-3` til bundmenuen.
- Alt, der trykkes på, er mindst 44 px højt. Små knapper i rækker må være 36 px.
- En side må gerne kunne være på én telefonskærm.

## Bevægelse

- 150 til 260 ms med `cubic-bezier(0.2, 0.8, 0.2, 1)`. Knapper trykkes let sammen til 98 %.
- Ark glider op. Perioder og opskrifter glider til siden, når man swiper.
- Er bevægelse slået fra på telefonen, sker skiftet med det samme.

## Billeder og ikoner

- Streg-ikoner til handlinger, tegnede råvarer til mad, flag til lande. Emoji bruges kun til bedømmelsen af retter.
- Fotos er 4:3 på skovgrønt bord. Teksten oven på et foto er hvid med en mørk toning bag.
- Logoet findes i en lys og en mørk udgave. Brug den lyse på creme og hvid, den mørke på grønt.

## Haps

- Haps er figuren, der har taget en bid af logoet. Filerne ligger i `brand/haps/`, og reglerne står under Haps i biblioteket.
- Haps hjælper i appen med rolige, almindelige sætninger. Den frække tone hører kun til på sociale medier.
- Haps kan ikke tale. Der er ingen stemme i appen eller i videoer, kun tekst på skærmen.

## Lyde

- Timeren og påmindelser bruger lyd A, som Kenneth valgte 29/12. Ny besked og alt er købt er stadig forslag. Almindelige tryk er stille.
- Timerens lyd ligger i `src/assets/lyde/`. Påmindelsens lyd ligger i Android-appen (`android/app/src/main/res/raw/`). På iPhone og i browseren bestemmer telefonen lyden på påmindelser.

## SoMe

- Opslag, stories og reels har egne regler for tone, farver og skrift. De står i afsnittene om SoMe og gælder ikke i appen eller på hjemmesiden.
- Hvid tekst på orange er kun til opslag. I appen gælder kravet om kontrast på 4,5 altid.
