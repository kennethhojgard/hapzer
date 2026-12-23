import type { Recipe } from '../types'
import { proteinOf } from './planner'

/**
 * Ikoner til ingredienser. Husstandens egne tegnede ikoner ligger i public/ingredients/<slug>.webp
 * (160 px). Har en ingrediens ikke sit eget ikon endnu, bruges en emoji, der ligner varen,
 * ellers en neutral kurv, hellere end en forkert grøntsag.
 * Nyt ikon: læg filen i public/ingredients og tilføj en linje i drawn herunder.
 */

/** [slug, ord i ingrediensnavnet]. De mest specifikke først */
const drawn: [string, string[]][] = [
  ['revet-mozzarella', ['revet mozzarella', 'pizzaost', 'revet ost']],
  ['mozzarella', ['mozzarella']],
  ['hytteost', ['hytteost', 'cottage cheese']],
  ['ricotta', ['ricotta', 'burrata']],
  ['toerrede-tomater', ['tørrede tomater', 'soltørrede']],
  ['pommes-frites', ['pommes frites', 'pommes', 'fritter']],
  ['hummus', ['hummus']],
  ['falafel', ['falafel', 'falafler']],
  ['cherrytomater', ['cherrytomat', 'snacktomat', 'cocktailtomat']],
  ['soede-kartofler', ['sød kartoffel', 'søde kartofler', 'sødkartof', 'batat']],
  ['bacon-i-tern', ['bacon', 'pancetta', 'flæsketern']],
  ['daasetun', ['tun']],
  ['frisk-koriander', ['koriander']],
  ['bouillonterning', ['bouillonterning', 'terning hønse', 'terning grønt', 'terning okse', 'terning fisk', 'terninger grønt', 'terning boullion', 'terning bouillon', ', terning', 'buljongterning']],
  ['hoensefond', ['hønsefond', 'kyllingefond', 'hønsebouillon', 'kyllingebouillon', 'fond', 'bouillon']],
  ['kyllingelever', ['kyllingelever', 'hønselever']],
  ['kalkunbryst', ['kalkun']],
  ['kyllingebryst', ['kyllingebryst', 'kyllingefilet', 'kyllingeinderfilet', 'kyllingeinderfileter']],
  ['kyllingelaar', ['kyllingelår', 'kyllingeoverlår', 'kyllingeunderlår', 'kyllingevinge', 'kyllingeklub']],
  ['hel-kylling', ['kylling', 'høne']],
  ['torskerogn', ['torskerogn']],
  ['stenbiderrogn', ['stenbider', 'lumpfish', 'rogn']],
  ['roedspaette', ['rødspætte']],
  ['hornfisk', ['hornfisk']],
  ['torsk', ['torsk']],
  ['hvid-fisk', [' sej', 'kuller', 'kulmule', 'fiskefars', 'hvid fisk', 'pangasius', 'fiskefilet', ' fisk']],
  ['muslinger', ['musling']],
  ['jomfruhummer', ['jomfruhummer', 'havkat-hummer']],
  ['rejer', ['reje', 'scampi']],
  ['frikadeller', ['frikadelle', 'kødbolle']],
  ['hakket-svinekoed', ['hakket svin', 'hakket gris', 'svinefars']],
  ['hakket-oksekoed', ['hakket okse', 'hakket kalv', 'hakket svin', 'hakket gris', 'hakket lam', 'hakket kød', 'oksefars', 'svinefars']],
  ['lammekoed', ['lamme', ' lam ', ' lam,']],
  ['steak', ['steak', 'entrecote', 'roastbeef', 'flankesteg', 'oksemørbrad', 'oksekødsfilet', 'oksefilet', 'ribeye', 'tournedos', 'culotte']],
  ['oksekoed', ['okse', 'tyndsteg', 'inderlår', 'entrecote', 'roastbeef', 'flanksteak', 'bøf', 'kalveskank', 'kalvekød', 'kalvefilet']],
  ['flaeskesteg', ['flæskesteg', 'svinekam', 'nakkesteg', 'ribbensteg', 'porchetta', 'svinesteg', 'kamsteg']],
  ['svinemoerbrad', ['mørbrad']],
  ['svinekoed', ['svine', 'mørbrad', 'kotelet', 'nakkekotelet', 'nakkesteg', 'hamburgerryg', 'flæskesteg', 'stegeflæsk', 'pulled pork', 'ribbensteg']],
  ['salami', ['salami', 'pepperoni', 'spegepølse']],
  ['chorizo', ['chorizo']],
  ['medister', ['medister']],
  ['poelser', ['pølse']],
  ['hel-and', [' and ', 'andebryst', 'andelår', 'hel and', 'andesteg']],
  ['sorte-boenner', ['sorte bønner']],
  ['rosenkaal', ['rosenkål']],
  ['porre', ['porre']],
  ['savojkaal', ['savojkål', 'savoykål']],
  ['braendenaelder', ['brændenæld', 'nælde']],
  ['spidskaal', ['spidskål']],
  ['hvidkaal', ['hvidkål', 'spidskål', 'savojkål', 'savoykål', 'kinakål', 'coleslaw']],
  ['broccoli', ['broccoli', 'brocoli']],
  ['aubergine', ['aubergine']],
  ['skalotteloeg', ['skalotte']],
  ['roedloeg', ['rødløg']],
  ['hvidloeg', ['hvidløg']],
  ['loeg', ['løg']],
  ['nudler', ['nudl', 'ramen', 'udon', 'soba']],
  ['kikaerter', ['kikært']],
  ['edamame', ['edamame']],
  ['groenne-boenner', ['grønne bønner', 'haricots verts', 'snittebønner']],
  ['kidneyboenner', ['kidney']],
  ['hvide-boenner', ['hvide bønner', 'cannellini', 'butterbønner', 'smørbønner', 'borlotti']],
  ['boenner', ['bønne']],
  ['linser', ['linse']],
  ['kantareller', ['kantarel']],
  ['svampe', ['svamp', 'champignon', 'kantarel', 'portobello', 'shiitake', 'karl johan']],
  ['asparges', ['asparges']],
  ['spinat', ['spinat']],
  ['roedbeder', ['rødbede']],
  ['pastinak', ['pastinak']],
  ['knoldselleri', ['knoldselleri', 'selleriknold']],
  ['persillerod', ['persillerod', 'persillerødder']],
  ['jordskok', ['jordskok']],
  ['rodfrugter', ['pastinak', 'knoldselleri', 'persillerod', 'persillerødder', 'rodfrugt', 'jordskok']],
  ['appelsin', ['appelsin', 'mandarin', 'klementin']],
  ['citrongraes', ['citrongræs']],
  ['citron', ['citron']],
  ['cheddar', ['cheddar']],
  ['gruyere', ['gruy']],
  ['gedeost', ['gedeost', 'chèvre', 'chevre']],
  ['smoereost', ['smøreost', 'flødeost', 'philadelphia']],
  ['ost', [' ost', 'ost ', 'ost,', 'oste', 'cheddar', 'gouda', 'emmentaler', 'gruy']],
  ['roedkaal', ['rødkål']],
  ['rugbroed', ['rugbrød']],
  ['guleroedder', ['gulerod', 'gulerødder']],
  ['kartofler', ['kartof']],
  ['syltet-ingefaer', ['syltet ingefær', 'syltede ingefær', 'gari']],
  ['syltede-agurker', ['syltede agurker', 'syltet agurk', 'cornichon', 'pickles', 'syltede', 'syltet']],
  ['agurk', ['agurk']],
  ['avokado', ['avocado', 'avokado', 'guacamole']],
  ['feta', ['feta', 'salatost']],
  ['parmesan', ['parmesan', 'grana padano', 'pecorino']],
  ['floede', ['fløde']],
  ['gnocchi', ['gnocchi']],
  ['laks', ['laks']],
  ['limeblade', ['limeblad', 'kaffir']],
  ['lime', ['lime']],
  ['paprika', ['peberfrugt', 'paprika']],
  ['spaghetti', ['spaghetti', 'linguine', 'tagliatelle', 'fettuccine', 'pappardelle']],
  ['tortellini', ['tortellini', 'ravioli']],
  ['lasagneplader', ['lasagneplade']],
  ['pasta', ['pasta', 'spaghetti', 'penne', 'fusilli', 'tagliatelle', 'makaroni', 'tortellini', 'lasagneplader', 'orzo', 'rigatoni', 'farfalle', 'linguine']],
  ['ris', ['ris'], ],
  ['salat', ['salat', 'rucola', 'hjertesalat', 'iceberg', 'romaine']],
  ['brun-farin', ['brun farin', 'farin', 'palmesukker', 'rørsukker', 'muscovado', 'kokossukker']],
  ['sukker', ['sukker', 'flormelis', 'puddersukker', 'farin']],
  ['svesker', ['svesker']],
  ['tomat', ['tomat']],
  ['tacoskaller', ['tacoskal']],
  ['nachos', ['tortillachips', 'nachos', 'majschips']],
  ['tortillas', ['tortilla', 'wraps']],
  ['sild', ['sild']],
  ['makrel', ['makrel', 'ansjos']],
  ['skinke', ['skinke', 'serrano', 'prosciutto']],
  ['tofu', ['tofu']],
  ['hokkaido', ['hokkaido', 'græskar ', 'græskar,']],
  ['graeskar', ['butternut', 'græskar ', 'græskar,', 'hokkaido']],
  ['squash', ['squash', 'courgette', 'zucchini']],
  ['blomkaal', ['blomkål', 'romanesco']],
  ['groenkaal', ['grønkål', 'sortkål', 'cavolo nero']],
  ['radiser', ['radise', 'ræddike', 'daikon']],
  ['peberrod', ['peberrod']],
  ['selleri', ['bladselleri', 'selleristilk', 'selleri']],
  ['fennikel', ['fennikel']],
  ['boennespirer', ['bønnespire']],
  ['sneaerter', ['sneært', 'sukkerært']],
  ['aerter', ['ærter', 'ært ', 'ært,', 'edamame']],
  ['majs', ['majs']],
  ['korn', ['bulgur', 'couscous', 'perlebyg', 'quinoa', 'byggryn', 'freekeh', 'hirse', 'perlespelt', 'havregryn']],
  ['butterdej', ['butterdej']],
  ['pizzadej', ['pizzadej', 'brøddej']],
  ['filodej', ['filodej', 'yufka']],
  ['taertedej', ['tærtedej', 'mørdej', 'dej ', 'dej,']],
  ['nori', ['nori', 'wakame', 'kombu', 'tangplade', ' tang ', ' tang,']],
  ['granataeble', ['granatæble']],
  ['mango', ['mango']],
  ['jordbaer', ['jordbær']],
  ['blaabaer', ['blåbær']],
  ['hindbaer', ['hindbær']],
  ['baer', ['jordbær', 'tyttebær', 'blåbær', 'hindbær', 'brombær', 'solbær', 'ribs', ' bær']],
  ['abrikoser', ['abrikos']],
  ['rosiner', ['rosin', 'dadler', 'tørret frugt', 'tranebær, tørrede']],
  ['blandede-groentsager', ['blandede grøntsager', 'frosne grøntsager', 'wokgrøntsager', 'grøntsagsblanding', ' grøntsager', ' grønsager']],
  ['bladbede', ['bladbede', 'mangold']],
  ['rabarber', ['rabarber']],
  ['chokolade', ['chokolade', 'kakao']],
  ['paere', ['pære']],
  ['aeble', ['æble']],
  ['aeg', ['æg']],
  // Smagsgivere, krydderier og basisvarer. Står efter hovedvarerne, så "tun i olie" stadig er tun
  ['asiatiske-saucer', ['østerssauce']],
  ['mirin', ['mirin']],
  ['fiskesauce', ['fiskesauce', 'fish sauce']],
  ['hoisin', ['hoisin']],
  ['worcestershire', ['worcestershire']],
  ['chilisauce', ['sriracha', 'sambal', 'chilisauce', 'sweet chili']],
  ['pesto', ['pesto']],
  ['salsa', ['salsa']],
  ['ketchup', ['ketchup', 'bbq', 'barbecue']],
  ['kapers', ['kapers', 'kaperbær']],
  ['karrypasta', ['karrypasta', 'currypasta', 'curry paste', 'karry pasta', 'krydderpasta']],
  ['tamarind', ['tamarind']],
  ['misopasta', ['miso', 'bønnepasta', 'chilipasta', 'gochujang', 'doubanjiang', 'karrypasta', 'currypasta', 'curry paste', 'krydderpasta', 'karry pasta']],
  ['soja', ['soja', 'soya', 'kecap', 'shoyu', 'tamari', 'ketjap']],
  ['balsamico', ['balsamico', 'balsamic']],
  ['eddike', ['eddike']],
  ['remoulade', ['remoulade']],
  ['bearnaise', ['bearnaise', 'béarnaise']],
  ['mayonnaise', ['mayonnaise', 'mayo', 'aioli']],
  ['sennep', ['sennep', 'dijon']],
  ['daasetomater', ['hakkede tomater', 'flåede', 'passata', 'tomatpuré', 'tomatpure', 'tomatsauce', 'dåsetomat', 'tomater, dåse']],
  ['tahin', ['tahin', 'sesampasta']],
  ['sesamolie', ['sesamolie']],
  ['sesamfroe', ['sesam']],
  ['kokosolie', ['kokosolie', 'kokosfedt']],
  ['kokosmaelk', ['kokos']],
  ['peanutbutter', ['peanutbutter', 'peanut butter', 'jordnøddesmør']],
  ['mandler', ['mandel', 'mandler']],
  ['peanuts', ['peanut', 'jordnød']],
  ['hasselnoedder', ['hasselnød']],
  ['valnoedder', ['valnød', 'pekan']],
  ['pinjekerner', ['pinjekerne']],
  ['noedder', ['nødder', 'nødde', 'mandel', 'mandler', 'hasselnød', 'valnød', 'cashew', 'pistacie', 'jordnød', 'peanut', 'pekan', 'pinjekerne', 'græskarkerne', 'solsikkekerne']],
  ['chiliflager', ['chiliflager', 'chilipulver', 'chili flakes', 'chiliflakes', 'knust chili', 'gochugaru']],
  ['jalapeno', ['jalapeñ', 'jalapen']],
  ['chili', ['chili', 'jalapeño', 'jalapeno', 'sambal', 'habanero', 'peperoncino', 'gochugaru']],
  ['ingefaer', ['ingefær']],
  ['salt', ['salt']],
  ['peber', ['peber ', 'peber,', 'peberkorn', 'peber)']],
  ['gaer', ['gær']],
  ['bagepulver', ['bagepulver', 'natron', 'hjortetaksalt']],
  ['korianderfroe', ['korianderfrø', 'stødt koriander', 'koriander, stødt']],
  ['spidskommen', ['spidskommen', 'kommen']],
  ['gurkemeje', ['gurkemeje']],
  ['kanel', ['kanel']],
  ['karry', ['karry', 'curry', 'garam masala', 'tandoori']],
  ['cayennepeber', ['cayenne']],
  ['paprikapulver', ['røget paprika', 'sød paprika', 'paprikapulver', 'paprika, sød', 'paprika, røget', 'edelsüß', 'stødt paprika', 'paprika, stødt']],
  ['hvidloegspulver', ['hvidløgspulver', 'hvidløgsgranulat', 'løgpulver']],
  ['allehaande', ['allehånde']],
  ['muskat', ['muskat', 'macis']],
  ['nelliker', ['nellike']],
  ['kardemomme', ['kardemomme']],
  ['safran', ['safran']],
  ['vanilje', ['vanilje']],
  ['fennikelfroe', ['fennikelfrø']],
  ['stjerneanis', ['stjerneanis']],
  ['hele-froe', ['bukkehorn', 'sennepsfrø', 'blandede frø']],
  ['krydderier', ['krydderi', 'spidskommen', 'gurkemeje', 'karry', 'garam masala', 'kanel', 'muskat', 'paprika', 'stødt', 'frø', 'sumak', 'ras el hanout', 'allehånde', 'nellike', 'kardemomme', 'safran', 'stjerneanis', 'berbere', 'cayenne', 'bukkehorn', 'pulver', "za'atar", 'tandoori', 'vanilje']],
  ['honning', ['honning', 'sirup']],
  ['hvidvin', ['hvidvin']],
  ['roedvin', ['rødvin']],
  ['vin', [ 'portvin', 'sherry', 'madeira', 'marsala', 'cognac', 'brandy', 'calvados', ' vin ', ' vin,', 'risvin', 'shaoxing']],
  ['creme-fraiche', ['creme fraiche', 'crème fraîche', 'cremefraiche', 'creme fraîche', 'smetana', 'sour cream']],
  ['yoghurt', ['yoghurt', 'skyr', 'creme fraiche', 'crème fraîche', 'cremefraiche', 'ymer', 'tykmælk', 'kvark']],
  ['maelk', ['mælk']],
  ['smoer', ['smør', 'margarine', 'ghee']],
  ['oliven', ['oliven']],
  ['rapsolie', ['vegetabilsk olie', 'rapsolie', 'neutral olie', 'solsikkeolie', 'majsolie', 'fritureolie', ' olie ', ' olie,']],
  ['olivenolie', ['olie', 'oliven']],
  ['majsstivelse', ['majsstivelse', 'majsena', 'maizena', 'majsmel']],
  ['mel', [' mel ', ' mel,', 'hvedemel', 'rugmel', 'speltmel', 'majsmel', 'kartoffelmel', 'rismel', 'fuldkornsmel', 'grahamsmel', 'durummel', 'boghvedemel', 'havremel', 'tipo 00', 'majsstivelse', 'majsena', 'kikærtemel']],
  ['purloeg', ['purløg']],
  ['foraarsloeg', ['forårsløg']],
  ['ramsloeg', ['ramsløg']],
  ['dild', ['dild']],
  ['persille', ['persille']],
  ['basilikum', ['basilikum']],
  ['mynte', ['mynte']],
  ['oregano', ['oregano', 'merian']],
  ['rosmarin', ['rosmarin']],
  ['salvie', ['salvie']],
  ['estragon', ['estragon']],
  ['timian', ['timian']],
  ['blandede-urter', ['blandede urter', 'blandede krydderurter', 'italienske krydderurter', 'krydderurter', 'bouquet garni', 'herbes', 'friske urter']],
  ['laurbaer', ['laurbær']],
  ['bao-boller', ['baobolle', 'bao ', 'bao-bolle']],
  ['hotdogbroed', ['hotdogbrød', 'pølsebrød']],
  ['burgerboller', ['burgerbolle', 'brioche']],
  ['rasp', ['rasp', 'panko']],
  ['fladbroed', ['pita', 'naan', 'fladbrød', 'lavash', 'chapati', 'durumbrød', 'durum wrap']],
  ['baguette', ['baguette', 'flute']],
  ['broed', ['brød', 'boller', 'baguette', 'pita', 'naan', 'flute', 'rasp', 'ciabatta', 'toast', 'focaccia']],
  ['vand-is', [' vand ', ' vand,', 'isterning', 'isvand', 'danskvand', 'mineralvand', 'koldt vand', 'kogende vand', 'lunkent vand']],
]

// Ord der ligner, men ikke er ingrediensen (fx "ris" i "rismel" er fint, men ikke i "gris")
const notIcon: Record<string, string[]> = {
  aeg: ['ægnudler'],
  tomat: ['tomatpure', 'tørrede tomater', 'makrel i tomat', 'tomatpuré', 'flåede', 'hakkede tomater', 'passata', 'ketchup', 'soltørrede', 'tomatsauce', 'dåse'],
  salat: ['salatost', 'tunsalat', 'kyllingesalat'],
  'daasetun': ['tunge'],
  loeg: ['hvidløg', 'purløg', 'ramsløg', 'forårsløg'],
  ost: ['frost', 'tostada', 'most', 'parmesan'],
  poelser: ['pølsebrød'],
  citron: ['citrongræs'],
  boenner: ['bønnespirer'],
  oksekoed: ['oksebouillon', 'oksefond'],
  'hvid-fisk': ['fiskesauce', 'fiskefond'],
  'frisk-koriander': ['korianderfrø', 'stødt koriander', 'koriander, stødt'],
  aeble: ['granatæble'],
  hvidvin: ['eddike'],
  roedvin: ['eddike'],
  hokkaido: ['butternut'],
  paere: ['pæretomat'],
  sild: ['silde-'],
  'hel-kylling': ['kyllingefond', 'kyllingebouillon'],
  ris: ['gris', 'pris', 'rispapir', 'risnudler', 'rismel', 'paris', 'ristede', 'ristet', 'risvin'],
  kartofler: ['kartoffelmel'],
  kikaerter: ['kikærtemel'],
  paprika: ['stødt', 'røget', 'paprikapulver', 'sød paprika', 'paprika, sød', 'edelsüß', 'paprika, røget'],
  persille: ['persillerod', 'persillerødder'],
  krydderier: ['bagepulver'],
  hvidloeg: ['hvidløgspulver', 'hvidløgsgranulat'],
  oliven: ['olivenolie', 'jomfruolie'],
  bouillonterning: ['isterning'],
  rasp: ['raspet', 'pinjekerne'],
  pasta: ['tandpasta', 'krydderpasta', 'tamarindpasta', 'karry pasta', 'karrypasta', 'misopasta', 'bønnepasta', 'chilipasta', 'sesampasta'],
  baer: ['laurbær', 'enebær', 'kaperbær'],
  fladbroed: ['spanakopita'],
  steak: ['steakhouse'],
  karry: ['karryblade'],
  graeskar: ['græskarkerne'],
  skinke: ['chili'],
  majs: ['majsmel', 'majsstivelse', 'majsena'],
  aerter: ['kikært'],
  selleri: ['sellerisalt', 'knoldselleri'],
  fennikel: ['fennikelfrø'],
  korn: ['speltmel'],
  salsa: ['salsa verde'],
  sennep: ['sennepsfrø', 'sennepskorn'],
  salt: ['saltede', 'saltet', 'saltstænger', 'salted', 'saltimbocca', 'hjortetaksalt'],
  peber: ['cayenne', 'citronpeber', 'spansk peber'],
  broed: ['kødbolle', 'frikadelle', 'fiskebolle', 'risbolle', 'raspet', 'spanakopita'],
}

/** Emoji til almindelige ingredienser uden eget ikon endnu */
const emoji: [string, string[]][] = [
  // Krydderurter først, så purløg og ramsløg ikke bliver til løg og laurbær ikke til bær
  ['🌿', ['persille', 'basilikum', 'dild', 'mynte', 'timian', 'rosmarin', 'purløg', 'ramsløg', 'oregano', 'laurbær', 'salvie', 'estragon', 'kørvel', 'brændenælde', 'kaffirlime']],
  ['🧊', ['frost', 'frosne', ' is ']],
  ['🥥', ['kokos']],
  ['🌱', ['asparges', 'bønnespirer', 'karse']],
  ['🧄', ['hvidløg']],
  ['🧅', ['løg', 'skalotte']],
  ['🌶️', ['chili', 'jalapeño', 'jalapeno', 'sriracha', 'sambal']],
  ['🥦', ['broccoli', 'blomkål', 'romanesco']],
  ['🥬', ['kål', 'grønkål', 'pak choi', 'bladselleri', 'spinat']],
  ['🍄', ['svampe', 'champignon', 'kantarel', 'portobello', 'shiitake']],
  ['🌽', ['majs']],
  ['🫘', ['bønner', 'linser', 'kikærter']],
  ['🫛', ['ærter', 'edamame', 'sukkerærter']],
  ['🍆', ['aubergine']],
  ['🥒', ['squash', 'courgette']],
  ['🎃', ['græskar ', 'græskar,', 'butternut']],
  ['🍋', ['citron']],
  ['🍊', ['appelsin', 'mandarin', 'klementin']],
  ['🍌', ['banan']],
  ['🍓', ['jordbær', 'hindbær', 'blåbær', 'solbær', 'brombær', 'tyttebær']],
  ['🍍', ['ananas']],
  ['🥭', ['mango']],
  ['🍐', ['pære']],
  ['🫚', ['ingefær']],
  ['🥩', ['oksekød', 'okse', 'bøf', 'entrecote', 'flanksteak', 'kalv', 'hakket', 'lam', 'svine', 'mørbrad', 'kotelet', 'flæsk', 'steg', 'hamburgerryg', 'roastbeef', 'pulled pork', 'frikadelle', 'kødboller']],
  ['🌭', ['pølse', 'medister', 'chorizo', 'salami']],
  ['🍖', ['skinke', 'spareribs', 'ribben']],
  ['🐟', ['fisk', 'torsk', ' sej', 'rødspætte', 'makrel', 'sild', 'kuller', ' ørred', 'regnbueørred', 'pangasius', 'hornfisk', 'kulmule']],
  ['🦐', ['rejer', 'reje', 'scampi', 'hummer', 'krabbe']],
  ['🦪', ['musling', 'østers']],
  ['🦑', ['blæksprutte', 'calamari']],
  ['🧈', ['smør', 'margarine', 'ghee']],
  ['🥛', ['mælk', 'yoghurt', 'skyr', 'creme fraiche', 'cremefraiche', 'kærnemælk', 'ymer']],
  ['🧀', ['ost ', 'ost,', 'oste', 'cheddar', 'mascarpone', 'ricotta', 'halloumi', 'brie', 'gorgonzola', 'gruy']],
  ['🍞', ['brød', 'boller', 'baguette', 'toast', 'pita', 'naan', 'flute', 'rasp']],
  ['🍜', ['nudler', 'ramen', 'udon']],
  ['🌾', ['mel', 'couscous', 'bulgur', 'havregryn', 'quinoa', 'perlebyg', 'byg']],
  ['🥜', ['jordnød', 'peanut', 'nødder', 'mandler', 'cashew', 'valnød', 'hasselnød', 'pistacie', 'kerner', 'sesamfrø']],
  ['🫒', ['oliven', 'olie', 'kapers']],
  ['🍯', ['honning', 'sirup']],
  ['🍷', ['vin', 'portvin', 'sherry', 'brandy', 'cognac']],
  ['🍺', ['øl']],
  ['🧂', ['salt', 'peber ', 'peber,', 'peberkorn', 'krydderi', 'karry', 'spidskommen', 'kanel', 'gurkemeje', 'garam masala', 'muskat', 'paprika', 'stødt', 'frø', 'sumak', 'ras el hanout', 'allehånde', 'nellike', 'kardemomme', 'safran', 'stjerneanis', 'berbere', 'cayenne']],
  ['🥫', ['tomatpure', 'tørrede tomater', 'dåse', 'flåede', 'passata', 'tomatpuré', 'hakkede tomater', 'kokosmælk']],
  ['🫙', ['sauce', 'pesto', 'sennep', 'ketchup', 'mayonnaise', 'remoulade', 'soja', 'eddike', 'karrypasta', 'syltede', 'gelé', 'salsa', 'miso', 'tahin', 'mirin', 'ketjap']],
  ['🍫', ['chokolade', 'kakao']],
  ['🧆', ['falafel', 'hummus']],
  ['⬜', ['tofu']],
  ['🥟', ['dej', 'butterdej', 'rispapir']],
]

const base = (import.meta.env?.BASE_URL as string | undefined) ?? '/'

const match = (n: string, words: string[]) => words.some((w) => n.includes(w))

const CONDIMENT = /eddike|sauce|karrypasta|misopasta|bønnepasta|mirin|pulver/

const CONDIMENT_ICONS = ['asiatiske-saucer', 'fiskesauce', 'hoisin', 'worcestershire', 'chilisauce', 'karrypasta', 'soja', 'eddike', 'mayonnaise', 'remoulade', 'bearnaise', 'sennep', 'daasetomater', 'krydderier', 'ketchup', 'pesto', 'misopasta', 'mirin', 'balsamico', 'bagepulver', 'spidskommen', 'gurkemeje', 'kanel', 'karry', 'paprikapulver', 'cayennepeber', 'hvidloegspulver', 'chiliflager', 'muskat', 'allehaande', 'nelliker', 'kardemomme', 'korianderfroe', 'safran', 'vanilje', 'brun-farin', 'syltede-agurker']

const iconCache = new Map<string, string | null>()

/** Slug for husstandens eget tegnede ikon, hvis der er et */
export const ingredientIconSlug = (name: string): string | undefined => {
  const key = name.toLowerCase()
  if (iconCache.has(key)) return iconCache.get(key) ?? undefined
  // Eddike, saucer og pastaer er ikke selve varen (riseddike er ikke ris, østerssauce ikke østers),
  // så de får kun et af smagsgiver-ikonerne
  const condiment = CONDIMENT.test(key)
  const n = ` ${key} `
  let out: string | null = null
  for (const [slug, words] of drawn) {
    if (condiment && !CONDIMENT_ICONS.includes(slug)) continue
    if ((notIcon[slug] ?? []).some((w) => n.includes(w))) continue
    const cleaned = n
    // "ris" og "æg" skal stå som eget ord, ellers rammer de alt for meget
    if (slug === 'ris' ? /(^|[\s,(-])ris|jasminris|basmatiris|sushiris|risottoris|grødris/.test(cleaned) : slug === 'aeg' ? /(^|[\s,(-])æg/.test(cleaned) : match(cleaned, words)) {
      out = slug
      break
    }
  }
  iconCache.set(key, out)
  return out ?? undefined
}

/** URL til husstandens eget ikon for ingrediensen, eller undefined */
export const ingredientIcon = (name: string): string | undefined => {
  const slug = ingredientIconSlug(name)
  return slug ? `${base}ingredients/${slug}.webp` : undefined
}

/** Emoji til ingrediensen, når der ikke er et tegnet ikon. Altid en værdi */
export const ingredientEmoji = (name: string): string => {
  const n = ` ${name.toLowerCase()} `
  if (CONDIMENT.test(n) && !/pulver/.test(n)) return '🫙'
  for (const [e, words] of emoji) if (match(n, words)) return e
  // Neutral kurv, når der hverken er et tegnet ikon eller en emoji, der ligner varen
  return '🧺'
}

/** Smagsgivere og basisvarer er aldrig rettens hovedingrediens */
const FLAVOR = drawn.slice(drawn.findIndex(([s]) => s === 'asiatiske-saucer')).map(([s]) => s).filter((s) => s !== 'kokosmaelk')

/** Ikon for rettens hovedingrediens. Bruges som billede på opskrifter uden foto */
export const recipeIcon = (r: Recipe): string | undefined => {
  const p = proteinOf(r)
  const proteinWords: Record<string, string[]> = {
    kylling: ['kylling', 'and', 'høne'],
    fisk: ['laks', 'tun', 'fisk', 'torsk', ' sej', 'rødspætte', 'kulmule', 'kuller'],
    skaldyr: ['rejer', 'musling'],
    okse: ['okse', 'hakket', 'tyndsteg', 'inderlår', 'bøf', 'kalv', 'entrecote', 'roastbeef', 'flanksteak', 'steak', 'frikadelle', 'kødbolle'],
    svin: ['svine', 'mørbrad', 'kotelet', 'nakke', 'flæsk', 'hakket', 'bacon', 'pølse', 'medister', 'chorizo'],
    lam: ['lam'],
  }
  const preferred = proteinWords[p] ?? []
  const withIcon = r.ingredients.map((i, idx) => ({ idx, name: i.name, slug: ingredientIconSlug(i.name) })).filter((x) => x.slug)
  // Fond, sukker, fløde og pynt er sjældent det, retten handler om
  const minor = ['hoensefond', 'sukker', 'floede', 'frisk-koriander', 'lime', 'parmesan', 'revet-mozzarella', 'loeg', 'hvidloeg', 'citron', ...FLAVOR]
  const main =
    withIcon.find((x) => preferred.some((w) => x.name.toLowerCase().includes(w))) ??
    withIcon.find((x) => x.idx < 2 && !minor.includes(x.slug!)) ??
    withIcon.find((x) => !minor.includes(x.slug!)) ??
    withIcon[0]
  return main?.slug ? `${base}ingredients/${main.slug}.webp` : undefined
}
