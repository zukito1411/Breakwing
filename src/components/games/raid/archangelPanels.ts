import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, ShapeUtils, Vector2, Vector3,
} from 'three'

// Metres in the launch frame. +Y is the bow, +Z is up. Both bow tracks
// follow the same shallow slope, including the sled and the pilot's boots.
export const TRACK_X = 58
export const trackZ = (y:number) => 19 - .1*y
export const TRACK_ANGLE = -Math.atan(.1)
export type Point = [number,number,number]
export type Pair = [number,number]
export type Surface = (u:number,v:number)=>Point
type Station = [y:number, halfWidth:number, bottom:number, top:number, offset?:number]

export const white=0xf0f5fa, pearl=0xdce6ef, cool=0xbacbdb, seam=0x54667e, edge=0x95aac2
export const slate=0x45516b, rubber=0x202b43, black=0x0b1426, blue=0x214591, cobalt=0x173470
export const grey=0xa9abc2, lilac=0xc2c4d6, red=0xda2737, crimson=0xb11229, wine=0x711025
export const brass=0xb4771f, gold=0xffbf3f, ice=0x96f5ff, amber=0xffb336

// Batch the armour and the self-lit apertures separately. The hard edges
// between adjacent sections are the hull's chines and panel bevels.
export class Panels {
  private xyz:number[]=[]
  private rgb:number[]=[]
  private tint=new Color()
  private vertex(p:Point) {
    this.xyz.push(...p)
    this.rgb.push(this.tint.r,this.tint.g,this.tint.b)
  }
  face(color:number,a:Point,b:Point,c:Point,d?:Point) {
    this.tint.setHex(color)
    this.vertex(a); this.vertex(b); this.vertex(c)
    if(d){this.vertex(a); this.vertex(c); this.vertex(d)}
  }
  // Closed sections run aft to fore. The upper bevel leaves a flat deck.
  hull(x:number, stations:Station[], top:number, side=top, base=side, bevel=.26) {
    let prev:Point[]=[]
    for(const [y,w,lo,hi,dx=0] of stations) {
      const a=x+dx,h=hi-lo,b=Math.min(w*bevel,h*.34)
      const ring:Point[]=[
        [a-w+b,y,hi],[a+w-b,y,hi],[a+w-b*.24,y,hi-b*.46],
        [a+w,y,hi-b*1.15],[a+w*.95,y,lo+h*.24],[a+w*.73,y,lo],
        [a-w*.73,y,lo],[a-w*.95,y,lo+h*.24],[a-w,y,hi-b*1.15],[a-w+b*.24,y,hi-b*.46],
      ]
      for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length
        if(prev.length)this.face(i===0?top:i>=4&&i<=6?base:side,prev[i],prev[j],ring[j],ring[i])
        else this.face(base,[a,y,(hi+lo)*.5],ring[j],ring[i])
      }
      prev=ring
    }
    for(let i=1;i<prev.length-1;i++)this.face(side,prev[0],prev[i],prev[i+1])
  }
  // Extrude a plan or side profile. Triangulation also handles the hook
  // under each turbine and the notched trailing edge of a stabilizer.
  panel(outline:Pair[], at:number, depth:number, color:number, rim=color, vertical=false) {
    const point=([u,v]:Pair,d:number):Point=>vertical?[d,u,v]:[u,v,d]
    const face=outline.map(p=>point(p,at+depth)),back=outline.map(p=>point(p,at))
    for(const [a,b,c] of ShapeUtils.triangulateShape(outline.map(p=>new Vector2(...p)),[])){
      this.face(color,face[a],face[b],face[c])
      this.face(color,back[c],back[b],back[a])
    }
    for(let i=0;i<outline.length;i++){
      const j=(i+1)%outline.length
      this.face(rim,back[i],back[j],face[j],face[i])
    }
  }
  bar(a:Point,b:Point,r:number,color:number,end=r,n=8) {
    const from=new Vector3(...a),axis=new Vector3(...b).sub(from).normalize()
    const u=new Vector3(0,0,1)
    if(Math.abs(axis.z)>.95)u.set(1,0,0)
    u.cross(axis).normalize()
    const v=new Vector3().crossVectors(axis,u)
    let prev:Point=a,last:Point=b
    for(let i=0;i<=n;i++){
      const t=2*Math.PI*i/n,cs=Math.cos(t),sn=Math.sin(t)
      const point=(p:Point,w:number):Point=>[p[0]+w*(cs*u.x+sn*v.x),p[1]+w*(cs*u.y+sn*v.y),p[2]+w*(cs*u.z+sn*v.z)]
      const p=point(a,r),q=point(b,end)
      if(i){ this.face(color,prev,p,q,last); this.face(color,a,p,prev); this.face(color,b,last,q) }
      prev=p;last=q
    }
  }
  // A decal on an arbitrary plane. Use a surface instead of a cylinder for
  // thin trim, welds, windows and stencils viewed at grazing angles.
  quad(color:number,plane:Surface,x:number,y:number,w:number,h:number) {
    this.face(color,plane(x,y),plane(x+w,y),plane(x+w,y+h),plane(x,y+h))
  }
  line(color:number,plane:Surface,u:number,v:number,x:number,y:number,width:number) {
    const k=width*.5/Math.hypot(x-u,y-v),dx=(y-v)*k,dy=(x-u)*k
    this.face(color,plane(u+dx,v-dy),plane(x+dx,y-dy),plane(x-dx,y+dy),plane(u-dx,v+dy))
  }
  // Sloped catapult panels share the exact plane of the moving shoes.
  strip(x:number,w:number,y:number,to:number,z:number,color:number) {
    this.face(color,[x-w,y,trackZ(y)+z],[x+w,y,trackZ(y)+z],[x+w,to,trackZ(to)+z],[x-w,to,trackZ(to)+z])
  }
  mesh(name:string,lit=false){
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(this.xyz,3))
    geometry.setAttribute('color',new Float32BufferAttribute(this.rgb,3))
    geometry.computeVertexNormals()
    const opts={vertexColors:true,side:DoubleSide}
    const mat=lit?new MeshBasicMaterial({...opts,toneMapped:false}):
      new MeshStandardMaterial({...opts,metalness:.27,roughness:.54})
    const mesh=new Mesh(geometry,mat)
    mesh.name=name
    return mesh
  }
}
