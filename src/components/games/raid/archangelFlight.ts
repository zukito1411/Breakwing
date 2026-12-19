import { Euler, Group, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { CARRIER_DEPARTURE_START, CARRIER_IGNITION_START } from './carrierLaunch'
import { CARRIER_RECOVERY_SECONDS } from './carrierRecovery'
import { buildArchangel, TRACK_ANGLE, TRACK_X, trackZ } from './archangelHull'
import { launchReach } from './mechStance'

const ease=(t:number)=>{
  const u=Math.max(0,Math.min(1,t))
  return u*u*(3-2*u)
}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const rad=Math.PI/180
// Percent of the playfield from centre when each pilot takes control.
export const ARCHANGEL_LANE_OFFSET=14
export function archangelLane(paired:boolean,guest:boolean) {
  return paired && !guest ? -1 : 1
}
const SUIT_FRAME=29
const dock=49
const bow=181

/** The same simulation clocks drive the camera, locks, sleds and pilot rig.
 * Recovery counts down to the exact pose used by the next briefing. */
export function archangelCue(launchAge:number,remaining:number,paired:boolean,reduced:boolean) {
  const returning=remaining>0
  const t=returning ? CARRIER_RECOVERY_SECONDS-remaining : launchAge
  const run=t-CARRIER_DEPARTURE_START
  const progress=Math.max(0,Math.min(1,run/1.86))
  const travel=returning ? 1-ease((t-3.65)/1.25) : ease(progress*progress)
  const contact=returning ? ease((t-3.04)/.72) : 1-ease((run-1.35)/.58)
  const follow=returning ? ease((t-1.42)/2.25) : 1-ease((run-1.64)/1.53)
  const close=returning ? ease((t-1.56)/2.2)*ease(remaining/1.55) : ease((t-1.42)/3.42)
  const clear=returning ? 1-ease(t/1.48) : ease((run-1.72)/1.62)
  const release=returning ? ease((remaining-.28)/.88) : ease((t-CARRIER_IGNITION_START-.72)/.82)
  // Load the legs during ignition, then drive through the bow. On the
  // way home the suspension takes the landing before the locks close.
  const brace=returning ? ease((t-3.04)/.8)*(1-ease((t-3.84)/1.31)) : ease((t-3.55)/1.94)
  const drive=returning ? 1-ease((t-2.76)/.9) : ease((run-.68)/1.1)
  const held=Number(returning || run<0)
  return {
    paired,returning,reduced,brace:reduced ? 0 : brace,drive:reduced ? 0 : drive,
    track:reduced ? dock : mix(dock,bow,travel),
    contact:reduced ? held : contact,
    follow:reduced ? held : follow,
    close:reduced ? 0 : close,
    clear:reduced ? 1-held : clear,
    release:reduced ? 0 : release,
  }
}
export type ArchangelCue=ReturnType<typeof archangelCue>

// The ship and both riders share this rigid transform. All coordinates stay
// in deck metres until the final camera placement, even in rotated landscape.
export class ArchangelFlight {
  readonly model=buildArchangel()
  readonly root=this.model.root
  private readonly departure=new Vector3()
  private readonly eye=new Vector3()
  private readonly point=new Vector3()
  private readonly rotation=new Quaternion()
  private readonly euler=new Euler()
  private readonly pilotFacing=new Quaternion().setFromEuler(new Euler(Math.PI/2+TRACK_ANGLE,0,0))
  private cue?:ArchangelCue
  get pilotCue(){return this.root.visible ? this.cue : undefined}
  get attached(){return this.cue?.follow ?? 0}

  update(cue:ArchangelCue|undefined,camera:PerspectiveCamera,w:number,h:number,side:boolean,chase:boolean) {
    this.cue=cue
    this.root.visible=!!cue && cue.clear<1
    if(!cue || !this.root.visible)return
    const {close,clear,paired,track,release,returning}=cue
    const width=side?h:w,height=side?w:h
    const wide=side || chase || width>height
    const roll=side?Math.PI/2:0
    const railHeading=paired ? -13 : side ? mix(-148,-84,(track-dock)/(bow-dock)) : chase ? -21 : -28
    const heading=mix(wide?-112:-158,railHeading,close)
    const pitch=mix(wide?-58:-37,paired?-48:side?-72:chase?-61:-47,close)
    const root=this.root
    root.quaternion.setFromEuler(this.euler.set(pitch*rad,0,heading*rad,'XYZ'))
    if(side)root.quaternion.premultiply(this.rotation.setFromEuler(this.euler.set(0,0,roll)))
    const full=wide ? Math.min(width/506,height/287) : Math.min(width/342,height/490)
    const near=paired ? Math.min(width/170,height/104) : Math.min(width/77,height/57)
    const scale=full*Math.pow(near/full,close)
    root.scale.setScalar(scale)

    // Focus on the moving launch shoe. After release the camera keeps pace
    // with the suit while the rails fall away beneath it.
    const lane=paired ? 0 : TRACK_X
    this.point.set(lane*close, mix(-3,track,close), mix(3,trackZ(track)+12,close))
      .applyQuaternion(root.quaternion).multiplyScalar(scale)
    const pan=returning ? -clear : clear
    this.departure.set(0,returning ? 0 : -(side?width*1.85:height*1.95)*clear,0)
    const x=width*mix(wide ? .51 : .495,side && !paired ? .39 : .5,close)-(side?width*1.85*pan:0)
    const y=height*mix(wide ? .538 : .49,.51,close)+(side?0:height*1.95*pan)
    root.position.set(side?y:x,side?x:h-y,0).sub(this.point)
    // Retract both gun pairs along their bores before lowering the mounts
    // into their wells. Leave the view from behind either catapult clear.
    const retract=ease(close/.24)
    const lower=ease((close-.12)/.25)
    for(const {s,sled,locks,signals,guides,guns} of this.model.rails){
      const active=s===1 || paired
      const at=active ? track : dock
      sled.position.set(s*TRACK_X,at,trackZ(at)+.5)
      sled.rotation.x=TRACK_ANGLE
      const signal=active ? release>.55 ? 0x53ffcf : 0xffab28 : 0x5489b5
      signals.material.color.setHex(signal)
      // The guide lights fill from the gate to the bow at ignition, then
      // extinguish from the bow on recovery. Seek and pause use the same cue.
      guides.illuminate(active ? release : 0,signal)
      guns.stow(retract,lower)
      for(const [i,lock] of locks.entries()){
        lock.position.x=(i?1:-1)*(6.45+4.35*(active?release:0))
        lock.position.z=active ? -release*2.44 : 0
      }
    }
    // Ease back to the gameplay lens before the first live frame.
    const focal=camera.position.z
    const target=Math.max(focal,Math.max(width,height)*1.56)
    camera.position.z=mix(target,focal,clear)
    // Keep enough depth precision to resolve the runway lights at phone
    // and desktop resolutions when the long lens takes over.
    camera.near=Math.max(1,camera.position.z*.016)
    this.eye.copy(camera.position)
    camera.fov=2*Math.atan(h*.5/camera.position.z)/rad
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }

  seat(group:Group,mech:boolean,side:-1|1) {
    const cue=this.cue
    if(!cue || !this.root.visible)return
    const s=cue.paired ? side : 1
    const {follow,contact,track}=cue
    // Fly in above the prow. Move along the eye ray and compensate scale
    // so that the player never disappears behind the approaching hull.
    if(cue.returning){
      const lead=.32*(1-follow)*(1-cue.clear)
      group.position.lerp(this.eye,lead)
      group.scale.multiplyScalar(1-lead)
    }
    const size=mech?SUIT_FRAME:25
    const height=mech ? launchReach*size/288 : 4
    const lift=height+1.8+(1-contact)*(cue.returning ? 12+24*(1-follow) : 11)
    this.point.set(s*TRACK_X,track-Math.sin(TRACK_ANGLE)*lift,trackZ(track)+Math.cos(TRACK_ANGLE)*lift)
      .applyQuaternion(this.root.quaternion).multiplyScalar(this.root.scale.x).add(this.root.position).sub(this.departure)
    group.position.lerp(this.point,follow)
    this.rotation.copy(this.root.quaternion)
    if(mech)this.rotation.multiply(this.pilotFacing)
    group.quaternion.slerp(this.rotation,follow)
    group.scale.multiplyScalar(mix(1,size*this.root.scale.x/(group.scale.x*288),follow))
  }
  dispose(){this.model.dispose()}
}
