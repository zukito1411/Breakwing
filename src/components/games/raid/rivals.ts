import { MAX_RAID_STAGE, SHIP_OPTIONS } from './constants'
import { getMiniBossWarningSeconds, fireCruiseEliteAttack } from './cruiseEncounters'
import type { CoreLanderCombatModel, Enemy, MiniBossAttack, RaidMode, RivalStrike, Shot, Vec } from './types'

const pairs: Record<Exclude<CoreLanderCombatModel, 'ooRaiser'>, CoreLanderCombatModel> = {
  wingGundam: 'epyon', epyon: 'wingGundam',
  godGundam: 'spiegel', spiegel: 'godGundam',
  strikeFreedom: 'infiniteJustice', infiniteJustice: 'strikeFreedom',
}
const suits = Object.keys(pairs)
const ships = SHIP_OPTIONS.filter(s => s.key !== 'coreLander').map(s => s.key === 'mesiah' ? 'mesiahBlack' : s.key)
const pick = (list: string[], random: () => number) => list[Math.floor(random() * list.length)]
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

export function isRivalHull(key?: string): key is string {
  return !!key && (suits.includes(key) || ships.includes(key))
}

export function rivalModel(pilot: string, random = Math.random) {
  if (pilot === 'ooRaiser') return pick(suits, random)
  if (pilot === 'godGundamBurning') return 'spiegel'
  if (suits.includes(pilot)) return pairs[pilot as keyof typeof pairs]
  const base = pilot.replace(/Elite$/, '').replace(/^mesiah(White)?$/, 'mesiahBlack')
  return pick(ships.filter(ship => ship !== base), random)
}

// The host owns the schedule. No render, network tick or pause can reroll it.
// Keep one opponent for the sortie, including stage retries and carrier stops.
export class RivalRoute {
  readonly model: string
  private next: number
  private last = 0
  constructor(readonly pilot: string, stage: number, private random = Math.random) {
    this.model = rivalModel(pilot, random)
    this.next = stage + Math.floor(random() * 2)
  }
  due(stage: number, mode: RaidMode) {
    return mode !== 'bossRush' && (mode === 'endless' || stage <= MAX_RAID_STAGE) && stage === this.next
  }
  engage(stage: number) {
    this.last = stage
    this.next = stage + 2 + Math.floor(this.random() * 2)
  }
  engaged(stage: number) {
    return this.last === stage && this.next > stage
  }
  retry(stage: number) {
    if (this.last === stage) this.next = stage
  }
}

export const RIVAL_EXIT_SECONDS = 1.6

export function activeRival(enemies: readonly Enemy[]) {
  return enemies.find(enemy => enemy.rival && enemy.hp > 0)
}

export function equipRival(enemy: Enemy, model: string) {
  enemy.rival = model
  enemy.hp = enemy.maxHp = Math.round(enemy.maxHp * 2.15)
  enemy.radius = 6.2
  enemy.color = '#ff586e'
  enemy.x = enemy.originX = 50
  enemy.y = -8
  enemy.vx = enemy.phase = 0
  enemy.vy = 27
  enemy.shieldTime = .95
  enemy.chargeCooldown = 1.35
  enemy.fireCooldown = 0
  enemy.miniBossKind = null
  enemy.amplitude = 0
}

const styles: Record<string, readonly MiniBossAttack[]> = {
  epyon: ['knives', 'flank', 'fan'], spiegel: ['flank', 'knives', 'crossfire'],
  godGundam: ['fan', 'drill', 'knives'], wingGundam: ['rail', 'crossfire', 'rail'],
  infiniteJustice: ['knives', 'drill', 'flank'], strikeFreedom: ['pods', 'rail', 'crossfire'],
  gatling: ['drill', 'knives', 'crossfire'], laser: ['rail', 'drill', 'rail'],
  dreadnought: ['pods', 'screen', 'fan'], mesiahBlack: ['screen', 'pods', 'crossfire'],
  fast: ['flank', 'rail', 'knives'], spaceEt: ['knives', 'flank', 'rail'],
  rocket: ['pods', 'drill', 'rail'], xwing: ['crossfire', 'fan', 'rail'],
}

// Read only approaching fire, with a finite reaction horizon and a recovery
// between dodges. A committed shot locks both the hull and the telegraph.
function evade(enemy: Enemy, shots: readonly Shot[]) {
  let closest = .48
  let crossing: number | undefined
  for (const shot of shots) {
    if (shot.vy >= -1 || shot.y <= enemy.y) continue
    const t = (enemy.y - shot.y) / shot.vy
    if (t >= closest) continue
    const x = shot.x + shot.vx * t
    if (Math.abs(x - enemy.x) < enemy.radius + shot.radius) {
      crossing = x
      closest = t
    }
  }
  if (crossing === undefined) return
  const side = enemy.x < 24 ? 1 : enemy.x > 76 ? -1 : crossing >= enemy.x ? -1 : 1
  enemy.originX = clamp(enemy.x + side * 20, 12, 88)
  enemy.amplitude = .38
  enemy.fireCooldown = enemy.hp < enemy.maxHp * .4 ? 1.4 : 2.1
}

const melee = new Set(['godGundam', 'spiegel', 'epyon', 'infiniteJustice'])
export const RIVAL_RADIUS = 9
const returnTime = .32
const smooth = (p: number) => p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p)

function mark(enemy: Enemy, target: Vec, lift: number | undefined, index: number, cadence: number) {
  enemy.rivalStrike = {
    index, age: 0, reach: 0, warning: [1.05, .87, .75][index] * Math.max(.94, cadence),
    x: target.x, y: target.y, lift, fromX: enemy.x, fromY: enemy.y,
    side: enemy.x < target.x ? -1 : 1,
  }
  enemy.fighterBankVx = enemy.vx = enemy.vy = 0
  return 'mark' as const
}

function strikeReach(strike: RivalStrike) {
  const t = strike.age - strike.warning
  return smooth(1 + t / .25) * (1 - smooth((t - .045) / (returnTime - .045)))
}

export function strikeHits(strike: RivalStrike, pilot: Vec, lift: number) {
  // A vertical dodge uses the same control scale as a lateral dodge.
  const dy = strike.lift === undefined ? pilot.y - strike.y : (lift - strike.lift) / .32
  return (pilot.x - strike.x) ** 2 + dy ** 2 <= RIVAL_RADIUS ** 2
}

function advanceChain(enemy: Enemy, strike: RivalStrike, target: Vec, lift: number | undefined, dt: number, cadence: number) {
  const before = strike.age
  strike.age += dt
  const reach = strike.reach = strikeReach(strike)
  enemy.x = strike.fromX + (strike.x - strike.fromX) * reach
  enemy.y = strike.fromY + (strike.y - strike.fromY) * reach
  // Only the crossing frame can deal damage. Never track a moving target
  // during a lunge, and never damage on approach, overlap or withdrawal.
  if (before < strike.warning && strike.age >= strike.warning) return 'impact' as const
  if (strike.age < strike.warning + returnTime) return
  enemy.rivalStrike = undefined
  if (strike.index < 2) return mark(enemy, target, lift, strike.index + 1, cadence)
  enemy.chargeCooldown = 1.9
  enemy.fireCooldown = 1.25
}

export function advanceRival(enemy: Enemy, pilot: Vec, shots: readonly Shot[], dt: number,
  cadence: number, available: number, emit: (shot: Omit<Shot,'id'>) => void, lift?: number) {
  enemy.phase += dt
  enemy.shieldTime = Math.max(0, enemy.shieldTime - dt)
  enemy.hitFlash = Math.max(0, (enemy.hitFlash ?? 0) - dt)
  enemy.fighterShotFlash = Math.max(0, (enemy.fighterShotFlash ?? 0) - dt)
  enemy.fireCooldown = Math.max(0, enemy.fireCooldown - dt)
  enemy.amplitude = Math.max(0, enemy.amplitude - dt)
  if (enemy.rivalStrike) return advanceChain(enemy, enemy.rivalStrike, pilot, lift, dt, cadence)
  if (enemy.chargeTimer > 0) {
    enemy.chargeTimer = Math.max(0, enemy.chargeTimer - dt)
    if (enemy.chargeTimer > 0) return
    const fired = fireCruiseEliteAttack(enemy, available, emit)
    enemy.miniBossAttack = undefined
    enemy.miniBossAttackOriginX = undefined
    enemy.chargeCooldown = cadence * (enemy.hp < .4 * enemy.maxHp ? .83 : 1.18)
    enemy.fighterShotFlash = fired ? .16 : 0
    return fired ? 'fire' : undefined
  }

  const entering = enemy.y < 15
  if (!entering && enemy.fireCooldown === 0) evade(enemy, shots)
  const dodge = enemy.amplitude > 0
  const offset = Math.sin(enemy.phase * 1.86) * 19
  const goal = dodge ? enemy.originX : clamp(50 + (pilot.x - 50) * .58 + offset, 14, 86)
  const speed = dodge ? 68 : 31
  const change = clamp((goal - enemy.x) * (dodge ? 10 : 3.8), -speed, speed) - enemy.vx
  enemy.vx += change * (1 - Math.exp(-dt * (dodge ? 16 : 8)))
  enemy.vy = entering ? 27 : clamp((24 + 6 * Math.sin(enemy.phase * 1.64) - enemy.y) * 3, -16, 16)
  enemy.x = clamp(enemy.x + enemy.vx * dt, 10, 90)
  enemy.y += enemy.vy * dt
  enemy.fighterBankVx = enemy.vx
  if (entering) return

  enemy.chargeCooldown -= dt
  if (enemy.chargeCooldown > 0 || dodge || pilot.y < enemy.y + 4) return
  const index = enemy.miniBossAttackIndex ?? 0
  const moves = styles[enemy.rival!]
  const travel = clamp(pilot.x - (enemy.bossReadX ?? pilot.x), -14, 14)
  enemy.bossReadX = pilot.x
  const closeCombat = melee.has(enemy.rival!)
  enemy.miniBossAttackIndex = index + 1
  if (closeCombat && index % 4 === 1) return mark(enemy, pilot, lift, 0, cadence)
  const move = moves[(closeCombat ? index - Math.floor((index + 2) / 4) : index) % moves.length]
  const inset = move === 'screen' ? 32 : move === 'crossfire' ? 24 : 10
  // Alternate between leading the strafe and covering the return lane.
  enemy.chargeLane = clamp(pilot.x + travel * (index % 2 ? .68 : -.42), inset, 100 - inset)
  enemy.chargeTargetY = pilot.y
  enemy.miniBossAttackOriginX = enemy.x
  enemy.miniBossAttack = move
  enemy.chargeTimer = getMiniBossWarningSeconds(move)
  enemy.fighterBankVx = enemy.vx = enemy.vy = 0
  return 'charge'
}
