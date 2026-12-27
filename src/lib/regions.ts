// Områder til filteret i Opskrifter: hvert køkken hører til ét område

export interface Region {
  id: string
  label: string
  cuisines: string[]
}

export const REGIONS: Region[] = [
  { id: 'norden', label: 'Norden', cuisines: ['Dansk', 'Nordisk', 'Svensk', 'Norsk', 'Finsk', 'Islandsk', 'Skandinavisk'] },
  { id: 'vesteuropa', label: 'Vesteuropa', cuisines: ['Fransk', 'Britisk', 'Engelsk', 'Irsk', 'Tysk', 'Østrigsk', 'Hollandsk', 'Belgisk', 'Schweizisk'] },
  { id: 'sydeuropa', label: 'Sydeuropa', cuisines: ['Italiensk', 'Spansk', 'Portugisisk', 'Græsk'] },
  { id: 'oesteuropa', label: 'Østeuropa, Baltikum og Balkan', cuisines: ['Polsk', 'Russisk', 'Ungarsk', 'Ukrainsk', 'Tjekkisk', 'Litauisk', 'Lettisk', 'Estisk', 'Slovakisk', 'Rumænsk', 'Bulgarsk', 'Serbisk', 'Kroatisk', 'Østeuropæisk', 'Østeuropa', 'Balkan', 'Albansk'] },
  { id: 'kaukasus', label: 'Kaukasus og Centralasien', cuisines: ['Georgisk', 'Armensk', 'Aserbajdsjansk', 'Usbekisk'] },
  { id: 'mellemoesten', label: 'Mellemøsten', cuisines: ['Tyrkisk', 'Libanesisk', 'Persisk', 'Iransk', 'Mellemøstlig', 'Mellemøstligt', 'Arabisk', 'Levantinsk', 'Israelsk', 'Palæstinensisk', 'Jordansk', 'Syrisk', 'Irakisk', 'Yemenitisk'] },
  { id: 'nordafrika', label: 'Nordafrika', cuisines: ['Marokkansk', 'Egyptisk', 'Tunesisk', 'Nordafrikansk'] },
  { id: 'vestafrika', label: 'Vestafrika', cuisines: ['Vestafrikansk', 'Senegalesisk', 'Nigeriansk', 'Ghanesisk'] },
  { id: 'oestafrika', label: 'Østafrika', cuisines: ['Etiopisk', 'Kenyansk', 'Tanzaniansk', 'Somalisk'] },
  { id: 'sydafrika', label: 'Det sydlige Afrika', cuisines: ['Sydafrikansk', 'Mozambikisk', 'Afrikansk'] },
  { id: 'sydasien', label: 'Sydasien', cuisines: ['Indisk', 'Pakistansk', 'Nepalesisk', 'Srilankansk', 'Afghansk'] },
  { id: 'oestasien', label: 'Østasien', cuisines: ['Japansk', 'Kinesisk', 'Koreansk', 'Taiwanesisk'] },
  { id: 'sydoestasien', label: 'Sydøstasien', cuisines: ['Thai', 'Thailandsk', 'Vietnamesisk', 'Indonesisk', 'Filippinsk', 'Malaysisk', 'Burmesisk', 'Cambodjansk', 'Singaporeansk'] },
  { id: 'nordamerika', label: 'Nordamerika', cuisines: ['Amerikansk', 'Tex-Mex', 'Canadisk'] },
  { id: 'oceanien', label: 'Oceanien', cuisines: ['Australsk', 'New Zealandsk', 'Hawaiiansk', 'Fijiansk', 'Samoansk'] },
  { id: 'latinamerika', label: 'Latinamerika og Caribien', cuisines: ['Mexicansk', 'Peruviansk', 'Argentinsk', 'Brasiliansk', 'Cubansk', 'Jamaicansk', 'Chilensk', 'Colombiansk', 'Venezuelansk', 'Ecuadoriansk', 'Uruguayansk', 'Guatemalansk', 'Puertoricansk', 'Dominikansk', 'Haitisk', 'Trinidadisk', 'Sydamerikansk', 'Latinamerikansk'] },
]

const byCuisine = new Map(REGIONS.flatMap((r) => r.cuisines.map((c) => [c.toLowerCase(), r] as const)))
export const OTHER: Region = { id: 'andet', label: 'Andet', cuisines: [] }

/** Området, et køkken hører til */
export const regionOf = (cuisine: string): Region => byCuisine.get(cuisine.trim().toLowerCase()) ?? OTHER
