// A cut releases when the blade crosses the firing lane. The wave's
// tangent is measured clockwise in the unrotated playfield.
export const cutRelease = .37
export const lashContact = .54
export const cutAngles = [-.50, .50, 0] as const

export function dragonBlend(fold:number, reduced:boolean) {
  return reduced ? Number(fold>=.5) : fold*fold*(3-2*fold)
}

// Rest pose in hull units. Keep the waist seam, hip sockets and the fold
// solver in the same coordinate frame as the rigid armor panels.
export const epyonJoints = { belt:42, neck:45, hip:34, thighLength:58, shinLength:70 } as const
