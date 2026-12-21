import { raiserMoveSpeed } from './raiserTransAm'
import { fatumBrace } from './duel'
import { releasePose } from './dragoons'
import type { AsteroidHazard, Enemy, Player, Shot, Vec } from './types'

// X is cross-track, Y is the existing campaign's longitudinal station. Lift
// is an independent axis. One grid interval corresponds to four metres.
const clampFlight = (a: number, b: number, v: number) => Math.max(a, Math.min(b,v))
type Aim = { x:number; lift:number }
type BeamLock = Aim & { owner:Enemy; port:number; target:Aim }
type Trajectory = { start: number; lift: number; slope: number }

// The chase camera cannot show a tail gun or a broadside at the pilot plane.
// Only the authoritative simulation schedules fire. Shared-screen pilots use
// the same forward check against their own assigned target.
export function inChaseFiringArc(gunner: Vec, target: Vec) {
  const range = target.y - gunner.y
  return range >= 27 && Math.abs(target.x - gunner.x) <= range * .78 + 3
}

export class ChaseFlight {
  private pilot?: Player
  private trajectories = new WeakMap<Shot, Trajectory>()
  private locks = new WeakMap<Enemy, Aim>()
  private rays = new WeakMap<Shot, BeamLock>()
  readonly strikeHeight = 3.2
  private run = -1
  private barrel = -1
  private volleyWait = 0
  private lateralSpeed = 0
  private verticalSpeed = 0
  private climbY = 53
  get controlY() { return this.climbY }
  set controlY(y: number) {
    this.climbY = y
    if (this.pilot && this.steering) this.pilot.chaseY = y
  }
  chase = false
  steering = false
  levelField = false
  enabled = false
  aimX = 0
  aimUp = 0
  aimDistance = 90
  target?: Enemy

  get lift() { return (53 - this.controlY) * .32 }

  begin(player: Player, run: number, enabled: boolean, chase = enabled, steering = enabled, levelField = false) {
    if (this.chase === chase && this.enabled === enabled && this.steering === steering && this.levelField === levelField && player === this.pilot && run === this.run) return
    const priorY = steering && this.steering && player === this.pilot && run === this.run
      ? this.controlY : 53
    this.chase = chase
    this.enabled = enabled
    this.steering = steering
    this.levelField = levelField
    this.pilot = player
    this.run = run
    this.controlY = priorY
    this.barrel = -1
    this.volleyWait = 0
    this.lateralSpeed = this.verticalSpeed = 0
    this.aimX = this.aimUp = 0
    this.aimDistance = 90
    this.target = undefined
    this.trajectories = new WeakMap()
    this.locks = new WeakMap()
    this.rays = new WeakMap()
  }

  // Use the existing acceleration, controller deadzones, ship stats and boost
  // once. Keep the rail station separate from the pilot's climb input.
  finishMove(player: Player, station: number, dt: number, previousX: number, inGravityWell = false) {
    // Integrate a short thruster response exactly. A large drag must not
    // move the pilot across half the arena in one frame.
    if (dt <= 0) { player.y = station; return }
    const speedLimit = player.ship.speed * 82 * raiserMoveSpeed(player)
    const dx = (player.x - previousX) / dt
    const dy = (player.y - this.controlY) / dt
    const limit = Math.min(1, speedLimit / Math.max(.001, Math.hypot(dx, dy)))
    const vx = dx * limit, vy = dy * limit
    const response = 31
    const blend = 1 - Math.exp(-response * dt)
    const nextX = previousX + vx*dt + (this.lateralSpeed-vx)*blend/response
    const nextY = this.controlY + vy*dt + (this.verticalSpeed-vy)*blend/response
    player.x = clampFlight(4, 96, nextX)
    player.chaseY = this.controlY = clampFlight(13, 93, nextY)
    this.lateralSpeed = nextX !== player.x ? 0 : this.lateralSpeed + (vx-this.lateralSpeed)*blend
    this.verticalSpeed = nextY !== this.controlY ? 0 : this.verticalSpeed + (vy-this.verticalSpeed)*blend
    // A rift moves the rail itself. The normal return thrust would
    // otherwise cancel the pull each tick, leaving only sideways drift.
    player.y = inGravityWell ? station : station + clampFlight(-dt * 18,dt * 18,82-station)
  }

  enemyLift(enemy: Enemy) {
    // Keep practice drones in the pilot's firing plane even at full climb.
    if (this.enabled && enemy.trainingTarget) return this.lift
    const strike = enemy.rivalStrike
    if (strike?.lift !== undefined && this.enabled && !this.levelField)
      return 2.4 + (strike.lift - 2.4) * strike.reach
    return this.hullLift(enemy.id,enemy.x,enemy.y,enemy.isBoss,enemy.isMiniBoss)
  }
  hullLift(id:number,x:number,y:number,capital=false,elite=false) {
    if (!this.enabled || this.levelField) return 0
    if (capital) return 5.2 + 1.8 * Math.sin(x*.075)
    if (elite) return 2.4
    const entry = clampFlight(0,1,(54-y)/60)
    const band = (id*13%19) - 9
    return band * (.68 + entry*.66) + 1.45*Math.sin(y*.083+id*3)
  }
  rockLift(rock: AsteroidHazard) {
    return this.enabled && !this.levelField ? (rock.id * 7 % 21) - 7 : 0
  }
  pilotLift(pilot: Player) { return this.enabled ? (53 - (pilot.chaseY ?? 53)) * .32 : 0 }

  correctControlY(player: Player, y: number) {
    player.chaseY = this.controlY = clampFlight(13, 93, y)
  }

  writeShotPath(shot: Omit<Shot, 'id'>, pilot: Player) {
    if (!this.steering || this.pilot !== pilot) return
    shot.chasePath = [this.lift + pilot.y * this.aimUp, -this.aimUp]
  }

  shotPath(shot: Shot) {
    const path = this.trajectories.get(shot)
    if (path) return path
    if (!shot.chasePath) return undefined
    return { start: 0, lift: shot.chasePath[0], slope: shot.chasePath[1] }
  }

  // Resolve a blast once at birth. A drifting fragment must not snap onto
  // another fighter when it crosses its lane a few frames later.
  effectLift(x:number, y:number, enemies:readonly Enemy[], rocks:readonly AsteroidHazard[]) {
    if (!this.enabled) return undefined
    let best = 64, lift = 0
    if (this.pilot) {
      const d = (x-this.pilot.x)**2 + (y-this.pilot.y)**2
      if (d < best) { best=d; lift=this.lift }
    }
    for (const e of enemies) {
      const d = (x-e.x)**2 + (y-e.y)**2
      if (d < best) { best=d; lift=this.enemyLift(e) }
    }
    for (const rock of rocks) {
      const d = (x-rock.x)**2 + (y-rock.y)**2
      if (d < best) { best=d; lift=this.rockLift(rock) }
    }
    return lift
  }

  // A small forward cone helps automatic fire meet a contact in the same
  // lane. An unassisted round keeps the heading it had on leaving the hull.
  sight(player: Player, enemies: readonly Enemy[], lateral: number, vertical: number, cloak?: (enemy:Enemy)=>number) {
    if (!this.enabled) return
    const steer = clampFlight(-1,1,lateral/48)*.125
    const climb = clampFlight(-1,1,vertical/48)*.12
    const tracked = this.target
    let best = Infinity
    this.target = undefined
    this.aimX = steer
    this.aimUp = climb
    this.aimDistance = 90
    for (const enemy of enemies) {
      const dz = player.y - enemy.y
      if (enemy.hp<=0 || dz<4 || enemy.y < -3 || (enemy.isBoss && cloak && cloak(enemy)>.8)) continue
      const dx = enemy.x-player.x
      const dy = this.enemyLift(enemy)-this.lift
      const lateralError = Math.abs(dx-steer*dz)
      const heightError = Math.abs(dy-climb*dz)
      const allowance = enemy.isBoss ? enemy.radius*.8 : enemy.radius*.36
      if (lateralError>allowance+dz*.066 || heightError>allowance+dz*.125+1.6) continue
      const score = lateralError + heightError*.6 + dz*.035 - (tracked === enemy ? 1.4 : 0)
      if (score>=best) continue
      best = score
      this.target = enemy
      this.aimX = clampFlight(-.22,.22,dx/dz)
      this.aimUp = clampFlight(-.33,.33,dy/dz)
      this.aimDistance = dz
    }
  }

  launch(shot: Omit<Shot,'id'>, pilot: Player) {
    if (!this.steering || this.pilot!==pilot) return
    // Paired light traces share one hit lane. Spiegel throws from the right hand.
    let port = shot.epyonMini ? (shot.x-pilot.x)*.7 : shot.railSide ? shot.railSide*1.85 : shot.kind==='coreBlast' ? 0 : shot.kind==='spiegelKunai' ? 1.2 : clampFlight(-2,2,shot.x-pilot.x)
    // Keep the four GN ports distinct instead of merging each side into one rail.
    if (shot.gnPort) port=shot.x-pilot.x
    else if (shot.kind==='freedomRay' && shot.railSide) {
      const spread=pilot.dragoons ? releasePose(pilot.dragoons.age) : pilot.duel?.flight ? fatumBrace(pilot.duel.flight.age) : 0
      port+=shot.railSide*3.2*spread
    }
    if (!shot.railSide && (shot.kind==='pulse' || shot.kind==='needle' || shot.kind==='laser')) {
      const side = Math.abs(port)>.02 ? Math.sign(port) : this.barrel
      this.barrel = -side
      port = side*(shot.kind==='needle'?2.15:1.78)
    }
    const origin = shot.railSide ? 3.5 : shot.kind==='rocket' || shot.kind==='homing' ? .85 : Math.abs(port)>1.4 ? .65 : 2.35
    shot.x = pilot.x + port + origin*this.aimX
    shot.y = pilot.y - origin
    if (shot.vy<0 && shot.kind!=='homing') {
      shot.vx += -shot.vy*(this.aimX-port/Math.max(5,this.aimDistance-origin))
    }
  }

  // Spend a slot per intact volley. Scripted crossfires and bosses keep
  // their authored timing, but count against space for incidental shots.
  advanceFire(dt: number) {
    this.volleyWait = Math.max(0, this.volleyWait - dt)
  }
  fighterSlots(available: number, incoming: number) {
    if (!this.enabled) return available
    return this.volleyWait > 0 ? 0 : Math.max(0, Math.min(available, 9 - incoming))
  }
  registerVolley(enemy: Enemy, shots: Shot[], first: number, player: Player, enemies: readonly Enemy[], locked: boolean) {
    if (!this.enabled || first === shots.length) return
    if (!locked) this.commit(enemy,player)
    const incidental = !enemy.isBoss && !enemy.isMiniBoss && enemy.cruiseManeuver !== 'crossfire'
    if (incidental) this.volleyWait = .21 + .045 * (shots.length - first - 1)
    for (let j = first; j < shots.length; j++) {
      const shot = shots[j]
      // Slow both components equally so the muzzle and intercept still agree.
      if (incidental) { shot.vx *= .84; shot.vy *= .84 }
      if (shot.kind==='beam' && shot.life!==undefined) {
        // Retain the emitting hull, but never follow the pilot after wind-up.
        const aim = this.locks.get(enemy)
        this.rays.set(shot,{owner:enemy,port:this.beamPort(enemy,shot.x,shot.angle),
          x:aim?.x ?? player.x,lift:aim?.lift ?? this.pilotLift(player),target:{x:0,lift:0}})
      }
      this.track(shot, true, player, enemies, enemy)
    }
  }

  // Keep every burst and its telegraph in the plane chosen at wind-up.
  commit(enemy: Enemy, pilot = this.pilot) {
    const lock=this.locks.get(enemy)
    const x=pilot?.x ?? 50, lift=pilot ? this.pilotLift(pilot) : 0
    if (lock) { lock.x=x; lock.lift=lift }
    else this.locks.set(enemy,{x,lift})
  }
  lockCrossfire(enemy: Enemy) {
    if (this.enabled && !this.locks.has(enemy)) this.commit(enemy)
  }
  windup(enemy: Enemy, seconds: number, pilot = this.pilot) {
    if (!this.enabled) return seconds
    this.commit(enemy,pilot)
    return seconds + .24
  }
  attackLift(enemy: Enemy) { return this.locks.get(enemy)?.lift ?? this.lift }
  // Separate emitters across the bow. Freeze this local offset at release
  // so rolling a sweep never switches it to the other side of the hull.
  beamPort(owner:Enemy,x:number,angle?:number) {
    const pattern=owner.chargePattern
    const half=owner.radius*.36
    if (owner.bossAttackPattern==='twinBeam') return x<clampFlight(26,74,owner.bossAimX ?? 50) ? -half : half
    if (angle!==undefined && (pattern==='cross'||pattern==='rotate')) {
      const first=pattern==='rotate' ? owner.phase+Math.PI/4 : owner.chargeLane<50 ? Math.PI/4 : -Math.PI/4
      return Math.cos(angle-first)>.7 ? -half : half
    }
    if (pattern==='pincer'||pattern==='trident'||pattern==='scatter') {
      return half*clampFlight(-1,1,(x-owner.chargeLane)/24)
    }
    return 0
  }
  // Aim points in the cross-track / altitude plane. A straight laser stays
  // on its mark. A sweeping laser traverses a finite path through the lock.
  beamTarget(out:Aim, owner:Enemy, x:number, y:number, angle:number|undefined, progress:number,
    lock: Aim | undefined = this.locks.get(owner)) {
    const lift = lock?.lift ?? this.lift
    const center = lock?.x ?? this.pilot?.x ?? 50
    const travel = 2*clampFlight(0,1,progress)-1
    if (angle===undefined) {
      out.x=x
      out.lift=lift
    } else if (angle===0) {
      out.x=center+travel*9
      out.lift=(53-y)*.32
    } else {
      out.x=center+Math.cos(angle)*travel*9
      out.lift=lift-Math.sin(angle)*travel*7
    }
    return out
  }
  beamRay(shot:Shot) {
    const ray=this.rays.get(shot)
    if (ray) this.beamTarget(ray.target,ray.owner,shot.x,shot.y,shot.angle,
      1-(shot.life ?? 0)/Math.max(.01,shot.maxLife ?? 1),ray)
    return ray
  }
  beamRadius(radius:number, pilotRadius:number) {
    return .31*radius + .66*this.cockpitRadius(pilotRadius)
  }
  beamHits(shot:Shot, pilot:Player, pilotRadius:number) {
    const ray=this.beamRay(shot)
    if (!ray || ray.owner.y>=pilot.y) return false
    const dx=pilot.x-ray.target.x, dy=this.pilotLift(pilot)-ray.target.lift
    return dx*dx+dy*dy <= this.beamRadius(shot.radius,pilotRadius)**2
  }
  cockpitRadius(radius: number) { return this.enabled ? .63*radius : radius }
  inStrike(enemy: Enemy, target: Player, x: number, y: number, width: number, depth: number, height:number=this.strikeHeight) {
    return Math.abs(target.x-x)<width && Math.abs(target.y-y)<depth &&
      (!this.enabled || Math.abs(this.pilotLift(target)-this.attackLift(enemy))<height)
  }

  track(shot: Shot, hostile: boolean, player: Player, enemies: readonly Enemy[], owner?: Enemy) {
    if (!this.enabled || this.trajectories.has(shot) || shot.chasePath) return
    if (!hostile) {
      this.trajectories.set(shot,{start:player.y,lift:this.pilotLift(player),slope:-this.aimUp})
      return
    }
    // Sample the muzzle and the target altitude *once*. Moving out of that
    // plane after a hostile volley has launched is a real dodge.
    const aim = owner ? this.attackLift(owner) : this.pilotLift(player)
    let lift = owner ? this.enemyLift(owner) : 0, closest = Infinity
    if (!owner) for (const enemy of enemies) {
      const distance = (enemy.x-shot.x)**2+(enemy.y-shot.y)**2
      if (distance<closest) {
        lift = this.enemyLift(enemy)
        closest = distance
      }
    }
    lift = shot.muzzleLift ?? lift
    const dz = player.y-shot.y
    if (Math.abs(dz)<=2 || (owner && shot.kind==='poisonCloud' && Math.abs(dz)<12)) lift=aim
    this.trajectories.set(shot,{start:shot.y,lift,slope:lift===aim?0:(aim-lift)/dz})
  }

  guide(shot: Shot, target: Enemy | Player, dt: number) {
    const path = this.shotPath(shot)
    if (!path) return
    this.trajectories.set(shot,path)
    const destination = 'ship' in target ? this.pilotLift(target) : this.enemyLift(target)
    const lift = this.shotLift(shot)
    path.lift = lift + (destination-lift)*(1-Math.exp(-8.35*dt))
    path.start = shot.y
    path.slope = 0
  }
  shotLift(shot: Shot, y = shot.y) {
    if(shot.epyonLift!==undefined)return shot.epyonLift
    // Shared flight keeps collision on the flat playfield. Blend back to it
    // over the first few units of travel without changing the simulation.
    if(!this.enabled && shot.muzzleY!==undefined && shot.muzzleLift!==undefined)
      return shot.muzzleLift*Math.max(0,1-Math.abs(y-shot.muzzleY)/12)
    const path = this.trajectories.get(shot)
    if (path) return path.lift+(y-path.start)*path.slope
    return shot.chasePath ? shot.chasePath[0]+y*shot.chasePath[1] : 0
  }
  separation(a: Vec, b: Vec, liftA: number, liftB: number) {
    return (a.x-b.x)**2 + (a.y-b.y)**2 + (liftA-liftB)**2
  }
}
