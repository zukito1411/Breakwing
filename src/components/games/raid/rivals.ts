import { fireGNCannons, gnRound } from './reborns'
import { createEpyonState, swordWave } from './epyon'
import { cutRelease, lashContact } from './epyonMotion'
import { CORE_ROUNDS, coreRound, throwKunai } from './coreVolley'
import { fireWingRifles, WING_BEAM_RADIUS, type WingRay } from './wingBeam'
import { fireFreedomRifles } from './dragoons'
import { duelRifle } from './duel'
import { MAX_RAID_STAGE, SHIP_OPTIONS } from './constants'
import { getMiniBossWarningSeconds, fireCruiseEliteAttack } from './cruiseEncounters'
import type { CoreLanderCombatModel, Enemy, MiniBossAttack, RaidMode, RivalStrike, Shot, Vec } from './types'

const pairs: Record<CoreLanderCombatModel, CoreLanderCombatModel> = {
  ooRaiser:'reborns', reborns:'ooRaiser',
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
  // Resolve the frame before selecting a rival. Alternate artwork must
  // never drop either member of a Gundam pair into the fighter lottery.
  const base = pilot.replace(/Elite$/, '').replace(/^mesiah(White)?$/, 'mesiahBlack')
  if (base === 'godGundamBurning') return 'spiegel'
  if (suits.includes(base)) return pairs[base as keyof typeof pairs]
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
  enemy.hp = enemy.maxHp = Math.round(enemy.maxHp * 4.3)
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
  courses.delete(enemy)
}

const styles: Record<string, readonly MiniBossAttack[]> = {
  gatling: ['drill', 'knives', 'crossfire'], laser: ['rail', 'drill', 'rail'],
  dreadnought: ['pods', 'screen', 'fan'], mesiahBlack: ['screen', 'pods', 'crossfire'],
  fast: ['flank', 'rail', 'knives'], spaceEt: ['knives', 'flank', 'rail'],
  rocket: ['pods', 'drill', 'rail'], xwing: ['crossfire', 'fan', 'rail'],
}

// Only the host chooses a route. A short reaction horizon and a recovery
// after each boost let players bait a dodge and punish its destination.
type Course = { x: number; y: number; side: number; scan: number; wait: number; boost: number }
const courses = new WeakMap<Enemy, Course>()
const routes = [[-23,-7], [23,-7], [-20,10], [20,10], [-31,2], [31,2]]
const horizon = .52

function danger(enemy: Enemy, x: number, y: number, shots: readonly Shot[], beam?: WingRay, second?: WingRay) {
  let risk = 0
  for (const shot of shots) {
    if (shot.vy >= -1 || shot.y < enemy.y - 8) continue
    // Intersect the moving route with the projectile, then check the
    // final lane too. A spare lane now can be covered by a later round.
    const relative = (y - enemy.y) / .4 - shot.vy
    const t = Math.abs(relative) > .001 ? (shot.y - enemy.y) / relative : Infinity
    const onRoute = t >= 0 && t < .4
    const crossing = onRoute ? t : (shot.y - y) / -shot.vy
    if (crossing > horizon || (!onRoute && crossing < .4)) continue
    const miss = Math.abs(shot.x + crossing * shot.vx - (enemy.x + (x - enemy.x) * Math.min(1, crossing / .4)))
    const width = enemy.radius + (shot.kind === 'epyonSlash' ? 17 : shot.radius)
    risk += Math.max(0, 1 - miss / (width + 2)) * (2 - crossing)
  }
  for (const ray of [beam, second]) {
    if (!ray || ray.y <= y) continue
    const miss = Math.abs(x - ray.x - (ray.y - y) * ray.dx)
    risk += 5 * Math.max(0, 1 - miss / (WING_BEAM_RADIUS + enemy.radius + 3))
  }
  return risk
}

function navigate(enemy: Enemy, pilot: Vec, shots: readonly Shot[], dt: number, beam?: WingRay, second?: WingRay) {
  let course = courses.get(enemy)
  if (!course) {
    course = { x: enemy.x, y: 24, side: enemy.id % 2 ? -1 : 1, scan: 0, wait: 0, boost: 0 }
    courses.set(enemy, course)
  }
  course.scan -= dt
  course.wait -= dt
  course.boost = Math.max(0, course.boost - dt)
  if (course.scan <= 0 && enemy.fireCooldown <= 0) {
    course.scan = .095
    // Include current drift so the pilot won't turn into an incoming fan.
    const drift = danger(enemy, enemy.x + .32 * enemy.vx, enemy.y + .32 * enemy.vy, shots, beam, second)
    const risk = Math.max(drift, danger(enemy, enemy.x, enemy.y, shots, beam, second))
    if (risk > .16) {
      let best = risk
      for (const [dx,dy] of routes) {
        const x = clamp(enemy.x + dx, 10, 90), y = clamp(enemy.y + dy, 16, 37)
        if (Math.abs(x - enemy.x) < 10) continue
        const score = danger(enemy, x, y, shots, beam, second)
          + Math.max(0, Math.abs(x - 50) - 30) * .035 + Math.abs(dx) * .002
          + (dx * enemy.vx < 0 ? .08 : 0)
        if (score >= best) continue
        best = score
        course.x = x
        course.y = y
      }
      if (best < risk) {
        course.side = Math.sign(course.x - enemy.x)
        course.boost = .39
        course.wait = .64
        enemy.fireCooldown = enemy.hp < enemy.maxHp * .4 ? 1.02 : 1.45
      }
    }
  }
  if (course.wait <= 0) {
    // Change flanks between attacks, including when no shots are in flight.
    course.side = enemy.x < 25 ? 1 : enemy.x > 75 ? -1 : -course.side
    course.x = clamp(50 + (pilot.x - 50) * .46 + course.side * (16 + 6 * Math.sin(enemy.phase * 2)), 13, 87)
    course.y = 25 + Math.sin(enemy.phase * 2.4) * 8
    course.wait = 1.04 + .16 * Math.cos(enemy.phase)
  }
  const boost = course.boost > 0
  const speed = boost ? 75 : 32
  const steer = 1 - Math.exp(-dt * (boost ? 18 : 8))
  const vx = clamp((course.x - enemy.x) * (boost ? 10 : 3.8), -speed, speed)
  const vy = clamp((course.y - enemy.y) * (boost ? 9 : 4), -speed * .48, speed * .48)
  enemy.vx += (vx - enemy.vx) * steer
  enemy.vy += (vy - enemy.vy) * steer
  enemy.x = clamp(enemy.x + enemy.vx * dt, 10, 90)
  enemy.y = clamp(enemy.y + enemy.vy * dt, 15, 39)
  enemy.fighterBankVx = enemy.vx
  return boost
}

// Rival pilots use the same shot constructors and motion clocks as the player.
// Only the host schedules fire. Telegraphs and hit checks use the same lock.
function aim(enemy: Enemy, pilot: Vec, lead: number, lift: number | undefined, cadence: number) {
  enemy.chargeLane = clamp(pilot.x + lead, 5, 95)
  enemy.chargeTargetY = pilot.y
  const sword = enemy.rival === 'epyon'
  enemy.rivalVolley = { age: 0, warning: (sword ? .68 : .55) * Math.max(.94, cadence), round: 0, lift }
  if (sword) {
    const arm = enemy.rivalEpyon ??= createEpyonState()
    arm.move = arm.nextMove++ % 3
    arm.phase = 0
    arm.fired = false
  }
  return 'aim' as const
}

function poseProgress(age: number, warning: number, contact: number) {
  return age < warning ? contact * age / warning
    : contact + (1 - contact) * Math.min(1, (age - warning) / returnTime)
}

function advanceVolley(enemy: Enemy, dt: number, cadence: number, available: number, emit: Emit) {
  const volley = enemy.rivalVolley!
  volley.age += dt
  const arm = enemy.rivalEpyon
  if (arm) arm.phase = poseProgress(volley.age, volley.warning, cutRelease)
  const model = enemy.rival
  const count = model === 'godGundam' ? CORE_ROUNDS : arm || model === 'spiegel' ? 1 : 3
  const elapsed = volley.age - volley.warning
  if (volley.round >= count) {
    if (elapsed < (count - 1) * .11 + returnTime) return
    enemy.rivalVolley = undefined
    enemy.chargeCooldown = cadence * (enemy.hp < enemy.maxHp * .4 ? .84 : 1.1)
    if (arm) arm.move = -1
    return
  }
  if (elapsed < volley.round * .11) return

  // Mirror the muzzle across the rival's bow, preserve paired barrel spacing
  // and kunai spread, then slow the incoming shot to leave a dodge window.
  let fired = false
  const release: Emit = shot => {
    if (available-- <= 0) return
    const spread = shot.vx / -shot.vy
    shot.y = 2 * enemy.y - shot.y
    const aim = (enemy.chargeLane - enemy.x) / Math.max(1, enemy.chargeTargetY - shot.y)
    const slope = clamp(aim, -4, 4) + spread
    shot.vy = (arm ? 53 : 72) / Math.hypot(1, slope)
    shot.vx = shot.vy * slope
    shot.damage = 1
    shot.rivalId = enemy.id
    emit(shot)
    fired = true
  }
  if (arm) {
    release(swordWave(enemy, arm.move, arm.nextMove, volley.lift !== undefined, 1))
    arm.fired = true
  } else if (model === 'wingGundam') fireWingRifles(enemy, 1, release)
  else if (model === 'strikeFreedom') fireFreedomRifles(enemy, 1, release)
  else if (model === 'reborns') {
    if((enemy.rivalFold??0)>.5){
      // Keep one four-shot attack per warning, even under the shot cap.
      if(available<4 && elapsed<(count-1)*.11)return
      if(available>=4)fireGNCannons(enemy,1,release)
      volley.round=count-1
    }else release(gnRound(enemy,1))
  }
  else if (model === 'infiniteJustice' || model === 'ooRaiser') release(duelRifle(enemy, 1))
  else if (model === 'spiegel') throwKunai(enemy, 1, 1, false, release)
  else if (model === 'godGundam') release(coreRound(enemy, { damage: CORE_ROUNDS, burning: false }, volley.round))
  volley.round++
  if (fired) {
    enemy.fighterShotFlash = .16
    return 'fire' as const
  }
}

type Emit = (shot: Omit<Shot,'id'>) => void

export const RIVAL_RADIUS = 9
const returnTime = .32
const smooth = (p: number) => p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p)

function mark(enemy: Enemy, target: Vec, lift: number | undefined, index: number, cadence: number) {
  const weapon = enemy.rival === 'epyon' ? 'whip' : enemy.rival === 'wingGundam' ? 'buster'
    : enemy.rival === 'strikeFreedom' || enemy.rival==='reborns' ? 'dragoons' : 'melee'
  const windup = weapon === 'buster' || weapon === 'dragoons' ? 1.3 : [1.05, .87, .75][index]
  if (weapon === 'whip') {
    const arm = enemy.rivalEpyon ??= createEpyonState()
    arm.phase = 0
    arm.move = 3 + index
    arm.fired = false
    arm.x = target.x
    arm.y = target.y
    arm.lift = lift ?? 0
  }
  enemy.rivalStrike = {
    weapon, index, age: 0, reach: 0, warning: windup * Math.max(.94, cadence),
    x: target.x, y: target.y, lift, fromX: enemy.x, fromY: enemy.y,
    side: enemy.x < target.x ? -1 : 1,
  }
  if (weapon !== 'whip') enemy.fighterBankVx = enemy.vx = enemy.vy = 0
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
  const arm = enemy.rivalEpyon
  if (arm) {
    arm.phase = poseProgress(strike.age, strike.warning, lashContact)
    arm.fired = strike.age >= strike.warning
  }
  const reach = strike.reach = strike.weapon === 'melee' ? strikeReach(strike) : 0
  enemy.x = strike.fromX + (strike.x - strike.fromX) * reach
  enemy.y = strike.fromY + (strike.y - strike.fromY) * reach
  // Only the crossing frame can deal damage. Never track a moving target
  // during a lunge, and never damage on approach, overlap or withdrawal.
  if (before < strike.warning && strike.age >= strike.warning) return 'impact' as const
  const recovery = strike.weapon === 'dragoons' ? .94 : strike.weapon === 'buster' ? .46 : returnTime
  if (strike.age < strike.warning + recovery) return
  enemy.rivalStrike = undefined
  if (arm) arm.move = -1
  if ((strike.weapon === 'melee' || strike.weapon === 'whip') && strike.index < 2) return mark(enemy, target, lift, strike.index + 1, cadence)
  enemy.chargeCooldown = 1.9
  enemy.fireCooldown = 1.25
}

export function advanceRival(enemy: Enemy, pilot: Vec, shots: readonly Shot[], dt: number,
  cadence: number, available: number, emit: Emit, lift?: number, beam?: WingRay, second?: WingRay) {
  if(enemy.rival==='reborns'){
    const far=Math.hypot(enemy.x-pilot.x,enemy.y-pilot.y)>42 && !enemy.rivalStrike
    enemy.rivalFold=clamp((enemy.rivalFold??0)+(far?dt:-dt)/.42,0,1)
    enemy.rivalGuard=Math.max(0,(enemy.rivalGuard??0)-dt)
    if(!enemy.rivalGuard){
      const incoming=shots.find(q=>q.vy<0 && !q.pierce && q.radius<2.3 && q.y>enemy.y && q.y<enemy.y+14 && Math.abs(q.x-enemy.x)<7)
      if(incoming){incoming.y=-999;enemy.rivalGuard=1.8}
    }
  }
  enemy.phase += dt
  enemy.shieldTime = Math.max(0, enemy.shieldTime - dt)
  enemy.hitFlash = Math.max(0, (enemy.hitFlash ?? 0) - dt)
  enemy.fighterShotFlash = Math.max(0, (enemy.fighterShotFlash ?? 0) - dt)
  enemy.fireCooldown = Math.max(0, enemy.fireCooldown - dt)
  if (enemy.rivalStrike) {
    const mark = enemy.rivalStrike
    // The whip can cast from a moving shield. Brawlers may flank during
    // the warning, then commit to their last takeoff point for the lunge.
    if (mark.weapon === 'whip' || (mark.weapon === 'melee' && mark.age < mark.warning - .31)) {
      navigate(enemy, pilot, shots, dt, beam, second)
      mark.fromX = enemy.x
      mark.fromY = enemy.y
    } else enemy.fighterBankVx = enemy.vx = enemy.vy = 0
    return advanceChain(enemy, mark, pilot, lift, dt, cadence)
  }
  if (enemy.rivalVolley) {
    // A sighted lane stays fixed, but the pilot can still break away
    // before bracing the weapon or just after the last round.
    const salvo = enemy.rivalVolley
    if (salvo.age < salvo.warning - .24 || salvo.age > salvo.warning + .11 * salvo.round)
      navigate(enemy, pilot, shots, dt, beam, second)
    else enemy.fighterBankVx = enemy.vx = enemy.vy = 0
    return advanceVolley(enemy, dt, cadence, available, emit)
  }
  if (enemy.chargeTimer > 0) {
    enemy.chargeTimer = Math.max(0, enemy.chargeTimer - dt)
    if (enemy.chargeTimer > 0) return
    const fired = fireCruiseEliteAttack(enemy, available, shot => {
      shot.rivalId = enemy.id
      emit(shot)
    })
    enemy.miniBossAttack = undefined
    enemy.miniBossAttackOriginX = undefined
    enemy.chargeCooldown = cadence * (enemy.hp < .4 * enemy.maxHp ? .83 : 1.18)
    enemy.fighterShotFlash = fired ? .16 : 0
    return fired ? 'fire' : undefined
  }

  if (enemy.y < 15) {
    enemy.vy = 27
    enemy.y += enemy.vy * dt
    return
  }
  const dodge = navigate(enemy, pilot, shots, dt, beam, second)
  enemy.chargeCooldown -= dt
  if (enemy.chargeCooldown > 0 || dodge || pilot.y < enemy.y + 4) return
  const index = enemy.miniBossAttackIndex ?? 0
  const travel = clamp(pilot.x - (enemy.bossReadX ?? pilot.x), -14, 14)
  enemy.bossReadX = pilot.x
  enemy.miniBossAttackIndex = index + 1
  if (suits.includes(enemy.rival!)) {
    if (index % 4 === 1 || (enemy.rival==='reborns' && enemy.hp<enemy.maxHp*.4 && index%4===3)) return mark(enemy, pilot, lift, 0, cadence)
    return aim(enemy, pilot, travel * (index % 2 ? .42 : -.24), lift, cadence)
  }
  const moves = styles[enemy.rival!]
  const move = moves[index % moves.length]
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

// Zero HP makes a retreating rival ineligible for targeting and scoring.
// Keep the same actor alive visually until it has cleared the flight lane.
export const RIVAL_FLIGHT_SECONDS = RIVAL_EXIT_SECONDS - .15

export function beginRivalExit(enemy: Enemy) {
  if (enemy.rivalExit) return
  courses.delete(enemy)
  enemy.rivalExit = { x: enemy.x, y: enemy.y, side: enemy.x < 50 ? -1 : 1, age: 0 }
  enemy.hp = enemy.shieldTime = enemy.hitFlash = enemy.fighterShotFlash = 0
  enemy.chargeTimer = enemy.vx = enemy.vy = enemy.fighterBankVx = 0
  enemy.miniBossAttack = undefined
  enemy.rivalStrike = undefined
  enemy.rivalVolley = undefined
  enemy.rivalEpyon = undefined
}

export function advanceRivalExit(enemy: Enemy, dt: number) {
  const exit = enemy.rivalExit!
  exit.age += dt
  const t = Math.min(1, exit.age / RIVAL_FLIGHT_SECONDS)
  const burn = Math.max(0, (t - .24) / .76) ** 2
  const x = exit.x + exit.side * (5 * smooth(t / .46) + 42 * burn)
  const y = exit.y + 3 * Math.sin(t * Math.PI) - (exit.y + 45) * burn
  if (dt <= 0) return true
  enemy.vx = (x - enemy.x) / dt
  enemy.vy = (y - enemy.y) / dt
  enemy.fighterBankVx = exit.side * 48 * Math.sin(t * Math.PI)
  enemy.x = x
  enemy.y = y
  return t < 1
}
