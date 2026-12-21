import { Matrix4, Quaternion, Vector3, type Object3D } from 'three'
import { weaponWorld, type DragoonView } from './freedomRig'
import type { MechRig } from './mechHullRig'
import type { LiveHullDraw } from './liveHullBridge'

const axis=new Vector3(0,0,1),lateral=new Vector3(1,0,0)
const down=new Vector3(0,-1,0), position=new Vector3(), direction=new Vector3()
const inverse=new Matrix4(), aim=new Quaternion()
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const ease=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t)

export function rebornsJoints(frame:Object3D){
  const eye=frame.getObjectByName('monoEye')
  if(!eye)return
  const sides=[-1,1].map(s=>frame.getObjectByName('side'+s)!)
  const fangs=[...sides.map(p=>p.getObjectByName('topFang')!),...sides.map(p=>p.getObjectByName('bottomFang')!),
    ...[-1,1].flatMap(s=>[0,1].map(i=>frame.getObjectByName('skirt'+s)!.getObjectByName('hipFang'+i)!)),
    ...[0,1,2,3].map(i=>frame.getObjectByName('shieldFang'+i)!)]
  return {eye,shield:frame.getObjectByName('shield')!,
    heels:[-1,1].map(s=>frame.getObjectByName('hip'+s)!.getObjectByName('heel')!),
    saber:frame.getObjectByName('gnSaber')!,rifle:frame.getObjectByName('buster')!,
    drives:sides.map(p=>p.getObjectByName('elbow')!), racks:sides.map(p=>p.getObjectByName('rack')!),
    fangs:fangs.map(bone=>({bone,home:bone.position.clone()}))}
}

export function poseReborns(rig:MechRig,draw:LiveHullDraw,chase:boolean,view?:DragoonView){
  const r=rig.reborns!, state=draw.reborns
  const flight=draw.inspection?0:rig.airborne
  const wind=draw.rebornsWindup??0
  const burst=state?.burst, charge=Math.max(state?.charge??0,wind,burst?ease((1.35-burst.age)/.35):0)
  const mode=ease(draw.inspection?draw.burning??0:state?.fold??0)*(1-ease(charge*1.4))
  const slash=state?.slash??0
  rig.power.value=charge*.94
  rig.frame.rotation.y=Math.PI*mode
  rig.head.position.y=45-4*mode
  rig.head.rotation.x+=.15*mode
  r.eye.position.y=37+9*mode
  r.eye.rotation.x=-.25*mode
  r.saber.scale.setScalar(slash>0?ease(slash*14):0)
  r.rifle.rotation.set(-.46*mode,.34*(1-flight),.228*(1-flight))
  r.rifle.scale.y=1.25
  r.rifle.scale.x=1.1
  // Keep the shield on its forearm bearing as the wrist rolls. With the
  // forearm raised, the tip sweeps alongside the fist, clearing the ground.
  const dock=draw.crouch??0
  const guardAngle=mix(-.217,.146,Math.max(dock,flight))
  r.shield.rotation.x=guardAngle*(1-mode)
  r.shield.position.y=-17+7.2*r.shield.scale.y*Math.cos(r.shield.rotation.x)
  r.shield.position.z=7.2*r.shield.scale.y*Math.sin(r.shield.rotation.x)
  const pitch=rig.frame.rotation.x+rig.chest.rotation.x
  const side=draw.landscape&&!chase
  const point=(side?1.57:chase?Math.PI:2.83)-pitch
  for(let i=0;i<2;i++){
    const p=rig.sides[i],right=p.side>0
    p.shoulder.rotation.z=.13-.62*mode+.05*flight
    const elbow=mix(.19,.54,flight)-.89*mode
    const lift=right?mix(.46+1.05*(draw.crouch??0),point,flight):.26+.24*flight
    p.arm.rotation.set(mix(right?lift:lift+1.02*dock,-.85,mode)-elbow,0,
      (right?.208:.145)+flight*(right?.01:.32)+.19*mode,'XYZ')
    if(right && wind)p.arm.rotation.x=mix(p.arm.rotation.x,1.34-elbow,ease(wind/.26)*(1-ease((wind-.78)/.22)))
    p.elbow.rotation.set(elbow,0,0)
    p.hand.rotation.set(0,0,-.08)
    if(!right && slash>0){
      p.arm.rotation.set(point-1.44,1.45-3.6*slash,.91,'YXZ')
      p.elbow.rotation.x=.5
    }
    p.apron!.position.y=p.thigh.position.y+8
    p.apron!.rotation.x=Math.max(0,p.thigh.rotation.x-.12)*.8
    p.thigh.rotation.x-=mode*.51
    p.knee.rotation.x+=mode*.88
    p.boot.rotation.x-=mode*.37+.23*flight*(1-mode)
    r.heels[i].scale.z=1+2.62*mode
    r.heels[i].scale.x=1+.31*mode
    r.racks[i].rotation.z=-.19
    r.racks[i].rotation.x=-1.36*mode
  }
  for(let i=0;i<r.fangs.length;i++){
    const {bone,home}=r.fangs[i]
    bone.position.copy(home)
    bone.scale.setScalar(1)
    const top=i<2
    if(i<4){
      const open=top?.58+.37*flight:.30+.17*flight
      const target=flight?(side?-1.57:chase?-Math.PI:-2.8)+pitch:top?-2.23:-1.07
      const angle=mix(top?-.94:-.37,target,mode)
      const spread=mix(open,flight?.05:top?.55:.33,mode)
      direction.set(Math.sin(spread),-Math.cos(angle)*Math.cos(spread),-Math.sin(angle)*Math.cos(spread))
      if(top)direction.applyAxisAngle(axis,.19).applyAxisAngle(lateral,1.36*mode)
      bone.quaternion.setFromUnitVectors(down,direction)
    }else if(i<8)bone.rotation.set(-.24,0,.13)
    else bone.rotation.set(.07,0,(i%2?1:-1)*(i<10?-.036:-.014))
    // During the camera orbit move the twelve tips into a crown in frame
    // space. World-space stations resume as soon as the camera comes home.
    const reveal=ease(wind/.24)*(1-ease((wind-.78)/.22))
    const pod=state?.pods?.[i]
    if(!reveal && (!pod || !view || !pod.out))continue
    const parent=bone.parent!
    parent.updateWorldMatrix(true,false)
    inverse.copy(parent.matrixWorld).invert()
    if(pod && view && pod.out){
      weaponWorld(position,view,pod.x,pod.y,pod.z).applyMatrix4(inverse)
      weaponWorld(direction,view,pod.tx,pod.ty,pod.tz).applyMatrix4(inverse).sub(position).normalize()
      aim.setFromUnitVectors(down,direction)
      const u=ease(pod.out),scale=view.chase?1:.72
      bone.position.lerp(position.addScaledVector(direction,-scale*(i<4?74:32)),u)
      bone.position.z+=Math.sin(Math.PI*u)*22
      bone.quaternion.slerp(aim,u)
      bone.scale.setScalar(mix(1,scale,u))
    }
    if(reveal){
      inverse.multiply(rig.frame.matrixWorld)
      const a=i*Math.PI/6
      position.set(Math.cos(a)*135,39+116*Math.sin(a),-40).applyMatrix4(inverse)
      direction.set(Math.cos(a)*.18,Math.sin(a)*.18,-1).transformDirection(inverse)
      bone.position.lerp(position.addScaledVector(direction,i<4?-74:-32),reveal)
      bone.quaternion.slerp(aim.setFromUnitVectors(down,direction),reveal)
      bone.scale.setScalar(mix(bone.scale.x,1,reveal))
    }
  }
}
