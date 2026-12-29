import type { Recipe } from '../types'

/**
 * Fotos af retterne fra Wikimedia Commons (frit licenserede: CC BY, CC BY-SA, CC0 eller public domain).
 * Billederne ligger ikke i appen; de hentes direkte fra upload.wikimedia.org i passende størrelse
 * og gemmes af service workeren. Fotograf og licens vises under billedet i opskriften (PhotoCredit).
 * Retter uden et godt match beholder ingrediens-ikonet.
 *
 * Genereret med et engangsscript, der søgte på Commons og hvor hvert billede er gennemset.
 * file = stien under /wikipedia/commons/, w = originalens bredde, similar = en lignende ret, ikke præcis den samme.
 */
export interface CommonsPhoto {
  file: string
  w: number
  by: string
  lic: string
  similar?: boolean
}

/**
 * Husstandens egne billeder af retterne (fx AI-genererede i Hapzers faste stil), som ligger i appen
 * under public/recipe-photos/<opskrift-id>.webp. Tilføj opskriftens id her, når billedet er lagt ind.
 * De går forud for Wikimedia-fotoene.
 */
export const LOCAL_PHOTOS: readonly string[] = [
  'hz-v-grillet-kebab-med-tabouleh-yoghurt-mynte-og-flad',
  'hz-hornfisk-grill-ramsloeg',
  'hz-v-grillet-fisk-med-chermoula-couscous-og-foraarsgr',
  'hz-v-grillede-courgetter-bearnaise-og-svinemoerbrad-m',
  'hz-gnocchi-tomat',
  'hz-v-gnocchi-med-salviesmoer-fennikel-urter-og-sproed',
  'hz-rosenkaal-gnocchi',
  'hz-gnocchi-salvie-smoer',
  'hz-hamburgerryg-floedekartofler',
  'hz-ghormeh-sabzi-lam',
  'hz-schweinebaeckchen',
  'hz-v-gazpacho-paa-beder-med-broed-aeg-rejer-og-krydde',
  'hz-v-gazpacho-med-roastbeef-ostebroed-agurk-tomat-og',
  'hz-v-gazpacho-med-broed-kogt-aeg-rejer-og-agurk',
  'hz-gazpacho',
  'hz-gambas-al-ajillo',
  'hz-indonesisk-gado-gado',
  'hz-ga-xao-sa-ot',
  'hz-faarikaal',
  'hz-v-fyldte-peberfrugter-med-hakket-kylling-ingefaer',
  'hz-fuldkornspizza-squash',
  'hz-vietnamesiske-ruller',
  'hz-frikadeller',
  'hz-v-fried-rice-med-kaal-aeg-rejer-bacon-og-okonomiya',
  'hz-v-fried-rice-med-and-aeg-kaal-ris-og-sproedt-groen',
  'hz-omelet-fines-herbes',
  'hz-linsesalat-gedeost',
  'hz-frango-piri-piri',
  'hz-foraarslam-asparges',
  'hz-v-floedelegeret-aspargessuppe-med-pulled-chicken',
  'hz-v-flaeskestegssandwich-med-roedkaal-agurkesalat-og',
  'hz-v-flaeskesteg-med-roedkaalssalat-kartofler-og-brun',
  'hz-flaeskesteg',
  'hz-fleskepannekaker',
  'hz-v-flanksteal-og-risotto-med-bacon-og-kaal',
  'hz-v-flanksteak-med-chimichurri-guacamole-og-sweet-po',
  'hz-fisketacos-torsk',
  'hz-fiske-tacos',
  'hz-v-fisketacos-med-chermoula-couscous-slaw-og-lime',
  'hz-fiskegratin-spinat',
  'hz-fiskefrikadeller',
  'hz-fiskeburger-torsk',
  'hz-fish-pie',
  'hz-fish-n-chips-roedspaette',
  'hz-filippinsk-adobo',
  'hz-v-fergese-med-spinat-burek-og-kylling',
  'hz-fegatini-salvia',
  'hz-fattoush-halloumi',
  'hz-libanesisk-fattoush',
  'hz-fasolada',
  'hz-v-falafler-af-roede-linser-og-blomkaal-med-raita-c',
  'hz-v-etiopisk-gryderet-med-oksekoed-linser-og-ris',
  'hz-falafel',
  'hz-v-entrecote-med-svampe-risotto',
  'hz-entrecote-sauce-vierge',
  'hz-enchiladas-verdes',
  'hz-enchiladas-groent',
  'hz-v-dhal-wraps-eller-quesadillas-med-ris-ost-kaal-og',
  'hz-v-dhal-makhani-med-ris-yoghurt-og-sproed-kaal',
  'hz-dan-dan-nudler',
  'hz-dal',
  'hz-dakgalbi',
  'hz-v-cubanske-rice-bowls-med-mojo-pork-boenner-majs-l',
  'hz-v-cubansk-tortilla-soup-med-mojo-pork-boenner-majs',
  'hz-v-cuban-mojo-pork-med-ris-boenner-og-citrus-kaal',
  'hz-csirkepaprikas',
  'hz-croque-monsieur',
  'hz-v-cremet-aertesuppe-med-nye-kartofler-urter-og-fri',
  'hz-v-cremet-tomatsuppe-med-kylling-og-ris',
  'hz-v-cremet-pasta-med-kylling-og-soltoerrede-tomater',
  'hz-v-cremet-lakse-og-aspargessuppe-med-kartofler-og-d',
  'hz-rodfrugtsuppe',
  'hz-champignonsuppe-croutoner',
  'hz-v-cremet-asparges-og-kyllingesuppe-med-ris-og-mole',
  'hz-v-cottage-pie-med-colcannon-og-groent',
  'hz-crab-louie',
  'hz-v-creamy-mustard-chicken-stew-med-kartofler-og-vin',
  'hz-coquilles-saint-jacques',
  'hz-coq-au-vin',
  'hz-chili-con-carne',
  'hz-confit-de-canard',
  'hz-v-colcannon-og-fisk',
  'hz-cobb-salad',
  'hz-chow-mein',
  'hz-choucroute-garnie',
  'hz-v-chingri-malai-curry-med-tigerrejer-kokos-ris-og',
  'hz-chili-sin-carne',
  'hz-v-chili-con-carne-paa-oksebov-med-boenner-og-ris',
  'hz-chicken-katsu',
  'hz-chiles-rellenos',
  'hz-chilaquiles',
  'hz-v-chicken-tikka-masala-med-ris-og-agurke-yoghurt',
  'hz-v-chicken-saag-taerte',
  'hz-v-chicken-saag-med-ris',
  'hz-v-chicken-pastilla-med-salat-og-yoghurt',
  'hz-v-chicken-milanesa-med-chimichurri-og-noquis',
  'hz-v-chicken-biryani-med-raita-og-groent',
  'hz-chana-masala',
  'hz-chakhokhbili',
  'hz-carrilleras-vino-tinto',
  'hz-carnitas',
  'hz-caldo-verde',
  'hz-caesarsalat-kylling',
  'hz-ca-kho',
  'hz-boenneburger-roedbede',
  'hz-butternut-squash-soup',
  'hz-burrito-bowl-kylling',
  'hz-cacio-e-pepe',
  'hz-buffalo-wings',
  'hz-braendenaeldesuppe-aeg',
  'hz-lammeskank-boenner',
  'hz-bradepande-rosenkaal-poelse',
  'hz-bossam',
  'hz-bobotie',
  'hz-bo-luc-lac',
  'hz-bliny-stenbiderrogn',
  'hz-blanquette-de-veau',
  'hz-benloese-fugle',
  'hz-v-beef-rendang-med-ris-agurk-lime-og-sproedt-groen',
  'hz-banh-mi',
  'hz-bangers-and-mash',
  'hz-gule-beder-gedeost',
  'hz-torsk-porrestuvning',
  'hz-bacalhau-a-bras',
  'hz-v-sicilianske-risboller-arancini',
  'hz-apple-cider-pork-chops',
  'hz-andebryst-teriyaki-soba',
  'hz-andebryst-appelsin',
  'hz-aloo-gobi',
  'hz-almejas-marinera',
  'hz-albondigas',
  'hz-ajo-blanco',
  'hz-aji-de-gallina',
  'hz-aeg-i-karry',
  'hz-stuvet-spinat-aeg',
  'hz-patatas-a-lo-pobre',
  'hz-sopa-de-fideo',
  'hz-fakes',
  'hz-koshari',
  'hz-cilbir',
  'hz-khichdi',
  'hz-anda-curry',
  'hz-xihongshi-chao-jidan',
  'hz-frittata-di-spaghetti',
  'hz-pasta-e-piselli',
  'hz-pasta-e-patate',
  'hz-pasta-al-pomodoro',
  'hz-andesteg',
  'hz-bibimbap',
  'hz-biksemad',
  'hz-blomkaalskarry',
  'hz-brasiliansk-moqueca',
  'hz-brændende-kaerlighed',
  'hz-burritos',
  'hz-butter-chicken',
  'hz-sej-groentsager',
  'hz-soed-kartoffel-tacos',
  'hz-v-albansk-kyllinge-og-spinatsuppe-med-broed-og-cit',
  'hz-v-and-med-brunede-kartofler-roedkaal-sauce',
  'hz-v-and-og-braiseret-spidskaal-med-kartofler',
  'hz-v-ande-og-ris-suppe-med-foraarsloeg-urter-og-citru',
  'hz-v-andesandwich-med-roedkaal-agurkesalat-og-brun-so',
  'hz-v-arayes-med-kibbeh-fyld-babaganoush-og-sproed-kaa',
  'hz-v-arayes-med-kofte-rester-yoghurt-roedkaal-og-sylt',
  'hz-v-arroz-de-pato-med-salat-og-appelsin',
  'hz-v-bahn-bao-med-hoisin-kylling-agurk-og-foraarsloeg',
  'hz-v-bahn-mi-med-hoisin-kylling-syltet-groent-og-kori',
  'hz-v-bao-eller-wraps-med-hoisin-kyllingefyld-agurk-og',
  'hz-v-baskisk-kyllingesuppe-med-ris-tomat-peberfrugt-o',
  'hz-v-biksemad-med-flaeskesteg-nye-kartofler-og-spejla',
  'hz-v-biryani-samosa-pie-eller-krydret-risfad-med-yogh',
  'hz-v-blomkaals-tikka-masala',
  'hz-v-blomkaalscouscous-med-mynte-tartarsauce-og-kylli',
  'hz-v-blomkaalspizza',
  'hz-v-bobotie-med-ris-aeble-karry-og-kaalsalat',
  'hz-v-boef-stroganoff-med-ris',
  'hz-v-boeffer-med-persillerod-og-gulerodspure',
  'hz-v-boeuf-bourguignon-med-kartoffelmos',
  'hz-v-boller-i-karry-med-blomkaalsris',
  'hz-v-braiserede-svinekaeber-med-hasselback-kartofler',
  'hz-v-braiseret-oksebov-med-pommes-duchesse-og-groent',
  'hz-v-bulgogi-bao-eller-wraps-med-kaalslaw-og-hoisin',
  'hz-v-butter-chicken-med-ris-og-agurke-yoghurt',
  'hz-v-butter-chicken-nachos-med-boenner-ost-og-groent',
  'hz-v-ceviche-med-avocado-nachos-majs-og-sproed-salat',
  'hz-v-char-siu-paa-svinekoed-med-ris-kaal-og-lynsyltet',
  'hz-v-japansk-ramen-med-and-spidskaal-nudler-og-aeg',
  'hz-v-kofte-med-bulgur-yoghurt-og-kaalsalat',
  'hz-v-marry-me-chicken-pasta',
  'hz-yakisoba',
  'hz-boil-up',
  'hz-stamppot-boerenkool',
  'hz-blomkaalssuppe-rugbroed',
  'hz-bigos',
  'hz-bigoli-in-salsa',
  'hz-besan-chilla',
  'hz-laks-belugalinser',
  'hz-bacon-and-cabbage',
  'hz-backhendl',
  'hz-aussie-meat-pie',
  'hz-arepas-reina-pepiada',
  'hz-amok-trey',
  'hz-aloo-paratha',
  'hz-ajiaco',
  'hz-doro-wat',
  'hz-dal-tadka-brune-ris',
  'hz-dal-bhat',
  'hz-crab-rangoon',
  'hz-chivito',
  'hz-chicons-au-gratin',
  'hz-chicken-parma',
  'hz-chicken-karahi',
  'hz-chakalaka-pap',
  'hz-cepelinai',
  'hz-bunny-chow',
  'hz-bryndzove-halusky',
  'hz-buttermilk-fried-chicken',
  'hz-bouchees-a-la-reine',
  'hz-borsjtj-ukrainsk',
  'hz-habas-con-jamon',
  'hz-gyudon',
  'hz-golabki',
  'hz-goi-cuon-bo',
  'hz-giouvetsi',
  'hz-hachis-parmentier',
  'hz-waterzooi',
  'hz-galinha-zambeziana',
  'hz-galette-complete',
  'hz-fusilli-broccoli-salsiccia',
  'hz-fusilli-pesto-trapanese',
  'hz-ful-medames',
  'hz-feijoada-transmontana',
  'hz-erwtensoep',
  'hz-dublin-coddle',
  'hz-helleflynder-misosmoer',
  'hz-helleflynder-brunet-smoer',
  'hz-helbagt-knoldselleri',
  'hz-hel-kylling-rodfrugter-groenkaal',
  'hz-blomkaal-tahin-lam',
  'hz-hirschmedaillons',
  'hz-v-hel-kylling-med-rodfrugter',
  'hz-v-hel-kylling-med-pommes-frites-bearnaise-og-tomat',
  'hz-v-hel-kylling-med-nye-kartofler-asparges-og-urtesm',
  'hz-hawawshi',
  'hz-harira-lam',
  'hz-hangi',
  'hz-halloumi-salat',
  'hz-hakkeboef-loeg',
  'hz-hainanese-chicken-rice',
  'hz-barbabietole-burrata',
  'hz-v-hvid-pizza-med-kylling-spinat-og-ost',
  'hz-v-injera-ish-pandekager-wraps-med-etiopisk-grydere',
  'hz-imam-bayildi',
  'hz-hutspot-klapstuk',
  'hz-fagioli-e-tonno',
  'hz-huevos-rancheros',
  'hz-hortopita',
  'hz-hornfisk-ovn-tomat',
  'hz-hong-you-chao-shou',
  'hz-hjortefilet-kantareller',
  'hz-hjortefilet-brombaer',
  'hz-ravioli-ricotta',
  'hz-pizza',
  'hz-burger',
  'hz-kadhi-pakora',
  'hz-kabuli-pulao',
  'hz-kabocha-korokke',
  'hz-jaegerschnitzel',
  'hz-kaeng-phet-pet-yang',
  'hz-v-julefrokosttallerken-med-and-flaeskesteg-fiskefi',
  'hz-jordskoksuppe-bacon',
  'hz-joojeh-kabab',
  'hz-jomfruhummer-hvidloegssmoer',
  'hz-v-jollof-rice-med-yassa-kylling-groent-og-sproed-t',
  'hz-jiaozi',
  'hz-jamaicansk-jerk-kylling',
  'hz-japchae',
  'hz-jambalaya',
  'hz-irish-stew',
  'hz-pad-kra-pao',
  'hz-larb-moo',
  'hz-pad-see-ew',
  'hz-tom-kha-kylling-majs',
  'hz-pad-thai',
  'hz-khao-soi',
]

/** Retter, der låner et andet billede, fordi de ligner hinanden: opskrift → opskrift med billede */
export const SHARED_PHOTOS: Readonly<Record<string, string>> = {
  'hz-v-arayes-med-kofte-rester-yoghurt-kaal-og-syltede': 'hz-v-arayes-med-kofte-rester-yoghurt-roedkaal-og-sylt',
  'hz-v-arayes-med-kofte-rester-babaganoush-og-salat': 'hz-v-arayes-med-kofte-rester-yoghurt-roedkaal-og-sylt',
}
const local = new Set(LOCAL_PHOTOS)

export type RecipePhoto = ({ kind: 'local'; src: string } | ({ kind: 'commons' } & CommonsPhoto))

const photos: Record<string, CommonsPhoto> = {
}

/** Opskriftens id → foto-nøgle. Flere retter kan dele et foto. */
const byRecipe: Record<string, string> = {
}

const BASE = 'https://upload.wikimedia.org/wikipedia/commons/'
/** Wikimedias faste thumbnail-bredder (andre bredder bliver afvist eller er langsomme) */
const WIDTHS = [120, 250, 330, 500, 960]

export function photoFor(recipe: Pick<Recipe, 'id'>): RecipePhoto | undefined {
  const own = local.has(recipe.id) ? recipe.id : SHARED_PHOTOS[recipe.id]
  if (own && local.has(own)) return { kind: 'local', src: `${import.meta.env.BASE_URL}recipe-photos/${own}.webp` }
  const key = byRecipe[recipe.id]
  return key ? { kind: 'commons', ...photos[key] } : undefined
}

/** En adresse der er ens for samme billede, til at huske om det fejlede */
export const photoId = (p: RecipePhoto) => (p.kind === 'local' ? p.src : p.file)

export function photoSrc(p: RecipePhoto, width: number): string {
  if (p.kind === 'local') return p.src
  if (width >= p.w) return BASE + encodePath(p.file)
  const name = p.file.slice(p.file.lastIndexOf('/') + 1)
  return `${BASE}thumb/${encodePath(p.file)}/${width}px-${encodeURIComponent(name)}`
}

export function photoSrcSet(p: RecipePhoto): string | undefined {
  if (p.kind === 'local') return undefined
  const ws = WIDTHS.filter((w) => w < p.w)
  return [...ws.map((w) => `${photoSrc(p, w)} ${w}w`), ...(ws.length < WIDTHS.length ? [`${photoSrc(p, p.w)} ${p.w}w`] : [])].join(', ')
}

export function photoPage(p: CommonsPhoto): string {
  return 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(p.file.slice(p.file.lastIndexOf('/') + 1))
}

const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/')
