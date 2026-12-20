import type { Player, Shot } from './types'

export function throwKunai(origin: Pick<Player,'x'|'y'>, scale: number, damage: number, burning: boolean,
  emit: (shot: Omit<Shot,'id'>) => void) {
  for (const lane of [-1, 0, 1]) emit({
    kind: 'spiegelKunai', x: origin.x + lane * 2.8 * scale, y: origin.y - 4.8,
    vx: lane * 18, vy: lane === 0 ? -96 : -91, damage, radius: burning ? 2.35 : 2.15, burning,
  })
}

// Keep the original attack clock for upgrades, support craft and Burning.
// A volley divides that same damage budget over five moving shots.
export const CORE_ROUNDS = 5
type Volley = { interval: number; damage: number; burning: boolean; next: number }
const volleys = new WeakMap<Player, Volley>()

function share(total: number, index: number) {
  return Math.round(total * (index + 1) / CORE_ROUNDS) - Math.round(total * index / CORE_ROUNDS)
}

export function coreRound(player: Pick<Player,'x'|'y'>, volley: Pick<Volley, 'damage' | 'burning'>, index: number): Omit<Shot, 'id'> {
  return {
    kind: 'coreBlast', x: player.x, y: player.y - 4.8, vx: 0, vy: -112,
    damage: share(volley.damage, index), burning: volley.burning, radius: volley.burning ? 3.05 : 2.8,
    coreRound: index, coreVolleyDamage: volley.damage,
  }
}

export function startCoreVolley(player: Player, interval: number, damage: number, burning: boolean) {
  const volley = { interval, damage, burning, next: 1 }
  volleys.set(player, volley)
  return coreRound(player, volley, 0)
}

export function nextCoreRound(player: Player) {
  const volley = volleys.get(player)
  if (!volley || volley.next >= CORE_ROUNDS || player.fireCooldown <= 0) return
  // Sample the same countdown on the host and the predicting guest.
  // Skip missed slots after an interruption instead of banking extra shots.
  const elapsed = 1 - player.fireCooldown / volley.interval
  const index = Math.floor(elapsed * CORE_ROUNDS + 1e-8)
  if (index < volley.next || index >= CORE_ROUNDS) return
  volley.next = index + 1
  return coreRound(player, volley, index)
}

// The armored bubble cap and rounding apply once per original attack.
// Applying a fresh cap and minimum to every small round bypasses its armor.
export function bubbleHitDamage(shot: Shot, cap: number, armor: number) {
  const total = Math.max(1, Math.ceil(Math.min(shot.coreVolleyDamage ?? shot.damage, cap) * armor))
  return shot.coreRound === undefined ? total : share(total, shot.coreRound)
}
