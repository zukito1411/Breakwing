import { getRaidFighter, isRaidScout, LEGACY_FIGHTER_COUNT } from './stageEncounters'
import type { AsteroidHazard, Enemy, Vec } from './types'

type Memory = {
  withdrawn: boolean
  fallBack: number
  repairs: number
  rock?: number
  cover: number
  usedCover: boolean
  survivors: number
  regroup: number
  lastX: number
  read: number
  steady: number
  sample: number
  seen: number
}
const bound = (x: number) => Math.max(8, Math.min(92, x))
const tactical = (e: Enemy) =>
  e.hp > 0 &&
  !e.isBoss &&
  !e.isMiniBoss &&
  !isRaidScout(e) &&
  e.cruiseManeuver !== 'crossfire' &&
  getRaidFighter(e.variant)?.defense !== 'ram'

/** Host only. Small per-contact memories expire on removal. Only the resulting
 * order, target and position need to travel over the existing co-op link. */
export class SquadOrders {
  private readonly memory = new Map<number, Memory>()
  private readonly strength = new Map<number, number>()
  private tick = 0
  private callDelay = 0
  private run = -1
  private sector = -1
  update(
    enemies: readonly Enemy[],
    rocks: readonly AsteroidHazard[],
    pilots: readonly Vec[],
    stage: number,
    run: number,
    dt: number,
  ) {
    if (this.run !== run || this.sector !== stage) {
      this.run = run
      this.sector = stage
      this.memory.clear()
      this.callDelay = 0
    }
    this.callDelay = Math.max(0, this.callDelay - dt)
    this.tick++
    this.strength.clear()
    let call: Enemy | undefined
    for (const e of enemies) {
      if (e.isBoss) continue
      e.orderX = e.orderY = e.ambush = e.repairTarget = e.wingPilot = undefined
      e.retreating = e.orderHold = undefined
      if (e.hp > 0 && (e.squadId != null || e.isMiniBoss)) {
        const group = e.squadId ?? -e.id
        this.strength.set(group, (this.strength.get(group) ?? 0) + 1)
      }
    }
    if (!pilots.length) return
    for (const e of enemies) {
      if (e.hp <= 0 || (!e.isMiniBoss && !tactical(e))) continue
      const group = e.squadId ?? -e.id
      const count = this.strength.get(group) ?? 1
      if (pilots.length > 1) e.wingPilot = (group + e.trainSlot) & 1
      const pilot = pilots[e.wingPilot ?? 0]
      let m = this.memory.get(e.id)
      if (!m) {
        m = {
          withdrawn: false,
          fallBack: 0,
          repairs: 0,
          cover: 0,
          usedCover: false,
          survivors: count,
          regroup: 0,
          lastX: pilot.x,
          read: 0,
          steady: 0,
          sample: 0,
          seen: 0,
        }
        this.memory.set(e.id, m)
      }
      m.seen = this.tick
      const side = e.trainSlot % 2 ? 1 : -1
      if (count < m.survivors) {
        m.regroup = 2.3
        if (e.isMiniBoss) e.respondToLoss = true
      }
      m.survivors = count
      m.regroup = Math.max(0, m.regroup - dt)
      if (e.isMiniBoss || e.eliteFighter) {
        // Recognize sustained strafes and camping over two or more samples.
        // A changed heading erases the read. Never move a locked warning.
        m.sample += dt
        if (m.sample >= 0.72) {
          const dx = pilot.x - m.lastX
          const signal = Math.abs(dx) < 2 ? 0 : Math.sign(dx)
          m.read = signal === 0 ? 0 : signal * m.read < 0 ? signal : Math.max(-3, Math.min(3, m.read + signal))
          m.steady = signal === 0 ? m.steady + 1 : 0
          e.leadBias = Math.abs(m.read) >= 2 ? m.read * 2.6 : m.steady >= 2 ? -side * 4 : 0
          m.lastX = pilot.x
          m.sample -= 0.72
        }
        if (e.isMiniBoss) {
          // A commander without its screen holds farther from the pilot.
          if (m.regroup > 0 && !e.chargeTimer && e.y >= 16) e.orderY = 16
          continue
        }
      }
      if (e.y < 6 || e.y > 68) continue
      if (!m.withdrawn && e.hp <= e.maxHp * 0.32) {
        m.withdrawn = true
        m.fallBack = 2.15
        m.cover = 0
        if (!this.callDelay && stage >= 2) {
          call = e
          this.callDelay = 15
        }
      }
      if (m.fallBack > 0) {
        m.fallBack = Math.max(0, m.fallBack - dt)
        e.orderX = bound(e.originX + side * 13)
        e.orderY = 8
        e.retreating = true
        e.orderHold = true
        continue
      }
      // Jade sensors trade their own firing window for a finite repair
      // beam. Never repair a boss or revive a destroyed ally.
      if (e.variant === LEGACY_FIGHTER_COUNT + 4 && m.repairs < 1.6) {
        let ally: Enemy | undefined,
          best = 1
        for (const a of enemies) {
          if (a === e || a.hp <= 0 || a.isBoss || a.isMiniBoss || a.hp >= a.maxHp * 0.75 || isRaidScout(a)) continue
          const d = (a.x - e.x) ** 2 + (a.y - e.y) ** 2
          if (d > 26 ** 2) continue
          const cost = a.hp / a.maxHp + d / 4000 + (a.squadId === e.squadId ? 0 : 0.1)
          if (cost < best) {
            best = cost
            ally = a
          }
        }
        if (ally) {
          e.orderX = bound(ally.x + side * 7)
          e.orderY = Math.max(9, ally.y - 4)
          if ((ally.x - e.x) ** 2 + (ally.y - e.y) ** 2 <= 16 ** 2) {
            const seconds = Math.min(dt, 1.6 - m.repairs)
            ally.hp = Math.min(ally.maxHp * 0.75, ally.hp + ally.maxHp * 0.095 * seconds)
            e.repairTarget = ally.id
            e.orderHold = true
            m.repairs += seconds
          }
          continue
        }
      }
      // Form up behind a real approaching rock, then reveal a flank before
      // resuming normal warned fire. Destroying cover forces an early reveal.
      if (stage >= 2 && !m.usedCover && (e.id + stage) % 3 === 0) {
        const rock = rocks.find((r) => r.hp > 0 && r.y > e.y && r.y < e.y + 14 && Math.abs(r.x - e.x) < 12)
        if (rock) {
          m.usedCover = true
          m.rock = rock.id
          m.cover = 1.55
        }
      }
      if (m.cover > 0) {
        const rock = rocks.find((r) => r.id === m.rock && r.hp > 0 && r.y < 57)
        m.cover = Math.max(0, Math.min(rock ? 1.55 : 0.55, m.cover - dt))
        e.ambush = m.cover
        e.orderHold = true
        e.orderX = rock && m.cover > 0.55 ? bound(rock.x) : bound(pilot.x + side * 17)
        e.orderY = rock && m.cover > 0.55 ? Math.max(9, rock.y - rock.radius - 3) : 20
      } else if (m.regroup > 0) {
        // Split a healthy screen around the target. The last pair closes
        // on the largest opening after losing the formation commander.
        e.orderX = bound(pilot.x + side * (count > 2 ? 21 : 9))
        e.orderY = count > 2 ? 22 : 30
      } else if (e.eliteFighter && e.leadBias) e.orderX = bound(pilot.x + e.leadBias + side * 7)
    }
    for (const [id, m] of this.memory) if (m.seen !== this.tick) this.memory.delete(id)
    return call
  }
}
