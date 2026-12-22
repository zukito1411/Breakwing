import type { AsteroidHazard, DestructionPresentationEvent, Enemy, IonStrike, NukeStrike, Player, Shot, Vec } from './types'
import type { BlackHoleCapture } from './blackHoleDistortion'
import type { ChaseFlight } from './chaseFlight'

const unit = (v: number) => Math.max(0, Math.min(1, v))
const signed = (v: number) => Math.max(-1, Math.min(1, v))
const ease = (t: number) => unit(t) ** 2 * (3 - 2 * unit(t))
export const CHASE_FOV = 49
const FOCAL = .5/Math.tan(CHASE_FOV*Math.PI/360)
const STRIDE = .073
const hullScale = (capital?: boolean, elite?: boolean) => capital ? 2.96 : elite ? 2.18 : 1.72
type Kind = 'enemy' | 'rock' | 'bolt' | 'incoming' | 'escort' | 'pickup' | 'effect' | 'debris'
type Projected = Vec & { distance: number; sizeFactor: number; heading: number; worldX: number; worldY: number }
type Contact = Projected & Enemy
export const MAX_FLIGHT_BOLTS = 768
export function isFlightBolt(kind:Shot['kind'],hostile:boolean) {
  return hostile
    ? kind==='enemy'||kind==='blade'||kind==='needle'||kind==='scatterBoss'||
      kind==='boss'||kind==='plasma'||kind==='orbShot'||kind==='voidShot'||kind==='superShot'||
      kind==='squidBubble'||kind==='squidInk'||kind==='squidSpine'||kind==='snakeFang'||kind==='venomSpit'||kind==='poisonCloud'
    : kind==='epyonRay'||kind==='freedomRay'||kind==='wingRail'||kind==='coreBlast'||kind==='spiegelKunai'||kind==='pulse'||kind==='laser'||kind==='needle'||kind==='spread'||kind==='scatter'||
      kind==='rocket'||kind==='homing'
}
export type FlightBolt = Projected & Shot & {
  tailX: number; tailY: number; tailDistance: number; hostile: boolean; tracer: boolean
}

/** A moving camera in flight space. The pilot plane is one focal length
 * from the lens. Cross-track, altitude and longitudinal travel are separate
 * coordinates; no screen position is used to deduce depth. */
export class ChaseView {
  private time = -1
  private run = -1
  private previousX = 50
  private previousY = 53
  private rollRate = 0
  private pitchRate = 0
  private followX = 50
  private followLift = 0
  private aspect = 2
  private ux = .047
  private du = STRIDE
  // Read one live media query per camera. It tracks window resizes and
  // pointer changes without installing a listener or measuring the DOM.
  private readonly desktop = typeof window === 'undefined' ? undefined :
    window.matchMedia?.('(min-width: 1024px) and (min-height: 561px) and (pointer: fine)')
  private closeFlight = false
  private station = 82
  private liftScale = .043
  private horizon = .33
  private principal = .5
  private altitude = .4
  private readonly copies = new WeakMap<object,Projected>()
  private readonly lists = new WeakMap<object,Vec[]>()
  readonly sources = new WeakMap<Enemy,Enemy>()
  readonly waveSources = new WeakMap<Shot,Shot>()
  readonly contacts = new Map<string, Contact>()
  readonly bolts: FlightBolt[] = []
  readonly beams: FlightBolt[] = []
  readonly sight = {x:50,y:40}
  private deckView = false
  center = 50
  pan = 0
  tilt = 0
  turn = 0
  climb = 0
  distance = 0
  speed = 0
  sunSide = 0
  deck: number | undefined
  launch = 0
  clock = 0
  exterior = 0
  private returning = false
  private entryX = 50
  private entryY = 73.7
  deckLight = 0
  opening = 0
  reduced = false
  constructor(readonly flight: ChaseFlight) {}

  reset() { this.time = -1; this.returning=false; this.contacts.clear(); this.bolts.length=0; this.beams.length=0 }

  update(time: number, run: number, pilot: Vec & { chaseY?: number }, paused: boolean, reduced: boolean,
    shared: boolean, boost: number, launch?: number, approach?: number, aspect = 2, ignition = 1, ascent = 0) {
    this.contacts.clear()
    this.bolts.length=0
    this.beams.length=0
    this.aspect = aspect
    if (approach!==undefined && !this.returning) {
      // The last live camera may be at the far edge of a bank or climb.
      const live=this.time>=0 && this.run===run && !this.deckView
      this.entryX=live ? this.xAt(pilot.x,pilot.y) : 50
      this.entryY=live ? this.yAt(pilot.y,(53-(pilot.chaseY ?? 53))*.32) : 73.7
    }
    this.returning=approach!==undefined
    const deck = this.deckView = launch !== undefined || this.returning
    const x = shared || deck ? 50 : pilot.x
    const y = shared || deck || !this.flight.enabled ? 53 : pilot.chaseY ?? 53
    const snap = this.time < 0 || run !== this.run || time < this.time || time-this.time > 450
    const dt = snap || paused ? 0 : Math.min(.08,(time-this.time)/1000)
    const lift = shared || deck ? 0 : (53-y)*.32
    if (snap || reduced || shared || deck) {
      this.followX=x
      this.followLift=lift
      this.turn=this.climb=this.rollRate=this.pitchRate=0
      if (run!==this.run) this.distance=0
    } else if (dt>0) {
      const blend = 1-Math.exp(-dt*8.4)
      this.followX += (x-this.followX)*blend
      this.followLift += (lift-this.followLift)*(1-Math.exp(-dt*6.1))
      // Analytic critically damped response to the pilot's actual travel.
      // Weapon lock never drives the fuselage or the chase camera.
      const rate = 18, decay = Math.exp(-rate*dt)
      const turn = signed((x-this.previousX)/(dt*46))
      const climb = signed((this.previousY-y)/(dt*46))
      const rollImpulse = this.rollRate + rate*(this.turn-turn)
      const pitchImpulse = this.pitchRate + rate*(this.climb-climb)
      this.turn = turn + (this.turn-turn + rollImpulse*dt)*decay
      this.climb = climb + (this.climb-climb + pitchImpulse*dt)*decay
      this.rollRate = (this.rollRate - rate*rollImpulse*dt)*decay
      this.pitchRate = (this.pitchRate - rate*pitchImpulse*dt)*decay
    }
    this.time=time
    this.run=run
    this.previousX=x
    this.previousY=y
    this.reduced=reduced
    this.pan=signed((this.followX-50)/46)
    this.tilt=signed(-this.followLift/12.8)
    this.speed = reduced ? 0 : .21 + .083*Math.max(0,boost)
    this.launch = launch===undefined ? 0 : unit(launch)
    if (!reduced) this.clock += dt
    this.exterior = approach===undefined ? 0 : 1-ease((approach-.37)/.5)
    this.opening = this.returning ? 0 : ease(ignition)
    this.deck = approach!==undefined ? -16*(1-ease(approach/.76))-5*(1-ease((approach-.37)/.63)) :
      launch!==undefined && launch<1 ? 10.6*this.launch**2 : undefined
    this.deckLight = approach!==undefined ? ease((approach-.68)/.31) :
      launch!==undefined ? 1-ease((this.launch-.46)/.29) : 0
    this.distance += dt*this.speed*(deck ? 1-this.deckLight : 1)
    // Frame both pilots in local co-op. In solo flight the spring arm tracks
    // lateral thrust and climb, leaving a little lead room in front of the nose.
    this.ux=shared ? aspect*.0083 : Math.min(.051,aspect*.026)
    this.du=shared ? .017 : STRIDE
    this.closeFlight = !deck && !shared && !!this.desktop?.matches
    this.liftScale=shared && !deck ? .014 : .043
    this.station=shared ? 85 : deck ? 82 : Math.max(13,Math.min(93,pilot.y))
    this.center = shared ? 50 : x-Math.max(-10,Math.min(10,(x-this.followX)*.55+(x-50)*.12))
    this.horizon = deck ? .33+.13*(approach!==undefined ? ease(approach/.78) : 1-ease((this.launch-.57)/.43))
      : .33+.088*this.climb-.064*this.tilt
    this.principal = .5-.032*this.turn
    this.altitude = .407 + this.followLift*.032
    if (!deck && !shared) {
      // Compress only the last part of the spring arm's travel. A fast
      // dive on touch must leave room for the engines and bottom HUD.
      const displacement = this.horizon + this.altitude - lift*this.liftScale - .737
      const room = displacement > 0 ? .081 : .166
      this.altitude += room*Math.tanh(displacement/room)-displacement
    }
    // Rotate toward open sky while allowing the fighter to rise in the
    // frame. Apply the same camera displacement to escorts and pickups.
    if (ascent && !deck && !reduced) {
      this.horizon += ascent*.21
      this.altitude -= ascent*.33
    }
    const dz = 82
    this.sight.x = this.xAt(x+dz*.125*this.turn,this.station-dz)
    this.sight.y = this.yAt(this.station-dz,lift+dz*.12*this.climb)
  }

  focal(height: number) { return height*FOCAL }
  eyeX(width: number) { return width*this.principal }
  eyeY(height: number) { return height*this.horizon }
  range(y: number) {
    // Bring the formation closer on PC. Ease back to the original depth
    // within two focal lengths of the pilot, keeping passes and rear clipping
    // unchanged. Hulls, projectiles and effects all share this projection.
    const depth = (this.station-y)*this.du
    const base = 1 + depth * (this.closeFlight ? 1 - .17*ease(depth/2) : 1)
    // Join the entry curve smoothly at 14 and match its slope across zero.
    if (y >= 14) return Math.max(.14,base)
    if (y >= 0) {
      const t = 1-y/14
      return base + 4*t*t*t*t
    }
    const far = Math.max(0,-y-6)
    const gate = Math.min(6,-y)
    return base + 4 + gate*(8/7 + .125*gate) + (8/7+1.5)*far/(1+.045*far)
  }
  xAt(x: number,y: number) {
    return (this.principal + (x-this.center)*this.ux/this.aspect/this.range(y))*100
  }
  yAt(y: number, lift=0) {
    return (this.horizon + (this.altitude-lift*this.liftScale)/this.range(y))*100
  }
  get stride() { return this.du }
  // Sky layers move with lens attitude, while nearby objects also carry
  // their depth-dependent parallax. Do not steer the sky during docking.
  get skyX() { return this.deckView || this.reduced ? 0 : -.069*this.pan-.041*this.turn }
  get skyY() { return this.deckView || this.reduced ? 0 : this.horizon-.33 }
  get rail() { return this.station }
  get laneWidth() { return this.ux }
  get cameraX() { return (this.center-50)*this.ux }
  get cameraY() { return this.altitude }
  pitch() { return -Math.PI/2 + .45*this.climb + (Math.PI/2-1.43)*this.deckLight }
  yaw() { return -.184*this.turn }
  // Never feed the vertical view's boarding animation back through the
  // perspective divide. The chase pilot stays on a single flight rail.
  deckOriginX(pilot: Vec, shared: boolean) {
    return shared ? this.xAt(pilot.x,pilot.y) : this.returning ? this.entryX : 50
  }
  deckOriginY(pilot: Vec, shared: boolean) {
    return shared ? this.yAt(this.returning ? pilot.y : 82,0) : this.returning ? this.entryY : 73.7
  }
  launchY() { return 65-7*ease(this.launch)+15.7*ease((this.launch-.67)/.33) }

  scale(object: Vec) {
    return (object as Projected).sizeFactor ?? 1
  }
  // Ripple art has an authored size floor and atlas selection. Scale the
  // completed image, so distant flashes never regain a full-size minimum.
  effectScale(point: Vec) { return Math.min(1.3, 1.35/this.depthOf(point)) }
  depthOf(point: Vec) { return (point as Projected).distance ?? 1 }
  capitalScale(y: number) { return hullScale(true) / this.range(y) }
  hullSize(enemy: Enemy, base: number, height: number, scale=this.scale(enemy)) {
    // The winged body spans the flight corridor. Size it against the vertical
    // field of view, easing into the close limit so the approach stays visible.
    if (enemy.isBoss && enemy.bossKind==='devil') return height*Math.min(1.68,this.aspect*1.15)*Math.tanh(3.16*scale)
    const cap = enemy.isBoss ? (enemy.bossKind==='final' ? .42 : enemy.bossKind==='squid' ? .29 : .35) : .76
    return Math.min(height*cap,base*scale)
  }
  muzzle(owner:Player,dx:number,dy:number) {
    const y=owner.y+dy
    return {x:this.xAt(owner.x+dx,y),y:this.yAt(y,this.flight.pilotLift(owner)-dy*this.flight.aimUp)}
  }
  // The network and local co-op simulation retain their shared 2D lanes.
  // Anchor a beam to the point on that lane nearest the flight gate, even
  // for a nearly horizontal sweep where a slope would become singular.
  private readonly gate = {x:0,y:0}
  sharedBeam(x:number,y:number,angle:number|undefined) {
    const dx=angle===undefined ? 0 : Math.cos(angle)
    const dy=angle===undefined ? 1 : Math.sin(angle)
    const along=(50-x)*dx+(82-y)*dy
    this.gate.x=x+dx*along
    this.gate.y=y+dy*along
    return this.gate
  }
  // FlightBolt carries both endpoints in the same world frame used by
  // the hulls. Older peers without beam altitude use the legacy flat projection.
  private projectBeam(s:FlightBolt,shot:Shot) {
    const ray=this.flight.beamRay(shot)
    const wire=shot.chaseBeam
    const wireSource=wire && this.contacts.get('enemy:'+wire[0])
    let source=ray?.owner ?? (wireSource ? this.sources.get(wireSource) : undefined)
    if (!source) {
      for (const e of this.contacts.values()) if (e.isBoss) {
        source=this.sources.get(e)
        break
      }
    }
    const hit=ray?.target ?? (wire ? {x:wire[2],lift:wire[3]} : this.sharedBeam(shot.x,shot.y,shot.angle))
    const target=hit.x
    const lift='lift' in hit ? hit.lift : 0
    const rail='y' in hit ? hit.y : this.station
    const startY=source?.y ?? 18
    const startLift=source ? this.flight.enemyLift(source) : 0
    // Place the muzzle just in front of the bow on its projected bearing.
    s.tailDistance=this.range(startY)*.89
    const port=ray?.port ?? wire?.[1] ?? (source ? this.flight.beamPort(source,shot.x,shot.angle) : 0)
    s.tailX=((source?.x ?? 50)+port-this.center)*this.ux*.89
    s.tailY=(this.altitude-startLift*this.liftScale)*.89
    s.worldX=(target-this.center)*this.ux
    s.worldY=this.altitude-lift*this.liftScale
    s.distance=this.range(rail)
    s.x=this.xAt(target,rail)
    s.y=this.yAt(rail,lift)
    s.hostile=true
    s.tracer=false
    this.beams.push(s)
  }
  ion(strike:IonStrike) {
    return {...strike,x:this.xAt(strike.x,this.station),width:strike.width*this.ux*100/this.aspect}
  }
  nuke(strike:NukeStrike) {
    const end = this.impact({x:strike.targetX,y:strike.targetY,lift:strike.targetLift})
    return {...strike,startX:this.xAt(strike.startX,strike.startY),startY:this.yAt(strike.startY,strike.startLift ?? this.flight.lift),
      targetX:end.x,targetY:end.y}
  }
  impact(point:Vec & {lift?:number}) {
    return {x:this.xAt(point.x,point.y),y:this.yAt(point.y,point.lift ?? this.effectHeight(point))}
  }
  // A wreck retains the altitude of the final hit, then coasts through
  // the camera plane. Fire, fragments and the last hull pose share a centre.
  wreck(source:DestructionPresentationEvent,seconds:number,escape=0) {
    const x=source.x+(source.vx ?? 0)*seconds+(source.seed%2?1:-1)*18*Math.sin(escape*Math.PI/2)
    const y=source.y+(source.vy ?? 1)*seconds-(source.y+110)*escape*escape
    const capital=source.tier==='capital'
    const lift=this.flight.hullLift(source.enemyId ?? 0,source.x,source.y,capital,source.elite)
    const distance=this.range(y)
    const scale=hullScale(capital,source.elite)/distance
    return {x:this.xAt(x,y),y:this.yAt(y,lift),distance,scale,fade:unit((distance-.18)/.48)}
  }
  private project<T extends Vec>(source:T,lift=0): T & Projected {
    let copy = this.copies.get(source)
    if (!copy) {
      copy={x:0,y:0,distance:1,sizeFactor:1,heading:0,worldX:0,worldY:0}
      this.copies.set(source,copy)
    }
    Object.assign(copy,source)
    copy.distance=this.range(source.y)
    copy.worldX=(source.x-this.center)*this.ux
    copy.worldY=this.altitude-lift*this.liftScale
    copy.x=(this.principal + copy.worldX/(this.aspect*copy.distance))*100
    copy.y=(this.horizon + copy.worldY/copy.distance)*100
    if (this.station-source.y < -.85/this.du) copy.y=300
    copy.sizeFactor=1/copy.distance
    return copy as T & Projected
  }

  pilot(player:Player) {
    if (this.deckView) return player
    const p=this.project(player,this.flight.pilotLift(player))
    if(player.spiegelAfterimages?.length) p.spiegelAfterimages=player.spiegelAfterimages.map(ghost=>
      this.project(ghost,this.flight.pilotLift(player)))
    p.mesiahDrones=this.list(player.mesiahDrones,'escort')
    p.mesiahScoutDrones=this.list(player.mesiahScoutDrones,'escort')
    return p
  }

  // The simulation keeps a short snapshot after absorption. Preserve the
  // last depth and lift while it stretches into the projected event horizon.
  capture(source:BlackHoleCapture): BlackHoleCapture {
    const {contact}=source
    let lift=this.flight.lift
    if (source.kind==='enemy') lift=this.flight.enemyLift(source.body)
    if (source.kind==='nuke') lift=0
    if (source.kind==='shot') lift=this.flight.shotLift(source.body)
    if (source.kind==='asteroid') lift=this.flight.rockLift(source.body)
    if (source.kind==='wreck'||source.kind==='meteor') lift=0
    const sample={...source,contact:{x:this.xAt(contact.x,contact.y),y:this.yAt(contact.y,lift)}}
    if (sample.kind==='nuke') sample.body=this.nuke(sample.body)
    else if (sample.kind==='enemy') {
      const body=sample.body
      const p=this.project(body,lift)
      p.sizeFactor=hullScale(body.isBoss,body.isMiniBoss)/p.distance
      p.heading=Math.atan2(body.vx*this.ux,Math.max(.15,body.vy*FOCAL*this.du))
      this.contacts.set('enemy:'+body.id,p)
      this.sources.set(p,body)
      sample.body=p
    } else {
      const body=this.project(sample.body,lift)
      if(sample.kind==='shot' && sample.body.kind==='epyonSlash')this.waveSources.set(body as Shot,sample.body)
      if (sample.kind==='asteroid') body.sizeFactor*=1.58
      sample.body=body
    }
    return sample
  }

  // Reuse frame arrays and projected counterparts. Neither Three nor Pixi
  // can accidentally move a simulation actor, even on a failed render pass.
  list<T extends Vec>(source: readonly T[], kind:Kind, approach=1): T[] {
    let out=this.lists.get(source) as T[]|undefined
    if (!out) { out=[]; this.lists.set(source,out) }
    let n=0
    for (const raw of source) {
      const beam=kind==='incoming' && (raw as Vec as Shot).kind==='beam'
      // Preserve every escort slot, including inactive slots outside the
      // frustum. Normalization depends on the fixed pair/stack indices.
      if (kind!=='escort' && !beam && (raw.y < -100 || (raw.y-this.station)*this.du>.84)) continue
      let lift=0
      if (kind==='enemy') lift=this.flight.enemyLift(raw as Vec as Enemy)
      else if (kind==='rock') lift=this.flight.rockLift(raw as Vec as AsteroidHazard)
      else if (kind==='bolt'||kind==='incoming') lift=this.flight.shotLift(raw as Vec as Shot)
      else if (kind==='escort'||kind==='pickup') lift=this.flight.lift
      else if (kind==='effect') lift=(raw as Vec & { lift?: number }).lift ?? this.effectHeight(raw)
      const p=this.project(raw,lift)
      if (kind==='enemy') {
        const enemy=raw as Vec as Enemy
        const e=p as Projected as Contact
        this.sources.set(e,enemy)
        e.heading=Math.atan2((enemy.fighterBankVx ?? enemy.vx)*this.ux,Math.max(.15,enemy.vy*FOCAL*this.du))
        e.sizeFactor=hullScale(enemy.isBoss,enemy.isMiniBoss)/e.distance
        if (enemy.chargeLane!==undefined) e.chargeLane=this.xAt(enemy.chargeLane,enemy.chargeTargetY ?? this.station)
        if (enemy.chargeTargetY!==undefined) e.chargeTargetY=this.yAt(enemy.chargeTargetY,this.flight.attackLift(enemy))
        if (enemy.fighterAimX!==undefined) e.fighterAimX=this.xAt(enemy.fighterAimX,this.station)
        this.contacts.set('enemy:'+enemy.id,e)
      } else if (kind==='bolt'||kind==='incoming') {
        const shot=raw as Vec as Shot
        const s=p as unknown as FlightBolt
        if(shot.kind==='epyonSlash')this.waveSources.set(s,shot)
        if (beam && shot.life!==undefined) {
          this.projectBeam(s,shot)
          out[n++]=p
          continue
        }
        const tailY=shot.y-shot.vy*.027
        s.vx=(p.x-this.xAt(shot.x-shot.vx*.027,tailY))/.027
        s.vy=(p.y-this.yAt(tailY,this.flight.shotLift(shot,tailY)))/.027
        s.hostile=kind==='incoming'
        p.sizeFactor=Math.min(1.7,Math.max(s.hostile ? .54 : .29,1.05/Math.sqrt(p.distance)))
        s.tracer=this.bolts.length<MAX_FLIGHT_BOLTS && isFlightBolt(shot.kind,s.hostile)
        if (s.tracer) {
          const exposure = shot.kind==='laser' ? .105 : s.hostile ? .095 : .071
          // Stop the trace at the twin rifles' launch plane, above the pilot's hips.
          const start=shot.kind==='freedomRay' && this.flight.enabled ? this.station-3.5 : this.station
          const t=shot.vy<0 && !s.hostile ? Math.max(0,Math.min(exposure,(start-shot.y)/(-shot.vy))) : exposure
          const back=shot.y-shot.vy*t
          s.tailX=(shot.x-shot.vx*t-this.center)*this.ux
          s.tailY=this.altitude-this.flight.shotLift(shot,back)*this.liftScale
          s.tailDistance=this.range(back)
          this.bolts.push(s)
        }
      } else if (kind==='rock') {
        // Travel on the same sight line from the vanishing point. At the
        // handoff both position and velocity match the simulated obstacle.
        if (approach<1) {
          p.distance *= 1+3*(1-unit(approach))**2
          p.x=(this.principal+p.worldX/(this.aspect*p.distance))*100
          p.y=(this.horizon+p.worldY/p.distance)*100
        }
        p.sizeFactor=1.58/p.distance
      }
      else if (kind==='effect') {
        // Project the shutter interval too. A particle travelling along the
        // rail has very little screen velocity near the horizon.
        const spark = p as unknown as Projected & {vx?:number; vy?:number; size:number}
        if (spark.vx!==undefined && spark.vy!==undefined) {
          const back = raw.y - spark.vy*.02
          const depth = this.range(back)
          spark.vx = (p.x-(this.principal+(p.worldX-spark.vx*.02*this.ux)/(this.aspect*depth))*100)*50
          spark.vy = (p.y-(this.horizon+p.worldY/depth)*100)*50
          spark.size *= this.effectScale(p)
        }
      }
      out[n++]=p
    }
    out.length=n
    return out
  }

  private effectHeight(raw:Vec) {
    // Keep local blasts on the surface that was struck.
    const x=(raw.x-this.center)*this.ux, distance=this.range(raw.y)
    let best=.34, lift=Math.abs(raw.y-this.station)<8?this.flight.lift:0
    for (const e of this.contacts.values()) {
      const dx=x-e.worldX, dz=distance-e.distance
      const d=dx*dx+dz*dz
      if (d<best) { best=d; lift=(this.altitude-e.worldY)/this.liftScale }
    }
    return lift
  }

  fighterField(shield = 0, flash = 0) {
    return shield>0 ? .74+.26*unit(flash/.18) : .86*unit(flash/.34)
  }
}

export function chasePilotScale(width: number, height: number) {
  return Math.max(0.85, Math.min(2.65, Math.min(height * 0.37, width * 0.22) /
    (width < 860 ? 72 : width > 1100 ? 100 : 88)))
}


export function drawFlightSight(ctx: CanvasRenderingContext2D, view:ChaseView, pilot: Vec, w: number, h: number, color:string) {
  const target=view.flight.target
  const size=Math.max(8,Math.min(16,h*.021))
  const x=view.flight.enabled?view.sight.x:view.xAt(pilot.x,pilot.y-86)
  const y=view.flight.enabled?view.sight.y:view.yAt(pilot.y-86)
  ctx.save()
  ctx.translate(w*x*.01,h*y*.01)
  ctx.strokeStyle=color
  ctx.shadowColor='#081726'
  ctx.shadowBlur=2
  ctx.lineWidth=1.3
  ctx.beginPath()
  for(let i=0;i<4;i++){
    const a=i*Math.PI*.5
    ctx.moveTo(Math.cos(a)*size*.68,Math.sin(a)*size*.68)
    ctx.lineTo(Math.cos(a)*size*1.3,Math.sin(a)*size*1.3)
    ctx.moveTo(Math.cos(a+.3)*size,Math.sin(a+.3)*size)
    ctx.arc(0,0,size,a+.3,a+Math.PI/2-.3)
  }
  ctx.stroke()
  ctx.fillStyle='#eafcff'
  ctx.fillRect(-1,-1,2,2)
  const lock = target && view.contacts.get('enemy:'+target.id)
  if (lock) {
    ctx.translate((lock.x-x)*w*.01, (lock.y-y)*h*.01)
    ctx.strokeStyle='#ffd686'
    const r=size*1.6
    ctx.beginPath()
    for(const i of [-1,1]) for(const j of [-1,1]) {
      ctx.moveTo(i*r*.56,j*r)
      ctx.lineTo(i*r,j*r)
      ctx.lineTo(i*r,j*r*.56)
    }
    ctx.stroke()
    ctx.font='bold '+Math.round(size*1.08)+'px monospace'
    ctx.fillStyle='#ffe8a5'
    if (!target.isBoss) ctx.fillText(Math.round(4*view.flight.aimDistance)+' m',size*2,3)
  }
  ctx.restore()
}
