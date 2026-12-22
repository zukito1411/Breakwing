import { Euler, Quaternion, type EulerOrder, type Object3D } from 'three'
import type { MechRig } from './mechHullRig'

// The inspector supplies the deployment fraction. Blend from this frame's
// resting joints, so reversing the preview retraces the same arc.
const euler=new Euler(), target=new Quaternion()
function turn(joint:Object3D,t:number,x:number,y:number,z:number,order:EulerOrder='XYZ'){
  joint.quaternion.slerp(target.setFromEuler(euler.set(x,y,z,order)),t)
}

export function showStarweaverSalvo(rig:MechRig,t:number){
  // Bank into the high shot. The second barrel covers the opposite lane
  // between the wing pairs, with the hip guns swept clear of the knee.
  turn(rig.frame,t,-.24,0,-.31)
  turn(rig.chest,t,-.13,.13,.08)
  turn(rig.head,t,.25,-.07,.09)
  turn(rig.hipRails!,t,-.28,0,0)
  for(const p of rig.sides){
    const lead=p.side<0
    turn(p.shoulder,t,0,0,lead?.23:.1)
    turn(p.arm,t,lead?1.46:1.23,lead?-.52:-.77,lead?.45:.58,'YXZ')
    turn(p.elbow,t,.52,0,lead?-.23:-.13,'ZXY')
    turn(p.hand,t,lead?-.12:.21,0,0)
    turn(p.thigh,t,lead?1.46:-.26,-.18,.49,'ZXY')
    turn(p.knee,t,lead?-1.85:-.26,0,0)
    turn(p.boot,t,lead?-.61:-.36,-.29,-.11,'XZY')
  }
}

export function showIonStriderCut(rig:MechRig,t:number){
  // Turn across the lead knee, with the free hand guarding the ribs and
  // the cutting plane passing below the visor on its way up.
  turn(rig.frame,t,-.36,0,-.23)
  turn(rig.chest,t,-.04,.02,.33)
  turn(rig.head,t,.28,-.26,.05)
  for(const p of rig.sides){
    const sword=p.side>0
    turn(p.shoulder,t,0,0,sword?.08:.03)
    if(sword){
      turn(p.arm,t,.63,.77,.34,'YXZ')
      turn(p.elbow,t,1.61,0,-.13)
      turn(p.hand,t,.09,-.23,-.11)
    }else{
      turn(p.arm,t,.4,-.09,.73,'ZXY')
      turn(p.elbow,t,1.42,.14,-.11)
      turn(p.hand,t,-.16,.17,-.32)
    }
    turn(p.thigh,t,sword?-.53:1.64,-.12,sword?.23:.37,'ZXY')
    turn(p.knee,t,sword?-.15:-1.82,0,0)
    turn(p.boot,t,sword?-.31:-.38,-.21,-.08,'XZY')
  }
}
