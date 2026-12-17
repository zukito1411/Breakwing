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
  if(hinge?.children[0]?.name!=='yoke')return
  return hinge.children.filter(item=>item.name==='binder').map(rail=>({
    rail,pod:rail.getObjectByName('dragoon')!,blade:rail.getObjectByName('spar')!,
    separation:0,pulse:0,impact:new Vector3(),
  }))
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

// Four sockets per yoke. The top and bottom pairs fold at different depths.
const spread=[.65,1.39,1.99,2.76], burst=[.56,1.01,2.13,2.62]
const folded=[2.744,3.018,2.753,3.04]
const hingeX=[9,6,1,-7], hingeY=[5,-2,-12,0]
const foldX=[5,5,8,3], foldY=[21,15,15,9]
export function poseFreedom(rig:MechRig,draw:LiveHullDraw,chase:boolean,view?:DragoonView){
  const salvo=draw.dragoons
  const brace=draw.inspection ? draw.burning??0 : salvo ? releasePose(salvo.age) : 0
  // The boots leave the deck before the legs uncurl. Use that same
  // contact curve in reverse on approach, independent of the camera.
  const dock=draw.inspection?.fold ?? 1-rig.airborne
  const deployed=salvo ? Math.max(undocked(salvo.age,0),undocked(salvo.age,3)) : 0
  const lock=Math.max(brace,deployed)
  const fold=Math.max(dock,Math.max(0,Math.min(1,rig.lift*1.35)))*(1-lock)
  const dive=Math.max(0,-rig.lift)*(1-lock)
  // Sweep the stowed tips aft to clear the floor in the low launch stance.
  const clearance=(draw.crouch??0)*(1-(1-fold)**3)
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
    if(draw.inspection){
      p.arm.rotation.z=.409
      p.elbow.rotation.z=-.266
      p.hand.rotation.z=-.21
      p.thigh.rotation.z+=.027
      p.boot.rotation.z-=.027
    }
    if(p.rail)p.rail.rotation.z=draw.inspection ? .42*(1-brace) : 0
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
    hinge.rotation.set(-.04-.055*fold+.09*dive-.31*clearance,
      -p.side*(.13-.035*fold+(sideView?.45*(1-clearance):0)),0,'YXZ')
    hinge.children[0].rotation.z=.065-1.03*fold
    hinge.children[0].position.set(3-7*fold,2+11*fold,4.5+3*fold)
    if(salvo && view)hinge.updateWorldMatrix(true,false)
    for(let i=0;i<4;i++){
      const b=binders[i],idx=i+(p.side>0?4:0)
      b.separation=salvo?undocked(salvo.age,idx):0
      const open=lerp(spread[i],burst[i],lock)+(i<2?-.12:.085)*dive
      const angle=lerp(open+(i===1?.14:i===2?-.11:0)*deployed,folded[i],fold)
      b.rail.rotation.set(lerp(-.045+.03*i,-.046+.012*i,fold),0,-angle,'ZXY')
      b.rail.position.set(lerp(hingeX[i],foldX[i],fold),lerp(hingeY[i],foldY[i],fold),
        lerp((i%2)*4-2,(i<2?-5:8)+i%2*2.5,fold))
      b.blade.rotation.z=(i%2?-1:1)*.21*b.separation
      const pod=b.pod
      pod.position.set(0,52,0)
      pod.quaternion.identity()
      pod.scale.setScalar(1)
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
