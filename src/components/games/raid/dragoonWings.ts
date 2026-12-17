import { AdditiveBlending, BufferGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  Mesh, MeshBasicMaterial, Vector3, type Object3D } from 'three'
import type { MechRig } from './mechHullRig'

// A pleated sheet of light between each pair of exposed wing guides.
// Span the real pivots so the four fans bank with the backpack in all views.
// A cut crystal edge with uneven facets, longest immediately beside the spars.
const tips=[120,102,108,97,89,101,85,91,78,81,74,89,76,84,80,93,81,87,99,91,112,100,119]
const depth=[0,.18,.25,.35,.43,.56,.64,.82,.88,1]
const opacity=[.04,.32,.43,.58,.63,.72,.77,.88,.74,.45]
const flare=[.36,.93,.58,.97,.42,.89,.68,.82,.43,.2]
const columns=tips.length,ridges=columns-1,rows=depth.length,fanSize=columns*rows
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
      this.fan(left.rail,right.rail,u,alpha,rig.freedom?.pose??0)
    }
  }
  private fan(left:Object3D,right:Object3D,u:number,alpha:number,burst:number){
    let n=this.used++*fanSize
    for(let j=0;j<columns;j++){
      const across=j/ridges, side=Math.abs(2*across-1)
      const crest=tips[j]>Math.min(tips[j-1]??0,tips[j+1]??0)
      const offset=crest?3:-2
      // Extend the outer spars and frost the ridges while the suit
      // is braced. Keep the original tap launch at its usual brightness.
      const length=tips[j]*(1+burst*(.15+side*.49+(crest?.07:-.09)))
      const shard=((j*17)%11)/11
      const skew=burst*(shard-.5)*.22
      const gain=alpha*u*(1-.46*u)*(crest?.92:.61)*(1+1.08*burst)
      for(let row=0;row<rows;row++){
        const r=depth[row]+skew*(row===0 || row===rows-1 ? 0 : row<4?.48:1)
        const y=46+r*length*u
        const z=offset+Math.sin(Math.PI*r)*8*(1-side*side)
        this.a.set(0,y,z).applyMatrix4(left.matrixWorld)
        this.b.set(0,y,z).applyMatrix4(right.matrixWorld)
        this.a.lerp(this.b,.018+.964*across+burst*(.5-across)*(row%2?.046:-.02))
        this.points.setXYZ(n,this.a.x,this.a.y,this.a.z)
        // Mint at the generator, broken white glints between blue facets,
        // then a thin electric edge. All four sheets share one draw call.
        const glint=(row===3 || row===7) && crest
        const red=.51*(1-r)*(1-burst)+burst*(glint?.86:crest?.14:.035)
        const green=.74-.56*r+burst*(row<4?.35:glint?.57:crest?.24:.03)
        const light=opacity[row]*(1-burst)+burst*flare[row]*(crest?1.12:.64+shard*.22)
        this.light.setXYZW(n,red,green,1-burst*(row<3?.37:0),gain*light)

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
