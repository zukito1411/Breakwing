import { Euler, Matrix4, Quaternion, Vector3, type Object3D } from 'three'
import type { MechRig } from './mechHullRig'
import type { LiveHullDraw } from './liveHullBridge'
import { weaponWorld, type DragoonView } from './freedomRig'
import { LAND, RETURN, FINISH, SLASH } from './duel'

const clamp=(x:number)=>Math.min(1,Math.max(0,x))
function ease(a:number,b:number,t:number){const v=clamp((t-a)/(b-a));return v*v*(3-2*v)}
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const newTurn=new Quaternion(),inv=new Matrix4(), dock=new Vector3(), point=new Vector3(), aim=new Vector3()
const across=new Vector3(), normal=new Vector3(), direction=new Vector3()
const base=new Vector3(), tip=new Vector3(), staff=new Vector3(), basis=new Matrix4()
const up=new Vector3(0,1,0), down=new Vector3(0,-1,0), rotation=new Quaternion(), angle=new Euler()

export function justiceJoints(frame:Object3D){
  const jet=frame.getObjectByName('fatum')
  if(!jet)return
  return {jet, guard:frame.getObjectByName('guard')!, pulse:0, impact:new Vector3(), separation:0,
    wings:[-1,1].map(s=>{
      const wing=jet.getObjectByName('sweep'+s)!.getObjectByName('fatumWing')!
      return {wing,edge:wing.getObjectByName('wingEdge')!,grip:frame.getObjectByName('side'+s)!.getObjectByName('handle')!,
        rack:frame.getObjectByName('rack'+s)!.getObjectByName('sheathed')!,
        greave:frame.getObjectByName('hip'+s)!.getObjectByName('greave')!}
    })}
}
function bend(joint:Object3D,x:number,y:number,z:number,u:number){
  rotation.setFromEuler(angle.set(x,y,z,'YXZ'))
  joint.quaternion.slerp(rotation,u)
}
export function poseJustice(rig:MechRig,draw:LiveHullDraw,chase:boolean,reduced:boolean,view?:DragoonView){
  const j=rig.justice!, jet=j.jet, cut=draw.duel?.cut, f=draw.duel?.flight
  const demo=draw.inspection ? draw.burning??0 : 0
  const charge=draw.justiceWindup??0, wind=ease(.04,.54,charge)
  const t=cut?.age??0, special=cut?.burst??false
  const attack=cut ? (special?1:ease(0,.095,t))*(1-ease(special?1.35:.26,special?FINISH:SLASH,t)) : 0
  const armed=Math.max(demo,wind,attack)
  const u=special?clamp((t-.04)/1.4)*5:t/SLASH
  const move=special?Math.min(4,Math.floor(u)):cut?.move??0
  const swing=attack*ease(.12,.65,u%1)*(1-ease(.7,1,u%1))
  const kick=move===2?swing:0
  const finish=special?ease(.97,1.21,t)*(1-ease(1.33,1.56,t)):0
  const fold=draw.inspection ? draw.inspection.fold??1 : draw.crouch??0
  const sideView=draw.landscape && !chase && !draw.inspection
  const out=f?ease(0,.42,f.age)*(1-ease(RETURN,LAND,f.age)):0
  // Return to a known bind pose every frame, even when a pilot is reused.
  jet.position.set(0,-7-9*fold,20+fold*2)
  jet.rotation.set(mix(-.83+(sideView?.42:0),-.04,fold)-.2*armed,0,0)
  jet.scale.setScalar(1)
  j.guard.rotation.set(.05,mix(draw.inspection?1.05:.63,1.22,armed),.04)
  j.pulse=f?.flash??0
  j.separation=out
  // Shift weight onto the other leg through each follow-through.
  const shift=special && move<4 ? ease(.64,1,u%1) : 0
  const sign=(move%2===0?1:-1)*(1-2*shift)
  if(armed){
    const twist=sign*(.5-.96*swing)
    bend(rig.frame,chase?1.41:.03,twist,sign*(.19-.4*swing),armed)
    if(special && !reduced)rig.frame.rotateY(2*Math.PI*ease(.44,.71,t))
    bend(rig.chest,-.04+.31*swing,twist*.52,0,armed)
    bend(rig.head,-.13,-twist*.92,0,armed)
    if(cut && view && cut.id>=0 && !reduced){
      // Translate the live skeleton in its parent's frame. Chase camera,
      // collision origin and input remain at the pilot's home station.
      rig.frame.parent!.updateWorldMatrix(true,false)
      inv.copy(rig.frame.parent!.matrixWorld).invert()
      weaponWorld(point,view,cut.x,cut.y,cut.lift)
      if(view.chase){
        // As with Epyon's bite, keep the suit on the target's camera ray
        // but in front of the hull. Pass across the bow during the kick.
        const depth=view.chase.range(cut.y), near=Math.min(depth,2.18)
        point.lerp(view.eye,1-near/depth)
        const arc=special?ease(.43,.89,t):0
        const extent=near*view.height*(special?.113:.058)
        point.x+=extent*Math.cos(Math.PI*arc)
        point.y+=extent*(Math.sin(Math.PI*arc)-.35)
      }
      point.applyMatrix4(inv)
      const range=point.length()
      const travel=special?ease(0,.16,t)*(1-ease(1.29,1.58,t)):swing
      if(range>1)rig.frame.position.lerp(point,Math.max(0,1-((special?208:119)-54*swing)/range)*travel)
    }
  }
  for(const [i,p] of rig.sides.entries()){
    const {wing,edge,grip,rack,greave}=j.wings[i], lead=(1+p.side*sign)*.5
    wing.rotation.set(.05*fold,-.09*(1-fold),mix(.31+.14*armed,-1.37,fold),'ZXY')
    edge.scale.setScalar(Math.max(out,finish))
    grip.scale.setScalar(armed)
    rack.scale.setScalar(1-armed)
    greave.rotation.x=-.026
    greave.scale.setScalar(Math.max(wind*.68,demo,kick,finish))
    if(p.rail){
      if(sideView && !draw.crouch){
        p.arm.rotation.x-=.275
        p.elbow.rotation.x+=.13
      }
      p.rail.scale.setScalar(1-armed)
      p.rail.rotation.z=draw.inspection?.29:0
    }else{
      if(!draw.crouch){
        p.arm.rotation.set(draw.inspection?-.17:.14,0,draw.inspection?.25:.41)
        p.elbow.rotation.set(draw.inspection?.33:.76,0,0)
      }
    }
    if(draw.inspection){
      p.arm.rotation.z=.29
      p.elbow.rotation.z=-.135
    }
    const snap=lead*swing
    bend(p.shoulder,.03,0,.25+.26*snap,armed)
    bend(p.arm,mix(.77,.16,lead)+1.36*snap,.25*lead-.86*snap,mix(.57,1.12,lead)-.85*snap,armed)
    bend(p.elbow,mix(.56,.86,lead)-.61*snap,0,-.33,armed)
    bend(p.hand,0,0,0,armed)
    grip.position.set(0,-6,0)
    grip.quaternion.identity()
    bend(p.thigh,mix(.16,.87+1.06*kick,lead),-.2,.46+.3*kick,armed)
    bend(p.knee,mix(-.75,-1.15+1.13*kick,lead),0,0,armed)
    bend(p.boot,mix(-.36,-.15+.42*kick,lead),-.21,0,armed)
    const apron=p.apron!
    apron.position.y=p.thigh.position.y+2
    apron.rotation.set(Math.max(0,p.thigh.rotation.x-.11)*.76,0,Math.max(0,p.thigh.rotation.z-.23)*.72)
  }
  if(armed){
    // Define each blade in chest space so mirrored wrists never drag a blade
    // across the eyes. During the draw, the two pommels lock into one staff.
    const coupled=charge ? ease(.37,.7,charge) : special?1-ease(0,.22,t):0
    rig.chest.updateWorldMatrix(true,false)
    for(const i of [1,0]){
      const {grip}=j.wings[i],side=i?1:-1
      const parent=grip.parent!
      parent.updateWorldMatrix(true,false)
      inv.copy(parent.matrixWorld).invert()
      basis.multiplyMatrices(inv,rig.chest.matrixWorld)
      const snap=(1+side*sign)*.5*swing
      direction.set(side*(.94-1.23*snap),i?.43+.33*coupled-.78*snap:-.66+.87*snap,-.41-.71*snap)
      direction.transformDirection(basis)
      if(i){
        grip.quaternion.setFromUnitVectors(down,direction)
        grip.updateWorldMatrix(false,false)
        base.set(0,7,0).applyMatrix4(grip.matrixWorld)
        tip.set(0,14,0).applyMatrix4(grip.matrixWorld)
      }else{
        staff.copy(tip).applyMatrix4(inv)
        grip.position.lerp(staff,coupled)
        staff.sub(base.applyMatrix4(inv)).normalize()
        direction.lerp(staff,coupled).normalize()
        grip.quaternion.setFromUnitVectors(down,direction)
      }
    }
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
    point.x-=120*(1-ease(1,1.32,t))
    point.y+=81-120*ease(1.09,1.51,t)
    point.z+=56
  }
  aim.copy(j.impact).applyMatrix4(inv).sub(point)
  if(aim.lengthSq()<.01)aim.set(0,0,-1)
  aim.normalize()
  dock.copy(point).addScaledVector(aim,-29)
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
  jet.scale.setScalar(mix(1,chase?.9:.62,lift))
}
