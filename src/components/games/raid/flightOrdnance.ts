import {
  BufferGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute,
  InstancedMesh, MeshStandardMaterial, Object3D, OctahedronGeometry, Vector3,
} from 'three'
import { BOSS_VOLUME, createProjectileVolumes } from './bossProjectileVolume'
import type { Shot } from './types'

// Both profiles follow player-missiles-v1, including the rear face seen in
// chase. Equal topology lets the vertex shader select a shell per instance.
function missileShell(seeker: boolean) {
  const steel=seeker ? 0xd5deed : 0x4d4750, inset=0x151923
  const lip=seeker ? 0x8396ad : 0x736969
  const stripe=seeker ? 0x00e6ff : 0xffac19
  const ceramic=seeker ? 0x008ed6 : 0xbe1223
  const positions:number[]=[], colors:number[]=[], indices:number[]=[]
  const paint=new Color()
  function vertex(x:number,y:number,z:number) {
    positions.push(x,y,z)
    colors.push(paint.r,paint.g,paint.b)
  }
  // Independent rings retain hard shoulders and smooth radial normals.
  const rings:[number,number,number][]=[
    [-.455,0,seeker?0x8bfaff:0xffe684],[-.455,.048,inset],[-.49,.064,lip],
    [-.49,.078,inset],[-.438,.079,stripe],[-.426,.078,inset],[-.40,.072,steel],
    [-.362,.092,lip],[-.35,.096,steel],[-.184,.096,inset],[-.176,.102,lip],
    [-.15,.102,inset],[-.14,.095,steel],[.108,.095,inset],[.116,.102,lip],
    [.141,.102,inset],[.151,.095,steel],[seeker?.326:.268,.095,stripe],
    [.337,.095,inset],[.346,.093,steel],[.414,.072,lip],[.424,.066,steel],[.523,0,inset],
  ]
  const radius=seeker?.83:1.24
  for(let i=0;i<rings.length-1;i++) {
    paint.setHex(rings[i][2])
    for(let j=0;j<=12;j++) {
      const a=j*Math.PI/6, start=positions.length/3
      for(let k=i;k<=i+1;k++){
        const [y,r]=rings[k]
        vertex(r*radius*Math.cos(a),y,r*radius*Math.sin(a))
      }
      if(j<12)indices.push(start,start+1,start+2,start+2,start+1,start+3)
    }
  }
  // Swept, tapered fins, inset vanes and longitudinal service channels.
  function panel(a:number,points:number[][],thickness:number,color:number) {
    const base=positions.length/3,c=Math.cos(a),s=Math.sin(a)
    paint.setHex(color)
    for(const t of [-thickness,thickness])for(const [r,y] of points) vertex(c*r-s*t,y,s*r+c*t)
    indices.push(base,base+2,base+1,base,base+3,base+2,base+4,base+5,base+6,base+4,base+6,base+7)
    for(let j=0;j<4;j++) {
      const p=base+j,q=base+(j+1)%4
      indices.push(p,q,q+4,p,q+4,p+4)
    }
  }
  const tip=seeker?.164:.205
  for(let j=0;j<4;j++){
    const a=j*Math.PI/2
    panel(a,[[.061,-.371],[tip,-.444],[tip,-.31],[.066,seeker?-.207:-.141]],.013,ceramic)
    panel(a,[[.069,-.36],[tip-.012,-.411],[tip-.012,-.327],[.069,-.235]],.015,seeker?0x28c9ff:0x851020)
    const r=.095*radius
    panel(a,[[r-.01,.163],[r+.007,.163],[r+(seeker?.045:.009),.247],[r-.01,seeker?.308:.25]],.012,inset)
    panel(a,[[r-.012,-.112],[r+.003,-.085],[r+.003,.071],[r-.012,.093]],.016,inset)
    panel(a,[[r,-.075],[r+.004,-.056],[r+.004,.04],[r,.057]],.009,seeker?stripe:lip)
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function missiles() {
  const geometry=missileShell(false), seeker=missileShell(true)
  const selection=new InstancedBufferAttribute(new Uint8Array(192),1).setUsage(DynamicDrawUsage)
  geometry.setAttribute('seeker',selection)
  for(const name of ['position','normal','color'])geometry.setAttribute('alt_'+name,seeker.getAttribute(name))
  const material=new MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.39})
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 alt_position, alt_normal, alt_color; attribute float seeker;\n'+shader.vertexShader
    shader.vertexShader=shader.vertexShader
      .replace('#include <begin_vertex>','vec3 transformed = mix(position,alt_position,seeker);')
      .replace('#include <beginnormal_vertex>','vec3 objectNormal = mix(normal,alt_normal,seeker);')
      .replace('#include <color_vertex>','#include <color_vertex>\nvColor.rgb = mix(color.rgb,alt_color,seeker);')
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      'totalEmissiveRadiance += vColor.rgb*(.24 + .55*step(.68,vColor.g)*step(.22,abs(vColor.r-vColor.b)));')
  }
  return new InstancedMesh(geometry,material,selection.count)
}
const forward=new Vector3(0,1,0)
export class FlightOrdnance {
  private readonly pose=new Object3D()
  private readonly axis=new Vector3()
  private readonly tint=new Color()
  readonly missiles=missiles()
  readonly darts=new InstancedMesh(new OctahedronGeometry(1),
    new MeshStandardMaterial({color:0xd5e4fa,emissive:0x424753,metalness:.54,roughness:.32}),96)
  private readonly selection=this.missiles.geometry.getAttribute('seeker') as InstancedBufferAttribute
  private readonly volumes=createProjectileVolumes()
  readonly orbs=this.volumes.mesh
  constructor() {
    this.orbs.setColorAt(0,this.tint)
    this.orbs.instanceColor!.setUsage(DynamicDrawUsage)
    for (const batch of [this.missiles,this.orbs,this.darts]) {
      batch.frustumCulled=false
      batch.instanceMatrix.setUsage(DynamicDrawUsage)
      batch.renderOrder=3
    }
  }
  begin(seconds:number) {
    this.darts.count=this.missiles.count=this.orbs.count=0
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
  dart(x:number,y:number,z:number,dx:number,dy:number,dz:number,length:number,id:number) {
    const {darts,pose,axis}=this
    if(darts.count>=darts.instanceMatrix.count)return false
    axis.set(dx,dy,dz)
    if(axis.lengthSq()<1e-6)axis.copy(forward)
    pose.position.set(x,y,z)
    pose.quaternion.setFromUnitVectors(forward,axis.normalize())
    pose.rotateY(id*2.4)
    pose.scale.set(length*.18,length*.52,length*.078)
    pose.updateMatrix()
    darts.setMatrixAt(darts.count++,pose.matrix)
    return true
  }
  rocket(seeker:boolean,x:number,y:number,z:number,dx:number,dy:number,dz:number,length:number) {
    const {missiles,pose,axis}=this
    if (missiles.count>=missiles.instanceMatrix.count) return false
    pose.position.set(x,y,z)
    axis.set(dx,dy,dz)
    if (axis.lengthSq()<1e-6) axis.copy(forward)
    pose.quaternion.setFromUnitVectors(forward,axis.normalize())
    pose.scale.setScalar(length)
    pose.updateMatrix()
    this.selection.setX(missiles.count,seeker?1:0)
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
    if(this.missiles.count) {
      this.selection.clearUpdateRanges()
      this.selection.addUpdateRange(0,this.missiles.count)
      this.selection.needsUpdate=true
    }
    if (this.orbs.count) {
      profile.clearUpdateRanges()
      profile.addUpdateRange(0,this.orbs.count*profile.itemSize)
      profile.needsUpdate=true
    }
    for(const batch of [this.missiles,this.orbs,this.darts]) {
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
    for (const batch of [this.missiles,this.orbs,this.darts]) {
      batch.dispose()
      batch.material.dispose()
      batch.geometry.dispose()
    }
  }
}
