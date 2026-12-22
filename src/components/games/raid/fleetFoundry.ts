import { Color, type Group, type BufferGeometry } from 'three'
import { Armor } from './mechArmor'

// Hulls are assembled in the existing flight skeleton's local units. All
// optics and overlays are part of the rigid panel, never extra draw calls.
export type Frame = 'kiln'|'mantis'|'cirrus'|'hound'|'loom'|'kestrel'|'tide'|'vesper'
const schemes = {
  // lacquer, secondary, trim, emitter, ceramic, alloy
  kiln:    [0x1646a5,0x162743,0xffb929,0x50f5ff,0xf7faff,0x9daeca],
  mantis:  [0x35477c,0x111d36,0xd7ae4c,0x6bffca,0xf5f8ff,0x9eacc2],
  cirrus:  [0x2059b4,0x162f5c,0xe5ad47,0x94edff,0xfcfdff,0x9db4d3],
  hound:   [0x99213a,0x28192a,0xe5a546,0x73ffbd,0xfff9f6,0xb6a3af],
  loom:    [0x143889,0x101d39,0xf3b943,0x5df5ff,0xf9fbff,0x99aecc],
  kestrel: [0xc52135,0x29243d,0xffbb3e,0x5effcc,0xfff9f6,0xaeb5c7],
  tide:    [0x175abc,0x122853,0xffba35,0x60ffbe,0xf6fbff,0x98b1cc],
  vesper:  [0xc21333,0x281d35,0xfcbc3a,0x74eaff,0xfffcfa,0xb5b3c3],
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
// The optic trench, mask and cheek rails have separate sections so that
// the face keeps its expression through a bank and in side profile.
const bone=0xf9fcff, cool=0xd2deec, shadow=0x8698b4, gold=0xffbd32, sun=0xffec89, ruby=0xcb1938
type Crown={tip:[number,number], root:[number,number], blade:number, winglet:number, lens:number, jaw:number}
const crowns:Record<Frame,Crown>={
  kiln:   {tip:[25,36],root:[12,25],blade:gold,winglet:0xe23825,lens:0x2ffff2,jaw:0xbd1624},
  mantis: {tip:[19,40],root:[12,26],blade:bone,winglet:0x325599,lens:0x63ffbf,jaw:0x172655},
  cirrus: {tip:[30,34],root:[14,24],blade:gold,winglet:bone,lens:0x41ffcb,jaw:ruby},
  hound:  {tip:[23,39],root:[10,26],blade:0xc52343,winglet:gold,lens:0x55ff9c,jaw:0x882036},
  loom:   {tip:[32,36],root:[18,24],blade:gold,winglet:0x143d8e,lens:0x70fffb,jaw:ruby},
  kestrel:{tip:[26,31],root:[11,24],blade:bone,winglet:0xd22537,lens:0x6affbe,jaw:0xa4192d},
  tide:   {tip:[28,35],root:[16,23],blade:bone,winglet:0x2660c9,lens:0x45ff9e,jaw:ruby},
  vesper: {tip:[29,31],root:[17,23],blade:bone,winglet:gold,lens:0x5beaff,jaw:ruby},
}
export function cockpit(id:Frame){
  const a=new Armor(1.65), [p,q,t,,w,m]=schemes[id], b=voidPaint
  const {tip:[tx,ty],root:[rx,ry],blade,winglet,lens,jaw}=crowns[id]
  const knight=id==='hound', shadowMask=id==='mantis', double=id==='loom'||id==='kiln'
  const rim=knight?0x57162e:shadowMask?q:cool
  const cheek=knight?0xa61430:shadowMask?0x243965:w
  const sideCap=id==='tide'||id==='kestrel'||id==='loom'
  // Recess a graphite skull behind the ceramic helmet, with an exposed
  // neck bearing so a moving chin never leaves an empty space under it.
  a.tube(steel,[0,-6,0],[0,7,0],6,8,12)
  a.curve(b,[[1,12,16,0,-2],[6,21,23,0,-2],[14,25,27,0,-2],[22,24,23,0,-1],[27,16,16]],.78)
  a.curve(rim,[[5,19,15,0,5],[9,26,21,0,4],[20,28,23,0,3],[26,23,20,0,4]],.86)
  a.curve(knight?p:w,[[16,26,17,0,6],[21,29,24,0,3],[25,27,25,0,2],[29,20,21,0,3],[31,11,15,0,4],[31.8,6,8,0,4]],.9,20)
  a.hull(b,[[7,14,10,0,-9],[14,22,12,0,-10],[21,24,11,0,-10],[25,18,9,0,-9]],.48)
  // Keel of the breath mask. Faceted planes extend forward from each
  // cheek to the central ridge, with a separate projecting chin lock.
  for(const s of pair){
    const f=mirror(a,s)
    a.wrap(s,[bone,shadowMask?cool:w,shadow,steel],[
      [[0,14,-20.4],[2,13.3,-19.6],[5.4,12.2,-17.7],[7.8,13,-15.5],[10,14,-11]],
      [[0,10,-21.5],[2.5,10,-20.3],[6.5,10.6,-17.8],[8,11,-15.5],[10,12,-10]],
      [[0,6,-20.5],[2,6,-19.8],[5.7,6.7,-17.7],[7,8,-15.2],[9,9,-10]],
      [[0,2,-18.8],[1.9,2,-18.2],[3.7,3.1,-16.4],[5,4,-15],[7,6,-11]],
    ])
    // Each face has its own lower silhouette as well as a different crown.
    // Fit the respirator, tusks and cheek locks against the sloping mask.
    if(shadowMask){
      a.wrap(s,[0x263857,q,b],[
        [[0,13,-21],[2,12.7,-20.9],[5.8,11.4,-18.7],[7.8,12.3,-16.6]],
        [[0,9,-23],[2,9,-22.4],[5.5,8.4,-19.8],[7,8.6,-16.9]],
        [[0,1,-20.5],[1.8,1.5,-20.2],[3.8,3.7,-17.9],[6.2,5,-16.7]],
      ])
      for(let j=0;j<3;j++)f(j?m:lens,-23.6,.64,[[2.3,6+j*1.5],[5.5,7.9+j*1.3],[5.2,8.5+j*1.3],[2.4,6.68+j*1.5]],.49)
      f(w,-18.2,2.1,[[5,3],[9,13],[10,9],[8,5],[4.8,-1]],.085)
    }else if(knight){
      f(q,-20.6,1.4,[[1.9,5],[5,12.6],[8.3,12.9],[5.5,6]],.31)
      f(t,-21.8,2,[[3.8,7.8],[5.8,11.4],[7.2,10.3],[4.3,1.4]],.31)
      f(p,-19.5,2,[[6.5,8],[12,15],[10,6],[7.1,-.8]],.13)
      a.spike(t,[s*12.3,19,0],[s*19,36,10],4,5)
    }else if(id==='vesper'){
      f(t,-21.3,1.6,[[2.1,3],[4.1,8],[7.2,10.2],[5.1,4.4]],.43)
      f(w,-20.6,2,[[5.7,-1.3],[6.5,6.5],[12,13],[9.8,5]],.18)
    }else if(id==='tide'){
      a.profile(p,s*14.3,3,[[0,10],[3,19],[21,24],[11,14]])
      f(p,-20,1.1,[[6,6],[8,13],[9,9],[6,2]],.19)
    }else{
      for(let j=0;j<2;j++){
        const y=7.1+j*1.45
        f(steel,-21.5,.54,[[2.6,y],[5.7,y+.7],[5.5,y+1.26],[2.6,y+.68]],.57)
      }
    }
    if(id==='kiln'){
      f(0x173b7e,-19.5,2,[[6,3],[11.5,12],[12,7],[9,1.3]],.18)
      f(t,-20.4,1,[[7.2,4.5],[10.6,9],[10,6],[8,3]],.18)
    }else if(id==='cirrus'){
      for(let j=0;j<3;j++){
        const y=6+j*3
        a.profile(w,s*(14.4+j*.63),2.8,[[-5,y],[4,y+6],[16+3*j,y+9+j*2],[8,y+2],[1,y-2]])
      }
    }else if(id==='kestrel'){
      f(p,-19.4,2,[[5.2,1.6],[10.7,13],[12,11],[9,5.6]],.12)
      a.profile(p,s*12.4,3.1,[[-5,18],[3,28],[19,33],[11,21]])
    }else if(id==='loom'){
      f(t,-20,1.7,[[6.2,6],[9.4,14],[10.2,9],[7.2,3]],.19)
      f(w,-18,3,[[7.3,3.5],[13,13],[14.2,9],[9,-1.5]],.115)
    }
    // A deep socket, colored lower gasket and angular illuminated pupil.
    f(b,-17.6,3.8,[[.3,12],[2,17],[11.6,21],[11,14],[6,11],[2,11.4]],.29)
    f(knight?gold:jaw,-19.5,.9,[[1.6,12.4],[7,12.7],[10.4,16.7],[7.8,12.2],[2,11.5]],.29)
    f(lens,-20,1.1,[[1.15,14.2],[10.8,18.8],[8.25,14.5],[6.4,13.4],[3.1,13.1]],.29)
    f(lamp,-20.65,.39,[[3,14.4],[8.7,17.2],[6.3,14.7],[4.2,14]],.29)
    f(steel,-18.3,3,[[0,15.5],[3,21],[12,23],[13,19],[4,15.8],[1,14.3]],.28)
    // The sloped side rails cover the ends of the eye trench.
    a.wrap(s,[cool,cheek,rim,steel],[
      [[9,21,-15.8],[11.8,23,-14.5],[13.7,23,-10],[14,22,-5],[12.8,19,1]],
      [[8.8,14,-17.2],[10.6,15,-16.8],[13.9,17,-11.5],[14.6,16,-5.4],[13,15,2]],
      [[7.2,8,-17.7],[9.1,8,-17.3],[12.8,10,-12.8],[13.5,10,-6],[12.7,8,2]],
      [[4.1,2.2,-17.1],[6,.35,-17.4],[10.2,5,-12.7],[12,6,-5.7],[11,5,2]],
    ])
    f(b,-17.7,1.1,[[8.9,11.5],[12.2,17.4],[11.2,11],[7.2,5.6]],.075)
    f(cheek,-18.1,1.7,[[6,2],[8.8,8],[11.9,12.2],[10.4,6.8],[6.5,.4]],.105)
    a.profile(rim,s*13.3,2.4,[[-10,21],[-2,25],[7,22],[11,12],[7,5],[-5,4],[-9,9]])
    a.profile(b,s*14.4,1.5,[[-8,19],[-4,22],[4,19],[6,10],[0,6],[-6,7]])
    if(sideCap){
      for(const [d,r,color] of [[14,6,m],[15,5.4,q],[15.8,4,steel],[16.4,3.2,lens]]){
        a.tube(color,[s*d,14,0],[s*(d+.9),14,0],r,r*.95,12)
      }
    }else{
      for(let j=0;j<3;j++)a.profile(j===1?m:cool,15.2*s,1.1,[[-6,9+j*3],[2,10+j*3],[3,11.6+j*3],[-6,10.6+j*3]])
    }
    // Split crown plates over a floating eyebrow. The crest is folded
    // through depth rather than drawn on the forehead.
    a.wrap(s,[w,knight?cheek:w,cool],[
      [[0,30,-6],[5,29.7,-6],[10,27,-5],[13,24,0]],
      [[0,25.5,-14],[6,25,-13.7],[11,24,-11.7],[14,21,-5]],
      [[0,17,-18.9],[6,20,-17.5],[11,20.6,-15.4],[14,18,-6]],
    ])
    f(w,-20.4,2.3,[[.45,14.4],[2.3,20],[11,22],[13,20],[5,16.3]],.24)
    const edge=blade===bone?shadow:blade===gold?0xbb6c16:0x6b1029
    const zTip=id==='mantis'?-1:knight?-3:double?-8:-10
    a.foldedPanel([[ty,s*(tx-.25),s*tx,zTip,zTip,-.38],
      [ry+.6,s*rx,s*(rx+6.5),-17.8,-15.7,-2.4],
      [19.6,s*2.5,s*11.3,-21.3,-19.4,-2.8],
      [16.7,s*1.5,s*4.7,-21.4,-21.1,-2.3]],
      [[0,.12,edge],[.1,.46,blade],[.44,1,blade===gold?sun:blade===bone?cool:0xe6484b],[.86,.37,blade],[1,.1,edge]],edge)
    if(double||id==='vesper'){
      const x=id==='loom'?19:id==='vesper'?10.5:13
      f(winglet,-21,2.2,[[4,19],[7,24],[x,38],[x-1,28],[11,21]],.36)
    }else if(knight||shadowMask){
      a.profile(cheek,12*s,3,[[-8,20],[2,27],[17,36],[9,22],[0,15]])
      a.profile(winglet,13.4*s,1.1,[[-4,20],[13,32],[5,22]])
    }else{
      f(winglet,-19.4,2.7,[[7,21],[15,27],[id==='cirrus'?26:21,29],[12,21]],.52)
    }
    a.profile(w,s*4.2,1.4,[[-9,25],[1,32],[11,29],[14,21],[9,25],[0,27]])
    f(rim,11,3.2,[[2,7],[12,10],[12,20],[5,26],[2,22]])
    for(let j=0;j<2;j++)a.block(b,6.5*s,12+j*3,13.2,5.6,1.35,1.6)
    a.block(w,8*s,20,11.7,3.5,1.3,1.7)
  }
  a.hull(shadowMask?q:jaw,[[.2,3.4,4,0,-18.6],[2,5.4,5.4,0,-19.2],[6.5,4.4,4,0,-20],[8,2.4,2.2,0,-20.8]],.48)
  if(!shadowMask)a.plate(knight?gold:0xff4a3a,-22.13,.7,[[-1,2],[0,7],[1,2],[0,1]])
  const crest=id==='kestrel'?39:id==='mantis'?33:id==='tide'?37:34
  a.profile(knight?q:cheek,0,6,[[-18,20],[-16,27],[-10,crest],[8,crest-3],[16,24],[4,24]])
  a.hull(q,[[14,.8,1,0,-21],[21,11.8,6,0,-20],[26,7.8,8,0,-17],[32,5,7,0,-12]])
  a.hull(id==='loom'?ruby:knight?gold:cheek,[[14.6,.7,1,0,-22],[21,10,5,0,-21.2],[25.4,7.2,4,0,-19.8],[30.2,5.6,4,0,-15.1]])
  if(id==='cirrus'||id==='tide'){
    const r=id==='cirrus'?4.8:3.8
    optic(a,0,21.6,-24,r,lens,id==='cirrus'?gold:cool,12)
  }else if(id==='vesper'||knight){
    a.hull(knight?gold:cool,[[15,1.1,1,0,-23.2],[21,10,4,0,-23],[25.7,6.2,3,0,-21.6]])
    a.hull(knight?0xc72838:0x344083,[[16.9,.8,1,0,-24],[21,7.2,4,0,-24],[24.5,4.9,2,0,-22.7]])
    a.plate(lens,-23.4,2.4,[[-2.2,24],[2.2,24],[1.7,27.5],[-1.7,27.5]])
  }else{
    a.plate(b,-23.8,1.2,[[-2.45,23.1],[2.45,23.1],[2,19],[0,17.3],[-2,19]])
    a.plate(lens,-24.46,.74,[[-1.77,22.4],[1.77,22.4],[1.42,19.6],[0,18.3],[-1.42,19.6]])
  }
  a.hull(shadowMask?m:id==='kestrel'?p:t,[[25,6.8,4,0,-19],[29,6.2,5,0,-17],[32,4.6,4,0,-13]])
  for(const s of pair){
    const f=mirror(a,s)
    f(rim,12,4,[[1,8],[6,5],[11,11],[9,21],[3,22]])
    f(cheek,14,2,[[1,8],[5.5,6],[8,9],[9,17],[2,21]])
    f(q,15,1.3,[[2,9],[6,11],[6,12],[2,10]])
    f(id==='hound'?gold:winglet,13.6,1.6,[[4,25],[6.5,23],[11,21],[10,24],[5,28]])
  }
  a.block(q,0,24,13.1,10,6,3)
  a.block(lens,0,24.6,14.6,7.2,2.2,1.4)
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
  a.curve(steel,[[36,16,16],[41+tall,15,16],[48+tall,12,13]])
  // The tapered gorget covers the neck stack and ties both breastplates
  // into the spine. Collapse its rear edge below the pack hinge.
  a.hull(q,[[27,36,20,0,-3],[36,33,28,0,-3],[41+tall,26,19,0,-2]],.45)
  a.hull(id==='vesper'?w:p,[[30,17,11,0,-15],[35,23,13,0,-14],[40+tall,20,8,0,-11]],.32)
  a.hull(m,[[39+tall,18,6,0,-11],[41+tall,17,6,0,-11]],.43)
  a.block(b,0,40+tall,-14.4,12,1.3,1.5)
  for(let i=0;i<3;i++){
    a.hull(i===0?m:q,[[i*5-3,21+i*3,13,0,-6-i*2],[i*5+1,25+i*3,15,0,-6-i*2]])
    a.tube(m,[0,41+i*2+tall,0],[0,42+i*2+tall,0],8.2)
  }
  const tank=id==='kiln'
  // Float the collar halves above the rib cage. Their dark joint and
  // reinforced inner lip stay visible even when the head is turned.
  const high=id==='tide'||id==='kestrel'
  const shell=id==='vesper'||id==='mantis'?w:p
  for(const s of pair){
    const f=mirror(a,s)
    a.tube(steel,[s*15,32+tall,0],[s*32,32+tall,0],10,7)
    a.tube(m,[s*10,2,0],[s*20,23,1],3.3,4)
    a.tube(b,[s*12,5,-9],[s*17,21,-11],2)
    a.hull(m,[[22,11,22,s*16],[36,16,28,s*18],[41+tall,11,23,s*17],[45+tall,6,21,s*14]])
    a.profile(shell,16*s,6,[[-16,31],[-13,39],[-8,44+tall],[9,47+tall],[14,44],[15,31]])
    a.profile(w,14*s,7.8,[[-12,39],[-6,44+tall],[11,47+tall],[9,43+tall],[-5,41+tall]])
    a.profile(b,19.5*s,1.8,[[-9,36],[3,41],[11,41],[6,36]])
    const rise=id==='mantis'?9:id==='hound'?7:id==='vesper'?3:high?6:2
    const col=id==='loom'?q:shell
    // Each front surface rolls around the upper shoulder bearing. These
    // corners meet the top cap, underside lip and intake instead of a box.
    a.hull(col,[[14,14,19,13*s,-5],[21,23,29,16*s,-4],[30,26,35,17*s,-4],[37+tall,17,22,16*s,-2]],.39)
    a.wrap(s,[col,shell,col,q],[
      [[5,36,-9],[12,40+tall,-10],[22,41+tall,-7],[26,36+tall,-4],[25,32+tall,6]],
      [[5,33,-24],[10,35,-24.5],[21,34+rise,-20],[28,32+rise,-14],[29,29,1]],
      [[6,25,-26],[11,26,-26.2],[22,26+rise,-22],[29,25+rise,-15],[30,25,1]],
      [[6,16,-20],[12,14,-23],[22,17+rise,-19],[26,21+rise,-14],[25,20,0]],
      [[6,13,-14],[12,12,-15],[19,14+rise,-12],[23,18+rise,-10],[18,16,3]],
    ])
    // Segmented flank armor between the waist bearing and breastplate.
    for(let i=0;i<3;i++){
      const h=4.3*i
      f(i===2?m:id==='vesper'?p:q,-13,5,[[7,2+h],[15+i,5+h],[18+i,11+h],[7,8+h]],.14)
      f(b,-16,1,[[10,5+h],[15+i,7+h],[16+i,8+h],[10,6+h]],.14)
    }
    const flank=id==='cirrus'||id==='loom'||id==='kestrel'
    const vent=(v:number,slant:number,count:number,paint:number,depth:number)=>{
      f(m,depth+1.5,4,[[9,v-1],[24,v-1+slant],[28,v+8+slant],[10,v+10]],.29)
      f(b,depth,3.8,[[10,v],[23.5,v+slant],[26,v+7+slant],[11,v+8]],.29)
      for(let j=0;j<count;j++){
        const y=v+1.1+5.8*j/count
        f(paint,depth-1.8,1.8,[[11+j*.25,y],[23+j*.4,y+slant],[23.4+j*.4,y+1.15+slant],[11.4+j*.25,y+1.45]],.29)
      }
    }
    if(id==='mantis'){
      f(q,-27,5,[[3,19],[27,36],[30,40],[18,39],[7,30]],.32)
      f(m,-29.9,2,[[2,17],[8,24],[30,38],[26,32],[9,16]],.32)
      f(w,-30.7,2,[[4,20],[11,25],[28,36],[26,32],[9,18]],.32)
      for(let j=0;j<3;j++)f(j===0?l:q,-28,3,[[10,14+j*2],[24,24+j*2],[23,26+j*2],[10,16+j*2]],.31)
    }else if(id==='hound'){
      f(q,-26.6,6,[[2,17],[9,30],[26,37],[29,34],[17,20]],.33)
      f(t,-29.5,2,[[3,20],[11,28],[30,37],[23,31],[8,19]],.33)
      f(p,-28.9,3,[[8,16],[22,25],[26,23],[17,13],[8,10]],.31)
      f(w,-30.2,1.5,[[9,13],[23,23],[16,15]],.31)
    }else if(id==='vesper'){
      vent(26,4,2,m,-28.4)
      f(t,-29,3,[[10,19],[25,28],[24,30],[11,26]],.28)
      f(w,-28,4,[[6,14],[11,21],[26,29],[27,22],[13,13]],.3)
    }else if(id==='tide'){
      vent(24,5,3,steel,-28.6)
      f(w,-28,5,[[12,22],[27,27],[32,34],[27,19],[18,16]],.28)
      f(t,-30.1,2,[[12,23],[25,27],[23,24],[14,21]],.28)
    }else{
      vent(id==='kestrel'?23:20,rise*.7,tank?4:3,flank?gold:cool,-28.7)
      const top=flank?32:33
      f(id==='loom'?w:p,-26.8,6,[[7,top-2],[22,top-2+rise],[30,top+rise],[21,top+6+rise],[8,top+4]],.26)
      f(cool,-29.8,1.4,[[9,top],[24,top+rise],[29,top+rise],[22,top+2+rise],[10,top+2]],.27)
      f(id==='kestrel'?w:col,-27.6,3,[[7,18],[12,14],[23,16+rise],[27,21+rise],[18,19+rise]],.26)
    }
    // Deck-side access covers and warning slashes.
    f(p,11,7,[[8,4],[20,10],[24,27],[12,36],[6,19]])
    for(let k=0;k<3;k++)a.block(k?m:t,15*s,14+4*k,15,8,2,1.1)
    for(let k=0;k<2;k++)f(cool,-28.5,1.5,[[17+k*2,33+rise],[18+k*2,33+rise],[19+k*2,35+rise],[18+k*2,35+rise]],.29)
  }
  a.fairing(id==='vesper'||id==='kestrel'?w:id==='mantis'?q:ruby,[
    [0,17,0,-12,4],[5,22,0,-14,5],[13,21,0,-17,5],[20,18,0,-19,4]])
  if(tank){
    a.hull(q,[[10,11,13,0,-10],[22,28,16,0,-15],[36,22,12,0,-14],[39,10,8,0,-10]])
    optic(a,0,24,-22,10,0xffb128,p,14)
  }else if(id==='tide'){
    a.hull(q,[[12,10,9,0,-15],[19,20,14,0,-19],[33,21,18,0,-18],[39,12,9,0,-15]])
    optic(a,0,26,-27,10.2,0x4affbe,w,20)
    a.tube(0x08714e,[0,26,-28],[0,26,-29.5],5.7,5,16)
    a.tube(l,[0,26,-29.5],[0,26,-30],4.9,3.6,16)
    a.tube(lamp,[-1.8,28,-30],[-1.8,28,-30.5],1.2,1,10)
    for(const s of pair)mirror(a,s)(w,-23,6,[[4,8],[10,18],[16,21],[11,13],[9,5]],.26)
  }else if(id==='vesper'){
    // Proud, split sapphire. Both halves share a deep central ridge.
    a.hull(w,[[7,5,8,0,-16],[16,15,14,0,-17],[29,26,18,0,-19],[36,22,15,0,-16],[42,12,11,0,-12]])
    a.hull(q,[[13,3,7,0,-20],[20,18,9,0,-22],[32,23,11,0,-23],[37,13,9,0,-20]])
    for(const s of pair){
      a.wrap(s,[0x1c3372,0x172453,0x0c172b],[
        [[0,36,-26],[4,36,-25.5],[6,35,-25],[8,34,-24]],
        [[0,29,-35],[6,30,-30],[9,30,-27],[11,30,-24]],
        [[0,22,-31],[5,23,-29],[8,24,-26],[10,24,-24]],
        [[0,16,-25],[1,17,-24],[2,18,-23],[4,18,-20]],
      ])
      a.tube(0x779edf,[0,29,-35.1],[s*6,35,-25.4],.28,.14,5)
      mirror(a,s)(w,-24,5,[[0,10],[13,21],[10,15],[0,6]],.19)
      a.block(p,s*13,26,16,7,27,9)
      a.block(t,s*12,18,21,2,8,3)
    }
    a.block(q,0,18,17,20,22,7)
    for(let i=0;i<4;i++)a.block(i===3?l:m,0,13+i*3,21,13,1,2)
  }else if(id==='hound'){
    a.fairing(b,[[9,3,0,-17,6],[18,15,0,-22,8],[32,19,0,-23,7],[38,8,0,-16,5]])
    for(const s of pair){
      mirror(a,s)(p,-27,6,[[1,7],[11,21],[10,26],[4,21]],.28)
      mirror(a,s)(q,-27,5,[[3,34],[8,41],[11,36],[7,30]],.2)
    }
    optic(a,0,27,-29.5,7.3,0x44ffa6,t,10)
  }else if(id==='mantis'){
    a.fairing(q,[[8,3,0,-20,4],[20,14,0,-26,6],[29,15,0,-23,5],[40,5,0,-15,4]])
    for(const s of pair)mirror(a,s)(l,-31,2,[[1,15],[5,24],[5,30],[1,24]],.43)
  }else{
    const flight=id==='cirrus'
    a.fairing(flight?p:id==='kestrel'?ruby:0x133682,[[8,6,0,-15,5],[18,18,0,-22,7],[29,21,0,-25,6],[38,15,0,-20,5],[40,9,0,-12,4]])
    for(const s of pair){
      mirror(a,s)(id==='kestrel'?w:t,-28,4,[[1,13],[12,22],[11,27],[1,18]],.32)
      mirror(a,s)(q,-27,6,[[4,33],[10,39],[13,34],[4,29]],.22)
    }
    if(flight)optic(a,0,29,-31,7.4,0x5dffba,gold,12)
    else if(id==='loom')a.hull(ruby,[[18,4,6,0,-24],[25,13,9,0,-28],[32,11,7,0,-27],[36,6,5,0,-19]])
    else a.plate(l,-31.8,2,[[-5,31],[5,31],[0,25]])
  }
  return a
}
export function blastDoor(){
  const a=new Armor(1.15)
  for(const s of pair){
    const f=mirror(a,s)
    f(ruby,-.5,6,[[.3,-9],[8,-3],[12,5],[7,12],[.3,13]])
    f(0xf44238,-3.5,2,[[.5,-5],[6,1],[10,7],[5,10],[.5,11]])
    f(voidPaint,-4.7,1,[[1,-1],[9,6],[9,8],[1,4]])
    f(gold,-5.2,1,[[1,1],[7,6],[1,3]])
  }
  return a
}

// The shoulder joint remains on the original pitch axis. The outer cowl,
// vents and trailing fairings are built in the pivot's own coordinate frame.
export function guard(id:Frame){
  const a=new Armor(1.25), [p,q,t,l,w,m]=schemes[id],b=voidPaint
  const x=id==='tide'?12:id==='vesper'?9:1
  const panel=(c:number,z:number,d:number,points:Outline,rake=0)=>
    a.plate(c,z-x*rake,d,points.map(([u,v])=>[u+x,v]),.085,rake)
  a.curve(b,[[-11,16,20,x],[-4,24,25,x],[5,24,25,x],[13,15,19,x]],.77)
  a.tube(steel,[x-10,0,0],[x+13,0,0],8.6,7,10)
  a.hull(m,[[-6,17,23,x+4],[2,28,30,x+5],[8,21,26,x+3],[13,13,15,x]])
  // The shingle steps over the axle. The forward and rear lips meet
  // along a narrow ridge, leaving an opening underneath for the arm.
  function cowl(c:number,start:number,end:number,lift:number,width:number,dx=0){
    const u=x+dx
    a.hull(c,[[start,width*.63,21,u+3],[start+4,width*.9,32,u+4],
      [end-3,width,34,u+5],[end,width*.78,30,u+7],[end+lift,width*.24,13,u+width*.51]],.38)
  }
  // Cut a deep trapezoidal intake and fit slanted vanes inside it.
  function duct(u:number,v:number,z:number,width:number,h:number,angle:number,color=gold){
    const slat=(tint:number,d:number,i:number,c:number,size:number)=>{
      const dx=width-2*i
      panel(tint,d,1.8,[[u+i,v+c],[u+i+dx,v+c+angle],[u+i+dx-.8,v+c+angle+size],[u+i+.65,v+c+size]],.08)
    }
    slat(m,z,0,0,h)
    slat(b,z-.8,1,.65,h-1.2)
    for(let j=0;j<3;j++)slat(color,z-1.2,1.8,1.2+(h-2.3)*j/3,(h-2.3)/6)
  }
  if(id==='kiln'){
    cowl(w,-7,12,6,33)
    panel(p,-16,7,[[-10,8],[3,12],[23,7],[18,-4],[9,-9],[-8,-7]],.13)
    panel(w,-18,5,[[-10,10],[4,15],[25,10],[18,6],[5,9],[-10,4]],.11)
    duct(-6,-3,-20.1,19,9,1)
    panel(w,-13,12,[[13,1],[27,9],[25,-6],[18,-15],[15,-8]],.14)
    panel(ruby,-17,3,[[15,-4],[25,4],[22,-3],[18,-8]],.14)
    for(let i=0;i<3;i++)a.profile(i===1?gold:w,x+3,7,[[-6+i*7,12],[6+i*7,22],[2+i*7,14]])
  }else if(id==='mantis'){
    cowl(q,-6,10,8,23)
    panel(w,-12,13,[[-11,6],[4,15],[30,25],[22,9],[9,-7],[-7,-5]],.16)
    panel(cool,-18,4,[[-7,-5],[2,8],[24,19],[13,4],[5,-6]],.16)
    panel(q,-20,3,[[-8,-4],[1,5],[21,16],[6,-3]],.16)
    panel(l,-21.5,1,[[1,3],[15,11],[6,3]],.16)
    a.spike(w,[x+10,7,4],[x+31,33,16],15,15)
    a.spike(p,[x+12,2,9],[x+39,14,22],9,12)
    a.spike(gold,[x+7,11,-5],[x+24,30,-4],6,5)
  }else if(id==='cirrus'){
    cowl(w,-8,10,9,29)
    panel(p,-14.5,6,[[-9,0],[10,12],[28,15],[22,2],[9,-9]],.13)
    panel(w,-18,3,[[-9,8],[3,15],[18,14],[37,22],[29,13],[9,5],[-6,1]],.12)
    panel(t,-19.5,2,[[0,4],[12,9],[21,10],[11,7],[4,3]],.12)
    for(let i=0;i<3;i++){
      const y=5-i*5
      panel(i===0?w:cool,-16.6+i*1.3,4,[[4,y-5],[14,y+2],[34-i*3,y+5],[24-i*2,y-2],[11,y-7]],.14)
    }
    a.profile(w,x+15,8,[[-7,4],[8,14],[28,20],[21,9],[2,-8]])
    a.profile(p,x+19,2,[[-5,4],[22,16],[17,10],[4,4]])
  }else if(id==='hound'){
    cowl(p,-10,11,10,30)
    // A double pauldron with a dark root, a hooked outer horn and an
    // ivory lining visible below it when the tether arm lifts.
    panel(q,-15,9,[[-9,9],[11,12],[23,1],[28,-18],[11,-7],[1,-11]],.18)
    panel(w,-18.8,3,[[-7,3],[11,7],[21,-3],[24,-14],[13,-6],[5,-7]],.17)
    panel(p,-18.5,8,[[-10,6],[-3,20],[10,15],[34,25],[25,5],[9,-4],[-2,-2]],.2)
    panel(0xd82b42,-22.1,2,[[-7,10],[-4,18],[8,12],[29,21],[11,7],[2,5]],.19)
    panel(q,-23,2,[[2,7],[26,18],[18,8],[7,3]],.2)
    panel(gold,-24,1.1,[[3,6],[20,14],[12,8],[7,5]],.2)
    a.spike(q,[x+12,10,8],[x+32,32,21],17,14)
    a.spike(p,[x+14,10,7],[x+30,30,17],11,15)
    a.spike(p,[x+12,3,7],[x+35,-10,27],16,16)
  }else if(id==='loom'){
    cowl(w,-7,13,7,30)
    panel(q,-15,6,[[-9,9],[4,15],[25,7],[18,-7],[8,-11],[-8,-7]],.16)
    panel(w,-18.8,5,[[-10,5],[-5,14],[10,17],[28,8],[23,5],[7,9]],.13)
    duct(-6,-4,-19.1,14,9,-1,steel)
    panel(w,-18,6,[[8,8],[22,9],[26,1],[19,-15],[12,-10]],.115)
    panel(gold,-21,2,[[9,8],[22,6],[15,4],[11,-6]],.115)
    panel(p,-21,2,[[17,1],[23,4],[18,-10],[16,-6]],.115)
    a.profile(p,x+20,6,[[-4,10],[16,17],[23,5],[26,-12],[9,-2]])
  }else if(id==='kestrel'){
    cowl(p,-6,12,6,30)
    panel(w,-16,8,[[-10,7],[-4,16],[11,14],[33,23],[26,9],[11,-6],[-5,-8]],.17)
    panel(p,-19.5,3,[[1,7],[31,21],[22,9],[7,3],[-2,1]],.17)
    panel(q,-20,2,[[8,1],[22,8],[14,0],[7,-3]],.17)
    panel(gold,-21.4,1,[[0,6],[15,11],[6,6]],.17)
    panel(p,-9,12,[[11,-2],[28,16],[24,0],[13,-15]],.16)
    a.spike(cool,[x+3,10,8],[x+17,24,24],12,10)
  }else if(id==='tide'){
    cowl(w,-6,11,4,22)
    panel(p,-16,5,[[-10,7],[1,13],[16,7],[12,-7],[2,-12],[-7,-4]],.08)
    panel(w,-18.5,4,[[-12,6],[-4,15],[7,13],[17,7],[12,4],[-4,9]],.1)
    panel(w,-19,3,[[-12,5],[-6,3],[-3,-5],[9,-10],[1,-12],[-10,-5]],.1)
    panel(q,-20,3,[[-6,6],[10,5],[12,0],[4,-6],[-2,-4]],.1)
    optic(a,x+3,.4,-22,5.5,l,m,12)
    a.profile(w,x+12,5,[[-12,7],[4,13],[12,8],[5,-8],[-4,-10]])
  }else{
    // Long flared shell over a recessed gold actuator.
    cowl(w,-8,8,10,24)
    a.curve(gold,[[0,12,18,x+6],[8,19,21,x+9],[13,14,17,x+13],[19,3,9,x+20]],.84)
    panel(w,-12,11,[[-8,4],[-1,-8],[12,-14],[25,3],[32,21],[21,16],[14,5],[3,0]],.21)
    panel(b,-17.3,2,[[-7,-1],[7,-4],[18,4],[29,17],[20,2],[7,-6]],.23)
    panel(w,-17,7,[[-11,10],[-7,14],[-2,13],[0,4],[11,1],[8,-10],[-5,-8]],.11)
    panel(ruby,-20.5,1,[[-8,5],[-4,8],[-3,1],[5,-1],[3,-3],[-6,0]],.11)
  }
  // Small chamfered service hatch and cooling slots, on the rear face.
  const mark=id==='hound'||id==='kestrel'?t:p
  a.profile(q,x+14,2,[[-7,4],[3,10],[10,7],[8,0],[-1,-3]])
  for(let j=0;j<3;j++)a.profile(m,x+15.1,1.5,[[-4+j*3,0],[-2+j*3,1],[1+j*3,6],[-1+j*3,6]])
  a.hull(q,[[-8,10,6,x+6,13],[-3,19,8,x+6,15],[6,17,7,x+5,14]])
  for(let i=0;i<3;i++)a.block(i===1?mark:m,x+6,-4+i*3,19,12-i,.9,2)
  for(const s of pair)rivet(a,x+s*4,8,-18.8,.53)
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
    const f=mirror(a,s)
    f(id==='hound'?p:w,13,7,[[5,12],[8,22],[16,24],[26,13],[20,7],[16,12]])
    f(id==='mantis'?w:p,14,5,[[18,-13],[22,-8],[27,9],[20,11]])
    a.tube(steel,[s*9,-10,10],[s*19,-19,15],3.5,2,8)
    if(id==='kiln'){
      f(p,13,8,[[9,12],[16,22],[29,26],[28,13],[20,2]])
      f(w,17,4,[[8,13],[15,23],[31,28],[24,19],[17,16],[14,10]])
      f(t,19,2,[[12,15],[20,21],[26,23],[18,18]])
      a.spike(w,[s*13,0,11],[s*32,-32,20],11,11)
      a.spike(p,[s*14,-4,12],[s*22,-39,17],11,10)
    }
    if(id==='mantis'||id==='tide'){
      const h=id==='mantis'?63:96
      mirror(a,s)(q,10,12,[[7,1],[12,-h],[23,-h*.6],[22,8],[14,17]])
      mirror(a,s)(p,16,5,[[12,-1],[14,-h*.9],[23,-h*.58],[21,2]])
      mirror(a,s)(t,19,1.2,[[15,-14],[15,-h*.66],[18,-32],[18,-13]])
      if(id==='mantis'){
        f(w,14,7,[[15,6],[27,7],[39,22],[48,60],[36,46],[28,28]])
        f(q,18,3,[[21,13],[33,22],[43,49],[30,32]])
        f(l,20,1.8,[[25,19],[31,23],[39,40],[31,29]])
        a.spike(w,[s*19,1,12],[s*48,-42,21],14,11)
        a.spike(p,[s*18,5,18],[s*42,-31,24],10,7)
      }
    }
  }
  a.hull(id==='hound'?p:w,[[-17,3,7,0,18],[-4,14,12,0,18],[15,19,9,0,16],[22,8,5,0,12]])
  a.block(q,0,0,22,8,21,5)
  for(let j=0;j<5;j++)a.block(j===2?t:l,0,9-4*j,24.5,4,1.8,1.65)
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
    skin([[-5,-6],[24,-12],[n-33,-10],[n,3],[n-33,12],[n*.37,16],[9,8]],w,p,6)
    for(const d of pair){
      a.plate(p,d*5,2.6,[[13,-6],[n-39,-8],[n-14,3],[n-48,7],[22,10]])
      a.plate(ruby,d*6,1.7,[[n*.54,-5],[n-36,-4],[n-16,3],[n-35,5]])
      a.plate(t,d*7,1.5,[[n-44,1],[n-21,3],[n-38,5]])
    }
    line(16,3,n-39,3,2.2,b,6.3);line(19,3,n-39,3,1.3,l,7.7)
    for(const x of [25,33,41])a.block(steel,x,3,0,2,20,14)
    skin([[n-31,7],[n-12,7],[n-27,17],[n-55,17]],w,p,3)
    hinge()
  }else if(id==='cirrus'){
    // A feather is an airfoil with a curved spine, not a flat decal. Camber
    // peaks at the shoulder. Both edges converge on the swept, drooping tip.
    function feather(x:number,y:number,z:number,sweep:number,len:number,width:number,curve:number,depth:number,color:number){
      const section=(u:number,w:number,d:number):[number,number,number,number,number]=>[
        y-u*len,w*width,d*depth,x+sweep*u+curve*(4*u*(1-u)),z+depth*.61*u*u]
      a.plume(color,[section(1,.012,.03),section(.87,.31,.35),section(.66,.69,.68),
        section(.44,.94,.91),section(.27,1,1),section(.12,.86,.89),section(.036,.51,.57),section(0,.12,.21)])
    }
    if(part==='arch'){
      // Forked shoulder link with a hollow between the two struts.
      skin([[-6,1],[3,12],[28,29],[59,40],[75,34],[61,26],[36,21],[7,3]],w,m,10)
      skin([[-5,-3],[7,-9],[39,4],[63,22],[62,31],[37,12],[13,5]],cool,p,8)
      line(8,8,34,23,2.1,gold,7);line(34,23,57,30,1.8,gold,7)
      for(let i=0;i<4;i++)feather(16+i*9,15+i*5,1,13,25+i*2,12,2,9,w)
      hinge();hinge(59,26,9)
    }else if(part==='fan'){
      // Cambered outer primaries divide into long separated tips. The
      // shorter coverts overlap their roots on both visible surfaces.
      for(let i=0;i<8;i++){
        const u=i/7
        feather(3+58*u,10-15*u*u,6*u-3,4+52*u-39*u*u,101+80*u,20+12*u,6+25*u,9+3*u,i%3===2?0xe2eaf6:w)
      }
      for(const sign of pair){
        for(let i=0;i<7;i++){
          const u=i/6
          feather(-1+62*u,13-13*u*u,sign*(7+3*u),15+25*u,63+44*u,18+6*u,7+6*u,7.5,i%2?cool:w)
        }
        for(let i=0;i<6;i++){
          const u=i/5
          feather(3+56*u,19-22*u*u,sign*(13-u),19+17*u,44+23*u,19+4*u,3+6*u,6.7,i===3?0xe5ebf5:w)
        }
        for(let j=0;j<4;j++){
          const u=12+j*11
          a.plate(cool,sign*17.1,2,[[u,7],[u+11,5],[u+19,-13-j*2],[u+9,-7]],.12)
        }
        // Swept leading cap and a slim inlaid navigation strip.
        a.plate(cool,sign*15,5,[[-7,-1],[-6,15],[19,26],[46,22],[68,8],[82,-13],[51,2],[18,7]],.11)
        a.plate(w,sign*17.4,5,[[-6,4],[-4,16],[19,27],[45,23],[68,10],[82,-10],[48,7],[20,12]],.1)
        a.plate(gold,sign*20.1,1.5,[[1,10],[19,19],[43,15],[57,10],[43,17],[19,22]],.1)
        for(let i=0;i<3;i++)feather(3+i*16,11-i*1.8,sign*17,15+i*4,26+i*3,16,1.5,5,w)
      }
      line(4,4,27,12,2.3,p,20.2)
      hinge(1,7,6)
      a.hose(w,[[4,10,0],[20,17,0],[46,11,0],[64,-3,0],[71,-21,0]],10,2)
      hinge()
    }else{
      skin([[-7,0],[4,18],[20,10],[30,-24],[14,-44],[-6,-13]],q,t,9)
      for(let i=0;i<4;i++){
        feather(2+i*5,1-i*6,i*3,7+i*3,122-i*19,18,8+i*2,9,i%2?cool:w)
        feather(i*6,6-i*4,8+i*1.4,9+i*3,60-i*8,14,6,7,w)
      }
      hinge()
    }
  }else if(id==='hound'){
    // A hooked radial spar and three articulated flight fingers. Each
    // membrane has a scalloped trailing edge between its load-bearing ribs.
    if(part==='sail'){
      skin([[-4,-8],[4,9],[31,22],[61,40],[85,47],[111,36],[125,20],[94,28],[76,28],[42,11],[16,0]],q,p,10)
      a.hose(p,[[1,1,0],[36,19,1],[61,35,2],[85,42,3],[110,31,2],[126,18,1]],7,2.1)
      // Deep red inner and outer sails share a charcoal carbon leading edge.
      a.plate(0x611028,0,6,[[18,5],[79,38],[110,28],[130,3],[136,-20],[117,-12],[108,-11],[95,-17],[81,-14],[73,-16],[64,-26],[50,-18],[41,-14],[24,-15]])
      for(const sign of pair){
        const z=sign*4
        a.plate(0xa31934,z,2.7,[[30,5],[69,26],[64,-18],[51,-11],[39,-9]],.08)
        a.plate(0xbf1c36,z,2.8,[[71,29],[82,34],[96,-12],[82,-9],[69,-15]],.08)
        a.plate(0x92132e,z,3,[[87,36],[109,24],[133,-13],[116,-6],[102,-12]],.08)
        a.plate(p,sign*6.2,3,[[3,2],[21,15],[42,21],[77,43],[97,39],[81,32],[51,17],[35,9],[16,4]],.08)
        a.plate(0xe9404b,sign*8,2,[[31,15],[75,42],[85,42],[76,38]],.08)
        a.plate(gold,sign*8,1.5,[[12,6],[24,15],[45,20],[28,13]],.08)
      }
      for(const [x,y,u,v] of [[38,15,52,-29],[65,33,62,-46],[81,37,98,-39],[102,31,143,-27]]){
        const mid=(x+u)*.5+4
        a.hose(q,[[x,y,0],[mid,(y+v)*.5+6,0],[u-1,v+9,0]],5,3.6)
        a.spike(q,[mid,(y+v)*.5+7,0],[u,v,0],11,14)
        a.spike(p,[mid,(y+v)*.5+7,0],[u,v,0],6,16)
        line(x,y,mid,(y+v)*.5+6,1.65,0xdc3645,6)
      }
      a.spike(p,[80,38,2],[100,60,1],13,12)
      a.spike(q,[83,40,2],[103,57,1],8,14)
      for(const sign of pair){
        const z=sign*7
        a.plate(0x511029,z,1.7,[[38,12],[56,19],[63,17],[54,-7],[52,4]],.08)
        a.plate(0xe03943,z,1.6,[[71,20],[81,27],[88,8],[81,17],[75,7]],.08)
        a.plate(q,z,1.5,[[92,26],[106,20],[123,1],[104,12],[111,3]],.08)
      }
      hinge(80,38,7)
    }else{
      skin([[-6,6],[12,9],[52,4],[78,-11],[94,-29],[99,-62],[83,-38],[56,-23],[32,-20],[6,-29]],q,p,7)
      for(const sign of pair){
        a.plate(p,sign*5.8,3,[[4,3],[36,1],[66,-9],[93,-35],[73,-25],[38,-10],[13,-7]],.09)
        a.plate(gold,sign*7.6,1.4,[[15,0],[48,-6],[57,-11],[31,-6]],.09)
      }
      for(let j=0;j<3;j++){
        const x=9+j*25
        a.spike(q,[x,-6,1],[x+22,-56-6*j,1],22,12)
        a.spike(p,[x+2,-9,1],[x+21,-50-6*j,1],13,16)
      }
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
        for(const z of [-4.1,4.1]){
          const f=mirror(a,s)
          f(w,z,1.7,[[5,18],[12,35],[13,63],[6,88],[8,54]])
          f(q,z*1.2,1.4,[[5,25],[8,39],[7,56],[3,87],[4,49]])
          f(t,z*1.2,1.2,[[6,86],[11,67],[7,97],[3,109]])
          f(p,z*1.18,1.2,[[9,32],[15,51],[14,63],[11,51]])
          for(let j=0;j<3;j++)f(m,z*1.34,1,[[7,34+4*j],[11,37+4*j],[11,39+4*j],[7,36+4*j]])
        }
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
    for(const d of pair){
      a.plate(w,d*7,2,[[23,6],[56,12],[99,4],[70,2],[45,-5],[34,-5]])
      a.plate(p,d*8,1.5,[[38,4],[62,9],[87,5],[60,6]])
      a.plate(q,d*7,2,[[13,-9],[33,1],[51,-3],[55,-9]])
      for(let j=0;j<3;j++)a.block(m,29+5*j,-5,d*8.5,2,6,1.4)
    }
    // Twin swept tail fins rise above the skiff's thrust line when the
    // wings extend. The lower plane stays clear of the folding edge.
    a.profile(p,24,6,[[3,8],[12,5],[35,-18],[41,-38],[20,-27],[8,-16],[3,-12]],.34)
    a.profile(w,27.1,1.6,[[9,2],[34,-19],[38,-31],[32,-25],[24,-19]],.34)
    a.profile(q,27.2,1.64,[[12,-7],[28,-22],[32,-29],[17,-18]],.34)
    a.profile(t,27.3,1.62,[[12,-2],[25,-14],[21,-12]],.34)
    a.profile(p,73,4,[[0,6],[7,5],[21,-12],[24,-23],[8,-15],[1,-10]],.57)
    a.profile(w,75.1,1.5,[[5,4],[20,-12],[22,-18],[9,-8]],.57)
    line(11,10,58,13,1.4,t,7);hinge()
  }else if(id==='tide'){
    skin([[-8,20],[-2,42],[14,21],[11,-15],[18,-55],[3,-105],[-3,-31]],p,t,15)
    skin([[-5,22],[-13,-17],[-9,-63],[-22,-90],[-25,-36],[-14,23]],w,q,11)
    for(const sign of pair){
      a.plate(w,sign*11,4,[[-5,18],[6,31],[13,14],[7,-12],[9,-61],[2,-90],[-1,-26],[2,-4]])
      a.plate(q,sign*13.1,2,[[1,11],[6,19],[8,9],[6,-24],[3,-38]])
      a.plate(l,sign*14.2,1.2,[[3,10],[5,15],[5,-18],[4,-25]])
      a.plate(ruby,sign*13,2,[[3,-55],[8,-42],[5,-69],[3,-77]])
    }
    for(let j=0;j<3;j++)a.block(m,3,-11-j*5,0,19,2.1,24)
    hinge(0,0,10)
  }else if(id==='vesper'){
    a.tube(q,[0,1,0],[0,-72,0],6,3.3,10)
    for(const s of pair){
      const f=mirror(a,s)
      f(p,0,9,[[0,5],[10,-5],[16,-19],[9,-43],[6,-64],[3,-49],[6,-18]])
      for(const z of [-4.6,4.6])f(w,z,2,[[6,-7],[12,-19],[7,-39],[8,-19]])
      for(const z of [-6,6]){
        f(q,z,3,[[1,-5],[4,-9],[4,-45],[1,-61]])
        f(l,z*1.24,1,[[1,-11],[2.8,-14],[2,-42],[1,-48]])
        f(t,z,1.7,[[7,-6],[11,-10],[12,-16],[8,-13]])
      }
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
  const red=new Color(id==='hound'?0x8c142d:0xc61d32)
  const recolor=/^(waist|boot|heel|arm|elbow|knee|thigh|apron|rail|hipRails|hipGuard|hand|shield|guard|swordIII|drive|rack|fatum|fatumCannons|saber|talons|buster|hipFang\d|shieldFang\d|rifleBrace|lash|sheathed)$/
  root.traverse(node=>{
    const g=node.userData.panel as BufferGeometry|undefined
    if(!g || !recolor.test(node.name))return
    const shade=g.attributes.color
    const boot=node.name==='boot'||node.name==='heel'
    const weapon=/^(rail|saber|lash|hand|swordIII|fatumCannons|hipRails|rifleBrace)$/.test(node.name)
    const accent=boot&&id==='mantis'?q:boot||node.name==='waist'||node.name==='shield'?red:p
    const stealth=id==='mantis' && /^(knee|elbow|waist)$/.test(node.name)
    const enamelPlate=id==='kestrel' && /^(thigh|apron|hipGuard|elbow|arm)$/.test(node.name) ||
      id==='hound' && (node.name==='thigh'||node.name==='arm') ||
      id==='vesper' && (node.name==='elbow'||node.name==='arm')
    const houndKnee=id==='hound' && node.name==='knee'
    for(let j=0;j<shade.count;j++){
      const r=shade.getX(j),v=shade.getY(j),b=shade.getZ(j),hi=Math.max(r,v,b)
      // The old stealth suit uses dark blue-black for its *armor* and
      // near black for the skeleton. Keep joint shadows, enamel the shells.
      if(stealth && hi>.029 && hi<.092 && b>r*1.4){
        const h=hi<.05?.78:.97
        shade.setXYZ(j,w.r*h,w.g*h,w.b*h)
        continue
      }
      if(hi<.067)continue
      const enamel=r>v*1.65&&r>b*2
      const ceramic=enamel && v<b*2.8 && (enamelPlate || houndKnee && r>.33)
      const c=ceramic?w:weapon && hi<.24?q:v>r*2&&v>b*1.1?l:enamel?(v>b*3&&v>.095?t:accent):
        b>r*1.84?(hi>.24?p:q):hi>.49?w:hi>.25?m:q
      const h=ceramic?.78+.21*hi:c===q||c===m?.61+hi*.61:c===l?1:.42+.63*hi
      shade.setXYZ(j,c.r*h,c.g*h,c.b*h)
    }
  })
}
