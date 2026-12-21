import { HUNT_SECONDS } from './dragoons'
import type { Enemy, Player, Shot, Vec } from './types'
import type { ChaseFlight } from './chaseFlight'

// Three evenly spaced Fangs fire per pulse. Each of the twelve gets
// eight passes before the finisher. The camera intro has its own clock.
const pulses=32, firstPulse=.25, interval=.15, recall=.32
type Pod = Vec & {lock?:number; z:number; tx:number; ty:number; tz:number; out:number; flash:number; wait:number}
export type Reborns={
  armorCredit?:number; cannon:boolean; fold:number; cooldown:number; charge:number; round:number
  pods:Pod[]; slash:number; whip:number; cable?:Pod; burst?:{age:number; tick:number; beam?:Pod}
}
const clamp=(n:number,l=0,h=1)=>Math.min(h,Math.max(l,n))
const pod=():Pod=>({x:0,y:0,z:0,tx:0,ty:0,tz:0,out:0,flash:0,wait:0})
export function newReborns():Reborns{
  return {cannon:false,fold:0,cooldown:0,charge:0,round:0,slash:0,whip:0,pods:Array.from({length:12},pod)}
}
export function rebornsReady(p:Player,held?:boolean){
  const s=p.reborns
  if(p.hp<=0 || s?.burst || (s && s.fold!==Number(s.cannon)))return false
  const switchable=!s?.cooldown, ready=!p.specialCooldown
  return held===undefined?switchable||ready:held?ready:switchable
}
export function switchReborns(p:Player,held:boolean,cooldown:number){
  if(!rebornsReady(p,held))return false
  const s=p.reborns??=newReborns()
  if(held){
    s.burst={age:0,tick:0}
    for(const b of s.pods){b.flash=0;b.lock=undefined}
    s.slash=0
    s.cable=undefined
    s.charge=1
    p.invuln=Math.max(p.invuln,1)
    p.specialCooldown=cooldown
    p.fireCooldown=1
  }else{
    s.cannon=!s.cannon
    s.cooldown=3
    s.charge=0
    p.fireCooldown=.42
  }
  return true
}

type Emit=(shot:Omit<Shot,'id'>)=>void
export function gnRound(owner:Vec,power:number,port=0,fifth=false):Omit<Shot,'id'>{
  const side=port%2?-1:1
  return {kind:'freedomRay',gnPort:port,railSide:side,x:owner.x+side*(port>2?2:port?4.4:1.8),y:owner.y-4,
    vx:0,vy:port?-139:-162,radius:port?2.4:fifth?2.26:1.62,
    damage:Math.ceil(power*(port?2.2:fifth?1.7:1)),pierce:port?5:fifth?4:0}
}
export function fireGNCannons(owner:Vec,power:number,emit:Emit,lock?:number){
  for(let port=1;port<=4;port++){
    const shot=gnRound(owner,power,port)
    if(lock!==undefined)shot.gnLock=lock
    emit(shot)
  }
}
export function fireReborns(p:Player,attack:number,targets:Enemy[],emit:Emit){
  const s=p.reborns??=newReborns()
  if(s.burst || s.fold!==Number(s.cannon) || p.fireCooldown>0)return false
  const power=attack+9
  if(s.cannon){
    const target=targets.find(e=>e.hp>0 && e.y>=0 && e.y<p.y && (e.isBoss || e.isMiniBoss || e.eliteFighter))
    fireGNCannons(p,power,emit,target?.id)
    p.fireCooldown=.51
  }else{
    emit(gnRound(p,power,0,++s.round%5===0))
    p.fireCooldown=.135
  }
  return true
}

function sight(b:Pod,target:Vec,z:number){
  b.tx=target.x;b.ty=target.y;b.tz=z
}
function station(b:Pod,owner:Vec,z:number,i:number,out:number,phase=0){
  const a=i*Math.PI/6+phase
  b.x=clamp(owner.x,24,76)+21*Math.cos(a)
  b.y=clamp(owner.y,15,85)+13*Math.sin(a)
  b.z=z-8*Math.sin(a)
  b.out=clamp(out)
}
const clock=(n:number,dt:number)=>n<dt+1e-7?0:n-dt
type Hit=(enemy:Enemy,power:number,finish?:boolean)=>void
// Host clocks drive both the physical hinges and the replicated beam endpoints.
export function advanceReborns(p:Player,dt:number,charge:number,attack:number,flight:ChaseFlight,
    enemies:Enemy[],shots:Shot[],hit:Hit){
  const s=p.reborns??=newReborns()
  const z=flight.pilotLift(p),power=attack+9
  const height=(e:Enemy)=>flight.enabled?flight.enemyLift(e):0
  s.cooldown=clock(s.cooldown,dt)
  s.fold=clamp(s.fold+(s.cannon?1:-1)*dt/.42)
  if(Math.abs(s.fold-Number(s.cannon))<1e-6)s.fold=Number(s.cannon)
  s.whip=clock(s.whip,dt)
  if(s.cable && (s.cable.flash=clock(s.cable.flash,dt))===0)s.cable=undefined
  const burst=s.burst
  if(burst)burst.age+=dt
  const remaining=burst ? clamp(1-(burst.age-HUNT_SECONDS)/recall) : 0
  s.charge=burst?remaining:p.specialCooldown?0:charge
  const focus=burst?remaining:clamp((s.charge-.25)/.75)
  const active=enemies.filter(e=>e.hp>0 && e.y>=0 && e.y<100 && (!flight.enabled || e.y<p.y-1))
  const near=active.find(e=>Math.hypot(e.x-p.x,e.y-p.y,height(e)-z)<e.radius+12)
  const slash=s.slash
  s.slash=clock(slash,dt)
  if(slash>.21 && s.slash<=.21){
    for(const e of active)if(Math.hypot(e.x-p.x,e.y-p.y,height(e)-z)<e.radius+16)hit(e,2.4*power)
  }
  if(!burst && near && s.fold===Number(s.cannon)){
    if(!s.cannon && !s.slash)s.slash=.44
    if(s.cannon && !s.whip){
      s.whip=8
      s.cable={...pod(),x:p.x,y:p.y,z,flash:.36}
      sight(s.cable,near,height(near))
      if(!near.isBoss)near.egnerTime=near.isMiniBoss || near.eliteFighter ? .72 : 1.15
      hit(near,3*power)
    }
  }
  // Advance past empty volleys too. Late arrivals cannot be struck by
  // missed shots, and a slow frame can cross multiple firing times.
  const start=burst?.tick??0
  if(burst)burst.tick=clamp(1+Math.floor((burst.age-firstPulse+1e-7)/interval),0,pulses)
  const phase=burst?Math.min(burst.age,HUNT_SECONDS)*1.38:0
  for(let i=0;i<12;i++){
    const b=s.pods[i]
    b.wait=clock(b.wait,dt)
    b.flash=clock(b.flash,dt)
    // The four large Fangs are also the cannons. Leave them on their
    // mounts while the button is held so the suit can continue firing.
    if(i<4 && !burst){b.out=0;continue}
    let target:Enemy|undefined=active.length?active[i%active.length]:undefined
    if(focus || burst){
      // Count firings in [start, tick) for this pod's group.
      const offset=3-i%4
      const due=burst?Math.floor((burst.tick+offset)/4)-Math.floor((start+offset)/4):0
      if(burst){
        // Keep each lock through its tracer, then hunt another live
        // target on the next pass. A lone boss attracts all twelve.
        const lock=due?undefined:active.find(e=>e.id===b.lock && e.hp>0)
        const slot=i+Math.floor(Math.max(0,burst.tick-1)/4)
        target=lock??(active.length?active[slot%active.length]:undefined)
        if(target && target.hp<=0)target=active.find(e=>e.hp>0)
        if(b.lock!==target?.id)b.flash=0
        b.lock=target?.id
      }
      const center=target??p
      const was=b.out,oldX=b.x,oldY=b.y,oldZ=b.z
      station(b,center,target?height(target):z,i,focus,phase)
      if(burst && flight.enabled)b.y=Math.min(b.y,p.y-8)
      if(was && focus){
        const step=1-Math.exp(-dt*14)
        b.x=oldX+(b.x-oldX)*step
        b.y=oldY+(b.y-oldY)*step
        b.z=oldZ+(b.z-oldZ)*step
        // During TRANS-AM all twelve follow the same deployment and recall
        // clock, including any shield Fangs partway through an interception.
        if(!burst)b.out=was+clamp(focus-was,-dt*6,dt*6)
      }
      if(target){
        sight(b,target,height(target))
        if(due){
          b.flash=.115
          hit(target,due*power*(i<4?1.15:.53))
        }
      }else sight(b,{x:p.x,y:p.y-30},z)
      continue
    }
    const guard=i>=8
    if(!b.wait){
      if(guard){
        for(let j=shots.length-1;j>=0;j--){
          const shot=shots[j]
          if(shot.kind==='beam'||shot.kind==='poisonCloud'||shot.radius>3.6 || shot.y>p.y+2)continue
          const altitude=flight.enabled?flight.shotLift(shot):0
          if(Math.hypot(shot.x-p.x,shot.y-p.y,altitude-z)>13)continue
          sight(b,shot,altitude)
          shots.splice(j,1)
          b.wait=3.2;b.flash=.17
          break
        }
      }else if(target){
        b.wait=.66+.06*(i-4)
        sight(b,target,height(target))
      }
    }
    const goal=guard?Number(b.wait>2.93):Number(!!target)
    b.out=clamp(b.out+dt*(goal?7:-4))
    b.x=p.x+(i%2?1:-1)*(5+4*(i%4>>1))
    b.y=p.y-(guard?3:6)+Math.sin(i*1.8+b.wait*3)*2
    b.z=z+(i%4<2?2:-2)
    if(!guard && target && b.out===1 && b.wait<=.48 && b.wait+dt>.48){
      sight(b,target,height(target))
      b.flash=.1
      hit(target,power*.39)
    }
  }
  if(burst && !burst.beam && burst.age+1e-7>=HUNT_SECONDS){
    const b=burst.beam={...pod(),x:p.x+1.8,y:p.y-4,z,flash:.2}
    const main=active.find(e=>e.hp>0 && (e.isBoss||e.isMiniBoss))??active.find(e=>e.hp>0)
    sight(b,main??{x:p.x,y:-4},main?height(main):z)
    if(main)hit(main,16*power,true)
  }
  if(burst?.beam)burst.beam.flash=clamp(HUNT_SECONDS+.2-burst.age,0,.2)
  if(burst && burst.age+1e-7>=HUNT_SECONDS+recall){
    for(const b of s.pods){b.out=b.flash=0;b.lock=undefined}
    s.burst=undefined
    s.charge=0
  }
}

// Enemy deployment is derived locally from a single telegraphed lock.
const remote=new WeakMap<Enemy,Reborns>()
export function rivalReborns(e:Enemy){
  let s=remote.get(e)
  if(!s)remote.set(e,s=newReborns())
  const mark=e.rivalStrike
  s.fold=e.rivalFold??0
  s.charge=0
  for(let i=0;i<12;i++){
    const b=s.pods[i]
    b.out=b.flash=0
    if(!mark || mark.weapon!=='dragoons')continue
    const age=mark.age-mark.warning
    s.charge=clamp(Math.min(mark.age*2,1-age*2))
    station(b,e,0,i,Math.min(mark.age*1.8,1-age*1.8))
    sight(b,mark,mark.lift??0)
    if(age>=0)b.flash=clamp(.19-age)
  }
  return s
}
