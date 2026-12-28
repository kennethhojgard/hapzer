/**
 * Næringsindhold pr. 100 g for almindelige ingredienser.
 *
 * Kilde: © Den Danske Fødevaredatabase (http://fcdb.fooddata.dk), version 6.1, maj 2026,
 * Fødevareinstituttet, Danmarks Tekniske Universitet. CC-BY 4.0, https://doi.org/10.11583/DTU.32312844
 * Kommentaren efter hver linje er fødevaren i databasen. Hele fugle og muslinger med skal er
 * ganget med den spiselige andel. Varer databasen ikke har (fx gnocchi, tortillas, kokosmælk),
 * har id 0 og et skøn ud fra varedeklarationer. -1 = ikke målt i databasen.
 *
 * [navn, søgeord, stykvægt i g (1 stk eller "lidt"), kcal, protein g, fedt g, tilgængelig kulhydrat g,
 *  kostfibre g, C-vitamin mg, D-vitamin µg, B12 µg, folat µg, jern mg, calcium mg, FoodID i databasen]
 */
type Row = [string, string[], number, number, number, number, number, number, number, number, number, number, number, number, number]

const rows: Row[] = [
  // ---------- Grønt ----------
  ['Bouillon (færdig)', ['bouillon', 'boullion', 'fond', 'dashi'], 500, 4.3, 0.28, 0.23, 0.29, 0, 0, 0.01, 0, 1, 0.02, 6, 277],  // Bouillon, hønsekød, spiseklar
  ['Agurk', ['agurk'], 350, 11.9, 0.72, 0.03, 1.8, 0.77, 10.4, 0, 0, 17.6, 0.2, 17.7, 388],  // Agurk, rå
  ['Flåede tomater (dåse)', ['flåede', 'hakkede tomater', 'passata'], 400, 21, 1.1, 0.3, 3.1, 0.9, 11.3, 0, 0, 24, 0.97, 31, 596],  // Tomat, flået, konserves
  ['Tomatpuré', ['tomatpuré', 'tomatpure'], 15, 43, 1.6, 0.2, 8.6, 0.4, 9, 0, 0, 72, 0.6, 19.9, 1246],  // Tomatpure
  ['Cherrytomater', ['cherrytomat', 'snacktomat'], 15, 21, 0.78, 0.15, 3.3, 1.4, 17.8, 0, 0, 29, 0.24, 7.4, 52],  // Tomat, uspec., rå
  ['Tomat', ['tomat'], 100, 21, 0.78, 0.15, 3.3, 1.4, 17.8, 0, 0, 29, 0.24, 7.4, 52],  // Tomat, uspec., rå
  ['Peberfrugt', ['peberfrugt'], 150, 31, 0.92, 0.1, 5.9, 1.7, 162, 0, 0, 88, 0.32, 6.6, 38],  // Peberfrugt, rød, rå
  ['Gulerødder', ['gulerod', 'gulerødder'], 80, 36, 0.69, 0.4, 6, 2.9, 7, 0, 0, 63, 0.24, 25, 24],  // Gulerod, uspec., rå
  ['Søde kartofler', ['sød kartoffel', 'søde kartofler', 'sødkartof'], 300, 72, 1.3, 0.32, 14.5, 2.7, 19.3, 0, 0, 11, 0.94, 44, 714],  // Batat, sød kartoffel, rå
  ['Kartofler', ['kartof'], 100, 77, 2, 0.29, 15.9, 1.4, 26, 0, 0, 36, 1, 6.8, 4],  // Kartoffel, uspec., rå
  ['Hvidløg', ['hvidløg'], 5, 100, 6.6, 0.5, 16.4, 2, 8.2, 0, 0, 103, 1.7, 21, 205],  // Hvidløg, rå
  ['Forårsløg', ['forårsløg'], 20, 33, 1.8, 0.19, 4.7, 2.6, 22, 0, 0, 64, 1.5, 72, 740],  // Forårsløg, rå
  ['Purløg og krydderurter', ['purløg', 'dild', 'mynte', 'timian', 'rosmarin', 'salvie', 'estragon', 'oregano (frisk)'], 20, 26, 2.4, 0.6, 1.4, 2.4, 41, 0, 0, 80, 1.3, 57, 930],  // Purløg, rå
  ['Løg', ['løg'], 100, 43, 1.2, 0.09, 8.4, 1.9, 8.1, 0, 0, 36, 0.28, 23, 716],  // Løg, rå
  ['Porre', ['porre'], 200, 35, 2, 0.23, 4.7, 3.2, 24, 0, 0, 82, 0.51, 48, 824],  // Porre, rå
  ['Broccoli', ['broccoli'], 400, 35, 3.6, 0.24, 3.1, 3.2, 117, 0, 0, 239, 0.7, 44, 17],  // Broccoli, rå
  ['Blomkål', ['blomkål'], 600, 28, 2.4, 0.4, 2.5, 2.2, 77, 0, 0, 165, 0.4, 24, 14],  // Blomkål, uspecificeret, rå
  ['Spinat', ['spinat'], 200, 24, 2.6, 0.57, 1.3, 1.9, 54, 0, 0, 220, 4.5, 129, 50],  // Spinat, rå
  ['Rucola', ['rucola'], 60, 21, 3.3, 0.35, 0.1, 2.4, 25, 0, -1, 131, 1.6, 268, 1492],  // Rucola, rå
  ['Salat', ['salat', 'iceberg'], 200, 13.9, 1.3, 0.35, 0.77, 1.3, 9, 0, 0, 83, 0.65, 52, 627],  // Salat, hovedsalat, rå
  ['Rosenkål', ['rosenkål'], 400, 53, 4.5, 0.52, 5.5, 4.1, 119, 0, 0, 130, 0.9, 22, 41],  // Rosenkål, uspec., rå
  ['Rødkål', ['rødkål'], 1000, 32, 1.5, 0.2, 4.9, 2, 60, 0, 0, 46, 0.45, 44, 44],  // Rødkål, rå
  ['Grønkål', ['grønkål'], 300, 60, 4.7, 1.1, 4.7, 6.2, 169, 0, 0, 60, 2, 219, 23],  // Grønkål, rå
  ['Hvidkål og spidskål', ['hvidkål', 'spidskål', 'kinakål', 'kål'], 800, 32, 1.2, 0.2, 5.1, 2.3, 46, 0, 0, 77, 0.3, 51, 26],  // Hvidkål, rå
  ['Squash', ['squash', 'courgette'], 300, 16.6, 1.6, 0.2, 1.5, 1.2, 17, 0, 0, 48, 0.61, 29, 614],  // Squash, alle typer, rå
  ['Aubergine', ['aubergine'], 300, 17.3, 0.88, 0, 2.3, 2.2, 1.3, 0, 0, 6.1, 0.17, 10.5, 69],  // Aubergine, rå
  ['Champignon', ['champignon', 'svampe', 'kantarel'], 250, 23, 2.3, 0.12, 2.7, 0.8, 0, 0, 0, 23, 0.15, 3.1, 961],  // Champignon, rå
  ['Majstortillas', ['majstortilla'], 25, 220, 5.7, 2.8, 44, 6, 0, 0, 0, 20, 1.2, 80, 0],  // skøn, ikke i databasen
  ['Udonnudler (friske)', ['udonnudler', 'udon'], 200, 130, 3.5, 0.4, 27, 1.2, 0, 0, 0, 5, 0.5, 10, 0],  // skøn, ikke i databasen
  ['Majs', ['majs'], 250, 101, 3.1, 1.1, 18.5, 2.5, 5, 0, 0, 32, 0.6, 2.9, 1164],  // Majs, kerner, konserves
  ['Ærter', ['ærter'], 300, 68, 5.7, 0.9, 5, 8.8, 19.3, 0, 0, 32, 1.4, 36, 1821],  // Ærter, grønne, dybfrost
  ['Avocado', ['avocado', 'avokado'], 150, 155, 1.6, 15.1, 0.5, 5.5, 2.9, 0, 0, 99, 0.47, 14.6, 616],  // Avocado, rå
  ['Bladselleri', ['bladselleri'], 300, 23, 0.75, 0.17, 3.9, 1.6, 9, 0, 0, 28, 0.4, 57, 13],  // Bladselleri, rå
  ['Knoldselleri', ['selleri'], 600, 34, 1.8, 0.32, 4.1, 3.9, 11, 0, 0, 12, 0.8, 42, 46],  // Selleri, rod, rå
  ['Pastinak', ['pastinak'], 150, 63, 2, 0.5, 10.3, 4.5, 6, 0, 0, 67, 0.8, 55, 937],  // Pastinak, rå
  ['Rødbeder (syltede)', ['syltede rødbeder'], 400, 60, 1, 0.3, 12.4, 2, 4.1, 0, 0, 37, 0.7, 23, 621],  // Rødbede, konserves
  ['Asparges', ['asparges'], 20, 23, 1.9, 0.27, 2.2, 1.8, 12, 0, 0, 150, 0.5, 20, 753],  // Asparges, uspec., rå
  ['Bønnespirer', ['bønnespirer'], 200, 37, 3, 0.26, 5.1, 1.2, 13.2, 0, 0, 100, 0.91, 26, 978],  // Bønnespirer, uspec., rå
  ['Radiser', ['radise', 'daikon'], 15, 11.5, 0.8, 0.1, 1.2, 1.3, 33, 0, 0, 24, 0.6, 35, 39],  // Radise, rå
  ['Fennikel', ['fennikel'], 250, 23, 1.4, 0.19, 2.9, 2, 9.4, 0, 0, 30, 0.32, 30, 65],  // Fennikel, knold, rå
  ['Oliven', ['oliven'], 5, 134, 1.1, 11.7, 4.9, 2.4, 0, 0, 0, 1.2, 0.49, 120, 371],  // Oliven, grønne, marinerede, konserves
  ['Rødbeder', ['rødbede'], 150, 52, 1.7, 0.25, 9.6, 2.3, 8, 0, 0, 91, 0.6, 28, 43],  // Rødbede, rå
  ['Græskar', ['græskar', 'butternut'], 1000, 17.9, 0.6, 0.1, 3.1, 1.1, 5, 0, 0, 36, 0.27, 20, 366],  // Græskar, rå
  ['Ingefær', ['ingefær'], 20, 49, 1.8, 0.8, 7.6, 2, 5, 0, 0, 11, 0.6, 16, 62],  // Ingefær, rod, rå
  ['Chili', ['chili', 'habanero'], 10, 44, 2, 0.2, 7.7, 1.8, 166, 0, 0, 23, 1.2, 14, 808],  // Peber, chili, rå
  ['Frisk koriander', ['koriander'], 30, 22, 2.1, 0.52, 0.87, 2.8, 27, -1, 0, 62, 1.8, 67, 867],  // Koriander, blade, friske
  ['Persille', ['persille'], 30, 48, 3.7, 1.1, 3.7, 4.1, 308, 0, 0, 116, 3.6, 184, 8],  // Persille, rå
  ['Basilikum', ['basilikum'], 20, 23, 3.2, 0.6, 1, 1.6, 18, 0, 0, 68, 3.2, 177, 0],
  ['Citron', ['citron'], 100, 44, 0.5, 1.1, 3.9, 1.2, 49, 0, 0, 32, 0.08, 35, 21],  // Citron, rå
  ['Lime', ['lime'], 70, 37, 0.7, 0.2, 3.2, 2.8, 29, 0, 0, 8, 0.6, 33, 464],  // Lime, rå
  ['Æble', ['æble'], 150, 55, 0.27, 0.23, 12.1, 2.2, 8.3, 0, 0, 9, 0.12, 4.1, 2],  // Æble, uspec., råt
  ['Mango', ['mango'], 300, 52, 0.2, 0, 11.7, 2, 22, 0, 0, 30, 0.11, 9.6, 1859],  // Mango, rå
  ['Plantain', ['plantain'], 250, 122, 1.3, 0.4, 31.9, 2.3, 18.4, 0, 0, 3, 0.6, 7, 0],  // Plantain, rå (estimat)
  ['Banan', ['banan'], 120, 93, 1.1, 0.21, 21, 1.6, 11.2, 0, 0, 38, 0.25, 6.6, 3],  // Banan, rå
  ['Svesker', ['svesker'], 10, 230, 2.7, 0.7, 55, 7.6, 4, 0, 0, 4, 1.1, 42, 221],  // Sveske, rå
  ['Rosiner', ['rosiner'], 10, 333, 3.2, 1.6, 75, 3.6, 3.3, 0, 0, 4, 2.4, 45, 880],  // Rosin uden kerner
  // ---------- Bælgfrugter ----------
  ['Sorte bønner (kogte)', ['sorte bønner'], 240, 107, 7.8, 1.1, 12.1, 8.8, 0, 0, 0, 12.2, 2, 71, 1814],  // Bønner, sorte, kogte, konserves
  ['Kikærter (kogte)', ['kikærter'], 240, 113, 7.2, 2.3, 12, 7.8, 5.7, 0, 0, 29, 1.3, 43, 1812],  // Kikærter, lyse, kogte, konserves
  ['Linser (kogte)', ['linser'], 240, 90, 6.6, 0.55, 12.5, 4.6, 42, 0, 0, 11.2, 1.9, 35, 1807],  // Linser, grønne, kogte, konserves
  ['Edamame', ['edamame'], 250, 132, 10.7, 7, 3.8, 5.1, 15.3, 0, 0, 108, 1.9, 70, 1806],  // Edamamebønner (Sojabønner), pillede, frosne
  ['Bønner (kogte)', ['kidneybønner', 'bønner'], 240, 95, 7.2, 0.85, 10.5, 8, 7.4, 0, 0, 15.7, 1.4, 46, 1810],  // Bønner, røde kidney, kogte, konserves
  ['Tofu', ['tofu'], 400, 126, 13.3, 7.5, 0, 2.5, 0, 0, 0, 8.2, 1.9, 195, 272],  // Tofu, sojabønneost
  // ---------- Korn og brød ----------
  ['Tamarindpasta', ['tamarindpasta', 'tamarind'], 50, 240, 2.8, 0.6, 57, 5, 3, 0, 0, 14, 2.8, 74, 0],  // skøn, ikke i databasen
  ['Pasta (tør)', ['pasta', 'spaghetti', 'penne', 'fusilli', 'tagliatelle', 'makaroni', 'lasagneplader', 'rigatoni', 'orzo', 'pappardelle', 'linguine', 'sobanudler', 'ditalini'], 500, 361, 12.3, 1.8, 72, 3.2, 0, 0, 0, 29, 1.7, 20, 305],  // Pasta, rå
  ['Tortellini (frisk)', ['tortellini', 'ravioli'], 250, 280, 11, 8, 40, 2.5, 0, 0.2, 0.3, 25, 1.2, 120, 0],
  ['Gnocchi', ['gnocchi'], 500, 150, 3.5, 0.3, 33, 1.5, 0, 0, 0, 10, 0.5, 15, 0],
  ['Rispapir', ['rispapir'], 8, 330, 6, 0.5, 80, 1, 0, 0, 0, 3, 1, 20, 0],
  ['Risnudler (tørre)', ['risnudler', 'glasnudler'], 200, 360, 6, 0.6, 80, 1.6, 0, 0, 0, 3, 0.7, 18, 0],
  ['Ris (tør)', ['ris', 'klæbris', 'jasminris', 'basmatiris', 'sushiris', 'risottoris', 'grødris', 'arborio'], 300, 354, 8.4, 1.2, 77, 0.7, 0, 0, 0, 31, 1.2, 53, 1252],  // Ris, polerede, rå
  ['Nudler (tørre)', ['nudler'], 250, 370, 12, 2, 74, 3, 0, 0, 0, 20, 1.5, 20, 0],
  ['Couscous (tør)', ['couscous'], 250, 360, 12.8, 0.6, 72, 5, 0, 0, 0, 20, 1.1, 24, 0],
  ['Bulgur (tør)', ['bulgur'], 250, 342, 10.8, 1.9, 65, 9.8, 0, 0, 0, 23, 1.9, 33, 283],  // Bulgur, parboiled, rå
  ['Quinoa (tør)', ['quinoa'], 250, 362, 13.3, 6.5, 58, 8.3, 0, 0, 0, 239, 3.6, 41, 1724],  // Quinoa, hvid, rå
  ['Perlebyg', ['perlebyg', 'byggryn'], 100, 352, 9.9, 1.2, 62, 15.6, 0, 0, 0, 23, 2.5, 29, 0],  // skøn (varedeklaration)
  ['Havregryn', ['havregryn'], 100, 366, 12.9, 6.9, 58, 9.9, 0, 0, 0, 50, 3.9, 115, 59],  // Havregryn, uspec.
  ['Butterdej', ['butterdej'], 275, 400, 6, 26, 36, 1.5, 0, 0, 0, 10, 1, 15, 0],
  ['Pizza- og tærtedej', ['pizzadej', 'tærtedej', 'dej'], 400, 280, 7.5, 7, 46, 2, 0, 0, 0, 15, 1, 15, 0],
  ['Tacoskaller', ['tacoskal'], 12, 470, 6, 22, 60, 6, 0, 0, 0, 20, 2, 100, 0],
  ['Rasp', ['rasp'], 30, 351, 10.7, 1.5, 70, 6.9, 0, 0, 0, 39, 0.7, 50, 192],  // Rasp
  ['Hvedemel', ['mel', 'hvedemel', 'rugmel', 'speltmel', 'grahamsmel'], 100, 343, 9.7, 1.5, 70, 6, 0, 0, 0, 31, 1.2, 17.6, 1301],  // Hvedemel
  ['Rugbrød', ['rugbrød'], 1000, 199, 5.1, 1.5, 37, 8.5, 0, 0, 0, 24, 1.6, 26, 1671],  // Rugbrød, fuldkorn, industrifremstillet
  ['Tortillas', ['tortilla', 'wraps'], 60, 300, 8.5, 7, 49, 3, 0, 0, 0, 60, 3.3, 130, 0],
  ['Pitabrød og boller', ['pitabrød', 'pita', 'boller', 'naan', 'fladbrød', 'bao', 'toastbrød', 'hotdogbrød', 'pølsebrød'], 70, 250, 7.6, 1.6, 50, 2.5, 0, 0, 0, 20, 0.87, 15.9, 1704],  // Hvedebrød, pitabrød, fint
  ['Brød', ['brød', 'baguette', 'flute', 'toast', 'ciabatta'], 500, 271, 8.8, 3.9, 48, 3.6, 0, 0, 0, 40, 1.1, 39, 861],  // Franskbrød
  ['Sukker', ['sukker', 'farin', 'flormelis'], 10, 400, 0, 0, 100, 0, 0, 0, 0, 0, 0.06, 0.4, 77],  // Sukker, stødt melis (sakkarose)
  ['Honning', ['honning'], 20, 327, 0.3, 0, 82, 0, 1.1, 0, 0, 0, 0.4, 5, 1176],  // Honning
  // ---------- Kød ----------
  ['Lammekølle (med ben)', ['lammekølle'], 1200, 160, 14.4, 11.2, 0, 0, 0, 0.1, 2, 4, 1.4, 8, 0],  // Skøn: lammekølle, rå ×0.8 spiselig andel
  ['Lammeskank (med ben)', ['lammeskank'], 300, 108, 11.4, 6.6, 0, 0, 0, 0.1, 1.5, 3, 1.1, 6, 0],  // Skøn: lammeskank, rå ×0.6 spiselig andel
  ['Kalvekød (magert)', ['kalvefilet', 'kalveschnitzel', 'kalveschnitzler', 'kalvekød', 'kalveskank, udbenet'], 500, 110, 21, 2.5, 0, 0, 0, 0.3, 1.3, 10, 0.9, 10, 0],  // Skøn: kalvekød, magert, rå
  ['Kalveskank (med ben)', ['kalveskank'], 300, 78, 13, 2.6, 0, 0, 0, 0.2, 0.9, 6, 0.6, 7, 0],  // Skøn: kalveskank, rå ×0.65 spiselig andel
  // Hele fugle: pr. 100 g inkl. ben, så en hel kylling på 1,5 kg regnes rigtigt
  ['Hel kylling', ['hel kylling'], 1500, 122, 12.6, 7.9, 0, 0, 1.1, 0.14, 0.3, 16.5, 0.41, 7.7, 959],  // Kylling, kød og skind, rå ×0.7
  ['Kyllingelår', ['kyllingelår', 'overlår', 'kyllingeoverlår'], 150, 155, 18.7, 8.9, 0, 0, 2, 1.5, 0.3, 7, 1.8, 9, 886],  // Kylling, lår, kød og skind, rå
  ['Kyllingebryst', ['kylling'], 150, 128, 19.3, 5.6, 0, 0, 2.3, 0.2, 0.42, 21, 0.58, 11, 795],  // Kylling, kød, rå
  ['And', ['and ', 'andebryst', 'andelår', 'hel and'], 2500, 240, 6.9, 24, 0, 0, 1.7, 0.6, 0.15, 29, 0.72, 6.6, 101],  // And, kød og skind, rå ×0.6
  ['Bacon', ['bacon', 'pancetta', 'guanciale'], 150, 263, 15.9, 22, 0.57, 0, 8.3, 0.27, 0.68, 1.3, 0.52, 5.9, 1137],  // Bacon i skiver, rå
  ['Stegeflæsk', ['flæsk'], 400, 358, 15, 33, 0, 0, 0, 0.56, 0.88, 5.1, 0.47, 7.1, 1249],  // Grisekød, stegestykke af bryst med svær, rå
  ['Skinke (kogt)', ['skinke', 'hamburgerryg'], 150, 109, 17.9, 4.1, 0.22, 0, 29, 0.21, 0.54, 1.3, 0.69, 6.3, 693],  // Skinke, kogt, skiveskåret
  ['Pølser', ['pølse', 'medister', 'chorizo', 'salami', 'merguez'], 100, 219, 12.2, 17.4, 3.2, 0.2, 0, 0.41, 0.75, 3.7, 1.6, 41, 982],  // Medisterpølse, rå
  ['Svinekød (magert)', ['mørbrad', 'svinekam', 'kotelet', 'schnitzel', 'strimler af svin'], 500, 115, 21, 3.3, 0.08, 0, 0, 0.29, 0.6, 2.3, 1, 8, 771],  // Grisekød, mørbrad, afpudset, rå
  ['Hakket svinekød (8-12 %)', ['hakket svin', 'svinekød', 'svinenakke', 'nakkefilet'], 500, 169, 18.9, 10.4, 0, 0, -1, 0.59, 0.72, 4.3, 0.88, 7.7, 1612],  // Grisekød, hakket, 10-15% fedt, råt
  ['Oksekød (magert)', ['oksebov', 'strimler', 'bøf', 'entrecote', 'roastbeef', 'culotte', 'tykkam', 'flanksteak', 'mørbrad af okse', 'højreb', 'inderlår', 'tyndsteg', 'oksesteg', 'oksemørbrad', 'ribeye', 'rådyr', 'hjortekølle'], 500, 125, 22, 4.3, 0, 0, 0, 0.4, 1.4, 7, 2.1, 5, 818],  // Oksekød, uspec., helt magert, råt
  ['Hakket oksekød (8-12 %)', ['hakket okse', 'hakket kalv', 'oksekød', 'okse', 'kalv', 'hakket'], 500, 173, 20, 10.3, 0, 0, 0, 0.73, 1.9, 7.1, 2.1, 6.2, 1739],  // Oksekød, hakket, 8-12% fedt, rå
  ['Kalkun', ['kalkun'], 500, 105, 21, 2.2, 0, 0, 0, 0, 2, 15, 0.77, 10, 732],  // Kalkun, kød, rå
  ['Lam', ['lam'], 500, 330, 13.9, 30, 0, 0, 1, 0.4, 1.2, 2, 1.5, 20, 1234],  // Lammekød, uspec., råt
  // ---------- Fisk og skaldyr ----------
  ['Hornfisk (med ben)', ['hornfisk'], 400, 80, 12, 3.5, 0, 0, 0, 5, 2, 5, 0.5, 20, 0],  // Skøn: hornfisk, rå ×0.6 spiselig andel
  ['Laks', ['laks'], 150, 228, 15.8, 18.3, 0, 0, 2, 7.9, 4.1, -1, 0.22, 8.7, 1658],  // Laks, atlantisk, opdræt, rå
  ['Torsk', ['torsk', 'kuller', 'sej', 'rødspætte', 'kulmule', 'hellefisk', 'pighvar', 'helleflynder', 'kammusling', 'jomfruhummer', 'krabbe'], 150, 75, 17.5, 0.58, 0, 0, 0, 1, 1.1, 16, 0.2, 15, 72],  // Torsk, filet, rå
  ['Tun (dåse i vand)', ['tun'], 140, 107, 24, 1.2, 0, 0, 0, 2.8, 3.4, 15, 0.99, 8.9, 825],  // Tun i vand, konserves
  ['Makrel', ['makrel'], 125, 187, 17.8, 12.9, 0, 0, 0.18, 8.1, 11.4, 8, 0.78, 14.6, 34],  // Makrel, rå
  ['Sild', ['sild'], 100, 272, 11.9, 16, 19.9, 0, 0, 9, 7.4, 1.8, 0.92, 30, 47],  // Sild, marineret
  ['Muslinger (med skal)', ['musling'], 1000, 21, 3, 0.56, 0.92, 0, 2, 0, 2.5, 10.4, 1.9, 7.5, 387],  // Musling, rå ×0.25
  ['Rejer (kogte)', ['rejer', 'reje', 'scampi'], 200, 68, 15, 0.83, 0, 0, 0, 0, 2, 20, 0.11, 44, 518],  // Reje, dybvands-, kogt, dybfrost
  ['Fiskefilet (paneret)', ['fiskefilet', 'fiskefrikadelle', 'fisk'], 125, 281, 12.7, 15.7, 22, 1, -1, 1.6, 0.74, -1, 0.57, 48, 1652],  // Fiskefilet, paneret, stegt, delikatesse
  // ---------- Mejeri og æg ----------
  ['Æg', ['æg'], 60, 137, 12.3, 9.3, 1.1, 0, 0.1, 3.2, 1.7, -1, 1.8, 46, 1663],  // Æg, høne, frilands høns, rå
  ['Piskefløde 38 %', ['piskefløde', 'fløde'], 100, 360, 2.1, 38, 2.3, 0, 0.8, 0.24, 0.44, 10.8, 0.05, 67, 1174],  // Fløde 38 %, piskefløde
  ['Madlavningsfløde', ['madlavningsfløde', 'kogefløde'], 100, 190, 2.7, 18, 4.3, 0, 1, 0.21, 0.44, 10, 0.04, 95, 662],  // Fløde 18 %
  ['Creme fraiche 18 %', ['creme fraiche', 'cremefraiche', 'crème fraîche'], 200, 192, 2.8, 18.6, 2.9, 0, 0.1, 0.22, 0.2, 10, 0.02, 98, 671],  // Creme fraiche 18 %
  ['Mælk (let)', ['mælk'], 100, 48, 3.5, 1.6, 4.6, 0, 1.3, 0.02, 0.44, 11.5, 0.03, 121, 33],  // Letmælk, konventionel (ikke-økologisk)
  ['Yoghurt', ['yoghurt'], 100, 62, 3.8, 3.6, 2.8, 0, 0.2, 0.1, 0.22, 21, 0.05, 132, 12],  // Yoghurt naturel, sødmælk
  ['Skyr', ['skyr'], 100, 70, 11, 0.2, 6, 0, 0, 0.04, 0.7, 1, 0.02, 120, 1693],  // Skyr, 0.2 % fedt
  ['Smøreost', ['smøreost', 'flødeost', 'philadelphia'], 200, 250, 6, 23, 4, 0, 0, 0.2, 0.3, 10, 0.1, 80, 0],  // Skøn: flødeost 25 %, varedeklaration
  ['Smør', ['smør'], 15, 741, 0.65, 82, 1.2, 0, 0, 0.64, 0.17, 3, 0.01, 16.8, 1052],  // Smør, saltet
  ['Parmesan', ['parmesan', 'grana padano', 'pecorino'], 30, 360, 34, 24, 1.5, 0, 0, 0.24, 1.6, 7, 0.82, 1180, 309],  // Parmesan, 32+
  ['Revet mozzarella', ['revet mozzarella', 'pizzaost', 'revet ost'], 150, 315, 19.7, 23, 8.1, 0, 0.6, 0.32, 0.65, 7, 0.09, 574, 1768],  // Pizza topping (Revet ost, Mozzarella)
  ['Mozzarella', ['mozzarella', 'burrata'], 125, 326, 24, 25, 1, 0, 0.5, 0.25, 1.4, 60, 0.11, 720, 97],  // Mozzarella, 45+
  ['Halloumi', ['halloumi'], 225, 320, 22, 25, 2, 0, 0, 0.2, 1, 10, 0.3, 700, 0],
  ['Feta', ['feta', 'salatost'], 150, 258, 17.4, 20, 0, 0, 0, 0.21, 1.1, 62, 0.07, 220, 73],  // Feta, 40+
  ['Ost (skæreost 45+)', ['ost', 'blåskimmelost', 'provolone', 'västerbottenost', 'cheddar', 'gouda', 'emmentaler'], 30, 335, 25, 26, 1.4, 0, 0.5, 0.26, 1.4, 60, 0.11, 686, 148],  // Ost, fast, 45+, alle typer
  // ---------- Kolonial ----------
  ['Vin', ['rødvin', 'hvidvin', 'portvin', 'vin'], 100, 77, 0.2, 0, 2.5, 0, 0, 0, 0, 0.2, 0.75, 8, 213],  // Rødvin, uspec.
  ['Sesamfrø og tahin', ['sesam', 'tahin'], 10, 605, 19.6, 54, 4, 13.3, 0, 0, 0, 170, 8.9, 959, 370],  // Sesamfrø, hele
  ['Mayonnaise og bearnaise', ['mayonnaise', 'mayo', 'bearnaise', 'remoulade', 'aioli', 'dressing'], 50, 715, 0.81, 79, 0.05, 0, 0, 0.2, 0.28, 0, 0.22, 15, 1964],  // Mayonnaise
  ['Sauce og dip (ketchup, sennep, chili)', ['ketchup', 'sennep', 'sriracha', 'sambal', 'salsa', 'fiskesauce', 'hoisin', 'østerssauce', 'chilisauce', 'worcestershire', 'bbq'], 15, 114, 2.5, 2.4, 18.9, 3.3, 3.9, 0, 0, 5, 0.6, 18.5, 1262],  // Tomatketchup
  ['Krydderier', ['salt', 'peber', 'spidskommen', 'karry', 'kanel', 'muskat', 'garam masala', 'gurkemeje', 'laurbær', 'tacokrydderi', 'oregano', 'paprika', 'stjerneanis', 'chiliflager', 'koriander (stødt)', 'krydderi', 'vanilje', 'safran', 'allehånde', 'bukkehorn', 'kardemomme', 'nellike', 'sumak', 'ras el hanout', "za'atar", 'enebær', 'krydderurter', 'blandede urter', 'bouquet garni', 'salamblade', 'pandanblade', 'bonitoflager'], 3, 300, 12, 10, 40, 30, 1, 0, 0, 30, 30, 500, 0],
  ['Ricotta', ['ricotta', 'hytteost'], 250, 150, 11, 10, 3, 0, 0, 0.2, 0.4, 12, 0.4, 210, 0],
  ['Eddike', ['eddike', 'balsamico'], 15, 19.6, 0.4, 0, 0.4, 0, 0, 0, 0, 0, 0.5, 12, 226],  // Eddike
  ['Olivenolie', ['olivenolie', 'rapsolie', 'sesamolie', 'olie'], 15, 900, 0, 100, 0, 0, 0, 0, 0, 0, 0.56, 1, 1467],  // Olivenolie
  ['Kokosmælk', ['kokosmælk'], 400, 190, 2, 20, 3, 0, 1, 0, 0, 16, 1.6, 16, 0],
  ['Sojasauce og miso', ['soja', 'soya', 'shoyu', 'miso', 'ketjap'], 15, 56, 6.9, 0.04, 7, 0, 0, 0, 0, 14, 1.9, 19, 92],  // Soja sauce
  ['Pesto', ['pesto'], 190, 405, 4, 40, 6.8, 2.5, 48, 0.03, -1, 36, 1, 145, 1958],  // Pesto, basilikum
  ['Jordnødder', ['jordnød', 'peanut'], 30, 596, 26, 49, 8.5, 7.7, 0, 0, 0, 106, 1.9, 56, 150],  // Jordnød, tørret
  ['Mandler', ['mandler', 'mandel'], 30, 606, 21, 52, 7.8, 10.6, 0.8, 0, 0, 76, 3.4, 257, 35],  // Mandel, rå
  ['Cashewnødder', ['cashew', 'nødder'], 30, 603, 15.3, 46, 30, 3, 0, 0, 0, 69, 6, 45, 815],  // Cashewnød, tørristet
  ['Mørk chokolade 70 %', ['chokolade'], 20, 549, 5.7, 32, 60, 0.9, 0, 0, 0, 7, 2.8, 64, 1022],  // Chokolade, mørk
  // ---------- Tilføjet 27/12: råvare-runden ----------
  ['Polenta (tør)', ['polenta'], 250, 360, 8.5, 1.5, 76, 4, 0, 0, 0, 20, 1, 5, 0],  // Skøn: majsgryn, varedeklaration
  ['Andefedt', ['andefedt'], 15, 882, 0, 99.8, 0, 0, 0, 0, 0, 0, 0, 0, 0],  // Skøn: fedt, rent
  ['Surkål', ['surkål'], 500, 19, 0.9, 0.1, 3, 2.9, 15, 0, 0, 24, 1.5, 30, 0],  // Skøn: surkål, varedeklaration
  ['Ananas', ['ananas'], 900, 50, 0.5, 0.1, 12, 1.4, 48, 0, 0, 18, 0.3, 13, 0],  // Skøn: ananas, rå
  ['Ansjoser', ['ansjos'], 50, 210, 29, 10, 0, 0, 0, 1.7, 0.6, 12, 4.6, 230, 0],  // Skøn: ansjoser i olie, drænet
  ['Haricots verts', ['haricots verts', 'grønne bønner'], 300, 31, 1.8, 0.2, 4.5, 3.4, 12, 0, 0, 33, 1, 37, 0],  // Skøn: grønne bønner, rå
  ['Marsala', ['marsala'], 100, 160, 0, 0, 12, 0, 0, 0, 0, 0, 0.2, 5, 0],  // Skøn: hedvin
  ['Pak choi', ['pak choi', 'pak-choi', 'bok choy'], 250, 13, 1.5, 0.2, 1.2, 1, 45, 0, 0, 66, 0.8, 105, 0],  // Skøn: pak choi, rå
  ['Wontonark', ['wontonark', 'wonton'], 250, 290, 9.5, 1.5, 58, 2, 0, 0, 0, 20, 1.5, 30, 0],  // Skøn: varedeklaration
  ['Leverpostej', ['leverpostej'], 250, 280, 11, 23, 6, 0.5, 2, 0.5, 15, 60, 5, 20, 0],  // Skøn: leverpostej, varedeklaration
  ['Tørrede tranebær', ['tranebær'], 75, 325, 0.1, 1.4, 76, 5.7, 0.2, 0, 0, 0, 0.5, 10, 0],  // Skøn: tørrede tranebær
  ['Ahornsirup', ['ahornsirup'], 15, 260, 0, 0.1, 67, 0, 0, 0, 0, 0, 0.1, 100, 0],  // Skøn: ahornsirup
  ['Prosciutto', ['prosciutto', 'parmaskinke', 'serranoskinke'], 15, 250, 26, 16, 0, 0, 0, 0.5, 1, 3, 1, 10, 0],  // Skøn: lufttørret skinke
  ['Artiskokhjerter', ['artiskok'], 250, 40, 2, 1, 4, 4, 5, 0, 0, 40, 0.8, 30, 0],  // Skøn: artiskokhjerter i lage
  ['Calvados', ['calvados', 'vodka'], 30, 230, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],  // Skøn: spiritus 40 %
  ['Hørfrøolie', ['hørfrøolie', 'linolie'], 15, 884, 0, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0],  // Skøn: olie
  ['Sherry', ['sherry'], 100, 120, 0, 0, 1.4, 0, 0, 0, 0, 0, 0.2, 8, 0],  // Skøn: tør sherry
  ['Sake', ['sake'], 30, 134, 0.5, 0, 5, 0, 0, 0, 0, 0, 0, 3, 0],  // Skøn: risvin
  ['Hot sauce', ['hot sauce'], 15, 20, 1, 0.5, 2, 0.5, 5, 0, 0, 5, 0.5, 8, 0],  // Skøn: chilisauce, varedeklaration
  // ---------- Tilføjet 24/12: varer der manglede næringsdata ----------
  ['Appelsin', ['appelsin'], 200, 48.56, 0.89, 0.12, 9.32, 1.97, 54.41, 0.0, 0.0, 46.17, 0.12, 29.61, 70],  // Appelsin, rå
  ['Bagepulver', ['bagepulver'], 5, 0.0, -1, 0.0, -1, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 11300.0, 1312],  // Bagepulver
  ['Pinjekerner', ['pinjekerne'], 30, 677.9, 13.99, 61.9, 13.03, 6.35, 0.8, 0.0, 0.0, 63.4, 4.85, 9.9, 806],  // Pinjekerner, tørret
  ['Kokosolie', ['kokosolie'], 15, 899.1, 0.0, 99.9, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.02, 0.0, 1440],  // Kokosolie
  ['Peberrod', ['peberrod'], 15, 104.1, 7.7, 0.7, 13.0, 7.5, 152.0, 0.0, 0.0, -1, 1.3, 93.7, 496],  // Peberrod, rå
  ['Kærnemælk', ['kærnemælk'], 250, 36.08, 3.4, 0.5, 3.79, 0.0, 0.3, 0.08, 0.2, 2.9, 0.02, 120.69, 32],  // Kærnemælk
  ['Kokosmel', ['kokosmel'], 20, 636.0, 6.47, 61.3, 2.26, 24.7, 0.0, 0.0, 0.0, 20.6, 2.75, 11.04, 704],  // Kokosmel
  ['Bladbede', ['bladbede'], 300, 20.76, 1.8, 0.2, 2.14, 1.6, 30.0, 0.0, 0.0, 14.0, 1.8, 51.0, 715],  // Bladbede, sølvbede, rå
  ['Ribsgelé', ['ribsgel'], 20, 237.7, 0.2, 0.1, 59.0, 0.0, -1, 0.0, -1, -1, 0.55, 10.0, 709],  // Ribsgele
  ['Gær', ['gær'], 25, 113.9, 8.4, 1.9, 12.7, 6.2, 0.1, 0.0, 0.0, 1000.0, 1.6, 15.0, 319],  // Bagegær, presset, rå
  ['Jordskok', ['jordskok'], 100, 79.27, 2.1, 0.6, 15.07, 2.6, 6.0, 0.0, 0.0, 36.0, 0.6, 28.0, 950],  // Jordskok, rå
  ['Kvark', ['kvark'], 250, 57.6, 9.14, 0.3, 3.94, 0.0, 1.0, 0.07, 0.39, 27.0, 0.02, 121.0, 307],  // Kvark, 5+
  ['Rabarber', ['rabarber'], 150, 25.9, 0.9, 0.3, 3.0, 3.8, 13.0, 0.0, 0.0, 7.0, 0.3, 115.48, 10],  // Rabarber, rå
  ['Gruyère', ['gruyere', 'gruyère'], 30, 396.1, 29.9, 30.1, 1.4, 0.0, 0.0, 0.29, 1.5, 20.0, 0.4, 990.0, 341],  // Gruyere, 45+
  ['Kakao', ['kakao'], 10, 405.03, 21.7, 21.9, 17.93, 24.0, 0.0, 0.0, 0.0, 41.0, 11.0, 105.0, 1256],  // Kakao, pulver
  ['Pulverkaffe', ['pulverkaffe', 'instant kaffe'], 5, 301.5, 18.27, 1.7, 43.73, 19.1, 0.0, 0.0, 0.0, 22.0, 4.4, 160.0, 720],  // Kaffe, instant, pulver
  ['Nakkesteg', ['nakkesteg', 'nakkekam'], 1000, 274.81, 16.1, 23.38, 0.0, 0.0, 0.0, 0.46, 0.89, 5.09, 0.75, 8.41, 74],  // Grisekød, nakkekam med svær, rå
  ['Soltørrede tomater', ['soltørrede'], 50, 281.61, 14.11, 2.97, 43.46, 12.3, 39.2, 0.0, 0.0, 68.0, 9.09, 110.0, 169],  // Tomat, soltørret
  ['Savoykål', ['savoykål', 'savojkål'], 800, 27.1, 2.0, 0.1, 3.0, 3.1, 57.5, 0.0, 0.0, 80.0, 0.4, 35.0, 752],  // Savoykål, rå
  ['Tyttebær', ['tyttebær'], 20, 54.03, 0.75, 0.5, 10.38, 2.5, 11.0, 0.0, 0.0, 2.0, 0.4, 20.0, 769],  // Tyttebær, rå
  ['Gedeost', ['gedeost'], 30, 310.58, 17.82, 25.66, 2.09, 0.0, 0.0, 0.36, 0.19, 48.0, 0.1, 339.57, 1775],  // Gedeost, blød, 45-55+
  ['Stenbiderrogn', ['stenbiderrogn'], 20, 105.98, 13.27, 5.7, 0.4, 0.0, 10.0, 3.8, 19.5, 22.0, 0.54, 19.5, 589],  // Kaviar, uægte (stenbiderrogn)
  ['Brombær', ['brombær'], 125, 35.18, 1.31, 0.47, 3.77, 5.29, 10.28, 0.0, 0.0, 32.08, 0.48, 24.38, 1849],  // Brombær, rå
  ['Jordbær', ['jordbær'], 15, 38.46, 0.66, 0.6, 6.86, 1.49, 66.85, 0.0, 0.0, 117.0, 0.26, 18.53, 1],  // Jordbær, rå
  ['Tørrede abrikoser', ['tørrede abrikoser', 'abrikoser, tørrede'], 10, 247.63, 3.53, 1.7, 55.05, 9.3, 1.0, 0.0, 0.0, 14.0, 6.0, 67.5, 458],  // Abrikos, tørret
  ['Abrikosmarmelade', ['abrikosmarmelade', 'aprikosmarmelade'], 20, 220.8, 0.4, 0.2, 53.7, 1.3, -1, -1, -1, -1, -1, -1, 803],  // Abrikosmarmelade
  ['Kammerjunkere', ['kammerjunker'], 10, 466.51, 5.44, 17.79, 70.18, 1.97, 0.0, 0.0, 0.1, 7.5, 0.6, 508.0, 1224],  // Kammerjunkere
  ['Vermouth', ['vermouth'], 100, 117.8, 0.1, 0.0, 5.2, 0.0, 0.0, 0.0, 0.0, 0.0, 0.34, 7.0, 217],  // Vermouth, tør
  ['Rom og brandy', ['rom', 'brandy', 'cognac'], 30, 277.9, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.04, 0.0, 325],  // Rom
  ['Øl', ['øl'], 330, 35.9, 0.35, 0.0, 2.25, 0.0, 0.0, 0.0, 0.0, 8.14, 0.0, 5.8, 1905],  // Pilsner, almindelig, 4-5 % vol.
  ['Cola', ['cola'], 330, 41.19, 0.0, 0.0, 10.3, 0.0, 3.85, 0.0, 0.0, 0.0, 0.01, 4.09, 1889],  // Sodavand, tilsat sukker
  ['Pommes frites (frost)', ['pommes frites'], 150, 129.08, 2.25, 3.4, 21.07, 2.6, 10.92, 0.0, 0.0, 18.65, 0.46, 7.8, 1847],  // Pommes frites, bølgeskårne, dybfrost
  ['Jalapeños', ['jalapeño', 'jalapeno'], 15, 26.5, 0.9, 0.1, 4.9, 1.2, 68.0, 0.0, 0.0, 10.0, 0.5, 7.0, 470],  // Peber, chili, konserves
  ['Kikærtemel', ['kikærtemel'], 50, 336.83, 21.75, 6.0, 38.48, 20.96, 0.62, 0.0, 0.0, 181.0, 4.7, 115.0, 0],  // Skøn: samme som tørrede kikærter
  ['Kokoscreme', ['kokoscreme'], 200, 330, 3.6, 34, 6, 0, 1, 0, 0, 16, 1.6, 16, 0],  // Skøn: varedeklaration
  ['Ketjap manis', ['ketjap manis', 'kecap manis'], 15, 270, 3, 0, 64, 0, 0, 0, 0, 10, 1.5, 20, 0],  // Skøn: varedeklaration
  ['Mirin', ['mirin'], 15, 240, 0.3, 0, 43, 0, 0, 0, 0, 0, 0, 2, 0],  // Skøn: varedeklaration
  ['Hummus', ['hummus'], 100, 260, 7, 20, 11, 5, 1, 0, 0, 60, 2, 40, 0],  // Skøn: varedeklaration
  ['Ghee', ['ghee'], 15, 880, 0.3, 99.5, 0, 0, 0, 0.6, 0, 0, 0, 4, 0],  // Skøn: afsmeltet smør
  ['Nori', ['nori'], 3, 300, 40, 4, 20, 30, 30, 0, 10, 1500, 12, 300, 0],  // Skøn: tørret tang, varedeklaration
  ['Blandede grøntsager', ['blandede grøntsager', 'grøntsagsblanding'], 400, 50, 2.5, 0.4, 7, 3.5, 20, 0, 0, 40, 0.7, 30, 0],  // Skøn: frossen blanding, varedeklaration
  ['Tostadas', ['tostada'], 15, 480, 7, 22, 60, 5, 0, 0, 0, 20, 1.5, 150, 0],  // Skøn: som majschips, varedeklaration
  ['Coleslaw', ['coleslaw'], 100, 150, 1, 12, 9, 2, 20, 0, 0, 30, 0.4, 40, 0],  // Skøn: varedeklaration
  ['Falafel', ['falafel', 'falafl'], 30, 250, 8, 13, 23, 6, 2, 0, 0, 100, 2.5, 55, 0],  // Skøn: varedeklaration
  ['Gule beder', ['gule beder', 'gulbede'], 150, 52.04, 1.69, 0.25, 9.61, 2.3, 8.0, 0.0, 0.0, 91.0, 0.6, 28.1, 0],  // Skøn: samme som rødbede
  ['Manchego', ['manchego'], 30, 420, 26, 34, 0.5, 0, 0, 0.3, 1.5, 10, 0.3, 800, 0],  // Skøn: fåreost, varedeklaration
  ['Croutoner', ['crouton'], 10, 430, 11, 15, 62, 3, 0, 0, 0, 30, 1.5, 80, 0],  // Skøn: varedeklaration
  ['Pepperoni', ['pepperoni'], 30, 509.5, 13.88, 49.2, 2.79, 0.0, 0.0, 0.69, 1.3, 3.0, 1.1, 11.1, 0],  // Skøn: samme som salami
  ['Brun sovs', ['brun sovs', 'brun sauce'], 100, 70, 1.5, 4, 7, 0.2, 0, 0, 0.1, 3, 0.2, 30, 0],  // Skøn: varedeklaration
  ['Kimchi', ['kimchi'], 100, 20, 1.5, 0.5, 2.5, 2, 10, 0, 0, 50, 0.5, 40, 0],  // Skøn: varedeklaration
  ['Brændenælder', ['brændenælde'], 50, 42, 2.7, 0.1, 0.6, 6.9, -1, 0, 0, 14, 1.6, 481, 0],  // Skøn: blancheret, udenlandsk fødevaredata
  ['Panko', ['panko'], 30, 351.3, 10.7, 1.5, 70.3, 6.9, 0.0, 0.0, 0.0, 39.0, 0.7, 50.0, 0],  // Skøn: samme som rasp
  ['Hjortefilet', ['hjortefilet', 'hjortekød', 'hjort'], 600, 120, 23, 2.4, 0, 0, 0, 0.3, 3, 6, 3.4, 5, 0],  // Skøn: udenlandsk fødevaredata
  ['Shiitake', ['shiitake'], 15, 34, 2.2, 0.5, 4.3, 2.5, 0, 0.4, 0, 13, 0.4, 2, 0],  // Skøn: udenlandsk fødevaredata
  ['Kapers', ['kapers'], 10, 23, 2.4, 0.9, 1.7, 3.2, 4, 0, 0, 23, 1.7, 40, 0],  // Skøn: udenlandsk fødevaredata
  ['Chipotlepasta', ['chipotle'], 15, 90, 2, 3, 12, 5, 5, 0, 0, 10, 2, 30, 0],  // Skøn: varedeklaration
  ['Tomatsauce', ['tomatsauce', 'pastasauce'], 400, 55, 1.6, 1.8, 7.5, 1.5, 9, 0, 0, 20, 0.8, 25, 0],  // Skøn: varedeklaration
  ['Blandede frø', ['blandede frø', 'frøblanding'], 30, 620.35, 24.69, 54.35, 3.13, 9.95, 0.0, 0.0, 0.0, 151.0, 4.85, 87.5, 0],  // Skøn: samme som solsikkefrø
  ['Tarteletter', ['tartelet'], 8, 530, 7, 32, 52, 2, 0, 0, 0, 10, 1, 15, 0],  // Skøn: butterdej, varedeklaration
  ['Isterninger', ['isterning', 'is '], 50, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],  // Skøn: vand
]

export interface Food {
  name: string
  /** Gram for 1 stk, eller for en ingrediens uden mængde */
  piece: number
  kcal: number
  protein: number
  fat: number
  carbs: number
  fiber: number
  vitC: number
  vitD: number
  b12: number
  folate: number
  iron: number
  calcium: number
  /** FoodID i Den Danske Fødevaredatabase. 0 = skøn, varen findes ikke i databasen */
  fridaId: number
}

const foods = rows.map(([name, words, piece, kcal, protein, fat, carbs, fiber, vitC, vitD, b12, folate, iron, calcium, fridaId]) => ({
  words,
  food: { name, piece, kcal, protein, fat, carbs, fiber, vitC, vitD, b12, folate, iron, calcium, fridaId } as Food,
}))

// Ord der ligner en ingrediens, men er noget andet
const skip: [string, string[]][] = [
  ['Æg', ['ægnudler']],
  ['Ost (skæreost 45+)', ['frost', 'hytteost', 'flødeost']],
  ['Tomat', ['tomatpuré', 'flåede', 'passata', 'ketchup', 'soltørrede', 'hakkede tomater', 'tomatsauce']],
  ['Ris (tør)', ['gris', 'pris', 'riseddike', 'rispapir', 'risnudler', 'ristede', 'ristet']],
  ['Krydderier', ['peberfrugt', 'peberrod', 'pebermynte']],
  ['Hakket oksekød (8-12 %)', ['bouillon', 'fond']],
  ['Kyllingebryst', ['bouillon', 'fond']],
  ['Olivenolie', ['oliven ']],
  ['Løg', ['hvidløg', 'forårsløg', 'purløg']],
  ['Hvedemel', ['melon', 'melis', 'karamel']],
  ['Lam', ['salami']],
  ['Tun (dåse i vand)', ['tunge']],
  ['Mælk (let)', ['kokosmælk', 'havremælk', 'kærnemælk']],
  ['Smør', ['jordnøddesmør']],
  ['Salat', ['salatost', 'tunsalat']],
  ['Fiskefilet (paneret)', ['fiskesauce']],
]
const skipMap = new Map(skip)

const cache = new Map<string, Food | null>()

/** Næringsdata for en ingrediens ud fra navnet, eller undefined hvis vi ikke kender den */
export const foodFor = (name: string): Food | undefined => {
  const key = name.toLowerCase()
  if (cache.has(key)) return cache.get(key) ?? undefined
  const n = ` ${key} `
  let out: Food | null = null
  for (const { words, food } of foods) {
    if ((skipMap.get(food.name) ?? []).some((w) => n.includes(w))) continue
    const text = n
    const hit = words.some((w) => (w === 'ris' || w === 'æg' || w === 'ost' || w === 'mel' || w === 'lam' || w === 'tun' || w === 'olie' || w === 'okse' || w === 'kål' ? new RegExp(`(^|[\\s,(-])${w}`).test(text) : text.includes(w)))
    if (hit) {
      out = food
      break
    }
  }
  cache.set(key, out)
  return out ?? undefined
}

/** Anbefalet dagligt indtag for en voksen (NNR 2023 / Fødevarestyrelsen), til at vise procent */
export const dailyReference = {
  kcal: 2400,
  protein: 75,
  fiber: 30,
  vitC: 95,
  vitD: 10,
  b12: 4,
  folate: 330,
  iron: 12,
  calcium: 950,
}
