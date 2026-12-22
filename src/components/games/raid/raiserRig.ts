import { poseRaiserStrike } from './raiserMotion'
import { showIonStriderCut } from './hangarStrike'
import { Vector3, type Object3D } from 'three'
import { contacts, SLASH } from './duel'
import { RAISER_AUTHORED_BURST_SECONDS as FINISH, RAISER_BURST_SECONDS, raiserBurstPoseTime } from './raiserTransAm'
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
  return {blade,beam:0,burstFx:0,pose:new Float32Array(10),previous:0,target:-1,lastPoint:new Vector3(),offset:new Vector3(),
    fingers:[0,1,2,3].map(i=>left.getObjectByName('joint'+i)!),
    drives:[-1,1].map(s=>{
      const side=frame.getObjectByName('side'+s)!
      return {drive:side.getObjectByName('drive')!,binder:side.getObjectByName('binder')!}
    })}
}

// Preserve the flight rig's banking, kneeling, deck contact and engine poses.
// Only the cutting edge turns. The rifle stock stays in the gripping palm.
export function poseRaiserCombat(rig:MechRig,draw:LiveHullDraw,chase:boolean,climb:number,turn:number,reduced:boolean,view?:DragoonView){
  const gn=rig.raiser!,show=!!draw.inspection,flight=show?0:rig.airborne
  const cut=draw.duel?.cut, burst=!!cut?.burst
  const elapsed=cut?.age??0
  const t=burst?raiserBurstPoseTime(elapsed):elapsed
  const demo=show?draw.burning??0:0
  const prep=draw.raiserWindup??0, windup=ease(.13,.48,prep)
  const duration=burst?FINISH:SLASH
  const armed=cut?ease(0,.105,t)*(1-ease(duration-.105,duration,t)):0
  const deploy=Math.max(demo,ease(.035,.285,prep),ease(0,1,draw.duel?.blade??armed))
  gn.blade.rotation.x=-Math.PI*(1-deploy)
  rig.waist.quaternion.identity()
  if(cut && view && cut.id>=0 && !reduced){
    let stroke=0
    for(let i=0;i<(burst?contacts.length:1);i++){
      const hit=burst?contacts[i]:.19
      stroke=Math.max(stroke,ease(hit-.125,hit,t)*(1-ease(hit+.018,hit+.155,t)))
    }
    lunge(rig,view,cut,stroke,t)
  }else gn.target=-1
  // The charge hands off at full power. Keep the armor lit across all
  // five contacts and cool the suit as the last stroke recovers.
  gn.burstFx=burst?1-ease(6.80,RAISER_BURST_SECONDS,elapsed):windup
  rig.power.value=Math.max(draw.raiserTransAm?.78:0,gn.burstFx)
  gn.beam=ease(.405,.55,prep)*(1-ease(.76,.865,prep))
  const sideView=draw.landscape && !chase
  // Keep the Flight Deck’s stowed binder pose in flight. Only lateral
  // steering gets a little hinge travel; climb and strikes move the suit,
  // not the binders independently.
  const bank=show || reduced ? 0 : Math.max(-1,Math.min(1,(sideView?climb:turn)*1.55))*flight
  const aim=(chase?Math.PI-.45*climb:draw.landscape?Math.PI/2:2.74)-rig.frame.rotation.x-rig.chest.rotation.x
  const recoil=draw.firePhase===undefined || cut || reduced?0:1-ease(0,.45,draw.firePhase)
  for(const [i,p] of rig.sides.entries()){
    const {drive,binder}=gn.drives[i]
    const trim=p.side*bank
    p.shoulder.rotation.set(0,0,0)
    drive.rotation.set(0,0,.41)
    binder.rotation.set(-.24+.045*trim,.41,-.085+.06*trim,'ZXY')
    if(p.side===1){
      const elbow=mix(.31,.62+(sideView?.52:0)+.12*recoil,flight)
      const pitch=mix(show?.56:1.45,aim,flight)
      const spread=mix(.36,.17,flight)
      p.arm.rotation.set(pitch-elbow,0,spread,'XYZ')
      p.elbow.rotation.set(elbow,0,0)
      // Stow the longer tip behind the shoulder, clear of the drive
      // and backpack through the first part of the unfolding arc.
      p.hand.rotation.set(show?.14*(1-deploy):.035*recoil,0,-.10)
    }else{
      p.arm.rotation.set(-.06-.32*flight,0,.27+.30*flight,'ZXY')
      p.elbow.rotation.set(.29+.46*flight,0,0)
      p.hand.rotation.set(0,0,-.09)
    }
  }
  if(demo)showIonStriderCut(rig,demo)
  else if(cut || prep)poseRaiserStrike(rig,prep?prep-1:t,cut?.move??0,!!prep || burst,chase,sideView,climb,reduced,prep?prep-1:elapsed)
  const open=.29*flight+.67*deploy
  for(let i=0;i<gn.fingers.length;i++)gn.fingers[i].rotation.z=-1.55+open*(1.37-.087*i)
}
