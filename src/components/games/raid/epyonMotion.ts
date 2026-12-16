// A cut releases when the blade crosses the firing lane. The wave's
// tangent is measured clockwise in the unrotated playfield.
export const cutRelease = .37
export const lashContact = .54
export const cutAngles = [-.64, .64, 0] as const

// The second phrase opens with an overhead cut in rear view. The cursor
// already points to the following move by the time the wrist starts moving.
export function cutAngle(move:number,nextMove:number | undefined,chase:boolean) {
  return chase && move===0 && nextMove===7 ? -Math.PI/2 : cutAngles[move]
}

export function dragonBlend(fold:number, reduced:boolean) {
  return reduced ? Number(fold>=.5) : fold*fold*(3-2*fold)
}

// Seconds on the simulation clock. The middle of the blade sweep is
// also the single damage frame, independent of display refresh rate.
export const bladeLength = 198
export const excaliburContact = .78
export const sweepHalfTime = .215
export function excaliburArc(age:number) {
  const u=Math.max(0,Math.min(1,.5+(age-excaliburContact)/(2*sweepHalfTime)))
  return 1.34-2.68*u*u*(3-2*u)
}
export const excaliburDuration = 1.48

// The charge hands a full-length blade to the strike. Only retract it
// after the cutting edge has crossed the arena.
export function excaliburGrowth(charge=0,age?:number) {
  if(age===undefined)return charge
  const t=Math.max(0,Math.min(1,(age-1.01)/(excaliburDuration-1.01)))
  return 1-t*t*(3-2*t)
}
