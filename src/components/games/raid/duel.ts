import { isRaiserTransAm, RAISER_BURST_SECONDS, RAISER_TRANS_AM_DAMAGE, raiserBurstContacts, raiserRushDamage } from './raiserTransAm'
import { contacts } from './justiceMotion'
export { contacts }
import { isRaidFighterPhased } from './stageEncounters'
import type { ChaseFlight } from './chaseFlight'
import type { Player, Enemy, Shot } from './types'

type Lock={ id:number; x:number; y:number; lift:number }
type Cut=Lock & {age:number; power:number; burst:boolean; move:number; hits:number}
type Sortie=Lock & {age:number; power:number; shots:number; flash:number; px:number; py:number; altitude:number}
export type Duel={cooldown:number; next:number; blade?:number; flight?:Sortie; cut?:Cut}
export const SORTIE_COOLDOWN=13, RETURN=3.42, LAND=3.92, FINISH=1.58, SLASH=.39
// Open the arms before Fatum leaves, and seat it before easing back to
// flight. Keep both transitions inside the sortie, clear of all eight shots.
const RELEASE=.20, AWAY=.44, SEATED=LAND-.20
function ease(a:number,b:number,t:number){
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}
export function fatumBrace(age:number){
  return age<RETURN-.28 ? ease(0,RELEASE,age)*(1-ease(AWAY,AWAY+.33,age))
    : ease(RETURN-.28,RETURN,age)*(1-ease(SEATED,LAND,age))
}
export function fatumSeparation(age:number){
  return ease(RELEASE,AWAY,age)*(1-ease(RETURN,SEATED,age))
}

type Impact=(enemy:Enemy,power:number,kind:'slash'|'kick'|'finish'|'beam')=>void

function state(p:Player):Duel{return p.duel??={cooldown:0,next:0}}
function point(p:Player):Lock{return {id:-1,x:p.x,y:Math.max(0,p.y-20),lift:0}}
// Boss contact and event horizons bypass the ordinary damage timer.
export function isDuelBurst(p:Player){
  return p.duel?.cut?.burst===true
}
function endCut(p:Player){
  // A boss kill can end a burst early and pause the timers between stages.
  // Release the attack's immunity without shortening a longer protection.
  if(isDuelBurst(p) && p.invuln<=p.fireCooldown+1e-8)p.invuln=0
  if(p.duel)p.duel.cut=undefined
}
export function clearStageDuel(p:Player){
  endCut(p)
  p.duel=undefined
}
export function duelReady(p:Player,held?:boolean){
  const s=p.duel
  if(p.hp<=0 || s?.cut?.burst || s?.flight)return false
  return held===undefined ? !s?.cooldown || !p.specialCooldown : held ? !p.specialCooldown : !s?.cooldown
}
export function beginDuel(p:Player,held:boolean,attack:number,cooldown:number){
  const raiser=p.visualShipKey==='ooRaiser'
  if(!duelReady(p,raiser || held))return false
  const d=state(p), power=attack+9
  if(raiser || held){
    // Trans-Am starts on the fully extended pose from the camera move.
    if(raiser)d.blade=1
    d.cut={...point(p),power,age:0,burst:true,move:0,hits:0}
    const duration=raiser?RAISER_BURST_SECONDS:FINISH
    p.invuln=Math.max(p.invuln,duration)
    p.fireCooldown=duration
    p.specialCooldown=cooldown
  }else{
    d.flight={...point(p),age:0,shots:0,power,px:p.x,py:p.y,altitude:0,flash:0}
    d.cooldown=SORTIE_COOLDOWN
  }
  return true
}

// Prefer to keep the current target through contact. A kill frees the next
// stroke to cross to another enemy instead of spending the rest on a wreck.
function focus(p:Player,view:ChaseFlight,enemies:readonly Enemy[],close:boolean,id=-1){
  let best=Infinity, target:Enemy|undefined
  for(const e of enemies){
    if(e.hp<=0 || isRaidFighterPhased(e) || e.y<0 || e.y>100 || (view.enabled && e.y>=p.y-1))continue
    const dz=p.y-e.y, dx=e.x-p.x, dy=view.enabled?view.enemyLift(e)-view.pilotLift(p):0
    const r=Math.hypot(dx,dz,dy)-e.radius
    if(close && (r>15 || dz<0))continue
    if(e.id===id)return e
    const cost=r+(close?0:e.isBoss?-150:e.isMiniBoss?-60:0)
    if(cost<best){target=e;best=cost}
  }
  return target
}
function track(lock:Lock,e:Enemy,view:ChaseFlight){
  lock.id=e.id; lock.x=e.x; lock.y=e.y; lock.lift=view.enemyLift(e)
}

export function duelRifle(p: Pick<Player,'x'|'y'>, power:number): Omit<Shot,'id'> {
  return {kind:'freedomRay',railSide:1,x:p.x+1.8,y:p.y-4,vx:0,vy:-158,radius:1.7,damage:Math.ceil(power*.64)}
}

export function fireDuel(p:Player,attack:number,view:ChaseFlight,live:readonly Enemy[],emit:(shot:Omit<Shot,'id'>)=>void){
  const d=state(p)
  if(d.cut || p.fireCooldown>0)return
  const normalPower=(attack+9)*(isRaiserTransAm(p)?RAISER_TRANS_AM_DAMAGE:1)
  const enemy=focus(p,view,live,true)
  if(enemy){
    d.cut={...point(p),power:normalPower,age:0,burst:false,move:d.next,hits:0}
    track(d.cut,enemy,view)
    d.next=(d.next+1)%3
    p.fireCooldown=SLASH
    return 'cut'
  }
  // Keep the sword out between linked cuts. Give the edge time to
  // clear the bore when the last nearby target drops out of reach.
  if(d.blade)return
  emit(duelRifle(p,normalPower))
  p.fireCooldown=.1
  return 'laser'
}

export function advanceDuel(p:Player,dt:number,view:ChaseFlight,live:readonly Enemy[],hit:Impact){
  const d=p.duel
  if(!d)return
  d.cooldown=d.cooldown<=dt+1e-8?0:d.cooldown-dt
  if(p.hp<=0){d.flight=d.cut=undefined;return}
  const f=d.flight
  if(f){
    f.age+=dt
    const e=focus(p,view,live,false,f.id)
    if(e)track(f,e,view)
    else f.id=-1
    // Sweep a banked figure eight above the pilot, with twin forward guns.
    const a=f.age*2.24
    f.px=Math.max(7,Math.min(93,p.x+Math.sin(a)*26))
    f.py=Math.max(5,p.y-11-14*Math.sin(a)**2)
    f.altitude=view.pilotLift(p)+6+Math.cos(a)*6
    f.flash=Math.max(0,f.flash-dt)
    const due=Math.min(8,Math.max(0,1+Math.floor((f.age-.47+1e-8)/.39)))
    while(f.shots<due){
      f.shots++
      if(e && e.hp>0){
        hit(e,Math.max(Math.ceil(f.power*2.9),e.isBoss?Math.ceil(e.maxHp*.013):0),'beam')
        f.flash=.155
      }
    }
    if(f.age>=LAND-1e-8)d.flight=undefined
  }
  const c=d.cut
  if(p.visualShipKey==='ooRaiser'){
    d.blade=Math.min(1,Math.max(0,(d.blade??0)+(c?dt/.105:-dt/.095)))
  }
  if(!c)return
  c.age+=dt
  const raiserBurst=c.burst && p.visualShipKey==='ooRaiser'
  const beat=raiserBurst?raiserBurstContacts:contacts
  const limit=c.burst?beat.length:1
  while(c.hits<limit){
    const e=focus(p,view,live,!c.burst,c.id)
    if(e)track(c,e,view)
    if(c.age+1e-8<(c.burst?beat[c.hits]:.19))break
    const step=c.hits++, finish=c.burst && step===limit-1
    if(!e)continue
    const base=c.power*(c.burst?(finish?22:11):3.3)
    const ratio=c.burst?(finish?.20:.10):0
    const damage=raiserBurst?raiserRushDamage(c.power,e.isBoss?e.maxHp:0,step)
      :Math.ceil(Math.max(base,e.isBoss?e.maxHp*ratio:0))
    hit(e,damage,
      finish?'finish':p.visualShipKey!=='ooRaiser' && (c.burst?step:c.move)===2?'kick':'slash')
  }
  if(c.age+1e-8>=(raiserBurst?RAISER_BURST_SECONDS:c.burst?FINISH:SLASH))endCut(p)
}
