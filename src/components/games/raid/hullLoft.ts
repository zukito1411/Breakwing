import type { FlightDetails } from './flightHullDetail'

// The same local XY plane is used for all sections. Width and thickness
// vary independently along the spine, including through curved wing tips.
export type Station = [x:number, y:number, halfWidth:number, rise:number, seat?:number]
type Section = [across:number, height:number, color:number, value:number, material?:number]
export type Style = 'foil' | 'cowl' | 'scale' | 'tine' | 'keel'
export type ArmorProfile = 'slab' | 'duct' | 'blade'
const seal = 0x0c1727, steel = 0x53657c, edge = 0xd8ecfa
const tau = Math.PI*2
const smooth = (a:number,b:number,c:number,d:number,t:number) =>
  b + .5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)))

// Each profile runs from port to starboard across the roof and closes
// below the waterline. Tight bevels catch highlights on a bank.
function profile(style:Style, body:number, trim:number):Section[] {
  if (style === 'scale') return [
    [-1,0,seal,.72],[-.97,.32,body,.54],[-.79,.62,body,.86],[-.43,.87,body,1.1],
    [-.16,.95,body,1],[-.07,.94,body,.67],[.04,1,trim,.94],[.19,.97,body,1.1],
    [.61,.78,body,.83],[.91,.43,body,.48],[1,.12,trim,.8],[.91,-.38,seal,.65],[0,-.9,seal,.52],[-.89,-.32,seal,.82],
  ]
  if (style === 'tine') return [
    [-1,0,trim,.56],[-.7,.33,body,.58],[-.32,.82,body,.95],[.06,1,trim,1.14],
    [.32,.82,body,.89],[.83,.22,body,.58],[1,0,trim,1],[.52,-.42,body,.5],[0,-.63,body,.7],[-.55,-.39,body,.46],
  ]
  if (style === 'cowl') return [
    [-1,-.08,seal,.66],[-.99,.35,steel,.8],[-.89,.64,edge,.78],[-.82,.72,body,.76],
    [-.6,.94,body,1.07],[-.44,1,body,1.1],[-.38,.98,steel,.78],[-.31,.78,seal,.8],
    [0,.81,seal,1.4],[.31,.78,seal,.8],[.38,.98,trim,.96],[.48,1,trim,1.1],
    [.75,.82,body,.94],[.95,.55,body,.65],[1,.15,steel,.85],[.9,-.31,seal,.6],[0,-.86,steel,.6],[-.9,-.37,seal,.9],
  ]
  if (style === 'keel') return [
    [-1,0,seal,.64],[-.82,.47,body,.9],[-.22,.91,body,.88],[0,1,trim,1.04],
    [.22,.91,body,.93],[.82,.47,body,.88],[1,0,seal,.68],[0,-.9,seal,.86],
  ]
  return [
    [-1,0,seal,.85],[-.95,.35,steel,.63],[-.86,.59,body,.6],[-.73,.71,body,.92],
    [-.41,.88,body,1.03],[.16,1,body,1.08],[.37,.95,body,.94],[.40,.91,seal,.87],
    [.46,.92,trim,.9],[.61,.86,trim,1.2],[.67,.82,body,.86],[.89,.48,body,.64],
    [.97,.28,edge,.9],[1,.08,steel,.92],[.92,-.19,seal,.64],[0,-.72,steel,.6],[-.87,-.22,seal,.74],
  ]
}

export class HullLoft {
  private xyz:number[] = []
  private triangles:number[] = []
  private finish:number[] = []
  private uv:number[] = []
  constructor(readonly sample:(x:number,y:number)=>number, base?:FlightDetails) {
    if (base) {
      this.xyz.push(...base.position)
      this.triangles.push(...base.index)
      this.finish.push(...base.finish)
      this.uv=new Array(base.position.length/3*2).fill(0)
    }
  }
  private vertex(x:number,y:number,z:number,color:number,gain=1,material=85,u=0,v=0) {
    const i=this.xyz.length/3
    this.xyz.push(x,y,z)
    this.uv.push(u,v)
    this.finish.push(Math.min(255,Math.round((color>>16)*gain)),
      Math.min(255,Math.round((color>>8&255)*gain)),Math.min(255,Math.round((color&255)*gain)),material)
    return i
  }
  private join(first:number,next:number,n:number) {
    for(let j=0;j<n;j++) {
      const k=(j+1)%n
      this.triangles.push(first+j,first+k,next+j, next+j,first+k,next+k)
    }
  }
  // Use neighboring sections for a tip projecting beyond the original outline.
  level(x:number,y:number) {
    const z=this.sample(x,y)
    if (Number.isFinite(z)) return z
    for(const r of [2,5,10,18]) for (const [u,v] of [[x-r,y],[x+r,y],[x,y-r],[x,y+r]]) {
      const s=this.sample(u,v)
      if (Number.isFinite(s)) return s
    }
    return 0
  }

  // Straight spans between stations. Each bulkhead steps down into a dark
  // gasket, then back out onto the next panel. The pairs of close vertices
  // on either side of a bevel keep the broad faces planar after welding.
  armor(path:Station[], [body,trim,light]:readonly number[], style:ArmorProfile, mirror=true) {
    const duct=style==='duct', blade=style==='blade'
    const ridge=blade ? .23 : duct ? .74 : .63
    const half:Section[]=[
      [blade ? .58 : .75,-.92,seal,.72],
      [.95,-.08,steel,.66], [1,blade ? .24 : .54,seal,1],
      [.98,blade ? .29 : .59,trim,.94],
      [.94,blade ? .32 : .62,body,.68],
      [ridge+.04,.96,body,.97], [ridge,1,trim,1.12],
      [ridge-.07,1,body,1.16],
    ]
    if(duct)half.push([.38,1,body,1],[.31,.81,steel,.75],[.27,.81,seal,.68])
    const rim:Section[]=[
      ...half.map<Section>(([u,...rest])=>[-u,...rest]),
      [0,duct ? .81 : 1,duct ? seal : body,1.07],
      ...half.reverse(),
    ]
    const n=rim.length, start=this.xyz.length/3, offset=this.triangles.length
    const last=path.length-1
    const frames=path.map(([x,y,w,h],i)=>{
      const a=path[Math.max(0,i-1)], b=path[Math.min(last,i+1)]
      const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1
      const lift=this.level(x,y)
      return {x,y,ux:dy*w/len,uy:-dx*w/len,roof:lift+h,foot:Math.max(.1,lift-.48*h)}
    })
    // UVs identify one complete panel per span. Use the existing material
    // and geometry batch for both the solid plates and their radiator slots.
    const panel=duct ? 16 : 8
    let row=0
    for(let i=0;i<last;i++) {
      const a=frames[i],b=frames[i+1]
      const length=Math.hypot(a.x-b.x,a.y-b.y)
      const bevel=Math.min(.18,3.2/length)
      for(const t of i ? [bevel,1-bevel,1] : [0,bevel,1-bevel,1]) {
        const groove=t===0||t===1, width=groove ? .86 : 1
        const x=a.x+(b.x-a.x)*t, y=a.y+(b.y-a.y)*t
        const ux=(a.ux+(b.ux-a.ux)*t)*width,uy=(a.uy+(b.uy-a.uy)*t)*width
        const floor=a.foot+(b.foot-a.foot)*t
        const top=a.roof+(b.roof-a.roof)*t
        const rise=(top-floor)*(groove ? .78 : 1)
        for(let j=0;j<n;j++) {
          const [u,h,color,gain]=rim[j]
          const lamp=duct && Math.abs(u)===.27 && !groove
          const z=h<0 ? Math.max(.04,floor+h*rise) : floor+rise*h
          this.vertex(x+ux*u,y+uy*u,z,groove ? steel : lamp ? light : color,
            groove ? .49 : lamp ? .9 : gain,lamp ? 255 : 85,panel+i+t,j/(n-1))
        }
        if(row)this.join(start+(row-1)*n,start+row*n,n)
        row++
      }
    }
    for(const end of [false,true]) {
      const {x,y,foot,roof}=frames[end ? last : 0]
      const mid=this.vertex(x,y,foot+(roof-foot)*.16,seal,1,85,end ? panel+last : panel,.5)
      const first=start+(end ? row-1 : 0)*n
      for(let j=0;j<n;j++) {
        const a=first+j,b=first+(j+1)%n
        this.triangles.push(mid,end ? a : b,end ? b : a)
      }
    }
    if(mirror)this.reflect(start,offset)
  }

  sweep(path:Station[],body:number,trim:number,style:Style,mirrored=true,steps=4) {
    const panel=style==='foil'?2:style==='cowl'?4:style==='scale'?6:0
    const rim=profile(style,body,trim), n=rim.length
    const p=path.map(([x,y,w,h,z])=>[x,y,w,h,z??this.level(x,y)-h*.26])
    const last=p.length-1, end=last*steps
    const curve=(j:number, k:number)=>{
      const i=Math.min(last-1,Math.floor(j/steps))
      return smooth(p[Math.max(0,i-1)][k],p[i][k],p[i+1][k],p[Math.min(last,i+2)][k],j/steps-i)
    }
    const start=this.xyz.length/3, offset=this.triangles.length
    for(let j=0;j<=end;j++){
      const a=Math.max(0,j-1), b=Math.min(end,j+1)
      const dx=curve(b,0)-curve(a,0),dy=curve(b,1)-curve(a,1)
      const length=Math.hypot(dx,dy)||1
      const x=curve(j,0), y=curve(j,1), z=curve(j,4)
      const w=Math.max(.16,curve(j,2)), h=Math.max(.18,curve(j,3))
      // The crowns turn down into a finished edge at either end.
      const cap=j===0||j===end, gain=cap ? .54:1
      for(const [across,rise,color,shade,material] of rim) {
        this.vertex(x+w*across*dy/length,y-w*across*dx/length,z+h*rise*(cap ? .79:1),color,gain*shade,material,panel+j/end,.5+across*.5)
      }
      if(j)this.join(start+(j-1)*n,start+j*n,n)
    }
    for(const j of [0,end]) {
      const mid=this.vertex(curve(j,0),curve(j,1),curve(j,4),steel,.6,85,panel+j/end,.5)
      for(let i=0;i<n;i++){
        const u=start+j*n+i,v=start+j*n+(i+1)%n
        if(j)this.triangles.push(mid,u,v)
        else this.triangles.push(mid,v,u)
      }
    }
    if(mirrored)this.reflect(start,offset)
  }
  private reflect(start:number,offset:number) {
    const stop=this.xyz.length/3, count=this.triangles.length, delta=stop-start
    for(let i=start;i<stop;i++){
      this.xyz.push(-this.xyz[3*i],this.xyz[3*i+1],this.xyz[3*i+2])
      this.uv.push(this.uv[2*i],this.uv[2*i+1])
      this.finish.push(this.finish[4*i],this.finish[4*i+1],this.finish[4*i+2],this.finish[4*i+3])
    }
    for(let i=offset;i<count;i+=3)
      this.triangles.push(this.triangles[i]+delta,this.triangles[i+2]+delta,this.triangles[i+1]+delta)
  }

  // A rolled housing, recessed luminous annulus and convex optical surface.
  // Organic eyes have a pupil. Angular reactors keep a faceted cross section.
  lens(x:number,y:number,rx:number,ry:number,h:number,gem:number,frame:number,
      kind:'eye'|'core'|'prism'|'port'|'reactor', mirror=false, seat=this.level(x,y)) {
    const start=this.xyz.length/3, offset=this.triangles.length
    const eye=kind==='eye', facets=kind==='prism', port=kind==='port'
    if(!port) {
      // A transparent pit in the paint can be much deeper than the lip.
      // Fit across the entire opening, avoiding a single center depth sample.
      for(const r of [.42,.78,.96])for(let j=0;j<16;j++){
        const angle=tau*j/16
        const z=this.sample(x+rx*r*Math.cos(angle),y+ry*r*Math.sin(angle))
        if(Number.isFinite(z))seat=Math.max(seat,z)
      }
      seat-=h*(eye ? .42:.31)
    }
    const reactor=kind==='reactor'
    const sides=facets?8:port?20:reactor?24:32
    const rows:Section[]=reactor ? [
      [.97,-2.4,seal,.74],[1.17,-.88,steel,.82],[1.17,-.67,frame,.97],
      [1.08,-.6,seal,1],[1.08,-.34,seal,.72],[1.14,-.29,steel,1.14],
      [1.14,-.04,frame,.93],[1,.17,frame,1.08],[.88,.17,seal,1.1],
      [.84,.07,seal,1],[.73,.07,gem,.81,255],[.7,.21,gem,.49,170],
      [.53,.62,gem,.92,170],[.48,.68,gem,1.17,170],
    ] : [
      [.74,-2.4,seal,.6],[1.08,-.65,eye?frame:steel,.48],[1.04,-.32,frame,.75],
      [.94,.06,frame,1.08],[.89,.22,frame,.86],[.82,.23,seal,.79],[.78,.14,seal,.6],
      [.71,.16,gem,.6,eye?170:255],[.68,.24,gem,.86,eye?170:255],
      [.65,.33,gem,.48,170],[.56,.61,gem,.78,170],[.4,.86,gem,1.1,170],
    ]
    if(eye)rows.push([.31,.93,gem,1.35,255],[.27,.97,seal,.64,170],[.12,.99,seal,.62,170])
    else if(reactor)rows.push([.25,.7,gem,1.17,255],[.16,.7,0xeeffff,.97,255])
    else rows.push([.26,.95,gem,1.25,255],[.17,.97,0xeeffff,.97,255])
    for(let i=0;i<rows.length;i++){
      const [r,lift,c,gain,type]=rows[i]
      for(let j=0;j<sides;j++){
        const angle=tau*j/sides
        const slit=eye&&i>=12 ? .49:1
        const lid=eye?1-.48*Math.abs(Math.sin(angle))*r:1
        const scallop=facets&&j%2 ? .8 : reactor&&i<8&&j%3===0 ? .88:1
        const notch=reactor&&i<9&&j%3===0 ? .42 : !eye&&!facets&&i<5&&j%4===0 ? .72:1
        const px=x+rx*r*Math.cos(angle)*slit*scallop*lid,py=y+ry*r*Math.sin(angle)*scallop
        const skin=this.sample(px,py)
        const dip=!port&&i<5&&Number.isFinite(skin)?Math.min(h*1.65,Math.max(0,seat-skin))*(1-i/5):0
        this.vertex(px,py,seat+h*lift-dip,c,gain*notch,type)
      }
      if(i)this.join(start+(i-1)*sides,start+i*sides,sides)
    }
    const center=this.vertex(x,y,seat+h*(reactor ? .7 : 1),eye?seal:0xffffff,1,eye?170:255)
    const base=this.vertex(x,y,seat-2.4*h,seal)
    for(let j=0;j<sides;j++){
      const k=(j+1)%sides, last=center-sides
      this.triangles.push(last+j,last+k,center,start+k,start+j,base)
    }
    if(mirror)this.reflect(start,offset)
  }
  build():FlightDetails {
    return {uv:new Float32Array(this.uv),position:new Float32Array(this.xyz),index:new Uint32Array(this.triangles),finish:new Uint8Array(this.finish)}
  }
}
