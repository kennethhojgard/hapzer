/** Listen, en opskrift blev åbnet fra (fx de viste retter i Opskrifter), så man kan swipe til næste og forrige ret.
 *  Sættes lige før åbningen og hentes (og tømmes) af App, så åbninger andre steder fra ikke får en gammel liste. */
let list: string[] = []

export function setRecipeList(ids: string[]) {
  list = ids
}

export function takeRecipeList(): string[] {
  const l = list
  list = []
  return l
}
