import { Matrix4, Quaternion, Vector3, type Object3D } from 'three'
import type { MechRig } from './mechHullRig'
import type { LiveHullDraw } from './liveHullBridge'
import type { ChaseView } from './chaseView'
import { podLength } from './freedomArmor'
import { showStarweaverSalvo } from './hangarStrike'
import { HUNT_START, fullBurstPose, releasePose, undocked } from './dragoons'

export type DragoonView={width:number;height:number;eye:Vector3;chase?:ChaseView}
const bore=new Vector3(0,-1,0), shaft=new Vector3(0,1,0), direction=new Vector3(), position=new Vector3()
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
export function weaponWorld(out:Vector3,view:DragoonView,x:number,y:number,lift:number){
  const {eye,width,height,chase}=view
  const depth=chase?chase.range(y):.985
  const u=(chase?chase.xAt(x,y):x)*width*.01
  const v=(chase?chase.yAt(y,lift):y)*height*.01
  return out.set(eye.x+(u-eye.x)*depth,eye.y+(height-eye.y-v)*depth,eye.z*(1-depth))
}

// Strike Freedom and Infinite Justice share the open stance. Apply the
// limbs after each suit has positioned its own weapons and before melee.
export function braceTorso(rig:MechRig,chase:boolean,sideView:boolean,brace:number){
  rig.frame.rotation.x=lerp(rig.frame.rotation.x,chase ? Math.PI/2 : sideView ? -.26 : .03,brace)
  rig.frame.rotation.z*=1-brace
  rig.chest.rotation.set(lerp(rig.chest.rotation.x,-.07,brace),rig.chest.rotation.y*(1-brace),rig.chest.rotation.z*(1-brace))
  rig.head.rotation.x=lerp(rig.head.rotation.x,-.06,brace)
  rig.engines.rotation.x=lerp(rig.engines.rotation.x,-1.43,brace)
}

export function braceLimbs(p:MechRig['sides'][number],brace:number){
  p.shoulder.rotation.z=lerp(p.shoulder.rotation.z,.28,brace)
  p.arm.rotation.set(lerp(p.arm.rotation.x,.12,brace),p.arm.rotation.y*(1-brace),lerp(p.arm.rotation.z,1.57,brace),'YXZ')
  p.elbow.rotation.set(lerp(p.elbow.rotation.x,.13,brace),0,0)
  p.hand.rotation.set(lerp(p.hand.rotation.x,.34,brace),0,lerp(p.hand.rotation.z,-.14,brace),'ZXY')
  p.thigh.rotation.set(lerp(p.thigh.rotation.x,.14,brace),0,lerp(p.thigh.rotation.z,.43,brace),'ZXY')
  p.knee.rotation.x=lerp(p.knee.rotation.x,-.14,brace)
  p.boot.rotation.x=lerp(p.boot.rotation.x,-.28,brace)
}

// Angles run clockwise from the vertical on the right yoke. Cruise
// shows four separate rays. Bracing opens a clear firing lane between
// the two upper and two lower blades. Each pair stacks in its own plane.
const spread=[.62,1.38,1.94,2.78], burst=[.61,1.08,2.06,2.57]
const folded=[2.745,3.085,2.765,3.107]
const hingeX=[5,9,8,2], hingeY=[9,2,-6,-10]
const foldX=[6,1,5,0], foldY=[17,13,13,9]
export function poseFreedom(rig:MechRig,draw:LiveHullDraw,chase:boolean,view?:DragoonView){
  const salvo=draw.dragoons
  const guns=rig.freedom!, full=fullBurstPose(salvo)
  const demo=draw.inspection ? draw.burning??0 : 0
  const brace=salvo?.burst ? full : salvo ? releasePose(salvo.age) : 0
  guns.pose=full
  guns.elapsed=salvo?.burst ? Math.max(0,salvo.age-HUNT_START) : 0
  guns.pulse=0
  if(salvo?.burst && view){
    guns.pulse=salvo.burst.guns[0].flash
    for(let i=0;i<4;i++){
      const g=salvo.burst.guns[i]
      weaponWorld(guns.impacts[i],view,g.tx,g.ty,g.tz)
    }
  }
  // The boots leave the deck before the legs uncurl. Use that same
  // contact curve in reverse on approach, independent of the camera.
  const dock=draw.inspection?.fold ?? 1-rig.airborne
  const deployed=salvo ? Math.max(undocked(salvo,0),undocked(salvo,3)) : 0
  const lock=Math.max(demo,brace,deployed)
  const fold=Math.max(dock,Math.max(0,Math.min(1,rig.lift*1.35)))*(1-lock)
  const dive=Math.max(0,-rig.lift)*(1-lock)
  // Sweep the stowed tips aft to clear the floor in the low launch stance.
  const clearance=(draw.crouch??0)*(1-(1-fold)**3)
  const sideView=draw.landscape&&!chase&&!draw.inspection
  // Swing the hip pair up from their common trunnion. The portrait
  // camera looks down the playfield, the other two see the suit upright.
  const pitch=chase ? 1.58 : sideView ? 1.83 : 2.59
  if(full)rig.hipRails!.rotation.x=lerp(rig.hipRails!.rotation.x,pitch,full)
  if(brace)braceTorso(rig,chase,sideView,brace)
  for(const p of rig.sides){
    const hinge=p.hinge!, binders=p.binders!
    if(draw.inspection){
      // Clear the hip rails, then counter the arm's outward roll at
      // the wrist so the rifles hang straight without twisting the grips.
      p.arm.rotation.z=.34
      p.hand.rotation.z=-p.arm.rotation.z
      p.thigh.rotation.z+=.027
      p.boot.rotation.z-=.027
    }
    if(full){
      // Spread both upper arms, bend the elbows forward and lift the
      // rifles above the waist pair. The left boot trails the right.
      p.shoulder.rotation.z=lerp(p.shoulder.rotation.z,.35,full)
      p.arm.rotation.set(lerp(p.arm.rotation.x,pitch+.06,full),p.arm.rotation.y*(1-full),lerp(p.arm.rotation.z,1.23,full),'YXZ')
      p.elbow.rotation.set(lerp(p.elbow.rotation.x,.24,full),0,lerp(p.elbow.rotation.z,-.88,full),'ZXY')
      p.hand.rotation.set(0,0,0)
      p.rail!.position.y*=1-full
      if(view){
        // Aim in the mirrored forearm frame, retaining the splayed grips
        // even if all locks converge on a single point.
        p.elbow.updateWorldMatrix(true,false)
        inverse.copy(p.elbow.matrixWorld).invert()
        direction.copy(guns.impacts[p.side<0?0:1]).applyMatrix4(inverse).sub(p.hand.position).normalize()
        aim.setFromUnitVectors(bore,direction)
        p.hand.quaternion.slerp(aim,full*.72)
      }
      const lead=p.side>0
      p.thigh.rotation.set(lerp(p.thigh.rotation.x,lead?.57:.25,full),-.12*full,lerp(p.thigh.rotation.z,lead?.51:.44,full),'ZXY')
      p.knee.rotation.x=lerp(p.knee.rotation.x,lead?-.78:-.37,full)
      p.boot.rotation.set(lerp(p.boot.rotation.x,-.32,full),-.31,-.12*full,'XZY')
    }else if(brace)braceLimbs(p,brace)
    hinge.rotation.set(-.04-.055*fold+.09*dive-.31*clearance,
      -p.side*(.13-.035*fold+(sideView?.45*(1-clearance):0)),0,'YXZ')
    hinge.children[0].rotation.z=.09-.33*fold
    hinge.children[0].position.set(-3-3*fold,1+11*fold,8+7*fold)
    if(salvo && view)hinge.updateWorldMatrix(true,false)
    for(let i=0;i<4;i++){
      const b=binders[i],idx=i+(p.side>0?4:0)
      b.separation=salvo?undocked(salvo,idx):0
      const open=lerp(spread[i],burst[i],lock)+(i<2?-.12:.085)*dive
      const fan=i%2===0?-.075:.075
      // Let the leading pair clear the folded stack first, then fan
      // the lower pair down without crossing the upper sockets.
      const phase=fold+(i<2?-.32:.32)*fold*(1-fold)
      const angle=lerp(open+fan*full,folded[i],phase)
      b.rail.rotation.set(lerp(-.045+.03*i,-.046+.012*i,fold),0,-angle,'ZXY')
      b.rail.position.set(lerp(hingeX[i],foldX[i],fold),lerp(hingeY[i],foldY[i],fold),
        lerp((i%2)*4-2,(i<2?-7:8)+i%2*2,fold))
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
      weaponWorld(position,view,state.x,state.y,state.lift).applyMatrix4(inverse)
      weaponWorld(b.impact,view,state.tx,state.ty,state.tz)
      direction.copy(b.impact).applyMatrix4(inverse).sub(position)
      const range=direction.length()
      if(range>0)direction.divideScalar(range)
      else direction.copy(shaft)
      aim.setFromUnitVectors(shaft,direction)
      const scale=view.chase ? .94+full*.62+Math.min(.64,(view.chase.range(state.y)-1)*.20) : .53+.22*full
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
  if(demo)showStarweaverSalvo(rig,demo)
}
