/** Farve efter tid: kort tid er mørkegrøn, lang tid mørkerød. Widgetten har de samme farver i res/values/widget_colors.xml */
export const timeSteps: { max: number; color: string; label: string }[] = [
  { max: 20, color: '#1E6B34', label: 'hurtig' },
  { max: 35, color: '#4F7F1F', label: 'ret hurtig' },
  { max: 50, color: '#8A6A0A', label: 'mellem' },
  { max: 90, color: '#A8481A', label: 'tager tid' },
  { max: Infinity, color: '#8E1B1B', label: 'lang tid' },
]

/** 45 → "45 min", 100 → "1½ t", 150 → "2½ t", 240 → "4 t" */
export const timeLabel = (minutes: number) => {
  if (minutes < 90) return `${minutes} min`
  const h = Math.round(minutes / 30) / 2
  return `${Math.floor(h)}${h % 1 ? '½' : ''} t`
}

export const timeColor = (minutes: number) => timeSteps.find((s) => minutes <= s.max)!
