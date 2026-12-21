const palette = ['#e8a33d', '#d96c4f', '#5b8c6a', '#4f7cac', '#9b6bb0', '#c4874a', '#3f9c9a', '#b65a7a', '#7a8b3d']

export const cuisineColor = (cuisine: string) => {
  let h = 0
  for (const c of cuisine) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return palette[h % palette.length]
}

export const commonCuisines = ['Dansk', 'Nordisk', 'Italiensk', 'Fransk', 'Spansk', 'Græsk', 'Mellemøstlig', 'Indisk', 'Thai', 'Kinesisk', 'Japansk', 'Koreansk', 'Vietnamesisk', 'Mexicansk', 'Amerikansk']
