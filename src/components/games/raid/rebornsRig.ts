import { Matrix4, Quaternion, Vector3, type Object3D } from 'three'
import { weaponWorld, type DragoonView } from './freedomRig'
import type { MechRig } from './mechHullRig'
import type { LiveHullDraw } from './liveHullBridge'

const axis=new Vector3(0,0,1),lateral=new Vector3(1,0,0)
const down=new Vector3(0,-1,0), position=new Vector3(), direction=new Vector3()
// Six staggered launch positions behind each shoulder.
const stations=[[141,130],[179,114],[99,143],[125,107],[158,91],[187,137]]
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
  return {eye,hunt:{value:0},hips:frame.getObjectByName('hipSway')!,shield:frame.getObjectByName('shield')!,
    heels:[-1,1].map(s=>frame.getObjectByName('hip'+s)!.getObjectByName('heel')!),
    rifleBrace:frame.getObjectByName('rifleBrace')!,
    saber:frame.getObjectByName('gnSaber')!,rifle:frame.getObjectByName('buster')!,
    drives:sides.map(p=>p.getObjectByName('elbow')!), racks:sides.map(p=>p.getObjectByName('rack')!),
    fangs:fangs.map(bone=>({bone,home:bone.position.clone()}))}
}

export function poseReborns(rig:MechRig,draw:LiveHullDraw,chase:boolean,strafe:number,view?:DragoonView){
  const r=rig.reborns!, state=draw.reborns
  const flight=draw.inspection?0:rig.airborne
  const wind=draw.rebornsWindup??0
  // The simulation keeps charge at one throughout the hunt and only
  // releases it on recall. The preceding camera orbit runs on a separate clock.
  const charge=Math.max(state?.charge??0,ease(wind/.31))
  const hunt=r.hunt.value=state?.burst?ease(charge):ease(wind/.31)
  const mode=ease(draw.inspection?draw.burning??0:state?.fold??0)*(1-ease(charge*1.4))
  const side=draw.landscape&&!chase
  const slash=state?.slash??0
  const reveal=ease(wind/.24)*(1-ease((wind-.78)/.22))
  const pose=state?.burst?hunt:ease((charge-.27)/.57)
  const brace=mode*(draw.inspection?1:flight)
  // Steering is already spring-damped. In the reversed frame the feet
  // trail sideways along local X, or mostly along Z in the side camera.
  // Rotate the skirt and both legs together without cycling the knees.
  const sway=brace*flight*Math.max(-1,Math.min(1,strafe))
  r.hips.rotation.set(side?.19*sway:0,0,(side?-.18:chase?.125:.183)*sway)
  rig.frame.rotation.x=mix(rig.frame.rotation.x,flight*(side?-.23:chase?1.13:-.13),brace)
  rig.frame.rotation.z=mix(rig.frame.rotation.z,.075*strafe*flight,brace)
  rig.chest.rotation.x=mix(rig.chest.rotation.x,-.09,brace)
  rig.chest.rotation.y*=1-brace
  rig.chest.rotation.z*=1-brace
  // Lead with the rifle as the pilot holds the button. On release
  // the cut-in blends from this lunge into the symmetric hunt pose.
  if(pose && !state?.burst){
    rig.chest.rotation.x=mix(rig.chest.rotation.x,-.07,pose)
    rig.chest.rotation.y=mix(rig.chest.rotation.y,.23,pose)
    rig.chest.rotation.z=mix(rig.chest.rotation.z,.035,pose)
    rig.head.rotation.set(mix(rig.head.rotation.x,.04,pose),
      mix(rig.head.rotation.y,-.48,pose),mix(rig.head.rotation.z,-.14,pose))
  }
  if(hunt){
    // Square the shoulders above the pelvis. The suit still translates
    // with the pilot while both legs keep the same open stance.
    rig.frame.rotation.x=mix(rig.frame.rotation.x,chase?1.4:side?-.16:0,hunt)
    rig.frame.rotation.z*=1-hunt
    rig.chest.rotation.set(mix(rig.chest.rotation.x,-.045,hunt),rig.chest.rotation.y*(1-hunt),rig.chest.rotation.z*(1-hunt))
    rig.head.rotation.set(mix(rig.head.rotation.x,-.06,hunt),rig.head.rotation.y*(1-hunt),rig.head.rotation.z*(1-hunt))
  }
  rig.power.value=charge*.94
  // In profile the near barrel would pass directly over the lens.
  // Open the same three-quarter view for the pilot and inbound rival.
  const yaw=side?(draw.rival ? .59 : -.59)*brace:0
  rig.frame.rotation.y=Math.PI*mode+yaw
  // Lift the rear head early enough to see the sensor before the
  // half-turn. The Gundam helmet settles into the opposite collar.
  rig.head.position.y=45-5*mode
  rig.head.rotation.x=mix(rig.head.rotation.x,-.2,mode)
  const deploy=ease(mode/.52)
  r.eye.position.set(0,37+12*deploy,14+3*deploy)
  r.eye.rotation.set(-.14*deploy,Math.PI-.22*sway,0)
  r.saber.scale.setScalar(Math.max(pose,slash>0?ease(slash*14):0))
  r.saber.scale.z*=1+.62*hunt
  r.rifle.rotation.set(-.46*mode,.14*(1-flight),.18*(1-flight))
  r.rifle.scale.y=1.25
  r.rifle.scale.x=1.16
  // Pitch about the fixed bearing before the shoulder folds down.
  const dock=draw.crouch??0
  const guardAngle=mix(-.12,.146,Math.max(dock,flight))
  r.shield.rotation.x=mix(guardAngle,-.52,ease(mode*1.91))
  const pitch=rig.frame.rotation.x+rig.chest.rotation.x
  const point=(side?1.57:chase?Math.PI:2.83)-pitch
  for(let i=0;i<2;i++){
    const p=rig.sides[i],right=p.side>0
    p.shoulder.rotation.z=.13-.62*mode+.05*flight
    const elbow=mix(mix(.19,.54,flight),-.51,mode)
    const lift=right?mix(.46+1.05*(draw.crouch??0),point,flight):.26+.24*flight
    const spread=right ? (draw.inspection ? .29 : .208+.01*flight) : draw.inspection ? .083 : .145+.32*flight
    p.arm.rotation.set(mix(right?lift:lift+1.02*dock,-.75,mode)-elbow,.22*mode,
      mix(spread,.62,mode),'XYZ')
    p.elbow.rotation.set(elbow,0,0)
    p.hand.rotation.set(0,0,-.08)
    if(!right && slash>0){
      p.arm.rotation.set(point-1.44,1.45-3.6*slash,.91,'YXZ')
      p.elbow.rotation.x=.5
    }
    const thigh=p.thigh.rotation,boot=p.boot.rotation
    thigh.x=mix(thigh.x,-.34,brace)
    thigh.y=mix(thigh.y,-.17,brace)
    thigh.z=mix(thigh.z,.36,brace)
    p.knee.rotation.x=mix(p.knee.rotation.x,.54,brace)
    boot.x=mix(boot.x-.23*flight,-.2+.14*flight,brace)
    boot.y=mix(boot.y,.24,brace)
    boot.z=mix(boot.z,-.36,brace)
    if(pose && !state?.burst){
      // Extend the left forearm, roll its shield under the fist and
      // counter-rotate the wrist so the GN saber stands upright.
      p.shoulder.rotation.z+=pose*(right?.29:.46)
      p.arm.rotation.x=mix(p.arm.rotation.x,right?point-.18:.02,pose)
      p.arm.rotation.y=mix(p.arm.rotation.y,0,pose)
      p.arm.rotation.z=mix(p.arm.rotation.z,right?.39:1.55,pose)
      p.elbow.rotation.x=mix(p.elbow.rotation.x,right?.14:.05,pose)
      if(!right){
        p.elbow.rotation.y=-3.09*pose
        p.hand.rotation.y=1.53*pose
        p.hand.rotation.z+=.285*pose
      }
      thigh.x=mix(thigh.x,right?1.12:-.38,pose)
      thigh.y=mix(thigh.y,right?-.48:-.26,pose)
      thigh.z=mix(thigh.z,right?.85:.69,pose)
      p.knee.rotation.x=mix(p.knee.rotation.x,right?-1.67:-.29,pose)
      boot.x=mix(boot.x,right?-.87:-.52,pose)
      boot.z=mix(boot.z,-.12,pose)
    }
    if(hunt){
      // Lower both arms, elbows bent toward the lens. Roll the
      // shield behind the free hand and rake the blade out above it.
      p.shoulder.rotation.z=mix(p.shoulder.rotation.z,.17,hunt)
      p.arm.rotation.set(mix(p.arm.rotation.x,.29,hunt),p.arm.rotation.y*(1-hunt),
        mix(p.arm.rotation.z,.68,hunt),'XYZ')
      p.elbow.rotation.set(mix(p.elbow.rotation.x,.91,hunt),mix(p.elbow.rotation.y,right?0:-1.92,hunt),0)
      p.hand.rotation.set(mix(p.hand.rotation.x,right?-.50:-.41,hunt),
        mix(p.hand.rotation.y,right?0:.076,hunt),mix(p.hand.rotation.z,right?.34:0,hunt))
      thigh.x=mix(thigh.x,.18,hunt)
      thigh.y=mix(thigh.y,-.18,hunt)
      thigh.z=mix(thigh.z,.332,hunt)
      p.knee.rotation.x=mix(p.knee.rotation.x,-.32,hunt)
      boot.x=mix(boot.x,-.91,hunt)
      boot.y=mix(boot.y,-.24,hunt)
      boot.z=mix(boot.z,-.035,hunt)
    }
    if(right){
      // The rifle follows the grip. Solve the other end of the brace in
      // forearm space after the wrist has finished rolling for this pose.
      r.rifle.updateMatrix()
      p.hand.updateMatrix()
      direction.set(0,-20,-3.62).applyMatrix4(r.rifle.matrix).applyMatrix4(p.hand.matrix).sub(r.rifleBrace.position)
      r.rifleBrace.scale.y=direction.length()/42
      r.rifleBrace.quaternion.setFromUnitVectors(down,direction.normalize())
    }
    p.apron!.position.y=p.thigh.position.y+8
    p.apron!.rotation.x=Math.max(0,thigh.x-.12)*.8
    p.apron!.rotation.z=Math.max(0,thigh.z-.23)*.72
    r.heels[i].scale.z=1+2.62*mode
    r.heels[i].scale.x=1+.31*mode
    r.racks[i].rotation.z=-.19
    r.racks[i].rotation.x=-1.36*mode
  }
  for(let i=0;i<r.fangs.length;i++){
    const {bone,home}=r.fangs[i]
    bone.position.copy(home)
    // Scale along the barrel only. Muzzle flashes, rays and charge lights
    // all use the same local tip, including when a pod leaves the rack.
    const top=i<2, length=i<4?1.31:1, reach=i<4?74*length:32
    bone.scale.set(1,length,1)
    if(i<4){
      const open=top?.58+.37*flight:.30+.17*flight
      // Keep both diagonals visible from behind. In side view, compensate
      // for the reversed chest pitch so the four barrels face downrange.
      const aimPitch=rig.frame.rotation.x-rig.chest.rotation.x-1.57
      const target=mix(top?-2.33:-.62,aimPitch+(top?-.73:.78),side?flight:0)
      const angle=mix(top?-.94:-.37,target,mode)
      const spread=mix(open,top?.84:.75,mode)
      direction.set(Math.sin(spread),-Math.cos(angle)*Math.cos(spread),-Math.sin(angle)*Math.cos(spread))
      if(top)direction.applyAxisAngle(axis,.19).applyAxisAngle(lateral,1.36*mode)
      bone.quaternion.setFromUnitVectors(down,direction)
    }else if(i<8)bone.rotation.set(-.24,0,.13)
    else bone.rotation.set(.07,0,(i%2?1:-1)*(i<10?-.036:-.014))
    // Fan out behind the shoulders until the camera returns to the field.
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
      bone.position.lerp(position.addScaledVector(direction,-scale*reach),u)
      bone.position.z+=Math.sin(Math.PI*u)*22
      bone.quaternion.slerp(aim,u)
      bone.scale.multiplyScalar(mix(1,scale,u))
    }
    if(reveal){
      inverse.multiply(rig.frame.matrixWorld)
      const sign=i%2?1:-1
      const [x,y]=stations[i>>1]
      position.set(sign*x,y,(i>=8?105:60)+12*(i%3)).applyMatrix4(inverse)
      direction.set(sign*.94,(y-65)*.007,.42).transformDirection(inverse)
      const scale=mix(bone.scale.x,1,reveal)
      bone.position.lerp(position.addScaledVector(direction,-reach),reveal)
      // All four shield Fangs start on the same arm. Swing below the
      // wrist and behind the lower cannons before crossing to the far side.
      if(i>=8){
        position.set(-2,-2,1).transformDirection(inverse)
        bone.position.addScaledVector(position,135*Math.sin(Math.PI*reveal))
      }
      bone.quaternion.slerp(aim.setFromUnitVectors(down,direction),reveal)
      bone.scale.set(scale,scale*length,scale)
    }
  }
}
