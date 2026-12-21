import type { Recipe } from '../types'

/**
 * Rester-retter fra jeres 2027-plan (fx "Pasta med mørbradgryde-rester"). De giver kun mening
 * dagen efter grundretten, så de står i madplanen, men vises ikke under Opskrifter og
 * foreslås ikke af sig selv.
 */
export const isLeftoverDish = (r: Recipe) => r.tags.includes('rester')
