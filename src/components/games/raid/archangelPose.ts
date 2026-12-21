import type { ArchangelCue } from './archangelFlight'
import type { MechRig } from './mechHullRig'
import { godFrame, tallFrame, launchReach, stance } from './mechStance'

const mix = (a:number,b:number,t:number) => a+(b-a)*t

/** Keep both boots fixed on the moving carriage. The two leg lengths need
 * different joint angles to reach the same pads, even though both suits
 * have the same standing height. Each hip is in a mirrored local frame. */
export function poseArchangelPilot(rig:MechRig,key:string,cue:ArchangelCue) {
  const {follow,brace,drive,contact}=cue
  const airborne=1-contact
  const frame=rig.hatch ? godFrame : tallFrame
  const {thighLength:upper,shinLength:lower,hip,belt}=frame
  // Both leg sets flex about 40° at rest and 50° at full ignition.
  const drop=10.5+4.5*brace*(1-drive)
  const down=hip+launchReach-stance.sole-drop
  const outward=39-14
  const stagger=12
  const toe=.24
  const distance2=down*down+outward*outward+stagger*stagger
  const flex=Math.acos((distance2-upper*upper-lower*lower)/(2*upper*lower))
  const pitch=Math.atan2(lower*Math.sin(flex),upper+lower*Math.cos(flex))
  const lean=.04+.12*brace+.095*drive
  const tilt=.48*airborne
  const twist=.09+.09*brace-.23*drive
  const {chest,head,waist}=rig
  // The torso inclines over the belt during ignition. Transfer the lean to
  // the whole body after the locks release, keeping the visor down the rail.
  rig.frame.position.y=mix(rig.frame.position.y,-drop*contact,follow)
  rig.frame.rotation.x=mix(rig.frame.rotation.x,-tilt,follow)
  chest.position.y=mix(chest.position.y,belt,follow)
  waist.position.y=mix(waist.position.y,rig.hatch || key==='spiegel' ? hip : belt,follow)
  chest.rotation.x=mix(chest.rotation.x,-lean,follow)
  chest.rotation.y=mix(chest.rotation.y,twist,follow)
  head.rotation.x=mix(head.rotation.x,lean-.065+.77*tilt,follow)
  head.rotation.y=mix(head.rotation.y,-twist*.94,follow)
  rig.engines.rotation.x=mix(rig.engines.rotation.x,-.67-.57*brace+.48*airborne,follow)

  for(const p of rig.sides){
    const {thigh,knee,boot,arm,elbow,hand,shoulder}=p
    const lead=p.side<0
    // Solve in the toe's heading so each knee bends outward over its own
    // boot. The ankle then only has to undo pitch and roll.
    const forward=lead ? stagger : -stagger
    const across=Math.cos(toe)*outward-Math.sin(toe)*forward
    const along=Math.sin(toe)*outward+Math.cos(toe)*forward
    const spread=Math.atan2(across,down)
    const step=Math.atan2(along,Math.hypot(down,across))
    const lift=lead ? .51 : -.16
    const bend=lead ? .66 : .21
    const roll=mix(spread,lead ? .19 : .13,airborne)
    thigh.position.x=mix(thigh.position.x,14,follow)
    thigh.position.y=mix(thigh.position.y,hip,follow)
    thigh.rotation.set(mix(thigh.rotation.x,mix(pitch+step,lift,airborne),follow),
      mix(thigh.rotation.y,-toe*contact,follow),mix(thigh.rotation.z,roll,follow),'YZX')
    knee.rotation.x=mix(knee.rotation.x,-mix(flex,bend,airborne),follow)
    boot.rotation.set(mix(boot.rotation.x,mix(flex-pitch-step,lead ? -.33 : -.57,airborne),follow),
      mix(boot.rotation.y,-.15*airborne,follow),mix(boot.rotation.z,-roll,follow),'XZY')

    // Lowered fists at rest, elbows back under acceleration. Armed hands
    // keep the long barrels clear of the rail and level them at release.
    const armed=!!p.rail || !!rig.reborns
    const swing=lead ? -.39 : .26
    const armPitch=armed ? .13+.21*brace+.19*drive : -.14-.15*brace+swing*drive
    const elbowPitch=armed ? .68+.28*brace+.56*drive : .35+.38*brace+(lead ? -.41 : .45)*drive
    shoulder.rotation.z=mix(shoulder.rotation.z,.06+.07*drive,follow)
    arm.rotation.set(mix(arm.rotation.x,armPitch,follow),mix(arm.rotation.y,armed ? -.04 : .06,follow),
      mix(arm.rotation.z,.29+.095*brace,follow),'YXZ')
    elbow.rotation.set(mix(elbow.rotation.x,elbowPitch,follow),elbow.rotation.y*(1-follow),
      mix(elbow.rotation.z,armed ? -.09 : -.15,follow))
    hand.rotation.x=mix(hand.rotation.x,armed ? .085 : -.085,follow)
    if(p.fan && p.mantle){
      // Lift Wing's feather tips off the launch shoe, then open the fan.
      p.fan.rotation.z=mix(p.fan.rotation.z,.05+.13*brace+.4*drive,follow)
      p.mantle.rotation.z=mix(p.mantle.rotation.z,.35+.18*drive,follow)
    }
  }
}
