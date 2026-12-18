import { chasePilotScale, type ChaseView } from './chaseView'
import { getGodGundamGameplayRenderSize } from './state'
import type { Enemy } from './types'

// Neutral shoulder spans in each model's registration square. The red suit
// is mounted at the waist, so its visible height excludes both legs.
const PILOT_SHOULDERS = 122 / 288
const RIDER_SHOULDERS = 93.52 / 1130

/** Logical screen pixels, before the clockwise turn of the side view. */
export function devilFrame(enemy: Enemy, width: number, height: number, landscape: boolean,
  chase: ChaseView | undefined, shipSize: number, live: boolean) {
  const side = landscape && !chase
  const pilot = getGodGundamGameplayRenderSize(width, side, shipSize)
    * (chase ? chasePilotScale(width, height) * .81 : 1)
  const nominal = pilot * PILOT_SHOULDERS / RIDER_SHOULDERS

  if (chase) {
    const size = chase.hullSize(enemy, nominal, height, chase.capitalScale(enemy.y))
    // Grow the rider with the approaching colony up to the combat station.
    const battleSize = chase.hullSize(enemy, nominal, height, chase.capitalScale(21))
    const riderScale = nominal / Math.max(size, battleSize)
    // The shared camera projects the same contact lower in the frame.
    // On short displays, push the crest below the top flight instruments.
    const clearance = Math.max(0, 52 + nominal * .105 - height * .38)
    const dy = size * ((chase.flight.enabled ? .008 : -.083) + clearance / battleSize)
    return { size, dx: 0, dy, riderScale, spread: Math.min(1, width * .89 / size) }
  }

  // Let wing tips overscan while keeping the firing heads in the playfield.
  // A baked portrait sprite cannot fold its necks, so fit its widest pose.
  const limit = side ? Math.min(width * 1.5, height * .94) : Math.min(width * 1.65, height * .98)
  const span = Math.min(limit, Math.max(nominal, limit * .91))
  const size = live || side ? span : Math.min(span, width * 1.2)
  const spread = Math.min(1, (side ? height * .81 : width * .99) / size)
  // In the side view the far jaw projects towards the right screen edge.
  const dx = side ? -size * .108 : 0
  const dy = side ? Math.max(0, size * .41 - height * .145)
    : Math.min(size * .122, height * .37 - size * .35)
  return { size, dx, dy, riderScale: nominal / size, spread }
}
