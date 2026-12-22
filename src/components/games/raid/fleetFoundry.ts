import { Color, type Group, type BufferGeometry } from 'three'
import { Armor } from './mechArmor'

// Hulls are assembled in the existing flight skeleton's local units. All
// optics and overlays are part of the rigid panel, never extra draw calls.
export type Frame = 'kiln'|'mantis'|'cirrus'|'hound'|'loom'|'kestrel'|'tide'|'vesper'
const schemes = {
  // lacquer, secondary, trim, emitter, ceramic, alloy
  kiln:    [0x1646a5,0x162743,0xffb929,0x50f5ff,0xf7faff,0x9daeca],
  mantis:  [0x34405d,0x172035,0xd7ae4c,0x6bffca,0xf5f8ff,0x9eacc2],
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
// Helmet dimensions are local to the neck bearing. The width of the cheek
// skirts, the depth of the eye recess and the length of the crest are independent.
const bone=0xf9fcff, cool=0xd2deec, shadow=0x8698b4, gold=0xffbd32, sun=0xffec89, ruby=0xcb1938
type Helm={span:number,rise:number,blade:number,temple:number,glass:number,chin:number,mask:number}
const helms:Record<Frame,Helm>={
  kiln:   {span:27,rise:38,blade:gold,temple:ruby,glass:0x49ff9c,chin:0xb71425,mask:bone},
  mantis: {span:24,rise:36,blade:0xe6b245,temple:0x17233b,glass:0x71ffd8,chin:0x151e32,mask:cool},
  cirrus: {span:26,rise:34,blade:gold,temple:0x2359ad,glass:0x41ffbc,chin:ruby,mask:bone},
  hound:  {span:23,rise:37,blade:0xc22336,temple:0x291a2c,glass:0x61ff99,chin:0x851226,mask:0xc0c6d5},
  loom:   {span:32,rise:35,blade:bone,temple:0x132851,glass:0x4bf3ff,chin:ruby,mask:bone},
  kestrel:{span:28,rise:33,blade:gold,temple:0x9a192d,glass:0x58ffd6,chin:0x801730,mask:bone},
  tide:   {span:22,rise:32,blade:bone,temple:0x154899,glass:0x4bff92,chin:ruby,mask:bone},
  vesper: {span:30,rise:31,blade:bone,temple:bone,glass:0x4ef4ff,chin:ruby,mask:bone},
}
export function cockpit(id:Frame){
  const a=new Armor(1.64), [p,q,t,,w,m]=schemes[id], b=voidPaint
  const {span,rise,blade,temple,glass,chin,mask}=helms[id]
  const dark=id==='hound', scout=id==='mantis', jet=id==='kestrel', royal=id==='loom'
  const cap=dark?p:jet?0xb92433:w, under=dark?0x580d24:jet?0x81132a:cool
  const cheek=scout?q:cap, rail=dark?0x38192a:jet?0x681527:shadow
  // Open lower hem over the bearing, and a recessed, faceted inner helmet.
  a.tube(steel,[0,-6,0],[0,6,0],6.2,6.8,14)
  a.curve(q,[[1,13,14,0,-2],[6,18,20,0,-1],[15,22,23,0,-1],[22,21,21],[25,16,15]],.82)
  a.curve(rail,[[5,18,12,0,4],[10,24,18,0,3],[19,24,21,0,3],[24,19,17,0,4]],.86)
  a.archedShell(cap,[
    [[0,16,-10],[6,17,-10],[10,16,-8],[12.2,14,-3],[12.4,11,4],[10.5,7,9],[6,6,12],[0,7,13]],
    [[0,21,-11],[6,21,-10],[10,20,-8],[12.2,19,-3],[12.4,17,4],[10.6,16,9],[6,15,13],[0,15,14.3]],
    [[0,25,-8],[5,25,-7.5],[8.9,24,-5.5],[11,23,-1.5],[11,22,4],[9,22,9],[5,21,12],[0,21,13]],
    [[0,28,-3],[4,27.5,-3],[6,27,-1.5],[7,26.8,.6],[7,26.5,4],[6,26,7],[4,25,10],[0,25,11]],
    [[0,28.5,0],[1.5,28.5,0],[2,28.5,1],[3,28.5,2],[3,28.5,4],[2,28.5,6],[1.5,28.5,7],[0,28.5,7]],
  ])
  a.hull(b,[[6,12,8,0,-8],[12,19,12,0,-9],[17,21,10,0,-9],[20,18,9,0,-7]],.48)
  for(const s of pair){
    const f=mirror(a,s)
    // The nose ridge, respirator and mandible angle away from the eyes.
    // The lower lip turns back underneath the chin in profile.
    a.wrap(s,[mask,scout?shadow:cool,rail,steel],[
      [[0,13.5,-17.35],[1.2,12.1,-16.8],[4.7,11.3,-15.2],[6.7,12,-13.2],[8.3,13,-10]],
      [[0,9.5,-18.3],[1.5,9.3,-17.6],[5.3,9.5,-15.8],[6.9,10.6,-13.2],[8.3,10.5,-9]],
      [[0,6.2,-17.85],[1.5,6.4,-17.3],[4.65,6.9,-15.5],[6,7.6,-13.2],[7.4,8.1,-10]],
      [[0,1.8,-15.5],[1.6,2.1,-15.4],[3.4,3.6,-14.6],[4.6,4.5,-13],[6.8,6.3,-9]],
    ])
    if(dark||id==='vesper'){
      f(dark?t:0xd89921,-17.3,1.1,[[1.6,2.1],[3.6,7.7],[6.4,9.6],[5.1,5.3],[3,2.9]],.39)
      f(mask,-18,.85,[[1.8,5],[2.8,9.8],[5.1,10.9],[4.5,8.3],[3.2,7.1]],.4)
    }else if(id==='tide'){
      f(steel,-17.58,.43,[[3.4,4],[5.8,10.7],[6.7,11.8],[5.5,7.2]],.36)
    }else{
      const count=scout?3:2
      for(let j=0;j<count;j++){
        const y=6.45+1.4*j
        f(steel,-18.28,.58,[[1.57,y],[4.79,y+.46],[4.66,y+1.37],[1.55,y+.8]],.49)
        f(b,-18.54,.25,[[1.72,y+.15],[4.6,y+.59],[4.52,y+1.21],[1.72,y+.69]],.49)
        f(shadow,-18.68,.14,[[1.75,y+.55],[4.52,y+1.07],[4.5,y+1.22],[1.73,y+.71]],.49)
      }
    }
    // A narrow slit under a projecting brow. The dark gasket extends
    // beyond both ends of the illuminated glass and wraps the temple.
    f(b,-15.69,3.3,[[.2,12.2],[1.4,16.4],[10.7,20.1],[9.2,14.2],[5.7,11.3],[1.9,11.8]],.31)
    f(dark?t:chin,-17.27,.71,[[1.8,12.36],[6.35,12.6],[9.2,15.9],[6.7,11.9],[2.8,11.4]],.32)
    const outer=scout?15.7:dark?17.7:id==='tide'?16.28:16.85
    f(0x063038,-17.45,.72,[[1.3,13.3],[9.6,outer+.65],[7.8,13.9],[6.3,12.63],[2.8,12.55]],.32)
    f(glass,-17.8,.45,[[1.87,13.59],[9,outer],[7.32,14.02],[5.9,13.23],[3.1,13.08]],.32)
    f(0xc9fff6,-18.02,.19,[[3.3,13.83],[7.86,outer-.58],[5.3,13.93],[4.08,13.56]],.32)
    f(steel,-17.9,.85,[[.8,14.7],[9.9,outer+.27],[10.3,18.9],[1.5,16.3]],.32)
    // Cheek flanges with a joint line, cut-in vent and bright machined lip.
    a.wrap(s,[under,cheek,cheek,rail],[
      [[8.2,19,-13.7],[10.3,20,-12.4],[11.4,20,-9.4],[12.7,21,-4],[12.2,19,1]],
      [[7.8,13,-14.4],[9.5,14.4,-14.1],[11.6,16,-10.5],[13,14.3,-4],[12.6,13,2]],
      [[6.4,7.2,-14.8],[8,7.9,-14.8],[10.9,9.8,-11.8],[12.1,9.6,-5.2],[12,8.4,1]],
      [[4.1,.5,-14.2],[5.6,.25,-14.1],[9.1,4.5,-11.6],[11.4,5.6,-5.3],[10.5,5,2]],
    ])
    f(b,-15,.9,[[5.2,3.6],[7.5,10],[9.9,15.9],[8.4,8.3]],.066)
    f(cheek,-15.4,1.1,[[4.2,.15],[4.9,4],[7.7,7.3],[9.3,11.4],[8.6,6.1],[5.5,2]],.082)
    f(rail,-15.9,.28,[[5.3,3.2],[8.61,6.95],[8.16,6],[5.28,2.83]],.07)
    a.profile(b,s*12.28,2.5,[[-9,20],[-3,23],[6,19],[8,10],[3,5],[-6,5]])
    a.profile(cheek,s*12.72,2.2,[[-8,20],[-2,21.9],[4,19],[6,9],[1,5],[-6,4.3],[-9,9]])
    if(id==='tide'||royal||jet){
      for(const [x,r,c] of [[13,5.6,rail],[13.6,5.15,cap],[14.2,4.41,b],[14.5,3.65,temple],[14.82,2.9,id==='tide'?0x129666:steel],[15,2.2,glass]]){
        a.tube(c,[s*x,13.3,-.7],[s*(x+.43),13.3,-.7],r,r*.95,16)
      }
      a.profile(cap,13.7*s,2.35,[[.1,6.1],[4.3,11.5],[3.6,18],[8,16],[8.65,7],[4,4.35]])
      a.profile(rail,14.9*s,.55,[[3,7],[4,8],[8.4,10],[8.4,9.4],[4.2,7.55]])
    }else{
      a.profile(b,13.7*s,1.46,[[-6.7,18],[-2.3,19],[3.8,16],[3.4,8.4],[-5.3,7.1]])
      for(let j=0;j<4;j++){
        const y=8.52+j*2.18
        a.profile(j===3?temple:m,14.4*s,1.35,[[-5.88,y-.5],[2.66,y+.67],[2.96,y+1.69],[-5.8,y+.51]])
      }
      a.profile(cheek,s*14.26,1.72,[[-8,18],[-6.5,19],[-6,7],[.3,5.3],[-6,4],[-8.4,7]])
    }
    a.profile(under,11.24*s,3.6,[[-3,5],[7,7],[10,14],[8,22],[12,17],[13.5,5],[6,2.92]])
    a.profile(cap,12.79*s,1.46,[[4.6,5.5],[8,9],[7,19],[10,17],[12,5],[8.5,4.5]])
    a.profile(steel,13.46*s,.49,[[5,6.5],[11.6,7.9],[11.65,8.3],[6.3,7.33]])
    // Each pair of auxiliary fins is seated into its own temple mechanism.
    if(id==='cirrus'){
      for(let j=0;j<3;j++){
        const y=10+3*j
        a.profile(j?cap:temple,s*(13.9+j*.62),1.87,[[1,y],[6,y+4],[21+j*2,y+6+j],[15,y+2],[6,y-1.4]])
      }
      a.spike(t,[s*14,18,4],[s*18.7,29,16],3,3)
    }else if(dark){
      a.profile(temple,11.3*s,4.2,[[-8,18],[6,24],[22,34],[16,18],[9,13],[3,12]])
      a.profile(p,13.3*s,1.85,[[-5,18],[3,22],[22,34],[13,21],[7,17]])
      a.profile(t,14.2*s,.75,[[-4,18],[9,25],[6,21]])
      a.spike(p,[s*11,9,2],[s*17,1,15],6,6)
    }else if(scout){
      a.profile(q,12*s,3,[[1,17],[5,22],[19,28],[12,17],[8,13]])
      a.profile(rail,13.4*s,1.3,[[3,18],[16,26],[10,19]])
    }else if(jet||id==='tide'){
      a.profile(temple,12*s,3,[[1,17],[4,21],[19,jet?29:23],[10,16]])
      a.profile(w,13.4*s,1.1,[[3,17],[18,jet?28:22],[10,17]])
    }
    // Laminated brow and spear-shaped crest with a raised central fold.
    a.wrap(s,[cap,cap,under],[
      [[0,28,-4],[5,27,-4.5],[9,24,-5],[11.2,22,-1]],
      [[0,23,-13],[5,23,-12.8],[9,21,-11.5],[12,18,-5]],
      [[0,15.1,-17.8],[5,17,-16.6],[9.6,18.1,-14.9],[12,16.6,-6]],
    ])
    f(cheek,-18.67,1.63,[[0,13.8],[2.5,18],[12.1,20.5],[11,17.75],[3.5,14.84]],.28)
    const edge=blade===bone?shadow:dark?0x721229:0xb76a16
    const heel=dark?10:jet?8:11, bend=scout?26:royal?22:23, dz=dark?-1:jet?-6:-8
    const width=scout?2.5:dark?6:jet?3.7:4.7
    a.foldedPanel([[rise,s*(span-.17),s*span,dz,dz,-.27],
      [bend,s*heel,s*(heel+width),-15.4,-14.9,-1.84],
      [18,s*2,s*9.3,-18.3,-17.1,-2.04],
      [15.2,s*.8,s*3.9,-18.9,-18.5,-1.12]],
      [[0,.16,edge],[.08,.51,blade],[.51,.98,blade===gold?sun:dark?0xee4350:cool],[.94,.3,blade],[1,.07,edge]],edge)
    if(id==='kiln'||royal||id==='vesper'){
      const x=royal?17:id==='kiln'?13.6:10.8,y=royal?46:id==='kiln'?37:36
      a.spike(royal?gold:id==='kiln'?ruby:cap,[s*5.5,18.1,-17.2],[s*x,y,-11],5.1,4)
    }
    if(id==='vesper'||id==='tide'){
      f(id==='vesper'?gold:p,-19.12,1.5,[[1.1,14.23],[5.3,17.5],[12,19.3],[8.4,16.8],[3,14.6]],.26)
    }
    // Forked temple armor, inset fasteners and cheek air channels.
    if(id==='kiln'||id==='cirrus'||royal){
      f(steel,-15.4,1.15,[[6.35,4.83],[8.2,10.6],[10.7,14.9],[9.9,10.1],[8.9,6.44]],.12)
      f(cheek,-16.1,1.29,[[5.6,2.37],[6.7,5.88],[9.3,9.76],[10.1,13.6],[10.5,8.9],[9.22,6.43]],.13)
      for(let j=0;j<2;j++)f(steel,-16.84,.43,[[7.21+j*.67,5+j*1.33],[8+j*.77,6.3+j*1.31],
        [8.69+j*.7,6.72+j*1.29],[7.8+j*.73,5.49+j*1.31]],.13)
    }
    if(scout){
      f(q,-17.8,3.4,[[5,4],[8.5,11.4],[10.32,17.23],[11,10.4],[10,5],[7,1.71]],.24)
      f(steel,-19.5,1.03,[[7.5,5],[9.1,12.7],[9.95,10.7],[9.24,6.3]],.24)
      f(0xae222c,-18.82,1.54,[[.18,14.09],[2.66,16.48],[8.26,17.33],[6.73,16.41],[1.77,14.7]],.2)
      a.profile(q,s*5.3,1.74,[[-12,22.2],[-7,27],[8,26.95],[11,21],[1,24]])
    }else if(dark){
      f(q,-15.98,1.7,[[5.8,2.6],[7.32,8.4],[10.15,11.33],[9.5,5.8],[7.3,2.1]],.104)
      a.spike(p,[s*10,10,-10],[s*6,-1.7,-15.3],4.7,5)
      a.spike(q,[s*3,20,-16],[s*8,37,-5],6,5)
      a.spike(p,[s*4,20,-17],[s*8,37,-5],3,4.7)
    }else if(id==='tide'){
      f(cap,-15.3,1.35,[[5,1],[7.8,9],[12.15,16],[11,8.8],[8.2,4.2]],.134)
      f(p,-15.9,.93,[[8.3,6.4],[11.7,15.29],[10.86,8.64]],.134)
    }else if(id==='vesper'){
      f(gold,-19.3,1,[[1.1,14.8],[3.19,17.4],[10.8,18.76],[4.17,16.58]],.23)
      a.spike(w,[s*5.41,17.83,-17.63],[s*28.4,29.1,-7.5],3.22,4.14)
    }else if(jet){
      a.spike(w,[s*6,20,-13],[s*19,29,-6],3.6,3)
    }
    a.profile(b,s*4.45,.8,[[-10,24],[-5,27],[3,29],[10,26],[7,25],[0,27.2]])
    a.profile(cap,s*4.82,1,[[ -10,24],[-4.9,27.7],[3,29.5],[10,26.5],[5,26.6],[0,27.8]])
    f(rail,12.6,2.1,[[1,6],[8,8],[9.6,16],[5,22],[1,22]])
    f(cap,13.38,1.84,[[2,6.3],[7.8,8.6],[8.9,16],[5,20.8],[1,21.7]])
    for(let i=0;i<3;i++)f(steel,14.43,1.1,[[1.6,9+i*2.7],[6.5,10+i*2.7],[6.8,11+i*2.7],[1.6,10+i*2.7]])
  }
  // Small chin key below the mask. Keep the vent rows exposed above it.
  a.hull(chin,[[-.22,2.13,2.2,0,-16.1],[1.3,3.65,3.71,0,-16.9],[4.9,3.1,3.48,0,-17.43],[6.1,1.85,1.8,0,-17.6]],.51)
  a.plate(dark?gold:scout?steel:0xec3941,-18.84,.56,[[-.82,1.46],[0,5.62],[.82,1.46],[0,.8]])
  const h=jet?45:royal?32:dark?30:31
  a.profile(under,0,5.63,[[-16,21],[-14,26],[-7,30],[3,30],[11,27],[14,20],[5,20]])
  a.profile(cap,0,4.56,[[-16,22],[-13,27],[-7,h],[2,h-(jet?11:1)],[10,27],[14,21],[4,19]])
  if(jet){
    a.profile(w,0,3.67,[[-14,24],[-6,47],[-3,42],[-1,28],[-8,24]])
    a.profile(m,1.88,.66,[[-9,32],[-4,34],[-4,35],[-9,33]])
  }
  a.hull(b,[[13,.69,1,0,-18.7],[18,8.4,5,0,-18],[24,6.9,6,0,-14],[28,4,5,0,-11]])
  const badge=dark?temple:scout?steel:royal||id==='kiln'?ruby:cap
  a.hull(badge,[[13.25,.4,1,0,-19.4],[18.35,7.6,4.5,0,-18.9],[22.3,6.3,4.8,0,-17.3],[25,5.8,4,0,-14.7]])
  a.hull(id==='vesper'||dark?t:cap,[[21,5.4,4,0,-16.6],[25.36,6.3,5,0,-15.8],[29,4.83,5,0,-10.8],[30.58,3.9,4,0,-7.45]])
  a.plate(b,-18.47,1.58,[[-2.36,21.94],[2.36,21.94],[2.05,25.51],[-2.05,25.51]])
  a.plate(glass,-19.37,.61,[[-1.8,22.32],[1.8,22.32],[1.56,24.98],[-1.56,24.98]])
  if(id==='vesper'||id==='cirrus'||id==='tide'||dark){
    a.hull(dark?0x27734e:id==='cirrus'?0x0d8a6a:id==='tide'?0x264998:0x374689,[[15.5,.35,1,0,-20],[18.7,5.6,3.13,0,-20.56],[21,4.3,2.37,0,-19.8]])
  }
  if(scout){
    a.hull(q,[[16,2.2,2,0,-19.5],[20,7.2,4,0,-19.45],[27,6,6,0,-16.4],[29,4.5,3,0,-10]])
    a.plate(steel,-21,1.44,[[-3.6,20.22],[3.6,20.22],[3.3,25.6],[-3.3,25.6]])
    a.plate(b,-21.91,1.17,[[-2.92,21],[2.92,21],[2.53,24.9],[-2.53,24.9]])
    a.plate(glass,-22.53,.79,[[-2,21.7],[2,21.7],[1.8,24.1],[-1.8,24.1]])
  }else if(dark){
    a.hull(p,[[21.5,4.2,4,0,-16.8],[26,6,6,0,-14.7],[31,4.84,5,0,-8],[35,.6,2,0,-5.5]])
  }else if(id==='kiln'||royal){
    a.plate(0x8a102c,-21.47,.57,[[-2.1,18.46],[2.1,18.46],[1.57,20.4],[-1.57,20.4]])
    for(let j=0;j<2;j++)a.block(0xef3d3c,0,18.8+j*.89,-21.86,3.58-j*.35,.42,.32)
  }
  a.hull(rail,[[19,7,4,0,12],[24,7,4,0,11],[28,4.84,5,0,8]])
  a.plate(b,14.07,1.3,[[-3.21,20],[3.21,20],[2.87,24],[-2.87,24]])
  a.plate(glass,14.81,.6,[[-2.26,21.43],[2.26,21.43],[2.03,23.34],[-2.03,23.34]])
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
  if(id==='kiln'){
    a.hull(q,[[37,23,14,0,-3],[42,19,16,0,-3],[46,15,11,0,-1]])
    a.hull(p,[[34,16,8,0,-14],[40,20,10,0,-11],[44,16,7,0,-9]])
  }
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
    // A two-piece neck guard ahead of each bearing. Dark slots and
    // contrasting sills delineate the upper and lower armor layers.
    const up=tall+(id==='mantis'?2:0)
    const rim=id==='hound'?p:tank?t:id==='kestrel'?p:w
    f(q,-14,8,[[7,32+up],[10,41+up],[13,47+up],[18,47+up],[21,36+up],[14,30+up]],.19)
    f(rim,-17.3,3.4,[[8,36+up],[12,46+up],[19,48+up],[17,39+up],[11,34+up]],.19)
    f(steel,-19.2,1,[[11,39+up],[14,44+up],[17,45+up],[16,43+up]],.19)
    const rise=id==='mantis'?5:id==='hound'?5:id==='vesper'?3:high?6:2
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
      vent(id==='kestrel'?23:20,rise*.7,tank?4:3,id==='loom'||id==='kestrel'?steel:gold,-28.7)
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
  for(const s of pair){
    const f=mirror(a,s)
    // A stepped lower return and a pair of visible catches under the inlets.
    f(q,-25,4,[[8,14],[12,10],[21,14+ (high?5:2)],[24,18+(high?5:2)],[20,19],[12,17]],.32)
    f(id==='hound'?p:id==='tide'?w:m,-27.6,1.6,[[10,15],[13,12],[22,17+(high?4:1)],[18,16],[13,14]],.32)
    for(let j=0;j<2;j++){
      const x=13+j*3
      f(j===0?m:steel,-29.5,1.48,[[x,16+j],[x+1.31,16.5+j],[x+2,19+j],[x+.3,18.7+j]],.32)
    }
  }
  if(tank){
    a.hull(q,[[10,11,13,0,-10],[22,28,16,0,-15],[36,22,12,0,-14],[39,10,8,0,-10]])
    optic(a,0,24,-22,10,0xffb128,p,14)
  }else if(id==='tide'){
    a.hull(q,[[12,10,9,0,-15],[19,20,14,0,-19],[33,21,18,0,-18],[39,12,9,0,-15]])
    a.socket(0,26,-27.1,9,[[1,.36,q],[1,-.12,steel],[.92,-.26,w],[.77,-.21,b],[.66,-.15,q],[.5,-.15,steel]],20)
    a.tube(0x08714e,[0,26,-28],[0,26,-29.5],5.7,5,16)
    a.tube(0x0b9975,[0,26,-29.5],[0,26,-30.3],4.9,3.63,20)
    a.tube(lamp,[-1.8,28,-30],[-1.8,28,-30.65],.81,.64,10)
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
    a.socket(0,27,-29.5,6.65,[[1,.4,q],[1,0,m],[.81,-.18,t],[.7,-.16,b],[.6,-.13,0x0a513d],[.37,-.23,0x14a479],[.12,-.25,0x55ffbe]],12)
    for(let j=0;j<3;j++)a.hull(j===0?steel:q,[[10+j*3,4+j*2,4,0,-24-j],[12+j*3,8+j*2,5,0,-25-j]])
  }else if(id==='mantis'){
    a.fairing(q,[[8,3,0,-20,4],[20,14,0,-26,6],[29,15,0,-23,5],[40,5,0,-15,4]])
    for(const s of pair){
      const f=mirror(a,s)
      f(steel,-29,6,[[0,9],[12,19],[17,36],[0,39]],.29)
      f(w,-32,5,[[0,10],[10,18],[16,37],[0,40]],.29)
      f(shadow,-34.7,1.3,[[1,11],[8,17],[13,32],[10,28],[6,18]],.29)
      for(let j=0;j<4;j++)f(q,-34.99,.76,[[1,17+j*3],[5+j,18+j*3],[5.5+j,19+j*3],[1,18+j*3]],.29)
      for(let j=0;j<3;j++)optic(a,s*(11.6+j*1.47),20+j*6,-30.7+j*.7,2.22,steel,t,10)
    }
  }else{
    const flight=id==='cirrus'
    a.fairing(flight?p:id==='kestrel'?ruby:0x133682,[[8,6,0,-15,5],[18,18,0,-22,7],[29,21,0,-25,6],[38,15,0,-20,5],[40,9,0,-12,4]])
    for(const s of pair){
      mirror(a,s)(id==='kestrel'?w:t,-28,4,[[1,13],[12,22],[11,27],[1,18]],.32)
      mirror(a,s)(q,-27,6,[[4,33],[10,39],[13,34],[4,29]],.22)
    }
    if(flight){
      a.socket(0,28,-31,7.7,[[1,.24,q],[1,-.02,steel],[.9,-.23,m],[.81,-.16,q],[.72,-.15,0x08293b],
        [.5,-.25,0x026050],[.22,-.28,0x007c66],[.13,-.31,0x49faa2]],18)
      a.tube(0x95ffeb,[-1.7,30,-32.5],[-1.7,30,-33.36],1,.71,8)
    }
    else if(id==='loom')a.hull(ruby,[[18,4,6,0,-24],[25,13,9,0,-28],[32,11,7,0,-27],[36,6,5,0,-19]])
    else {
      a.hull(q,[[9,4,7,0,-22],[17,12,7,0,-26],[27,14,6,0,-27],[32,10,6,0,-25]])
      a.hull(steel,[[10,3,5,0,-26],[19,8,5,0,-30],[25,8,4,0,-30]])
      a.plate(b,-31.6,2,[[-4,32],[4,32],[5,25],[0,20],[-5,25]])
      a.plate(0x069685,-32.8,1.3,[[-3,30],[3,30],[3,26],[0,24],[-3,26]])
    }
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
  const a=new Armor(1.25), [p,q,t,,w,m]=schemes[id],b=voidPaint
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
    // Two raised vanes wrap a curved inner shoulder, with a visible gap
    // between the heat shield and the intake below it.
    cowl(q,-8,10,3,23)
    a.hull(ruby,[[-9,12,18,x+5],[-3,26,26,x+7],[9,28,28,x+9],[17,22,24,x+13],[26,12,18,x+17],[32,5,13,x+18]],.44)
    panel(0x73152b,-13,7,[[-9,6],[2,16],[19,33],[24,27],[22,7],[14,-5],[3,-8],[-6,-7]],.11)
    panel(ruby,-16.6,4,[[-9,3],[2,14],[17,32],[23,29],[21,9],[12,-2],[4,-5],[-7,-4]],.11)
    panel(0xee3642,-19,1.4,[[-9,1],[2,10],[16,26],[10,13],[2,3],[-4,-1]],.11)
    panel(q,-18,4.1,[[-6,2],[1,8],[14,20],[22,24],[20,10],[14,2],[6,-2]],.13)
    panel(w,-20.1,3.6,[[-4,3],[3,11],[14,25],[19,22],[17,10],[11,4],[5,.7]],.13)
    panel(shadow,-22,1.3,[[1,4],[5,8],[16,20],[14,15],[9,8]],.13)
    panel(w,-22.7,1.24,[[2,4],[6,8],[13,15],[11,10],[6,5]],.13)
    panel(steel,-22.3,1,[[10,7],[14,12],[15,12],[13,8]],.13)
    panel(t,-22.91,1,[[10.8,7.8],[14.4,11.23],[13,8.75]],.13)
    a.profile(b,x+21,5,[[-9,3],[-5,19],[3,25],[10,21],[11,4],[6,-4]])
    for(let j=0;j<5;j++)a.profile(steel,x+23.4,2,[[-5,3+j*3],[8,6+j*3],[7,7.6+j*3],[-6,4.6+j*3]])
    panel(ruby,10,8,[[-8,6],[15,28],[20,29],[23,12],[14,-7],[0,-7]])
    panel(w,14.6,3,[[0,9],[15,24],[18,14],[9,2],[2,1]])
  }else if(id==='mantis'){
    cowl(q,-4,11,4,31)
    a.hull(q,[[-9,11,20,x+3],[-2,29,33,x+7],[8,34,36,x+8],[14,25,27,x+12],[18,10,14,x+19]],.36)
    panel(q,-16.7,6,[[-10,9],[-1,14],[22,17],[27,11],[22,-4],[13,-9],[-10,-4]],.15)
    panel(0x344263,-20,2.1,[[-9,10],[1,14],[22,16],[16,11],[-1,9]],.15)
    panel(w,-20,3.2,[[-9,2],[1,1],[9,-2],[21,1],[12,-9],[-2,-7],[-9,-4]],.14)
    panel(ruby,-21.6,2,[[0,2],[11,2],[28,11],[22,4],[13,0],[9,-2]],.14)
    panel(q,-21.4,1.6,[[5,6],[14,8],[25,15],[19,7],[11,4]],.15)
    for(let j=0;j<3;j++)panel(m,-22.43,.95,[[9+j*3,5.55+j],[11+j*3,8+j],[12+j*3,8.12+j],[10+j*3,5.8+j]],.15)
    a.spike(w,[x+20,5,7],[x+36,21,15],9,12)
    a.spike(q,[x+19,6,7],[x+32,17,15],8,15)
    rivet(a,x+1,9,-21.11,1.64)
    a.mark(w,1,x-1,5.4,-20.21,9,2,.15)
  }else if(id==='cirrus'){
    cowl(w,-7,11,8,27)
    panel(q,-10.3,13,[[-8,-7],[-4,9],[3,15],[30,20],[22,4],[7,-9]])
    panel(p,-15.5,7,[[-9,-2],[-6,10],[3,15],[18,13],[13,4],[6,-8]],.15)
    panel(t,-17.24,4,[[-6,8],[7,18],[31,21],[21,12],[8,7],[4,0]],.17)
    panel(0xffdc6d,-19.43,1.25,[[1,11],[8,17],[29,21],[20,17],[7,14]],.17)
    for(let i=0;i<3;i++){
      const y=6-i*5
      panel(q,-15.4+i,5,[[5,y-3],[13,y+3],[36-i*3,y+10],[25-i*2,y+1],[12,y-5]],.14)
      panel(w,-18.2+i,3,[[5,y-2],[13,y+4],[37-i*3,y+10],[25-i*2,y+2],[12,y-4]],.14)
      panel(shadow,-19.84+i,1,[[13,y],[32-i*3,y+7],[24-i*2,y+2]],.14)
    }
    a.socket(x+.8,3.7,-18.96,8.41,[[1,.54,q],[1,-.11,steel],[.89,-.24,p],[.76,-.22,q],
      [.69,-.17,b],[.6,-.2,0x293f68],[.39,-.27,0x172346],[.19,-.3,p]],16)
    a.profile(w,x+14,8,[[-7,4],[8,14],[28,20],[21,9],[2,-8]])
    a.profile(p,x+18.2,2,[[-5,4],[22,16],[17,10],[4,4]])
  }else if(id==='hound'){
    cowl(p,-10,11,10,30)
    // A double pauldron with a dark root, a hooked outer horn and an
    // ivory lining visible below it when the tether arm lifts.
    panel(q,-15,9,[[-9,9],[11,12],[23,1],[28,-18],[11,-7],[1,-11]],.18)
    panel(w,-18.8,3,[[-7,3],[11,7],[21,-3],[24,-14],[13,-6],[5,-7]],.17)
    panel(p,-18.5,8,[[-10,6],[-3,20],[10,15],[34,25],[25,5],[9,-4],[-2,-2]],.2)
    panel(0xd82b42,-22.1,2,[[-7,10],[-4,18],[8,12],[29,21],[11,7],[2,5]],.19)
    panel(q,-23,2,[[2,7],[26,18],[18,8],[7,3]],.2)
    panel(q,-21.36,2.61,[[-4,14],[3,12],[9,10],[9,7],[0,9]],.19)
    for(let j=0;j<3;j++)panel(steel,-23.61,.94,[[-4+j*2,13-j],[-3+j*2,13-j],[.8+j*2,9-j],[j*2,9-j]],.19)
    a.mark(cool,2,x+4,1,-22,5.8,1.23,.2)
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
    panel(q,-14.75,8.38,[[-8,10],[7,12],[27,25],[24,11],[11,8]],.15)
    panel(w,-18.81,4.41,[[-7,11],[8,14],[27,26],[23,15],[14,10],[2,9]],.15)
    panel(t,-21.47,1.43,[[3,11],[21,21],[17,16],[9,12]],.15)
    panel(p,-21.47,1.43,[[9,11],[20,17],[16,12],[12,11]],.15)
    a.mark(steel,2,x+3,11.2,-20.69,6,1.65,.15)
    a.profile(p,x+20,6,[[-4,10],[16,17],[23,5],[26,-12],[9,-2]])
  }else if(id==='kestrel'){
    cowl(p,-6,12,6,30)
    panel(w,-16,8,[[-10,7],[-4,16],[11,14],[33,23],[26,9],[11,-6],[-5,-8]],.17)
    panel(p,-19.5,3,[[1,7],[31,21],[22,9],[7,3],[-2,1]],.17)
    panel(q,-20,2,[[8,1],[22,8],[14,0],[7,-3]],.17)
    panel(gold,-21.4,1,[[0,6],[15,11],[6,6]],.17)
    for(let j=0;j<3;j++)panel(q,-21.3,.86,[[11+j*3,10+j*1.3],[13+j*3,11+j*1.3],[12+j*3,9+j*1.3],[10+j*3,8+j*1.3]],.17)
    panel(shadow,-20.36,1,[[1,11],[3,13],[11,13],[7,12]],.17)
    panel(p,-9,12,[[11,-2],[28,16],[24,0],[13,-15]],.16)
    a.spike(cool,[x+3,10,8],[x+17,24,24],12,10)
  }else if(id==='tide'){
    cowl(w,-6,11,4,22)
    panel(p,-16,5,[[-10,7],[1,13],[16,7],[12,-7],[2,-12],[-7,-4]],.08)
    panel(w,-18.5,4,[[-12,6],[-4,15],[7,13],[17,7],[12,4],[-4,9]],.1)
    panel(w,-19,3,[[-12,5],[-6,3],[-3,-5],[9,-10],[1,-12],[-10,-5]],.1)
    panel(q,-20,3,[[-6,6],[10,5],[12,0],[4,-6],[-2,-4]],.1)
    a.socket(x+3,.4,-22,5.26,[[1,.3,p],[1,-.1,m],[.86,-.2,q],[.65,-.14,b],[.52,-.16,0x145674],[.29,-.24,0x20957c]],16)
    panel(p,-11,9,[[-9,-1],[-2,6],[9,10],[16,15],[22,5],[19,-9],[10,-14]],.07)
    panel(w,-16,3,[[14,8],[16,14],[22,6],[20,1]],.07)
    panel(steel,-17.48,.9,[[15,8],[16,10],[21,5],[20,4]],.07)
    a.profile(w,x+12,5,[[-12,7],[4,13],[12,8],[5,-8],[-4,-10]])
  }else{
    // Long flared shell over a recessed gold actuator.
    cowl(w,-8,8,10,24)
    a.curve(gold,[[0,12,18,x+6],[8,19,21,x+9],[13,14,17,x+13],[19,3,9,x+20]],.84)
    panel(w,-12,11,[[-8,4],[-1,-8],[12,-14],[25,3],[32,21],[21,16],[14,5],[3,0]],.21)
    panel(b,-17.3,2,[[-7,-1],[7,-4],[18,4],[29,17],[20,2],[7,-6]],.23)
    panel(w,-17,7,[[-11,10],[-7,14],[-2,13],[0,4],[11,1],[8,-10],[-5,-8]],.11)
    panel(shadow,-17.83,1.7,[[10,-9],[19,2],[23,9],[26,11],[20,1]],.21)
    panel(cool,-18.86,1.4,[[8,-11],[18,1],[24,8],[18,-1],[13,-8]],.21)
    panel(gold,-11,7,[[5,3],[10,14],[25,18],[15,7]],.26)
    panel(0xffe178,-15,1.2,[[10,8],[13,13],[22,16],[16,13]],.26)
    for(let j=0;j<2;j++)panel(steel,-20.87,.72,[[-5+j*2,-1],[-4+j*2,-1],[-2+j*2,-4],[-3+j*2,-4]],.11)
    panel(ruby,-20.5,1,[[-8,5],[-4,8],[-3,1],[5,-1],[3,-3],[-6,0]],.11)
  }
  // Small chamfered service hatch and cooling slots, on the rear face.
  const mark=id==='hound'||id==='kestrel'?t:p
  a.profile(q,x+14,2,[[-7,4],[3,10],[10,7],[8,0],[-1,-3]])
  for(let j=0;j<3;j++)a.profile(m,x+15.1,1.5,[[-4+j*3,0],[-2+j*3,1],[1+j*3,6],[-1+j*3,6]])
  a.hull(q,[[-8,10,6,x+6,13],[-3,19,8,x+6,15],[6,17,7,x+5,14]])
  for(let i=0;i<3;i++)a.block(i===1?mark:m,x+6,-4+i*3,19,12-i,.9,2)
  // Recess the latches into the visible lip of each shoulder.
  if(id!=='cirrus'&&id!=='mantis'){
    rivet(a,x-4.75,4,id==='kiln'?-18.95:-20.1,.58)
    rivet(a,x-3.28,4,id==='kiln'?-18.95:-20.1,.44)
  }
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
      const h=id==='mantis'?44:71
      mirror(a,s)(q,10,12,[[7,1],[12,-h],[23,-h*.6],[22,8],[14,17]])
      mirror(a,s)(p,16,5,[[12,-1],[14,-h*.9],[23,-h*.58],[21,2]])
      mirror(a,s)(t,19,1.2,[[15,-14],[15,-h*.66],[18,-32],[18,-13]])
      if(id==='mantis'){
        f(q,14,7,[[15,6],[27,7],[36,18],[38,37],[31,32],[26,20]])
        f(q,18,3,[[21,13],[33,21],[36,32],[29,24]])
        f(l,20,1.8,[[25,19],[31,23],[34,28],[31,26]])
        a.spike(m,[s*19,1,12],[s*36,-32,21],11,11)
        a.spike(q,[s*18,5,18],[s*32,-24,24],10,7)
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
    // Each of the six radiator leaves has a common pinned root. The outer
    // covers wrap the two shorter vanes when the assembly is parked.
    const upper=part==='upper', n=part==='middle'?118:upper?146:134
    const u=upper?2.1:part==='middle'?0:-2.1
    a.plate(q,u,4,[[-6,1],[3,-4],[n-27,-3],[n,1],[n-20,10],[40,11],[17,9],[8,5]])
    for(const s of pair){
      const z=u+s*2.8
      a.plate(w,z,2,[[9,1],[19,9],[41,15],[n-31,13],[n,1],[n-21,2],[n-51,-2],[17,-2]])
      a.plate(0x95162b,z+s*1.25,1.2,[[23,6],[43,13],[n-25,10],[n-8,3],[n-30,6],[46,8]])
      a.plate(ruby,z+s*1.92,.57,[[32,7],[50,12],[n-25,9.6],[n-35,8]])
      a.plate(m,z+s*1.3,.84,[[15,2],[36,7],[n-31,3],[n-60,.7],[44,.6]])
      a.plate(q,z+s*1.8,.8,[[19,2.4],[39,6.1],[77,3.4],[48,2.17]])
      for(let j=0;j<4;j++)a.plate(t,z+s*2.32,.8,[[31+j*4,3.8],[34+j*4,5.1],[36+j*4,5.2],[33+j*4,3.8]])
      a.plate(steel,z+s*1.37,.6,[[n-41,.6],[n-38,3.8],[n-39,7],[n-38,6],[n-37,3.7],[n-40,.68]])
    }
    hinge(1,2,5.2)
  }else if(id==='cirrus'){
    // The leading spar carries a graduated row of long, cambered primaries.
    // Two shorter rows cover the bearings without filling the gaps at the tips.
    function quill(x:number,y:number,z:number,run:number,drop:number,width:number,bow:number,d:number,color:number){
      const row=(u:number,w:number,h:number):[number,number,number,number,number]=>[
        y-drop*u,width*w,d*h,x+run*u+4*bow*u*(1-u),z+d*(u*u-.07)]
      a.plume(color,[row(1,.009,.01),row(.94,.148,.19),row(.78,.42,.42),row(.56,.76,.7),
        row(.34,.98,.96),row(.19,1,1),row(.09,.88,.88),row(.022,.46,.49),row(0,.15,.25)])
    }
    if(part==='arch'){
      a.plate(q,0,9,[[-4,-6],[9,-3],[31,13],[49,32],[62,37],[67,26],[38,9],[21,-1],[8,-7]])
      a.plate(m,0,10,[[5,5],[21,29],[39,50],[50,49],[53,39],[31,27],[16,11]])
      for(const s of pair){
        a.plate(w,s*6,4,[[2,3],[18,26],[35,47],[47,51],[51,42],[33,29],[18,12]])
        a.plate(steel,s*8,1.4,[[10,12],[28,33],[32,34],[25,26]])
        a.plate(w,s*6.2,3,[[2,-5],[27,8],[55,30],[67,30],[48,12],[14,-6]])
      }
      line(11,4,38,26,1.8,m,5);line(11,4,27,17,1.35,t,6)
      hinge();hinge(57,25,8)
    }else if(part==='fan'){
      // The spines overlap at the shoulder and separate into long, swept
      // knife edges below the elbow. Offset each root through depth.
      for(let i=0;i<8;i++){
        const u=i/7
        quill(-12+50*u,15+9*u-18*u*u,-7+12*u,
          -18+71*u,118+91*Math.sin(u*2.12)+9*u,24+8*u,7+15*u,8.4+u,i===2||i===5?0xe1e9f6:w)
      }
      for(const s of pair){
        for(let i=0;i<7;i++){
          const u=i/6
          quill(-16+51*u,18+3*u-11*u*u,s*(6.4+5*u),-5+47*u,71+68*Math.sin(u*2.35),
            23.8+3*u,6+6*u,7.25,i===1||i===4?0xe7eef9:w)
        }
        for(let i=0;i<5;i++){
          const u=i/4
          quill(-12+43*u,27+8*u-14*u*u,s*(12+4*u),2+31*u,46+45*u-11*u*u,21+3*u,5.5,6.4,i===3?cool:w)
        }
        const z=s*15.2
        a.plate(m,z,3,[[-18,0],[-17,24],[-7,34],[15,38],[27,32],[39,18],[49,-4],[22,8],[2,14]])
        a.plate(w,z+s*2.5,4,[[-19,9],[-16,25],[-7,35],[12,40],[26,36],[41,22],[52,-8],[36,8],[21,15],[3,17],[-8,9]])
        a.plate(shadow,z+s*4.6,.83,[[-9,25],[8,34],[22,32],[33,23],[25,27],[9,30]])
        a.plate(0xfffdf8,z+s*5.1,1.2,[[-7,27],[8,35],[21,33],[30,26],[21,30],[10,32]])
        a.plate(t,z+s*5.5,.66,[[-6,23],[6,28],[17,28],[6,26]])
        quill(-11,25,s*18.4,6,51,18,1.5,6,w)
        quill(6,28,s*19.8,13,58,20,3,6.1,w)
        quill(19,25,s*19.2,26,58,19,5,6.4,w)
        a.plate(cool,s*21,3,[[-14,18],[-10,28],[2,35],[18,33],[29,24],[7,28]])
      }
      hinge(0,0,7)
    }else{
      a.plate(steel,0,8,[[-6,3],[4,16],[18,9],[22,-19],[4,-43],[-7,-12]])
      for(let i=0;i<5;i++){
        quill(1+i*4,-2+i,3*i,-3+10*i,142-i*15,15,4,8,i===2?cool:w)
        quill(1+i*4,7+i,6+i*2.3,3+6*i,70-i*5,14.2,3.6,6.3,w)
      }
      hinge()
    }
  }else if(id==='hound'){
    // A swept armored leading edge, two split trailing blades and a
    // retracting lower claw. Each span has a dark exposed load-bearing web.
    if(part==='sail'){
      const red=0xb42338, lit=0xd23748, wine=0x66132f
      a.plate(q,0,10,[[-7,-6],[3,9],[23,18],[42,37],[56,42],[76,26],[104,15],[132,-8],
        [143,-37],[114,-21],[79,-24],[65,-12],[45,-17],[15,-8]])
      a.plate(wine,0,9,[[42,18],[82,4],[109,-14],[124,-50],[93,-37],[75,-39],[50,-13]])
      a.plate(q,0,8,[[51,7],[99,-17],[114,-42],[110,-74],[90,-48],[73,-39]])
      for(const s of pair){
        const face=(c:number,z:number,d:number,path:Outline)=>a.plate(c,z*s,d,path,.085)
        face(p,5,5,[[2,2],[19,19],[42,37],[54,40],[75,26],[116,8],[140,-24],[103,-9],[88,-6],[63,5],[37,1]])
        face(lit,8.1,2,[[5,2],[31,27],[50,37],[66,27],[50,29],[24,10]])
        face(wine,8,2,[[11,1],[33,15],[44,16],[36,9],[29,3]])
        face(steel,7,4,[[32,32],[39,44],[57,49],[52,39],[46,25]])
        face(red,9.1,3,[[33,34],[43,45],[61,50],[54,43],[42,33],[45,25]])
        face(q,8,2.5,[[43,21],[63,23],[84,13],[114,-7],[92,-3],[72,2],[59,10],[51,11]])
        face(t,9.4,1.2,[[49,22],[60,22],[85,10],[59,19]])
        face(red,8.5,3,[[59,31],[100,21],[122,8],[138,-15],[114,-2],[92,6],[80,16]])
        face(lit,10,1.2,[[78,24],[98,19],[116,9],[99,14]])
        face(wine,7,3,[[38,-6],[65,2],[80,-9],[123,-20],[141,-46],[107,-30],[88,-30],[71,-23]])
        face(red,9,2.6,[[44,-5],[64,-2],[89,-14],[121,-22],[134,-39],[107,-26],[83,-23],[67,-15]])
        face(lit,10.4,1.3,[[80,-16],[118,-23],[127,-31],[114,-25],[88,-20]])
        face(p,5.1,3,[[55,-13],[86,-30],[103,-37],[110,-62],[93,-46],[74,-40]])
        face(steel,6.6,1.5,[[78,-36],[95,-40],[104,-51],[93,-43]])
        for(let j=0;j<3;j++)face(b,9.67,1.55,[[19+4*j,7+3*j],[29+4*j,9+3*j],[27+4*j,7+3*j],[17+4*j,5+3*j]])
        face(b,10.1,1.5,[[95,13],[102,13],[108,8],[102,11]])
      }
      a.spike(q,[104,-5,0],[149,-47,0],14,11)
      a.spike(p,[105,-3,0],[149,-47,0],9,12)
      hinge(49,35,6)
    }else{
      a.plate(q,0,9,[[-5,-6],[1,9],[28,8],[54,-9],[76,-30],[84,-76],[57,-47],[29,-34],[11,-12]])
      for(const s of pair){
        a.plate(p,s*5,4,[[1,5],[26,8],[55,-12],[76,-33],[82,-63],[65,-41],[43,-26],[23,-15]])
        a.plate(0xc32a3b,s*7,2,[[8,6],[23,6],[48,-13],[32,-8]])
        a.plate(steel,s*7,1.5,[[28,-6],[61,-30],[71,-47],[54,-31]])
        a.plate(0x651328,s*4,3,[[12,-9],[28,-17],[49,-37],[57,-61],[30,-38]])
      }
      a.spike(q,[28,-28,0],[57,-80,0],19,13)
      a.spike(p,[29,-28,0],[55,-70,0],11,15)
    }
    hinge()
  }else if(id==='loom'){
    const blue=0x1549ac
    if(part==='yoke'){
      skin([[-8,-13],[6,-19],[30,-9],[35,21],[24,41],[18,13],[1,9]],q,m,10)
      hinge(18,12,8.5)
    }else if(part==='dragoon'){
      // The two faces clamp the same narrow launch rail. A continuous
      // spine leads to the registered emitter at y = 124 on separation.
      a.hull(q,[[0,8,10],[8,18,15],[36,21,14],[72,15,12],[113,6,8],[123,3,5]],.34)
      a.plate(b,0,8,[[0,6],[13,20],[16,61],[5,116],[2,120],[-2,101]])
      for(const s of pair){
        const face=(c:number,z:number,d:number,path:Outline)=>a.plate(c,z*s,d,path,.07)
        face(blue,6.43,3.7,[[-10,6],[2,13],[11,33],[10,57],[2,118],[-3,109],[-10,56]])
        face(0x2663c6,8.6,1.4,[[-9,18],[-4,23],[-4,52],[1,109],[-4,86],[-8,54]])
        face(q,8.74,1.38,[[6,24],[10,35],[9,61],[4,87],[5,55]])
        face(w,8.54,1.2,[[-9,10],[1,15],[9,32],[-2,24],[-8,22]])
        face(t,9.31,1.3,[[4,25],[10,32],[9,39],[6,34]])
        face(steel,9.15,1.29,[[-6,47],[5,55],[4,58],[1,55],[-7,50]])
        face(q,9.28,1.35,[[-4,62],[1,67],[0,95]])
        face(m,7.33,1.6,[[1,98],[5,96],[3,112],[1,120],[-1,117]])
        for(let j=0;j<3;j++)face(b,9.6,1.4,[[-5,29+3*j],[2,32+3*j],[2,34+3*j],[-5,31+3*j]])
      }
      a.tube(m,[0,110,0],[0,122,0],3.5,2.5)
      a.tube(l,[0,122,0],[0,124,0],2.5,1.8)
      hinge(0,7,5.8)
    }else if(part==='spar'){
      a.plate(q,0,7,[[1,0],[11,12],[17,73],[13,96],[1,71],[-5,34]])
      for(const s of pair){
        a.plate(blue,s*4.2,2.2,[[4,7],[10,18],[15,68],[12,83],[3,59]])
        a.plate(t,s*5.6,1.12,[[7,21],[9,24],[11,59],[8,50]])
      }
    }else{
      a.plate(q,0,13,[[-7,-3],[7,1],[16,21],[14,46],[7,81],[3,103],[-5,82],[-13,30]])
      for(const s of pair){
        a.plate(p,s*6.8,3,[[0,4],[13,21],[12,39],[3,71],[-10,31]])
        a.plate(m,s*8.46,1.24,[[-8,26],[-1,39],[11,46],[5,46],[-8,38]])
        a.plate(t,s*8.52,1.9,[[-4,6],[7,15],[9,21],[1,15],[-5,15]])
      }
      hinge()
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
    // Split engine fairings around the drive axle. A swept porcelain
    // trailing blade detaches visually from the shorter blue ram intake.
    a.hull(q,[[-77,4,6,6,0],[-42,20,20,2,0],[-8,26,25,0,0],[15,24,24,-1,0],[28,9,15,-3,0]],.36)
    a.plate(w,0,9,[[-13,16],[-9,34],[2,22],[-2,-9],[-8,-51],[-26,-105],[-25,-59],[-21,-9]])
    a.plate(steel,0,12,[[-10,12],[-5,22],[-4,-30],[-19,-79],[-14,-39]])
    for(const s of pair){
      const plate=(c:number,z:number,d:number,poly:Outline)=>a.plate(c,z*s,d,poly)
      plate(w,6.7,3.64,[[-12,19],[-7,33],[1,20],[-8,-39],[-26,-105],[-24,-58],[-19,-10]])
      plate(m,8.7,1.41,[[-15,-12],[-12,-28],[-18,-61],[-21,-66],[-19,-24]])
      plate(q,9.5,.81,[[-14,-9],[-11,-20],[-13,-24],[-16,-12]])
      plate(w,10,6.3,[[-13,11],[-9,30],[3,29],[11,17],[13,-5],[1,-14],[-12,-2]])
      plate(steel,13.44,1.46,[[-10,21],[-5,25],[4,23],[7,19],[-6,20]])
      plate(0x244db3,13,4.4,[[-12,4],[-8,16],[2,19],[11,12],[14,1],[10,-31],[5,-66],[1,-77],[-8,-42]])
      plate(0x3961c8,15.5,1.7,[[-11,2],[-7,13],[1,16],[8,11],[11,4],[3,-57],[-2,-65],[-7,-38]])
      plate(q,16.4,1.3,[[7,9],[10,5],[8,-23],[4,-37],[4,-14]])
      plate(p,16.61,1.26,[[-10,4],[-4,10],[4,11],[3,-33],[-1,-61],[-8,-27]])
      plate(m,17.24,.68,[[-8,-19],[3,-22],[3,-23],[-8,-20]])
      for(let j=0;j<3;j++)plate(b,17.37,.8,[[-5,7-j*3],[2,8-j*3],[2,9-j*3],[-5,8-j*3]])
      a.mark(w,2,-3,-12,s*17.35,8,2.28)
    }
    a.tube(q,[-3,0,0],[15,0,0],7,7,10)
    for(let j=0;j<3;j++)a.tube(j===2?l:m,[14+j,-3,1],[15+j,-3,1],5-j,5-j,12)
  }else if(id==='vesper'){
    const top=part==='upper'
    a.hull(q,[[-74,3.2,3.7],[-51,6.75,6],[-17,13,9.8],[0,10,10],[4,7,6]],.3)
    for(const s of pair){
      const f=mirror(a,s), reach=top?11:9.8
      f(p,0,8,[[0,4],[8,0],[reach,-14],[8,-29],[4,-72],[1,-73],[1,-28]])
      for(const d of pair){
        f(0xd9243e,d*4.53,1.7,[[.4,-2],[7,-4],[reach-1,-15],[6,-34],[3,-64],[2,-26]])
        f(0x7f0b29,d*5.42,1.2,[[2,-6],[5,-10],[6,-20],[3,-39],[3,-19]])
        f(0xe52c45,d*6.17,1.17,[[2,-7],[4,-11],[5,-19],[3,-28],[3,-17]])
        f(steel,d*5.81,1.1,[[1,-37],[4.8,-33],[4.8,-34.4],[1,-38]])
        f(top?w:p,d*5.56,1.2,[[1,-1],[6,-4],[8,-13],[5,-10]])
      }
    }
    for(const s of pair){
      a.plate(b,s*6,1.72,[[-1,-9],[1,-9],[.92,-72],[-.92,-72]])
      a.plate(0x288098,s*6.85,.72,[[-.56,-34],[.56,-34],[.4,-58],[-.4,-58]])
    }
    a.tube(q,[0,-70,0],[0,-74,0],3.88,3.48,10)
    a.tube(l,[0,-74,0],[0,-74.6,0],2,1.77,10)
    hinge(0,0,4.3)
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
    const accent=boot&&id==='mantis'?q:boot||node.name==='waist'||node.name==='shield'||id==='tide'?red:p
    const stealth=id==='mantis' && /^(knee|elbow|waist)$/.test(node.name)
    const enamelPlate=id==='kestrel' && /^(thigh|apron|hipGuard|elbow|arm)$/.test(node.name) ||
      id==='vesper' && (node.name==='elbow'||node.name==='arm')
    const houndLeg=id==='hound' && (node.name==='thigh'||node.name==='knee'||node.name==='arm')
    const lower=id==='mantis' && node.name==='knee'
    for(let j=0;j<shade.count;j++){
      const r=shade.getX(j),v=shade.getY(j),b=shade.getZ(j),hi=Math.max(r,v,b)
      // The old stealth suit uses dark blue-black for its *armor* and
      // near black for the skeleton. Keep joint shadows, enamel the shells.
      if(stealth && hi>.029 && hi<.092 && b>r*1.4){
        const h=hi<.05?.78:.97
        const shell=lower?p:w
        shade.setXYZ(j,shell.r*h,shell.g*h,shell.b*h)
        continue
      }
      if(hi<.067)continue
      // Separate brass knee shields from vermilion and deep red enamel.
      if(r>.38 && v>.21 && b<v*.47 && r>v*1.1){
        const h=.67+.34*r
        shade.setXYZ(j,t.r*h,t.g*h,t.b*h)
        continue
      }
      if(houndLeg && r>v*2.1 && r>b*1.65){
        const h=.44+1.22*r
        shade.setXYZ(j,p.r*h,p.g*h,p.b*h)
        continue
      }
      const enamel=r>v*1.65&&r>b*2
      const ceramic=enamel && v<b*2.8 && enamelPlate
      const c=ceramic?w:weapon && hi<.24?q:v>r*2&&v>b*1.1?l:enamel?(v>b*3&&v>.095?t:accent):
        b>r*1.84?(hi>.24?p:q):hi>.49?w:hi>.25?m:q
      const h=ceramic?.78+.21*hi:c===q||c===m?.61+hi*.61:c===l?1:.42+.63*hi
      shade.setXYZ(j,c.r*h,c.g*h,c.b*h)
    }
  })
}
