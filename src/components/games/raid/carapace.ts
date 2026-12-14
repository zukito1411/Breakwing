import { glow } from './flightMetal'

// Each lobe is a closed surface with smooth shared normals. The section
// travels from the front of the animal (-Y) to its back (+Y). Sweep in X
// and Z to bend a horn, arch a fin or tuck a jaw underneath the cranium.
type Rib = [y:number, x:number, z:number, width:number, depth:number]
const tau = Math.PI * 2
const hermite = (a:number,b:number,c:number,d:number,t:number) =>
  b + .5*t*((c-a) + t*((2*a-5*b+4*c-d) + t*(3*(b-c)+d-a)))

export class Carapace {
  private positions:number[]=[]
  private indices:number[]=[]
  private finish:number[]=[]
  private uv:number[]=[]
  side=1

  shell(ribs:Rib[], paint:number, scales=0, sides=20, steps=4) {
    const first=this.positions.length/3
    const last=ribs.length-1
    const vertex=(x:number,y:number,z:number,light:number,u:number,v:number)=>{
      this.positions.push(x*this.side,y,z)
      const channel=(shift:number)=>Math.min(255,Math.round(((paint>>shift)&255)*light))
      this.finish.push(channel(16),channel(8),channel(0),paint>=glow ? 255 : 0)
      this.uv.push(scales ? .05+u*scales : 0,scales ? v*scales : 0)
    }
    const face=(a:number,b:number,c:number)=>{
      if(this.side>0)this.indices.push(a,b,c)
      else this.indices.push(a,c,b)
    }
    for(let row=0;row<=last*steps;row++){
      const i=Math.min(last-1,Math.floor(row/steps)),t=row/steps-i
      const [y,x,z,w,h]=ribs[i].map((v,k)=>hermite(ribs[Math.max(i-1,0)][k],v,
        ribs[i+1][k],ribs[Math.min(last,i+2)][k],t))
      const v=row/(last*steps)
      for(let j=0;j<sides;j++){
        const angle=tau*j/sides,sin=Math.sin(angle),cos=Math.cos(angle)
        const falloff=paint>=glow ? .35+.65*Math.max(0,sin)*Math.sin(Math.PI*v)**.6 : .76+.19*sin+.12*Math.sin(Math.PI*v)
        // Mirror the tile at the two flanks so lighting stays seamless
        // without a second set of vertices at the longitude wrap.
        vertex(x+Math.max(.16,w)*cos,y,z+Math.max(.16,h)*sin,falloff,Math.acos(cos)/Math.PI,v)
        if(row){
          const a=first+(row-1)*sides+j,b=first+(row-1)*sides+(j+1)%sides
          face(a,a+sides,b)
          face(b,a+sides,b+sides)
        }
      }
    }
    for(const end of [0,last]){
      const [y,x,z]=ribs[end],center=this.positions.length/3
      vertex(x,y,z,.86,.5,end/last)
      const start=first+end*steps*sides
      for(let i=0;i<sides;i++){
        const a=start+i,b=start+(i+1)%sides
        if(end)face(center,b,a)
        else face(center,a,b)
      }
    }
  }

  oval(x:number,y:number,z:number,w:number,l:number,h:number,paint:number,slant=0,sides=16){
    const rows:Rib[]=[]
    for(let i=0;i<=10;i++){
      const a=(i-5)*.306,at=Math.sin(a),r=Math.cos(a)
      rows.push([y+l*at,x+slant*at,z,w*r,h*r])
    }
    this.shell(rows,paint,0,sides,1)
  }

  // Pupil and corneal glint have distinct silhouettes as the head turns.
  eye(x:number,y:number,z:number,w:number,l:number,color:number,slant=0){
    this.oval(x,y,z,w*1.25,l*1.2,w*.74,0x220f29,slant,24)
    this.oval(x,y,z+w*.27,w,l,w*.68,glow+color,slant,32)
    this.oval(x,y,z+w*.79,w*.20,l*.77,w*.23,0x14091d,slant*.32)
    this.oval(x-w*.28,y+l*.32,z+w*.94,w*.105,w*.12,w*.09,glow+0xffefcd)
  }

  pair(make:()=>void){
    this.side=-1
    make()
    this.side=1
    make()
  }

  build(){
    return {position:new Float32Array(this.positions),index:new Uint32Array(this.indices),
      uv:new Float32Array(this.uv),finish:new Uint8Array(this.finish)}
  }
}
