// A cut releases when the blade crosses the firing lane. The wave's
// tangent is measured clockwise in the unrotated playfield.
export const cutRelease = .37
export const lashContact = .54
export const cutAngles = [-.50, .50, 0] as const

export function dragonBlend(fold:number, reduced:boolean) {
  return reduced ? Number(fold>=.5) : fold*fold*(3-2*fold)
}
