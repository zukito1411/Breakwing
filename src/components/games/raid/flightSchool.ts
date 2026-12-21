import type { ProgressState } from '../../../progression'
import type { CoreLanderCombatModel, Enemy, Player, PowerKind, PowerUp, Shot } from './types'

export function needsFlightSchool(progress: ProgressState, unlockedStage: number) {
  if (progress.raidTutorial || unlockedStage > 1 || progress.gradiusRaidEndlessUnlocked || progress.gradiusEndlessTotalScore > 0) return false
  const modes = ['gradius_solo', 'gradius_endless', 'gradius_boss_rush', 'gradius_multiplayer'] as const
  return !modes.some(mode => progress.bestStageByMode[mode] > 0 || progress.bestScoreByMode[mode] > 0)
    && !Object.values(progress.shipMastery).some(record => record.runs > 0)
}

type Lesson = 'move' | 'aim' | 'dodge' | 'tap' | 'hold' | PowerKind
const shipDrops: PowerKind[] = ['spread', 'laser', 'scatter', 'rocket', 'homing', 'option']

// Practice owns the encounter schedule only. Movement, shots, pickups and
// special attacks still resolve through the regular pilot and weapon systems.
export class FlightSchool {
  readonly lessons: Lesson[]
  readonly model: CoreLanderCombatModel | null
  index = 0
  passed = false
  retry = false
  private age = 0
  private successTime = 0
  private lane = 50
  private nextVolley = 0
  private sample?: PowerUp
  private target?: Enemy
  private origin?: { x: number; y: number }

  readonly trial: boolean
  get remaining() { return Math.ceil(Math.max(0, 45 - this.age)) }

  constructor(model: CoreLanderCombatModel | null, mode: 'full' | 'trial' = 'full') {
    this.trial = mode === 'trial'
    this.model = model
    this.lessons = ['move', 'aim', 'dodge', 'repair', 'shield', 'forcefield',
      ...(model ? [] : shipDrops), 'levelup', 'tap']
    if (model === 'reborns' || model === 'infiniteJustice' || model === 'strikeFreedom' || model === 'epyon') this.lessons.push('hold')
  }

  get lesson(): Lesson | undefined { return this.lessons[this.index] }
  get complete() { return this.index >= this.lessons.length }
  get canUseSpecial() { return this.trial ? !this.complete : !this.passed && (this.lesson === 'tap' || this.lesson === 'hold') }
  get pickup(): PowerKind | undefined {
    const key = this.lesson
    return key === 'move' || key === 'aim' || key === 'dodge' || key === 'tap' || key === 'hold' ? undefined : key
  }
  accepts(held: boolean) {
    if (this.trial) return !this.complete
    if (!this.canUseSpecial) return false
    this.retry = held !== (this.lesson === 'hold')
    return !this.retry
  }

  // Called after collisions. A step is credited only when its action actually
  // happened, including a successful cast rather than a raw button-down.
  tick(dt: number, pilot: Player, enemies: Enemy[], bullets: Shot[], drops: PowerUp[],
    targetAt: (x: number, y: number) => Enemy, nextId: () => number, specialRunning: boolean, lift = 0) {
    if (this.complete) return
    this.age += dt
    if (this.trial) {
      if (this.age >= 45) { this.index = this.lessons.length; return }
      if (this.age >= this.nextVolley) {
        this.nextVolley += 2.6
        const center = Math.max(21, Math.min(79, pilot.x))
        for (const offset of [-5, 0, 5]) bullets.push({ id: nextId(), kind: 'enemy',
          x: center + offset, y: Math.max(0, pilot.y - 48), vx: 0, vy: 27,
          damage: 1, radius: 1.45, chasePath: [lift, 0] })
      }
      if (!enemies.some(e => e.hp > 0)) {
        const center = Math.max(22, Math.min(78, pilot.x))
        for (const dx of [-18, -9, 0, 9, 18]) {
          const drone = targetAt(center + dx, Math.max(4, pilot.y - 35 - Math.abs(dx)))
          drone.hp = drone.maxHp = 160
        }
      }
      return
    }
    const y = pilot.chaseY ?? pilot.y
    if (this.passed) {
      this.successTime += dt
      if (this.successTime < .85 || this.age < (this.pickup ? 3.2 : 1.8) || specialRunning) return
      this.index++
      this.age = this.successTime = this.nextVolley = 0
      this.passed = this.retry = false
      this.sample = this.target = undefined
      enemies.length = bullets.length = drops.length = 0
      if (this.complete) return
      this.lane = pilot.x
      if (this.lesson === 'repair') pilot.hp = Math.max(1, pilot.maxHp - 1)
    }
    switch (this.lesson) {
      case 'move':
        this.origin ??= { x: pilot.x, y }
        this.passed = Math.hypot(pilot.x - this.origin.x, y - this.origin.y) >= 8
        return
      case 'aim':
        if (!this.target) {
          this.target = targetAt(pilot.x < 50 ? pilot.x + 12 : pilot.x - 12, Math.max(4, pilot.y - 36))
          this.target.hp = this.target.maxHp = 1
        }
        this.passed = this.target.hp <= 0
        // Keep the drone in front if the player flies past it. Give new
        // pilots a wider opportunity to line up after the first pass.
        this.target.y = Math.max(3, Math.min(this.target.y, pilot.y - 14))
        if (this.age > 4) {
          const follow = Math.min(1, dt * 1.5)
          this.target.x += (pilot.x - this.target.x) * follow
          this.target.y += (Math.max(3, pilot.y - 30) - this.target.y) * follow
        }
        return
      case 'dodge':
        if (this.age >= this.nextVolley) {
          this.nextVolley += 2
          for (const offset of [-3, 0, 3]) {
            bullets.push({ id: nextId(), kind: 'enemy', x: this.lane + offset, y: Math.max(0, pilot.y - 46),
              vx: 0, vy: 28, damage: 1, radius: 1.45, chasePath: [lift, 0] })
          }
        }
        this.passed = this.age >= .55 && Math.abs(pilot.x - this.lane) >= 11
        return
      case 'tap':
      case 'hold':
        if ((this.lesson==='tap' && pilot.reborns?.cooldown) || pilot.specialCooldown > 0 || pilot.duel?.flight || pilot.dragoons) {
          this.passed = true
          this.retry = false
          return
        }
        // Keep targets available even for fully upgraded ships and specials
        // that require a live target before they can start their windup.
        if (!enemies.some(enemy => enemy.hp > 0)) {
          const center = Math.max(20, Math.min(80, pilot.x))
          for (const dx of [-15, 0, 15]) {
            const drone = targetAt(center + dx, Math.max(4, pilot.y - (dx ? 39 : 46)))
            drone.hp = drone.maxHp = 120
          }
        }
        return
      default: {
        const type = this.pickup
        if (!type) return
        if (!this.sample) {
          const direction = pilot.x < 25 ? 1 : pilot.x > 75 ? -1 : this.index % 2 ? 1 : -1
          this.sample = { id: nextId(), type, x: pilot.x + direction * 19,
            y: Math.max(15, pilot.y - 25), vy: 0, radius: 3.6, spin: 0 }
          drops.push(this.sample)
        } else if (!drops.includes(this.sample)) {
          this.passed = true
        } else if (this.age > 4) {
          // Bring missed samples back into magnet range, including in the
          // chase camera where the pilot cannot fly forward to fetch them.
          const pull = Math.min(1, dt * 2.5)
          this.sample.x += (pilot.x - this.sample.x) * pull
          this.sample.y += (pilot.y - this.sample.y) * pull
        }
      }
    }
  }
}
