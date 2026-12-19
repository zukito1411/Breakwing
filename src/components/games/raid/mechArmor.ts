import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Group, ShapeUtils, Vector2, Vector3, type Matrix4, type Object3D, type Vector2Tuple } from 'three'

// One indexed buffer per rigid part. Sections are drawn from bottom to top in
// the suit's frame (+Y crown, +Z backpack). Widths and depths are full spans.
type Point = [number, number, number]
type Section = [number, number, number, number?, number?]
type Outline = [number, number][]
const color = new Color(), normal = new Vector3(), edge = new Vector3()

// Rectangles are rounded to hundredths before packing. The offline shadow
// baker and WebGL loader must agree even across different JS math libraries.
type Island={ first:number; end:number; width:number; height:number }
export const SUIT_ATLAS_SIZE=1536
export function unwrapArmor(panels:BufferGeometry[]){
  const tiles: {island:Island; uv:Float32Array}[]=[]
  const shared=new Map<string,BufferGeometry>()
  const copies:[BufferGeometry,BufferGeometry][]=[]
  for(const panel of panels){
    const key=panel.name
    const twin=shared.get(key)
    if(twin){
      copies.push([panel,twin])
      delete panel.userData.islands
      continue
    }
    shared.set(key,panel)
    const uv=panel.attributes.uv.array as Float32Array
    for(const island of panel.userData.islands as Island[])tiles.push({island,uv})
    delete panel.userData.islands
  }
  tiles.sort((a,b)=>b.island.height-a.island.height)
  const side=SUIT_ATLAS_SIZE
  let x=0,y=92,row=0
  for(const {island:{first,end,width,height},uv} of tiles){
    const w=Math.ceil(width)+5,h=Math.ceil(height)+5
    if(x+w>side){x=0;y+=row;row=0}
    if(y+h>side)throw Error('Armor charts exceed the baked map')
    for(let i=first;i<end;i+=2){
      uv[i]=(uv[i]+x+2.5)/side
      uv[i+1]=(uv[i+1]+y+2.5)/side
    }
    row=Math.max(row,h)
    x+=w
  }
  for(const [panel,twin] of copies)panel.attributes.uv.array.set(twin.attributes.uv.array)
}

export class Armor {
  constructor(private readonly texelScale=1.63) {}
  private uv:number[]=[]
  private islands:Island[]=[]
  private chart(first:number){
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity
    const uv=this.uv
    for(let i=first;i<uv.length;i+=2){
      minX=Math.min(minX,uv[i]);maxX=Math.max(maxX,uv[i])
      minY=Math.min(minY,uv[i+1]);maxY=Math.max(maxY,uv[i+1])
    }
    const w=Math.round(100*(maxX-minX))*.01,h=Math.round(100*(maxY-minY))*.01
    if(w<.91 || h<.91 || w*h<4){
      uv.fill(3/SUIT_ATLAS_SIZE,first)
      return
    }
    const scale=this.texelScale
    for(let i=first;i<uv.length;i+=2){
      const u=uv[i]-minX,v=uv[i+1]-minY
      uv[i]=(w>h?u:v)*scale
      uv[i+1]=(w>h?v:u)*scale
    }
    this.islands.push({first,end:uv.length,width:Math.max(w,h)*scale,height:Math.min(w,h)*scale})
  }

  private xyz: number[] = []
  private normals: number[] = []
  private paint: number[] = []
  private indices: number[] = []
  private light: number[] = []
  private vertex(v: Vector3, n: Vector3, shade: number) {
    this.xyz.push(v.x,v.y,v.z)
    this.normals.push(n.x,n.y,n.z)
    this.paint.push(color.r*shade,color.g*shade,color.b*shade)
    this.light.push(.96*Math.sqrt(Math.min(1,shade)), .502+n.x*.49,.502+n.y*.49,.502+n.z*.49)
  }

  private face(vertices: Vector3[], tint: number, value = 1) {
    normal.subVectors(vertices[1],vertices[0]).cross(edge.subVectors(vertices[2],vertices[0])).normalize()
    const offset = this.xyz.length / 3
    color.setHex(tint)
    const first=this.uv.length
    // Use the longest edge as a baseline for thin, swept surfaces.
    let longest=-1
    for(let i=0;i<vertices.length;i++){
      const a=vertices[i],b=vertices[(i+1)%vertices.length],len=a.distanceToSquared(b)
      if(len>longest+1e-5){longest=len;edge.subVectors(b,a)}
    }
    edge.normalize()
    const across=new Vector3().crossVectors(normal,edge)
    for (const v of vertices) {
      this.vertex(v,normal,value)
      this.uv.push(v.dot(edge),v.dot(across))
    }
    this.chart(first)
    for (let i=2; i<vertices.length; i++) this.indices.push(offset,offset+i-1,offset+i)
  }

  // A folded sheet with a closed back. Rows run from the mount to the tip
  // (y, left/right x, left/right z, signed depth). Each crease specifies
  // its fractional width, height and the colour of the strip after it.
  foldedPanel(rows:[number,number,number,number,number,number][], creases:Point[], edgeColor:number) {
    const reverse=(rows[0][2]-rows[0][1])*rows[0][5]>0
    const quad=(a:Vector3,b:Vector3,c:Vector3,d:Vector3,paint:number)=>
      this.face(reverse?[d,c,b,a]:[a,b,c,d],paint)
    const last=creases.length-1
    const sections=rows.map(([y,x0,x1,z0,z1,depth])=>{
      const point=(u:number,h:number)=>new Vector3(x0+(x1-x0)*u,y,z0+(z1-z0)*u+depth*h)
      return {face:creases.map(([u,h])=>point(u,h)),back:creases.map(([u])=>point(u,0))}
    })
    const top=sections[0], tip=sections[sections.length-1]
    for(let i=0;i<last;i++){
      quad(top.back[i],top.back[i+1],top.face[i+1],top.face[i],edgeColor)
      quad(tip.face[i],tip.face[i+1],tip.back[i+1],tip.back[i],edgeColor)
    }
    for(let j=1;j<sections.length;j++){
      const a=sections[j-1], b=sections[j]
      for(let i=0;i<last;i++){
        quad(a.face[i],a.face[i+1],b.face[i+1],b.face[i],creases[i][2])
        quad(a.back[i+1],a.back[i],b.back[i],b.back[i+1],edgeColor)
      }
      quad(a.back[0],a.face[0],b.face[0],b.back[0],edgeColor)
      quad(a.face[last],a.back[last],b.back[last],b.face[last],edgeColor)
    }
  }

  // A strip of armor that wraps from the visor around the temple. Rows
  // run down the shell, columns run out from the centerline. Reflect the
  // winding with the points so both cheeks face the same way.
  wrap(side:number, paints:number[], rows:Point[][]) {
    const rings=rows.map(row=>row.map(([x,y,z])=>new Vector3(x*side,y,z)))
    for(let j=1;j<rings.length;j++){
      const top=rings[j-1],bottom=rings[j]
      for(let i=0;i<paints.length;i++){
        const quad=[top[i],top[i+1],bottom[i+1],bottom[i]]
        this.face(side<0?quad.reverse():quad,paints[i])
      }
    }
  }

  // The glass and retaining rings sit on a common optical axis. The
  // barrel is recessed into the housing, with a catchlight on its lens.
  lens(y:number,z:number,r:number,frame:number,glass:number,core:number) {
    this.socket(0,y,z,r,[[1,.52,frame],[1,.06,frame],[.92,0,frame],[.78,0,0x061919],
      [.74,.1,glass],[.58,.08,glass],[.49,.12,core],[.39,.05,core]],20)
    this.tube(0xbaffcd,[-.23*r,y+.32*r,z+.1*r],[-.23*r,y+.32*r,z-.01*r],.105*r,.101*r,8)
  }

  private shell(rings: Vector3[][], tint: number) {
    this.face([...rings[0]].reverse(),tint,.81)
    for (let j=1; j<rings.length; j++) {
      const a=rings[j-1], b=rings[j]
      for (let i=0; i<a.length; i++) {
        const k=(i+1)%a.length
        this.face([a[i],a[k],b[k],b[i]],tint, i%2===1 ? .97 : 1)
      }
    }
    this.face(rings[rings.length-1],tint)
  }

  hull(tint: number, sections: Section[], cut=.26) {
    const f=1-cut
    this.shell(sections.map(([y,w,d,x=0,z=0]) =>
      [[-f,1],[f,1],[1,f],[1,-f],[f,-1],[-f,-1],[-1,-f],[-1,f]]
        .map(([u,v])=>new Vector3(x+w*.5*u,y,z+d*.5*v))),tint)
  }

  block(tint: number,x:number,y:number,z:number,w:number,h:number,d:number, bevel=.24) {
    const lip=Math.min(h*.22,Math.min(w,d)*.11)
    this.hull(tint,[[y-h/2,w-lip,d-lip,x,z],[y-h/2+lip,w,d,x,z],
      [y+h/2-lip,w,d,x,z],[y+h/2,w-lip,d-lip,x,z]],bevel)
  }

  // A continuous crown between hard panel breaks. The cross section varies
  // from a circle (roundness = 1) to a rounded rectangle, without spherical
  // end caps. Normals follow the local taper and the offset of each section.
  curve(tint:number, sections:Section[], roundness=.77, sides=16) {
    const profile=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),roundness)
    const rings=sections.map(([y,w,d,x=0,z=0])=>Array.from({length:sides},(_,i)=>{
      const t=i*2*Math.PI/sides
      return new Vector3(x+.5*w*profile(Math.sin(t)),y,z+.5*d*profile(Math.cos(t)))
    }))
    this.loft(tint,sections,rings)
  }

  // A curved outer skin with a shallow return at the edge. Each section
  // specifies height, full width, lateral centre, crown depth, camber and
  // optional rake. A negative crown faces forward. Use the same indexed
  // strip and continuous normals as the rounded shells.
  fairing(tint:number,sections:[number,number,number,number,number,number?][]){
    const direction=Math.sign(sections[0][3])
    const rings=sections.map(([y,w,x,z,h,rake=0])=>Array.from({length:16},(_,i)=>{
      const t=i*Math.PI/8, u=direction*Math.sin(t)
      const c=Math.cos(t)
      const arc=c>0 ? Math.pow(c,.78) : c*.12
      return new Vector3(x+w*u*.5,y,z+direction*h*(arc-1)+rake*u)
    }))
    this.loft(tint,sections.map(([y,w,,,h])=>[y,w,h]),rings)
  }

  // A lenticular section with a narrow off-centre rib on each face.
  // Smooth along the feather while retaining a fine edge in silhouette.
  plume(tint:number,sections:Section[]){
    const cross=[[-.15,1],[0,.72],[.86,.24],[1,0],[.86,-.24],[0,-.72],
      [-.15,-1],[-.30,-.72],[-.89,-.23],[-1,0],[-.89,.23],[-.30,.72]]
    const rings=sections.map(([y,w,d,x=0,z=0])=>cross.map(([u,v])=>
      new Vector3(x+w*.5*u,y,z+d*.5*v)))
    this.loft(tint,sections,rings)
  }

  // Symmetric open skin with a varying hemline. Unwrap by distance
  // along the surface since the edge can rise and fall within one row.
  archedShell(tint:number,rows:Point[][]){
    const rings=rows.map(row=>{
      const half=row.map(([x,y,z])=>new Vector3(x,y,z))
      return [...half].reverse().concat(half.slice(1,-1).map(v=>new Vector3(-v.x,v.y,v.z)))
    })
    let distance=0, circumference=0
    const heights=rings.map((ring,i)=>{
      if(i)distance+=Math.max(...ring.map((v,k)=>v.distanceTo(rings[i-1][k])))
      const perimeter=ring.reduce((length,v,k)=>length+v.distanceTo(ring[(k+1)%ring.length]),0)
      circumference=Math.max(circumference,perimeter)
      return distance
    })
    this.skin(tint,rings,heights,circumference)
  }

  private loft(tint:number,sections:Section[],rings:Vector3[][]){
    this.face([...rings[0]].reverse(),tint,.74)
    const circumference=Math.max(...sections.map(([,w,d])=>Math.PI*.5*(w+d)))
    this.skin(tint,rings,sections.map(([y])=>y),circumference)
    this.face(rings[rings.length-1],tint)
  }

  private skin(tint:number,rings:Vector3[][],heights:number[],circumference:number){
    const sides=rings[0].length, start=this.xyz.length/3, first=this.uv.length
    color.setHex(tint)
    const tangent=new Vector3(), rise=new Vector3(), next=new Vector3()
    for(let j=0;j<rings.length;j++){
      const ring=rings[j]
      for(let k=0;k<=sides;k++){
        const i=k%sides
        this.uv.push(k*circumference/sides,heights[j])
        tangent.subVectors(ring[(i+1)%sides],ring[(i+sides-1)%sides])
        rise.subVectors(ring[i],rings[Math.max(0,j-1)][i]).normalize()
        next.subVectors(rings[Math.min(rings.length-1,j+1)][i],ring[i]).normalize()
        normal.crossVectors(tangent,rise.add(next)).normalize()
        this.vertex(ring[i],normal,j===0?.74:j===rings.length-1?.86:1)
        if(j && k<sides){
          const a=start+(j-1)*(sides+1)+k,b=a+1
          this.indices.push(a,b,b+sides+1,a,b+sides+1,a+sides+1)
        }
      }
    }
    this.chart(first)
  }

  // Flush rectangular inserts need just two triangles. The four corners
  // are counterclockwise in XY, with the outward side selected by z.
  inlay(tint:number,z:number,path:[Vector2Tuple,Vector2Tuple,Vector2Tuple,Vector2Tuple],rake=0) {
    const corners=path.map(([x,y])=>new Vector3(x,y,z+rake*x))
    this.face(z<0?corners.reverse():corners,tint)
  }

  // Use an inset measured perpendicular to the edges, so even a long
  // tapered part catches a narrow highlight along its entire perimeter.
  plate(tint:number,z:number,depth:number,path:Outline,rim=.1,slopeX=0,slopeY=0,side=false,tip?:Point) {
    const contour=path.map(([x,y])=>new Vector2(x,y))
    if(ShapeUtils.isClockWise(contour))contour.reverse()
    const faces=ShapeUtils.triangulateShape(contour,[])
    const count=contour.length
    const inset=contour.map((v,i)=>{
      const u=v.clone().sub(contour[(i+count-1)%count])
      const w=contour[(i+1)%count].clone().sub(v)
      const cut=Math.min(.92,depth*.3,Math.min(u.length(),w.length())*rim)
      u.normalize();w.normalize()
      const offset=cut/Math.max(.32,1+u.dot(w))
      return new Vector2(v.x-(u.y+w.y)*offset,v.y+(u.x+w.x)*offset)
    })
    const ring=(loop:Vector2[],dz:number)=>loop.map(v=>{
      // Converge the thickness and any stacked trims on a shared tip
      // before computing normals and chart bounds.
      const u=tip ? Math.max(0,Math.min(.99,(v.y-tip[0])/(tip[1]-tip[0]))) : 0
      const depth=(z+dz)*(1-u)+(tip ? tip[2]*u : 0)+slopeX*v.x+slopeY*v.y
      return side ? new Vector3(-depth,v.y,v.x) : new Vector3(v.x,v.y,depth)
    })
    const bevel=Math.min(.8,.28*depth)
    const loops=[ring(inset,-depth/2),ring(contour,-depth/2+bevel),ring(contour,depth/2-bevel),ring(inset,depth/2)]
    for(const [i,j,k] of faces){
      this.face([loops[0][k],loops[0][j],loops[0][i]],tint)
      this.face([loops[3][i],loops[3][j],loops[3][k]],tint)
    }
    for(let j=1;j<4;j++){
      const a=loops[j-1],b=loops[j]
      for(let i=0;i<count;i++){
        const k=(i+1)%count
        this.face([a[i],a[k],b[k],b[i]],tint,j===2?.77:1)
      }
    }
  }

  // A closed elliptical torus. The outer and inner edges feather in
  // the material, while the axial thickness holds up in a side view.
  corona(tint:number){
    color.setHex(tint)
    const steps=144,sides=12
    for(let i=0;i<steps;i++){
      const a=2*Math.PI*i/steps,x=Math.cos(a),y=Math.sin(a)
      for(let j=0;j<sides;j++){
        const b=2*Math.PI*j/sides,r=Math.cos(b),z=Math.sin(b)
        this.vertex(new Vector3(x*(105+9*r),y*(105+9*r),z*2.3),new Vector3(x*r,y*r,4*z).normalize(),1)
        this.uv.push(0,0)
        const next=(i+1)%steps,k=(j+1)%sides
        this.indices.push(i*sides+j,next*sides+j,next*sides+k,i*sides+j,next*sides+k,i*sides+k)
      }
    }
  }

  // Flush markings use the reserved top strip of the cavity atlas. Orient
  // every mark to read left-to-right from its visible side.
  mark(ink:number,tile:number,x:number,y:number,z:number,w:number,h:number,rake=0,tilt=0){
    const offset=this.xyz.length/3,sign=Math.sign(z)
    color.setHex(ink)
    normal.set(-rake,-tilt,1).normalize().multiplyScalar(sign)
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const dx=u*w*.5*sign,dy=v*h*.5
      this.vertex(new Vector3(x+dx,y+dy,z+dx*rake+dy*tilt),normal,1)
      this.uv.push((155+tile*300+u*142)/SUIT_ATLAS_SIZE,(45-v*36)/SUIT_ATLAS_SIZE)
    }
    this.indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3)
  }

  // Outer flank in (back, up) coordinates, rotated onto the mirrored limb.
  profile(tint:number,x:number,depth:number,path:Outline,rake=0,lean=0,tip?:Point){
    this.plate(tint,-x,depth,path,.1,-rake,-lean,true,tip && [tip[0],tip[1],-tip[2]])
  }

  // Taper both sides toward the local XY plane, including surface markings
  // and hardware. Transform the shading normals with the inverse transpose.
  taperDepth(rate:number) {
    for(let i=0,j=0;i<this.xyz.length;i+=3,j+=4){
      const k=1-rate*this.xyz[i], z=this.xyz[i+2]
      this.xyz[i+2]=z*k
      normal.fromArray(this.normals,i)
      normal.z/=k
      normal.x+=rate*z*normal.z
      normal.normalize().toArray(this.normals,i)
      this.light[j+1]=.502+normal.x*.49
      this.light[j+2]=.502+normal.y*.49
      this.light[j+3]=.502+normal.z*.49
    }
  }

  // Bake a soft contact shadow around an adjacent socket once, in local
  // space. The existing ship shader carries its occlusion through the pose.
  recess(x:number,y:number,z:number,radius:number,amount=.38){
    const inv=1/(radius*radius)
    for(let i=0,j=0;i<this.xyz.length;i+=3,j+=4){
      const dx=this.xyz[i]-x,dy=this.xyz[i+1]-y,dz=this.xyz[i+2]-z
      const weight=1-(dx*dx+dy*dy+dz*dz)*inv
      if(weight>0)this.light[j]*=1-amount*weight*weight
    }
  }

  // Four ridges meet at the tip. Use these narrow, solid facets on crests
  // instead of extruding a flat triangle through the entire helmet.
  spike(tint:number,root:Point,tip:Point,width:number,depth:number){
    const a=new Vector3(...root), b=new Vector3(...tip)
    const across=new Vector3(b.y-a.y,a.x-b.x,0).normalize().multiplyScalar(width*.5)
    const lip=new Vector3(0,0,depth*.5)
    const ring=[a.clone().add(across),a.clone().sub(lip),a.clone().sub(across),a.clone().add(lip)]
    for(let i=0;i<4;i++)this.face([ring[i],ring[(i+1)%4],b],tint,i===0?1.18:.92)
    this.face(ring.reverse(),tint)
  }

  // Revolve a radial section around a forward-facing port. Each row gives
  // radius, axial offset and the paint up to the next row. Finish inside
  // the bore so the recess stays open when seen from an angle.
  socket(x:number,y:number,z:number,r:number,profile:[number,number,number][],sides=14){
    const rings=profile.map(([radius,depth])=>Array.from({length:sides},(_,i)=>{
      const angle=i*2*Math.PI/sides
      return new Vector3(x+r*radius*Math.cos(angle),y-r*radius*Math.sin(angle),z+depth*r)
    }))
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j]
      for(let i=0;i<sides;i++){
        const k=(i+1)%sides
        this.face([a[i],a[k],b[k],b[i]],profile[j-1][2])
      }
    }
    const last=rings.length-1
    this.face(rings[last],profile[last][2])
  }

  tube(tint:number,from:Point,to:Point,r:number,end=r,sides=10) {
    const a=new Vector3(...from), b=new Vector3(...to), axis=b.clone().sub(a).normalize()
    const u=new Vector3(0,1,0)
    if(Math.abs(axis.y)>.87)u.set(1,0,0)
    u.cross(axis).normalize()
    const v=axis.clone().cross(u)
    this.shell([a,b].map((p,i)=>Array.from({length:sides},(_,k)=>{
      const t=k*2*Math.PI/sides, radius=i?end:r
      return p.clone().addScaledVector(u,radius*Math.cos(t)).addScaledVector(v,radius*Math.sin(t))
    })),tint)
  }

  // One continuous wall for a tapered cable. Ends sit inside sockets or
  // taper to a point. Shared rings avoid caps and seams at every bend.
  hose(tint:number,points:Point[],start:number,end:number,ribbed=false) {
    const path=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
    const count=ribbed ? 44 : points.length*3
    const sides=ribbed ? 10 : 6
    const frames=path.computeFrenetFrames(count,false)
    const first=this.xyz.length/3
    const center=new Vector3(),v=new Vector3()
    color.setHex(tint)
    for(let i=0;i<=count;i++){
      const t=i/count,groove=ribbed && i%2===1
      const radius=(start+(end-start)*t)*(groove ? .87 : 1)
      path.getPointAt(t,center)
      for(let j=0;j<sides;j++){
        const theta=2*Math.PI*j/sides
        normal.copy(frames.normals[i]).multiplyScalar(Math.cos(theta))
          .addScaledVector(frames.binormals[i],Math.sin(theta))
        this.vertex(v.copy(center).addScaledVector(normal,radius),normal,groove ? .46 : 1)
        this.uv.push(3/SUIT_ATLAS_SIZE,3/SUIT_ATLAS_SIZE)
        if(i===count)continue
        const a=first+i*sides+j,b=first+i*sides+(j+1)%sides
        this.indices.push(a,b,b+sides,a,b+sides,a+sides)
      }
    }
  }

  // Bake a rigid subassembly into this pivot, keeping the original UV charts.
  // Reflection reverses the winding as well as the X component of the normal.
  attach(part:Armor,transform:Matrix4){
    const start=this.xyz.length/3, offset=this.uv.length
    const flip=transform.determinant()<0, v=new Vector3()
    for(let i=0,j=0;i<part.xyz.length;i+=3,j+=4){
      v.fromArray(part.xyz,i).applyMatrix4(transform)
      this.xyz.push(v.x,v.y,v.z)
      v.fromArray(part.normals,i).transformDirection(transform)
      this.normals.push(v.x,v.y,v.z)
      this.light.push(part.light[j],.502+v.x*.49,.502+v.y*.49,.502+v.z*.49)
      this.paint.push(part.paint[i],part.paint[i+1],part.paint[i+2])
    }
    for(const t of part.uv)this.uv.push(t)
    for(const island of part.islands)this.islands.push({...island,first:island.first+offset,end:island.end+offset})
    const ids=part.indices
    for(let i=0;i<ids.length;i+=3)this.indices.push(start+ids[i],start+ids[i+(flip?2:1)],start+ids[i+(flip?1:2)])
  }

  mount(parent:Object3D,name:string,x=0,y=0,z=0) {
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(this.xyz,3))
    geometry.setAttribute('normal',new Float32BufferAttribute(this.normals,3))
    geometry.setAttribute('color',new Float32BufferAttribute(this.paint,3))
    geometry.setAttribute('raidOcclusion',new Float32BufferAttribute(this.light,4))
    geometry.setAttribute('uv',new Float32BufferAttribute(this.uv,2))
    geometry.name=name
    geometry.userData.islands=name==='halo'?[]:this.islands
    if(name==='halo')geometry.attributes.uv.array.fill(3/SUIT_ATLAS_SIZE)
    geometry.setIndex(this.indices)
    const mesh=new Group()
    mesh.userData.panel=geometry
    mesh.name=name
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }
}
