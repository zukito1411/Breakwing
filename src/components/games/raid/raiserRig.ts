import { Vector3, type Object3D } from 'three'
import { contacts, FINISH, SLASH } from './duel'
import type { DragoonView } from './freedomRig'
import { lunge } from './justiceRig'
import type { LiveHullDraw } from './liveHullBridge'
import type { MechRig } from './mechHullRig'

const mix=(a:number,b:number,u:number)=>a+(b-a)*u
function ease(a:number,b:number,x:number){
  const u=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return u*u*(3-2*u)
}

export function raiserJoints(frame:Object3D){
  const blade=frame.getObjectByName('gnBlade')
  if(!blade)return
  const left=frame.getObjectByName('side-1')!
  return {blade,previous:0,target:-1,lastPoint:new Vector3(),offset:new Vector3(),
    fingers:[0,1,2,3].map(i=>left.getObjectByName('joint'+i)!),
    drives:[-1,1].map(s=>{
      const side=frame.getObjectByName('side'+s)!
      return {drive:side.getObjectByName('drive')!,binder:side.getObjectByName('binder')!}
    })}
}

// Preserve the flight rig's banking, kneeling, deck contact and engine poses.
// Only the cutting edge turns. The rifle stock stays in the gripping palm.
export function poseRaiserCombat(rig:MechRig,draw:LiveHullDraw,chase:boolean,climb:number,reduced:boolean,view?:DragoonView){
  const gn=rig.raiser!,show=!!draw.inspection,flight=show?0:rig.airborne
  const cut=draw.duel?.cut, t=cut?.age??0, burst=!!cut?.burst
  const demo=show?draw.burning??0:0
  const windup=draw.swordWindup??0
  const duration=burst?FINISH:SLASH
  const armed=cut?ease(0,.105,t)*(1-ease(duration-.105,duration,t)):0
  const deploy=Math.max(demo,windup,ease(0,1,draw.duel?.blade??armed))
  gn.blade.rotation.x=-Math.PI*(1-deploy)
  // Reverse direction at the end of each stroke, pass center on the
  // simulation's actual contact ticks and finish with an overhead cut.
  let sweep=0,stroke=0,down=0
  if(cut){
    sweep=cut.move%2?-1:1
    const count=burst?contacts.length:1
    for(let i=0;i<count;i++){
      const hit=burst?contacts[i]:.19
      const travel=ease(hit-.095,hit+.095,t)
      if(burst && i===count-1)down=(2*travel-1)*ease(hit-.21,hit-.09,t)
      else sweep+=(i%2?2:-2)*(cut.move%2?-1:1)*travel
      stroke=Math.max(stroke,ease(hit-.125,hit,t)*(1-ease(hit+.018,hit+.155,t)))
    }
    if(burst)sweep*=1-ease(1.08,1.19,t)
    if(view && cut.id>=0 && !reduced)lunge(rig,view,cut,stroke)
  }else gn.target=-1
  const slash=burst?1-ease(1.37,FINISH,t):armed+windup
  const swing=(cut?sweep*slash:windup)*(reduced?.52:1)
  const lean=rig.chest.rotation.x
  rig.chest.rotation.y-=.32*swing
  rig.chest.rotation.z+=.14*swing
  rig.head.rotation.y+=.22*swing
  rig.chest.rotation.x-=.09*stroke
  rig.power.value=burst?armed:0
  const sideView=draw.landscape && !chase
  const sweepBack=sideView?flight:0
  const aim=(chase?Math.PI-.45*climb:draw.landscape?Math.PI/2:2.74)-rig.frame.rotation.x-lean
  const recoil=draw.firePhase===undefined || cut || reduced?0:1-ease(0,.45,draw.firePhase)
  for(const [i,p] of rig.sides.entries()){
    const {drive,binder}=gn.drives[i]
    p.shoulder.rotation.set(.06*sweepBack,-.56*sweepBack,.15*flight-.06*sweepBack+.07*stroke)
    drive.rotation.z=.41+.61*flight-.41*sweepBack+.12*deploy
    binder.rotation.set(-.24-(sideView?.45:1.27)*flight,.41-.31*flight,-.085+.05*flight+p.side*(.16*swing+.09*rig.lift),'ZXY')
    if(p.side===1){
      const elbow=mix(.31+.32*demo,.62+(sideView?.52:0)-.42*stroke+.12*recoil,flight)
      const pitch=mix(show?.56+.49*demo:1.45,aim,flight)+.63*down*armed+.13*swing
      const spread=mix(.36+.05*demo,.17,flight)+.87*swing+.14*slash
      p.arm.rotation.set(pitch-elbow,0,spread,'XYZ')
      p.elbow.rotation.set(elbow,0,0)
      p.hand.rotation.set(.035*recoil,0,-.10-.12*swing)
    }else{
      p.arm.rotation.set(-.06-.32*flight-.24*swing,0,.27+.30*flight+.36*slash,'ZXY')
      p.elbow.rotation.set(.29+.46*flight+.46*stroke,0,0)
      p.hand.rotation.set(0,0,-.09)
    }
  }
  for(const [i,joint] of gn.fingers.entries())joint.rotation.z=-1.55+(.29*flight+.67*deploy)*(1.37-.087*i)
}
