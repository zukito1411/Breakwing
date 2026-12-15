import {
  Color, DynamicDrawUsage, InstancedMesh, MeshStandardMaterial, Object3D, Vector3,
} from 'three'
import { BOSS_VOLUME, createProjectileVolumes } from './bossProjectileVolume'
import type { Shot } from './types'
import { Plating } from './chasePlating'

/** A small finned hull with a recessed nozzle, nose cap and tracking bands.
 * Local +Y is forward. The same mesh follows a curved shot in any camera. */
function missile() {
  const hull=new Plating()
  hull.plate(0,.01,0,.23,.78,.23,0xe8eaee,.045)
  hull.plate(0,.35,0,.19,.21,.19,0xff7935,.04)
  hull.plate(0,.48,0,.095,.12,.095,0x414753,.019)
  hull.plate(0,-.23,0,.25,.08,.25,0xb33a14,.02)
  hull.plate(0,-.39,0,.19,.14,.19,0x363745,.03)
  hull.plate(0,-.46,0,.14,.045,.14,0xffbc47,.01)
  for(const side of [-1,1]) {
    hull.plate(side*.17,-.28,0,.19,.25,.042,0x8490a4,.009,side*.46)
    hull.plate(0,-.29,side*.15,.046,.19,.15,0x8998a9,.009)
  }
  return hull.geometry()
}

const forward=new Vector3(0,1,0)
export class FlightOrdnance {
  private readonly pose=new Object3D()
  private readonly axis=new Vector3()
  private readonly tint=new Color()
  readonly missiles=new InstancedMesh(missile(),new MeshStandardMaterial({
    vertexColors:true,metalness:.38,roughness:.48,emissive:0x262325,
  }),192)
  private readonly volumes=createProjectileVolumes()
  readonly orbs=this.volumes.mesh
  constructor() {
    this.orbs.setColorAt(0,this.tint)
    this.orbs.instanceColor!.setUsage(DynamicDrawUsage)
    for (const batch of [this.missiles,this.orbs]) {
      batch.frustumCulled=false
      batch.instanceMatrix.setUsage(DynamicDrawUsage)
      batch.renderOrder=3
    }
  }
  begin(seconds:number) {
    this.missiles.count=this.orbs.count=0
    this.orbs.material.uniforms.seconds.value=seconds
  }
  organic(shot:Shot,x:number,y:number,z:number,dx:number,dy:number,dz:number,scale:number) {
    const {orbs,axis,pose}=this
    if (orbs.count>=orbs.instanceMatrix.count) return false
    const type=BOSS_VOLUME[shot.kind as keyof typeof BOSS_VOLUME]
    const life=Math.min(1,Math.max(0,(shot.life ?? 1)/Math.max(.01,shot.maxLife ?? 1)))
    const bubble=type===BOSS_VOLUME.squidBubble, cloud=type===BOSS_VOLUME.poisonCloud
    const spine=type===BOSS_VOLUME.squidSpine || type===BOSS_VOLUME.snakeFang
    const ink=type===BOSS_VOLUME.squidInk
    const radius=scale/390*(bubble ? Math.max(9,24-(shot.splitLevel ?? 0)*5,shot.radius*5.2)
      : cloud ? Math.max(18,shot.radius*7.8)*(1.2-.34*life)
      : spine ? 4.7 : Math.max(8,shot.radius*4.8))
    pose.position.set(x,y,z)
    axis.set(dx,dy,dz)
    if (axis.lengthSq()<1e-6) axis.copy(forward)
    pose.quaternion.setFromUnitVectors(forward,axis.normalize())
    pose.scale.set(radius,radius*(spine ? 3.2 : ink ? 1.8 : 1),radius)
    pose.updateMatrix()
    orbs.setMatrixAt(orbs.count,pose.matrix)
    this.volumes.profile.setXYZ(orbs.count,type,shot.id%64,cloud ? Math.sin(life*Math.PI) : 1)
    orbs.setColorAt(orbs.count++,this.tint.setRGB(1,1,1))
    return true
  }
  rocket(x:number,y:number,z:number,dx:number,dy:number,dz:number,length:number) {
    const {missiles,pose,axis}=this
    if (missiles.count>=missiles.instanceMatrix.count) return false
    pose.position.set(x,y,z)
    axis.set(dx,dy,dz)
    if (axis.lengthSq()<1e-6) axis.copy(forward)
    pose.quaternion.setFromUnitVectors(forward,axis.normalize())
    pose.scale.setScalar(length)
    pose.updateMatrix()
    missiles.setMatrixAt(missiles.count++,pose.matrix)
    return true
  }
  orb(x:number,y:number,z:number,r:number,red:number,green:number,blue:number) {
    const {orbs,pose}=this
    if (orbs.count>=orbs.instanceMatrix.count) return false
    pose.matrix.makeScale(r,r,r).setPosition(x,y,z)
    orbs.setMatrixAt(orbs.count,pose.matrix)
    this.volumes.profile.setXYZ(orbs.count,0,0,1)
    orbs.setColorAt(orbs.count++,this.tint.setRGB(red,green,blue))
    return true
  }
  present() {
    const {profile}=this.volumes
    if (this.orbs.count) {
      profile.clearUpdateRanges()
      profile.addUpdateRange(0,this.orbs.count*profile.itemSize)
      profile.needsUpdate=true
    }
    for(const batch of [this.missiles,this.orbs]) {
      batch.visible=batch.count>0
      if (!batch.visible) continue
      for (const a of [batch.instanceMatrix,batch.instanceColor]) if (a) {
        a.clearUpdateRanges()
        a.addUpdateRange(0,batch.count*a.itemSize)
        a.needsUpdate=true
      }
    }
  }
  dispose() {
    for (const batch of [this.missiles,this.orbs]) {
      batch.dispose()
      batch.material.dispose()
      batch.geometry.dispose()
    }
  }
}
