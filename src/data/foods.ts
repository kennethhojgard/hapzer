/**
 * Næringsindhold pr. 100 g for almindelige ingredienser. Omtrentlige værdier, afrundet,
 * ud fra Fødevaredatabanken (DTU, frida.fooddata.dk) og tilsvarende tabeller. Rå vare,
 * medmindre andet står. Bruges til at vise hvad man spiser, ikke til medicinsk brug.
 *
 * [navn, søgeord, stykvægt i g (1 stk eller "lidt"), kcal, protein g, fedt g, kulhydrat g,
 *  kostfibre g, C-vitamin mg, D-vitamin µg, B12 µg, folat µg, jern mg, calcium mg]
 */
type Row = [string, string[], number, number, number, number, number, number, number, number, number, number, number, number]

const rows: Row[] = [
  // ---------- Grønt ----------
  ['Bouillon (færdig)', ['bouillon', 'fond'], 500, 5, 0.3, 0.2, 0.3, 0, 0, 0, 0, 0, 0, 2],
  ['Agurk', ['agurk'], 350, 12, 0.7, 0.1, 1.9, 0.7, 3, 0, 0, 14, 0.2, 16],
  ['Flåede tomater (dåse)', ['flåede', 'hakkede tomater', 'passata'], 400, 22, 1.2, 0.2, 3.5, 1, 9, 0, 0, 8, 0.6, 30],
  ['Tomatpuré', ['tomatpuré', 'tomatpure'], 15, 82, 4.3, 0.5, 14, 4, 22, 0, 0, 12, 3, 36],
  ['Cherrytomater', ['cherrytomat', 'snacktomat'], 15, 24, 1, 0.3, 3.9, 1.4, 20, 0, 0, 18, 0.3, 11],
  ['Tomat', ['tomat'], 100, 20, 0.9, 0.2, 3.1, 1.2, 14, 0, 0, 15, 0.3, 10],
  ['Peberfrugt', ['peberfrugt'], 150, 31, 1, 0.3, 6, 1.9, 128, 0, 0, 46, 0.4, 7],
  ['Gulerødder', ['gulerod', 'gulerødder'], 80, 37, 0.7, 0.2, 7, 2.8, 4, 0, 0, 19, 0.3, 33],
  ['Søde kartofler', ['sød kartoffel', 'søde kartofler', 'sødkartof'], 300, 86, 1.6, 0.1, 20, 3, 2.4, 0, 0, 11, 0.6, 30],
  ['Kartofler', ['kartof'], 100, 77, 2, 0.1, 16, 1.6, 12, 0, 0, 18, 0.5, 8],
  ['Hvidløg', ['hvidløg'], 5, 149, 6.4, 0.5, 30, 2.1, 31, 0, 0, 3, 1.7, 181],
  ['Forårsløg', ['forårsløg'], 20, 32, 1.8, 0.2, 5, 2.6, 19, 0, 0, 64, 1.5, 72],
  ['Purløg og krydderurter', ['purløg', 'dild', 'mynte', 'timian', 'rosmarin', 'salvie', 'estragon', 'oregano (frisk)'], 20, 30, 3, 0.7, 2, 2.5, 50, 0, 0, 100, 2, 90],
  ['Løg', ['løg'], 100, 40, 1.1, 0.1, 8, 1.7, 7, 0, 0, 19, 0.2, 23],
  ['Porre', ['porre'], 200, 31, 1.5, 0.3, 5.5, 1.8, 12, 0, 0, 64, 1, 59],
  ['Broccoli', ['broccoli'], 400, 34, 2.8, 0.4, 4.2, 2.6, 89, 0, 0, 63, 0.7, 47],
  ['Blomkål', ['blomkål'], 600, 25, 1.9, 0.3, 3, 2, 48, 0, 0, 57, 0.4, 22],
  ['Spinat', ['spinat'], 200, 23, 2.9, 0.4, 1.4, 2.2, 28, 0, 0, 194, 2.7, 99],
  ['Rucola', ['rucola'], 60, 25, 2.6, 0.7, 2, 1.6, 15, 0, 0, 97, 1.5, 160],
  ['Salat', ['salat', 'iceberg'], 200, 15, 1.4, 0.2, 1.8, 1.3, 9, 0, 0, 38, 0.9, 36],
  ['Rosenkål', ['rosenkål'], 400, 43, 3.4, 0.3, 5, 3.8, 85, 0, 0, 61, 1.4, 42],
  ['Rødkål', ['rødkål'], 1000, 31, 1.4, 0.2, 5, 2.1, 57, 0, 0, 18, 0.8, 45],
  ['Grønkål', ['grønkål'], 300, 49, 4.3, 0.9, 5, 4.1, 120, 0, 0, 141, 1.5, 150],
  ['Hvidkål og spidskål', ['hvidkål', 'spidskål', 'kål'], 800, 25, 1.3, 0.1, 4, 2.5, 37, 0, 0, 43, 0.5, 40],
  ['Squash', ['squash', 'courgette'], 300, 17, 1.2, 0.3, 2.6, 1, 17, 0, 0, 24, 0.4, 16],
  ['Aubergine', ['aubergine'], 300, 25, 1, 0.2, 3.6, 3, 2, 0, 0, 22, 0.2, 9],
  ['Champignon', ['champignon', 'svampe'], 250, 22, 3.1, 0.3, 1.3, 1, 2, 0.2, 0, 17, 0.5, 3],
  ['Majs', ['majs'], 250, 86, 3.3, 1.4, 16, 2.7, 7, 0, 0, 42, 0.5, 2],
  ['Ærter', ['ærter'], 300, 81, 5.4, 0.4, 11, 5.1, 40, 0, 0, 65, 1.5, 25],
  ['Avocado', ['avocado', 'avokado'], 150, 160, 2, 14.7, 1.8, 6.7, 10, 0, 0, 81, 0.6, 12],
  ['Bladselleri', ['bladselleri'], 300, 16, 0.7, 0.2, 3, 1.6, 3, 0, 0, 36, 0.2, 40],
  ['Knoldselleri', ['selleri'], 600, 42, 1.5, 0.3, 7, 1.8, 8, 0, 0, 8, 0.7, 43],
  ['Pastinak', ['pastinak'], 150, 75, 1.2, 0.3, 14, 4.9, 17, 0, 0, 67, 0.6, 36],
  ['Rødbeder (syltede)', ['syltede rødbeder'], 400, 65, 1, 0.1, 14, 1.5, 2, 0, 0, 25, 0.4, 11],
  ['Asparges', ['asparges'], 20, 20, 2.2, 0.1, 2, 2.1, 6, 0, 0, 52, 2.1, 24],
  ['Bønnespirer', ['bønnespirer'], 200, 30, 3, 0.2, 4, 1.8, 13, 0, 0, 61, 0.9, 13],
  ['Radiser', ['radise'], 15, 16, 0.7, 0.1, 2, 1.6, 15, 0, 0, 25, 0.3, 25],
  ['Fennikel', ['fennikel'], 250, 31, 1.2, 0.2, 4, 3.1, 12, 0, 0, 27, 0.7, 49],
  ['Oliven', ['oliven'], 5, 145, 1, 15, 0.5, 3.3, 0, 0, 0, 3, 0.5, 52],
  ['Rødbeder', ['rødbede'], 150, 43, 1.6, 0.2, 7, 2.8, 4, 0, 0, 109, 0.8, 16],
  ['Græskar', ['græskar', 'butternut'], 1000, 45, 1, 0.1, 10, 2, 21, 0, 0, 27, 0.7, 48],
  ['Ingefær', ['ingefær'], 20, 80, 1.8, 0.8, 16, 2, 5, 0, 0, 11, 0.6, 16],
  ['Chili', ['chili'], 10, 40, 1.9, 0.4, 8, 1.5, 144, 0, 0, 23, 1, 14],
  ['Frisk koriander', ['koriander'], 30, 23, 2.1, 0.5, 0.9, 2.8, 27, 0, 0, 62, 1.8, 67],
  ['Persille', ['persille'], 30, 36, 3, 0.8, 3.3, 3.3, 133, 0, 0, 152, 6.2, 138],
  ['Basilikum', ['basilikum'], 20, 23, 3.2, 0.6, 1, 1.6, 18, 0, 0, 68, 3.2, 177],
  ['Citron', ['citron'], 100, 29, 1.1, 0.3, 3.5, 2.8, 53, 0, 0, 11, 0.6, 26],
  ['Lime', ['lime'], 70, 30, 0.7, 0.2, 8, 2.8, 29, 0, 0, 8, 0.6, 33],
  ['Æble', ['æble'], 150, 52, 0.3, 0.2, 12, 2.4, 6, 0, 0, 3, 0.1, 6],
  ['Mango', ['mango'], 300, 60, 0.8, 0.4, 15, 1.6, 36, 0, 0, 43, 0.2, 11],
  ['Banan', ['banan'], 120, 89, 1.1, 0.3, 20, 2.6, 9, 0, 0, 20, 0.3, 5],
  ['Svesker', ['svesker'], 10, 240, 2.2, 0.4, 55, 7, 0.6, 0, 0, 4, 0.9, 43],
  ['Rosiner', ['rosiner'], 10, 300, 3, 0.5, 75, 3.7, 2, 0, 0, 5, 1.9, 50],
  // ---------- Bælgfrugter ----------
  ['Sorte bønner (kogte)', ['sorte bønner'], 240, 132, 8.9, 0.5, 20, 8.7, 0, 0, 0, 149, 2.1, 27],
  ['Kikærter (kogte)', ['kikærter'], 240, 120, 7, 2.5, 15, 5, 1, 0, 0, 70, 2.1, 45],
  ['Linser (kogte)', ['linser'], 240, 116, 9, 0.4, 17, 7.9, 1.5, 0, 0, 181, 3.3, 19],
  ['Edamame', ['edamame'], 250, 120, 11, 5, 9, 5, 6, 0, 0, 300, 2.3, 63],
  ['Bønner (kogte)', ['kidneybønner', 'bønner'], 240, 110, 7.5, 0.5, 15, 6.4, 1, 0, 0, 120, 2.5, 35],
  ['Tofu', ['tofu'], 400, 130, 13, 8, 1.5, 0.5, 0, 0, 0, 20, 2.7, 350],
  // ---------- Korn og brød ----------
  ['Pasta (tør)', ['pasta', 'spaghetti', 'penne', 'fusilli', 'tagliatelle', 'makaroni', 'lasagneplader', 'rigatoni', 'orzo'], 500, 355, 12.5, 1.5, 70, 3, 0, 0, 0, 18, 1.3, 21],
  ['Tortellini (frisk)', ['tortellini', 'ravioli'], 250, 280, 11, 8, 40, 2.5, 0, 0.2, 0.3, 25, 1.2, 120],
  ['Gnocchi', ['gnocchi'], 500, 150, 3.5, 0.3, 33, 1.5, 0, 0, 0, 10, 0.5, 15],
  ['Rispapir', ['rispapir'], 8, 330, 6, 0.5, 80, 1, 0, 0, 0, 3, 1, 20],
  ['Risnudler (tørre)', ['risnudler', 'glasnudler'], 200, 360, 6, 0.6, 80, 1.6, 0, 0, 0, 3, 0.7, 18],
  ['Ris (tør)', ['ris', 'jasminris', 'basmatiris', 'sushiris', 'risottoris', 'grødris', 'arborio'], 300, 350, 7, 0.6, 78, 1.3, 0, 0, 0, 8, 0.8, 10],
  ['Nudler (tørre)', ['nudler'], 250, 370, 12, 2, 74, 3, 0, 0, 0, 20, 1.5, 20],
  ['Couscous (tør)', ['couscous'], 250, 360, 12.8, 0.6, 72, 5, 0, 0, 0, 20, 1.1, 24],
  ['Bulgur (tør)', ['bulgur'], 250, 340, 12, 1.3, 68, 12.5, 0, 0, 0, 27, 2.5, 35],
  ['Quinoa (tør)', ['quinoa'], 250, 368, 14, 6, 64, 7, 0, 0, 0, 184, 4.6, 47],
  ['Havregryn', ['havregryn'], 100, 370, 13, 7, 60, 10, 0, 0, 0, 55, 4, 50],
  ['Butterdej', ['butterdej'], 275, 400, 6, 26, 36, 1.5, 0, 0, 0, 10, 1, 15],
  ['Pizza- og tærtedej', ['pizzadej', 'tærtedej', 'dej'], 400, 280, 7.5, 7, 46, 2, 0, 0, 0, 15, 1, 15],
  ['Tacoskaller', ['tacoskal'], 12, 470, 6, 22, 60, 6, 0, 0, 0, 20, 2, 100],
  ['Rasp', ['rasp'], 30, 390, 12, 5, 72, 4, 0, 0, 0, 40, 3, 100],
  ['Hvedemel', ['mel', 'hvedemel', 'rugmel', 'speltmel', 'grahamsmel'], 100, 340, 10.5, 1.5, 70, 3.5, 0, 0, 0, 20, 1.2, 20],
  ['Rugbrød', ['rugbrød'], 1000, 210, 6, 2.5, 37, 8, 0, 0, 0, 45, 2.4, 30],
  ['Tortillas', ['tortilla', 'wraps'], 60, 300, 8.5, 7, 49, 3, 0, 0, 0, 60, 3.3, 130],
  ['Pitabrød og boller', ['pitabrød', 'pita', 'boller', 'naan', 'fladbrød', 'bao', 'toastbrød', 'hotdogbrød', 'pølsebrød'], 70, 265, 9, 3.5, 49, 2.5, 0, 0, 0, 30, 1.8, 60],
  ['Brød', ['brød', 'baguette', 'flute', 'toast'], 500, 260, 8.5, 3, 48, 3, 0, 0, 0, 40, 1.5, 40],
  ['Sukker', ['sukker', 'farin', 'flormelis'], 10, 400, 0, 0, 100, 0, 0, 0, 0, 0, 0, 1],
  ['Honning', ['honning'], 20, 304, 0.3, 0, 82, 0, 0.5, 0, 0, 2, 0.4, 6],
  // ---------- Kød ----------
  // Hele fugle: pr. 100 g inkl. ben, så en hel kylling på 1,5 kg regnes rigtigt
  ['Hel kylling', ['hel kylling'], 1500, 140, 13, 10, 0, 0, 0, 0.1, 0.3, 6, 0.8, 11],
  ['Kyllingelår', ['kyllingelår', 'overlår', 'kyllingeoverlår'], 150, 165, 18, 10, 0, 0, 0, 0.1, 0.3, 7, 0.9, 10],
  ['Kyllingebryst', ['kylling'], 150, 110, 23, 1.5, 0, 0, 0, 0.1, 0.3, 4, 0.4, 6],
  ['And', ['and ', 'andebryst', 'andelår', 'hel and'], 2500, 190, 9, 17, 0, 0, 0, 0.1, 0.3, 6, 2.4, 11],
  ['Bacon', ['bacon', 'pancetta'], 150, 300, 14, 27, 0, 0, 0, 0.6, 0.6, 2, 0.7, 7],
  ['Stegeflæsk', ['flæsk'], 400, 400, 13, 39, 0, 0, 0, 0.6, 0.6, 2, 0.6, 7],
  ['Skinke (kogt)', ['skinke', 'hamburgerryg'], 150, 110, 18, 3.5, 1, 0, 0, 0.5, 0.6, 3, 0.8, 8],
  ['Pølser', ['pølse', 'medister', 'chorizo', 'salami'], 100, 280, 13, 24, 2, 0, 0, 0.3, 0.8, 3, 1, 15],
  ['Svinekød (magert)', ['mørbrad', 'svinekam', 'kotelet', 'schnitzel', 'strimler af svin'], 500, 130, 21, 5, 0, 0, 0, 0.5, 0.7, 4, 0.9, 8],
  ['Hakket svinekød (8-12 %)', ['hakket svin', 'svinekød', 'svinenakke', 'nakkefilet'], 500, 180, 19, 11, 0, 0, 0, 0.5, 0.8, 4, 1, 10],
  ['Oksekød (magert)', ['oksebov', 'strimler', 'bøf', 'entrecote', 'roastbeef', 'culotte', 'tykkam', 'flanksteak', 'mørbrad af okse', 'højreb', 'inderlår'], 500, 140, 21, 6, 0, 0, 0, 0.1, 2, 6, 2.5, 8],
  ['Hakket oksekød (8-12 %)', ['hakket okse', 'hakket kalv', 'oksekød', 'okse', 'kalv', 'hakket'], 500, 180, 19, 11.5, 0, 0, 0, 0.1, 2.3, 6, 2.2, 10],
  ['Kalkun', ['kalkun'], 500, 110, 24, 1.5, 0, 0, 0, 0.3, 0.5, 7, 0.7, 10],
  ['Lam', ['lam'], 500, 230, 17, 18, 0, 0, 0, 0.1, 2.5, 4, 1.6, 10],
  // ---------- Fisk og skaldyr ----------
  ['Laks', ['laks'], 150, 200, 20, 13, 0, 0, 0, 9, 3.5, 25, 0.3, 10],
  ['Torsk', ['torsk', 'kuller', 'sej', 'rødspætte', 'kulmule', 'hellefisk'], 150, 77, 18, 0.6, 0, 0, 0, 1, 1, 10, 0.2, 15],
  ['Tun (dåse i vand)', ['tun'], 140, 110, 25, 1, 0, 0, 0, 2.5, 3, 5, 1, 10],
  ['Makrel', ['makrel'], 125, 205, 19, 14, 0, 0, 0, 5, 8, 2, 1.2, 12],
  ['Sild', ['sild'], 100, 200, 14, 13, 6, 0, 0, 10, 8, 5, 1, 40],
  ['Muslinger (med skal)', ['musling'], 1000, 22, 3, 0.6, 1, 0, 0, 0, 3, 10, 1, 7],
  ['Rejer (kogte)', ['rejer', 'reje', 'scampi'], 200, 90, 19, 1.4, 0, 0, 0, 0.1, 1, 3, 0.3, 90],
  ['Fiskefilet (paneret)', ['fiskefilet', 'fiskefrikadelle', 'fisk'], 125, 200, 12, 10, 17, 1, 0, 1, 1, 10, 0.6, 20],
  // ---------- Mejeri og æg ----------
  ['Æg', ['æg'], 60, 140, 12.5, 9.5, 0.7, 0, 0, 2, 1.1, 47, 1.8, 50],
  ['Piskefløde 38 %', ['piskefløde', 'fløde'], 100, 345, 2.1, 38, 2.9, 0, 0, 0.5, 0.2, 5, 0, 70],
  ['Madlavningsfløde', ['madlavningsfløde', 'kogefløde'], 100, 190, 2.8, 18, 4, 0, 0, 0.3, 0.3, 5, 0, 95],
  ['Creme fraiche 18 %', ['creme fraiche', 'cremefraiche', 'crème fraîche'], 200, 190, 3, 18, 4, 0, 0, 0.2, 0.3, 8, 0.1, 100],
  ['Mælk (let)', ['mælk'], 100, 46, 3.5, 1.5, 4.7, 0, 1, 0.4, 0.4, 5, 0, 120],
  ['Yoghurt', ['yoghurt'], 100, 70, 4, 3.5, 4.5, 0, 1, 0.1, 0.3, 10, 0.1, 130],
  ['Skyr', ['skyr'], 100, 60, 10.5, 0.2, 4, 0, 0, 0, 0.4, 15, 0, 120],
  ['Smør', ['smør'], 15, 740, 0.6, 82, 0.6, 0, 0, 1, 0.2, 3, 0, 15],
  ['Parmesan', ['parmesan', 'grana padano', 'pecorino'], 30, 390, 35, 27, 0, 0, 0, 0.5, 1.2, 7, 0.8, 1100],
  ['Revet mozzarella', ['revet mozzarella', 'pizzaost', 'revet ost'], 150, 300, 24, 22, 1.5, 0, 0, 0.3, 1, 10, 0.3, 650],
  ['Mozzarella', ['mozzarella', 'burrata'], 125, 250, 18, 19, 1.5, 0, 0, 0.3, 0.8, 7, 0.3, 450],
  ['Halloumi', ['halloumi'], 225, 320, 22, 25, 2, 0, 0, 0.2, 1, 10, 0.3, 700],
  ['Feta', ['feta', 'salatost'], 150, 260, 14, 21, 1, 0, 0, 0.4, 1.7, 32, 0.6, 480],
  ['Ost (skæreost 45+)', ['ost', 'cheddar', 'gouda'], 30, 350, 26, 27, 0, 0, 0, 0.3, 1.5, 20, 0.3, 750],
  // ---------- Kolonial ----------
  ['Vin', ['rødvin', 'hvidvin', 'portvin', 'vin'], 100, 75, 0.1, 0, 2.5, 0, 0, 0, 0, 1, 0.5, 9],
  ['Sesamfrø og tahin', ['sesam', 'tahin'], 10, 570, 18, 50, 12, 12, 0, 0, 0, 97, 14, 975],
  ['Mayonnaise og bearnaise', ['mayonnaise', 'mayo', 'bearnaise', 'remoulade', 'aioli', 'dressing'], 50, 550, 1, 60, 3, 0, 0, 0.3, 0.2, 5, 0.3, 10],
  ['Sauce og dip (ketchup, sennep, chili)', ['ketchup', 'sennep', 'sriracha', 'sambal', 'salsa', 'fiskesauce', 'hoisin', 'østerssauce', 'chilisauce', 'worcestershire', 'bbq'], 15, 110, 2, 1, 22, 1, 5, 0, 0, 5, 1, 30],
  ['Krydderier', ['salt', 'peber', 'spidskommen', 'karry', 'kanel', 'muskat', 'garam masala', 'gurkemeje', 'laurbær', 'tacokrydderi', 'oregano', 'paprika', 'stjerneanis', 'chiliflager', 'koriander (stødt)', 'krydderi', 'vanilje'], 3, 300, 12, 10, 40, 30, 1, 0, 0, 30, 30, 500],
  ['Ricotta', ['ricotta', 'hytteost'], 250, 150, 11, 10, 3, 0, 0, 0.2, 0.4, 12, 0.4, 210],
  ['Eddike', ['eddike', 'balsamico'], 15, 20, 0, 0, 1, 0, 0, 0, 0, 0, 0.5, 6],
  ['Olivenolie', ['olivenolie', 'rapsolie', 'sesamolie', 'olie'], 15, 884, 0, 100, 0, 0, 0, 0, 0, 0, 0.6, 1],
  ['Kokosmælk', ['kokosmælk'], 400, 190, 2, 20, 3, 0, 1, 0, 0, 16, 1.6, 16],
  ['Sojasauce og miso', ['soja', 'miso', 'ketjap'], 15, 55, 8, 0, 5, 0, 0, 0, 0, 15, 1.5, 20],
  ['Pesto', ['pesto'], 190, 450, 5, 45, 5, 2, 2, 0, 0.2, 20, 1.5, 250],
  ['Jordnødder', ['jordnød', 'peanut'], 30, 590, 25, 50, 10, 8, 0, 0, 0, 145, 2, 60],
  ['Mandler', ['mandler', 'mandel'], 30, 600, 21, 52, 7, 12, 0, 0, 0, 44, 3.7, 270],
  ['Cashewnødder', ['cashew', 'nødder'], 30, 580, 18, 46, 27, 3.3, 0.5, 0, 0, 25, 6.7, 37],
  ['Mørk chokolade 70 %', ['chokolade'], 20, 580, 8, 42, 33, 11, 0, 0, 0, 0, 11, 73],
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
}

const foods = rows.map(([name, words, piece, kcal, protein, fat, carbs, fiber, vitC, vitD, b12, folate, iron, calcium]) => ({
  words,
  food: { name, piece, kcal, protein, fat, carbs, fiber, vitC, vitD, b12, folate, iron, calcium } as Food,
}))

// Ord der ligner en ingrediens, men er noget andet
const skip: [string, string[]][] = [
  ['Æg', ['ægnudler']],
  ['Ost (skæreost 45+)', ['frost', 'hytteost', 'flødeost']],
  ['Tomat', ['tomatpuré', 'flåede', 'passata', 'ketchup', 'soltørrede', 'hakkede tomater', 'tomatsauce']],
  ['Ris (tør)', ['gris', 'pris', 'rispapir', 'risnudler', 'ristede', 'ristet']],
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
