import type { Enemy, Player, Shot, Vec } from './types'

export type DamageSource = 'kinetic' | 'energy' | 'missile' | 'special' | 'blast' | 'contact'
export type FlightReport = Record<DamageSource, number> & {
  hull: number
  absorbed: number
  dodges: number
  armor: number
  rescues: number
  assists: number
}
export type Rescue = {
  stage: number
  x: number
  y: number
  age: number
  status: 'waiting' | 'sos' | 'aboard' | 'lost' | 'delivered'
  rescuedAt: number
  escort?: number
  relayed?: boolean
  supplyX?: number
  blocked?: boolean
}
export function damageSource(kind: Shot['kind']): DamageSource {
  switch (kind) {
    case 'freedomRay':
    case 'epyonRay':
    case 'epyonSlash':
    case 'laser':
    case 'pulse':
    case 'plasma':
    case 'beam':
      return 'energy'
    case 'rocket':
    case 'homing':
      return 'missile'
    case 'coreBlast':
    case 'epyonLash':
    case 'spiegelKunai':
      return 'special'
    default:
      return 'kinetic'
  }
}
const cleanReport = (): FlightReport => ({
  kinetic: 0,
  energy: 0,
  missile: 0,
  special: 0,
  blast: 0,
  contact: 0,
  hull: 0,
  absorbed: 0,
  dodges: 0,
  armor: 0,
  rescues: 0,
  assists: 0,
})
const beacon = (stage: number): Rescue => ({
  stage,
  x: stage % 2 === 0 ? 24 : 76,
  y: 24,
  age: 0,
  status: 'waiting',
  rescuedAt: 0,
})
export class Sortie {
  report = cleanReport()
  rescue = beacon(0)
  private due = 0
  reset() {
    this.report = cleanReport()
    this.rescue = beacon(0)
    this.due = 0
  }
  consumeEscortBlock(stage: number) {
    if (stage !== 12 || this.rescue.stage !== stage || !this.rescue.blocked) return false
    this.rescue.blocked = false
    return true
  }
  damage(enemy: Enemy, amount: number, source: DamageSource, minimum = 0) {
    const effective = Math.max(0, Math.min(amount, enemy.hp - minimum))
    this.report[source] += effective
    return amount
  }
  update(stage: number, elapsed: number, dt: number, active: boolean, pilots: readonly Player[]) {
    if (this.rescue.stage !== stage) this.rescue = beacon(stage)
    const r = this.rescue
    if (this.due && stage > this.due && pilots.length) {
      // One escort supply per recovered crew, no stacking beyond shield cap.
      for (const p of pilots) if (p.hp > 0 && p.shield < 8) p.shield = Math.min(8, p.shield + 2)
      this.report.assists++
      this.due = 0
      r.status = 'delivered'
      r.age = 0
    }
    if (r.status === 'delivered') {
      r.age += dt
      if (r.age >= 3.1) {
        r.status = 'waiting'
        r.age = 0
      }
      return
    }
    if (!active) {
      if (r.status === 'sos') r.status = 'lost'
      return
    }
    // Leave tutorial, planetary flight and the AT-5 transmission uninterrupted.
    if (stage < 2 || stage >= 15 || stage % 5 === 0 || stage === 13 || elapsed < 8) return
    if (r.status === 'waiting') {
      if (elapsed > 20.55) {
        r.status = 'lost'
        return
      }
      r.status = 'sos'
      r.age = Math.max(0, elapsed - 8 - dt)
    }
    if (r.status === 'lost') return
    r.age += dt
    if (r.status === 'aboard') return
    // The first act teaches interception. Later routes reward holding a
    // formation and moving between two pods. Both pilots can contribute.
    r.x = (r.relayed ? 65 : stage % 2 === 0 ? 24 : 76) + Math.sin(r.age * 0.7 + stage) * 4
    r.y = 24 + r.age * 6.3
    if (r.y > 103) {
      r.status = 'lost'
      return
    }
    const radius = stage === 7 ? 11 : 8
    const nearby = pilots.some(p => p.hp > 0 && (r.x - p.x) ** 2 + (r.y - p.y) ** 2 <= radius ** 2)
    if (stage === 12 && r.relayed && !nearby) {
      r.supplyX = 24
      if (pilots.some(p => p.hp > 0 && (24 - p.x) ** 2 + (r.y - p.y) ** 2 <= 8 ** 2)) {
        r.status = 'aboard'
        r.rescuedAt = r.age
        this.due = stage
        this.report.rescues++
      }
      return
    }
    if (!nearby) return
    if (stage === 7) {
      r.escort = (r.escort ?? 0) + dt
      if (r.escort + 1e-6 < 1.2) return
    }
    if (stage === 12 && !r.relayed) {
      r.relayed = true
      r.age = 0
      r.x = 65
      r.supplyX = 24
      r.y = 24
      return
    }
    r.status = 'aboard'
    r.rescuedAt = r.age
    if (r.relayed) r.blocked = true
    else this.due = stage
    this.report.rescues += r.relayed ? 2 : 1
  }
}

export function tickPilotFx(p: Player, dt: number) {
  if (p.dodge) p.dodge = Math.max(0, p.dodge - dt) || undefined
  if (p.waveTime) p.waveTime = Math.max(0, p.waveTime - dt) || undefined
}
export function precisionDodge(p: Player, shot: Vec) {
  p.dodge = 0.42
  p.dodgeSide = shot.x < p.x ? -1 : 1
}
export function recordMark(enemy: Enemy, shot: Shot) {
  // A boss's collision circle extends into empty space around its hull.
  // Its own impact and structural damage renderers handle those hits.
  if (enemy.isBoss || enemy.isMiniBoss || enemy.bossKind) return
  const dx = shot.x - enemy.x,
    dy = shot.y - enemy.y
  const scale = Math.min(1, (enemy.radius * 0.86) / Math.max(0.1, Math.hypot(dx, dy)))
  enemy.scarX = dx * scale
  enemy.scarY = dy * scale
  enemy.scorch = 0.32
}
