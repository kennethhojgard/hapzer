/**
 * Alternativer til råvarer, der kan være svære at finde i et almindeligt dansk supermarked.
 * Opskriften står stadig med den autentiske råvare; alternativet vises under den i ingredienslisten.
 * Første regel, der passer, vinder, så specifikke ord står før brede.
 */
type Kind = 'asia' | 'hard'

/** asia = fås i asiatiske butikker som Pandasia; hard = svær at finde; ingen = almindelig udskæring, der kan byttes */
const SUBSTITUTES: [RegExp, string, Kind?][] = [
  // Asiatisk
  [/kecap manis|ketjap manis/, 'sojasauce med lidt brun farin (2 dele soja, 1 del farin)', 'asia'],
  [/laksapasta/, 'rød karrypasta med et skvæt fiskesauce', 'asia'],
  [/indonesisk (gul|hvid|rød) krydderpasta/, 'thailandsk karrypasta i samme farve', 'asia'],
  [/chili-bønnepasta|doubanjiang/, 'gochujang eller sambal oelek med lidt sojasauce', 'asia'],
  [/tikka karry ?pasta/, 'garam masala, tomatpuré og lidt chili', 'asia'],
  [/tamarind/, 'limesaft med lidt brun farin', 'asia'],
  [/kaffir ?lime/, 'revet limeskal', 'asia'],
  [/citrongræs/, 'revet citronskal', 'asia'],
  [/pandan/, 'et par dråber vanilje (smagen bliver lidt anderledes)', 'asia'],
  [/karryblade/, 'udelad dem, eller brug 1 laurbærblad', 'asia'],
  [/thai-?basilikum/, 'almindelig basilikum og et par mynteblade', 'asia'],
  [/gochugaru/, 'chiliflager', 'asia'],
  [/gochujang/, 'sriracha med lidt miso og honning', 'asia'],
  [/galanga/, 'ingefær med lidt citronskal', 'asia'],
  [/^sake$/, 'tør sherry eller tør hvidvin', 'asia'],
  [/sød sojasauce/, 'sojasauce med lidt brun farin (2 dele soja, 1 del farin)', 'asia'],
  [/panang karrypasta/, 'rød karrypasta med 1 spsk jordnøddesmør', 'asia'],
  [/sort riseddike/, 'balsamico', 'asia'],
  [/sichuanpeber/, 'sort peber og lidt revet citronskal', 'asia'],
  [/shaoxing/, 'tør sherry', 'asia'],
  [/^mirin$/, 'tør hvidvin med 1 tsk sukker pr. spsk', 'asia'],
  [/dashi/, 'fiskebouillon', 'asia'],
  [/bonitoflager/, 'et skvæt fiskesauce', 'asia'],
  [/shiitake/, 'brune champignoner', 'asia'],
  [/enoki/, 'champignoner i tynde skiver', 'asia'],
  [/karl johan/, 'andre tørrede svampe', 'asia'],
  [/japansk mayonnaise|kewpie/, 'mayonnaise med lidt riseddike og sukker', 'asia'],
  [/panko/, 'rasp', 'asia'],
  [/soba ?nudler/, 'fuldkornsspaghetti', 'asia'],
  [/udon|tykke hvedenudler/, 'ægnudler', 'asia'],
  [/glasnudler/, 'tynde risnudler', 'asia'],
  [/sushiris/, 'grødris', 'asia'],
  [/edamame/, 'frosne ærter', 'asia'],
  [/palmesukker/, 'brun farin', 'asia'],
  [/kinesisk 5-spice|5-krydderi|femkrydderi/, 'kanel, stjerneanis og fennikelfrø', 'asia'],
  // Mexicansk
  [/chipotle/, 'røget paprika og lidt chili', 'hard'],
  [/poblano/, 'grøn peberfrugt og en jalapeño', 'hard'],
  [/^tomatillos$/, 'grønne tomater med et skvæt limesaft', 'hard'],
  [/chili, serrano/, 'jalapeño', 'hard'],
  [/piri piri/, 'cayennepeber', 'hard'],
  // Mellemøsten, Nordafrika og Indien
  [/sumak/, 'revet citronskal', 'hard'],
  [/za'atar/, 'tørret timian, sesamfrø og revet citronskal', 'hard'],
  [/berbere/, 'paprika, cayennepeber, spidskommen og kardemomme', 'hard'],
  [/ras el hanout/, 'spidskommen, koriander, kanel og ingefær', 'hard'],
  [/granatæblesirup/, 'balsamico med lidt honning', 'hard'],
  [/bukkehorn/, 'udelad det, eller brug lidt sennepsfrø', 'hard'],
  [/kikærtemel/, 'hvedemel (så er retten ikke glutenfri)', 'hard'],
  [/^ghee$/, 'smør', 'hard'],
  [/safran/, 'en knivspids gurkemeje (giver farven, ikke smagen)', 'hard'],
  [/vaniljestang/, '1 tsk vaniljesukker', 'hard'],
  // Europæisk
  [/khmeli suneli/, 'tørret koriander, bukkehorn, merian og dild', 'hard'],
  [/klipfisk/, 'letsaltet torsk, som ikke skal udvandes', 'hard'],
  [/guanciale/, 'pancetta eller bacon i tern', 'hard'],
  [/ditalini/, 'små makaroni', 'hard'],
  [/pul biber/, 'chiliflager', 'hard'],
  [/engelske pølser/, 'grove svinepølser', 'hard'],
  [/hjertemuslinger/, 'blåmuslinger', 'hard'],
  [/borlottibønner/, 'kidneybønner', 'hard'],
  [/ancho/, 'røget paprika og en tørret chili', 'hard'],
  [/cajunkrydderi/, 'paprika, cayennepeber, hvidløgspulver og timian', 'hard'],
  [/estragoneddike/, 'hvidvinseddike med lidt estragon', 'hard'],
  [/merguez/, 'krydrede lammepølser eller chorizo', 'hard'],
  [/plantain/, 'grønne bananer eller søde kartofler', 'hard'],
  [/habanero/, 'rød chili', 'hard'],
  [/fortkogt majsmel/, 'majsmel til polenta (dejen bliver lidt mere skør)', 'hard'],
  [/achiote/, 'paprika', 'hard'],
  [/ajvar/, 'grillet peberfrugt fra glas blendet med hvidløg og olie', 'hard'],
  [/okra/, 'grønne bønner', 'hard'],
  [/palmeolie/, 'rapsolie med 1 tsk paprika', 'hard'],
  [/favabønner/, 'brune bønner eller kikærter', 'hard'],
  [/sortøjede bønner/, 'kidneybønner', 'hard'],
  [/limeblade/, 'revet limeskal', 'asia'],
  [/boerewors/, 'grove grillpølser', 'hard'],
  [/brøndkarse/, 'spinat eller rucola', 'hard'],
  [/burrata/, 'frisk mozzarella', 'hard'],
  [/harissa/, 'chilipasta eller sambal oelek med lidt spidskommen', 'hard'],
  [/pecorino/, 'parmesan', 'hard'],
  [/estragon/, 'tørret estragon (1 tsk) eller kørvel', 'hard'],
  [/majstortilla/, 'små hvedetortillas', 'hard'],
  [/manchego/, 'pecorino eller lagret gouda', 'hard'],
  [/serranoskinke/, 'parmaskinke', 'hard'],
  [/pancetta/, 'bacon i tern', 'hard'],
  [/gruy[eè]re/, 'lagret emmentaler', 'hard'],
  [/^kvark$/, 'skyr', 'hard'],
  [/marsala/, 'portvin eller sød sherry', 'hard'],
  [/vermouth/, 'tør hvidvin', 'hard'],
  [/kalvefond/, 'oksefond', 'hard'],
  [/vildtfond/, 'oksefond', 'hard'],
  [/ramsløg/, 'hvidløg og lidt purløg', 'hard'],
  [/brændenælder/, 'spinat', 'hard'],
  [/bladbede/, 'spinat', 'hard'],
  // Kød og fisk, som ikke altid ligger i køledisken
  [/kalveskank/, 'okseskank eller oksebov', 'hard'],
  [/svinekæber/, 'svinebov i tern', 'hard'],
  [/lammekrone/, 'lammekoteletter', 'hard'],
  [/rådyrkølle/, 'lammekølle', 'hard'],
  [/hjortefilet|rådyrfilet/, 'oksemørbrad', 'hard'],
  [/jomfruhummer/, 'tigerrejer', 'hard'],
  [/pighvar|helleflynder/, 'torsk eller anden fast, hvid fisk', 'hard'],
  [/hornfisk/, 'makrel', 'hard'],
  [/kammuslinger/, 'store rejer', 'hard'],
  // Almindelige udskæringer, der kan byttes, hvis butikken ikke har dem
  [/kyllingeoverlår|kyllingelår uden ben/, 'kyllingebryst (steg det lidt kortere)'],
  [/kyllingelår/, 'kyllingeoverlår eller kyllingebryst'],
  [/kyllingebryst|kyllingeinderfilet/, 'kyllingeoverlår uden ben'],
  [/hel kylling/, 'kyllingelår (steg dem ca. 45 min)'],
  [/(^|\s)hel and|^and$/, 'andebryst eller andelår'],
  [/andelår/, 'andebryst'],
  [/andebryst/, 'andelår (steg dem længere)'],
  [/kalkunbryst/, 'kyllingebryst'],
  [/lammeskulder/, 'lammekølle'],
  [/lammekølle/, 'lammeskulder'],
  [/lammeskank/, 'lammeskulder i store stykker'],
  [/lammeculotte|lammefilet/, 'lammekoteletter'],
  [/oksebov/, 'oksebryst eller tykkam'],
  [/oksebryst/, 'oksebov'],
  [/flankesteg|flanksteak/, 'inderlår eller culotte'],
  [/entrecote|ribeye/, 'culotte eller tyndsteg'],
  [/oksemørbrad/, 'culotte eller inderlår'],
  [/tyndsteg/, 'inderlår eller culotte'],
  [/svinenakke|nakkesteg|nakkekotelet/, 'svinebov eller svinekam'],
  [/svinebov/, 'svinenakke'],
  [/svinemørbrad/, 'svinekam uden svær'],
  [/kalvefilet|kalveschnitzel|kalveinderlår/, 'svinekam i tynde skiver eller kalkunbryst'],
  [/torskeryg|torskefilet|^torsk$/, 'sej eller kulmule'],
  [/(^|\s)sej(\s|$)|kulmule/, 'torsk'],
  [/rødspætte/, 'andre flade fisk eller torsk'],
  [/laksefilet|ferske laksefileter/, 'ørred'],
  [/tunsteak|tunbøffer/, 'laks'],
]

/** Alternativer der kun gælder i bestemte retter (fx tilbehør): [rettens titel, råvare, alternativ] */
const DISH_ALTS: [RegExp, RegExp, string][] = [
  [/^chili (con|sin) carne/i, /^ris$/, 'tortillachips (nachos)'],
]

/** Alternativ til en svær råvare, eller undefined. Linjer med "eller" har allerede et alternativ.
 *  dish: rettens titel, så alternativer der kun passer til én ret (DISH_ALTS) også kommer med */
export function substituteFor(name: string, dish?: string): string | undefined {
  const n = name.toLowerCase().trim()
  if (/\beller\b/.test(n)) return undefined
  if (dish) {
    const hit = DISH_ALTS.find(([d, re]) => d.test(dish) && re.test(n))
    if (hit) return hit[2]
  }
  return SUBSTITUTES.find(([re]) => re.test(n))?.[1]
}

/** Råvarer, der kan være svære at finde i et almindeligt supermarked, med alternativ (til indkøbslisten) */
export function hardToFind(name: string): { alt: string; asia: boolean } | undefined {
  const n = name.toLowerCase().trim()
  if (/\beller\b/.test(n)) return undefined
  const hit = SUBSTITUTES.find(([re]) => re.test(n))
  return hit?.[2] ? { alt: hit[1], asia: hit[2] === 'asia' } : undefined
}

/** Søgelink hos Pandasia (asiatisk webshop). Brugeren trykker selv; vi henter intet fra siden */
export const pandasiaSearch = (name: string) =>
  `https://pandasia.dk/?s=${encodeURIComponent(name.split(',')[0].trim())}&post_type=product`
