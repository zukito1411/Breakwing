import { AdditiveBlending, BufferGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  Mesh, ShaderMaterial, Vector3 } from 'three'
import { DragoonWings } from './dragoonWings'
import { podLength, podPorts } from './freedomArmor'
import type { MechRig } from './mechHullRig'
import type { HullExhaust } from './hullExhaust'

// One dynamic ribbon batch for two full flights. Expand in camera space so
// a beam heading into the screen retains a bright, narrow core at its tip.
const count=16
export class DragoonBeams {
  private readonly start=new Float32BufferAttribute(new Float32Array(count*12),3).setUsage(DynamicDrawUsage)
  private readonly end=new Float32BufferAttribute(new Float32Array(count*12),3).setUsage(DynamicDrawUsage)
  private readonly pulse=new Float32BufferAttribute(new Float32Array(count*4),1).setUsage(DynamicDrawUsage)
  private readonly muzzle=new Vector3()
  private wings?:DragoonWings
  private used=0
  readonly mesh:Mesh<BufferGeometry,ShaderMaterial>
  constructor(){
    const geometry=new BufferGeometry(),uv:number[]=[],index:number[]=[]
    for(let i=0;i<count;i++){
      const k=4*i
      uv.push(-1,0,1,0,-1,1,1,1)
      index.push(k,k+1,k+2,k+2,k+1,k+3)
    }
    geometry.setAttribute('position',this.start)
    geometry.setAttribute('tip',this.end)
    geometry.setAttribute('pulse',this.pulse)
    geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
    geometry.setIndex(index)
    const material=new ShaderMaterial({
      side:DoubleSide,blending:AdditiveBlending,transparent:true,depthWrite:false,
      vertexShader:`
        attribute vec3 tip;
        attribute float pulse;
        varying vec2 vUv;
        varying float intensity;
        void main(){
          vec3 a=(viewMatrix*vec4(position,1.)).xyz;
          vec3 b=(viewMatrix*vec4(tip,1.)).xyz;
          vec2 axis=b.xy*a.z-a.xy*b.z;
          vec2 normal=vec2(-axis.y,axis.x)/max(.001,length(axis));
          vec3 p=mix(a,b,uv.y);
          p.xy+=normal*uv.x*(.009+.003*pulse)*(-p.z)/projectionMatrix[1][1];
          gl_Position=projectionMatrix*vec4(p,1.);
          intensity=pulse;
          vUv=uv;
        }`,
      fragmentShader:`
        varying vec2 vUv;
        varying float intensity;
        void main(){
          float d=abs(vUv.x);
          float core=1.-smoothstep(.025,.22,d);
          float bloom=pow(max(0.,1.-d),3.);
          float light=1.+.48*pow(abs(2.*vUv.y-1.),9.);
          gl_FragColor=vec4((vec3(.48,1.,.78)*core+vec3(.035,1.,.24)*bloom)*light,intensity*(1.-smoothstep(.10,.99,d)));
        }`,
    })
    material.forceSinglePass=true
    this.mesh=new Mesh(geometry,material)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=3
    this.mesh.visible=false
  }
  begin(){this.used=0;this.mesh.visible=false;this.wings?.begin()}
  add(rig:MechRig,exhaust:HullExhaust,time:number,alpha:number){
    if(!rig.sides.some(side=>side.binders?.some(b=>b.separation>0)))return
    if(!this.wings){
      this.wings=new DragoonWings()
      this.mesh.add(this.wings.mesh)
    }
    this.wings.add(rig,alpha)
    for(const side of rig.sides)for(const b of side.binders!){
      if(b.separation<.01)continue
      const matrix=b.pod.matrixWorld
      exhaust.add(matrix,podPorts,1.64-.78*b.separation,alpha*b.separation,time,false)
      if(b.pulse<=0 || this.used>=count)continue
      const a=this.muzzle.set(0,podLength,0).applyMatrix4(matrix),end=b.impact
      const brightness=alpha*Math.min(1,b.pulse*15)
      for(let i=0;i<4;i++){
        const k=4*this.used+i
        this.start.setXYZ(k,a.x,a.y,a.z)
        this.end.setXYZ(k,end.x,end.y,end.z)
        this.pulse.setX(k,brightness)
      }
      this.used++
    }
  }
  present(){
    this.wings?.present()
    this.mesh.visible=this.used>0 || !!this.wings?.mesh.visible
    this.mesh.geometry.setDrawRange(0,this.used*6)
    if(!this.used)return
    this.start.needsUpdate=this.end.needsUpdate=this.pulse.needsUpdate=true
  }
  dispose(){
    this.wings?.dispose()
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
