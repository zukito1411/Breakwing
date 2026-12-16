import {
  BufferGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  InstancedMesh, MeshBasicMaterial, Object3D, Vector3,
} from 'three'
import type { MechRig } from './mechHullRig'

// A curled, split vane with a raised quill. Both faces share the same
// vertices and stay legible as the feather rolls through the light.
function feather() {
  const vertices:number[]=[], colors:number[]=[], indices:number[]=[]
  for(const [y,x,left,right] of [
    [-.53,-.15,.01,.01],[-.34,-.04,.014,.014],[-.26,0,.085,.074],
    [-.12,.04,.107,.106],[-.09,.047,.043,.11],[-.08,.05,.107,.11],
    [.07,.069,.103,.116],[.16,.067,.09,.034],[.17,.065,.09,.099],
    [.32,.04,.067,.078],[.52,-.065,.002,.002],
  ]) {
    const i=vertices.length/3, z=y*y*.54
    vertices.push(x-left,y,z,x,y,z+.036,x+right,y,z)
    colors.push(.45,.68,1, 1,1,1, .85,.93,1)
    if(i)indices.push(i-3,i-2,i,i,i-2,i+1, i-2,i-1,i+1,i+1,i-1,i+2)
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  return geometry
}

// Shared across pilots. Detach in world space on the downstroke, then
// drive flutter and fall from combat time so pausing freezes the trail.
const capacity=24
export class WingFeathers {
  readonly mesh=new InstancedMesh(feather(),new MeshBasicMaterial({
    vertexColors:true,side:DoubleSide,transparent:true,opacity:.91,depthWrite:false,toneMapped:false,
  }),capacity)
  private readonly flakes=Array.from({length:capacity},()=>({
    born:-Infinity, origin:new Vector3(), scale:0, side:1, seed:0,
  }))
  private readonly transform=new Object3D()
  private next=0

  constructor(){
    this.mesh.count=0
    this.mesh.material.forceSinglePass=true
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=4
  }

  shed(rig:MechRig,now:number) {
    const age=now-rig.flapStart
    if(rig.shedFeathers || age<115 || age>390 || !rig.airborne)return
    rig.shedFeathers=true
    for(const {fan,side} of rig.sides) {
      if(!fan)continue
      const m=fan.matrixWorld, e=m.elements
      const scale=Math.hypot(e[0],e[1],e[2])
      for(let i=0;i<4;i++){
        const f=this.flakes[this.next]
        this.next=(this.next+1)%capacity
        f.origin.set(-20+i*20,-45-i*27,8).applyMatrix4(m)
        f.born=now
        f.scale=scale
        f.side=side
        f.seed=i*2.4+side+now*.013
      }
    }
  }

  present(now:number,active:boolean) {
    const mesh=this.mesh, pose=this.transform
    mesh.count=0
    for(const f of this.flakes){
      if(f.born===-Infinity)continue
      const k=f.seed, t=(now-f.born)/(980+170*Math.sin(k))
      if(!active || t<0 || t>=1){f.born=-Infinity; continue}
      const wave=Math.sin(k+8*t)
      pose.position.copy(f.origin)
      pose.position.x+=f.side*f.scale*(t*(6+63*Math.cos(k))+15*(wave-Math.sin(k)))
      pose.position.y-=f.scale*(t*(179+49*Math.sin(k)+68*t))
      pose.position.z+=f.scale*28*t
      pose.rotation.set(.48*wave,1.01*Math.sin(k+5*t),f.side*(.5+1.6*t+.67*wave),'ZXY')
      pose.scale.setScalar(f.scale*(33+7*Math.sin(k))*Math.min(1,t*13,(1-t)*3))
      pose.updateMatrix()
      mesh.setMatrixAt(mesh.count++,pose.matrix)
    }
    mesh.visible=mesh.count>0
    if(mesh.visible)mesh.instanceMatrix.needsUpdate=true
  }

  dispose(){
    this.mesh.removeFromParent()
    this.mesh.dispose()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
