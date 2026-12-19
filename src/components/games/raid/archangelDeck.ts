import {
  Panels, trackZ, type Point, type Surface, white, pearl, cool, seam, edge,
  slate, rubber, black, blue, cobalt, grey, lilac, red, crimson, gold, ice, amber,
} from './archangelPanels'

const guideCount=12

// Two Gottfried mounts sit above the bay doors. Train the barrels outboard
// so neither the muzzle nor the breech crosses the pilot's launch envelope.
export function battery(base:Panels,x:number,s:number) {
  const h=new Panels(),sleeves=new Panels(),barrels=new Panels()
  const dx=.28*s,dz=.095
  const y=-16
  for(const [z,r,c] of [[30,15.9,slate],[32.2,14.8,rubber],[33,13.7,edge],[34,12.7,black]]){
    base.bar([x,y,z],[x,y,z+1.6],r,c,r-.3,24)
  }
  h.hull(x,[[-29,6,34,39],[-24,12,33,43],[-14,12,33,45],[-7,10,34,43],[-5,8,35,40]],cool,grey,slate)
  h.hull(x,[[-24,4,42,44],[-20,7,43,46],[-11,6,43,46],[-7,3,42,44]],pearl,white,cool)
  h.hull(x,[[-19,3.5,45,46],[-16,4,45,47],[-12,3,45,47]],seam,rubber)
  h.bar([x-2.7,-11.85,46],[x+2.7,-11.85,46],.48,blue)
  for(const a of [-1,1]){
    const u=x+a*11
    h.bar([u-a,y,39],[u+a*1.8,y,39],4.8,slate,4.2,12)
    h.bar([u+a*1.8,y,39],[u+a*2.3,y,39],3.3,pearl,3,12)
    h.bar([u+a*2.4,y,39],[u+a*2.6,y,39],1.8,seam)
    const tube=(t:number):Point=>[x+a*5+dx*t,-9+t,38.7+dz*t]
    h.bar(tube(0),tube(10),3.7,rubber,3.2,12)
    sleeves.bar(tube(8),tube(19),2.95,cool,2.69,12)
    sleeves.bar(tube(19),tube(20),2.69,rubber,2.62,12)
    sleeves.bar(tube(20),tube(26),2.59,pearl,2.38,12)
    barrels.bar(tube(24),tube(43),2.14,slate,1.48,12)
    barrels.bar(tube(26),tube(29.5),2.28,pearl,2.22,12)
    barrels.bar(tube(29.5),tube(31),2.23,red)
    barrels.bar(tube(37),tube(38.2),1.88,edge)
    barrels.bar(tube(41),tube(47),2.1,rubber,1.95,12)
    barrels.bar(tube(46.4),tube(47.2),2.02,cool,1.98,12)
    barrels.bar(tube(47.21),tube(47.29),1.52,black,1.52,12)
    barrels.bar(tube(47.3),tube(47.35),.73,cobalt)
    for(let i=0;i<4;i++)h.bar([x+a*8,-21+i*2,43.7+i*.3],[x+a*10,-21+i*2,43.7+i*.3],.36,slate)
  }
  const turret=h.mesh('Gottfried mount')
  const tubes=barrels.mesh('Twin beam guns')
  const shroud=sleeves.mesh('Sliding sleeve')
  turret.add(shroud)
  shroud.add(tubes)
  return {turret,stow(retract:number,lower:number){
    // Two nested stages keep the muzzle inside its cradle and the breech
    // inside the armoured housing throughout retraction.
    const offset=-17.5*retract
    shroud.position.set(dx*offset,offset,dz*offset)
    tubes.position.copy(shroud.position)
    turret.position.z=-2.4*lower
  }}
}

// Recessed silos behind the bridge and a port / starboard bank above
// the main motors. Each lid has an outer seal, a hinge and a pull tab.
export function missileBays(h:Panels,lamps:Panels){
  for(const s of [-1,1]){
    const x=s*9
    h.hull(x,[[-138,6,23,26],[-134,7.5,23,27],[-101,7.5,24,27],[-97,5,23,26]],rubber,slate)
    const hatch=(u:number,v:number,z:number)=>{
      h.hull(u,[[v-3,2.3,z,z+.56],[v-2.3,2.96,z,z+.86],[v+2.6,2.96,z,z+.86],[v+3,2.3,z,z+.6]],cool,edge)
      h.bar([u-1.9,v-2.35,z+.86],[u+1.9,v-2.35,z+.86],.32,seam)
      h.bar([u-.9,v+1.6,z+.87],[u+.9,v+1.6,z+.87],.31,crimson)
    }
    for(let i=0;i<4;i++)for(const a of [-1,1])hatch(x+a*3.45,-130+i*8.2,27)
    h.hull(s*15,[[-173,10,6,15],[-168,12,8,19],[-142,12,12,19],[-139,10,13,17]],slate,pearl,cool)
    for(let i=0;i<4;i++)for(let j=-1;j<=1;j++)hatch(s*15+j*6.45,-165+i*6.6,19)
    for(let j=0;j<5;j++)lamps.bar([s*22,-131+6*j,23.6],[s*22,-128+6*j,23.85],.42,amber)
    // Aft linear gun, with a long slotted shroud and trunnion.
    const u=s*49
    h.bar([u,-97,9],[u,-97,14],9.8,rubber,9,16)
    h.hull(u,[[-107,5,13,17],[-100,7,13,22],[-91,7,13,21],[-84,3.7,13,19]],cool,pearl,slate)
    h.bar([u,-92,17],[u,-47,21],2.7,rubber,1.7)
    h.bar([u,-85,17.7],[u,-67,19.1],3.3,edge,2.65)
    h.bar([u,-52,20.6],[u,-45,21.2],2.1,slate)
    for(let j=0;j<5;j++)h.bar([u-3,-100+2*j,22-.2*j],[u+3,-100+2*j,22-.2*j],.38,seam)
  }
}

// Stencil strokes are part of the deck geometry. No font atlas or canvas
// textures to upload on the first frame of a sortie.
const glyphs:Record<string,number[][]>={
  L:[[0,6,0,0,4,0]], C:[[4,6,0,6,0,0,4,0]], A:[[0,0,0,4,2,6,4,4,4,0],[0,2.5,4,2.5]],
  M:[[0,0,0,6,2,3,4,6,4,0]], X:[[0,0,4,6],[0,6,4,0]], '-':[[.5,3,3.5,3]],
  '0':[[0,3.3,0,5,1,6,3,6,4,5,4,3.3],[4,2.7,4,1,3,0,1,0,0,1,0,2.7]],
  '1':[[.6,4.3,2.5,6,2.5,0],[.5,0,4,0]], '2':[[0,5,1,6,3,6,4,5,4,3,0,1,0,0,4,0]],
}
function stencil(h:Panels,plane:Surface,text:string,scale:number,color:number){
  for(let i=0;i<text.length;i++)for(const points of glyphs[text[i]]){
    const x=(i*5.85-(text.length-1)*2.925-2)*scale
    for(let j=2;j<points.length;j+=2){
      h.line(color,plane,x+points[j-2]*scale,points[j-1]*scale,x+points[j]*scale,points[j+1]*scale,.84*scale)
    }
  }
}

export function foredeck(h:Panels,lamps:Panels){
  // A stepped, three-piece armoured roof follows the curve of the bow.
  h.hull(0,[[1,11,19,21],[10,17,19,22.6],[42,18.4,19,21.6],[57,14,18,19.6],[64,8,16,17.4]],slate,seam)
  h.hull(0,[[3,10,21,22],[10,15.6,21,23.1],[23,16.3,20,22.7]],grey,lilac)
  h.hull(0,[[23.7,16.4,20,22.7],[42,17,20,22.1],[48,15.9,19,21.3]],lilac,grey)
  h.hull(0,[[48.7,15.6,18,21.2],[56,13.3,17,20.2],[62,8,16,18]],grey,lilac)
  const roof:Surface=(x,y)=>[x,10+y,23.19-y/32]
  h.quad(slate,roof,-13,2,26,8)
  h.quad(rubber,roof,-12.4,2.55,24.8,6.9)
  stencil(h,(x,y)=>[x,30+y,22.66-y/32],'LCAM-01XA',.53,slate)
  h.line(edge,roof,0,29,0,32,.48)
  for(const s of [-1,1]){
    for(let j=0;j<5;j++)h.quad(edge,(x,y)=>[s*x,10+y,23.29-y/32],1,3.1+j*1.23,10.8,.52)
    h.line(white,roof,s*14,15,s*14,29,.4)
    h.line(white,roof,s*14,29,s*11,32,.4)
    h.bar([s*13,46,21.7],[s*10,54,20.6],.53,seam)
    h.bar([s*6,53,20.8],[s*4,57,20.05],.5,crimson)
    // Portholes along the dark collar, and torpedo apertures under the prow.
    for(let i=0;i<7;i++){
      const y=14+i*4.25,x=s*(23.1+(y-12)/33),z=17.4-(y-12)*.053
      lamps.bar([x,y,z],[x+s*.08,y+2.45,z-.11],.39,i%4===0?amber:ice)
    }
    for(const x of [5,12]){
      const y=x===5?92:89
      h.bar([x*s,y-6,-7],[x*s,y+1,-7],3.5,edge,3.14,12)
      h.bar([x*s,y+1,-7],[x*s,y+1.3,-7],2.65,rubber,2.53,12)
      h.bar([x*s,y+1.3,-7],[x*s,y+1.45,-7],1.89,black)
    }
    h.hull(s*29,[[19,2,12,15],[25,4,12,17],[47,4,11,16],[57,2,10,13]],pearl,cool,slate)
    h.bar([s*26,28,16],[s*26,50,14.8],.42,slate)
    for(let j=0;j<3;j++)h.bar([s*27.4,26+3*j,17-j*.13],[s*30.6,26+3*j,17-j*.13],.54,seam)
  }
}

export function flightDeck(h:Panels,lamps:Panels,x:number,s:number){
  // Deep blast-door reveal. The sloping cheeks meet the deck on either side.
  h.hull(x,[[21,19,14,28.5],[26,17.5,14,27],[27,16,14,26]],cool,white)
  h.hull(x,[[26.9,15.5,15.5,25.7],[27.6,15,15.5,24.7]],slate,rubber)
  const gate:Surface=(u,v)=>[x+u,27.72,v]
  h.quad(black,gate,-14.2,16.1,28.4,7.97)
  for(const a of [-1,1]){
    const panel:Surface=(u,v)=>[x+a*u,27.81,v]
    h.quad(seam,panel,.18,16.2,12.86,7.08)
    for(let j=0;j<3;j++){
      const u=.46+j*4.25
      h.quad(slate,(u,v)=>[x+a*u,27.9,v],u,16.3,4,6.58)
      h.bar([x+a*u,28,16.4],[x+a*u,28,22.9],.13,edge)
      lamps.bar([x+a*(u+.2),27.97,23.6],[x+a*(u+3.7),27.97,23.6],.22,amber)
    }
    for(let j=0;j<5;j++)h.line(gold,(u,v)=>[x+a*u,28.02,v],2+j*2.2,17,3.2+j*2.2,18.3,.69)
    h.bar([x+a*14,27.98,17],[x+a*14,27.98,23.5],.64,rubber)
    lamps.bar([x+a*14,28.48,18],[x+a*14,28.48,22.8],.26,ice)
    h.hull(x+a*16,[[26,2.7,14,24],[30,2.5,14,21],[36,1.75,14,16.4]],white,cool,seam)
  }
  // Keep the split rail, its warning paint and the illuminated guide wells
  // below the moving shoe. Offset layers follow exactly the same incline.
  const end=[[25,17.4],[67,16.8],[141,16],[171,15.6],[183,14.5],[190,12],[195,8],[198,2]]
  for(let j=1;j<end.length;j++){
    const [a,w]=end[j-1],[b,v]=end[j]
    for(const [inset,z,c] of [[0,.1,rubber],[.58,.16,edge],[1.25,.2,grey]]){
      h.face(c,[x-w+inset,a,trackZ(a)+z],[x+w-inset,a,trackZ(a)+z],
        [x+v-inset,b,trackZ(b)+z],[x-v+inset,b,trackZ(b)+z])
    }
  }
  const plane=(z:number):Surface=>(u,v)=>[x+u,v,trackZ(v)+z]
  const paint=plane(.36)
  h.strip(x,1.61,28,193,.24,rubber)
  h.strip(x,1.07,28,193,.28,black)
  for(const a of [-1,1]){
    const at=(u:number)=>x+a*u
    h.strip(at(.85),.14,28,192,.33,cool)
    h.strip(at(1.44),.13,28,192,.33,edge)
    h.strip(at(9.72),.22,29,182,.27,slate)
    h.strip(at(10.23),.18,29,181,.29,pearl)
    h.strip(at(12.1),1.45,30,178,.25,seam)
    h.strip(at(12.1),1.11,30,178,.29,rubber)
    h.strip(at(14.02),.25,37,175,.25,lilac)
    for(let i=0;i<guideCount;i++){
      const y=32+i*12.1
      h.strip(at(12.1),1.04,y-.36,y+5.7,.32,black)
      lamps.strip(at(12.1),.61,y,y+5.25,.37,i%4===0?amber:0x5084a5)
      for(let j=0;j<4;j++)h.strip(at(12.1),1.05,y+6.44+1.26*j,y+6.99+1.26*j,.34,edge)
      h.strip(at(8.65),.7,y,y+.45,.32,white)
      h.strip(at(8.7),.35,y+1.2,y+2.65,.32,slate)
      h.strip(at(8.7),.35,y+3.1,y+4.55,.32,slate)
      if(i%2===0){
        h.strip(at(5.67),4,y+5.8,y+6.14,.26,seam)
        h.strip(at(5.67),4,y+6.14,y+6.52,.26,lilac)
      }
      for(let j=0;j<3;j++)h.strip(at(1.96),.21,y+4*j,y+4*j+2,.28,white)
    }
    for(const y of [32,95,144,180]){
      h.strip(at(5.43),2.24,y,y+5.9,.28,slate)
      h.strip(at(5.43),2,y+.32,y+5.6,.32,cool)
      for(let j=0;j<4;j++)h.strip(at(5.43),1.53,y+.91+j*1.2,y+1.54+j*1.2,.38,rubber)
    }
    for(const y of [63,110,132,161]){
      h.line(white,paint,2.45*a,y+4,7.55*a,y,1.22)
      h.line(gold,paint,2.45*a,y+6.25,7.55*a,y+2.25,.74)
    }
    // A two-part bay number, divided by the actual rail.
    stencil(h,(u,v)=>paint(5.55*a+u,73+v),a===-1?'0':s===1?'1':'2',1.36,white)
    for(let i=0;i<4;i++){
      const u=(2.7+i*1.74)*a
      h.line(gold,paint,u,83,u+a,85,.92)
    }
    for(const y of [38,89,121,166]){
      h.line(slate,paint,14.85*a,y,16.9*a,y+3,.31)
      h.line(slate,paint,16.9*a,y+3,18.1*a,y+3,.31)
    }
  }
  for(let i=0;i<40;i++)h.strip(x,.54,30+i*4,30.92+i*4,.33,seam)
}

// A single draw range per lane reveals the lights in firing order. Leave
// the unoccupied side on its dim blue parking lamps in a solo sortie.
export function guideLights(x:number){
  const guides=new Panels()
  for(let i=0;i<guideCount;i++)for(const a of [-1,1]){
    const y=32+i*12.1
    guides.strip(x+a*12.1,.78,y,y+5.25,.445,0xffffff)
    guides.strip(x+a*14.52,.22,y,y+10,.445,0xffffff)
  }
  const lights=guides.mesh('Catapult approach lights',true)
  const vertices=lights.geometry.getAttribute('position').count/guideCount
  return {lights,illuminate(progress:number,color:number){
    lights.visible=progress>0
    if(!lights.visible)return
    lights.material.color.setHex(color)
    lights.geometry.setDrawRange(0,Math.ceil(progress*guideCount)*vertices)
  }}
}
