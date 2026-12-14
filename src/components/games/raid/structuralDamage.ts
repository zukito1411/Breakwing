import type { Enemy, Player, StructuralWear } from './types'

const unit = (n: number) => Math.max(0, Math.min(1, n))
export const FRACTURE_SECONDS = .56

// Project an incoming hit onto the ship's transverse axis. This uses the
// simulation plane even if the two pilots use different camera orientations.
export function bossSection(enemy: Enemy, x: number) {
  const offset = (x - enemy.x) / Math.max(1, enemy.radius)
  return offset < -.24 ? -1 : offset > .24 ? 1 : 0
}

export function coreOpen(enemy: Enemy) {
  return enemy.isBoss && enemy.bossKind !== 'devil' && (enemy.hp <= enemy.maxHp * .30 ||
    (enemy.portLoss === 1 && enemy.starboardLoss === 1))
}

export function updateFracture(hull: StructuralWear, dt: number) {
  if (!hull.fractureTime) return
  hull.fractureTime = Math.max(0, hull.fractureTime - dt)
  if (!hull.fractureTime) hull.fractureSide = hull.fractureTime = undefined
}

// A direct strike still deals its full hull damage. Breaking a bank is a
// tactical option, never another health bar that must be cleared to win.
export function strikeBoss(enemy: Enemy, x: number, amount: number) {
  if (!(amount > 0) || !enemy.isBoss || enemy.hp <= 0 || enemy.bossKind === 'devil' ||
    enemy.shieldTime > 0 || enemy.y < 15 || !enemy.maxHp) return amount
  const side = bossSection(enemy, x)
  const field = side < 0 ? 'portLoss' : side > 0 ? 'starboardLoss' : 'keelLoss'
  const previous = enemy[field] ?? 0
  const exposed = !side && coreOpen(enemy)
  if (side || enemy.bossArtStage === 11) {
    const budget = enemy.bossKind === 'final' ? .235 : enemy.bossArtStage === 11 ? .185 : .21
    // A sequence of small hits can land a few ulps below the threshold.
    const total = previous + amount / (enemy.maxHp * budget)
    const loss = total >= 1 - 1e-9 ? 1 : total
    enemy[field] = loss
    if (previous < 1 && loss === 1) {
      enemy.fractureSide = side
      enemy.fractureTime = FRACTURE_SECONDS
    }
  } else {
    enemy.keelLoss = Math.min(.88, previous + amount / enemy.maxHp)
  }
  return exposed ? amount * (enemy.bossArtStage === 2 ? 1.5 : 1.3) : amount
}

// Persistent plating condition follows actual hull contacts. Repairs and
// servicing restore the finish, independently of shield/force-field contacts.
export function scarPilot(player: Player, contactX: number, damage: number) {
  const dx = contactX - player.x
  const side = Math.abs(dx) > .35 ? Math.sign(dx) : (player.portLoss ?? 0) <= (player.starboardLoss ?? 0) ? -1 : 1
  const field = side < 0 ? 'portLoss' : 'starboardLoss'
  const detached = player[field] === 1
  player[field] = unit((player[field] ?? 0) + .21 + damage / Math.max(1, player.maxHp))
  player.keelLoss = unit(1 - player.hp / Math.max(1, player.maxHp))
  // Contact sparks may repeat, but a missing panel cannot fly off twice.
  if (!detached) {
    player.fractureSide = side
    player.fractureTime = FRACTURE_SECONDS
  }
}

export function servicePilot(player: Player, full = false) {
  if (full) player.bayCycle = undefined
  const before = player.keelLoss ?? 0
  const after = full ? 0 : unit(1 - player.hp / Math.max(1, player.maxHp))
  if (!full && after >= before) return
  const ratio = before > 0 ? after / before : 0
  player.portLoss = (player.portLoss ?? 0) * ratio || undefined
  player.starboardLoss = (player.starboardLoss ?? 0) * ratio || undefined
  player.keelLoss = after || undefined
  player.fractureSide = player.fractureTime = undefined
}

// Withdraw damaged systems only at the next telegraph. A charged attack
// always lands where it was announced, including after a mid-charge break.
export function compromisedPattern(enemy: Enemy, pattern: Enemy['chargePattern']) {
  const port = enemy.portLoss === 1, starboard = enemy.starboardLoss === 1
  if (enemy.bossKind === 'snake') {
    if (port && pattern === 'cross') return 'single'
    if (starboard && (pattern === 'horizontal' || pattern === 'scatter')) return 'pincer'
  }
  if (enemy.bossKind === 'final') {
    if (port && (pattern === 'rotate' || pattern === 'cross')) return 'diagonal'
    if (starboard && (pattern === 'scatter' || pattern === 'trident')) return 'pincer'
  }
  return pattern
}
