import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  InstancedMesh, Matrix4, ShaderMaterial, type Mesh,
} from 'three'

import type { StructuralWear } from './types'

// Coordinates across the original fighter paintings, relative to the keel.
// Fit each socket to its own rear edge once, between the fins. The painted
// bodies are scaled by 288 in the parent frame and point along local -Y.
const lanes: Record<string,number[]> = {
  fighterNeedle:[0], fighterCinder:[-.087,.087], fighterCrimson:[-.157,.157],
  fighterViolet:[-.108,.108], fighterJade:[0], fighterAuric:[0],
}
const fitted=new WeakMap<BufferGeometry,number[][]>()
export function fighterSockets(body:Mesh,key:string) {
  const geometry=body.geometry
  const cached=fitted.get(geometry)
  if (cached) return cached
  const p=geometry.getAttribute('position')
  const ports:number[][]=[]
  for(const x of lanes[key] ?? []) {
    let rear=-Infinity
    for (let i=0;i<p.count;i++) {
      if (Math.abs(p.getX(i)-x)<.015) rear=Math.max(rear,p.getY(i))
    }
    if (Number.isFinite(rear)) ports.push([x*288,rear*288,0,x===0 ? 19 : 16])
  }
  fitted.set(geometry,ports)
  return ports
}

// Two concentric shells and a recessed, luminous throat. Each cross-section
// is perpendicular to the *local* axis, including during a turn or a dive.
function exhaustShape() {
  const xyz:number[]=[], profile:number[]=[], triangles:number[]=[]
  const sides=14
  function shell(rings:number[][], core:number) {
    const start=xyz.length/3
    rings.forEach(([t,radius],row)=>{
      for(let i=0;i<sides;i++) {
        const a=i*Math.PI*2/sides
        xyz.push(radius*Math.cos(a),-t,radius*Math.sin(a))
        profile.push(t,core,radius)
        if (!row) continue
        const u=start+row*sides+i,v=start+row*sides+(i+1)%sides
        triangles.push(u-sides,u,v,v,v-sides,u-sides)
      }
    })
  }
  shell([[0,0],[0,.85],[.075,1.09],[.29,.74],[.54,.67],[1,0]],0)
  shell([[0,0],[0,.66],[.13,.52],[.23,.27],[.32,.36],[.63,0]],1)
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(xyz,3))
  geo.setAttribute('profile',new Float32BufferAttribute(profile,3))
  geo.setIndex(triangles)
  return geo
}

/** One draw for all active ports. The model manifest stores diameters. */
export class HullExhaust {
  private readonly pose=new Matrix4()
  private readonly color=new Color()
  readonly mesh=new InstancedMesh(exhaustShape(),new ShaderMaterial({
    side:DoubleSide, transparent:true, depthWrite:false, blending:AdditiveBlending,
    vertexShader:`
      attribute vec3 profile;
      varying vec3 jet,radiance;
      void main() {
        jet=profile;
        radiance=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 jet,radiance;
      void main() {
        float t=jet.x;
        float hot=(1.-smoothstep(0.,.56,t))*jet.y;
        float shock=.86+.14*cos(t*40.);
        float throat=(1.-smoothstep(0.,.09,t))*(1.-smoothstep(.35,.9,jet.z));
        float flow=shock*pow(max(0.,1.-t),1.7);
        vec3 light=mix(radiance,vec3(max(radiance.r,max(radiance.g,radiance.b))),.66*hot+.27*throat);
        gl_FragColor=vec4(light,.31*flow+.54*hot+.65*throat);
      }`,
  }),128)
  constructor() {
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.setColorAt(0,this.color)
    this.mesh.instanceColor!.setUsage(DynamicDrawUsage)
    this.mesh.material.forceSinglePass=true
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=1
    this.begin()
  }
  begin() { this.mesh.visible=false; this.mesh.count=0 }
  add(matrix:Matrix4,ports:number[][],power:number,opacity:number,time:number,hostile:boolean,wear?:StructuralWear,paint?:string) {
    const {mesh,pose,color}=this
    for(const [x,y,z,diameter] of ports) {
      if (mesh.count>=mesh.instanceMatrix.count) return
      const radius=diameter*.5
      const loss=(x < -5 ? wear?.portLoss : x > 5 ? wear?.starboardLoss : wear?.keelLoss) ?? 0
      const sputter=loss>.45 ? Math.max(0,Math.sin(time*.0061+x*.06))**12 : 0
      const load=1-loss*(.12+.53*sputter)
      const length=radius*(4+10*power)*load*(paint ? 1.18 : 1)*(1+.037*Math.sin(time*.041+x*2))
      pose.makeScale(radius,hostile ? -length : length,radius)
      pose.setPosition(x,y,z).premultiply(matrix)
      mesh.setMatrixAt(mesh.count,pose)
      if (hostile) color.setRGB(.14,.93,.75)
      else if (paint) color.set(paint).convertLinearToSRGB()
      else color.setRGB(.04,.62,1)
      mesh.setColorAt(mesh.count++,color.multiplyScalar(opacity*(.69+.4*power)))
    }
  }
  present() {
    const {mesh}=this
    if (!mesh.count) return
    mesh.visible=true
    for (const attr of [mesh.instanceMatrix,mesh.instanceColor!]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,mesh.count*attr.itemSize)
      attr.needsUpdate=true
    }
  }
  dispose() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
    this.mesh.dispose()
  }
}
