import { BOSS_HULL_DESIGNS } from './bossHullDesigns'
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
  // Interpolate between texels so the bevel doesn't turn into steps on
  // diagonal fins. A half-cell of clearance keeps the split rim welded.
  return (i:number)=>{
    const u=1+clamp(points[i]+.5)*(n-3), v=1+clamp(points[i+1]+.5)*(n-3)
    const x=Math.floor(u),y=Math.floor(v),j=x+y*n
    const fu=u-x,fv=v-y
    const a=distance[j]+fu*(distance[j+1]-distance[j])
    const b=distance[j+n]+fu*(distance[j+n+1]-distance[j+n])
    return Math.max(0,(a+fv*(b-a)-1.5)/(3*(n-3)))
  }
}

// Squared distance to the rim of a cast plate or recessed bay.
function sectionRadius(p:KeelSection,x:number,y:number) {
  const dx=x-p.x,dy=y-p.y,c=Math.cos(p.angle),s=Math.sin(p.angle)
  const u=(c*dx+s*dy)/p.rx,v=(-s*dx+c*dy)/p.ry
  // Preserve circular sockets, but clip the four corners of rectangular
  // keels. Straight flanks stay parallel even on very long, thin ribs.
  const a=Math.abs(u),b=Math.abs(v)
  const r=p.round===2 ? u*u+v*v : Math.max(a,b,(a+b)/1.72)**2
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
  const outline=BOSS_HULL_DESIGNS[stage]
  const fortress=stage===6 || stage===12
  const iron=0x465160, shadow=0x141b2b
  const squid=stage===5, snake=stage===10
  for(let vertex=deck;vertex<points.length/3;vertex++) {
    const i=vertex*3, offset=(vertex-deck)*4
    const x=points[i]/aspect[0],y=.5-points[i+1]/aspect[1],a=Math.abs(x)
    const z=points[i+2], wall=vertex>=deck*2 && vertex<end
    const d=distance(i), roll=smooth(d/.048)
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
      // Leave the join with the animated coil full-size, below the hood.
      const hood=1-smooth((y-.37)/.24)
      const bulk=squid ? .092*spine*bell(t*1.35)+.036*shoulder
        : (.10-.037*hood)*spine*bell(t*.78)+(.064-.025*hood)*shoulder+.141*neck
      const round=Math.sqrt(smooth(d/.075))
      // Overlapping scutes stop before the moving neck and tentacle roots.
      const band=(y-.32*a)*(snake ? 14 : 19)
      const join=1-smooth(Math.abs(band-Math.round(band))/.16)
      const plate=round*ridge*(1-smooth((y-.4)/.13))
      if(z<0)points[i+2]=-.009-round*(.017+bulk+.013*ridge)-.011*plate*(1-join)
      color=mix(mix(0x371632,paint,.41+.55*round),trim,.42*ridge+.19*shoulder)
      color=mix(color,shadow,plate*join)
    } else if(elite!==undefined) {
      // Interlocking chevrons grow from the existing sternum. Preserve
      // the painted tips of the legs and pincers and the original sockets.
      const wide=elite===2 || elite===4
      const r=a/(wide ? .31 : elite===1 ? .208 : .144)
      const s=(y-(wide ? .51 : .47))/(wide ? .225 : .32)
      const belly=smooth((1.2-r*r-s*s)/.52)
      const bands=(s-.56*Math.max(0,r-.13))*(wide?2.1:3.1)
      const arc=bands-Math.floor(bands)
      const seam=1-smooth(Math.abs(arc-.13)/.13),lip=1-smooth(Math.abs(arc-.31)/.1)
      // Taper to the tips of the claws. Compress the mounts and their
      // sockets together, then cut shallow grooves between chitin plates.
      if(z<0) {
        const scale=.44+.18*bell(s*1.23)+.07*bell((r-.75)/.29)
        const relief=vertex<end ? roll*belly*(.012*seam-.006*lip) : 0
        points[i+2]=z*scale+Math.min(-z*scale*.48,relief)
      }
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
      const mount=clamp((.071-Math.abs(r-.336))/.021)*clamp((Math.cos(theta*8)-.51)*4)
      const ring=clamp((.022-Math.abs(r-.247))/.012)+clamp((.018-Math.abs(r-.133))/.011)
      if(z<0)points[i+2]=z*(.79-.32*smooth((r-.19)/.31))-roll*(.015*ring+.022*mount+.013*bell(r/.073))
      continue
    } else if(plan) {
      const px=512*(x+.5),py=512*y
      const rWing=wing(x,y),sweep=clamp((1-rWing)/.58)
      // Flat bearing surfaces with narrow bevels, a shadow gap and a
      // bright machined shoulder following each individual plate.
      let armor=0,rim=0,well=0,port=0,crown=0,joint=0
      for(const p of plan.armor) {
        const r=sectionRadius(p,px,py)
        if(r>1.5)continue
        const face=clamp((1-r)/.37)
        armor=Math.max(armor,face)
        crown=Math.max(crown,p.depth*face)
        rim=Math.max(rim,clamp(1-Math.abs(r-.65)/.15))
        joint=Math.max(joint,clamp(1-Math.abs(r-.97)/.14))
      }
      for(const p of plan.bays) {
        const r=sectionRadius(p,px,py)
        if(r>1.5)continue
        well=Math.max(well,smooth((1.28-r)/.64))
        if(r<.68) {
          const line=(py-p.y)*Math.cos(p.angle)-(px-p.x)*Math.sin(p.angle)
          const slat=.5+.5*Math.cos(line*.42)
          glow=Math.max(glow,.23*slat*slat*smooth((.68-r)/.57))
        }
      }
      for(const reactor of plan.reactors) {
        const r=Math.hypot(px-reactor.x,py-reactor.y)/reactor.radius
        port=Math.max(port,smooth((1.5-r)/.36))
        rim=Math.max(rim,bell((r-.94)/.17))
        glow=Math.max(glow,smooth((.72-r)/.23))
      }
      // Follow the deck's paired protrusions around to the lower side.
      // Otherwise their tips read as the squared end of a wafer-thin sheet.
      let tip=0
      for(const p of outline.barrels) {
        const dx=p.muzzle[0]-p.root[0],dy=p.muzzle[1]-p.root[1]
        const u=px-p.root[0],v=py-p.root[1]
        const t=clamp((u*dx+v*dy)/(dx*dx+dy*dy))
        const w=p.radius*(2.35-1.35*t)
        tip=Math.max(tip,clamp(1-((u-dx*t)**2+(v-dy*t)**2)/(w*w)))
      }
      if(z<0) {
        // A shallow leading edge opens into a swept shoulder. Each rib
        // falls away at its ends instead of copying the depth of the deck.
        const chord=capital.radial ? Math.hypot(x,y-.5) : Math.abs(y-(fortress ? .39 : .45))
        const taper=bell(chord/(capital.radial ? .35 : fortress ? .22 : .34))
        const scale=(fortress ? .38 : .47)+.24*taper
        const shoulder=.016+.011*taper+.059*sweep
        const skin=Math.max(shoulder,.012+crown*.9,.063*tip)+.006*rim-.006*joint
        const shape=vertex<end ? (1-well)*(1-port) : 0
        // A curved return under the wing, with a narrower root where the
        // blade meets the chassis. Carry it through the split wall vertices.
        const bevel=clamp(d/(.029-.013*tip))
        const lip=(.017*sweep+.009*tip)*smooth(-z/.015)
        const depth=lip*(1-bevel)+bevel*(z+skin)*.83
        // The sockets and their separate collars share the depth transform.
        points[i+2]=(z-shape*depth)*scale
      }
      const accent=bell((rWing-.56)/.19)
      color=mix(iron,paint,.08+.92*Math.max(smooth(armor*1.6),sweep))
      color=mix(color,trim,Math.max(.73*rim,.86*accent))
      color=mix(color,shadow,Math.max(.81*joint,.66*bell((rWing-.92)/.23),well*.76,port*(1-rim)))
      if(wall)color=mix(iron,paint,.26+.74*sweep)
      else {
        color=mix(color,iron,.68*(1-smooth(d/.024))*(1-sweep))
        color=mix(color,mix(iron,trim,.52*tip),tip*(1-armor))
      }
    }
    if(glow>0)color=mix(color,light,smooth(glow*3))
    out[offset]=color>>16;out[offset+1]=color>>8;out[offset+2]=color
    out[offset+3]=1+Math.round(23*glow)
  }
  return out
}
