import type { ChaseFlight } from './chaseFlight'
import type { Player, Vec } from './types'

export const WING_BURST_SECONDS = 4
export const WING_PULSE_SECONDS = .24
export const WING_FLASH_SECONDS = .48
export const WING_RAIL_OFFSET = 1.85
export const WING_BLAST_RADIUS = 22
const HITS_PER_SECOND = 5

// Only this small, per-pilot state goes over the wire. Neither the guest nor
// the renderer schedules damage. Two barrels share one hit per target.
export type WingBeam = {
  burst: boolean
  age: number
  ticks: number
  damage: number
  impact?: Vec & { lift: number }
}

export function startWingBeam(burst: boolean, attack: number): WingBeam {
  // A one-second twin pulse carries the power of two old half-second volleys.
  return { burst, age: 0, ticks: 0, damage: Math.ceil((attack + 9) * (burst ? 4 : 2)) }
}

export function wingFiring(beam?: WingBeam) {
  return !!beam?.burst && beam.age < WING_BURST_SECONDS
}

export function advanceWingBeam(beam: WingBeam, dt: number) {
  const before = beam.age
  beam.age += dt
  if (!beam.burst) return { hits: 0, explode: false, done: beam.age >= WING_PULSE_SECONDS }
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

export function wingRadius(burst: boolean) { return burst ? 7 : 1.65 }

// Contacts last for the short pulse, so a scout crossing either rail late
// still takes damage. Hold no entity references in network snapshots.
const pulseContacts = new WeakMap<WingBeam, WeakSet<object>>()
export function wingContact(beam: WingBeam, ray: WingRay, body: Vec & { radius: number }, lift: number) {
  if (body.y > ray.y || body.y < -body.radius) return false
  const range = ray.y - body.y
  const dx = Math.abs(body.x - ray.x - range * ray.dx) - (beam.burst ? 0 : WING_RAIL_OFFSET)
  const dy = lift - ray.lift - range * ray.up
  if (dx * dx + dy * dy > (body.radius + wingRadius(beam.burst)) ** 2) return false
  if (beam.burst) return true
  let contacts = pulseContacts.get(beam)
  if (!contacts) pulseContacts.set(beam, contacts = new WeakSet())
  if (contacts.has(body)) return false
  contacts.add(body)
  return true
}

export function wingExplosionHits(impact: Vec & { lift: number }, body: Vec & { radius: number }, lift: number) {
  return (body.x-impact.x)**2 + (body.y-impact.y)**2 + (lift-impact.lift)**2 <= (WING_BLAST_RADIUS+body.radius)**2
}
