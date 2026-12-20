import type { ChaseFlight } from './chaseFlight'
import type { Player, Vec, Shot } from './types'

export function fireWingRifles(owner: Vec, damage: number, emit: (shot: Omit<Shot,'id'>) => void) {
  for (const railSide of [-1, 1] as const) emit({
    kind: 'laser', railSide, x: owner.x + railSide * 1.85, y: owner.y - 4,
    vx: 0, vy: -155, radius: 1.65, damage,
  })
}

export const WING_BURST_SECONDS = 4
export const WING_FLASH_SECONDS = .48
export const WING_BEAM_RADIUS = 7
export const WING_BLAST_RADIUS = 22
const HITS_PER_SECOND = 5

// Only this small, per-pilot state goes over the wire. Neither the guest nor
// the renderer schedules damage. Two barrels share one hit per target.
export type WingBeam = {
  burst: true
  age: number
  ticks: number
  damage: number
  impact?: Vec & { lift: number }
}

export function startWingBeam(attack: number): WingBeam {
  return { burst: true, age: 0, ticks: 0, damage: Math.ceil((attack + 9) * 4) }
}

export function wingFiring(beam?: WingBeam) {
  return !!beam?.burst && beam.age < WING_BURST_SECONDS
}

export function advanceWingBeam(beam: WingBeam, dt: number) {
  const before = beam.age
  beam.age += dt
  if (beam.age + 1e-8 >= WING_BURST_SECONDS) beam.age = Math.max(beam.age, WING_BURST_SECONDS)
  const due = Math.min(WING_BURST_SECONDS * HITS_PER_SECOND, 1 + Math.floor(beam.age * HITS_PER_SECOND + 1e-8))
  const hits = due - beam.ticks
  beam.ticks = due
  return { hits, explode: before < WING_BURST_SECONDS && !wingFiring(beam),
    done: beam.age >= WING_BURST_SECONDS + WING_FLASH_SECONDS }
}

export function wingRay(owner: Player, flight: ChaseFlight) {
  return { x: owner.x, y: owner.y, lift: flight.pilotLift(owner),
    dx: flight.enabled ? flight.aimX : 0, up: flight.enabled ? flight.aimUp : 0 }
}

export type WingRay = ReturnType<typeof wingRay>

export function wingPoint(ray: WingRay, y: number) {
  const range = ray.y - y
  return { x: ray.x + range * ray.dx, y, lift: ray.lift + range * ray.up }
}

export function wingContact(ray: WingRay, body: Vec & { radius: number }, lift: number) {
  if (body.y > ray.y || body.y < -body.radius) return false
  const range = ray.y - body.y
  const dx = body.x - ray.x - range * ray.dx
  const dy = lift - ray.lift - range * ray.up
  return dx * dx + dy * dy <= (body.radius + WING_BEAM_RADIUS) ** 2
}

export function wingExplosionHits(impact: Vec & { lift: number }, body: Vec & { radius: number }, lift: number) {
  return (body.x-impact.x)**2 + (body.y-impact.y)**2 + (lift-impact.lift)**2 <= (WING_BLAST_RADIUS+body.radius)**2
}
