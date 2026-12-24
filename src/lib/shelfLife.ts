/**
 * Vejledende holdbarhed for råvarer: hvor de skal stå, hvor længe de holder, og om de kan fryses.
 * Tallene er almindelige husholdningsråd (køl ved højst 5 grader, frost ved -18 grader), ikke datomærkning.
 * Datoen på pakken og sanserne går altid forud.
 */
export type Place = 'køl' | 'skab' | 'stue'

export interface ShelfLife {
  /** Hvor varen opbevares, før den bliver åbnet eller tilberedt */
  place: Place
  /** Fx "1-2 dage" eller "2-3 uger" */
  keep: string
  /** Hvor længe den holder, når pakken er åbnet, hvis det er anderledes */
  opened?: string
  /** Måneder i fryseren. 0 = egner sig ikke til frost, -1 = ikke nødvendigt (holder sig tørt) */
  frost: number
  /** Kort råd om frost eller opbevaring */
  tip?: string
}

type Rule = [RegExp, ShelfLife]

/** Tørre, forarbejdede og frosne varer: dem giver vi ikke et råd om */
const SKIP = /tørre|tørret|stødt|pulver|flager|bouillon|fond\b|fond$|sauce|eddike|olie|sirup|chutney|cider|most\b|stivelse|frossen|frosne|frost|laurbær|enebær|ristede løg|kommenfrø|korianderfrø|fennikelfrø|bukkehornfrø|kardemommefrø|sennepsfrø|karrypasta|chilipasta|bønnepasta|krydderurter/

const RULES: Rule[] = [
  [/^kogte?\s|rester/, { place: 'køl', keep: '1-2 dage', frost: 3, tip: 'Køl madrester hurtigt ned og frys det, I ikke når.' }],
  [/syltet|syltede/, { place: 'skab', keep: 'til datoen', opened: '1-2 mdr. på køl', frost: 0 }],
  [/gulerod|gulerød|pastinak|persillerod|persillerød|selleri|rødbede|gule beder|knoldselleri|jordskok|rodfrugt|rodfrugter|søde kartofler|græskar/, { place: 'køl', keep: '2-3 uger', frost: 12, tip: 'Blancher 2-3 min inden frost.' }],
  // Fisk og skaldyr
  [/rejer|kammusling|muslinger|hummer|krabbe|blæksprutte|skaldyr/, { place: 'køl', keep: '1 dag', frost: 3, tip: 'Køb gerne frosne og tø dem op i køleskabet.' }],
  [/laks|makrel|sild|ørred|tunsteak|tunbøf|hellefisk/, { place: 'køl', keep: '1-2 dage', frost: 3, tip: 'Fed fisk harsker hurtigere på frost end mager fisk.' }],
  [/tun\b|makrel i tomat|ansjos|sardin/, { place: 'skab', keep: 'til datoen', opened: '2 dage på køl', frost: 0 }],
  [/torsk|sej|kuller|rødspætte|helleflynder|pighvar|kulmule|fisk|fiskefilet|rødfisk|skrubbe|tunge/, { place: 'køl', keep: '1-2 dage', frost: 6 }],
  // Kød
  [/^hakket (okse|svine|lam|kylling|kalkun|kalv|kød)|^hakket lammekød|kødfars|frikadelle|kødboller|kofta/, { place: 'køl', keep: '1-2 dage', frost: 3, tip: 'Frys det flat i en pose, så tør det hurtigt op.' }],
  [/kylling|kalkun|(^|\s)and\b|andebryst|andelår|andesteg|fjerkræ|perlehøne/, { place: 'køl', keep: '1-2 dage', frost: 9, tip: 'Tø altid fjerkræ op i køleskabet.' }],
  [/bacon|pancetta|skinke|pålæg|spegepølse|salami|chorizo|pølse|medister|hotdog/, { place: 'køl', keep: 'til datoen', opened: '4-5 dage', frost: 2 }],
  [/^lam\b|lamme/, { place: 'køl', keep: '2-3 dage', frost: 9 }],
  [/hjort|rådyr|vildt|vildsvin|fasan/, { place: 'køl', keep: '2-3 dage', frost: 12 }],
  [/okse|kalv|bøf|steak|entrecote|ribeye|højreb|tyndsteg|inderlår|culotte|roastbeef|osso|skank|tournedos|oksebryst|oksebov|oksestrimler/, { place: 'køl', keep: '3-4 dage', frost: 12 }],
  [/svin|flæsk|nakke|mørbrad|kotelet|ribben|spareribs|hamburgerryg|kæber|svinebov|svinestrimler|svinebryst/, { place: 'køl', keep: '2-3 dage', frost: 6 }],
  // Mejeri og æg
  [/^æg$|æg\b|æggeblomme/, { place: 'køl', keep: 'ca. 4 uger', frost: 6, tip: 'Kan kun fryses uden skal, pisket sammen.' }],
  [/creme fraiche|yoghurt|skyr|kvark|cremefraiche|ymer|tykmælk/, { place: 'køl', keep: 'til datoen', opened: '4-5 dage', frost: 0, tip: 'Skiller på frost. Kan dog bruges i bagværk.' }],
  [/fløde/, { place: 'køl', keep: 'til datoen', opened: '3-4 dage', frost: 3, tip: 'Bliver lidt kornet på frost, men fin til sauce og supper.' }],
  [/kokosmælk|kokoscreme/, { place: 'skab', keep: 'til datoen', opened: '3 dage på køl', frost: 3, tip: 'Frys resten i en isterningbakke.' }],
  [/mælk|kærnemælk/, { place: 'køl', keep: 'til datoen', opened: '3-5 dage', frost: 3, tip: 'Ryst den godt efter optøning.' }],
  [/smør|margarine/, { place: 'køl', keep: '2-3 mdr.', frost: 6 }],
  [/mozzarella|burrata/, { place: 'køl', keep: 'til datoen', opened: '1-2 dage', frost: 3, tip: 'Frossen mozzarella er bedst på pizza og i gratin.' }],
  [/feta|hytteost|ricotta|mascarpone|flødeost|halloumi/, { place: 'køl', keep: 'til datoen', opened: '3-5 dage', frost: 3, tip: 'Smuldrer efter frost, så brug den i varme retter.' }],
  [/(^|\s)\S*ost(\b|$)|parmesan|cheddar|gruy[eé]re|pecorino|gouda|emmentaler|manchego/, { place: 'køl', keep: '3-4 uger', frost: 3, tip: 'Revet ost kan fryses og drysses direkte fra frost.' }],
  [/tofu|tempeh/, { place: 'køl', keep: 'til datoen', opened: '3-4 dage i vand', frost: 3, tip: 'Bliver mere fast og svampet på frost, godt til stegning.' }],
  // Brød og kolonial
  [/brød|boller|tortilla|wraps|pita|naan|baguette|flute|burgerbolle|toast/, { place: 'stue', keep: '2-4 dage', frost: 3, tip: 'Frys det skåret, så kan I tage det, I skal bruge.' }],
  [/dåse|hakkede tomater|flåede tomater|tomatpuré|kikærter|kidneybønner|sorte bønner|hvide bønner|butterbeans/, { place: 'skab', keep: 'til datoen', opened: '3 dage på køl', frost: 3, tip: 'Hæld resten over i en lukket boks.' }],
  [/(^|\s)(\S*sukker|farin|flormelis|honning|sirup)$/, { place: 'skab', keep: 'flere år', frost: -1, tip: 'Holder næsten for evigt, når det står tørt og lukket.' }],
  [/(^|\s)(\S*mel|\S*gryn|rasp|panko|polenta|bagepulver)$/, { place: 'skab', keep: '6-12 mdr.', frost: -1, tip: 'Opbevar det tørt og lukket, så kommer der ikke mel-møl i.' }],
  [/(^|\s)(\S*ris|pasta|spaghetti|linguine|tagliatelle|penne|lasagneplader|orzo|\S*nudler|couscous|bulgur|quinoa|\S*linser|perlebyg|fusilli|makaroni|pappardelle|pastarør|pastaskruer|fuldkornspasta)$/, { place: 'skab', keep: 'over et år', frost: -1, tip: 'Kogt ris og pasta holder 1-2 dage i køleskabet og 3 mdr. i fryseren. Køl det hurtigt ned.' }],
  [/nødder|peanuts|mandler|cashew|valnød|hasselnød|pinjekerner|frø|kerner|sesam/, { place: 'skab', keep: '6 mdr.', frost: 12, tip: 'Nødder harsker. På frost holder de sig friske.' }],
  [/vin\b|hvidvin|rødvin/, { place: 'skab', keep: 'til datoen', opened: '4-5 dage', frost: 6, tip: 'Frys rester i isterninger til saucer.' }],
  [/gelé|marmelade/, { place: 'skab', keep: 'til datoen', opened: '1-2 mdr. på køl', frost: -1 }],
  [/kimchi|surkål/, { place: 'køl', keep: 'til datoen', opened: '2-3 mdr.', frost: 0, tip: 'Den bliver surere med tiden. Det er helt fint.' }],
  [/tortellini|ravioli/, { place: 'køl', keep: 'til datoen', opened: '2-3 dage', frost: 3 }],
  [/bladbede|mangold/, { place: 'køl', keep: '3-5 dage', frost: 12, tip: 'Blancher den 1 min inden frost.' }],
  [/gnocchi|frisk pasta/, { place: 'køl', keep: 'til datoen', opened: '2-3 dage', frost: 3 }],
  [/butterdej|filodej|tærtedej|pizzadej|kagedej|wienerdej/, { place: 'køl', keep: 'til datoen', frost: 3, tip: 'Tø dejen op i køleskabet, så den ikke bliver klistret.' }],
  [/mayonnaise|remoulade|aioli/, { place: 'køl', keep: 'til datoen', opened: '1-2 mdr.', frost: 0, tip: 'Skiller på frost.' }],
  [/sennep|ketchup/, { place: 'skab', keep: 'til datoen', opened: '3-6 mdr. på køl', frost: -1 }],
  [/oliven(?!olie)|kapers/, { place: 'skab', keep: 'til datoen', opened: '2-3 uger på køl i lagen', frost: 0, tip: 'Hold dem dækket af lage, så holder de længere.' }],
  [/svesker|rosiner|dadler|tørrede abrikoser/, { place: 'skab', keep: '6-12 mdr.', frost: -1 }],
  [/hummus|pesto|tzatziki|dip/, { place: 'køl', keep: 'til datoen', opened: '4-5 dage', frost: 3 }],
  // Frugt og grønt
  [/spinat(?!salat)/, { place: 'køl', keep: '3-5 dage', frost: 12, tip: 'Blancher den 1 min inden frost. Bagefter er den kun til varme retter.' }],
  [/salat|rucola|feldsalat|brøndkarse|skud|spirer/, { place: 'køl', keep: '3-5 dage', frost: 0, tip: 'Bladene bliver til grød på frost.' }],
  [/persille|koriander|basilikum|dild|mynte|purløg|estragon|kørvel|ramsløg|timian|rosmarin|salvie|oregano frisk/, { place: 'køl', keep: '4-7 dage', frost: 6, tip: 'Frys urterne hakket i lidt olie eller vand i isterninger.' }],
  [/tomat(?!pur)/, { place: 'stue', keep: '3-5 dage', frost: 6, tip: 'Tomater smager bedst uden for køleskabet. Frosne kan kun bruges i sauce.' }],
  [/agurk|radise/, { place: 'køl', keep: '5-7 dage', frost: 0, tip: 'De er mest vand og bliver bløde og vandige på frost.' }],
  [/peberfrugt|chili/, { place: 'køl', keep: '1-2 uger', frost: 6, tip: 'Frys i strimler til wok og gryderetter.' }],
  [/hvidløg/, { place: 'skab', keep: '1-3 mdr.', frost: 6 }],
  [/porre/, { place: 'køl', keep: '1-2 uger', frost: 6, tip: 'Frys porren i skiver, så er den klar til suppe og tærte.' }],
  [/forårsløg/, { place: 'køl', keep: '5-7 dage', frost: 3, tip: 'Stil dem i et glas vand i køleskabet, så holder de sig sprøde.' }],
  [/løg|skalotte/, { place: 'skab', keep: '1-2 mdr.', opened: '3-4 dage på køl', frost: 6, tip: 'Opbevar løg mørkt og luftigt, ikke sammen med kartofler. Hakkede løg kan fryses direkte.' }],
  [/kartoffelmos|pommes frites|kartoffelbåde/, { place: 'køl', keep: '2-3 dage', frost: 3 }],
  [/kartof/, { place: 'skab', keep: '2-4 uger, mørkt', frost: 0, tip: 'Rå kartofler tåler ikke frost. Kogte kan fryses i mos.' }],
  [/kål|grønkål|rosenkål|broccoli|blomkål/, { place: 'køl', keep: '4-7 dage', frost: 12, tip: 'Blancher 2-3 min inden frost. Hel hvidkål og rødkål holder 2-3 uger.' }],
  [/asparges|sukkerærter|bønner|haricots/, { place: 'køl', keep: '2-3 dage', frost: 8, tip: 'Blancher 1-2 min inden frost.' }],
  [/ærter|majs|edamame/, { place: 'køl', keep: '2-3 dage', frost: 12, tip: 'Køb dem gerne frosne.' }],
  [/squash|aubergine|fennikel/, { place: 'køl', keep: '5-7 dage', frost: 6, tip: 'Bliver blød på frost, så brug den i supper og gryder.' }],
  [/svampe|champignon|østershatte|kantarel/, { place: 'køl', keep: '3-5 dage', frost: 6, tip: 'Steg dem først, så kan de fryses.' }],
  [/ingefær|citrongræs|galangal/, { place: 'køl', keep: '2-3 uger', frost: 6, tip: 'Revet direkte fra frost.' }],
  [/avocado|avokado/, { place: 'stue', keep: '2-4 dage', opened: '1 dag', frost: 3, tip: 'Modne avocadoer holder et par dage mere i køleskabet.' }],
  [/banan/, { place: 'stue', keep: '4-6 dage', frost: 3, tip: 'Frys modne bananer skrællet til smoothie og bagværk.' }],
  [/citron|lime|appelsin|grapefrugt/, { place: 'køl', keep: '2-3 uger', frost: 3, tip: 'Saft og revet skal kan fryses.' }],
  [/mango|ananas|melon|granatæble|kiwi|blomme|fersken|nektarin|abrikos|vindrue/, { place: 'stue', keep: '3-7 dage', frost: 9, tip: 'Frys i tern til smoothie og desserter.' }],
  [/æble|pære/, { place: 'køl', keep: '3-6 uger', frost: 12, tip: 'Frys dem som kompot eller i både.' }],
  [/bær|jordbær|blåbær|hindbær|brombær|solbær|kirsebær|rabarber/, { place: 'køl', keep: '2-3 dage', frost: 12, tip: 'Frys dem enkeltvis på en bakke, så klumper de ikke.' }],
]

/** Holdbarhed for en ingrediens ud fra navnet, eller undefined hvis vi ikke har et råd */
/** Krydderier, olie, saucer og andet, der holder sig længe og derfor ikke har egne tal */
export const keepsLong = (name: string) => SKIP.test(name.toLowerCase().trim()) || /salt|peber|krydderi|kanel|muskat|nellike|safran|vanilje|karry|masala|paprika|gurkemeje|spidskommen|oregano|laurbær|tahin|miso|peanutbutter|sriracha|sambal|tomatpur|passata|majsstivelse|gær\b|soja|mirin|allehånde|kardemomme|stjerneanis|sumak|ras el hanout|ketjap|kecap|nori|kakao|rispapir|tacoskaller|tostadas|ghee|brandy|rom\b|vermouth|øl\b|cola|vand\b|isterninger|bouquet|krydderpasta|chipotle|pandan|salamblade|balsamico/.test(name.toLowerCase())

export function shelfLife(name: string): ShelfLife | undefined {
  const n = name.toLowerCase().trim()
  if (SKIP.test(n)) return undefined
  for (const [re, s] of RULES) if (re.test(n)) return s
  return undefined
}

export const placeLabel: Record<Place, string> = { køl: 'Køleskab', skab: 'Skab', stue: 'Køkkenbord' }
