import { AdditiveBlending, BufferGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  Mesh, MeshBasicMaterial, Vector3, type Object3D } from 'three'
import type { MechRig } from './mechHullRig'

// A pleated sheet of light between each pair of exposed wing guides.
// Span the real pivots so the four fans bank with the backpack in all views.
// A cut crystal edge with uneven facets, longest immediately beside the spars.
const tips=[120,102,108,97,89,101,85,91,78,81,74,89,76,84,80,93,81,87,99,91,112,100,119]
const columns=tips.length,ridges=columns-1,rows=4,fanSize=columns*rows
const flights=2, vertices=flights*4*fanSize
export class DragoonWings {
  private readonly points=new Float32BufferAttribute(new Float32Array(vertices*3),3).setUsage(DynamicDrawUsage)
  private readonly light=new Float32BufferAttribute(new Float32Array(vertices*4),4).setUsage(DynamicDrawUsage)
  private used=0
  private readonly a=new Vector3()
  private readonly b=new Vector3()
  readonly mesh:Mesh<BufferGeometry,MeshBasicMaterial>
  constructor(){
    const geometry=new BufferGeometry(), index:number[]=[]
    for(let f=0;f<flights*4;f++)for(let j=1;j<columns;j++)for(let k=1;k<rows;k++){
      const i=f*fanSize+j*rows+k
      index.push(i-1,i-rows,i-rows-1,i,i-rows,i-1)
    }
    geometry.setIndex(index)
    geometry.setAttribute('position',this.points)
    geometry.setAttribute('color',this.light)
    const material=new MeshBasicMaterial({side:DoubleSide,vertexColors:true,blending:AdditiveBlending,
      transparent:true,depthWrite:false,toneMapped:false})
    material.forceSinglePass=true
    this.mesh=new Mesh(geometry,material)
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=1
    this.begin()
  }
  begin(){this.used=0;this.mesh.visible=false}
  add(rig:MechRig,alpha:number){
    for(const s of rig.sides)for(const i of [0,2]){
      const left=s.binders![i],right=s.binders![i+1]
      const u=Math.min(left.separation,right.separation)
      if(u<.015 || this.used>=flights*4)continue
      this.fan(left.rail,right.rail,u,alpha)
    }
  }
  private fan(left:Object3D,right:Object3D,u:number,alpha:number){
    let n=this.used++*fanSize
    for(let j=0;j<columns;j++){
      const across=j/ridges, side=Math.abs(2*across-1)
      const crest=tips[j]>Math.min(tips[j-1]??0,tips[j+1]??0)
      const offset=crest?3:-2
      const length=tips[j]
      const gain=alpha*u*(1-.46*u)*(crest?.92:.61)
      for(let row=0;row<rows;row++){
        const r=row===0?0:row===1?.35:row===2?.82:1
        const y=46+r*length*u
        const z=offset+Math.sin(Math.PI*r)*8*(1-side*side)
        this.a.set(0,y,z).applyMatrix4(left.matrixWorld)
        this.b.set(0,y,z).applyMatrix4(right.matrixWorld)
        this.a.lerp(this.b,.018+.964*across)
        this.points.setXYZ(n,this.a.x,this.a.y,this.a.z)
        this.light.setXYZW(n,.51*(1-r),.74-.56*r,1,gain*(row===0?.04:row===1?.58:row===2?.88:.45))
        n++
      }
    }
  }
  present(){
    if(!this.used)return
    this.mesh.visible=true
    this.mesh.geometry.setDrawRange(0,this.used*ridges*(rows-1)*6)
    this.points.needsUpdate=this.light.needsUpdate=true
  }
  dispose(){
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
