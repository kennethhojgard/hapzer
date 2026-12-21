import type { Recipe } from '../types'

/**
 * Rester-retter, dvs. retter med "rester" i navnet (fx "Pasta med mørbradgryde-rester").
 * De giver kun mening dagen efter grundretten, så de står i madplanen, men vises ikke
 * under Opskrifter og foreslås ikke af sig selv.
 */
export const isLeftoverDish = (r: Recipe) => /rester/i.test(r.title)
