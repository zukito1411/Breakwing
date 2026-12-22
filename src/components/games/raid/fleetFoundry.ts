import { Color, type Group, type BufferGeometry } from 'three'
import { Armor } from './mechArmor'

// Hulls are assembled in the existing flight skeleton's local units. All
// optics and overlays are part of the rigid panel, never extra draw calls.
export type Frame = 'kiln'|'mantis'|'cirrus'|'hound'|'loom'|'kestrel'|'tide'|'vesper'
const schemes = {
  // lacquer, secondary, trim, emitter, ceramic, alloy
  kiln:    [0xe95213,0x384356,0xffbe32,0x9afffa,0xf6e2bf,0x7c8994],
  mantis:  [0x524097,0x242144,0xb7ef3b,0xdbff69,0xbcb4ed,0x756e9d],
  cirrus:  [0x098eac,0x204074,0xffac34,0x8afffc,0xf2fcff,0x829bb5],
  hound:   [0x862243,0x261f39,0xff6945,0xffc94c,0xffddb1,0x805368],
  loom:    [0x583ac0,0x192759,0x29dcef,0x92ffff,0xf9f1ff,0x7d88bf],
  kestrel: [0xd33230,0x31283d,0x62f4e5,0xc4fff1,0xffeee0,0xb98c87],
  tide:    [0x008375,0x103547,0x90f965,0x7bffbc,0xccf9e9,0x598891],
  vesper:  [0xc92144,0x351831,0xf7a752,0xff7e78,0xffead1,0xb1716b],
}
const voidPaint=0x090e1c, steel=0x465162, lamp=0xfaffff
type Outline=[number,number][]
const pair=[-1,1]
function mirror(a:Armor,s:number){
  return (tint:number,z:number,d:number,points:Outline,slope=0)=>
    a.plate(tint,z,d,points.map(([x,y])=>[x*s,y]),.13,s*slope)
}
// Stepped lens barrels with a recessed inner gasket, hot lens and sight dot.
function optic(a:Armor,x:number,y:number,z:number,r:number,light:number,rim:number,sides=12){
  a.socket(x,y,z,r,[[1,.4,voidPaint],[1,0,rim],[.87,-.15,steel],[.76,-.14,voidPaint],
    [.7,-.04,voidPaint],[.57,-.09,light],[.36,-.21,light],[.16,-.24,lamp]],sides)
}
function rivet(a:Armor,x:number,y:number,z:number,r=.59){
  a.tube(steel,[x,y,z+.8],[x,y,z-.2],r,r,6)
  a.tube(voidPaint,[x,y,z],[x,y,z-.28],r*.46,r*.46,6)
}
export function cockpit(id:Frame){
  const a=new Armor(1.65),[p,q,t,l,w,m]=schemes[id],b=voidPaint
  const width=id==='kiln'?31:id==='mantis'?23:id==='tide'?21:26
  const rad=width/2
  a.tube(steel,[0,-4,0],[0,6,0],6,8)
  a.curve(q,[[1,12,14,0,2],[5,width-4,22],[12,width,26],[21,width-1,25],[26,width-6,20,0,2],[29,10,12,0,4]],.78)
  a.hull(b,[[4,9,11,0,-6],[10,width-5,14,0,-7],[20,width-3,14,0,-7],[24,width-8,10,0,-6]])
  for(const s of pair){
    const tile=mirror(a,s)
    // External gimbal, rotating collar and the numbered heat sink bars.
    for(const [d,r,c] of [[-3,6.8,b],[.3,5.9,m],[1.4,4.8,q],[2.1,3.4,p],[2.7,1.6,t]]){
      a.tube(c,[s*(rad+d-1),14,2],[s*(rad+d+1),14,2],r,r*.94,12)
    }
    tile(p,-8,6,[[rad-6,4],[rad,8],[rad,16],[rad-3,13],[rad-7,6]])
    for(let j=0;j<3;j++)a.block(j===2?t:m,s*(rad-4),7+j*1.8,-11.1,3.75,.85,1)
    tile(m,9,4,[[2,6],[rad-4,8],[rad-3,18],[2,24]])
    for(let j=0;j<3;j++)a.block(b,5*s,10+j*3,11.4,4,1.55,1.3)
    a.block(l,s*4,19,11.3,3,1.2,2)
  }
  if(id==='kiln'){
    // Cast foundry helm. Three infrared ports behind a wide welding shield.
    a.hull(p,[[19,31,27,0,-2],[24,33,30,0,-2],[30,25,21],[31,22,17]])
    a.block(b,0,16,-13.4,29,11,6)
    a.block(t,0,21.5,-16.4,30,2.3,4.4)
    for(const s of [-1,0,1])optic(a,s*8.8,16,-17,4.05,l,m,8)
    a.hull(w,[[1,12,11,0,-7],[4,16,13,0,-9],[10,19,12,0,-10]])
    for(let i=-2;i<=2;i++)a.block(q,i*2.6,7.5,-16,1.35,4.5,1.6)
    for(const s of pair)for(let j=0;j<3;j++)a.block(q,s*(7+j*2),26,-14,.95,3,2.4)
  }else if(id==='mantis'){
    // Insect carapace over paired compound sensors and split mandibles.
    for(const s of pair){
      const f=mirror(a,s)
      f(p,-12,7,[[.5,27],[7,31],[15,25],[11,21],[1,16]])
      f(l,-16,2,[[2,14],[11,20],[9,14],[4,10]])
      f(w,-13,5,[[6,9],[12,15],[10,5],[2,-3],[3,4]])
      for(let j=0;j<3;j++)rivet(a,s*(4+j*2.5),14+j*1.6,-17,.51)
      a.profile(p,s*10,4,[[0,24],[13,20],[24,43],[16,36],[6,33]])
      a.profile(t,s*10,4.3,[[12,29],[21,40],[15,28]])
    }
    a.hull(q,[[2,1,1,0,-15],[12,5,7,0,-15],[27,3,6,0,-13]])
  }else if(id==='cirrus'){
    a.curve(w,[[19,28,28,0,-1],[24,29,27],[29,24,24,0,3],[32,14,16,0,6]],.76)
    a.plate(p,-14,5,[[-15,20],[-10,25],[10,25],[15,20],[6,18],[0,14],[-6,18]])
    a.plate(l,-14.7,2,[[-12,18],[0,12],[12,18],[7,11],[0,9],[-7,11]])
    a.hull(w,[[2,2,3,0,-12],[9,10,10,0,-13],[14,6,13,0,-14]])
    for(const s of pair){
      a.profile(w,13*s,4,[[0,21],[22,35],[31,36],[14,17],[4,10]])
      a.profile(t,13*s,4.5,[[5,18],[24,31],[16,22]])
      rivet(a,s*9,22,-16.5)
    }
    a.profile(q,0,4,[[0,26],[21,39],[13,25]])
  }else if(id==='hound'){
    // Long tracking snout with a mechanical lower jaw and paired ears.
    for(const s of pair){
      const f=mirror(a,s)
      f(p,-8,12,[[1,21],[5,27],[17,43],[14,22],[10,16]])
      f(t,-14.4,1,[[8,25],[15,39],[11,24]])
      f(w,-13,5,[[1,18],[13,22],[15,19],[4,14]])
      f(l,-15,1.6,[[3,13],[13,17],[10,13],[4,10]])
      f(p,-9,7,[[5,6],[16,13],[18,3],[12,6],[6,0]])
      for(let i=0;i<3;i++)f(w,-16,3,[[3+i*2,9],[5+i*2,10],[4+i*2,4+i]])
    }
    a.hull(q,[[1,9,13,0,-10],[6,13,17,0,-11],[12,14,17,0,-13],[18,6,9,0,-11]])
    optic(a,0,10,-21,2.9,t,m,6)
  }else if(id==='loom'){
    // Split orbital crown, a telescope and two parallax finders.
    for(const s of pair){
      const f=mirror(a,s)
      f(w,-4,14,[[4,6],[11,13],[10,25],[4,31],[8,39],[15,29],[17,12],[10,3]])
      f(p,-11,2,[[11,12],[15,17],[14,26],[8,33],[12,23]])
      optic(a,10*s,10,-12.3,3,l,p)
    }
    optic(a,0,16,-14,10.3,l,w,8)
    optic(a,0,16,-17,4.3,t,p,10)
    a.block(t,0,28,-10,3,6,3)
    a.hull(w,[[0,5,6,0,-6],[5,13,11,0,-7],[8,7,10,0,-7]])
  }else if(id==='kestrel'){
    a.hull(p,[[18,28,28,0,-3],[24,28,24,0,-2],[30,16,24,0,2]])
    a.profile(w,0,5,[[-17,21],[-11,31],[17,43],[11,34],[22,35],[6,24]])
    a.plate(b,-16,4,[[-14,20],[14,20],[10,14],[0,9],[-10,14]])
    for(const s of pair){
      mirror(a,s)(l,-18,1.3,[[1,16],[13,19],[9,16],[1,13]])
      mirror(a,s)(w,-11,6,[[7,6],[13,16],[16,2],[12,5],[6,1]])
    }
    a.hull(p,[[1,1,2,0,-18],[10,11,12,0,-16],[18,5,10,0,-14]])
  }else if(id==='tide'){
    // Pressure bell with a horizontal lidar band and off-axis mast.
    a.curve(p,[[18,24,24],[24,23,23],[28,18,20],[30,10,15]],.97)
    a.curve(b,[[9,19,17,0,-5],[13,25,21,0,-6],[20,24,20,0,-6],[22,17,17,0,-5]],.65)
    for(const d of [12,15,18])a.block(d===15?lamp:l,0,d,-16,19-(d===15?0:4),1.35,1.7)
    a.tube(m,[11,17,0],[12,35,6],1.32,.75)
    a.block(t,12,34,6,2,5,2)
    for(const s of pair)optic(a,5*s,6,-12,3.3,t,w)
  }else{
    // Reversible cockpit, forward half. Ribbed cooling mantle over a
    // vertical stack of rangefinders. Paired periscopes face aft.
    for(const s of pair){
      const f=mirror(a,s)
      f(p,-8,10,[[1,20],[3,30],[12,26],[16,14],[8,6],[7,17]])
      f(t,-13.1,1.5,[[5,21],[6,27],[12,23],[13,17],[10,20]])
      f(w,-12,5,[[5,3],[11,10],[14,11],[9,1],[5,-1]])
    }
    for(const y of [6,13,20])optic(a,0,y,-14,y===13?4.9:3.25,l,t,8)
    a.profile(t,0,3,[[-12,24],[-7,33],[10,30],[13,24]])
  }
  return a
}

export function sternSight(){
  const a=new Armor()
  a.hull(0x43102c,[[-9,14,15],[-4,24,21],[6,25,20],[11,17,16]])
  for(const s of pair){
    optic(a,s*5,1,-10,5.6,0xff7758,0xffbf68,10)
    a.block(0xffede4,s*6,-5,-10,8,1.7,1.8)
    a.block(0xe72a44,8*s,8,-1,6,4,13)
  }
  return a
}

// Each pilot has a different reactor bay and shoulder line. Section heights
// are measured up from the belt. Preserve clear space for the rifle stock.
export function cuirass(id:Frame){
  const a=new Armor(1.38),[p,q,t,l,w,m]=schemes[id],b=voidPaint
  const tall=id==='tide'?6:0
  a.hull(q,[[-5,23,19],[7,29,21],[22,49,34],[32,52,33],[39+tall,37,24]])
  a.curve(b,[[36,16,16],[41+tall,15,16],[49+tall,12,13]])
  for(let i=0;i<3;i++){
    a.hull(i===0?m:q,[[i*5-3,21+i*3,13,0,-6-i*2],[i*5+1,25+i*3,15,0,-6-i*2]])
    a.tube(m,[0,41+i*2+tall,0],[0,42+i*2+tall,0],8.2)
  }
  const tank=id==='kiln', hunter=id==='hound', stealth=id==='mantis'
  const sweep=tank?0:stealth?9:hunter?5:id==='kestrel'?10:id==='vesper'?-5:3
  for(const s of pair){
    const f=mirror(a,s)
    a.tube(steel,[s*15,32+tall,0],[s*32,32+tall,0],10,7)
    a.tube(m,[s*10,2,0],[s*20,23,1],3.3,4)
    a.tube(b,[s*12,5,-9],[s*17,21,-11],2)
    f(id==='cirrus'||id==='loom'?w:p,-18,12,[[7,19],[23,15+sweep],[31,28+sweep],[25,39+tall],[9,38],[3,32]],.29)
    f(tank?w:m,-24,3,[[6,34],[24,40+tall],[28,37+tall],[10,30]],.29)
    f(b,-26,2,[[11,22],[24,21+sweep],[28,30+sweep*.6],[13,29]],.29)
    for(let j=0;j<3;j++){
      const y=22.65+2.3*j
      f(j===0?l:m,-27.1,1.8,[[13,y],[23,y+sweep*.8],[24,y+1.2+sweep*.8],[13,y+1.1]],.29)
    }
    f(hunter?w:t,-23.1,4,[[11,16],[24,13+sweep],[27,19+sweep],[14,20]],.25)
    f(p,11,7,[[8,4],[20,10],[24,27],[12,36],[6,19]])
    for(let k=0;k<3;k++)a.block(k?m:t,15*s,14+4*k,15,8,2,1.1)
    a.curve(m,[[27,6,8,s*16,6],[38+tall,6,7,s*14,6],[44+tall,4,6,s*12,5]])
    for(let i=0;i<4;i++)a.block(i===1?l:steel,s*(12+i),8+i*2.9,-13-i*.9,3.8,1.45,3.1)
  }
  if(tank){
    a.block(b,0,24,-17,25,25,11)
    optic(a,0,24,-23,11,0xffb128,p,10)
  }else if(id==='loom'||id==='tide'){
    const r=id==='tide'?9:12
    optic(a,0,25,-20,r,l,w,id==='loom'?6:18)
    for(const s of pair)optic(a,s*11,14,-18.3,3,l,m)
    for(let i=-1;i<2;i++)a.block(i?t:w,4*i,10,-18,2.8,9,4)
  }else if(id==='vesper'){
    a.hull(p,[[3,6,8,0,-12],[17,22,15,0,-16],[33,19,17,0,-18],[40,9,10,0,-11]])
    for(const s of pair){
      optic(a,6*s,26,-26,5.5,l,t,8)
      a.block(w,4*s,15,-23,3,8,2)
      a.block(p,s*13,26,16,7,27,9)
      a.block(t,s*12,18,21,2,8,3)
    }
    // Proud central rail between the two ranging lenses. Its lower fastener
    // is recessed so the waist can tuck under it in artillery stance.
    a.tube(m,[0,16,-21],[0,29,-33],2.4,2.6,8)
    a.tube(l,[0,16,-23],[0,29,-35],.85,1.1,8)
    a.block(q,0,18,17,20,22,7)
    for(let i=0;i<4;i++)a.block(i===3?l:m,0,13+i*3,21,13,1,2)
  }else{
    for(const s of pair){
      const f=mirror(a,s)
      f(hunter?w:p,-20,11,[[1,6],[10,21],[12,33],[5,41],[1,31]],.19)
      f(q,-26,3,[[1,9],[9,22],[6,35],[1,30]],.19)
      f(l,-27.7,1.3,[[2,15],[6,22],[5,30],[2,27]],.19)
      if(stealth||hunter)f(p,-21,6,[[5,5],[20,14],[23,19],[9,15]])
    }
    if(!stealth)optic(a,0,30,-26,hunter?5.1:4.8,t,m,8)
  }
  return a
}
export function blastDoor(){
  const a=new Armor(1.15)
  for(const s of pair){
    mirror(a,s)(0xe95416,-1,5,[[1,-8],[10,-5],[13,10],[1,13]])
    for(let i=0;i<3;i++)a.block(i===0?0x9dffff:voidPaint,6*s,i*4-3,-3.7,7,1.9,1.4)
  }
  return a
}

export function guard(id:Frame){
  const a=new Armor(1.3), [p,q,t,l,w,m]=schemes[id],b=voidPaint
  const [x,y]=id==='tide'?[12,0]:id==='vesper'?[9,0]:[1,0]
  a.curve(b,[[-10,17,19,x],[0,22,25,x],[9,17,21,x]],.78)
  a.tube(m,[x,0,-14],[x,0,12],7,8,12)
  const forms:Record<Frame,Outline>={
    kiln:[[-10,-8],[16,-12],[24,-6],[24,15],[17,22],[-6,20],[-11,11]],
    mantis:[[-8,-3],[10,-11],[31,19],[29,31],[18,17],[2,14],[-8,8]],
    cirrus:[[-8,-7],[10,-12],[28,-5],[40,15],[14,13],[1,18],[-7,13]],
    hound:[[-8,1],[2,-13],[16,-6],[28,-14],[25,1],[35,21],[18,17],[18,30],[-4,12]],
    loom:[[-7,-8],[11,-12],[26,0],[27,12],[15,25],[2,14],[-8,11]],
    kestrel:[[-7,-4],[4,-11],[15,-8],[37,24],[14,19],[-7,7]],
    tide:[[-13,1],[-1,-9],[13,-7],[21,5],[14,14],[-8,13]],
    vesper:[[-10,9],[-4,-6],[12,-12],[22,-4],[17,15],[8,22],[-5,18]],
  }
  const shell=forms[id]
  const armor=id==='cirrus'||id==='tide'||id==='loom'?w:p
  const stamp=(col:number,z:number,d:number,f:number,dy=0)=>a.plate(col,z,d,shell.map(([u,v])=>[x+6+(u-6)*f,v*f+y+dy]),.14,.115)
  stamp(q,0,24,1)
  for(const sign of pair){
    stamp(m,sign*11.85,4,.98)
    stamp(armor,sign*14,4,.93,1)
    stamp(q,sign*16,1.7,.76)
    stamp(armor,sign*17,1.8,.7)
  }
  optic(a,x+4,1,-18,id==='kiln'?8:6.3,l,t,id==='loom'?6:12)
  for(let i=0;i<3;i++){
    a.block(i===0?t:q,x+i*3,10,-18,1.3,3.4,2)
    a.block(i===0?l:q,x+5,2+i*3,19,9+i*1.2,1.5,3)
  }
  if(id==='kiln'||id==='vesper'){
    for(const z of [-6,0,6])a.tube(m,[x+13,13,z],[x+13,24,z],2.45,2.3)
  }
  if(id==='hound'||id==='mantis'||id==='kestrel'){
    a.profile(t,x+12,3,[[-11,12],[4,20],[25,28],[14,14],[5,8]])
  }
  if(id==='loom'||id==='cirrus')a.plate(t,-16,2,[[13,11],[16,15],[23,9],[21,6]])
  for(const d of [-1,1])rivet(a,x+d*5,6,-17.8)
  return a
}

export function turbine(id:Frame){
  const a=new Armor(1.1),[p,q,t,l,w,m]=schemes[id],b=voidPaint
  a.hull(q,[[-24,23,13,0,6],[-10,38,28,0,7],[9,35,30,0,7],[19,25,19,0,5]])
  for(const s of pair){
    a.tube(steel,[5*s,0,7],[24*s,0,7],7,6,10)
    a.hull(p,[[-20,12,11,12*s,9],[0,16,21,13*s,9],[18,14,16,12*s,9],[23,6,10,10*s,10]])
    for(const [z,r,c] of [[15,7,b],[20,6.5,m],[22,5,b],[22.8,3.4,l]])a.tube(c,[s*11,2,z-2],[s*11,2,z+1],r,r,12)
    for(let j=0;j<4;j++)a.block(j===0?t:m,s*11,-7-j*2.9,18-j*.75,9,1.37,2.5)
    if(id==='mantis'||id==='tide'){
      const h=id==='mantis'?63:96
      mirror(a,s)(q,10,12,[[7,1],[12,-h],[23,-h*.6],[22,8],[14,17]])
      mirror(a,s)(p,16,5,[[12,-1],[14,-h*.9],[23,-h*.58],[21,2]])
      mirror(a,s)(t,19,1.2,[[15,-14],[15,-h*.66],[18,-32],[18,-13]])
      if(id==='mantis'){
        mirror(a,s)(w,14,6,[[16,10],[24,4],[47,61],[33,54]])
        mirror(a,s)(p,17,3,[[23,18],[41,55],[34,50]])
      }
    }
  }
  a.block(q,0,0,19,9,29,6)
  for(let j=0;j<5;j++)a.block(j===2?t:l,0,9-4*j,22,4,1.8,1.65)
  return a
}

// Bilateral construction: these parts sit on mirrored pivots. Each has
// separate dorsal and ventral skins, an exposed spar and an inset light.
export function foil(id:Frame,part:string){
  const a=new Armor(.93),[p,q,t,l,w,m]=schemes[id],b=voidPaint
  function skin(path:Outline,color:number,trim:number,depth=8,z=0){
    const x=path.reduce((v,c)=>v+c[0],0)/path.length
    const y=path.reduce((v,c)=>v+c[1],0)/path.length
    const inset=(n:number):Outline=>path.map(([u,v])=>[x+(u-x)*n,y+(v-y)*n])
    a.plate(q,z,depth,path)
    for(const s of pair){
      a.plate(color,z+s*depth*.49,depth*.31,inset(.965))
      a.plate(trim,z+s*depth*.66,depth*.126,inset(.79))
      a.plate(color,z+s*depth*.72,depth*.11,inset(.72))
    }
  }
  function line(x:number,y:number,u:number,v:number,r=1.5,c=l,z=6.3){
    for(const s of pair)a.tube(c,[x,y,z*s],[u,v,z*s],r,r*.56,6)
  }
  function hinge(x=0,y=0,r=6.1){
    a.tube(m,[x,y,-6],[x,y,6],r,r,10)
    optic(a,x,y,-6,r,l,t,10)
    a.tube(q,[x,y,6],[x,y,7.5],r*.82)
    a.tube(l,[x,y,7.5],[x,y,8],r*.43)
  }
  if(id==='kiln'){
    const n=part==='middle'?112:part==='upper'?135:127
    skin([[-3,-4],[n*.44,-6],[n-18,-5],[n,3],[n-15,11],[n*.37,12],[9,8]],p,t,6)
    line(16,3,n-14,3,2.45,b,4.7);line(19,3,n-19,3,1.4,l,5.7)
    for(const x of [28,37,46,55])a.block(m,x,3,0,3,17,10)
    skin([[n-31,7],[n-12,7],[n-27,17],[n-55,17]],w,p,3)
    hinge()
  }else if(id==='cirrus'){
    if(part==='arch'){
      skin([[-6,-4],[24,2],[78,17],[71,37],[37,31],[4,13]],w,p,13)
      line(7,5,61,25,3,p,10);hinge();hinge(59,26,9)
    }else if(part==='fan'){
      // Crescent hydrofoil with a large cutaway and four control vanes.
      skin([[-8,-8],[3,16],[25,19],[72,0],[87,-28],[95,-87],[83,-149],[65,-177],[71,-98],[57,-53],[26,-33]],w,p,9)
      skin([[8,4],[44,-15],[60,-49],[48,-69],[10,-32]],p,w,7)
      for(let i=0;i<4;i++){
        const x=8+13*i,y=-17-9*i,n=85+14*i
        skin([[x,y],[x+17,y+3],[x+16,y-n*.61],[x-4,y-n],[x+3,y-n*.48]],i===0?t:w,p,5,2*i-3)
        line(x+7,y-10,x+8,y-n*.62,1.48,q,4.4)
      }
      line(8,8,64,-11,1.8,t,7);line(73,-36,82,-92,2.4,p,7);hinge()
    }else{
      skin([[-9,8],[7,19],[29,-13],[22,-89],[4,-130],[-4,-70]],p,w,10)
      line(7,-17,7,-103,2.4,l,7.96);hinge()
    }
  }else if(id==='hound'){
    if(part==='sail'){
      skin([[-4,-6],[7,14],[39,27],[73,38],[106,26],[129,4],[137,-29],[111,-7],[81,3],[39,-9]],p,t,11)
      for(let i=0;i<3;i++){
        const x=24+i*26
        skin([[x,10],[x+16,13],[x+38,-23-i*7],[x+6,-6]],i===2?w:q,p,5)
      }
      line(9,4,69,27,2.7,t,8.1);line(76,27,113,10,2.3,t,8.1)
    }else{
      skin([[-4,0],[9,9],[53,3],[84,-23],[100,-65],[77,-40],[28,-18]],q,p,8)
      skin([[14,-4],[39,-10],[67,-55],[38,-31]],p,w,7)
      line(19,-6,69,-24,2,l)
    }
    hinge()
  }else if(id==='loom'){
    if(part==='yoke'){
      skin([[-10,-8],[8,-16],[35,0],[40,37],[30,47],[17,22],[-12,17]],p,t,12)
      hinge(18,12,11)
    }else if(part==='dragoon'){
      // Two crescent outriggers around a narrow linear accelerator.
      for(const s of pair){
        mirror(a,s)(p,0,7,[[1,6],[11,22],[15,63],[7,105],[2,120],[6,63]])
        for(const z of [-3.5,3.5])mirror(a,s)(w,z,1.2,[[6,20],[12,38],[13,65],[6,88],[9,54]])
      }
      a.tube(m,[0,0,0],[0,119,0],4,2)
      line(0,13,0,106,2,l,3.1)
      a.tube(l,[0,116,0],[0,124,0],2.4,1.5);hinge(0,11,5)
    }else{
      const spar=part==='spar'
      skin([[-7,-1],[6,-3],[spar?13:6,50],[spar?10:4,105],[0,spar?128:91],[-6,53]],spar?w:p,t,5)
      line(-2,6,0,83,1.4,t,4);hinge()
    }
  }else if(id==='kestrel'){
    skin([[-8,-8],[13,13],[60,17],[103,3],[79,-2],[65,-11],[12,-17]],p,w,9)
    skin([[34,-2],[67,-3],[86,-39],[59,-24]],q,t,5)
    line(11,8,86,6,2,l,7);hinge()
  }else if(id==='tide'){
    skin([[-8,20],[-2,42],[14,21],[11,-15],[18,-55],[3,-105],[-3,-31]],p,t,15)
    skin([[-5,22],[-13,-17],[-9,-63],[-22,-90],[-25,-36],[-14,23]],w,q,11)
    line(3,23,6,-72,2.8,l,11.3)
    for(let j=0;j<3;j++)a.block(m,3,-11-j*5,0,19,2.1,24)
    hinge(0,0,10)
  }else if(id==='vesper'){
    a.tube(q,[0,1,0],[0,-72,0],6,3.3,10)
    for(const s of pair){
      const f=mirror(a,s)
      f(p,0,9,[[0,5],[10,-5],[16,-19],[9,-43],[6,-64],[3,-49],[6,-18]])
      for(const z of [-4.6,4.6])f(t,z,2,[[6,-7],[12,-19],[7,-39],[8,-19]])
    }
    for(const y of [-44,-57,-66])a.tube(m,[0,y,0],[0,y-3,0],5.2,4.6)
    a.tube(l,[0,-71,0],[0,-75,0],3.5,2.8)
    line(0,-25,0,-65,1.7,l,4);hinge()
  }
  return a
}

// Preserve sockets, hand grips, animated edges and deliberate face shading
// on the lower frames while switching their ceramic and metallic finishes.
export function finishFrame(root:Group,id:Frame){
  const [p,q,t,l,w,m]=schemes[id].map(c=>new Color(c))
  const mainWhite=['cirrus','kestrel','vesper','tide'].includes(id)
  const recolor=/^(waist|boot|heel|arm|elbow|knee|thigh|apron|rail|hipRails|hipGuard|hand|shield|guard|swordIII|drive|rack|fatum|fatumCannons|saber|talons|buster|hipFang\d|shieldFang\d|rifleBrace|lash|sheathed)$/
  root.traverse(node=>{
    const g=node.userData.panel as BufferGeometry|undefined
    if(!g || !recolor.test(node.name))return
    const shade=g.attributes.color
    const plate=mainWhite?w:(node.name==='thigh'||node.name==='hand'?m:p)
    for(let j=0;j<shade.count;j++){
      const r=shade.getX(j),v=shade.getY(j),b=shade.getZ(j),hi=Math.max(r,v,b)
      if(hi<.067)continue
      const c=v>r*2&&v>b*1.1?l:r>v*1.65&&r>b*2?(v>b*3&&v>.095?t:mainWhite?p:t):
        b>r*1.84?(hi>.24?p:q):hi>.49?plate:hi>.25?m:q
      const h=c===q||c===m?.61+hi*.61:c===l?1:.34+.7*hi
      shade.setXYZ(j,c.r*h,c.g*h,c.b*h)
    }
  })
}
