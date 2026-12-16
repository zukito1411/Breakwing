import { cutAngles, cutRelease, lashContact } from './epyonMotion'
import type { Player, Enemy, Shot } from './types'
import type { ChaseFlight } from './chaseFlight'

export const EPYON_SWITCH_SECONDS = 5
export const EPYON_FOLD_SECONDS = .86
const swings = [.44,.40,.53,.5,.47,.60]
// Each phrase uses all six attacks once. Keep the cursor independent of
// the current pose so a form change cannot restart the opener.
const sequence = [0,1,2,3,4,5, 0,3,1,4,2,5] as const
export type EpyonState = {
  dragon:boolean; fold:number; move:number; phase:number; fired:boolean; volley:number
  nextMove:number; target:number; x:number; y:number; lift:number
}
const ready = ():EpyonState => ({dragon:false,fold:0,move:-1,nextMove:0,phase:0,fired:false,volley:0,target:-1,x:0,y:0,lift:0})
type Emit=(s:Omit<Shot,'id'>)=>void

// Snap sub-nanosecond residue at the final simulation step so the button
// reopens on the same tick at 30, 60 and 120 Hz.
export function epyonCooldown(remaining:number,dt:number) {
  return remaining<=dt+1e-9 ? 0 : remaining-dt
}

export function switchEpyon(p:Player) {
  if(p.hp<=0 || p.specialCooldown>0)return false
  const s=p.epyon??=ready()
  s.dragon=!s.dragon
  // Keep the current strike while the arms retract. Its pose fades into the
  // folding rig and cannot emit another hit during the transition.
  if(!s.dragon){s.move=-1;s.phase=0}
  s.volley=0
  s.target=-1
  s.fired=false
  p.fireCooldown=EPYON_FOLD_SECONDS
  p.specialCooldown=EPYON_SWITCH_SECONDS
  return true
}

// The wind-up commits a contact, then follows it only until the instant of
// the strike. Retraction is visual and cannot deal damage on the return.
function aim(s:EpyonState,p:Player,enemies:readonly Enemy[],flight:ChaseFlight,lock:boolean) {
  const steer=flight.enabled?flight.aimX:0, climb=flight.enabled?flight.aimUp:0
  const origin=flight.enabled?flight.lift:0
  let best=Infinity
  if(!lock){
    s.target=-1
    const reach=Math.min(72,Math.max(10,p.y-4))
    s.x=p.x+steer*reach+(s.move===3?-5:s.move===4?5:0)
    s.y=p.y-reach
    s.lift=origin+climb*reach
  }
  for(const e of enemies){
    if(e.hp<=0 || e.y<0 || (lock && e.id!==s.target))continue
    const dz=p.y-e.y
    if(dz<1 || dz>98)continue
    const z=flight.enabled?flight.enemyLift(e):0
    const dx=e.x-p.x-steer*dz, dy=z-origin-climb*dz
    const miss=Math.hypot(dx,dy)
    if(miss>e.radius+14+dz*.24)continue
    const score=miss+dz*.18+dx*(s.move===3?.23:s.move===4?-.23:0)
    if(score>=best)continue
    best=score
    s.target=e.id
    s.x=e.x;s.y=e.y;s.lift=z
  }
}

// Reuse the pilot's simulation countdown, including co-op prediction.
// The same move index and phase drive the wrist, whip and hit timestamps.
export function fireEpyon(p:Player,enemies:readonly Enemy[],flight:ChaseFlight,attack:number,emit:Emit) {
  const s=p.epyon??=ready()
  const progress=Math.max(0,Math.min(1,(EPYON_SWITCH_SECONDS-p.specialCooldown)/EPYON_FOLD_SECONDS))
  s.fold=s.dragon?progress:1-progress
  if(progress<1-1e-7)return
  const power=attack+9
  if(s.dragon){
    s.move=-1
    s.phase=0
    if(p.fireCooldown>0)return
    p.fireCooldown=.16
    for(const side of [-1,1] as const)emit({kind:'epyonRay',railSide:side,x:p.x+side*2,y:p.y-6,
      vx:0,vy:-154,damage:Math.max(1,Math.round(power*.40)),radius:1.6})
    if(s.volley===0){
      for(const lane of [-2,-1,1,2])emit({kind:'homing',epyonMini:true,x:p.x+lane*2.4,y:p.y-2,
        vx:lane*17,vy:-68,turn:7,damage:Math.max(1,Math.round(power*.54)),radius:1.38})
    }
    s.volley=(s.volley+1)%8
    return 'laser'
  }
  if(p.fireCooldown<=0){
    const index=s.nextMove ?? 0
    s.move=sequence[index]
    s.nextMove=(index+1)%sequence.length
    p.fireCooldown=swings[s.move]
    s.fired=false
    if(s.move>=3)aim(s,p,enemies,flight,false)
  }
  if(s.move<0)return
  s.phase=Math.max(0,1-p.fireCooldown/swings[s.move])
  if(s.fired)return
  if(s.move>=3)aim(s,p,enemies,flight,true)
  if(s.phase<(s.move<3 ? cutRelease : lashContact))return
  s.fired=true
  if(s.move<3){
    emit({kind:'epyonSlash',x:p.x,y:p.y-4,vx:0,vy:-113,damage:Math.round(power*(s.move===2?3.7:2.9)),
      angle:cutAngles[s.move],radius:s.move===2?5.4:4.35})
    return 'sword'
  }
  // One contact through the same hit/armor pipeline as the traveling waves.
  emit({kind:'epyonLash',x:s.x,y:s.y,epyonLift:s.lift,vx:0,vy:0,life:1,
    damage:Math.round(power*(s.move===5?4.15:3.18)),radius:3.6})
  return 'whip'
}
