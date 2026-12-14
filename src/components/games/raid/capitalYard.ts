import { Metalwork, Tile, alloy, gap, glow, graphite, gunmetal, type Paint, type Point } from './flightMetal'

// Flight coordinates. The enemy bow is -Y, dorsal decks are +Z. All rims,
// collars, bays and independently beveled panels go into the same buffer.
type Step = [radius:number, elevation:number]
const circle = Math.PI*2
export class Yard extends Metalwork {
  private angle=0
  constructor(readonly hull:number,readonly trim:number,readonly light:number,readonly dark:number){
    super()
  }

  override face(points:Point[],paint:Paint) {
    if(!this.angle) return super.face(points,paint)
    const c=Math.cos(this.angle),s=Math.sin(this.angle)
    super.face(points.map(([x,y,z])=>[x*c-y*s,x*s+y*c,z]),paint)
  }

  radial(n:number,make:(i:number)=>void,phase=0) {
    for(let i=0;i<n;i++){
      this.angle=phase+circle*i/n
      make(i)
    }
    this.angle=0
  }

  pair(make:()=>void){
    this.side=-1
    make()
    this.side=1
    make()
  }

  // Neutral recessed walls separate enamel from a heavier ventral spar.
  shell(rows:[number,number,number,number,number][],color=this.hull,edge=this.trim,top=Tile.Armor){
    // Roll the shoulders into the side wall. Interpolate the station
    // profile in Y so a tight turn never folds back onto the previous bay.
    const rails:Point[][]=[]
    function station([y,x,w,z,h]:number[]){
      const depth=h-z
      const contour=[
        [.58,1],[.69,.98],[.83,.92],[.94,.81],[1,.69],[1,.59],
        [.963,.55],[.963,.34],[1,.29],[.95,.18],[.79,.07],[.55,0],
      ]
      const edge=(side:number)=>contour.map(([u,v]):Point=>[x+side*u*w,y,z+depth*v])
      const left=edge(-1)
      rails.push([left[0],...edge(1),...left.slice(1).reverse()])
    }
    for(let k=0;k<rows.length-1;k++){
      const a=rows[k],b=rows[k+1],prev=rows[k-1]??a,next=rows[k+2]??b
      station(a)
      const dy=b[0]-a[0]
      const count=dy < -30 ? 3 : 2
      for(let j=1;j<count;j++){
        const t=j/count
        const row=a.map((value,i)=>{
          const end=b[i]
          const s0=(end-prev[i])*dy/(b[0]-prev[0])
          const s1=(next[i]-value)*dy/(next[0]-a[0])
          return value+(end-value)*t*t*(3-2*t)+t*(1-t)*((1-t)*s0-t*s1)
        })
        station(row)
      }
    }
    station(rows[rows.length-1])
    const colors:Paint[]=[[color,top],color,edge,color,[color,Tile.Spar],gunmetal,
      gap,[this.dark,Tile.Slats],gap,gunmetal,[this.dark,Tile.Spar],edge,[this.dark,Tile.Door]]
    this.join(rails,i=>colors[Math.min(i,24-i)],this.dark,gunmetal)
    // Portholes on the inset walls, below the overhanging shoulder.
    // Their corners follow the changing beam and sheer of this section.
    for(let bay=1;bay<rails.length-2;bay++){
      for(const edge of [6,17]){
        const a=rails[bay],b=rails[bay+1],out=edge===6?1:-1
        if(Math.abs(a[edge][2]-a[edge+1][2])<5 || a[edge][1]-b[edge][1]<10) continue
        const point=(u:number,v:number):Point=>{
          const f=(i:number)=>a[i][0]*(1-u)+b[i][0]*u
          const g=(i:number)=>a[i][2]*(1-u)+b[i][2]*u
          return [f(edge)+out*.42,a[edge][1]*(1-u)+b[edge][1]*u,
            g(edge)*(1-v)+g(edge+1)*v]
        }
        for(const at of [.17,.42,.67]){
          this.face([point(at,.34),point(at+.13,.34),point(at+.13,.60),point(at,.60)],
            bay%3===0 ? alloy : glow+this.light)
        }
      }
    }
  }

  // Horizontal turned parts, from crown down to foot. A returned profile
  // forms a real annulus with open center and inner wall.
  dial(x:number,y:number,steps:Step[],paint:Paint[],sides=20,aspect=1,open=false){
    const rings=steps.map(([r,z])=>Array.from({length:sides},(_,i):Point=>{
      const a=i*circle/sides
      return [x+Math.cos(a)*r,y+Math.sin(a)*r*aspect,z]
    }))
    if(open) rings.push(rings[0])
    const cap=typeof paint[0]==='number'?paint[0]:paint[0][0]
    this.join(rings,(_,i)=>paint[i%paint.length],open?undefined:cap,open?undefined:graphite)
  }

  // Sunk optical dome. The raised outer bezel, dark well and luminous
  // inner crystal remain distinct when viewed in profile.
  lens(x:number,y:number,z:number,r:number,aspect=1,facets=20){
    const ring=(steps:Step[],paint:Paint[])=>this.dial(x,y,steps.map(([a,b])=>[a*r,z+b*r]),paint,facets,aspect)
    ring([[.86,.15],[1,.02],[1,-.18],[.88,-.27],[.87,-.82]],
      [this.trim,gunmetal,gap,[this.dark,Tile.Spar]])
    if(r>=12 && facets>=8){
      // A handful of brass lugs carry the bezel above the surrounding deck.
      for(let i=0;i<facets;i+=Math.max(2,Math.floor(facets/6))){
        const a=i*circle/facets,c=Math.cos(a),s=Math.sin(a)
        const corners=(width:number,at:number):Point[]=>[[.73,-width],[.96,-width],[.96,width],[.73,width]]
          .map(([u,v])=>[x+r*(c*u-s*v),y+r*aspect*(s*u+c*v),z+at*r])
        this.join([corners(.065,.235),corners(.095,.15),corners(.095,-.04)],
          (_,j)=>j?graphite:alloy,this.trim,this.dark)
      }
    }
    ring([[.69,.2],[.75,.14],[.76,.06]],[gap,alloy])
    ring([[.21,.52],[.49,.39],[.62,.2],[.64,.12]],
      [glow+this.light,this.light,this.dark])
  }

  // Aft socket with an inward-facing lip and recessed ion well.
  drive(x:number,y:number,z:number,r:number){
    const rows:Step[]=[[.4,-.27],[.58,-.2],[.66,.02],[.8,.02],[.9,-.08],
      [.92,-.24],[1,-.33],[1,-.85],[.87,-1.05],[.86,-1.6]]
    const finish:Paint[]=[this.light,gap,alloy,gunmetal,this.dark,this.trim,
      [graphite,Tile.Grille],gunmetal,this.dark]
    this.join(rows.map(([w,d])=>Array.from({length:16},(_,i):Point=>{
      const a=i*circle/16
      return [x+w*r*Math.cos(a),y+d*r,z-w*r*Math.sin(a)]
    })),(_,i)=>finish[i],glow+this.light,graphite)
  }

  // Raised maintenance bay with vents or a bank of observation ports.
  bay(x:number,y:number,z:number,w:number,l:number,tile=Tile.Grille){
    this.beam([[y+l,x,w*.76,z-6,z+1],[y+l*.72,x,w,z-6,z+4],
      [y-l*.73,x,w,z-6,z+4],[y-l,x,w*.76,z-6,z+1]],
    (edge,bay)=>edge===0 ? bay===1?[alloy,tile]:gunmetal : edge===1||edge===7?this.dark:gap)
  }
}
