import { inChaseFiringArc } from './chaseFlight'
import type { ChaseView } from './chaseView'
import { getRaidPlayerHitRadius } from './shipSize'
import { FINAL_BOSS_BEAM_LIFE_SECONDS, ASTEROID_CLUSTER_WARNING_SECONDS, RANDOM_EVENT_WARNING_SECONDS } from './constants'
import { campaignContact } from './campaignContact'
import { getGenericBossArt } from './bossCatalog'
import { bossChargeKind } from './bossWarnings'
import { DEVIL_BITE, forEachVenomCloud } from './bossTactics'
import { COMMAND_PHASE_HP, commandVolleyPreviewIndex, createCommandVolley, sampleCommandBossCloak, writeCommandVolley } from './commandBoss'
import { forEachMiniBossLane } from './cruiseEncounters'
import { forEachDevilBossBeamLane, forEachFinalBossBeamLane, getDevilBossBeamRadius, getFinalBossBeamRadius } from './bossAttacks'
import { getSolarWave, ionStrikeHalfWidth, SOLAR_GAP_HALF_WIDTH, SOLAR_WAVE_COUNT } from './events'
import { coreOpen } from './structuralDamage'
import type { AsteroidHazard, DerelictWreck, Enemy, IonStrike, MeteorHazard, Player, RaidRandomEvent, RaidRandomEventKind, Shot } from './types'

type Context=CanvasRenderingContext2D
const sat=(v:number)=>Math.min(1,Math.max(0,v))
const preview=createCommandVolley()
const beamAim={x:0,lift:0}
const danger='#ff816b'
const safe='#73f9e6'
const signals:Record<RaidRandomEventKind,[string,string]> = {
  rift:['Black hole', 'Steer away from the core'],
  solar:['Solar flare','Fly through the gap'],
  ion:['Ion storm','Leave the lit lanes'],
  wreck:['Derelict ahead','Clear the hull'],
  meteor:['Meteor shower','Watch closing tracks'],
  ambush:['Ambush','Watch both flanks'],
}

// Use the committed attack, before projection. Offsets applied to a
// projected ship would change the safe lanes whenever the pilot moves.
export function drawChaseAttacks(ctx:Context,view:ChaseView,enemies:readonly Enemy[],w:number,h:number,
  shots:readonly Shot[],pilot:Player) {
  const {flight,rail}=view
  const px=(x:number,y:number)=>w*.01*view.xAt(x,y)
  const py=(y:number,lift:number)=>h*.01*view.yAt(y,lift)
  let aim=flight.lift
  function path(x:number,y:number,altitude:number,tx:number,ty:number,color:string,alpha:number,half=0) {
    const a=px(x,y), b=py(y,altitude), c=px(tx,ty), d=py(ty,aim)
    ctx.globalAlpha=alpha
    ctx.strokeStyle=color
    ctx.lineWidth=1.5
    if (half) {
      ctx.fillStyle=color
      ctx.beginPath()
      ctx.moveTo(px(x-half,y),b); ctx.lineTo(px(x+half,y),b)
      ctx.lineTo(px(tx+half,ty),d); ctx.lineTo(px(tx-half,ty),d)
      ctx.closePath()
      ctx.globalAlpha=alpha*.18;ctx.fill()
      ctx.globalAlpha=alpha;ctx.stroke()
    } else {
      ctx.beginPath()
      ctx.moveTo(a,b); ctx.lineTo(c,d)
      ctx.stroke()
    }
  }
  function sharedLane(x:number,y:number,angle:number|undefined,radius:number,active:boolean) {
    const gate=view.sharedBeam(x,y,angle)
    const dx=angle===undefined ? 0 : Math.cos(angle)
    const dy=angle===undefined ? 1 : Math.sin(angle)
    const half=radius*.82+getRaidPlayerHitRadius(pilot)*.72
    // Project the footprint of the host's collision line onto the shared
    // flight surface, stopping at the edge of the play area.
    ctx.beginPath()
    for(const side of [-1,1]) {
      const a=gate.x+dy*half*side,b=gate.y-dx*half*side
      let min=-150,max=150
      if (Math.abs(dx)>.0001) {
        min=Math.max(min,((dx>0 ? 0 : 100)-a)/dx)
        max=Math.min(max,((dx>0 ? 100 : 0)-a)/dx)
      }
      if (Math.abs(dy)>.0001) {
        min=Math.max(min,((dy>0 ? 0 : 96)-b)/dy)
        max=Math.min(max,((dy>0 ? 96 : 0)-b)/dy)
      }
      if (min>=max) return
      const start=side<0 ? min : max, end=side<0 ? max : min
      ctx.lineTo(px(a+dx*start,b+dy*start),py(b+dy*start,0))
      ctx.lineTo(px(a+dx*end,b+dy*end),py(b+dy*end,0))
    }
    ctx.closePath()
    ctx.fillStyle=ctx.strokeStyle=active ? '#66dfff' : danger
    ctx.globalAlpha=active ? .32 : .12
    ctx.fill()
    ctx.globalAlpha=.8;ctx.lineWidth=1.3;ctx.stroke()
  }
  function beam(owner:Enemy,x:number,y:number,angle:number|undefined,radius:number,alpha:number) {
    const ox=px(owner.x+flight.beamPort(owner,x,angle),owner.y),oy=py(owner.y,flight.enemyLift(owner))
    if (!flight.enabled) {
      const gate=view.sharedBeam(x,y,angle)
      ctx.save()
      ctx.globalAlpha=alpha;ctx.strokeStyle='#ffae7b';ctx.lineWidth=1.4
      ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(px(gate.x,gate.y),py(gate.y,0));ctx.stroke()
      sharedLane(x,y,angle,radius,false)
      ctx.restore()
      return
    }
    const r=flight.beamRadius(radius,getRaidPlayerHitRadius(pilot))
    const rx=w*(view.xAt(r,rail)-view.xAt(0,rail))*.01
    const ry=h*.043*r
    const start=flight.beamTarget(beamAim,owner,x,y,angle,0)
    const ax=px(start.x,rail),ay=py(rail,start.lift)
    ctx.save()
    ctx.globalAlpha=alpha
    ctx.strokeStyle='#ffae7b'
    ctx.lineWidth=1.4
    ctx.setLineDash([7,5])
    ctx.beginPath()
    ctx.moveTo(ox,oy)
    ctx.lineTo(ax,ay)
    ctx.stroke()
    ctx.setLineDash([])
    if (angle!==undefined) {
      // Mark the actual swept course, including rotation during discharge.
      ctx.beginPath()
      ctx.moveTo(ax,ay)
      for (let i=1;i<=8;i++) {
        const spin=owner.bossKind==='final' && owner.chargePattern==='rotate' ? .46 : 0
        const point=flight.beamTarget(beamAim,owner,x,y,angle+spin*FINAL_BOSS_BEAM_LIFE_SECONDS*i/8, i/8)
        ctx.lineTo(px(point.x,rail),py(rail,point.lift))
      }
      ctx.globalAlpha=alpha*.14;ctx.lineWidth=ry*2;ctx.lineCap='round';ctx.stroke()
      ctx.globalAlpha=alpha;ctx.lineWidth=1.3;ctx.stroke()
    }
    ctx.beginPath()
    ctx.ellipse(ax,ay,rx,ry,0,0,Math.PI*2)
    ctx.strokeStyle=danger
    ctx.stroke()
    ctx.globalAlpha=alpha*.12;ctx.fillStyle=danger;ctx.fill()
    ctx.globalCompositeOperation='lighter'
    ctx.fillStyle='#ff8646'
    ctx.globalAlpha=alpha*.22
    ctx.beginPath();ctx.arc(ox,oy,h*(.013+.023*alpha),0,Math.PI*2);ctx.fill()
    ctx.globalAlpha=alpha
    ctx.fillStyle='#ffe9b5'
    ctx.beginPath();ctx.arc(ox,oy,2+alpha*2,0,Math.PI*2);ctx.fill()
    ctx.restore()
  }
  ctx.save()
  for (const e of enemies) {
    if (e.hp<=0 || e.y>=rail) continue
    const lift=flight.enemyLift(e)
    const next=e.bossAttackState==='burst'
    aim=flight.attackLift(e)
    if (e.isBoss && (next || e.bossAttackState==='warning') && (e.bossAttackTimer??0)>0) {
      const count=writeCommandVolley(e,preview,next?e.bossBurstIndex:commandVolleyPreviewIndex(e.bossAttackPattern))
      const duration=(next?e.bossBurstInterval:e.bossWarningSeconds)??1
      const strength=.44+.5*sat(1-(e.bossAttackTimer??0)/Math.max(.01,duration))
      for (let i=0;i<count;i++) {
        const shot=preview[i]
        if (shot.kind==='beam') beam(e,shot.x,shot.y,undefined,shot.radius,strength)
        else if (shot.vy>0 && rail>shot.y) {
          const x=shot.x+shot.vx*(rail-shot.y)/shot.vy
          path(shot.x,shot.y,lift,x,rail,danger,strength*(next?.35:.68))
        }
      }
    }
    if (!(e.chargeTimer>0)) continue
    const alpha=.48+.52*sat(1-e.chargeTimer)
    const lane=e.chargeLane, target=e.chargeTargetY??rail, pattern=e.chargePattern
    if (e.cruiseManeuver==='crossfire') {
      if (inChaseFiringArc(e,pilot) && target >= e.y+19) {
        const muzzle=e.y+2.5
        const intercept=e.x+(lane-e.x)*(rail-muzzle)/(target-muzzle)
        path(e.x,muzzle,lift,intercept,rail,'#ffc270',alpha,1.8)
      }
    } else if (e.miniBossAttack) {
      const attack=e.miniBossAttack
      if (attack==='drill'||attack==='screen'||attack==='crossfire') {
        forEachMiniBossLane(attack,lane,x=>path(x,e.y,lift,x,rail,'#ffb86e',alpha,attack==='screen'?2.7:5.1))
      } else if (attack==='launch'||attack==='pods') {
        for (const side of [-1,1]) {
          const x=e.x+side*(attack==='launch'?11:7)
          path(x,e.y,lift,lane,target,'#ffb86e',alpha)
        }
      } else path(e.miniBossAttackOriginX??e.x,e.y,lift,lane,target,'#ffb86e',alpha)
    }
    if (!e.isBoss) continue
    const kind=bossChargeKind(e)
    const whip=kind==='squid' && pattern!=='rotate'
    const bite=kind==='snake' && pattern==='cross'
    const burst=kind==='devil' && pattern==='cross'
    const fang=kind==='devil' && pattern==='diagonal'
    if (whip || bite || burst || fang) {
      const dx=fang ? (flight.enabled ? DEVIL_BITE.flightWidth : DEVIL_BITE.halfWidth) : burst?10.5:bite?9.5:8.5
      const dy=fang ? DEVIL_BITE.halfDepth : burst?8.5:7.5
      if (!fang) path(e.x,e.y,lift,lane,target,danger,alpha)
      if (!flight.enabled) path(lane,target-dy,aim,lane,target+dy,danger,alpha,dx)
      else {
        // Cross-section at the pilot rail, including the vertical exits.
        const left=px(lane-dx,rail), right=px(lane+dx,rail)
        const halfHeight=fang ? DEVIL_BITE.flightHeight : flight.strikeHeight
        const top=py(rail,aim+halfHeight), bottom=py(rail,aim-halfHeight)
        const mid=(left+right)/2
        ctx.fillStyle='#fb3644'
        ctx.globalAlpha=alpha*.17
        ctx.fillRect(left,top,right-left,bottom-top)
        ctx.globalAlpha=alpha
        ctx.strokeStyle=danger
        ctx.strokeRect(left,top,right-left,bottom-top)
        ctx.strokeStyle=safe
        ctx.beginPath()
        ctx.moveTo(mid-7,top-6);ctx.lineTo(mid,top-11);ctx.lineTo(mid+7,top-6)
        ctx.moveTo(mid-7,bottom+6);ctx.lineTo(mid,bottom+11);ctx.lineTo(mid+7,bottom+6)
        ctx.stroke()
      }
    } else if (kind==='snake') {
      forEachVenomCloud(pattern,lane,e.y,target,(x,y,r,vx,vy)=>{
        const end=Math.min(y+vy,rail)
        path(x,y,lift,x+vx,end,'#b4f879',alpha,r)
      })
    } else if (kind==='squid') {
      path(e.x,e.y,lift,lane,target,danger,alpha,2.6)
    } else if (kind==='final'||kind==='devil') {
      const last=kind==='final'
      const r=last ? getFinalBossBeamRadius(pattern)*(e.rapidCharge ? .82 : 1) : getDevilBossBeamRadius(pattern)
      if (pattern==='horizontal') beam(e,50,last?lane:target,0,r,alpha)
      else if (pattern==='rotate'||pattern==='diagonal'||pattern==='cross') {
        const a=pattern==='rotate'?e.phase+Math.PI/4:lane<50?Math.PI/4:-Math.PI/4
        beam(e,50,50,a,r,alpha)
        if (pattern!=='diagonal') beam(e,50,50,a+Math.PI/2,r,alpha)
      } else (last?forEachFinalBossBeamLane:forEachDevilBossBeamLane)(lane,pattern,x=>beam(e,x,50,undefined,r,alpha))
    }
  }
  if (!flight.enabled) for(const shot of shots) {
    if(shot.kind==='beam' && shot.life!==undefined) sharedLane(shot.x,shot.y,shot.angle,shot.radius,true)
  }
  // A small hardpoint flash keeps the origin readable when the beam
  // passes directly through the camera bearing.
  for (const ray of view.beams) {
    const x=view.eyeX(w)+ray.tailX*h/ray.tailDistance
    const y=view.eyeY(h)+ray.tailY*h/ray.tailDistance
    ctx.globalAlpha=.86
    ctx.fillStyle='#dbfaff'
    ctx.beginPath();ctx.arc(x,y,h*.008,0,Math.PI*2);ctx.fill()
  }
  // Only the most imminent impact gets a reticle, even in a full barrage.
  // Predict in world space so a pass above the canopy stays unmarked.
  let first=.75, hitX=0, hitLift=0
  const hull=flight.cockpitRadius(getRaidPlayerHitRadius(pilot))
  for (const shot of shots) {
    if (shot.vy<=0 || shot.kind==='beam' || shot.y>=rail) continue
    const eta=(rail-shot.y)/shot.vy
    if (eta>=first || (shot.life!==undefined && shot.life<eta)) continue
    const x=shot.x+shot.vx*eta, y=flight.shotLift(shot,rail)
    if ((x-pilot.x)**2+(y-flight.lift)**2>(shot.radius+hull)**2) continue
    first=eta; hitX=x; hitLift=y
  }
  if (first<.75) {
    const x=px(hitX,rail), y=py(rail,hitLift)
    const r=Math.max(9,h*(.024+.026*first))
    ctx.globalAlpha=.94
    ctx.beginPath()
    for(let i=0;i<4;i++){
      const a=Math.PI*.5*i
      ctx.moveTo(x+r*Math.cos(a-.42),y+r*Math.sin(a-.42))
      ctx.arc(x,y,r,a-.42,a+.42)
    }
    ctx.strokeStyle='#30091c';ctx.lineWidth=4;ctx.stroke()
    ctx.strokeStyle=first<.33 ? '#ff4657' : '#ffac63';ctx.lineWidth=2;ctx.stroke()
  }
  ctx.restore()
}

// Anchor identification and hit points to the instruments. Never move the
// gauges across the gun sight with the hull, or scale text by target depth.
export function drawChaseBoss(ctx:Context,view:ChaseView,boss:Enemy,w:number,h:number) {
  if (boss.hp<=0 || sampleCommandBossCloak(boss)>.8) return
  const stage=boss.bossArtStage
  const name=boss.bossKind==='devil'?'Devil Gundam':getGenericBossArt(boss.bossKind??null,stage)?.name
    ?? campaignContact(boss.bossKind==='squid'?5:boss.bossKind==='snake'?10:15)?.name ?? ''
  const width=Math.min(262,w*.31), size=Math.max(10,Math.min(14,h*.028))
  const hp=sat(boss.hp/Math.max(1,boss.maxHp))
  const band=boss.bossCombatPhase??0
  ctx.save()
  ctx.translate(Math.max(10,w*.018),Math.max(51,h*.13))
  ctx.fillStyle='rgba(3,12,23,.86)'
  ctx.fillRect(0,0,width,3.45*size)
  ctx.fillStyle=['#83e1fb','#ffd181','#ff886f'][band]??danger
  ctx.fillRect(0,0,2,3.45*size)
  ctx.font='bold '+size+'px system-ui'
  ctx.textAlign='left'; ctx.textBaseline='middle'
  ctx.fillText(name,9,size,width-7*size)
  ctx.textAlign='right';ctx.font='bold '+size+'px monospace'
  ctx.fillText(Math.round(4*Math.max(0,view.rail-boss.y))+' m',width-8,size)
  ctx.fillRect(9,size*1.82,(width-18)*hp,4)
  ctx.fillStyle='#253d50';ctx.fillRect(9+(width-18)*hp,size*1.82,(width-18)*(1-hp),4)
  for (const tick of [COMMAND_PHASE_HP.critical,COMMAND_PHASE_HP.pressure]) {
    ctx.fillStyle='#081122';ctx.fillRect(9+(width-18)*tick,size*1.82,2,4)
  }
  const sections=stage===11?[boss.portLoss,boss.keelLoss,boss.starboardLoss]:[boss.portLoss,boss.starboardLoss]
  const span=(width-18)/sections.length
  for (let i=0;i<sections.length;i++) {
    const loss=sections[i]??0
    ctx.fillStyle=loss>.65?'#ff964d':'#94b2ca'
    ctx.fillRect(9+i*span,size*2.71,(span-3)*(1-loss),2)
  }
  if (coreOpen(boss)) {
    ctx.fillStyle='#ffe270'
    ctx.fillRect(width*.5-3,size*2.71-2,6,6)
  }
  ctx.restore()
}

export function drawChaseAlerts(ctx:Context,view:ChaseView,w:number,h:number,pilot:Player,
  events:readonly RaidRandomEvent[],asteroidWarning:number,rocks:readonly AsteroidHazard[],
  meteors:readonly MeteorHazard[],wrecks:readonly DerelictWreck[],strikes:readonly IonStrike[]) {
  const width=Math.min(w*.313,248), size=Math.max(10,Math.min(14,h*.028))
  const right=w-Math.max(10,w*.018)
  let y=Math.max(51,h*.13)
  ctx.save()
  ctx.globalCompositeOperation='source-over'
  ctx.textBaseline='middle'
  function banner(name:string,hint:string,remaining:number,duration:number,color:string) {
    const x=right-width
    ctx.fillStyle='rgba(5,12,24,.9)';ctx.fillRect(x,y,width,3.5*size)
    ctx.fillStyle=color;ctx.fillRect(right-2,y,2,3.5*size)
    ctx.font='bold '+size+'px system-ui';ctx.textAlign='left'
    ctx.fillText(name.toUpperCase(),x+8,y+size,width-5.3*size)
    ctx.textAlign='right';ctx.font='bold '+size+'px monospace'
    ctx.fillText(remaining.toFixed(1)+'s',right-8,y+size)
    ctx.font=size+'px system-ui';ctx.fillStyle='#e2f1ff';ctx.textAlign='left'
    ctx.fillText(hint,x+8,y+2.33*size,width-16)
    ctx.fillStyle=color;ctx.fillRect(x,y+3.5*size-2,width*sat(remaining/duration),2)
    y+=3.5*size+5
  }
  if (asteroidWarning>0) banner('Asteroid cluster','Dodge the rocks',asteroidWarning,ASTEROID_CLUSTER_WARNING_SECONDS,'#ffb878')
  const markY=Math.min(h*.88,h*view.yAt(view.rail,view.flight.lift)*.01+27)
  const lane=(x:number)=>view.xAt(x,view.rail)*w*.01
  const marker=(x:number,color:string,sign:number)=>{
    const edge=Math.min(w-13,Math.max(13,x))
    ctx.save()
    ctx.translate(edge,markY);ctx.scale(sign,1)
    ctx.strokeStyle='#06101e';ctx.lineWidth=4
    ctx.beginPath();ctx.moveTo(-5,-6);ctx.lineTo(2,0);ctx.lineTo(-5,6)
    ctx.stroke()
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke()
    ctx.restore()
  }
  for (const event of events) {
    const color=event.kind==='rift'?'#e0b7ff':event.kind==='ion'?'#87ceff':event.kind==='solar'?'#ffc685':danger
    if (event.warning>0) {
      const [name,hint]=signals[event.kind]
      banner(name,hint,event.warning,RANDOM_EVENT_WARNING_SECONDS,color)
    }
    if (event.kind==='solar') for (let i=0;i<SOLAR_WAVE_COUNT;i++) {
      const wave=getSolarWave(event,i)
      if (wave.age<0 || wave.y>view.rail+3) continue
      const a=lane(wave.gap-SOLAR_GAP_HALF_WIDTH), b=lane(wave.gap+SOLAR_GAP_HALF_WIDTH)
      if (a>w || b<0) marker(a>w?w:0,safe,a>w?1:-1)
      else {
        if (a>=0) marker(a,safe,1)
        if (b<=w) marker(b,safe,-1)
      }
      break
    }
  }
  for (const strike of strikes) {
    if (strike.warmup<=0) continue
    const r=ionStrikeHalfWidth(strike)
    const a=lane(strike.x-r), b=lane(strike.x+r)
    if (b<0 || a>w) continue
    marker(a,'#aecdff',-1);marker(b,'#aecdff',1)
  }
  // Predict the closest crossing in simulation coordinates. Screen-space
  // velocity becomes misleading when a rock moves straight at the camera.
  let nearest=1.35, impactX=0, radius=0
  for (const group of [rocks,meteors,wrecks]) for (const hazard of group) {
    if (hazard.vy<=0 || ('hp' in hazard?hazard.hp<=0:hazard.life<=0)) continue
    const seconds=(pilot.y-hazard.y)/hazard.vy
    const half='width' in hazard?hazard.width*.5:hazard.radius
    const x=hazard.x+hazard.vx*seconds
    if (seconds<0 || seconds>=nearest || Math.abs(x-pilot.x)>half+5) continue
    const lift='tier' in hazard ? view.flight.rockLift(hazard) : 0
    if (Math.abs(lift-view.flight.lift)>('height' in hazard ? hazard.height*.58 : half)+4) continue
    nearest=seconds; impactX=x; radius=half
  }
  if (nearest<1.35) {
    marker(lane(impactX-radius),danger,-1);marker(lane(impactX+radius),danger,1)
  }
  ctx.restore()
}
