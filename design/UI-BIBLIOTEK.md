<!-- Laves af design/byg.mjs ud fra design/bibliotek.tsx. Ret reglerne der. -->
# Hapzers UI-bibliotek

## Knapper og kontrolelementer

### Knapper

Seks slags knapper, hver med sit formål.

| Knap | Klasse | Bruges til |
| --- | --- | --- |
| Primær | `btn primary` | Det vigtigste på skærmen. Højst én pr. kort eller ark |
| Sekundær | `btn secondary` | Et lige så godt valg ved siden af den primære |
| Accent | `btn accent` | Et særligt øjeblik, fx at gå i gang med at lave mad. Højst én pr. skærm |
| Omrids | `btn ghost` | Fortryd, annuller og mindre vigtige valg |
| Slet | `btn danger-solid` | Kun i en dialogboks, når noget slettes |
| Tekst | `text-btn` | Små handlinger inde i et kort, fx "Fortryd" |

- Knapper er 46 px høje. `full` fylder hele bredden.
- Teksten er et udsagnsord: "Gem", "Vælg ret", "Læg i madplanen". Ikke "OK", når der findes et bedre ord.
- Tekst må aldrig løbe ud over knappen. Tjek ved 320, 360 og 390 px.
- To knapper ved siden af hinanden står i `action-row`. Den primære står først i kort og sidst i dialogbokse.

### Ikonknapper

Knapper uden tekst. Bruges kun, når ikonet er til at forstå alene: luk, rediger, del, filter.

- `icon-btn` (44 px) i ark og kort, `icon-btn small` (36 px) i rækker, `icon-btn small subtle` til krydset yderst i en række.
- `filter-btn` står altid til højre for søgefeltet og viser antal valgte filtre.
- `hero-btn` er rund og ligger oven på et foto. `banner-btn` ligger oven på topbanneret.
- `info-btn` (i) åbner en forklaring.
- Alle skal have `aria-label` med det, knappen gør.

### Stepper

Minus og plus til små tal: personer, dage, budget.

- Bruges, når tallet er mellem 0 og cirka 20, eller når man skruer i faste trin (budget i trin af 50 kr.).
- Tallet står altid med enhed: "4 pers.", "900 kr.".
- Teksten står til venstre i en `field-row`, stepperen til højre.
- Knappen gråner ud, når man ikke kan komme længere.

### Kontakter

Kontakt til noget, der er til eller fra. Afkrydsning til noget, der er gjort.

- Kontakten er en almindelig `<input type="checkbox">`. Den får automatisk appens udseende.
- Den virker med det samme. Der skal ikke trykkes "Gem" bagefter.
- Teksten fortæller, hvad der sker, når den er slået til.
- Afkrydsning (`check`) bruges kun på indkøbslisten og lignende lister.

### Felter

Felter til tekst og søgning.

- Navnet på feltet står over det, aldrig kun som grå tekst inde i det.
- Teksten er 16 px. Er den mindre, zoomer iPhone ind.
- Hjælpetekst (`hint`) står under feltet. Fejl står samme sted i en `error-msg`.
- Tastaturet må ikke springe op af sig selv, når et ark åbner.
- Søgefeltet har forstørrelsesglas til venstre og filterknappen udenfor til højre.
- Eksempler i felter må ikke være rigtige navne på jer.

### DatoOgTid

Appens egne vælgere til dato og klokkeslæt.

- Brug `DateField` og `TimeField` fra `components/Pickers.tsx`. Telefonens egne vælgere (`type="date"` og `type="time"`) bruges aldrig.
- Vælgeren folder sig ud lige under knappen og lukker, når der er valgt.

### Bedoemmelse

Tre svar på, hvordan retten smagte: nej tak, god, elsker.

- Den lille udgave (`compact`) bruges i kalenderen, den store hvor der er plads.
- "Elsker" gør retten til favorit. Der skal ikke være en ekstra favoritknap ved siden af.

## Navigation og status

### Bundmenu

Den flydende menu nederst: Kalender, Opskrifter, Indkøb, Budget, Profil.

- Altid fem punkter i den rækkefølge. Hver funktion bor kun ét sted.
- Tallet på Indkøb viser varer, der mangler at blive krydset af.
- Sider skal have luft nederst, så menuen ikke dækker indhold. Det klarer klassen `view`.
- Menuen gemmes i fuldskærm: "Jeg handler nu" og "Tilbered".

### Topbanner

Illustreret top på hver af de fem hovedsider.

- Én linje overskrift, og eventuelt en lille gul linje over og en kort linje under.
- Teksten står nederst til venstre, hvor billedet er mørkest.
- Højst to knapper øverst til højre. De er altid `banner-btn`.
- Undersider og ark har ikke banner.

### Faner

Faner (`segmented`) skifter mellem 2 til 4 visninger af det samme.

- Ét ord pr. fane, højst to. Ord må ikke knække.
- Fire faner bruger `segmented four` med lidt mindre skrift.
- Faner bruges ikke til at vælge filtre. Der bruges chips.
- "Hop til dag" (`week-jump`) bruges kun i ugevisningen og bliver siddende øverst, når man ruller.

### Bundark

Ark, der glider op fra bunden. Bruges til alt, der åbner oven på en side.

- Brug komponenten `Sheet`. Titel til venstre, luk til højre.
- `tall`, når indholdet skifter højde (faner). `bare`, når et foto skal helt ud til kanten.
- Skal der gemmes, står knapperne i `sheet-footer` og bliver siddende i bunden.
- Højst ét ark oven på et andet.

### Dialogboks

Et kort spørgsmål midt på skærmen.

- Brug `askConfirm()` og `showAlert()` fra `components/Dialog.tsx`. Browserens egne bokse bruges aldrig.
- Bruges kun, når noget ikke kan fortrydes. Kan det fortrydes, så gør det og vis "Fortryd".
- Spørgsmålet siger, hvad der sker. Knappen gentager det: "Slet", ikke "OK".

### Beskeder

Svar på noget, man har gjort, og tilstand for forbindelsen.

- `success-msg` og `error-msg` står lige der, hvor man trykkede.
- En fejl siger, hvad der gik galt, og hvad man kan gøre. Ingen fejlkoder.
- `status-pill` bruges til tilstande, der varer ved: synkroniseret, venter, uden net.
- Farven står aldrig alene. Der er altid ord på.

### Fremdrift

Bjælker, der viser, hvor langt man er, eller hvor meget der er brugt.

- `progress` til indkøbslisten, `budget-bar` til penge, `health-bar` til ugens kostråd.
- Er budgettet overskredet, bliver bjælken orange (`over`). Beløbet står altid ved siden af.

### TomTilstand

Det, man ser, når der ikke er noget endnu.

- Et ikon, én sætning om, hvad der kommer her, og den knap, der fylder det.
- Aldrig bare en tom side eller "Ingen data".

## Kort og moduler

### Opskriftskort

En ret i en liste. Brug komponenten `RecipeCard`.

- Billede, navn på højst to linjer, og én linje med land, tid og pris i den rækkefølge.
- Mangler der et foto, vises hovedingrediensen på en farvet flade efter type: fisk blå, kylling gul, kød brun, svin orange, grønt grøn.
- `compact` bruges, når kortet står inde i et andet kort.

### Dagskort

Dagens ret i kalenderen. Samme kort i "I dag" og "Uge".

- Rækkefølge: foto, navn, chips, tips, knapper, bedømmelse.
- Dags dato har grøn kant. Dage, der er gået, er dæmpede.
- Delene i kortet har 10 px imellem sig og ingen egne marginer.
- Højst én primær knap. Resten er ikonknapper.

### Panel

Det almindelige hvide kort til indstillinger og oplysninger.

- Overskrift (`h3`), højst én linje forklaring, og så indholdet.
- 16 px luft indeni, 14 px mellem kort, 20 px runde hjørner.
- Et kort i et kort bruger den lysegrå flade (`--surface-2`) og ingen skygge.
- Mange små indstillinger samles i `prefs-card` med tynde linjer imellem.

### Indkoebsliste

Varer samlet efter butikkens afdelinger.

- Rækkefølge i rækken: afkrydsning, ikon, navn med mærker, mængde, fjern.
- Afdelingens navn står over kortet med små versaler.
- En krydset vare bliver grå med streg over og mister sine mærker.
- Hele navnet kan trykkes på, ikke kun firkanten.

### Talbokse

Små bokse med ét tal hver.

- To eller fire bokse, altid to på række på telefonen.
- Navn øverst, tal i midten, forklaring nederst.
- Tal med enhed: "640 kr.", "35 min". Pris skrives altid med "ca.", når den er regnet ud.

### Tipbokse

Korte tips og påmindelser inde i et kort.

- Grøn: et godt råd. Blå: fryser og ting derhjemme. Gul: travl aften. Rosa: fødselsdag. Rød: allergi.
- Ét ikon, højst to linjer.
- Højst to tips på samme dagskort. Det vigtigste først.

### Genvejskort

En bred række, der fører et andet sted hen.

- Ikon i en rund firkant, titel, én linje forklaring og pil til højre.
- `next-week-card` til almindelige genveje, `week-magic` (grøn kant) til tryllestaven. Der er kun én tryllestav pr. side.

### Fliser

Billede over tekst, når man vælger mellem ting, der er nemme at genkende.

- Fire på række på telefonen.
- Valgt: grøn kant og lysegrøn flade. Ikke valgt: dæmpet billede.
- Teksten er ét eller to ord.

### Saesonkort

Viser, hvornår på året en ret er bedst. Brug komponenten `SeasonCard`.

- Tolv søjler, én pr. måned. Mørkegrøn er bedst. Måneden nu har kant.
- Sætningen over søjlerne siger det samme med ord.

## Chips, badges og ikoner

### Filterchips

Chips, man kan trykke på for at vælge.

- `chip` er 38 px høj. Valgt er fyldt grøn (`on`).
- Valg i samme gruppe betyder "eller". Valg i forskellige grupper betyder "og".
- Rækken må rulle til siden (`scroll`), når der er mere end cirka fem.
- Valgte filtre vises bagefter som små chips med kryds (`active-filter`).

### Infochips

Fakta om en ret. De kan ikke vælges, men nogle åbner en forklaring.

- Fast rækkefølge: land, tid, personer, pris. Altid på én linje.
- Tid (`TimeChip`) går fra mørkegrøn til mørkerød, jo længere retten tager. Et plus betyder forarbejde dagen før.
- Pris (`PriceChip`) er gul med mønt. En grøn prik betyder, at noget er på tilbud.
- Personer er grå. Land er et flag, med navn hvor der er plads.

### Varechips

Varer med tegnet ikon: køleskab, fryser, skab og basisvarer.

- Fast grøn flade: I har den. Grå med plus: et forslag, der kan tilføjes.
- Et tryk er nok. Der er ingen ekstra knapper i chippen.
- Navnet starter med stort.

### Maerker

Bittesmå mærker ved siden af et navn. De kan ikke trykkes på.

- Grøn: øko og nyt. Blå: derhjemme eller i fryseren. Gul: tilbud og sidste chance. Orange: helligdag.
- Ét ord, højst to. Højst to mærker på samme navn.
- Tal i menuen og på filterknappen er altid hvide på orange.

### UiIkoner

Appens streg-ikoner. Brug `<Icon name="…" />`.

- Tegnet på et felt på 24 gange 24 med streg på 1,8 og runde ender. Nye ikoner tegnes på samme måde i `components/Icon.tsx`.
- 22 px i menu og knapper, 18 px ved siden af tekst, 14 til 16 px i chips.
- Ikonet arver tekstens farve. Kun hjertet må være fyldt.
- Brug et ikon herfra, før der tegnes et nyt, og brug aldrig emoji til knapper.

### Madikoner

Tegnede billeder af råvarer, udstyr og temaer.

- Råvarer vises med `<IngredientIcon name="…" />`, der selv finder den rigtige tegning.
- Ét ikon viser én ting. To forskellige varer må aldrig dele tegning.
- Hvid baggrund fjernes. Filen er 160 px webp.
- Tegningerne bruges til mad og ting. Handlinger bruger altid streg-ikonerne.

## Sektions-dividere

### DividereApp

Fire måder at skille afsnit ad på i appen. A bruges i dag. B, C og D er nye forslag og er ikke i appen endnu.

| Variant | Hvornår |
| --- | --- |
| A. Luft og overskrift | Mellem almindelige kort. Bruges i dag |
| B. Titel med linje | Når en lang side har flere emner, fx Profil og Budget |
| C. Bid-linje | Én gang på en side, hvor noget slutter, og noget nyt begynder. Biden er den fra logoet |
| D. Råvare-linje | Ved sæson og opskrifter, hvor råvaren passer til indholdet |

- Brug højst én slags på samme side ud over luft.
- Inde i et kort bruges kun den tynde linje (`--line`), aldrig B, C eller D.
- Er der luft nok, skal der ikke også være en linje.

### DividereHjemmeside

Overgange mellem farvede afsnit på hapzer.dk. Bakken bruges i dag. Bid og dugkant er nye forslag og er ikke på hjemmesiden endnu.

| Variant | Hvornår |
| --- | --- |
| 1. Bakke | Standard mellem to farver. Bruges i dag |
| 2. Bakke med grøntsager | Kun på forsidens top. Bruges i dag |
| 3. Bid | Ét sted på siden, lige før det vigtigste, fx priserne |
| 4. Dugkant | Ved afsnit om at spise sammen |

- To afsnit med samme farve skilles kun med luft.
- Højst én særlig kant (2, 3 eller 4) pr. skærmhøjde.
- Kanten er pynt og skal have `aria-hidden="true"`.

## Forslag

### Oprydning

Steder, hvor appen i dag ser forskellig ud uden grund. Intet af det er ændret endnu.

1. **Fortryd-bjælken i "Jeg handler nu"** har hvid tekst på cremefarvet bund i mørk tilstand og kan næsten ikke læses.
2. **Lyse bokse i mørk tilstand.** Fryser-tip, "Derhjemme", allergi, "Venter" og "Sidste chance" er stadig lyse, når resten er mørkt.
3. **Slet-knappen** er samme orange som accent-knappen i mørk tilstand, og teksten har kontrast 2,5. En mørkere rød (`#C2410F`) skiller dem ad.
4. **Små mærker** har tre skriftstørrelser (10, 11 og 12 px). Forslaget er 12 px overalt.
5. **Runde hjørner** findes i 12, 16 og 18 px ud over de aftalte 10, 14 og 20.
6. **Den grønne knap** har creme tekst med kontrast 3,4. Anbefalingen er 4,5. En lidt mørkere grøn (`#2B7D44`) når 4,6.
7. **Den grå hjælpetekst** har kontrast 3,9 på creme. En lidt mørkere grå (`#5F6156`) når 5,7.
