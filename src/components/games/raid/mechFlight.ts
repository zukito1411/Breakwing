import type { CoreLanderCombatModel, Shot } from './types'

type Point = readonly [number, number]
const palmPoint = (x: number, y: number): Point => [(x - 384) / 768, (y - 256) / 768]

// The gap between the two palms in each 768×512 release cell, expressed in
// right-facing hull-width units around the center of the sprite.
export const GOD_GUNDAM_PALMS = {
  folded: { release: palmPoint(631, 216) },
  burning: { release: palmPoint(625, 219) },
} as const

/** Measured on the landscape artwork in physical right-facing hull-size units. */
export const MECH_FLIGHT_ANCHORS = {
  godGundam: {
    head: [.274, -.145], hand: GOD_GUNDAM_PALMS.folded.release,
    shoulders: [[.025, -.145], [.286, -.14]],
    nozzles: [[.018, -.11, .018], [-.386, .173, .016], [-.005, .186, .016]],
  },
  epyon: {
    head: [.23,-.10], hand: [.36,.05],
    shoulders: [[.06,-.12],[.25,-.05]],
    nozzles: [[-.14,-.13,.022],[-.17,-.08,.022]],
  },
  reborns: {
    head:[.23,-.14], hand:[.42,.04], shoulders:[[.08,-.08],[.26,-.06]],
    nozzles:[[-.09,-.08,.019],[-.15,-.06,.019]],
  },
  ooRaiser: {
    head:[.23,-.14], hand:[.43,.07], shoulders:[[.08,-.08],[.26,-.06]],
    nozzles:[[-.12,-.09,.019],[-.17,-.06,.019]],
  },
  infiniteJustice: {
    head:[.19,-.16], hand:[.42,-.08], shoulders:[[.07,-.08],[.25,-.08]],
    nozzles:[[-.11,-.09,.024],[-.17,-.06,.024]],
  },
  strikeFreedom: {
    head: [.22,-.13], hand: [.42,.04], shoulders: [[.08,-.08],[.26,-.06]],
    nozzles: [[-.1,-.11,.024],[-.15,-.08,.024]],
  },
  wingGundam: {
    head: [.18, -.14], hand: [.43, .04],
    shoulders: [[.10, -.08], [.26, -.06]],
    nozzles: [[-.06, -.10, .024], [-.13, -.08, .024]],
  },
  spiegel: {
    head: [.215, -.09], hand: [.467, -.045],
    shoulders: [[.02, -.145], [.255, -.04]],
    nozzles: [[-.128, -.147, .018], [-.128, -.092, .018]],
  },
} as const

/** Shoulder ballistics, head pickups and hand techniques have separate origins. */
export function getMechShotAnchor(model: CoreLanderCombatModel, kind: Shot['kind'], lane: number, landscape: boolean, burning = false): Point {
  const side = lane < 0 ? 0 : 1
  if (kind === 'freedomRay' || kind === 'wingRail' || (model === 'wingGundam' && kind === 'laser')) {
    // Fallback until both rendered hand sockets are available.
    return landscape ? [side ? .055 : -.025, -.44] : [side ? .14 : -.14, -.46]
  }
  if (!landscape) {
    if (kind === 'coreBlast') return [.23, -.04]
    if (kind === 'spiegelKunai') return [.23, -.03]
    if (kind === 'laser' || kind === 'needle') return [side ? .035 : -.035, -.34]
    return [side ? .16 : -.16, -.24]
  }
  const map = MECH_FLIGHT_ANCHORS[model]
  const hand = model === 'godGundam' && burning ? GOD_GUNDAM_PALMS.burning.release : map.hand
  const point = kind === 'coreBlast' || kind === 'spiegelKunai' ? hand
    : kind === 'laser' || kind === 'needle' ? map.head : map.shoulders[side]
  // The physical camera turns clockwise; undo it before emitting into logical space.
  return [point[1], -point[0]]
}

export function getMechFlightNozzles(model: CoreLanderCombatModel) {
  return MECH_FLIGHT_ANCHORS[model].nozzles.map(([x, y, aperture]) => [y, -x, aperture] as const)
}
