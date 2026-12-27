// Ikoner til køkkener: flag for lande (flag-icons, MIT) og omrids for områder
// (Natural Earth via world-atlas, public domain/ISC; forenklet til 24x24)

const flagUrls = import.meta.glob('../assets/flags/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

/** Køkken (små bogstaver) → ISO-landekode for flaget */
const flags: Record<string, string> = {
  "dansk": "dk",
  "italiensk": "it",
  "fransk": "fr",
  "japansk": "jp",
  "indisk": "in",
  "thai": "th",
  "thailandsk": "th",
  "kinesisk": "cn",
  "amerikansk": "us",
  "tex-mex": "tex-mex",
  "vietnamesisk": "vn",
  "tyrkisk": "tr",
  "russisk": "ru",
  "peruviansk": "pe",
  "libanesisk": "lb",
  "koreansk": "kr",
  "indonesisk": "id",
  "græsk": "gr",
  "ungarsk": "hu",
  "portugisisk": "pt",
  "polsk": "pl",
  "persisk": "ir",
  "iransk": "ir",
  "marokkansk": "ma",
  "malaysisk": "my",
  "jamaicansk": "jm",
  "georgisk": "ge",
  "filippinsk": "ph",
  "etiopisk": "et",
  "brasiliansk": "br",
  "britisk": "gb",
  "engelsk": "gb",
  "spansk": "es",
  "mexicansk": "mx",
  "tysk": "de",
  "østrigsk": "at",
  "svensk": "se",
  "norsk": "no",
  "finsk": "fi",
  "islandsk": "is",
  "hollandsk": "nl",
  "belgisk": "be",
  "schweizisk": "ch",
  "irsk": "ie",
  "ukrainsk": "ua",
  "tjekkisk": "cz",
  "argentinsk": "ar",
  "chilensk": "cl",
  "colombiansk": "co",
  "cubansk": "cu",
  "venezuelansk": "ve",
  "albansk": "al",
  "sydafrikansk": "za",
  "srilankansk": "lk",
  "senegalesisk": "sn",
  "nigeriansk": "ng",
  "ghanesisk": "gh",
  "egyptisk": "eg",
  "tunesisk": "tn",
  "kenyansk": "ke",
  "tanzaniansk": "tz",
  "mozambikisk": "mz",
  "somalisk": "so",
  "pakistansk": "pk",
  "nepalesisk": "np",
  "burmesisk": "mm",
  "cambodjansk": "kh",
  "taiwanesisk": "tw",
  "afghansk": "af",
  "australsk": "au",
  "new zealandsk": "nz",
  "hawaiiansk": "us-hi",
  "fijiansk": "fj",
  "canadisk": "ca",
  "rumænsk": "ro",
  "bulgarsk": "bg",
  "serbisk": "rs",
  "kroatisk": "hr",
  "slovakisk": "sk",
  "singaporeansk": "sg",
  "uruguayansk": "uy",
  "litauisk": "lt",
  "lettisk": "lv",
  "estisk": "ee",
  "yemenitisk": "ye",
  "guatemalansk": "gt",
  "ecuadoriansk": "ec",
  "puertoricansk": "pr",
  "trinidadisk": "tt",
  "dominikansk": "do",
  "haitisk": "ht",
  "usbekisk": "uz",
  "armensk": "am",
  "aserbajdsjansk": "az",
  "israelsk": "il",
  "palæstinensisk": "ps",
  "jordansk": "jo",
  "syrisk": "sy",
  "irakisk": "iq",
  "samoansk": "ws"
}

/** Køkken (små bogstaver) → område */
const regionOf: Record<string, keyof typeof regionPaths> = {
  "afrikansk": "afrika",
  "vestafrikansk": "afrika",
  "nordafrikansk": "afrika",
  "balkan": "balkan",
  "mellemøstlig": "mellemoesten",
  "mellemøstligt": "mellemoesten",
  "arabisk": "mellemoesten",
  "levantinsk": "mellemoesten",
  "nordisk": "norden",
  "østeuropæisk": "oesteuropa",
  "østeuropa": "oesteuropa",
  "skandinavisk": "norden",
  "sydamerikansk": "sydamerika",
  "latinamerikansk": "sydamerika"
}

/** Omrids af områderne, tegnet i en 24x24 viewBox */
export const regionPaths = {
  "afrika": "M11.8,20.9L11.5,20.6L11.3,19.5L11.2,18.9L10.5,17.7L10.5,17.4L10.6,17L10.7,16.3L11,16L11.1,15.6L10.8,15L11,14.8L10.7,14.2L10.9,14.1L10.6,14.1L10.6,13.9L10.3,13.6L9.8,13L9.7,12.7L9.8,12.6L9.9,12.2L9.9,11.8L10,11.6L9.6,11.1L8.9,11.2L8.7,10.9L8.3,10.6L7.9,10.6L7.6,10.7L7.5,10.7L6.6,11.1L6.3,11L6.3,11L6.3,11L5.6,11L5,11.2L4.6,11L3.9,10.5L3.6,10.3L3.4,9.9L3.3,9.6L2.9,9.3L2.8,9L2.4,8.9L2.4,8.7L2.4,8.6L2.3,8.2L2.5,7.9L2.6,7.4L2.5,6.8L2.5,6.6L2.3,6.4L2.3,6.2L2.6,5.5L2.9,5.3L3.1,4.7L3.3,4.6L3.5,4.2L3.9,4L4.4,3.5L4.4,3L4.7,2.4L5.2,2.2L5.5,1.5L5.8,1.7L6.5,1.8L7.5,1.3L8.2,1.2L8.7,1.2L9,1.1L9.6,1.1L9.9,1L10.1,1.2L10.3,1.7L10,2.1L10.4,2.4L11.5,2.7L11.7,3.1L12.1,3.2L12.5,3.4L12.9,3.2L12.8,2.9L12.9,2.7L13.3,2.5L13.7,2.6L13.8,2.8L14.3,3L14.9,3.1L15.4,3.2L15.8,3L16.3,3.1L16.9,3.1L16.9,3.1L17.1,3.7L16.9,4.2L16.6,4L16.4,3.5L16.4,3.6L16.7,4.2L16.8,4.6L17.3,5.4L17.3,5.8L17.6,6L17.7,6.3L17.8,7L18.1,7.3L18.3,7.9L18.5,8.1L18.9,8.3L19.4,8.8L19.4,9.2L19.8,9.5L20.6,9.3L21.1,9.2L21.7,9.1L21.6,9.8L20.8,11.2L20.2,11.8L19.8,12.1L19.1,12.7L19,12.9L18.6,13.2L18.3,13.8L18.2,14.3L18.4,14.5L18.3,14.9L18.5,15.3L18.7,15.4L18.7,16.9L18.3,17.4L17.7,17.6L17.5,17.9L17.1,18.2L17.1,18.5L17.3,19.2L17.1,19.7L16.6,19.9L16.4,20.1L16.5,20.4L16.3,20.9L16.1,21.2L15.8,21.7L15.1,22.4L14.7,22.7L14.2,22.8L13.5,22.8L13.3,22.9L12.7,23L12.4,22.7L12.2,22.3L12.3,22ZM21.2,16L21.3,16.2L21.5,16.9L21.3,16.9L21.3,17.3L21.2,17.8L20.6,19.7L20,20L19.7,19.8L19.5,18.9L19.8,18.2L19.7,17.5L19.8,17.1L20.3,17L20.7,16.7L20.8,16.4L21,16.3L21,16Z",
  "balkan": "M14.3,6.2L15,6.9L18.1,7.3L20.3,6.3L22.4,7.2L20.9,9.6L21.6,10.5L19.3,11L18.9,12.8L17.6,12.3L15.7,12.8L14.1,14.1L15.1,15.4L14.1,16.1L16,17.2L16.1,18.2L14.7,17.9L14.7,19.4L13.8,20.3L12.1,18L12,17L10.5,14.7L9.6,12.9L9.6,10.7L8.4,9.6L7.3,8.8L7.1,8.7L4.9,7.6L3.7,6.2L3.4,4.6L2.1,5L1.6,3.7L1.8,3.6L1.8,1.7L2.9,1.9L5.1,1L5.7,1.7L7.5,3.2L9,2.9L10.8,2.5L12.4,5ZM15.8,22L19.2,22.8L17.2,23Z",
  "mellemoesten": "M6.3,11.2L6.3,11.3L5.9,10.1L5.8,10L6,9.8L6.4,8.8L6.9,7.7L6.8,6.7L6.9,6L6.1,6.1L5,6.7L4.1,6.1L3.7,6L3.2,6.6L2.8,6.2L1.9,5.8L1.4,4.2L1,4.1L1.4,3.4L2.8,3.3L3.3,3.1L2.9,2.7L4.1,2.8L5.4,2.1L6.9,2.4L7.2,2.7L8.3,3L9.4,2.9L10.2,2.5L10.9,2.4L11.3,2.8L11.5,3.5L12.1,3.9L12.1,3.9L12.9,4.5L13.1,4.5L13.9,3.9L14,4.6L14.5,4.9L14.7,5.4L15.9,6.1L17.6,6.1L17.5,5.7L19,5L20.7,5.6L21.3,6.2L21.8,6.2L21.9,7L21.4,8.1L21.6,9.9L22.2,10.4L21.6,11L22.2,11.9L22.8,12.1L23,13.2L22.2,13.4L22.1,14.1L20.6,14L19.5,13.7L19.3,13L19,12.8L18.1,13.2L17.4,13.1L16,12.2L15.2,10.8L14.3,10.9L14,10.9L14.3,11.9L14.5,12.5L15.2,13.1L15.2,13.5L15.7,14.4L15.9,13.5L16.1,14.2L15.9,14.5L16.1,14.7L16.3,14.9L17.5,14.9L18.8,13.6L18.9,13.8L19,14.3L19.5,15L20.3,15.1L21,16.1L20.2,17.2L20,17.1L19.8,18.1L19.1,18.4L18.9,18.8L18.4,18.8L18.2,19.3L17,19.6L16.6,19.8L16.5,20.2L14.8,20.8L14.4,21.2L12.6,21.6L12.3,21.9L11.3,21.9L10.9,20.2L10.9,19.7L10.3,18.8L9.7,17.6L9,17.1L8.7,16.6L8.7,15.7L8.3,15L7.8,14.7L7.6,14.1L6.4,12.3L6.1,12.2L6.3,11.4ZM2.2,2.1L2.6,2.9L1,3.1L1.2,2.3Z",
  "norden": "M18.4,4.5L18.2,5.9L19,6.7L18.4,7.8L18.9,9.1L18.8,10.7L19.3,12L19,12.4L19.9,13.6L18.5,15.6L17.7,16.5L16.4,16.8L14.8,17.4L14.6,16.7L13.9,16.5L14,15.2L13.7,13.9L15.7,11L16.2,10.9L16.2,10L15.5,9.5L14.4,9.5L13.7,10.9L13.9,11.4L13.5,12.2L11.7,13.6L11.3,15.1L11.4,16.3L11.8,16.5L12.4,17.5L12,18.2L11.1,18.8L10.9,20.5L10.6,21.5L9.8,21.6L9.5,22.3L8.7,22.3L8.5,20.7L7.8,19L7.8,18.3L7.4,17.7L6.1,19.2L5.5,19.5L4.4,18.9L4.1,17.6L4.2,15.8L4.1,14.5L5.9,13.3L6.1,12.7L6.8,12.6L7.4,11.5L7.9,11L8.9,8.9L8.9,8.3L10,6.8L10,6.2L11.4,4.9L12.5,3.2L14.1,2.8L13.8,2.4L15,2.4L15.9,1L16.5,1.3L16,2.6L16.9,1.2L17,2.1L18,1.1L17.9,2.3L18.5,1.3L19.6,2.3L18.8,2.9L19.5,3.2ZM8.6,21.9L8.1,23L7.6,22L8.6,21.6ZM6.9,22.9L6.2,22.9L5.9,22.1L5.9,21.1L6.2,20.5L7.3,19.8L7.2,21L7.5,21.1L6.8,22.2Z",
  "oesteuropa": "M13.3,22.3L12.1,22.5L11.3,23L10.7,22.7L9.5,22.9L9.1,21.9L9.6,21L9.4,19.9L8.3,19.3L7.5,18L6.5,18.2L5.7,18.3L4.7,17.5L4.4,17.1L5.2,15.9L5,15.2L3.6,14.8L2.7,15L1.8,14.2L1.7,13.2L3.4,12.6L3.3,10.6L2.9,10.1L3,9.1L3,8.9L3,8.8L6.1,7.7L7,8.1L9.4,8.3L9.2,7.4L8.3,7.1L8.1,6L8.1,5L8.6,4L9.2,3.8L10.1,4.8L10.6,4.3L10.6,3.6L9.9,1.7L11.5,1L13.3,1.2L12.9,2.2L13.1,3.6L12.8,4L13.4,5.9L15.5,6.7L15.4,7.7L16.1,9L16.8,9.6L15.9,9.7L16.1,11.1L17.6,10.8L18.1,11.5L18,12.1L18.6,12.2L18.9,13L19.8,13.4L20.4,13.1L22.3,14.1L22.1,16.1L21,16.4L21,16.9L19.2,17.4L18.4,17.9L18.6,18.4L17.5,18L16.1,17.7L16.7,17.4L15.4,17.5L14.6,18.9L13.8,20.5L12.9,21.8Z",
  "sydamerika": "M12.2,2.9L12.3,2.8L13.1,2.9L13.1,3L13,3.1L13.1,3.5L13,3.8L13.4,3.9L13.8,3.4L13.9,3.4L14.1,4L14.3,4.2L13.9,4.5L13.7,4.9L14,4.8L14.1,5.1L14.5,5L14.8,4.7L15,4.7L15.6,4.9L15.8,5.1L15.7,5.4L16.1,5.2L16.7,5.3L17.1,5.3L17.5,5.5L17.8,5.9L18.3,5.9L18.5,6.5L18.4,7L17.9,7.5L17.5,8.1L17.4,8.1L17.3,8.3L17.4,9L17.3,9.5L17.1,10L16.8,10.5L16.7,10.8L16.5,11.1L15.7,11.1L15.5,11.4L15.1,11.5L14.7,12L14.6,12.8L14.3,13.1L14.2,13.4L13.9,13.4L13.7,13.7L13.5,14.3L13.3,14.5L13.2,14.7L12.9,14.9L12.5,14.9L12.1,14.8L11.9,14.6L12,14.1L11.9,14.5L11.9,14.8L12.2,15L12.2,15.3L12.4,15.6L12.1,16L11.5,16.3L11,16.4L10.9,16.5L10.8,17L10.4,17.1L10,17L10,17.4L10.4,17.8L10,18.1L9.9,18.6L9.5,18.7L9.3,19.2L9.6,19.4L9.8,19.5L9.8,19.8L9.3,20.4L9.3,20.6L9,20.9L8.9,21.1L9.1,21.7L8.9,21.7L8.4,21.9L8.4,22.4L8.1,22.3L8.3,21.9L8,22.2L7.5,21.9L7.5,21.6L7.8,21.6L7.5,21.4L7.6,21.3L7.2,21L7.4,20.7L7.4,19.7L7.5,19.5L7.2,19.3L7.2,19L7.5,19.1L7.9,18.4L7.7,18.3L7.9,17.3L7.6,17.4L7.6,17.1L7.8,16.4L7.6,15.9L7.8,15.7L8.2,14.5L8.3,14.1L8.2,13.5L8.5,11.8L8.5,11.1L8.6,10.7L8.5,9.7L8.2,9.4L7.2,8.9L6.9,8.4L6.9,8.3L6.5,7.7L6.1,6.8L5.8,6.4L5.5,6.2L5.6,6.1L5.5,5.7L5.8,5.4L5.6,4.8L5.8,4.5L5.8,4.3L6.2,4.1L6.3,3.9L6.5,3.7L6.6,3.4L6.6,2.7L6.5,2.5L6.6,2.2L6.6,2.1L6.7,2.1L7.1,1.8L7.1,1.5L7.3,1.4L7.7,1.3L8.2,1L8.3,1.2L8.1,1.3L8.2,1.5L8.1,1.7L8.2,2L8.4,1.8L8.2,1.4L8.8,1.3L9.1,1.4L9.2,1.5L9.7,1.5L10.1,1.7L10.4,1.5L10.6,1.5L10.8,1.8L11,1.7L11.2,1.9L11.1,2.1L11.4,2.1L11.7,2.2L12.2,2.8ZM9,22.9L8.5,22.9L8.2,22.7L8.9,22.7L8.6,22.4L8.8,22.3L8.5,22.1L8.8,21.8L9,21.9L9.1,22.2L9.7,22.8L10,22.8L9.6,23ZM14.4,4.6L14.7,4.6L14.5,4.9L14.1,5L14.1,4.6Z"
}

export type CuisineIconInfo = { kind: 'flag'; url: string } | { kind: 'region'; path: string } | { kind: 'none' }

export function cuisineIcon(cuisine: string): CuisineIconInfo {
  const k = cuisine.trim().toLowerCase()
  const code = flags[k]
  const url = code && flagUrls[`../assets/flags/${code}.svg`]
  if (url) return { kind: 'flag', url }
  const region = regionOf[k]
  if (region) return { kind: 'region', path: regionPaths[region] }
  return { kind: 'none' }
}
