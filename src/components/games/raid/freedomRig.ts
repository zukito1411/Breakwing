import { Matrix4, Quaternion, Vector3, type Object3D } from 'three'
import type { MechRig } from './mechHullRig'
import type { LiveHullDraw } from './liveHullBridge'
import type { ChaseView } from './chaseView'
import { podLength } from './freedomArmor'
import { releasePose, undocked } from './dragoons'

export type DragoonView={width:number;height:number;eye:Vector3;chase?:ChaseView}
const shaft=new Vector3(0,1,0), direction=new Vector3(), position=new Vector3()
const inverse=new Matrix4(), aim=new Quaternion()
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t

export function freedomJoints(hinge?:Object3D){
  if(hinge?.children[0]?.name!=='binder')return
  return hinge.children.map(rail=>({rail,pod:rail.children[0],separation:0,pulse:0,impact:new Vector3()}))
}

// Invert the same perspective used for ships and tracers. The joint's inverse
// includes the mirrored parent, bank, articulated chest and user ship scale.
function world(out:Vector3,view:DragoonView,x:number,y:number,lift:number){
  const {eye,width,height,chase}=view
  const depth=chase?chase.range(y):.985
  const u=(chase?chase.xAt(x,y):x)*width*.01
  const v=(chase?chase.yAt(y,lift):y)*height*.01
  return out.set(eye.x+(u-eye.x)*depth,eye.y+(height-eye.y-v)*depth,eye.z*(1-depth))
}

const spread=[.62,1.39,1.98,2.78], burst=[.62,1.04,2.21,2.65], folded=[2.78,2.87,2.99,3.12]
export function poseFreedom(rig:MechRig,draw:LiveHullDraw,chase:boolean,view?:DragoonView){
  const salvo=draw.dragoons
  const brace=draw.inspection ? draw.burning??0 : salvo ? releasePose(salvo.age) : 0
  const dock=draw.crouch??0
  const fold=Math.max(dock,Math.max(0,Math.min(1,rig.lift*1.35)))*(1-brace)
  const dive=Math.max(0,-rig.lift)*(1-brace)
  const sideView=draw.landscape&&!chase&&!draw.inspection
  if(brace){
    rig.frame.rotation.x=lerp(rig.frame.rotation.x,chase ? Math.PI/2 : sideView ? -.26 : .03,brace)
    rig.frame.rotation.z*=1-brace
    rig.chest.rotation.set(lerp(rig.chest.rotation.x,-.07,brace),rig.chest.rotation.y*(1-brace),rig.chest.rotation.z*(1-brace))
    rig.head.rotation.x=lerp(rig.head.rotation.x,-.06,brace)
    rig.engines.rotation.x=lerp(rig.engines.rotation.x,-1.43,brace)
  }
  for(const p of rig.sides){
    const hinge=p.hinge!, binders=p.binders!
    if(draw.inspection)p.arm.rotation.z+=.16
    if(brace){
      // Keep both rifles visible across the spread wings as the pods leave.
      p.shoulder.rotation.z=lerp(p.shoulder.rotation.z,.28,brace)
      p.arm.rotation.set(lerp(p.arm.rotation.x,.12,brace),p.arm.rotation.y*(1-brace),lerp(p.arm.rotation.z,1.57,brace),'YXZ')
      p.elbow.rotation.set(lerp(p.elbow.rotation.x,.13,brace),0,0)
      p.hand.rotation.set(lerp(p.hand.rotation.x,.34,brace),0,lerp(p.hand.rotation.z,-.14,brace),'ZXY')
      p.thigh.rotation.set(lerp(p.thigh.rotation.x,.14,brace),0,lerp(p.thigh.rotation.z,.43,brace),'ZXY')
      p.knee.rotation.x=lerp(p.knee.rotation.x,-.14,brace)
      p.boot.rotation.x=lerp(p.boot.rotation.x,-.28,brace)
    }
    hinge.rotation.set(-.09-.29*fold+.17*dive,-p.side*(.13+.36*fold+(sideView?.37:0)),0,'YXZ')
    if(salvo && view)hinge.updateWorldMatrix(true,false)
    for(let i=0;i<4;i++){
      const b=binders[i],idx=i+(p.side>0?4:0)
      const angle=lerp(lerp(spread[i],burst[i],brace)+(i<2?-.12:.085)*dive,folded[i],fold)
      b.rail.rotation.set(-.05+.034*i-.16*fold,0,-angle,'ZXY')
      b.rail.position.set((1.5-i)*4.7*fold,7-i*5,6+i*(3+5*fold))
      const pod=b.pod
      pod.position.set(0,52,0)
      pod.quaternion.identity()
      pod.scale.setScalar(1)
      b.separation=salvo?undocked(salvo.age,idx):0
      b.pulse=0
      if(!salvo || !view || !b.separation)continue
      const state=salvo.pods[idx], u=b.separation
      b.rail.updateWorldMatrix(false,false)
      inverse.copy(b.rail.matrixWorld).invert()
      world(position,view,state.x,state.y,state.lift).applyMatrix4(inverse)
      world(b.impact,view,state.tx,state.ty,state.tz)
      direction.copy(b.impact).applyMatrix4(inverse).sub(position)
      const range=direction.length()
      if(range>0)direction.divideScalar(range)
      else direction.copy(shaft)
      aim.setFromUnitVectors(shaft,direction)
      const scale=view.chase ? .94+Math.min(.64,(view.chase.range(state.y)-1)*.20) : .53
      // Align the pod before seating its latch. The final part of the
      // return is straight down the local guide even while the pilot turns.
      // The station is the midpoint. Preserve clearance between the
      // muzzle and a nearby target that crosses the formation.
      position.addScaledVector(direction,-Math.max(scale*podLength*.5,scale*podLength+14-range))
      pod.position.lerp(position,u*u)
      pod.position.y+=Math.sin(Math.PI*u)*65
      pod.quaternion.slerp(aim,Math.max(0,(u-.24)/.76))
      pod.scale.setScalar(lerp(1,scale,u))
      b.pulse=state.flash
    }
  }
}
