import type { Enemy, Player, Shot } from './types'
import type { ChaseFlight } from './chaseFlight'

export const HUNT_SECONDS=5
const OPEN=.32, OUT=.42, STAGGER=.035, HOME=.55, SETTLE=.32
export const HUNT_START=OPEN+OUT+STAGGER*3
export const RETURN_START=HUNT_START+HUNT_SECONDS
export const DOCKED=RETURN_START+HOME+STAGGER*3
const PERIOD=.5

// Slot order matches the four hinges on the left, then the four on the right.
// Hold the formation in the playfield, never in the player's rotating frame.
export type Dragoon = {
  x:number; y:number; lift:number; target:number; tx:number; ty:number; tz:number
  next:number; flash:number
}
export type DragoonSalvo = {age:number; power:number; pods:Dragoon[]; second:boolean}

// The rifles use the normal shot pipeline and never share the pods' clock.
export function fireFreedomRifles(owner:Player,attack:number,emit:(shot:Omit<Shot,'id'>)=>void){
  const damage=Math.ceil((attack+9)*.32)
  for(const railSide of [-1,1] as const) {
    emit({kind:'freedomRay',railSide,x:owner.x+railSide*1.85,y:owner.y-4,vx:0,vy:-158,radius:1.65,damage})
  }
}

export function launchDragoons(owner:Player,attack:number,second=false):DragoonSalvo {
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
export function undocked(t:number,slot:number) {
  const offset=(slot%4)*STAGGER
  return ease((t-OPEN-offset)/OUT)*(1-ease((t-RETURN_START-offset)/HOME))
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

export function advanceDragoons(s:DragoonSalvo,dt:number,owner:Player,flight:ChaseFlight,
  enemies:readonly Enemy[],hit:(e:Enemy,pod:Dragoon,power:number)=>void) {
  s.age+=dt
  const t=s.age
  if(t>=DOCKED+SETTLE-1e-8 || owner.hp<=0)return true
  if(t>=RETURN_START-1e-8){
    for(const p of s.pods)p.flash=0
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
