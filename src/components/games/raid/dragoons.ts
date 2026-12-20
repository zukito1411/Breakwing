import type { Enemy, Player, Shot } from './types'
import type { ChaseFlight } from './chaseFlight'

export const DRAGOON_COOLDOWN=13
export const HUNT_SECONDS=5
const OPEN=.32, OUT=.42, STAGGER=.035, HOME=.55, SETTLE=.32
export const HUNT_START=OPEN+OUT+STAGGER*3
export const RETURN_START=HUNT_START+HUNT_SECONDS
export const FULL_BURST_SECONDS=1
export const FULL_BURST_END=HUNT_START+FULL_BURST_SECONDS
export const DOCKED=RETURN_START+HOME+STAGGER*3
const PERIOD=.5

// Slot order matches the four hinges on the left, then the four on the right.
// Hold the formation in the playfield, never in the player's rotating frame.
export type Dragoon = {
  x:number; y:number; lift:number; target:number; tx:number; ty:number; tz:number
  next:number; flash:number
}
// Only the eight pods detach. The extra four locks belong to the suit,
// left/right rifles first, then left/right waist cannons.
export type DragoonSalvo = {
  age:number; power:number; pods:Dragoon[]; second:boolean
  burst?:{guns:Dragoon[]; ticks:number}
}

export function freedomReady(p:Player,hold?:boolean){
  if(p.hp<=0 || p.dragoons)return false
  const tap=!p.dragoonCooldown, burst=!p.specialCooldown
  return hold===undefined ? tap || burst : hold ? burst : tap
}

export function startFreedom(p:Player,attack:number,hold:boolean,cooldown:number,second=false){
  if(!freedomReady(p,hold))return false
  const s=p.dragoons=launchDragoons(p,attack,second)
  if(hold){
    s.burst={guns:s.pods.slice(0,4).map(pod=>({...pod})),ticks:0}
    p.specialCooldown=cooldown
  }else p.dragoonCooldown=DRAGOON_COOLDOWN
  p.invuln=Math.max(p.invuln,hold?1.15:.85)
  return true
}

// The rifles use the normal shot pipeline and never share the pods' clock.
export function fireFreedomRifles(owner:Pick<Player,'x'|'y'|'dragoons'>,attack:number,emit:(shot:Omit<Shot,'id'>)=>void){
  if(owner.dragoons?.burst && owner.dragoons.age<FULL_BURST_END-1e-8)return false
  const damage=Math.ceil((attack+9)*.32)
  for(const railSide of [-1,1] as const) {
    emit({kind:'freedomRay',railSide,x:owner.x+railSide*1.85,y:owner.y-4,vx:0,vy:-158,radius:1.65,damage})
  }
  return true
}

export function launchDragoons(owner:Pick<Player,'x'|'y'>,attack:number,second=false):DragoonSalvo {
  return {age:0,second,power:Math.ceil((attack+9)*1.25),pods:Array.from({length:8},(_,i)=>({
    x:owner.x,y:owner.y,lift:0,target:-1,tx:owner.x,ty:owner.y-20,tz:0,
    next:HUNT_START+(i%4)*.064+(i>=4?.032:0),flash:0,
  }))}
}
function ease(x:number){
  const t=Math.max(0,Math.min(1,x))
  return t*t*(3-2*t)
}
export function releasePose(t:number){
  const open=ease(t/OPEN)*(1-ease((t-HUNT_START)/.33))
  const close=ease((t-RETURN_START+.18)/.35)*(1-ease((t-DOCKED)/SETTLE))
  return open+close
}
export function fullBurstPose(s?:DragoonSalvo){
  return s?.burst ? ease(s.age/.5)*(1-ease((s.age-FULL_BURST_END)/HOME)) : 0
}
function recallAt(s:DragoonSalvo){
  return s.burst ? FULL_BURST_END : RETURN_START
}
export function undocked(s:DragoonSalvo,slot:number) {
  const offset=(slot%4)*STAGGER
  return ease((s.age-OPEN-offset)/OUT)*(1-ease((s.age-recallAt(s)-offset)/HOME))
}

const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x))
const reach=[11,28,34,17], secondReach=[22,36,23,7]
const stations=[-17,-8,8,18], levels=[10,5,-3,-8]
const minRange=[28,25,21,12]
// Retain a lock through the visible beam. Before each salvo distribute the
// remaining guns by load, using range to break ties. A lone boss takes all 8.
function acquire(s:DragoonSalvo,pod:Dragoon,enemies:readonly Enemy[]){
  let best:Enemy|undefined, cost=Infinity
  for(const e of enemies){
    if(e.hp<=0)continue
    let load=0
    for(const other of s.pods)if(other!==pod && other.target===e.id)load++
    const score=load*230+Math.hypot(e.x-pod.x,e.y-pod.y)-(e.isBoss?38:0)-(pod.target===e.id?7:0)
    if(score<cost){best=e;cost=score}
  }
  return best
}

// Full Burst holds a symmetric screen around the moving pilot. The spread
// in depth and altitude keeps all eight weapons distinct in the rear view.
const arcX=[9,22,30,18], arcY=[29,21,9,-1], arcLift=[12,7,-1,-6]
// Compress the original twenty volleys into five. A sustained single
// boss lock deals at least 60% of max HP before shields and armor.
const BURST_PULSES=5
export const BURST_PERIOD=FULL_BURST_SECONDS/BURST_PULSES
type Hit=(enemy:Enemy,gun:Dragoon,power:number)=>void
function advanceBurst(s:DragoonSalvo,owner:Player,flight:ChaseFlight,enemies:readonly Enemy[],hit:Hit){
  const burst=s.burst!, t=s.age-HUNT_START
  // A single clock for all twelve beams, including frames that cross a tick.
  const due=clamp(Math.floor((t+1e-8)/BURST_PERIOD)+1,0,BURST_PULSES)
  const ticks=due-burst.ticks
  burst.ticks=due
  const lift=flight.pilotLift(owner), chase=flight.chase
  const cx=chase ? owner.x : clamp(owner.x,32,68)
  const cy=chase ? owner.y : Math.max(34,owner.y)
  const forward=chase?flight.aimX:0, up=chase?flight.aimUp:0
  let priority:Enemy|undefined, best=Infinity
  for(const e of enemies){
    if(e.hp<=0 || e.y>=owner.y)continue
    const depth=owner.y-e.y
    const score=Math.abs(e.x-owner.x-depth*forward)+depth*.1-(e.isBoss?100:e.isMiniBoss?30:0)
    if(score<best){priority=e;best=score}
  }
  // Resolve every lock before applying damage. A kill from the first beam
  // must not steer the others elsewhere halfway through the same pulse.
  for(let i=0;i<12;i++){
    const pod=i<8, lane=i%4, side=(pod ? i<4 : i%2===0)?-1:1
    const p=pod?s.pods[i]:burst.guns[i-8]
    const depth=pod ? (chase ? 15+arcY[lane]*.55 : arcY[lane]) : 4
    const offset=pod ? arcX[lane]*(chase?.68:1) : i<10?3.6:1.7
    p.x=(pod?cx:owner.x)+side*offset+depth*forward
    p.y=(pod?cy:owner.y)-depth
    p.lift=lift+depth*up+(pod?arcLift[lane]:i<10?1:-1)
    const target=pod ? (ticks ? undefined : enemies.find(e=>e.id===p.target && e.hp>0)) ?? acquire(s,p,enemies) : priority
    p.target=target?.id??-1
    const spread=pod?.22+lane*.18:i<10?.44:.13
    p.tx=target ? target.x+side*target.radius*spread : owner.x+side*spread*55+forward*(owner.y+6)
    p.ty=target?.y??-6
    p.tz=target ? flight.enemyLift(target) : lift+up*(owner.y+6)+(pod?arcLift[lane]:0)
    p.flash=due ? clamp(FULL_BURST_END-s.age,0,.185) : 0
  }
  if(!ticks)return
  for(let i=0;i<12;i++){
    const p=i<8?s.pods[i]:burst.guns[i-8]
    const target=enemies.find(e=>e.id===p.target && e.hp>0)
    if(!target)continue
    const power=Math.ceil(s.power*(i<8?.28:i<10?.55:.44))*(20/BURST_PULSES)
    const floor=target.isBoss ? Math.ceil(target.maxHp*.60/(12*BURST_PULSES)) : 0
    hit(target,p,Math.max(power,floor)*ticks)
  }
}

export function advanceDragoons(s:DragoonSalvo,dt:number,owner:Player,flight:ChaseFlight,
  enemies:readonly Enemy[],hit:Hit) {
  s.age+=dt
  const t=s.age
  if(owner.hp<=0)return true
  const recall=recallAt(s)
  if(t>=recall-1e-8){
    // Account for any final pulse crossed by a long frame exactly once.
    if(s.burst && s.burst.ticks<BURST_PULSES)advanceBurst(s,owner,flight,enemies,hit)
    for(const p of s.pods)p.flash=0
    if(s.burst)for(const p of s.burst.guns)p.flash=0
    return t>=recall+HOME+STAGGER*3+SETTLE-1e-8
  }
  if(s.burst){
    advanceBurst(s,owner,flight,enemies,hit)
    return false
  }
  const ownLift=flight.pilotLift(owner)
  for(let i=0;i<8;i++){
    const p=s.pods[i], side=i<4?-1:1, lane=i%4
    p.flash=Math.max(0,p.flash-dt)
    const due=t+1e-8>=p.next
    let target=enemies.find(e=>e.id===p.target && e.hp>0)
    // Preserve the last impact for the full pulse, even on a one-shot kill.
    if(!target && p.flash>0)continue
    if(!target || due){
      target=acquire(s,p,enemies)
      if(p.target!==target?.id)p.flash=0
      p.target=target?.id??-1
    }
    if(target){
      p.tx=target.x+side*target.radius*(target.isBoss?.18+.105*lane:.08)
      p.ty=target.y
      p.tz=flight.enemyLift(target)
    }else{
      p.tx=owner.x+side*(3+lane*3)
      p.ty=owner.y-55
      p.tz=ownLift
    }

    // Four staggered stations on each flank. Approach the target from the
    // pilot's side rather than flying into its collision volume.
    const phase=t*2.65+i*1.83
    const radius=(s.second?secondReach:reach)[lane]
    const center=target ? owner.x*.39+target.x*.61 : owner.x
    // In solo chase the camera moves with the pilot. Hold both flanks in
    // front of the camera, even when a fighter passes close to the cockpit.
    const anchor=flight.enabled ? clamp(center,owner.x-8,owner.x+8) : clamp(center,39,61)
    const dx=anchor+side*radius+Math.cos(phase)*2.3
    const ahead=target ? target.y : owner.y-43
    const station=clamp(ahead*.51+owner.y*.49,29,62)+stations[lane]+Math.sin(phase)*2.4
    const dy=flight.enabled ? Math.min(station,owner.y-minRange[lane]) : station
    const dz=ownLift*.45+p.tz*.55+levels[lane]+Math.sin(phase)*1.6
    const response=1-Math.exp(-dt*(t<HUNT_START?16:7.6))
    p.x+=(dx-p.x)*response
    p.y+=(dy-p.y)*response
    p.lift+=(dz-p.lift)*response
    if(due){
      p.next+=PERIOD
      if(target){
        p.flash=.185
        hit(target,p,s.power)
      }
    }
  }
  // Pairwise correction keeps neighboring lanes apart even when their
  // respective targets cross. The launch/return blend is handled by the rig.
  for(let pass=0;pass<3;pass++)for(let i=1;i<8;i++)for(let j=0;j<i;j++){
    const a=s.pods[i],b=s.pods[j]
    const x=a.x-b.x,y=a.y-b.y,d=Math.hypot(x,y)
    if(d>=11)continue
    const gap=(11-d)*.5
    const dx=d?x*gap/d:0,dy=d?y*gap/d:gap
    a.x+=dx;a.y+=dy;b.x-=dx;b.y-=dy
  }
  return false
}
