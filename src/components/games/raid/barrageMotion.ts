import type { AsteroidHazard, Enemy, GodGundamBarrage, Player, Shot, Vec } from './types'
import type { ChaseView } from './chaseView'
import { chasePilotScale } from './chaseView'
import { BARRAGE_RECOVERY_SECONDS, GOD_GUNDAM_BARRAGE_HIT_INTERVAL_SECONDS as BEAT } from './constants'
import { getCoreLanderBarrageSequence, getGodGundamGameplayRenderSize } from './state'

const smooth = (value:number) => {
  const t = Math.max(0,Math.min(1,value))
  return t*t*(3-2*t)
}
const mix = (from:number,to:number,t:number) => from+(to-from)*t
const inFrame = (p:Vec) => p.x>=0 && p.x<=100 && p.y>=0 && p.y<=100
const inside = (v:number,edge:number,span:number) => Math.max(edge,Math.min(span-edge,v))
const RETURN = .24
export const BARRAGE_RETURN_END = BARRAGE_RECOVERY_SECONDS - RETURN

export type BarragePose = Vec & {
  depth:number; scale:number
  strike:{move:string; side:-1|1; progress:number; yaw:number; blend:number}
}

export function castingBarrage(b:GodGundamBarrage|null, guest:boolean) {
  return b && !!b.casterIsGuest===guest ? b : null
}

// The simulation still hits the entire formation. Follow a single visible
// opponent with the pilot, preferring the boss and the original lock.
function focus(b:GodGundamBarrage, enemies:readonly Enemy[], rocks:readonly AsteroidHazard[], shots:readonly Shot[]) {
  let best:Enemy|undefined, score=-1
  for(const e of enemies) {
    if(e.hp<=0 || !inFrame(e)) continue
    const priority=(e.isBoss?4:e.isMiniBoss?2:0)+(e.id===b.targetId?1:0)
    if(priority>score) { best=e; score=priority }
  }
  if(best) return best
  for(const r of rocks) if(r.hp>0 && inFrame(r)) return r
  for(const s of shots) if(s.kind==='squidBubble' && (s.hp??1)>0 && inFrame(s)) return s
}

// One instance per pilot. Only projected coordinates are cached, never enemy
// references. Co-op snapshots replace the barrage object but retain its seed.
export class BarrageMotion {
  private seed = -1
  private age = 0
  private aim = {x:0,y:0,depth:1}
  private last?:BarragePose
  private trail:{x:number;y:number;age:number}[] = []
  reset() { this.seed=-1; this.last=undefined; this.trail.length=0 }

  sample(b:GodGundamBarrage|null, pilot:Player, enemies:readonly Enemy[], rocks:readonly AsteroidHazard[],
    shots:readonly Shot[], w:number, h:number, landscape:boolean, chase:ChaseView|undefined, reduced:boolean):BarragePose|undefined {
    if(!b && !this.last) return
    const homeX=pilot.x*w/100, homeY=pilot.y*h/100
    if(reduced || pilot.hp<=0) { this.reset(); return }
    if(!b) {
      // Killing the last target can end the damage phase on any frame.
      // Use the existing recovery timer for the remaining visual flight home.
      const from=this.last, remaining=(pilot.barrageRecovery??0)-BARRAGE_RETURN_END
      if(!from || remaining<=0) { this.reset(); return }
      const t=smooth(remaining/RETURN)
      return {x:mix(homeX,from.x,t),y:mix(homeY,from.y,t),depth:mix(1,from.depth,t),
        scale:mix(1,from.scale,t),strike:{...from.strike,blend:from.strike.blend*t}}
    }
    const target=focus(b,enemies,rocks,shots)
    const fresh=this.seed!==b.seed || b.age<this.age-.2
    if(fresh) {
      this.reset()
      this.seed=b.seed
      this.aim.x=homeX; this.aim.y=homeY; this.aim.depth=1
    }
    const dt=fresh?0:Math.max(0,b.age-this.age)
    this.age=b.age
    const ninja=b.model==='spiegel'
    const beat=b.age/BEAT
    const clock=beat+.55, index=Math.floor(clock), progress=clock-index
    const sequence=getCoreLanderBarrageSequence(b.model??'godGundam')
    const move=sequence[index%sequence.length].pose
    const stroke=Math.sin(progress*Math.PI)**2
    // Short alternating passes for the blades, two planted blows per side
    // for the brawler. Cross above the target and dip into each contact.
    const arc=Math.PI*(ninja?beat:(beat-.5)*.5)
    const flank=Math.cos(arc)
    const size=getGodGundamGameplayRenderSize(w,landscape,pilot.sizeScale) *
      (chase?chasePilotScale(w,h)*.81:1)
    if(target) {
      const d=chase?.depthOf(target)??1
      // Keep the attacker in front of the victim, even at the far gate.
      const depth=chase?Math.max(.82,Math.min(1.95,d*.84)):1
      const k=fresh?1:1-Math.exp(-dt*22)
      this.aim.x=mix(this.aim.x,w*target.x/100,k)
      this.aim.y=mix(this.aim.y,h*target.y/100,k)
      this.aim.depth=mix(this.aim.depth,depth,k)
    }
    const travel=smooth(b.age/.23)*smooth((b.duration-b.age)/RETURN)
    const depth=mix(1,this.aim.depth,travel)
    const span=Math.min(size/this.aim.depth,Math.min(w,h)*.34)
    const radius=span*((ninja?.90:.74)-.31*stroke)
    const across=flank*radius
    const rise=(.20-.60*Math.sin(arc)+(move.startsWith('upper')?.3*Math.sin(2*Math.PI*progress):0))*radius
    const edge=span*.56
    const x=inside(this.aim.x+(landscape?rise:across),edge,w)
    const y=inside(this.aim.y+(landscape?-across:rise),edge,h)
    const pose:BarragePose={
      x:mix(homeX,x,travel),y:mix(homeY,y,travel),depth,scale:mix(1,span/size,travel),
      strike:{side:flank<0?-1:1,move,progress,yaw:1.32*flank,blend:travel},
    }
    if(!this.last || dt>0) {
      while(this.trail.length && b.age-this.trail[0].age>.115) this.trail.shift()
      if(this.trail.length>=8) this.trail.shift()
      this.trail.push({x:pose.x,y:pose.y,age:b.age})
    }
    this.last=pose
    return pose
  }

  drawWake(ctx:CanvasRenderingContext2D,pose:BarragePose,ninja:boolean) {
    if(this.trail.length<2 || pose!==this.last) return
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    ctx.lineCap='round'
    ctx.strokeStyle=ninja?'#90eaff':'#ffb438'
    for(let i=1;i<this.trail.length;i++) {
      const a=this.trail[i-1], b=this.trail[i], strength=1-(this.age-a.age)/.115
      ctx.globalAlpha=.43*strength
      ctx.lineWidth=1+strength*(ninja?4:8)
      ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke()
    }
    ctx.restore()
  }
}
