import { BOSS_KEEL_DESIGNS, type KeelSection } from './bossKeelDesigns'
import { capitals, hunters } from './hostileDesigns'
import type { Station } from './hullLoft'
import { MOB_HULL_DESIGNS } from './mobHullDesigns'

export type HullShell = { stage:number; elite?:number; deckVertexCount:number; shellVertexCount:number }

const clamp=(x:number)=>Math.min(1,Math.max(0,x))
function smooth(x:number) { const t=clamp(x);return t*t*(3-2*t) }
function mix(a:number,b:number,t:number) {
  const s=1-t
  return (Math.round((a>>16)*s+(b>>16)*t)<<16)
    | (Math.round(((a>>8)&255)*s+((b>>8)&255)*t)<<8) | Math.round((a&255)*s+(b&255)*t)
}
const bell=(x:number)=>Math.exp(-x*x)

/** Distance to the rolled edge, including internal cutouts. Duplicate seam
 * vertices look up the same distance, independent of their normals and UVs. */
function rimDistance(points:Float32Array,first:number,end:number) {
  const n=192, distance=new Uint8Array(n*n).fill(80)
  const cell=(i:number)=>Math.round((points[i]+.5)*(n-3))+1+n*(1+Math.round((points[i+1]+.5)*(n-3)))
  for(let i=first*3;i<end*3;i+=3)distance[cell(i)]=0
  for(let y=1;y<n;y++)for(let x=1;x<n-1;x++) {
    const i=y*n+x
    distance[i]=Math.min(distance[i],distance[i-1]+3,distance[i-n]+3,distance[i-n-1]+4,distance[i-n+1]+4)
  }
  for(let y=n-2;y>=0;y--)for(let x=n-2;x>0;x--) {
    const i=y*n+x
    distance[i]=Math.min(distance[i],distance[i+1]+3,distance[i+n]+3,distance[i+n-1]+4,distance[i+n+1]+4)
  }
  return (i:number)=>distance[cell(i)]/(3*n)
}

// Squared distance to the rim of a cast plate or recessed bay.
function sectionRadius(p:KeelSection,x:number,y:number) {
  const dx=x-p.x,dy=y-p.y,c=Math.cos(p.angle),s=Math.sin(p.angle)
  const u=(c*dx+s*dy)/p.rx,v=(-s*dx+c*dy)/p.ry
  const r=p.round===2 ? u*u+v*v : Math.sqrt(u*u*u*u+v*v*v*v)
  return p.inner ? Math.max(r,1+p.inner*p.inner-r) : r
}

// Continue the deck's existing wing sweep around its lower shoulder. Fold
// turbine sectors into the reference blade before measuring its breadth.
function traceWing(path:Station[],count?:number) {
  const middle=path[Math.floor(path.length/2)]
  const theta=Math.atan2(middle[1]-50,middle[0]-50)
  const sector=Math.PI*2/(count ?? 1)
  return (x:number,y:number)=>{
    if(count) {
      const angle=sector*Math.round((Math.atan2(y-.5,x)-theta)/sector)
      const c=Math.cos(angle),s=Math.sin(angle)
      const u=x*c+(y-.5)*s
      y=.5+(y-.5)*c-x*s
      x=u
    } else x=Math.abs(x)
    x=x*100+50
    y*=100
    let radius=2
    for(let j=1;j<path.length;j++) {
      const [u,v,w]=path[j-1], [u1,v1,w1]=path[j]
      const dx=u1-u,dy=v1-v
      const t=clamp(((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy))
      const width=1+(w+t*(w1-w))*.52
      radius=Math.min(radius,((x-u-t*dx)**2+(y-v-t*dy)**2)/(width*width))
    }
    return radius
  }
}

/** Work only on the reverse face, split wall vertices and recessed modules.
 * Reuse the inactive finish bytes here. Alpha 1..24 carries lamp strength,
 * leaving 0 for the original deck and 26..255 for its existing fittings. */
export function fitUnderbody(points:Float32Array,aspect:[number,number],shell:HullShell) {
  const {stage,elite,deckVertexCount:deck,shellVertexCount:end}=shell
  const out=new Uint8Array(stage===15 ? 0 : (points.length/3-deck)*4)
  const distance=rimDistance(points,deck*2,end)
  const plan=BOSS_KEEL_DESIGNS[stage]
  const modules=elite===undefined ? [] : MOB_HULL_DESIGNS['eliteHull'+elite].modules ?? []
  const capital=capitals[stage]
  const [paint,trim,light]=elite===undefined ? capital.paint : hunters[elite]
  const wing=capital && traceWing(capital.wing,capital.radial)
  const iron=0x465160, shadow=0x141b2b
  const squid=stage===5, snake=stage===10
  for(let vertex=deck;vertex<points.length/3;vertex++) {
    const i=vertex*3, offset=(vertex-deck)*4
    const x=points[i]/aspect[0],y=.5-points[i+1]/aspect[1],a=Math.abs(x)
    const z=points[i+2], wall=vertex>=deck*2 && vertex<end
    const d=distance(i), roll=smooth(d/.043)
    let color=paint,glow=0
    if(squid || snake) {
      // A tapered mantle with two swept fins, or a muscular hood flowing
      // into the neck. Thin the vertical wall at the edge of the old cutout.
      const t=squid ? (y-.32)/.34 : (y-.39)/.43
      const width=squid ? .16-.07*t*t : .125+.087*bell((y-.36)/.18)
      const spine=bell(x/Math.max(.045,width))
      const shoulder=bell((a-width*1.24)/.093)*bell(t*1.55)
      const ridge=bell((a-width*.70)/.029)*bell(t)
      const neck=bell((y-.733)/.187)*bell(x/.149)
      const bulk=squid ? .165*spine*bell(t*1.2)+.05*shoulder
        : .10*spine*bell(t*.78)+.064*shoulder+.141*neck
      const round=Math.sqrt(smooth(d/.075))
      if(z<0)points[i+2]=-.009-round*(.017+bulk+.013*ridge)
      color=mix(mix(0x371632,paint,.41+.55*round),trim,.42*ridge+.19*shoulder)
    } else if(elite!==undefined) {
      // Rounded chitin segments grow from the existing sternum. Preserve
      // the painted tips of the legs and pincers and the original sockets.
      const wide=elite===2 || elite===4
      const r=a/(wide ? .31 : elite===1 ? .208 : .144)
      const s=(y-(wide ? .51 : .47))/(wide ? .225 : .32)
      const belly=smooth((1.2-r*r-s*s)/.52)
      const bands=(s-.56*r*r)*(wide?2.1:3.1)
      const arc=bands-Math.floor(bands)
      const seam=bell((arc-.13)/.123),lip=bell((arc-.33)/.145)
      if(vertex<end&&z<0)points[i+2]+=roll*belly*(.009*seam-.012*Math.sin(Math.PI*arc))
      if(!wall && belly<.01 && vertex<end)continue
      color=mix(0x52112d,paint,.28+.62*belly)
      color=mix(mix(color,shadow,.8*seam),trim,lip*.69)
      for(const m of modules) {
        const radius=Math.hypot(x-(m.u-.5),y-m.v)
        if(radius>Math.max(m.rx,m.ry)*1.3)continue
        const u=Math.hypot((x-(m.u-.5))/m.rx,(y-m.v)/m.ry)
        const rim=bell((u-.86)/.16)
        color=mix(color,0x35102c,smooth((1.25-u)/.26))
        color=mix(color,trim,rim*.91)
        glow=Math.max(glow,.79*smooth((.68-u)/.54))
      }
    } else if(stage===15) {
      // Keep the dedicated gold keel painting. Follow its concentric rings
      // and buttress the eight existing radial mounts under the rim.
      const r=Math.hypot(x,y-.5), theta=Math.atan2(y-.5,x)
      const mount=bell((r-.336)/.065)*Math.pow(.5+.5*Math.cos(theta*8),4)
      const ring=bell((r-.247)/.018)+bell((r-.133)/.013)
      if(z<0)points[i+2]-=roll*(.017*ring+.038*mount+.021*bell(r/.073))
      continue
    } else if(plan) {
      const px=512*(x+.5),py=512*y
      const rWing=wing(x,y),sweep=smooth(1-rWing)
      // Round the bottoms of the armor castings into the keel. Wells retain
      // their original mounting plane so the separate collars stay seated.
      let armor=0,rim=0,well=0,port=0,crown=0
      for(const p of plan.armor) {
        const r=sectionRadius(p,px,py)
        if(r>1.5)continue
        armor=Math.max(armor,clamp(1-r))
        crown=Math.max(crown,p.depth*Math.sqrt(clamp(1-r)))
        rim=Math.max(rim,bell((r-.82)/.21)*clamp((p.depth-.055)/.035))
      }
      for(const p of plan.bays) {
        const r=sectionRadius(p,px,py)
        if(r>1.5)continue
        well=Math.max(well,smooth((1.28-r)/.64))
        if(r<.68) {
          const line=(py-p.y)*Math.cos(p.angle)-(px-p.x)*Math.sin(p.angle)
          const slat=.5+.5*Math.cos(line*.42)
          glow=Math.max(glow,.42*slat*slat*smooth((.68-r)/.49))
        }
      }
      for(const reactor of plan.reactors) {
        const r=Math.hypot(px-reactor.x,py-reactor.y)/reactor.radius
        port=Math.max(port,smooth((1.5-r)/.36))
        rim=Math.max(rim,bell((r-.94)/.17))
        glow=Math.max(glow,smooth((.72-r)/.23))
      }
      if(vertex<end && z<0) {
        const back=vertex<2*deck?points[i-deck*3+2]:0
        const curve=.28*back+.044*sweep+.007*rim
        const casting=z*.52-.48*(.031+crown)
        points[i+2]+=roll*(1-well)*(1-port)*(casting-z-curve)
      }
      const lip=bell((d-.017)/.009)
      color=mix(iron,paint,.15+.85*Math.max(smooth(armor*1.6),smooth((1-rWing)*2.7)))
      color=mix(color,trim,Math.max(.44*lip,.63*rim,.92*bell((rWing-.66)/.21)))
      color=mix(color,shadow,Math.max(well*.84,port*(1-rim)))
      if(wall)color=mix(paint,trim,.68*bell((z+.006)/.005))
    }
    if(glow>0)color=mix(color,light,smooth(glow*3))
    out[offset]=color>>16;out[offset+1]=color>>8;out[offset+2]=color
    out[offset+3]=1+Math.round(23*glow)
  }
  return out
}
