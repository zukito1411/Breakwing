import { Color, Euler, Matrix4, Quaternion, Vector3, type DirectionalLight, type HemisphereLight,
  type Object3D, type PerspectiveCamera } from 'three'
import { BurstCharge } from './burstCharge'
import { burstFocus, burstSeconds, ease, type BurstIntro } from './burstIntro'
import { podLength } from './freedomArmor'
import { syncMechJoints, type MechRig } from './mechHullRig'
import type { LiveHullDraw } from './liveHullBridge'
import { createEpyonState } from './epyon'

const shaft=new Vector3(0,1,0), rollAxis=new Vector3(0,0,1), zero=new Vector3()
const spread=[57,169,179,125], elevation=[135,89,0,-55], depth=[-52,-39,-47,-43]
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

// Work in the pilot's articulated frame. World coordinates, including the
// range of the pilot and the off-axis chase lens, belong to the live stage.
export class BurstCamera {
  readonly charge=new BurstCharge()
  private eye=new Vector3()
  private rotation=new Quaternion()
  private projection=new Matrix4()
  private keyPos=new Vector3()
  private fillPos=new Vector3()
  private keyColorScratch=new Color()
  private keyColor=new Color()
  private fillColor=new Color()
  private keyPower=0
  private fillPower=0
  private skyPower=0
  private focus=new Vector3()
  private dir=new Vector3()
  private up=new Vector3()
  private matrix=new Matrix4()
  private angle=new Euler()
  private turn=new Quaternion()
  private roll=new Quaternion()

  prepare(draw:LiveHullDraw,intro:BurstIntro){
    const t=intro.age/burstSeconds[intro.model]
    if(intro.model==='reborns'){
      draw.rebornsWindup=t
    }else if(intro.model==='ooRaiser'){
      draw.raiserWindup=t
      draw.duel=undefined
    }else if(intro.model==='infiniteJustice'){
      draw.justiceWindup=t
      draw.duel=undefined
    }else if(intro.model==='wingGundam'){
      draw.wingBrace=ease(0,.54,t)
      draw.wingDrive=t>.3
    }else if(intro.model==='epyon'){
      const state=draw.epyon??createEpyonState()
      draw.swordWindup=burstFocus(t)
      draw.epyon={...state,move:-1,fold:state.fold*(1-ease(0,.28,t)),
        excaliburCharge:Math.max(state.excaliburCharge??0,ease(.01,.72,t))}
    }else if(intro.model==='godGundam'){
      draw.burning=Math.max(draw.burning??0,ease(.16,.61,t))
    }
  }

  private bend(joint:Object3D,x:number,y:number,z:number,weight:number){
    this.turn.setFromEuler(this.angle.set(x,y,z,joint.rotation.order))
    joint.quaternion.slerp(this.turn,weight)
  }

  pose(rig:MechRig,intro:BurstIntro){
    const {model}=intro, t=intro.age/burstSeconds[model]
    const focus=burstFocus(t), draw=ease(.015,.39,t), snap=ease(.37,.62,t)
    if(model==='reborns' || model==='ooRaiser' || model==='epyon' || model==='infiniteJustice')return // Each suit's own rig handles its blade pose.
    if(model==='strikeFreedom'){
      this.bend(rig.hipRails!,1.59,0,0,focus)
      this.bend(rig.head,-.09,.18*(1-snap),0,focus)
      for(const p of rig.sides){
        this.bend(p.arm,1.45+.11*snap,0,1.30-.11*snap,focus)
        this.bend(p.elbow,.11,0,-.92+.09*snap,focus)
        this.bend(p.hand,.04,0,-.18,focus)
      }
      // Launch the actual eight pods from their latches into a tight
      // escort arc. Fan out to their combat locks on the return stroke.
      rig.frame.updateWorldMatrix(true,true)
      const station=ease(.8,1,t)
      for(const p of rig.sides)for(const [i,b] of p.binders!.entries()){
        const u=b.separation
        if(!u)continue
        this.matrix.copy(b.rail.matrixWorld).invert().multiply(rig.frame.matrixWorld)
        this.dir.set(p.side*.16,.21-.13*i,-1).transformDirection(this.matrix)
        this.turn.setFromUnitVectors(shaft,this.dir)
        this.turn.slerp(b.pod.quaternion,station)
        this.focus.set(p.side*(spread[i]+9*(1-snap)),elevation[i],depth[i]-17*snap)
          .applyMatrix4(this.matrix).addScaledVector(this.dir,-podLength*.53)
        this.up.set(0,52,0).lerp(this.focus,u).lerp(b.pod.position,station)
        b.pod.position.copy(this.up)
        b.pod.quaternion.identity().slerp(this.turn,u)
        b.pod.scale.setScalar(mix(1-.47*u,b.pod.scale.x,station))
      }
    }else if(model==='wingGundam'){
      // Track the two muzzles from wide guard into the joined buster.
      this.bend(rig.chest,.14,.18*(1-snap),0,focus)
      this.bend(rig.head,-.16,-.11*(1-snap),0,focus)
      for(const p of rig.sides){
        this.bend(p.arm,1.05+.13*snap,0,.56*(1-snap),focus)
        this.bend(p.elbow,.54-.13*snap,0,-.65*snap,focus)
        this.bend(p.hand,-.14,0,.65*snap,focus)
      }
    }else{
      // God draws a fist to the hip and drives the opposite guard out.
      // Spiegel coils behind crossed blades, then springs off a raised knee.
      const ninja=model==='spiegel', lunge=ease(.72,.99,t)
      const twist=ninja?.44-.98*snap:-.46+.20*snap
      this.bend(rig.chest,(ninja?-.28:-.09)-.2*lunge,twist,.1*twist,draw)
      this.bend(rig.head,.12-.18*snap,-twist*.94,-.14*twist,draw)
      for(const p of rig.sides){
        const lead=p.side===1
        this.bend(p.shoulder,-.14,0,.13+.32*snap,draw)
        if(ninja){
          this.bend(p.arm,1.27+(lead?.13:-.34)-(lead?.53:1.71)*snap,.72-1.08*snap,.14+.81*snap,draw)
          this.bend(p.elbow,1.13-.73*snap,0,-.53+.42*snap,draw)
        }else{
          this.bend(p.arm,.27+(lead?.66:-.66)*snap,lead?.29:.38,.56-.23*snap,draw)
          this.bend(p.elbow,2.12-(lead?1.11:.45)*snap,.08,-.18,draw)
        }
        this.bend(p.hand,-.08,-.27,0,draw)
        const raised=lead===ninja
        this.bend(p.thigh,raised?.74+(ninja?.71:.13)*snap:-.19-.31*lunge,-.12,.43+.17*snap,draw)
        this.bend(p.knee,raised?-1.21-.57*snap:-.53,0,0,draw)
        this.bend(p.boot,-.32,-.23,0,draw)
      }
    }
    syncMechJoints(rig)
  }

  enter(camera:PerspectiveCamera,rig:MechRig,intro:BurstIntro,side:boolean,reduced:boolean,
    key:DirectionalLight,fill:DirectionalLight,sky:HemisphereLight){
    const {model}=intro, t=intro.age/burstSeconds[model], f=burstFocus(t)
    const frame=rig.frame.matrixWorld, scale=frame.getMaxScaleOnAxis()
    this.charge.update(rig,model,t,scale,side,reduced)
    this.eye.copy(camera.position)
    this.rotation.copy(camera.quaternion)
    this.projection.copy(camera.projectionMatrix)
    this.keyPos.copy(key.position)
    this.fillPos.copy(fill.position)
    this.keyColor.copy(key.color)
    this.fillColor.copy(fill.color)
    this.keyPower=key.intensity
    this.fillPower=fill.intensity
    this.skyPower=sky.intensity

    const justice=model==='infiniteJustice',raiser=model==='ooRaiser'
    const reborns=model==='reborns', freedom=reborns||model==='strikeFreedom', wing=model==='wingGundam', saber=model==='epyon'
    const reveal=raiser?ease(.245,.55,t)*(1-ease(.76,.97,t)):ease(.27,reborns?.56:.66,t), strike=ease(.68,.85,t)
    // Start just off the cheek, follow the saber coupling, then crane down
    // to frame the full staff as the knee lifts. Track the pilot in the live scene.
    const draw=ease(.27,.46,t), open=ease(.46,.66,t)
    const angle=reborns?.52-.58*reveal : raiser ? -.29+.24*reveal+.36*strike : justice ? -.44+.32*draw-.25*open+.21*strike : freedom ? -.91+.51*reveal : saber ? .87-.42*reveal : wing ? 1.09-.34*reveal : .84-.36*reveal
    const pitch=reborns?-.01-.055*reveal : raiser ? .04-.08*reveal : justice ? .06-.17*draw+.17*open+.015*strike : (saber ? -.22 : wing ? .28 : freedom ? .24 : .14)-reveal*.16+.1*strike
    const bank=reborns?.07-.055*reveal : raiser ? -.07+.07*reveal : justice ? -.11+.19*draw-.27*open+.02*strike : (model==='spiegel'?-.18:.105)*(1-1.5*reveal)
    const aspect=side?1/camera.aspect:camera.aspect
    const focal=this.projection.elements[side?0:5]
    const height=reborns?mix(146,311,reveal):raiser ? 158+478*reveal+162*strike : justice ? 76+91*draw+90*open : mix(126,freedom?234:saber?220:wing?187:188,reveal)-20*strike
    const width=reborns?mix(196,372,reveal):raiser ? 218+106*reveal+145*strike : justice ? 69+189*draw+88*open : mix(114,freedom?345:saber?226:wing?223:187,reveal)
    const range=scale*(Math.max(height,width/aspect)*focal*.5+(justice?24+32*draw:raiser?51:freedom?86:wing?69:27))
    if(reborns)this.focus.set(8-4*reveal,76-47*reveal,-24-9*reveal).applyMatrix4(frame)
    else if(raiser)this.focus.set(10+6*reveal,74+102*reveal-32*strike,-19).applyMatrix4(frame)
    else if(justice)this.focus.set(16*open,96-38*draw-51*open,-14-12*draw+29*open).applyMatrix4(frame)
    else this.focus.set(saber?33:0,mix(75,freedom?42:saber?71:wing?53:40,reveal),freedom?-32:wing?-66:-20).applyMatrix4(frame)
    this.dir.set(Math.sin(angle),pitch,-Math.cos(angle)).transformDirection(frame)
    this.up.set(0,1,0).transformDirection(frame)
    this.turn.setFromRotationMatrix(this.matrix.lookAt(this.dir,zero,this.up))
      .multiply(this.roll.setFromAxisAngle(rollAxis,(side?-Math.PI/2:0)+bank))
    // Interpolate the offset in camera space. A direct linear interpolation
    // of world positions would travel through the suit on the way around.
    const offset=camera.position.sub(this.focus).applyQuaternion(this.roll.copy(this.rotation).invert())
    const zoom=reduced ? .16*f : f
    // Ease the pilot toward center in projected coordinates. Without
    // the distance ratio the pilot can leave frame during a deep push-in.
    const ratio=Math.pow(range/Math.max(1,offset.z),zoom)
    offset.x*=ratio*(1-zoom)
    offset.y*=ratio*(1-zoom)
    offset.z*=ratio
    if(!reduced)camera.quaternion.slerp(this.turn,f)
    camera.position.applyQuaternion(camera.quaternion).add(this.focus)
    camera.projectionMatrix.elements[8]*=1-zoom
    camera.projectionMatrix.elements[9]*=1-zoom
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()

    key.position.lerp(this.dir.set(-.48,.89,-1).transformDirection(frame).multiplyScalar(1800).add(key.target.position),f)
    fill.position.lerp(this.dir.set(.94,.28,.71).transformDirection(frame).multiplyScalar(1800).add(fill.target.position),f)
    key.color.lerp(this.keyColorScratch.setHex(0xfff1df),f)
    fill.color.lerp(this.keyColorScratch.setHex(raiser?0xff3b67:justice?0xff86ca:saber?0x77ffba:model==='godGundam'?0xff9846:0x79c7ff),f)
    key.intensity=mix(this.keyPower,3.64,f)
    fill.intensity=mix(this.fillPower,2.96,f)
    sky.intensity=mix(this.skyPower,1.28,f)
    key.updateMatrixWorld()
    fill.updateMatrixWorld()
  }

  restore(camera:PerspectiveCamera,key:DirectionalLight,fill:DirectionalLight,sky:HemisphereLight){
    camera.position.copy(this.eye)
    camera.quaternion.copy(this.rotation)
    camera.projectionMatrix.copy(this.projection)
    camera.projectionMatrixInverse.copy(this.projection).invert()
    camera.updateMatrixWorld()
    key.position.copy(this.keyPos)
    fill.position.copy(this.fillPos)
    key.color.copy(this.keyColor)
    fill.color.copy(this.fillColor)
    key.intensity=this.keyPower
    fill.intensity=this.fillPower
    sky.intensity=this.skyPower
    key.updateMatrixWorld()
    fill.updateMatrixWorld()
  }
}
