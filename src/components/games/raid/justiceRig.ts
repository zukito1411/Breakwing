import { Euler, Matrix4, Quaternion, Vector3, type Object3D } from 'three'
import type { MechRig } from './mechHullRig'
import type { LiveHullDraw } from './liveHullBridge'
import { braceTorso, braceLimbs, weaponWorld, type DragoonView } from './freedomRig'
import { cannonTip, lifterDepth } from './justiceArmor'
import { contacts, newPose, sampleJustice, windupSeconds } from './justiceMotion'
import { RAISER_BURST_SECONDS, RAISER_RUSH_PASS_SECONDS } from './raiserTransAm'
import { fatumBrace, fatumSeparation, FINISH, SLASH } from './duel'

const clamp=(x:number)=>Math.min(1,Math.max(0,x))
function ease(a:number,b:number,t:number){const v=clamp((t-a)/(b-a));return v*v*(3-2*v)}
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const newTurn=new Quaternion(),inv=new Matrix4(), dock=new Vector3(), point=new Vector3(), aim=new Vector3()
const across=new Vector3(), normal=new Vector3(), direction=new Vector3()
const basis=new Matrix4(), forward=new Vector3(0,0,1)
const up=new Vector3(0,1,0), down=new Vector3(0,-1,0), rotation=new Quaternion(), angle=new Euler()

export function justiceJoints(frame:Object3D){
  const jet=frame.getObjectByName('fatum')
  if(!jet)return
  return {jet, cannons:jet.getObjectByName('fatumCannons')!, pose:newPose(), time:-Infinity, trail:0, shield:0, boost:0, previous:0, target:-1,
    lastPoint:new Vector3(),offset:new Vector3(), guard:frame.getObjectByName('guard')!, pulse:0, impact:new Vector3(), separation:0,
    wings:[-1,1].map(s=>{
      const wing=jet.getObjectByName('sweep'+s)!.getObjectByName('fatumWing')!
      const grip=frame.getObjectByName('side'+s)!.getObjectByName('handle')!
      return {wing,edge:wing.getObjectByName('wingEdge')!,grip,blade:grip.getObjectByName('blade')!,
        skirt:frame.getObjectByName('hip'+s)!.getObjectByName('hipGuard')!,
        rack:frame.getObjectByName('rack'+s)!.getObjectByName('sheathed')!,
        greave:frame.getObjectByName('hip'+s)!.getObjectByName('greave')!}
    })}
}
function bend(joint:Object3D,x:number,y:number,z:number,u:number){
  rotation.setFromEuler(angle.set(x,y,z,'YXZ'))
  joint.quaternion.slerp(rotation,u)
}
// Stage the five strikes around the lock. Vary approach height and distance
// on a continuous curve. On a kill, bridge the old and new target positions.
export function lunge(rig:MechRig,view:DragoonView,cut:NonNullable<NonNullable<LiveHullDraw['duel']>['cut']>,stroke:number,poseTime=cut.age){
  // Path choreography can run on a retimed pose clock, but target blending
  // still follows elapsed seconds. Do not slow target reacquisition.
  const j=rig.justice??rig.raiser!, t=poseTime, age=cut.age
  const rush=!!rig.raiser && cut.burst
  const sweep=age*2*Math.PI/RAISER_RUSH_PASS_SECONDS
  rig.frame.parent!.updateWorldMatrix(true,false)
  inv.copy(rig.frame.parent!.matrixWorld).invert()
  weaponWorld(point,view,cut.x,cut.y,cut.lift)
  if(cut.burst){
    if(age<=j.previous || j.target===-1)j.offset.setScalar(0)
    else if(j.target!==cut.id)j.offset.subVectors(j.lastPoint,point)
    j.offset.multiplyScalar(Math.exp(-29*Math.max(0,age-j.previous)))
    j.previous=age
    j.target=cut.id
    point.add(j.offset)
    j.lastPoint.copy(point)
  }
  if(view.chase){
    const depth=view.chase.range(cut.y), near=Math.min(depth,2.18)
    point.lerp(view.eye,1-near/depth)
    const arc=rush?sweep:cut.burst?Math.PI*ease(.39,.90,t):0
    const extent=near*view.height*(cut.burst?.144-.052*stroke:.058)
    point.x+=extent*Math.cos(arc)
    point.y+=extent*(Math.sin(arc)-.39)
  }else if(cut.burst){
    // X is across the lane in either orientation. Curl past the silhouette
    // on the upswing and vault over it before the diving finisher.
    const lane=Math.min(view.height,view.width)
    const arc=rush?.135*Math.sin(sweep)-.035*Math.cos(sweep*2):.091*Math.sin(10.1*t-.21)-.045*Math.sin(5.2*t)
    point.x=Math.max(lane*.075,Math.min(view.width-lane*.075,point.x+lane*arc))
  }
  point.applyMatrix4(inv)
  const range=point.length()
  const travel=rush?ease(0,.12,age)*(1-ease(6.82,RAISER_BURST_SECONDS,age))
    :cut.burst?ease(0,.16,t)*(1-ease(1.35,FINISH,t)):stroke
  const reach=cut.burst?232-99*stroke:119-54*stroke
  if(range>1)rig.frame.position.lerp(point,Math.max(0,1-reach/range)*travel)
}

// Express a receiving socket in wrist space. Both halves of the hip and
// corresponding arms are mirrored, so neither transform reflects the blade.
function wristSpace(parent:Object3D,socket:Object3D){
  parent.updateWorldMatrix(true,false)
  socket.updateWorldMatrix(true,false)
  inv.copy(parent.matrixWorld).invert()
  return basis.multiplyMatrices(inv,socket.matrixWorld)
}

export function poseJustice(rig:MechRig,draw:LiveHullDraw,chase:boolean,reduced:boolean,view?:DragoonView){
  const j=rig.justice!, jet=j.jet, cut=draw.duel?.cut, f=draw.duel?.flight
  const demo=draw.inspection ? draw.burning??0 : 0
  const charge=draw.justiceWindup??0, t=cut?.age??0, special=cut?.burst??false
  const rush=!!charge || special
  const time=charge ? windupSeconds*(charge-1) : special ? t : demo ? -.65 :
    contacts[cut?.move??0]+(t-.19)*.74
  const release=special?1-ease(1.35,FINISH,t):1
  const armed=charge ? ease(.015,.26,charge) : special ? release :
    cut ? ease(0,.105,t)*(1-ease(.27,SLASH,t)) : demo
  const drawn=charge?ease(.19,.35,charge):armed
  const edgePower=charge?ease(.31,.48,charge):armed
  const kick=ease(.49,.66,time)*(1-ease(.76,.88,time))
  const finish=special?ease(.86,1.11,t)*(1-ease(1.35,1.56,t)):0
  // Keep the two saber tips readable until the leg and wing beams ignite.
  const unfold=charge?ease(.87,1,charge):armed
  const coupled=charge?ease(-1.30,-1.18,time)*(1-ease(-.067,0,time)):0
  const reach=1+.39*coupled*ease(-.90,-.71,time)*(1-ease(-.32,-.19,time))
  const fold=draw.inspection ? draw.inspection.fold??1 : draw.crouch??0
  const sideView=draw.landscape && !chase && !draw.inspection
  const brace=f?fatumBrace(f.age):0
  const out=f?fatumSeparation(f.age):0
  sampleJustice(j.pose,time)
  const [pitch,yaw,roll,twist,chin,fan,shield]=j.pose.body
  j.time=armed ? time : f?.age??0
  j.shield=rush?Math.max(ease(-1.4,-1.04,time)*(1-ease(-1.02,-.79,time)),
    ease(.49,.65,time)*(1-ease(.73,.92,time))):demo
  j.trail=edgePower*(rush?1:demo?0:.72)
  const size=1.24, landing=draw.inspection?0:fold
  // Keep the wing faces parallel to the back in portrait. The cannons
  // turn into their channels until the launch stance or burst opens them.
  const portrait=!chase && !draw.landscape && !draw.inspection
  const back=portrait ? (rush ? 1-armed : 1) : 0
  const stow=Math.max(ease(.18,.88,fold),back*(1-Math.max(brace,out)))
  j.cannons.position.z=cannonTip[2]+(11*lifterDepth+1.6)*stow
  j.cannons.rotation.x=Math.PI*stow
  // Flight already resolves screen-up for each view. Let the attached
  // engines follow that throttle, yielding to the detached jet on release.
  j.boost=reduced || draw.strike || draw.thrust===0 ? 0
    : ease(.02,1,rig.lift)*rig.airborne*(1-armed)*(1-brace)*(1-out)
  const rise=portrait ? 0 : j.boost
  const cruise=chase ? -1.265 : -1.455
  const flightPitch=mix(cruise,-1.595,armed)+(chase?.63:.53)*rise
  const saddleY=3-10*fold+landing*2+armed*2-41*back*(1-fold)
  // Seat the thinner shell against the harness when flat. The aircraft
  // still swings clear of the shoulders before its guns pitch forward.
  const inset=8*Math.max(fold,back)
  jet.position.set(0,saddleY+7*rise,26-3*fold-inset+landing*5+armed*2+4*rise)
  jet.rotation.set(mix(mix(flightPitch,-.095,back),-.045-.47*landing,fold),0,0)
  jet.scale.setScalar(size)
  j.guard.position.set(0,0,0)
  j.guard.rotation.set(.05,draw.inspection?1.05:.63,.04)
  j.pulse=f?.flash??0
  j.separation=out
  if(!special)j.target=-1
  if(brace)braceTorso(rig,chase,sideView,brace)
  if(armed){
    const lean=chase?1.41:.03
    bend(rig.frame,lean+pitch,yaw,roll,armed)
    // Use the local vertical for a spinning heel kick. Ease the spin out
    // before full extension to hold the silhouette through contact.
    if(special && !reduced)rig.frame.rotateY(2*Math.PI*ease(.435,.69,t))
    bend(rig.chest,pitch*.42,twist,-roll*.23,armed)
    bend(rig.head,chin,-twist*.84-yaw*.34,-roll*.28,armed)
    if(cut && view && cut.id>=0 && !reduced){
      let stroke=0
      if(special)for(const hit of contacts)stroke=Math.max(stroke,ease(hit-.127,hit,t)*(1-ease(hit+.017,hit+.158,t)))
      else stroke=ease(.045,.186,t)*(1-ease(.213,.366,t))
      lunge(rig,view,cut,stroke)
    }
  }
  for(const [i,p] of rig.sides.entries()){
    const {wing,edge,grip,rack,greave,blade,skirt}=j.wings[i]
    const arm=j.pose.arms[i],leg=j.pose.legs[i]
    // A few degrees of dihedral. Keep the attack fan in the aircraft
    // plane so opening the wings sweeps them aft instead of above the head.
    const dihedral=mix(.045,.032+fan*.064,armed)
    const sweep=mix(-.14,-.23+fan*.24,armed)
    wing.rotation.set(.04*fold,-dihedral*(1-fold),mix(sweep,-1.316,fold),'ZXY')
    edge.scale.setScalar(Math.max(out,finish,unfold*.88))
    rack.scale.setScalar(drawn>0?0:1)
    grip.scale.setScalar(drawn>0?1:0)
    blade.scale.set(edgePower,edgePower*reach,edgePower)
    greave.rotation.x=-.026
    greave.scale.setScalar(armed*Math.max(unfold*.77,kick,finish))
    if(p.rail){
      if(sideView && !draw.crouch){
        p.arm.rotation.x-=.275
        p.elbow.rotation.x+=.13
      }
      p.rail.position.set(0,0,0)
      p.rail.rotation.set(0,0,draw.inspection?.29:0)
      p.rail.scale.setScalar(rush?1:1-armed)
    }else if(!draw.crouch){
      p.arm.rotation.set(draw.inspection?-.17:.14,0,draw.inspection?.25:.41)
      p.elbow.rotation.set(draw.inspection?.33:.76,0,0)
    }
    if(draw.inspection){
      p.arm.rotation.z=.334
      p.elbow.rotation.z=-.164
    }
    if(brace)braceLimbs(p,brace)
    bend(p.shoulder,.09*arm[0],0,.11+.25*arm[2],armed)
    bend(p.arm,arm[0],arm[1],arm[2],armed)
    bend(p.elbow,arm[3],0,-.12-.11*arm[2],armed)
    bend(p.hand,-.12,-.09,-.16,armed)
    // Follow the authored flexion through a high kick. Reading the rotated
    // thigh's ZXY Euler angles would swap lift for splay past 90 degrees.
    const raise=Math.max(0,mix(p.thigh.rotation.x,leg[0],armed)-.055)
    const spread=Math.max(0,mix(p.thigh.rotation.z,leg[1],armed)-.16)
    bend(p.thigh,leg[0],-.19,leg[1],armed)
    bend(p.knee,leg[2],0,0,armed)
    bend(p.boot,leg[3],-.21,0,armed)
    const apron=p.apron!
    apron.position.y=p.thigh.position.y+2
    apron.rotation.set(.98*raise,.09*spread,.67*spread,'ZXY')
    skirt.position.y=apron.position.y
    skirt.position.x=p.thigh.position.x+10.1
    skirt.rotation.set(raise*.36,.09*raise,.12+.88*spread,'ZXY')
    if(armed && !p.rail){
      // Rotate the shield about the bracer pivot. Its lower point trails
      // outside the elbow so the guard never sweeps across the visor.
      wristSpace(p.elbow,p.arm.parent!)
      rotation.setFromRotationMatrix(basis)
      const tilt=.12+arm[2]*.23+.26*coupled
      rotation.multiply(newTurn.setFromEuler(angle.set(-.24,shield,tilt,'ZXY')))
      j.guard.quaternion.slerp(rotation,armed)
      point.set(10,-16,0)
      j.guard.position.copy(point).sub(direction.copy(point).applyQuaternion(j.guard.quaternion))
    }
    if(rush && p.rail){
      // Park the rifle horizontally across the rear belt for the draw.
      const stow=charge?ease(.075,.24,charge):release
      wristSpace(p.hand,rig.waist)
      point.set(32,-6,28).applyMatrix4(basis)
      point.x+=41*Math.sin(stow*Math.PI)
      p.rail.position.lerp(point,stow)
      rotation.setFromRotationMatrix(basis).multiply(newTurn.setFromAxisAngle(forward,-Math.PI/2))
      p.rail.quaternion.slerp(rotation,stow)
    }
    grip.position.set(0,-6,0)
    grip.quaternion.identity()
    if(drawn>0){
      wristSpace(p.hand,rig.chest)
      direction.set(arm[4]*p.side,arm[5],arm[6]).transformDirection(basis)
      grip.quaternion.setFromUnitVectors(down,direction)
      if(rush && drawn<1){
        wristSpace(p.hand,rack.parent!)
        grip.position.lerp(point.copy(rack.position).applyMatrix4(basis),1-drawn)
        rotation.setFromRotationMatrix(basis).multiply(rack.quaternion)
        grip.quaternion.slerp(rotation,1-drawn)
      }
    }
  }
  if(coupled){
    // Work in the receiving wrist's mirrored frame. The offset is twice
    // the distance from a grip origin to the centre of its pommel ring.
    // Both beams and their existing trails follow the joined handles.
    const left=j.wings[0].grip, right=j.wings[1].grip
    wristSpace(left.parent!,right)
    left.position.lerp(point.set(0,15,0).applyMatrix4(basis),coupled)
    direction.copy(up).transformDirection(basis)
    left.quaternion.slerp(rotation.setFromUnitVectors(down,direction),coupled)
  }
  if(!view || !(out || finish))return
  jet.parent!.updateWorldMatrix(true,false)
  inv.copy(jet.parent!.matrixWorld).invert()
  const lift=f?out:finish
  if(f){
    weaponWorld(point,view,f.px,f.py,f.altitude).applyMatrix4(inv)
    weaponWorld(j.impact,view,f.x,f.y,f.lift)
  }else if(cut){
    weaponWorld(j.impact,view,cut.x,cut.y,cut.lift)
    if(view.chase)j.impact.lerp(view.eye,Math.max(0,1-2.18/view.chase.range(cut.y)))
    point.copy(j.impact).applyMatrix4(inv)
    const pass=ease(1.04,1.52,t)
    point.x+=-172+319*pass
    point.y+=116-193*pass
    point.z+=40+87*(1-pass)
  }
  aim.copy(j.impact).applyMatrix4(inv).sub(point)
  if(aim.lengthSq()<.01)aim.set(0,0,-1)
  aim.normalize()
  dock.copy(point).addScaledVector(aim,-29*size)
  jet.position.lerp(dock,lift)
  jet.position.y+=Math.sin(lift*Math.PI)*55
  // Bank around the barrel axis. Keep the wing plane readable from above,
  // from the side, and when shooting away from a pursuit camera.
  normal.copy(view.eye).applyMatrix4(inv).sub(dock).normalize()
  across.crossVectors(aim,normal)
  if(across.lengthSq()<.0001)rotation.setFromUnitVectors(up,aim)
  else{
    across.normalize()
    normal.crossVectors(across,aim)
    rotation.setFromRotationMatrix(basis.makeBasis(across,aim,normal))
  }
  if(!reduced)rotation.multiply(newTurn.setFromAxisAngle(up,.38*Math.sin((f?.age??t)*4.48)))
  jet.quaternion.slerp(rotation,lift)
  jet.scale.setScalar(size*mix(1,chase?.9:.68,lift))
}
