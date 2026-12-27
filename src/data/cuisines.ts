/**
 * Kort om hvert køkken: hvad der er typisk af råvarer og madtraditioner.
 * Vises, når man trykker på landet i en opskrift. Nøglen er køkkenets navn som i opskrifterne.
 */
export const CUISINES: Record<string, string> = {
  Dansk:
    'Det danske køkken er bygget på svin, kartofler, rug og kål, med fisk fra de lange kyster. Meget blev saltet, røget og syltet, så det kunne holde vinteren over. Sovs, surt og rugbrød hører til, og aftensmaden er traditionelt kød, kartofler og sovs.',
  Nordisk:
    'Det nye nordiske køkken bruger råvarer fra Norden: rodfrugter, kål, korn som byg og rug, svampe, bær, fisk og vildt. Det handler om sæson, lokale råvarer og enkle tilberedninger som at bage, røge, sylte og fermentere.',
  Fransk:
    'Det franske køkken har lært resten af Vesten at lave sovs, fond og grundteknikker. Smør, fløde, vin, hvidløg og friske krydderurter går igen. Hver egn har sit eget: smør og fløde i nord, olivenolie og tomat i Provence, gryderetter med vin i Bourgogne.',
  Italiensk:
    'Det italienske køkken er mange egnskøkkener. Nord bruger smør, ris og polenta, syd olivenolie, tomat og tørret pasta. Få, gode råvarer er reglen: parmesan, mozzarella, basilikum, hvidløg og godt brød. Måltidet er tit pasta eller risotto først og kød eller fisk bagefter.',
  Græsk:
    'Det græske køkken er middelhavskost: olivenolie, citron, oregano, feta, yoghurt, grøntsager og bælgfrugter. Lam og grillet kød hører til fest og påske. Meget deles som mezze på bordet.',
  Mellemøstlig:
    'Mellemøsten spænder fra Levanten til Nordafrika og deler mange retter: linser, kikærter, bulgur, tahin, yoghurt, citron og friske urter. Krydderier som spidskommen, koriander og sumak giver varme uden at være stærkt.',
  Marokkansk:
    'Det marokkanske køkken blander berbisk, arabisk og andalusisk mad. Tagine, couscous og harira er hverdag og fest. Sødt og salt mødes, fx lam med svesker. Ras el hanout, safran, kanel, ingefær, syltede citroner og oliven er typiske.',
  Spansk:
    'Det spanske køkken bygger på olivenolie, hvidløg, paprika, tomat og skinke. Tapas er små retter, man deler. Hver region har sit: paella i Valencia, gazpacho i Andalusien og pintxos i Baskerlandet.',
  Indisk:
    'Det indiske køkken er lige så forskelligt som landet. Nord bruger mere mejeri, hvede og tandoorovn, syd mere ris, kokos og karryblade. Krydderier ristes i fedt for at få smagen frem: spidskommen, koriander, gurkemeje, kardemomme, garam masala. Dal og ris er hverdagsmad i hele landet.',
  Thai:
    'Det thailandske køkken balancerer stærkt, surt, sødt og salt i hver ret. Fiskesauce, lime, chili, citrongræs, galangal, kaffir limeblade og kokosmælk er grundsmagene. Ris spises til næsten alt, og karrypasta laves af friske krydderier.',
  Kinesisk:
    'Det kinesiske køkken har otte store regionale køkkener, fra mildt kantonesisk til stærkt sichuansk. Wokken, ris og nudler er grundstenen. Soja, ingefær, hvidløg, forårsløg, risvin og sesamolie går igen, og grøntsager skæres små, så de steger hurtigt.',
  Japansk:
    'Det japanske køkken handler om friske råvarer, sæson og ren smag. Ris, fisk, soja, miso, dashi (bouillon af tang og fiskeflager) og syltede grøntsager er grundlaget. Umami er en vigtig smag, og et måltid er tit ris, suppe og et par små retter.',
  Koreansk:
    'Det koreanske køkken er kendt for kimchi og fermenterede pastaer som gochujang (chili) og doenjang (soja). Ris er hovedsagen, med mange små sideretter (banchan). Grillet, marineret kød, sesamolie, hvidløg og forårsløg er typisk.',
  Vietnamesisk:
    'Det vietnamesiske køkken er frisk og let: masser af urter som koriander, mynte og thaibasilikum, lime, fiskesauce og risnudler. Fransk kolonitid gav baguetten til banh mi. Pho og andre nudelsupper spises gerne til morgenmad.',
  Mexicansk:
    'Det mexicanske køkken er på UNESCOs liste over kulturarv. Majs, bønner, chili, tomat og avocado har været dyrket i årtusinder. Tortillas laves af nixtamaliseret majs, og saucer som salsa og mole findes i utallige udgaver fra egn til egn.',
  'Tex-Mex':
    'Tex-Mex er mexicansk-amerikansk mad fra Texas. Den bruger mere oksekød, gul ost, hvede-tortillas, spidskommen og bønner end mad fra Mexico. Chili con carne, fajitas, nachos og hårde tacoskaller er typiske Tex-Mex retter.',
  Amerikansk:
    'Det amerikanske køkken er en blanding af indvandreres mad: tysk, italiensk, mexicansk, afrikansk og britisk. Burgere, grill, barbecue, mac and cheese og store portioner er velkendte. Hver region har sine klassikere, fra krabbekager i Maryland til barbecue i Texas.',
  Russisk:
    'Det russiske køkken er vintermad: kål, rødbeder, kartofler, svampe, rug, smetana (syrnet fløde) og dild. Supper som borsjtj og sjtjij er hverdag, og meget syltes og fermenteres til vinteren.',
  Ungarsk:
    'Det ungarske køkken er kendt for paprika i store mængder, både sød og stærk. Gullasch, pörkölt og lecsó er gryderetter med løg, paprika og svinefedt. Pølser, kål og creme fraiche er også typiske.',
  Tyrkisk:
    'Det tyrkiske køkken er arvet fra det osmanniske rige og spænder fra Middelhavet til Mellemøsten. Grillet kød (kebab og köfte), bulgur, yoghurt, auberginer, peberfrugt og urter er typiske. Meze deles på bordet før hovedretten.',
  Libanesisk:
    'Det libanesiske køkken er levantinsk: hummus, tabouleh, fattoush, falafel og grillet kød. Citron, olivenolie, hvidløg, persille, mynte, tahin og sumak er grundsmagene. Mezze, mange små retter på én gang, er hjertet af måltidet.',
  Persisk:
    'Det persiske (iranske) køkken er fint og duftende: safran, granatæble, tørret lime, rosenvand og store mængder friske urter. Ris er en kunst, gerne med sprød bund (tahdig), og gryderetter (khoresh) er sødsure og langtidskogte.',
  Etiopisk:
    'Det etiopiske køkken spises med hænderne fra injera, et syrligt pandekagebrød af teffmel. Gryderetter (wot) med linser, kikærter eller kød krydres med berbere, en stærk krydderiblanding, og niter kibbeh, krydret smør.',
  Peruviansk:
    'Det peruvianske køkken blander inka-tradition med spansk, afrikansk, kinesisk og japansk mad. Kartofler (over 3000 sorter), majs, chili som ají amarillo og lime er typiske. Ceviche og lomo saltado er nationale klassikere.',
  Indonesisk:
    'Det indonesiske køkken spænder over tusindvis af øer. Ris, kokos, peanuts, chili, sød soja (ketjap manis), citrongræs og sambal går igen. Nasi goreng, saté og rendang kendes i hele verden.',
  Filippinsk:
    'Det filippinske køkken blander malajisk, kinesisk og spansk mad. Eddike, soja, hvidløg og laurbær er typiske, og surt er en elsket smag. Adobo regnes ofte for nationalretten.',
  Portugisisk:
    'Det portugisiske køkken bruger meget fisk, især klipfisk (bacalhau), som der siges at findes en opskrift på til hver dag i året. Olivenolie, hvidløg, løg, laurbær og ris går igen, og krydderier kom med søfarerne.',
  Polsk:
    'Det polske køkken er solid vintermad: kartofler, kål, rødbeder, svampe, rug og svinekød. Pierogi, bigos og supper som żurek er klassikere, og creme fraiche og dild bruges meget.',
  Georgisk:
    'Det georgiske køkken ligger mellem Europa og Asien. Valnødder, koriander, granatæble, bønner og ost er typiske, og krydderiblandingen khmeli suneli giver smag. Måltider er lange fester (supra) med vin.',
  Jamaicansk:
    'Det jamaicanske køkken blander afrikansk, indisk, britisk og spansk mad. Jerk er en marinade med scotch bonnet-chili og allehånde, grillet over træ. Ris og bønner, plantain og curry er hverdagsmad.',
  Brasiliansk:
    'Det brasilianske køkken blander portugisisk, afrikansk og indfødt mad. Ris og sorte bønner, maniok, kokos og palmeolie (dendê) er typisk, især i Bahia i nordøst, hvor moqueca kommer fra.',
  Malaysisk:
    'Det malaysiske køkken blander malajisk, kinesisk og indisk mad. Kokos, citrongræs, chili, rejepasta og tamarind går igen. Laksa og nasi lemak er elskede nationalretter.',
  Tysk:
    'Det tyske køkken er hjertelig mad med kartofler, kål, pølser, svinekød, rug og sennep. Hver region har sit: Flammkuchen i Alsace-området, spätzle i Schwaben og kartoffelpuffer over hele landet.',
  Svensk:
    'Det svenske køkken ligner det danske: kartofler, fisk, svinekød, dild og rug. Husmanskost som köttbullar med brun sovs, kartofler og tyttebær er klassisk hverdagsmad.',
  Østeuropæisk:
    'Det østeuropæiske køkken deles mellem lande som Ukraine, Polen og Rusland. Rødbeder, kål, kartofler, dild, syltede agurker og creme fraiche er typiske, og supper spises næsten hver dag.',
  Britisk:
    'Det britiske køkken er kendt for søndagssteg, pies, fish and chips og mange slags sovs. Lam, oksekød, kartofler og ærter er typiske. Indisk mad har sat stort præg, og tikka masala kaldes ofte en britisk nationalret.',
  Argentinsk:
    'Det argentinske køkken er kendt for oksekød grillet over trækul (asado) og chimichurri, en frisk sauce af persille, hvidløg, olie og eddike. Italienske indvandrere bragte pasta, gnocchi og milanesa med.',
  Balkan:
    'Balkan-køkkenet deles af lande som Bulgarien, Serbien og Nordmakedonien. Yoghurt, grillet kød, peberfrugt, ost, valnødder og dild er typiske, og kolde supper spises om sommeren.',
  Irsk:
    'Det irske køkken er enkel bondemad med kartofler, lam, kål, smør og mælk. Irish stew og colcannon er klassikere, og sodabrød hører til.',
  Norsk:
    'Det norske køkken bygger på fisk, lam, kartofler og kål. Meget blev tørret, saltet og røget til vinteren. Fårikål og klipfisk er klassikere.',
  Cubansk:
    'Det cubanske køkken blander spansk, afrikansk og caribisk mad. Svinekød marineret i mojo (bitter appelsin, hvidløg og oregano), ris og sorte bønner og plantain er typiske.',
  Albansk:
    'Det albanske køkken ligger mellem Grækenland, Italien og Tyrkiet. Ost, yoghurt, peberfrugt, tomat, spinat og olivenolie er typiske, og fyldte bagværker som byrek er hverdagsmad.',
  Srilankansk:
    'Det srilankanske køkken er kendt for stærke karryretter med kokos, kanel (Ceylon-kanel), karryblade, chili og ristede krydderier. Ris og karry er hverdagsmad, gerne med flere slags karry på én gang.',
  Sydafrikansk:
    'Det sydafrikanske køkken blander afrikansk, hollandsk, britisk, indisk og malajisk mad. Braai (grill), bobotie og bredie (gryderet) er klassikere, og karry og chutney bruges meget.',
  Vestafrikansk:
    'Det vestafrikanske køkken bruger ris, yams, maniok, jordnødder, tomat, løg, chili og palmeolie. Jollof-ris og jordnøddegryder findes i mange lande, og hvert land mener, deres udgave er den rigtige.',
  Senegalesisk:
    'Det senegalesiske køkken er Vestafrikas mest kendte. Ris, fisk fra Atlanterhavet, løg, citron, tomat og chili går igen. Thiéboudienne og yassa er nationalretter, og man spiser fra et stort fælles fad.',
  Nigeriansk:
    'Det nigerianske køkken er stærkt og mættende: jollof-ris, gryderetter med palmeolie, yams og maniok, og grillet suya. Chili, jordnødder, løg og tomat er grundsmagene.',
  Ghanesisk:
    'Det ghanesiske køkken bruger plantains, bønner, maniok, jordnødder, tomat og palmeolie. Red red, jollof og jordnøddesuppe er hverdagsmad, og meget spises med hænderne.',
  Egyptisk:
    'Det egyptiske køkken er billigt og mættende: favabønner, linser, ris, pasta, tahin, hvidløg og spidskommen. Ful medames og koshari er nationalretter, og gadekøkkenet er stort.',
  Tunesisk:
    'Det tunesiske køkken er det stærkeste i Nordafrika takket være harissa. Kikærter, couscous, tomat, peberfrugt, kapers, oliven og olivenolie går igen, og æg bages gerne direkte i saucen.',
  Kenyansk:
    'Det kenyanske køkken er enkelt: ugali (fast majsgrød), sukuma wiki (grønkål) og grillet kød, nyama choma. Langs kysten bruges kokos og krydderier fra handlen med Indien og Arabien.',
  Tanzaniansk:
    'Det tanzanianske køkken, især fra Zanzibar, er krydret med nelliker, kanel, kardemomme og kokos. Pilau, fiskekarry og ugali er hverdag, påvirket af Indien, Oman og swahilikysten.',
  Mozambikisk:
    'Det mozambikiske køkken blander afrikansk og portugisisk mad. Kokos, rejer, piri-piri-chili, lime og hvidløg er typiske, og kylling og skaldyr grilles over trækul.',
  Somalisk:
    'Det somaliske køkken ligger ved handelsruterne over Det Indiske Ocean og bruger krydderiblandingen xawaash med spidskommen, kardemomme og kanel. Ris, ged, lam og okse er almindeligt, og italiensk pasta kom med kolonitiden.',
  Pakistansk:
    'Det pakistanske køkken er kødrigt og kraftigt: karahi, biryani, nihari og grillet kebab. Ingefær, hvidløg, grøn chili, garam masala og yoghurt går igen, og naan bages i tandoor.',
  Nepalesisk:
    'Det nepalesiske køkken bygger på dal bhat, linsesuppe med ris, spist to gange dagligt med grøntsagskarry og achar. Momo-dumplings er populære, og påvirkningen kommer fra både Indien og Tibet.',
  Burmesisk:
    'Det burmesiske køkken ligger mellem Indien, Kina og Thailand. Karry, fiskesauce, rejepasta, kikærtemel, gurkemeje og friske salater er typiske, og mohinga og khao swè er morgenmad.',
  Cambodjansk:
    'Det cambodjanske (khmer) køkken bruger krydderipastaen kroeung med citrongræs, galanga og gurkemeje. Fisk fra Mekong og søen Tonlé Sap, kokos, ris og fermenteret fiskepasta er grundlaget.',
  Taiwanesisk:
    'Det taiwanesiske køkken er kinesisk med egne traditioner og et stort natmarkedskøkken. Soja, stjerneanis, risvin, sprøde skalotteløg og svinekød går igen, og lu rou fan og beef noodle soup er klassikere.',
  Afghansk:
    'Det afghanske køkken ligger mellem Persien, Indien og Centralasien. Ris (pulao), lam, yoghurt, kardemomme, rosiner og nødder er typiske, og dumplings som mantu og ashak er festmad.',
  Australsk:
    'Det australske køkken bygger på britisk arv med pies, lam og søndagssteg, blandet med italiensk, græsk og asiatisk indvandrermad. Grill (barbie), lam, oksekød, græskar og skaldyr er typiske.',
  'New Zealandsk':
    'Det newzealandske køkken blander maoriernes mad, som hāngī og boil-up med kumara (søde kartofler), med britisk tradition. Lam, skaldyr, græskar og kumara er grundlaget.',
  Hawaiiansk:
    'Det hawaiianske køkken blander polynesisk mad med japansk, kinesisk, filippinsk, portugisisk og amerikansk. Ris er til alt, og poke, loco moco og kalua-svin er klassikere.',
  Fijiansk:
    'Det fijianske køkken bruger kokos, rodfrugter som taro og søde kartofler, fisk og lime. Indiske indvandrere har gjort karry til hverdagsmad, og kokoda er nationalretten.',
  Samoansk:
    'Det samoanske køkken er polynesisk med kokos, taro, brødfrugt, fisk og svin bagt i jordovnen umu. Kinesisk inspireret sapasui og rå fisk i kokos (oka) hører til fester.',
  Østrigsk:
    'Det østrigske køkken er Habsburgrigets arv med påvirkning fra Ungarn, Bøhmen og Italien. Schnitzel, gulasch, tafelspitz og knödel er klassikere, og wienerkonditoriet med strudel og sachertorte er verdensberømt.',
  Schweizisk:
    'Det schweiziske køkken blander tysk, fransk og italiensk mad. Ost, kartofler, mælk og smør fra alperne er grundlaget, og fondue, raclette, rösti og Zürcher Geschnetzeltes er klassikere.',
  Hollandsk:
    'Det hollandske køkken er enkel og mættende hverdagsmad. Kartofler, kål, røget pølse, sild og ost som gouda er typiske, og stamppot er vinterens nationalret. Handelen med Indonesien satte også spor.',
  Belgisk:
    'Det belgiske køkken kombinerer fransk finesse med flamsk solid mad. Øl bruges i gryder, pommes frites er nationalstolthed, og moules frites, stoofvlees og vafler er klassikere.',
  Tjekkisk:
    'Det tjekkiske køkken er centraleuropæisk med svinekød, and, kål, kartofler og knödel (knedlíky) til næsten alt. Flødesaucer og gulasch er typiske, og pilsnerøl kommer herfra.',
  Guatemalansk:
    'Det guatemalanske køkken bygger på mayaernes majs, bønner, chili, tomater og græskarkerner, blandet med spansk mad. Ristede saucer (recados) som pepián og jocón er typiske, og tortillas er til alt.',
  Venezuelansk:
    'Det venezuelanske køkken bygger på majs, bønner, plantain og oksekød. Arepas spises til alle måltider, og pabellón criollo med ris, sorte bønner, revet oksekød og plantain er nationalretten.',
  Colombiansk:
    'Det colombianske køkken skifter fra kyst til bjerge. Majs, kartofler, plantain, bønner og avocado er grundlaget, og arepas, ajiaco og bandeja paisa er klassikere.',
  Chilensk:
    'Det chilenske køkken blander spansk og mapuche-mad. Majs, bønner, græskar, skaldyr fra den lange kyst og oksekød er typiske, og empanadas, pastel de choclo og cazuela er klassikere.',
  Ecuadoriansk:
    'Det ecuadorianske køkken spænder fra Andesbjergene til kysten. Kartofler, majs, plantain, ris, fisk og jordnødder er typiske, og ceviche, locro de papa og seco er klassikere.',
  Puertoricansk:
    'Det puertoricanske køkken (cocina criolla) blander taíno, spansk og afrikansk mad. Sofrito, adobo, ris med bønner, plantain og svinekød er typiske, og mofongo og pernil er klassikere.',
  Trinidadisk:
    'Det trinidadiske køkken blander afrikansk, indisk, kinesisk og kreolsk mad. Grønne krydderurter (green seasoning), karry, roti og scotch bonnet-chili er typiske, og pelau er hverdagsmad.',
  Dominikansk:
    'Det dominikanske køkken er kreolsk med spanske, afrikanske og taíno-rødder. Ris, bønner, plantain og kød i gryde er typiske, og la bandera og sancocho er nationalretterne.',
  Haitisk:
    'Det haitiske køkken er kreolsk med fransk og afrikansk arv. Epis (krydderurtemarinade), scotch bonnet-chili, ris med bønner og pikliz (stærk syltet kål) er typiske, og griot er festretten.',
  Usbekisk:
    'Det usbekiske køkken er Silkevejens mad. Lam, ris, gulerødder, spidskommen, nudler og brød (non) er grundlaget, og plov, lagman, samsa og shashlik er klassikere.',
  Armensk:
    'Det armenske køkken er et af verdens ældste. Lam, bulgur, yoghurt, abrikoser, krydderurter og lavash-brød er typiske, og tolma, khorovats (grillspyd) og harissa-grød er klassikere.',
  Aserbajdsjansk:
    'Det aserbajdsjanske køkken ligger mellem Persien, Tyrkiet og Kaukasus. Lam, safranris (plov), krydderurter, kastanjer og granatæble er typiske, og kebab grilles over trækul.',
  Israelsk:
    'Det israelske køkken blander jødisk mad fra hele verden med arabisk og middelhavsmad. Hummus, tahin, falafel, salater af tomat og agurk, aubergine og æg er typiske, og shakshuka og sabich er klassikere.',
  Palæstinensisk:
    "Det palæstinensiske køkken er levantinsk med olivenolie, sumak, za'atar, kylling, lam, ris og brød. Musakhan, maqluba og hummus er klassikere, og måltiderne deles fra store fade.",
  Jordansk:
    'Det jordanske køkken er beduin- og levantinsk mad. Lam, yoghurt, ris, bulgur og flade brød er typiske, og mansaf med lam i yoghurt er nationalretten, spist fra et fælles fad.',
  Syrisk:
    'Det syriske køkken er levantinsk med særlig stolthed i Aleppo og Damaskus. Bulgur, lam, granatæblesirup, pinjekerner, allehånde og mezze er typiske, og kibbeh findes i dusinvis af udgaver.',
  Irakisk:
    'Det irakiske køkken stammer fra Mesopotamien. Ris, lam, aubergine, tomat, tørret lime, dadler og baharat er typiske, og masgouf (grillet karpe), dolma og tepsi er klassikere.',
  Ukrainsk:
    'Det ukrainske køkken bygger på Europas kornkammer: hvede, rug, boghvede, rødbeder, kål, kartofler, svinekød og smetana. Borsjtj er nationalretten, og dumplings som varenyky laves i fællesskab.',
  Litauisk:
    'Det litauiske køkken er nordøsteuropæisk bondemad med kartofler, rug, rødbeder, svampe, dild og mælkeprodukter. Cepelinai og den lyserøde kolde suppe šaltibarščiai er nationalstolthed.',
  Lettisk:
    'Det lettiske køkken bygger på rug, byg, kartofler, kål, gråærter, svinekød og fisk fra Østersøen. Surkål og rugbrød er hverdagsmad, og meget syltes og røges til vinteren.',
  Estisk:
    'Det estiske køkken minder om det nordiske med rugbrød, kartofler, byg, sild, svinekød og kærnemælk. Mulgipuder og blodpølse er klassikere, og svampe og bær plukkes i skovene.',
  Yemenitisk:
    'Det yemenitiske køkken bruger krydderiblandingen hawaij (spidskommen, kardemomme, gurkemeje, peber) og den stærke grønne sauce zhug. Ris med lam eller kylling (mandi), bukkehorn og fladbrød er typiske.',
  Finsk:
    'Det finske køkken bygger på skov og søer: fisk som laks og sik, rug, kartofler, svampe, bær som tyttebær og blåbær samt mælkeprodukter. Lohikeitto, karelske piroger og karjalanpaisti er klassikere.',
  Islandsk:
    'Det islandske køkken er formet af kulde og hav: torsk, lam fra fjeldet, rug, kartofler og rodfrugter. Skyr, plokkfiskur og kjötsúpa er hverdagsmad, og fisk tørres og syrnes stadig.',
  Canadisk:
    'Det canadiske køkken blander fransk, britisk og oprindelige folks mad med indvandrernes. Ahornsirup, vildt, laks og svinekød er typiske, og Québec har givet verden poutine og tourtière.',
  Rumænsk:
    'Det rumænske køkken ligger mellem Balkan, Ungarn og Tyrkiet. Svinekød, kål, surkål, majsgrød (mămăligă), creme fraiche og dild er typiske, og sarmale og mici er nationalstolthed.',
  Bulgarsk:
    'Det bulgarske køkken bruger yoghurt, hvid fåreost (sirene), peberfrugt, tomat og svinekød. Gryder i lerkrukker som kavarma, shopskasalat og den kolde agurkesuppe tarator er klassikere.',
  Serbisk:
    'Det serbiske køkken er Balkans grillkøkken. Hakket kød grillet som ćevapi og pljeskavica, ajvar af ristet peberfrugt, kajmak (cremet frisk ost) og brød er typiske.',
  Kroatisk:
    'Det kroatiske køkken spænder fra middelhavsmad ved Dalmatiens kyst med fisk, olivenolie og vin til centraleuropæisk mad inde i landet. Pašticada, peka og trøffelpasta fra Istrien er klassikere.',
  Slovakisk:
    'Det slovakiske køkken er bjerg- og hyrdemad med kartofler, kål, fåreost (bryndza), svinekød og svampe. Bryndzové halušky er nationalretten, og supper som kapustnica spises til jul.',
  Singaporeansk:
    'Det singaporeanske køkken blander kinesisk, malajisk, indisk og peranakan mad og spises på hawker-markeder. Chicken rice, chilikrabbe, laksa og satay er klassikere.',
  Uruguayansk:
    'Det uruguayanske køkken er et kvægland med grill (asado) i centrum, påvirket af spanske og italienske indvandrere. Oksekød, chimichurri, empanadas, milanesa og chivito er typiske.',
}
