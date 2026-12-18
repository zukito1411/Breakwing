import type { Euler } from 'three'

// Keep the chin at 84 and the standing ankle at -94 as the belt and hip
// move up. The leg lengths also drive the planted and kicking poses.
export const godFrame = { belt:38, neck:46, hip:22, thighLength:52, shinLength:64 } as const
export const tallFrame = { belt:42, neck:45, hip:34, thighLength:58, shinLength:70 } as const

// The crouch is measured from the hip pivot to the underside of the boots.
// Keeping the joint angles here lets the dock use the same reach as the rig.
export const stance = { drop:19, thigh:1.10, knee:1.95, spread:.65, sole:18.8 } as const
// Both leg sets put the sole the same distance below the neutral origin.
// On the Archangel the suspension compresses at the hips, not at the rail.
export const launchReach = godFrame.thighLength + godFrame.shinLength - godFrame.hip + stance.sole
const reach = 48*Math.cos(stance.thigh)+55*Math.cos(stance.thigh-stance.knee)
export const plantedHalfSpan = (14+Math.sin(stance.spread)*reach)/288
export function plantedReach(size:number, pitch=0) {
  return size/288 * (stance.drop*Math.cos(pitch)-13 + Math.cos(stance.spread)*reach + stance.sole)
}

// The camera is rotated clockwise in side view. Cancel that roll, turn
// toward the bay opening and let the skeleton supply the forward lean.
export const busterYaw = 2.35
export function orientSideMech(rotation:Euler, angle:number, dock:number, brace=0) {
  const yaw = 1.94+.18*dock
  rotation.set(0,-yaw-(busterYaw-yaw)*brace,angle+Math.PI/2,'ZYX')
}

export function bootJetPower(lift:number) {
  return lift > 0 ? .30 + lift*1.27 : .30 + lift*.24
}
export function bootJetGain(lift:number) {
  return lift > 0 ? .80 + lift*.20 : .80 + lift*.53
}
