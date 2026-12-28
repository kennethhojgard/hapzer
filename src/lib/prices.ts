import type { Ingredient, Recipe } from '../types'
import { organicFactor, type OrganicLevel } from './organic'

/**
 * Prisoverslag for retter. Hver ingrediens slås op i en tabel med normalpriser
 * (kr., dansk supermarked, cirka 2026). Tilbudspriser fra tilbudsaviser lægges
 * ovenpå med setOffers(), og så bruger madplanen dem automatisk.
 */
export type PriceUnit = 'kg' | 'l' | 'stk' | 'pak'

interface BasePrice {
  kg?: number
  l?: number
  stk?: number
  /** Dåse, glas, pose, bundt, bakke */
  pak?: number
  /** Gram pr. stk, så "200 g" kan prissættes ud fra stykpris og omvendt */
  w?: number
  /** Krydderier og andet man har i skabet: fast lav pris pr. brug */
  pantry?: number
  /** Pris pr. skive (brød, pålæg, ost) */
  slice?: number
}

const base: Record<string, BasePrice> = {
  // Kød og fisk
  kammusling: { kg: 400 },
  jomfruhummer: { kg: 380 },
  pighvar: { kg: 320 },
  helleflynder: { kg: 260 },
  krabbe: { kg: 300 },
  rådyr: { kg: 260 },
  ribeye: { kg: 320 },
  lammekrone: { kg: 300 },
  'hakket svinekød': { kg: 60 },
  'hakket skinkekød': { kg: 70 },
  'hakket oksekød': { kg: 95 },
  'hakket kalv og flæsk': { kg: 70 },
  'hakket lam': { kg: 130 },
  'hakket kylling': { kg: 85 },
  hakket: { kg: 75 },
  kyllingebryst: { kg: 100 },
  kyllingelår: { kg: 45, stk: 12, w: 250 },
  kyllingeoverlår: { kg: 75 },
  'hel kylling': { stk: 60, kg: 45, w: 1400 },
  kylling: { kg: 80, stk: 60, w: 1400 },
  kalkun: { kg: 110 },
  andebryst: { kg: 180 },
  'hel and': { stk: 160, w: 2800 },
  svinemørbrad: { kg: 110 },
  mørbrad: { kg: 110 },
  nakkekotelet: { kg: 75 },
  kotelet: { kg: 75 },
  flæskesteg: { kg: 65 },
  stegeflæsk: { kg: 85 },
  flæsk: { kg: 85 },
  bacon: { kg: 120, pak: 15 },
  medister: { kg: 65 },
  pølse: { kg: 80, stk: 6, w: 80 },
  merguez: { kg: 150 },
  'pak choi': { stk: 12, w: 250 },
  'pulled pork': { kg: 75 },
  svinekam: { kg: 75 },
  svinekød: { kg: 70 },
  parmaskinke: { kg: 350, slice: 4 },
  serranoskinke: { kg: 300, slice: 4 },
  skinke: { kg: 120, pak: 18, slice: 2 },
  roastbeef: { kg: 200, slice: 4 },
  salami: { kg: 150, slice: 1.5 },
  hamburgerryg: { kg: 90 },
  chorizo: { kg: 160 },
  oksekød: { kg: 160 },
  flanksteak: { kg: 220 },
  flankesteg: { kg: 220 },
  schnitzl: { kg: 150 },
  nakkesteg: { kg: 75 },
  pancetta: { kg: 200 },
  guanciale: { kg: 250 },
  pepperoni: { kg: 180 },
  tofu: { kg: 50, pak: 20 },
  falafl: { pak: 25, stk: 2 },
  entrecote: { kg: 280 },
  schnitzel: { kg: 150 },
  oksesteg: { kg: 180 },
  oksebov: { kg: 130 },
  oksebryst: { kg: 90 },
  tyndsteg: { kg: 170 },
  inderlår: { kg: 160 },
  svinenakke: { kg: 75 },
  oksemørbrad: { kg: 350 },
  lammeskulder: { kg: 130 },
  højreb: { kg: 300 },
  bøf: { kg: 220 },
  lammekølle: { kg: 140 },
  lammekød: { kg: 150 },
  lam: { kg: 150 },
  laks: { kg: 190 },
  torsk: { kg: 170 },
  sej: { kg: 120 },
  kulmule: { kg: 120 },
  rødspætte: { kg: 140, w: 80 },
  fiskefars: { kg: 90 },
  fisk: { kg: 130, w: 110 },
  rejer: { kg: 160 },
  tigerrejer: { kg: 200 },
  muslinger: { kg: 60 },
  tun: { pak: 15, kg: 120 },
  makrel: { pak: 12, kg: 90 },
  sild: { kg: 90 },

  // Mejeri og æg
  æg: { stk: 2.5, w: 60 },
  mælk: { l: 12 },
  piskefløde: { l: 45 },
  madlavningsfløde: { l: 30 },
  fløde: { l: 40 },
  'creme fraiche': { pak: 14, l: 50 },
  cremefraiche: { pak: 14, l: 50 },
  'græsk yoghurt': { l: 30 },
  yoghurt: { l: 20 },
  skyr: { l: 25 },
  smør: { kg: 90 },
  parmesan: { kg: 220 },
  mozzarella: { stk: 10, w: 125 },
  feta: { kg: 75, pak: 15, w: 200 },
  halloumi: { stk: 25, w: 200 },
  burrata: { stk: 25, w: 125 },
  blåskimmelost: { kg: 140 },
  ricotta: { kg: 80 },
  mascarpone: { kg: 90 },
  hytteost: { kg: 45 },
  flødeost: { kg: 70 },
  cheddar: { kg: 110 },
  gruyère: { kg: 220 },
  gruyere: { kg: 220 },
  emmentaler: { kg: 130 },
  panko: { pak: 20 },
  pappardelle: { kg: 50 },
  linguine: { kg: 30 },
  brombær: { kg: 150 },
  tagliatelle: { kg: 40 },
  kalvefilet: { kg: 300 },
  hjortefilet: { kg: 320 },
  hjort: { kg: 280 },
  tunsteak: { kg: 250 },
  lammefilet: { kg: 350 },
  lammeculotte: { kg: 220 },
  lammekoteletter: { kg: 180 },
  lammeskank: { kg: 120 },
  enebær: { pak: 20, pantry: 2 },
  miso: { pak: 30, pantry: 3 },
  gruyére: { kg: 220 },
  kvark: { kg: 35 },
  ost: { kg: 85, slice: 1.5 },
  kokosmælk: { pak: 12, l: 30 },
  kokoscreme: { pak: 15, l: 45 },
  ghee: { kg: 150, pantry: 3 },

  // Frugt og grønt
  'nye kartofler': { kg: 25 },
  'søde kartofler': { kg: 25, stk: 8, w: 350 },
  'sød kartoffel': { kg: 25, stk: 8, w: 350 },
  kartof: { kg: 12, stk: 1.5, w: 120 },
  hvidløg: { stk: 1, pak: 5, w: 5 },
  rødløg: { kg: 15, stk: 2, w: 120 },
  forårsløg: { pak: 8, stk: 1.5, w: 20 },
  skalotteløg: { kg: 30, stk: 1.5, w: 40 },
  løg: { kg: 12, stk: 1.5, w: 130 },
  gulerød: { kg: 10, stk: 1, w: 90 },
  gulerod: { kg: 10, stk: 1, w: 90 },
  'blandede grøntsager': { kg: 25 },
  bladbede: { pak: 20 },
  porre: { stk: 6, w: 250 },
  knoldselleri: { stk: 15, w: 700 },
  bladselleri: { stk: 15, pak: 15, w: 400 },
  selleri: { stk: 15, w: 700 },
  pastinak: { kg: 25, stk: 4, w: 180 },
  persillerod: { kg: 30, stk: 4, w: 150 },
  rødbede: { kg: 15, stk: 2, w: 150 },
  beder: { kg: 15, stk: 2, w: 150 },
  jordbær: { kg: 60, pak: 25 },
  coleslaw: { pak: 20 },
  græskar: { kg: 20, stk: 25, w: 1200 },
  butternut: { kg: 20, stk: 22, w: 1000 },
  grønkål: { kg: 40, pak: 15 },
  rosenkål: { kg: 35 },
  rødkål: { kg: 12, stk: 15, w: 1200 },
  spidskål: { stk: 15, w: 800 },
  savojkål: { stk: 20, kg: 20, w: 1000 },
  gedeost: { kg: 150 },
  hvidkål: { kg: 10, stk: 15, w: 1500 },
  kål: { kg: 12, stk: 15, w: 1200 },
  kinakål: { stk: 15, w: 800 },
  galanga: { kg: 120 },
  broccoli: { stk: 12, w: 400 },
  blomkål: { stk: 18, w: 800 },
  spinat: { kg: 75, pak: 15, w: 200 },
  salathoved: { stk: 12 },
  rucola: { pak: 15, kg: 150 },
  salat: { stk: 12, pak: 15 },
  romainesalat: { stk: 15 },
  tomater: { kg: 25, stk: 3, w: 110 },
  cherrytomater: { pak: 15, kg: 50 },
  tomat: { kg: 25, stk: 3, w: 110 },
  agurk: { stk: 8, w: 350 },
  peberfrugt: { stk: 8, w: 180 },
  squash: { stk: 8, w: 350 },
  aubergine: { stk: 10, w: 350 },
  champignon: { kg: 50, pak: 15, w: 250 },
  svampe: { kg: 80, pak: 20 },
  asparges: { kg: 100, pak: 35 },
  'grønne bønner': { kg: 50 },
  bønnespirer: { pak: 12 },
  majs: { pak: 8, stk: 6 },
  avocado: { stk: 8, w: 180 },
  banan: { stk: 2.5, w: 120 },
  plantain: { stk: 10, w: 250 },
  okra: { kg: 80 },
  habanero: { stk: 4, w: 15 },
  avokado: { stk: 8, w: 180 },
  jalapeñ: { stk: 2, pak: 15, w: 20 },
  jalapen: { stk: 2, pak: 15, w: 20 },
  appelsin: { stk: 4, kg: 18, w: 200 },
  mango: { stk: 12, w: 350 },
  citron: { stk: 3, w: 120 },
  lime: { stk: 3, w: 80 },
  æble: { stk: 3, kg: 20, w: 150 },
  pære: { stk: 4, w: 170 },
  ingefær: { stk: 4, kg: 50, w: 50 },
  chili: { stk: 2, w: 15 },
  bundt: { pak: 10 },
  persille: { pak: 10 },
  dild: { pak: 10 },
  koriander: { pak: 12 },
  basilikum: { pak: 15 },
  salvie: { pak: 15 },
  estragon: { pak: 15 },
  krydderurter: { pak: 15, pantry: 1 },
  pandan: { pak: 15 },
  purløg: { pak: 10 },
  mynte: { pak: 12 },
  timian: { pak: 12, pantry: 1 },
  rosmarin: { pak: 12, pantry: 1 },
  rabarber: { kg: 40 },
  fennikel: { stk: 10, w: 300 },
  radise: { pak: 10 },
  granatæble: { stk: 10 },
  kerner: { kg: 80 },
  svesker: { kg: 70 },
  'tørrede abrikoser': { kg: 80 },
  ramsløg: { pak: 20 },

  // Frost
  'frosne ærter': { kg: 25 },
  ærter: { kg: 25 },
  sukkerærter: { kg: 80 },
  sneærter: { kg: 80 },
  'frossen spinat': { kg: 30 },
  edamame: { kg: 50 },

  // Brød
  rugbrød: { stk: 22, slice: 1.2 },
  baguette: { stk: 15, slice: 1.5 },
  toastbrød: { stk: 15, slice: 0.8 },
  baoboller: { pak: 30, stk: 3 },
  tacoskaller: { pak: 20, stk: 1.7 },
  filodej: { pak: 25 },
  burgerboller: { stk: 4, pak: 20 },
  pitabrød: { stk: 3 },
  pita: { stk: 3 },
  tortilla: { stk: 2.5, pak: 20 },
  naan: { stk: 6 },
  fladbrød: { stk: 6, pak: 20 },
  tostada: { stk: 2, pak: 25 },
  boller: { stk: 4, pak: 20 },
  croutoner: { pak: 15 },
  tarteletskaller: { pak: 20, stk: 2 },
  kammerjunkere: { pak: 20 },
  flutes: { stk: 12 },
  flute: { stk: 15 },
  ciabatta: { stk: 20 },
  // Plukkes gratis i naturen, men regn lidt for handsker og tid
  brændenælde: { kg: 1 },
  stenbiderrogn: { kg: 250 },
  brød: { kg: 50, stk: 25, slice: 1.5 },
  pizzadej: { pak: 15 },
  butterdej: { pak: 15 },
  tærtedej: { pak: 15 },
  rasp: { kg: 30, pantry: 2 },

  // Kolonial
  spaghetti: { kg: 15 },
  lasagneplader: { kg: 30, pak: 15 },
  gnocchi: { kg: 40, pak: 15 },
  tortellini: { kg: 60, pak: 25, w: 400 },
  orzo: { kg: 25 },
  fusilli: { kg: 15 },
  pasta: { kg: 15 },
  ditalini: { kg: 30 },
  ananas: { stk: 20, pak: 12 },
  ægnudler: { kg: 45 },
  risnudler: { kg: 45 },
  nudler: { kg: 40 },
  jasminris: { kg: 22 },
  risottoris: { kg: 35 },
  sushiris: { kg: 35 },
  ris: { kg: 20 },
  couscous: { kg: 25 },
  bulgur: { kg: 25 },
  perlebyg: { kg: 25 },
  quinoa: { kg: 60 },
  'røde linser': { kg: 30 },
  linser: { kg: 30 },
  'gule ærter': { kg: 25 },
  kikærter: { pak: 7, kg: 25 },
  kidneybønner: { pak: 7 },
  'sorte bønner': { pak: 7 },
  'hvide bønner': { pak: 7 },
  bønner: { pak: 7, kg: 25 },
  'flåede tomater': { pak: 6 },
  'hakkede tomater': { pak: 6 },
  passata: { pak: 12, l: 20 },
  tomatpuré: { kg: 60, pak: 8 },
  havregryn: { kg: 15 },
  hvedemel: { kg: 8 },
  mel: { kg: 8 },
  sukker: { kg: 12, pantry: 0.5 },
  honning: { kg: 70, pantry: 2 },
  sennep: { pantry: 1 },
  ketchup: { pantry: 1 },
  mayonnaise: { pantry: 2 },
  remoulade: { pantry: 3 },
  pesto: { pak: 20 },
  oliven: { kg: 80, pak: 15 },
  kapers: { pak: 15, pantry: 2 },
  ansjoser: { pak: 20, pantry: 4 },
  harissa: { pantry: 4 },
  'syltede rødbeder': { pak: 15 },
  rødbeder: { kg: 15, stk: 2, w: 150, pak: 15 },
  'syltede agurker': { pak: 15, stk: 2, w: 60 },
  tacokrydderi: { pak: 8 },
  salsa: { pak: 15 },
  hummus: { pak: 15, kg: 75 },
  chutney: { pak: 20, pantry: 3 },
  chipotle: { pak: 20, pantry: 3 },
  hoisin: { pantry: 2, pak: 20 },
  bearnaise: { pak: 15, pantry: 5 },
  kecap: { pantry: 2 },
  ketjap: { pantry: 2 },
  karrypasta: { pak: 15, pantry: 4 },
  tahin: { pantry: 4 },
  peanutbutter: { pantry: 3 },
  jordnødder: { kg: 50 },
  peanuts: { kg: 50 },
  frø: { kg: 60 },
  cashewnødder: { kg: 120 },
  nødder: { kg: 120 },
  mandler: { kg: 120 },
  rosiner: { kg: 40 },
  vin: { l: 60 },
  vinseddike: { pantry: 0.5 },
  hvidvin: { l: 60 },
  rødvin: { l: 60 },
  // Sammensatte ord, der ellers ikke blev fundet eller blev læst som noget andet
  'soltørrede tomater': { kg: 100, pak: 25 },
  'tørrede tomater': { kg: 100, pak: 25 },
  babyspinat: { kg: 100, pak: 15, w: 150 },
  pinjekerner: { kg: 350 },
  makaroni: { kg: 15 },
  kimchi: { kg: 90 },
  mirin: { pantry: 2 },
  tyttebær: { kg: 60 },
  kalveskank: { kg: 130 },
  jordskok: { kg: 40 },
  andelår: { kg: 90 },
  valnødder: { kg: 120 },
  'karl johan': { kg: 800, pak: 30 },
  shiitake: { kg: 160, pak: 25 },
  citrongræs: { stk: 4, w: 25 },
  kaffirlimeblade: { pak: 15, pantry: 2 },
  'kaffir limeblade': { pak: 15, pantry: 2 },
  peberrod: { kg: 60, pak: 15 },
  misopasta: { pak: 30, pantry: 3 },
  tamarindpasta: { pak: 25, pantry: 2 },
  gochujang: { pak: 30, pantry: 4 },
  sake: { l: 150, pantry: 4 },
  'pul biber': { pak: 20, pantry: 2 },
  gochugaru: { pak: 30, pantry: 4 },
  'khmeli suneli': { pak: 25, pantry: 3 },
  daikon: { kg: 25 },
  brøndkarse: { pak: 15 },
  tranebær: { pak: 20 },
  oksestrimler: { kg: 200 },
  krydderpasta: { pak: 20, pantry: 3 },
  laksapasta: { pak: 25, pantry: 3 },
  'karry pasta': { pak: 15, pantry: 4 },
  palmesukker: { kg: 40, pantry: 1 },
  basmatiris: { kg: 25 },
  grødris: { kg: 20 },
  kikærtemel: { kg: 40 },
  kokosmel: { kg: 60 },
  rugmel: { kg: 12 },
  marmelade: { kg: 40 },
  manchego: { kg: 250 },
  'pommes frites': { kg: 25 },
  savoykål: { kg: 15, stk: 15, w: 1000 },
  kalveschnitzler: { kg: 150 },
  fuldkornstortilla: { stk: 3, pak: 22 },
  tunbøf: { kg: 250, w: 125 },
  svinebov: { kg: 55 },
  svinebryst: { kg: 70 },
  svinekæber: { kg: 90 },
  bouillonterning: { pantry: 2, stk: 2 },
  peanut: { kg: 50 },
  brandy: { l: 200, pantry: 5 },
  isterning: { pantry: 0 },
  vermouth: { l: 120, pantry: 4 },
  marsala: { l: 130, pantry: 5 },
  kartoffelmel: { kg: 25, pantry: 1 },
  // Råvare-runden 27/12
  polenta: { kg: 30 },
  'haricots verts': { kg: 60 },
  surkål: { kg: 30 },
  andefedt: { kg: 110 },
  klæbris: { kg: 35 },
  kantarel: { kg: 250 },
  'hot sauce': { l: 100, pantry: 4 },
  doenjang: { pak: 35, pantry: 4 },
  provolone: { kg: 160, slice: 2.5 },
  'bbq-sauce': { l: 40 },
  spæk: { kg: 60 },
  penne: { kg: 15 },
  västerbottenost: { kg: 220 },
  wontonark: { pak: 20 },
  rigatoni: { kg: 18 },
  vodka: { l: 200, pantry: 6 },
  prosciutto: { kg: 350 },
  artiskok: { pak: 30, stk: 15 },
  hørfrøolie: { l: 120, pantry: 5 },
  sherry: { l: 110, pantry: 5 },
  leverpostej: { kg: 60 },
  ahornsirup: { l: 150, pantry: 5 },
  calvados: { l: 250, pantry: 8 },
  svinekotelet: { kg: 70 },
  hjertesalat: { stk: 12 },
  rom: { l: 200, pantry: 5 },
  cognac: { l: 300, pantry: 6 },
  cola: { l: 12 },
  'brun sovs': { l: 30, pak: 12 },
  dashi: { pantry: 3 },
  bonito: { pantry: 4 },
  balsamico: { pantry: 1.5 },
  sambal: { pantry: 2 },
  øl: { stk: 8 },
  bouillon: { pantry: 2, l: 4, stk: 2 },
  boullion: { pantry: 2, l: 4, stk: 2 },
  ribsgelé: { pak: 18, pantry: 3 },
  barbecuesauce: { l: 50, pak: 20 },
  rispapir: { stk: 1 },
  salamblade: { pantry: 1 },
  'brun farin': { kg: 20, pantry: 0.5 },
  farin: { kg: 20, pantry: 0.5 },
  kakao: { pantry: 1.5 },
  kaffe: { pantry: 1 },
  nori: { pak: 25, stk: 2.5 },
  vand: { pantry: 0 },
  fiskefond: { l: 25 },
  fond: { l: 20, pantry: 3 },

  // Krydderier og olie
  salt: { pantry: 0.2 },
  peber: { pantry: 0.3 },
  olivenolie: { l: 60, pantry: 1 },
  rapsolie: { l: 25, pantry: 0.5 },
  olie: { l: 30, pantry: 0.5 },
  sesamolie: { pantry: 1.5 },
  eddike: { pantry: 0.5 },
  soja: { pantry: 1 },
  soya: { pantry: 1 },
  shoyu: { pantry: 1 },
  fiskesauce: { pantry: 1 },
  østerssauce: { pantry: 1.5 },
  sriracha: { pantry: 1 },
  'garam masala': { pantry: 1 },
  korianderfrø: { pantry: 0.8 },
  majsmel: { kg: 20 },
  karry: { pantry: 0.8 },
  paprika: { pantry: 0.8 },
  spidskommen: { pantry: 0.8 },
  kanel: { pantry: 0.8 },
  oregano: { pantry: 0.8 },
  chiliflager: { pantry: 0.8 },
  laurbær: { pantry: 0.5 },
  muskat: { pantry: 0.5 },
  gurkemeje: { pantry: 0.8 },
  allehånde: { pantry: 0.5 },
  sesamfrø: { pantry: 1 },
  worcestershire: { pantry: 1 },
  stjerneanis: { pantry: 1 },
  nellike: { pantry: 0.5 },
  kardemomme: { pantry: 1 },
  safran: { pantry: 8 },
  bukkehorn: { pantry: 0.8 },
  merian: { pantry: 0.8 },
  kommen: { pantry: 0.8 },
  natron: { pantry: 0.5 },
  julesalat: { stk: 8, w: 125 },
  ajvar: { stk: 25, w: 350 },
  sumak: { pantry: 1 },
  "za'atar": { pantry: 1 },
  '5-spice': { pantry: 1 },
  '5-krydderi': { pantry: 1 },
  'ras el hanout': { pantry: 1.5 },
  berbere: { pantry: 1.5 },
  krydderi: { pantry: 1 },
  urter: { pak: 15, pantry: 1 },
  vanilje: { pantry: 6 },
  'bouquet garni': { pantry: 2 },
  kanelstang: { pantry: 1 },
  peberkorn: { pantry: 0.3 },
  maizena: { pantry: 0.5 },
  majsstivelse: { pantry: 0.5 },
  bagepulver: { pantry: 0.5 },
  gær: { pantry: 2 },
}

const keys = Object.keys(base).sort((a, b) => b.length - a.length)

// ---------- Tilbud ----------
export interface Offer {
  /** Nøgleord der matcher ingrediensnavnet, fx "hakket oksekød" */
  match: string
  price: number
  per: PriceUnit
  store?: string
  /** YYYY-MM-DD */
  validTo?: string
  /** Varens navn i tilbudsavisen */
  title?: string
  /** Normalpris i samme enhed, til "spar"-visning */
  normal?: number
  /** Link til varen hos kæden */
  url?: string
}

let offers: Offer[] = []
const offerListeners = new Set<() => void>()

/** Kaldes af tilbudsavis-modulet når ugens tilbud er hentet */
export const setOffers = (list: Offer[]) => {
  offers = [...list].sort((a, b) => b.match.length - a.match.length)
  offerListeners.forEach((l) => l())
}
export const getOffers = () => offers
/** Regn med en anden liste tilbud et øjeblik, fx kun én kædes, for at sammenligne butikker */
export function withOffers<T>(list: Offer[], fn: () => T): T {
  const prev = offers
  offers = [...list].sort((a, b) => b.match.length - a.match.length)
  try {
    return fn()
  } finally {
    offers = prev
  }
}
export const subscribeOffers = (l: () => void) => {
  offerListeners.add(l)
  return () => offerListeners.delete(l)
}

// ---------- Beregning ----------
const toGrams: Record<string, number> = { g: 1, gram: 1, kg: 1000, tsk: 5, spsk: 15, knivspids: 0.5 }
const toMl: Record<string, number> = { ml: 1, cl: 10, dl: 100, l: 1000, liter: 1000 }
const packUnits = ['dåse', 'dåser', 'glas', 'pose', 'pakke', 'pk', 'bakke', 'bundt', 'håndfuld']
const pieceUnits = ['', 'stk', 'fed', 'skive', 'skiver']

const DEFAULT_UNKNOWN = 8
/** Rester af en hel ret (fx tikka masala), hvis de skal laves fra bunden */
const LEFTOVER_UNKNOWN = 40

const isLetter = (c: string | undefined) => !!c && /\p{L}/u.test(c)

/**
 * Står nøglen i navnet som et ord, i starten af et ord ("kyllingebryst" → kylling) eller som
 * sidste led i et sammensat ord ("grøntsagsbouillon" → bouillon)? Midt i et ord tæller ikke,
 * ellers bliver "svinebryst" til vin og "pommes frites (frost)" til ost
 */
function matchesKey(name: string, key: string) {
  for (let i = name.indexOf(key); i >= 0; i = name.indexOf(key, i + 1)) {
    if (!isLetter(name[i - 1])) return true
    if (key.length >= 4 && !isLetter(name[i + key.length])) return true
  }
  return false
}

export const findBase = (name: string) => {
  const n = name.toLowerCase()
  const k = keys.find((key) => matchesKey(n, key))
  if (!k) return undefined
  const l = learned[k]
  return { key: k, price: l ? { ...base[k], ...l } : base[k] }
}

// ---------- Husstandens egne priser fra kvitteringer ----------
export type LearnedPrices = Record<string, Partial<Record<PriceUnit, number>>>
let learned: LearnedPrices = {}

/** Kaldes når kvitteringerne ændres. Priserne bruges i stedet for standardprisen */
export const setLearnedPrices = (l: LearnedPrices) => {
  learned = l
  offerListeners.forEach((fn) => fn())
}

/** Standardprisen uden husstandens egne priser, fx til at sammenligne med */
export function basePriceOf(key: string): Partial<Record<PriceUnit, number>> | undefined {
  const p = base[key]
  if (!p) return undefined
  const out: Partial<Record<PriceUnit, number>> = {}
  for (const u of ['kg', 'l', 'stk', 'pak'] as const) if (p[u] != null) out[u] = p[u]
  if (out.kg == null && p.stk != null && p.w) out.kg = (p.stk / p.w) * 1000
  if (out.stk == null && p.kg != null && p.w) out.stk = (p.kg * p.w) / 1000
  return out
}

/** Alle nøgleord i pristabellen, længste først */
export const priceKeys = () => keys

/** Normalpris for 1 kg, 1 l, 1 stk eller 1 pakke af en vare i pristabellen */
export function normalUnitPrice(key: string, per: PriceUnit): number | undefined {
  const p = base[key]
  if (!p || (p.pantry != null && p.kg == null && p.l == null && p.stk == null && p.pak == null)) return undefined
  const ing: Ingredient = per === 'kg' ? { name: key, amount: 1, unit: 'kg' } : per === 'l' ? { name: key, amount: 1, unit: 'l' } : per === 'stk' ? { name: key, amount: 1, unit: 'stk' } : { name: key, amount: 1, unit: 'pakke' }
  return priceWith(p, ing)
}

/** Ugens bedste tilbud på en vare, fx til indkøbslisten */
export const offerFor = (name: string, today = new Date().toISOString().slice(0, 10)) => findOffer(name, today)

const findOffer = (name: string, today: string) => {
  const n = name.toLowerCase()
  // Samme vare som i pristabellen: "fed hvidløg" er hvidløg, ikke løg på tilbud
  const key = findBase(n)?.key
  return offers.find((o) => (key ? key === o.match.toLowerCase() : matchesKey(n, o.match.toLowerCase())) && (!o.validTo || o.validTo >= today))
}

/** Pris for en mængde ud fra en pristabel. undefined hvis den ikke kan regnes ud */
function priceWith(p: BasePrice, ing: Ingredient): number | undefined {
  const unit = (ing.unit ?? '').toLowerCase()
  const amount = ing.amount ?? 1
  const grams = toGrams[unit] != null ? amount * toGrams[unit] : undefined
  const ml = toMl[unit] != null ? amount * toMl[unit] : undefined

  // Skabsvarer: en skefuld eller et drys koster næsten ingenting
  if (p.pantry != null && (unit === 'tsk' || unit === 'spsk' || unit === 'knivspids' || ing.amount == null)) return p.pantry
  if (grams != null) {
    if (p.kg != null) return (grams / 1000) * p.kg
    if (p.l != null) return (grams / 1000) * p.l
    if (p.stk != null && p.w) return (grams / p.w) * p.stk
    if (p.pak != null && p.w) return (grams / p.w) * p.pak
    if (p.pantry != null) return p.pantry
  }
  if (ml != null) {
    if (p.l != null) return (ml / 1000) * p.l
    if (p.kg != null) return (ml / 1000) * p.kg
    if (p.pak != null) return Math.max(1, ml / 400) * p.pak
    if (p.pantry != null) return p.pantry * Math.max(1, ml / 50)
  }
  if (packUnits.includes(unit)) {
    if (p.pak != null) return amount * p.pak
    if (p.stk != null) return amount * p.stk
    if (p.kg != null) return amount * 0.4 * p.kg
  }
  if (unit === 'skive' || unit === 'skiver') {
    if (p.slice != null) return amount * p.slice
    if (p.kg != null) return amount * 0.025 * p.kg
    if (p.stk != null) return (amount * p.stk) / 20
  }
  if (pieceUnits.includes(unit)) {
    if (p.stk != null) return amount * p.stk
    if (p.pak != null) return amount * p.pak
    if (p.kg != null && p.w) return ((amount * p.w) / 1000) * p.kg
    if (p.kg != null) return amount * 0.15 * p.kg
    if (p.l != null) return amount * 0.25 * p.l
    if (p.pantry != null) return p.pantry
  }
  return undefined
}

const offerAsBase = (o: Offer, fallback?: BasePrice): BasePrice => ({
  w: fallback?.w,
  [o.per]: o.price,
})

export interface IngredientPrice {
  price: number
  known: boolean
  onOffer?: Offer
  /** Hvad den ville koste uden tilbud */
  normal: number
}

const HERBS = ['persille', 'dild', 'koriander', 'basilikum', 'purløg', 'mynte', 'timian', 'rosmarin', 'salvie', 'estragon', 'krydderurter', 'pandan', 'kørvel']

/**
 * Mange opskrifter skriver mængden i navnet, fx "5 kviste koriander",
 * "16 basilikumblade" eller "3 cm ingefær". Regn dem om, så et blad ikke
 * koster som et helt bundt.
 */
function measured(ing: Ingredient, b: { key: string; price: BasePrice }): number | undefined {
  if (ing.unit && !['stk', 'bundt', 'håndfuld', 'tsk', 'spsk', 'g'].includes(ing.unit.toLowerCase())) return undefined
  const n = ing.name.toLowerCase()
  const amount = ing.amount ?? 1
  const p = b.price
  const unit = (ing.unit ?? '').toLowerCase()
  if (HERBS.includes(b.key) && unit !== 'bundt' && !/frø|tørre/.test(n)) {
    const pack = p.pak ?? 12
    if (unit === 'g') return Math.min(2, amount / 30) * pack
    if (unit === 'tsk' || unit === 'spsk') return Math.min(1, (amount * (unit === 'spsk' ? 3 : 1)) / 12) * pack
    if (unit === 'håndfuld' || /\bhåndfuld/.test(n)) return Math.min(1, amount * 0.5) * pack
    if (/kvist|stilk|blad|stængel/.test(n) || unit === 'stk' || !unit) return Math.min(1, amount / 25) * pack
  }
  if (unit) return undefined
  if (/^cm\b/.test(n)) {
    const grams = amount * (b.key === 'ingefær' ? 5 : 10)
    return priceWith(p, { name: ing.name, amount: grams, unit: 'g' })
  }
  if (/^ark\b/.test(n) && p.pak != null) return (amount * p.pak) / 10
  if (/^(skive|skiver)\b/.test(n)) return priceWith(p, { name: ing.name, amount, unit: 'skiver' })
  if (/^(stilk|stilke)\b|stilk\b/.test(n) && p.stk != null) return amount * (p.stk / 8)
  if (/^(knivspids|knivspidser)\b/.test(n) && p.pantry != null) return p.pantry
  return undefined
}

/** Færdig ret pr. kg, når den ikke kan prissættes ud fra kødet, fx tikka masala */
const LEFTOVER_KG = 100
/** Tilbehør pr. kg, fx ris, couscous eller kartoffelmos */
const SIDE_KG = 20
const LEFTOVER_EXTRA: Record<string, BasePrice> = { and: { kg: 90 } }

/** Find en pris, der passer på et helt ord ("teriyaki-kylling" → kylling), ikke midt i et ord ("saltimbocca" er ikke salt) */
const wordBase = (part: string): BasePrice | undefined => {
  const words = part.split(/[\s-]+/)
  for (const w of words) if (LEFTOVER_EXTRA[w]) return LEFTOVER_EXTRA[w]
  const k = keys.find((key) => words.some((w) => w.startsWith(key)) && base[key].pantry == null)
  if (!k) return undefined
  const l = learned[k]
  return l ? { ...base[k], ...l } : base[k]
}

/**
 * Rester skal koste det samme, som hvis man laver retten fra bunden. "and og ris" = 60 % and og 40 % ris,
 * så prisen ikke kun bliver risens
 */
function leftoverPrice(ing: Ingredient): number | undefined {
  const label = ing.leftover?.toLowerCase()
  if (!label || ing.amount == null || (ing.unit !== 'g' && ing.unit !== 'kg')) return undefined
  const grams = ing.unit === 'kg' ? ing.amount * 1000 : ing.amount
  const parts = label.replace(/^(en |et )?(hel|helt|hele) /, '').split(/\s+og\s+|,\s*/).filter(Boolean)
  return parts.reduce((sum, part, i) => {
    const g = grams * (parts.length === 1 ? 1 : i === 0 ? 0.6 : 0.4 / (parts.length - 1))
    const b = wordBase(part)
    const p = b ? priceWith(b, { name: part, amount: g, unit: 'g' }) : undefined
    return sum + (p ?? ((i === 0 ? LEFTOVER_KG : SIDE_KG) * g) / 1000)
  }, 0)
}

export function priceIngredient(ing: Ingredient, today = new Date().toISOString().slice(0, 10)): IngredientPrice {
  const label = ing.name
  const b = findBase(label)
  const unknown = ing.leftover ? LEFTOVER_UNKNOWN : DEFAULT_UNKNOWN
  const fromLeftover = ing.leftover ? leftoverPrice(ing) : undefined
  const conventional = fromLeftover ?? (b ? (measured(ing, b) ?? priceWith(b.price, ing) ?? unknown) : unknown)
  // Rester er allerede købt. Ellers lægges økologi-merprisen oven i
  const factor = ing.leftover ? 1 : organicFactor(label, organic)
  const normal = conventional * factor
  const found = findOffer(label, today)
  // Et almindeligt tilbud hjælper ikke, hvis I vil have varen økologisk
  const offer = found && (factor === 1 || /øko/i.test(`${found.title ?? ''} ${found.match}`)) ? found : undefined
  if (offer) {
    const p = priceWith(offerAsBase(offer, b?.price), ing)
    if (p != null && p < normal) return { price: p, known: true, onOffer: offer, normal }
  }
  return { price: normal, known: !!b, normal }
}

export interface RecipeCost {
  /** Hele retten som den står i opskriften */
  total: number
  perServing: number
  /** Spares på tilbud, for hele retten */
  saved: number
  onOffer: string[]
  unknown: string[]
  /** Pris pr. rest-ingrediens (samme rækkefølge som i opskriften), til fradrag når resterne findes */
  leftovers: { ing: Ingredient; price: number }[]
}

const costCache = new WeakMap<Recipe, { offers: Offer[]; learned: LearnedPrices; pantry: string[]; organic: OrganicLevel; cost: RecipeCost }>()

/** Det husstanden altid har hjemme (salt, olie …) tæller ikke med i prisen, ligesom på indkøbslisten */
let pantry: string[] = []
let organic: OrganicLevel = 0
/** Husstandens økologi-valg. Gør priserne højere for de varer, der skal være økologiske */
export const setPriceOrganic = (l: OrganicLevel | undefined) => {
  if ((l ?? 0) === organic) return
  organic = l ?? 0
  offerListeners.forEach((fn) => fn())
}
export const setPricePantry = (p: string[]) => {
  if (p === pantry) return
  pantry = p
  offerListeners.forEach((fn) => fn())
}
const atHome = (name: string) => {
  const n = name.toLowerCase().split(',')[0].trim()
  return pantry.some((q) => n === q || n.endsWith(' ' + q))
}

export function recipeCost(recipe: Recipe): RecipeCost {
  const hit = costCache.get(recipe)
  if (hit && hit.offers === offers && hit.learned === learned && hit.pantry === pantry && hit.organic === organic) return hit.cost
  let total = 0
  let saved = 0
  const onOffer: string[] = []
  const unknown: string[] = []
  const leftovers: { ing: Ingredient; price: number }[] = []
  for (const ing of recipe.ingredients) {
    if (!ing.leftover && atHome(ing.name)) continue
    const p = priceIngredient(ing)
    total += p.price
    if (ing.leftover) leftovers.push({ ing, price: p.price })
    saved += p.normal - p.price
    if (p.onOffer) onOffer.push(ing.name)
    if (!p.known && !ing.leftover) unknown.push(ing.name)
  }
  const cost = { total, perServing: total / (recipe.servings || 1), saved, onOffer, unknown, leftovers }
  costCache.set(recipe, { offers, learned, pantry, organic, cost })
  return cost
}

export interface CostLine {
  ing: Ingredient
  /** 0 hvis varen er en basisvare, I altid har */
  price: number
  atHome: boolean
  known: boolean
  onOffer?: Offer
  /** Prisen er med økologisk merpris */
  organic: boolean
}

/** Prisen ingrediens for ingrediens, til at forklare udregningen */
export function costLines(recipe: Recipe): CostLine[] {
  return recipe.ingredients.map((ing) => {
    if (!ing.leftover && atHome(ing.name)) return { ing, price: 0, atHome: true, known: true, organic: false }
    const p = priceIngredient(ing)
    return { ing, price: p.price, atHome: false, known: p.known || !!ing.leftover, onOffer: p.onOffer, organic: !ing.leftover && organicFactor(ing.name, organic) > 1 }
  })
}

/** Pris for en planlagt ret med et givet antal personer */
export const mealCost = (recipe: Recipe, servings: number) => recipeCost(recipe).perServing * servings

/**
 * Pris pr. person for en ret på en bestemt dag i madplanen. Rester tæller kun
 * med, hvis der ikke er lavet en ret, de kan komme fra, dagene før.
 */
export function perServingOn(recipe: Recipe, covered: (ing: Ingredient) => boolean): number {
  const c = recipeCost(recipe)
  const minus = c.leftovers.reduce((s, l) => s + (covered(l.ing) ? l.price : 0), 0)
  return (c.total - minus) / (recipe.servings || 1)
}

export const formatKr = (n: number) => `${Math.round(n).toLocaleString('da-DK')} kr.`
