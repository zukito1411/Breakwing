import { bladeLength } from './epyonMotion'
import { packMech } from './mechBody'
import { DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, type Texture, type Object3D } from 'three'
import { tallFrame } from './mechStance'
import { Armor } from './mechArmor'

// Suit coordinates are in the same frame as the flight skeleton. The armor
// faces -Z. The toe sensors and paired fangs become the dragon heads.
const wine=0x64172a, red=0xb52a43, edge=0xe45667, ruby=0x952039
const blue=0x28344b, dark=0x13182a, slate=0x515e76, silver=0x9ba8c5, white=0xedefff
const gold=0xffb821, green=0x29ff77, black=0x080d18
type Path=[number,number][]
const shell=()=>new Armor(1.24)
function mirror(a:Armor,s:number){
  return (ink:number,z:number,d:number,path:Path,rake=0)=>
    a.plate(ink,z,d,path.map(([x,y])=>[s*x,y]),.085,rake*s)
}
function bearing(a:Armor,x:number,y:number,z:number,r:number) {
  a.tube(dark,[x-r,y,z],[x+r,y,z],r,r,12)
  for(const sign of [-1,1])for(const [color,k,h] of [[slate,.84,1.12],[black,.61,1.18],[silver,.33,1.24]]){
    a.tube(color,[x+sign*r,y,z],[x+sign*r*h,y,z],r*k,r*k,10)
  }
}
function helm(){
  const a=shell()
  a.curve(blue,[[-3,18,17],[2,23,20],[11,25,22],[17,21,20],[21,13,16]],.7,12)
  a.hull(dark,[[-3,18,10,0,6],[9,25,13,0,6],[17,19,11,0,5]])
  // A continuous black socket behind the eye slits and the stepped cheek guards.
  a.plate(black,-11,4,[[-11,13],[0,11],[11,13],[8,4],[0,2],[-8,4]])
  a.plate(white,-13.7,3.2,[[-7,7],[0,6.6],[7,7],[6,3],[4.8,2.4],[2.7,-.2],[1,1.6],[-1,1.6],[-2.7,-.2],[-4.8,2.4],[-6,3]])
  a.plate(ruby,-12,4,[[-7,3],[-2,0],[0,2],[2,0],[7,3],[4,-2],[0,-4],[-4,-2]])
  for(const s of [-1,1]){
    const p=mirror(a,s)
    p(blue,-12.3,4,[[5.5,5],[11,12],[14,10],[10,5],[10,-3],[5.2,-4],[6.6,2]],.08)
    p(slate,-14.3,1,[[6,5],[10,9],[12,9],[8,4],[7,-2]],.08)
    p(0x45df66,-13.7,1.5,[[1.8,7.6],[8.8,10.3],[6.1,7.5],[2.2,6.6]],.04)
    p(0xb2ffcc,-14.55,.4,[[3,7.5],[6.9,9],[5.6,7.75]],.04)
    p(blue,-13.8,3.1,[[-.1,7.7],[0,15],[7.2,17],[12,10],[8,10.9],[3.8,8]],.10)
    p(0x414962,-15.5,.7,[[0,7.9],[0,13],[6,15],[4,9]],.1)
    // Swept ear vanes have a deep root and a pair of separated, raked gills.
    p(wine,1,12,[[9,0],[11,13],[27,26],[21,9],[16,-1]],.18)
    p(red,-6,7,[[11,10],[12,15],[27,26],[19,9],[13,5]],.37)
    p(edge,-9.6,1.1,[[12,15],[26.8,26],[15,14],[12,11]],.37)
    p(ruby,-7,4,[[10,9],[14,12],[20,11],[16,-1],[10,-1]],.11)
    p(0x431122,-9.1,1,[[10,2],[12,8],[18,11],[15,1]],.11)
    for(let j=0;j<2;j++){
      const y=1.4+3.8*j
      p(red,-15,4,[[9.2,y],[13,y+3],[20+j,y+5.3],[14,y+1.6]],.55)
      p(edge,-17.1,.6,[[9.2,y],[13,y+3],[20+j,y+5.3],[13,y+2.4]],.55)
    }
    const horn:Path=[[.5,10.2],[3,16],[10,19.5],[11.4,22],[28,30],[28.8,29],[15,19],[9.1,13.9],[8.6,15.7],[3,10.6]]
    p(wine,-15.5,3.2,horn,.135)
    p(red,-17.25,1.5,horn,.135)
    p(edge,-18.2,.75,[[2,15],[10,19.5],[11.4,22],[28,30],[12,21],[10.5,18.9],[3,13.6]],.135)
    a.tube(silver,[s*9,8,1],[s*12.5,8,1],2.4,2.1)
    a.block(wine,s*9,7,6,5,14,8)
    a.block(ruby,s*5,10,10,2.8,12,4)
  }
  for(const y of [3.4,4.9])a.plate(0x777b89,-15.42,.45,[[-2,y],[0,y+.32],[2,y],[2,y-.44],[0,y-.16],[-2,y-.44]])
  a.hull(ruby,[[-6,1.7,2,0,-15],[-4,3.3,5,0,-15],[-1,3.6,5.6,0,-14],[1.6,2.6,3,0,-14.5]])
  a.plate(red,-17.7,.7,[[-1,-4],[0,.2],[1,-4],[0,-6]])
  a.hull(blue,[[14,9,24],[20,8,26],[25,6.7,23],[27,5,16]])
  a.plate(dark,-13.1,1.9,[[-3.2,22],[3.2,22],[3.4,16],[-3.4,16]])
  a.block(0x166a39,0,19,-14.4,4.8,5,1)
  a.block(0x55e45d,0,18.5,-15,3.3,3.7,.6)
  a.plate(ruby,-16.8,4,[[0,9],[-3.6,12],[-2.8,18],[2.8,18],[3.6,12]])
  a.plate(red,-19,1,[[0,9],[-3.2,13],[-2.3,17],[2.3,17],[3.2,13]])
  a.plate(wine,-19.6,.5,[[-1.3,13],[0,12.4],[1.3,13],[0,11.4]])
  a.block(green,0,18,12.8,4,2.6,1)
  return a
}
function chest(){
  const a=shell()
  // Short rib cage, pinched at the belt, with the collar behind the intake decks.
  a.hull(wine,[[-2,28,20],[4,34,24],[11,30,23],[18,43,28],[28,49,30],[36,41,26]])
  a.hull(blue,[[19,37,25],[24,50,32],[33,50,31],[39,33,22]])
  a.tube(black,[0,35,0],[0,47,0],7,5.5)
  a.tube(slate,[0,41,0],[0,44,0],6.3,6)
  a.hull(blue,[[35,19,17,0,-5],[38,24,17,0,-5],[41,19,12,0,-6]])
  a.hull(red,[[36,16,8,0,-14],[40,10,8,0,-10]])
  a.plate(0x46506a,-14,2,[[-10,39],[-4,42],[4,42],[10,39],[7,37],[-7,37]])
  for(const s of [-1,1]){
    const p=mirror(a,s)
    p(ruby,-9,7,[[6,17],[12,23],[22,22],[19,10],[16,8],[18,1],[9,0]],.15)
    p(blue,-14,6,[[6,22],[13,20],[13,13],[11,12],[8,1],[6,4]],.08)
    p(slate,-17,1.1,[[10,19],[13,19],[12,14],[10,12],[8,3],[9.2,14]],.08)
    p(dark,-16,2,[[9,1],[11,9],[13,12],[12,7]],.1)
    // The lip, recessed amber duct and upper louvre each face a different plane.
    p(dark,-18,9,[[5,21],[8,34],[21,36],[25,33],[27,19],[23,22],[13,20]],.23)
    p(blue,-22,3,[[6,31],[9,36],[23,37],[26,31],[23,32],[10,29]],.23)
    p(slate,-23.6,1,[[8,34],[11,35.4],[22,36.5],[23,35.6],[11,34.2]],.23)
    p(0x743908,-22,2.4,[[7,28.6],[22,31.4],[23,25],[11,22],[7,23]],.23)
    p(0xe49412,-23.4,1.5,[[8,28],[21,30.3],[22,26],[11,23],[8,23.7]],.23)
    p(gold,-24.2,.6,[[9,25],[21,28.5],[22,26.3],[11,23.4],[9,23.7]],.23)
    p(blue,-23,3,[[21,36],[25,34],[27,19],[23,22],[21,29]],.23)
    p(slate,-24.5,.9,[[22,34],[24,33],[26,21],[23,25]],.23)
    a.hull(blue,[[31,13,14,s*15,-9],[38,11,14,s*15,-8],[42,10.5,10,s*15,-7]])
    a.plate(black,-34.5,2,[[s*9.5,34.4],[s*10.6,41.4],[s*19.6,41.4],[s*20.7,35]],.07,0,.48)
    for(let j=0;j<2;j++){
      const x=s*(13+j*3.6)
      a.profile(0x909198,x,1.35,[[-20,35],[-16,41],[-13,41],[-15,35]])
    }
    p(blue,14,7,[[4,21],[22,31],[17,11],[10,5]])
    p(ruby,18,3,[[7,16],[19,29],[16,17],[11,9]])
    a.tube(silver,[s*17,22,7],[s*12,4,9],1.6,1.2,8)
    a.profile(dark,s*20,3.2,[[-8,20],[7,22],[9,14],[1,12],[-6,14]])
    for(let j=0;j<3;j++)a.profile(slate,s*21.6,1.2,[[-6,19-2*j],[6,21-2*j],[5,20-2*j],[-6,18-2*j]])
  }
  a.hull(ruby,[[1,12,9,0,-11],[9,15,11,0,-11],[18,17,12,0,-12],[23,15,12,0,-11]])
  for(let j=0;j<3;j++){
    const y=9+4*j
    a.plate(j===2?red:ruby,-16.8-j*.56,2.9,[[-6.9,y+3.6],[6.9,y+3.6],[6,y-.7],[4,y+.2],[-4,y+.2],[-6,y-.7]])
  }
  a.plate(wine,-16,3,[[-5,9],[5,9],[4,1],[-4,1]])
  a.plate(0xcf7612,-17.6,1.6,[[-3.8,8],[3.8,8],[3.6,1.6],[-3.6,1.6]])
  for(const y of [2.7,5.8])a.block(gold,0,y,-18.5,6.5,2.4,1.2)
  a.hull(blue,[[19,13,12,0,-17],[24,19,15,0,-17],[33,20,14,0,-17],[38,14,13,0,-14],[40,11,8,0,-9]])
  a.hull(red,[[29,19,12,0,-19],[35,17,13,0,-17],[38,14,10,0,-15]])
  a.plate(white,-24,4,[[-11,28],[-7,29],[-6.2,34.8],[6.2,34.8],[7,29],[11,28],[10,26.5],[6,23.3],[-6,23.3],[-10,26.5]])
  // The lens stays round in front projection, seated inside the ivory bezel.
  for(const [z,r,t,c] of [[-26,4.85,4.5,dark],[-26.55,4.45,4.1,0x154622],[-27.15,4,3.55,0x328322],
      [-27.65,3.55,2.85,0x45bc25],[-28,2.85,1.75,0x63e344],[-28.25,1.76,.6,0xa7ff72]])
    a.tube(c,[0,29,z],[0,29,z-.6],r,t,20)
  a.tube(white,[-1.8,30.7,-28.1],[-1.8,30.7,-28.75],.64,.55,8)
  return a
}
function skirt(){
  const a=shell()
  a.hull(dark,[[-24,23,22],[-15,41,30],[-4,43,29],[3,32,25]])
  a.plate(wine,-16,10,[[-9,4],[9,4],[8,-22],[0,-42],[-8,-22]],.11,0,.16)
  a.plate(ruby,-21,5,[[-7,3],[7,3],[8,-11],[5,-25],[0,-41],[-5,-25],[-8,-11]],.11,0,.16)
  a.plate(red,-23.7,2,[[0,-15],[4,-17],[3,-28],[0,-40]],.1,0,.16)
  a.plate(red,-24,3.6,[[-7,1],[7,1],[8,-10],[4,-18],[2.8,-14],[-2.8,-14],[-4,-18],[-8,-10]],.1,0,.16)
  a.plate(ruby,-26,1.5,[[-6,2],[6,2],[5,-3],[0,-6],[-5,-3]])
  a.block(wine,0,-1,-27.2,2.4,3.5,1)
  a.block(slate,0,-1,15,27,17,7)
  a.block(black,0,-1,19,18,14,4)
  for(const s of [-1,1]){
    const p=mirror(a,s)
    // Long navy apron lames flare over the thigh, with an open notch at the hem.
    const apron=(ink:number,z:number,d:number,path:Path)=>a.plate(ink,z,d,path.map(([x,y])=>[x*s,y]),.08,s*.23,.20)
    apron(dark,-19,6,[[7,4],[19,4],[26,-6],[30,-21],[21,-33],[19,-32],[10,-42],[7,-15]])
    apron(blue,-22,4,[[8,2],[19,3],[25,-6],[28,-21],[20,-32],[18,-31],[10,-38],[8,-16]])
    apron(0x38435d,-24.2,1.6,[[8,2],[18,2],[19,-4],[15,-7],[11,-16],[8,-15]])
    apron(slate,-24.7,1.2,[[8,3],[19,4],[20,1],[11,1]])
    apron(dark,-24.7,1.8,[[14,-6],[18,-8],[18.5,-18],[15,-16]])
    apron(0x7b7a82,-25.6,.9,[[15,-7],[17,-9],[17.8,-17],[16,-16]])
    apron(dark,-24.1,1.2,[[19,-24],[27,-16],[27,-20],[20,-27],[21,-31],[19,-30]])
    apron(slate,-24.8,.8,[[10,-36],[18,-29],[19,-30],[10,-39]])
    for(const y of [0,-3])a.tube(silver,[s*18,y,-20],[s*18,y,-21.7],.85,.65,7)
    a.tube(silver,[s*11,6,18],[s*11,-7,18],2.6,2.2,8)
    p(dark,14,7,[[2,1],[19,2],[29,-26],[6,-36]])
    p(blue,18,3,[[4,-1],[18,1],[26,-24],[8,-32]])
    p(ruby,20,3,[[6,-3],[17,0],[21,-18],[10,-26]])
    p(wine,0,22,[[16,3],[25,1],[36,-18],[34,-30],[28,-22],[19,-12]])
    p(red,-10,6,[[20,2],[25,0],[34,-15],[32,-23],[35,-26],[33,-31],[26,-20],[22,-7]])
    p(ruby,-13,3,[[23,-3],[27,-8],[32,-17],[30,-21],[27,-15]])
    a.profile(ruby,s*28,6,[[-11,-11],[-6,-3],[8,-4],[13,-15],[8,-26],[-7,-23]])
    a.tube(wine,[s*26,-10,1],[s*32,-10,1],6,5,10)
    a.tube(red,[s*32,-10,1],[s*32.8,-10,1],4,3.8,10)
  }
  return a
}
function shoulder(){
  const a=shell()
  a.hull(dark,[[-16,19,23],[-9,25,32,4],[6,29,34,6],[13,22,24,7]])
  // A vaulted roof joins the front and back faces. The tip is capped in navy.
  a.hull(ruby,[[-7,22,29,10],[5,32,36,12],[14,25,35,18],[22,17,33,25],[26,6,31,31]],.14)
  for(const s of [-1,1]){
    const p=(ink:number,z:number,d:number,path:Path)=>a.plate(ink,s*z,d,path,.09,-s*.13)
    p(blue,14,7,[[-5,9],[9,17],[31,25],[27,2],[22,-13],[6,-14],[-5,-18]])
    p(wine,17,6,[[0,-9],[-6,6],[4,13],[17,21],[32,26],[26,2],[21,-9]])
    p(red,20,4,[[-2,6],[1,13],[16,21],[32,26],[26,9],[21,6],[18,10],[2,4]])
    p(edge,22,1,[[1,13],[16,21],[31,25.7],[17,20],[2,11]])
    p(ruby,20,4,[[2,3],[17,9],[21,5],[26,8],[21,-8],[13,-8],[11,-9],[4,-9]])
    for(let j=0;j<2;j++){
      const y=2-j*4.6, x=18-3*j
      p(dark,22.2,1.1,[[2,y],[x,y+5],[9,y-.3],[3,y-2.9]])
      p(0x687088,22.9,.55,[[3,y-.4],[x-1,y+4.4],[5,y-1.4]])
    }
    p(blue,20,5,[[24,5],[28,16],[31,26],[35,28],[33,19],[30,14],[31,13],[27,3],[28,2],[25,-2],[22,0]])
    p(slate,22.6,1.5,[[26,7],[32,25],[34,26],[32,19],[29,14],[30,13],[27,9]])
    p(dark,19,8,[[-10,12],[-3,15],[4,11],[8,-14],[0,-19],[-5,-14]])
    p(ruby,22,5,[[-9,11],[-4,14],[2,12],[4,5],[-6,1]])
    p(red,22,5,[[-6,.3],[4,4],[7,-9],[0,-12],[-3,-9]])
    p(wine,24.6,1.3,[[-4,6],[2,8],[2,5]])
    p(slate,22.7,1.1,[[-1,-13],[7,-10],[7,-14],[2,-16]])
    a.mark(0xf4bbc1,3,11,14,s*(22.15-.13*11),6.4,1.65,-s*.13)
    p(wine,22.3,.85,[[20,-5],[22,1],[22.8,1],[21,-5]])
  }
  a.hull(blue,[[3,5,34,25],[12,5,33,29],[22,5,32,32],[27,2,30,34]])
  // Close the end cap between the two faces with a sloping vent housing.
  a.hull(ruby,[[5,7,28,25],[12,8,29,28],[20,6,29,31],[25,3,28,32]],.17)
  a.profile(wine,33.4,2,[[-11,18],[-10,23],[10,23],[11,17],[7,12],[-6,12]])
  a.profile(red,34.3,1.8,[[-10,18],[-9,22],[9,22],[10,18],[7,14],[-6,14]])
  a.profile(dark,35.2,.9,[[-7,19],[7,19],[6,17],[-6,17]])
  a.profile(slate,35.7,.55,[[-6,18.7],[6,18.7],[5,18.1],[-5,18.1]])
  a.hull(red,[[7,11,44,-4],[12,10,41,-4],[15,8,30,-4]])
  a.profile(blue,23,6,[[-13,6],[-6,14],[9,12],[15,4],[0,-9],[-10,-7]])
  a.profile(black,26,2,[[-10,5],[-4,10],[9,9],[11,3],[4,-5],[-7,-3]])
  for(let j=0;j<4;j++)a.profile(slate,27.3,1.8,[[-8+j*4,5],[-6+j*4,7],[-3+j*4,-2],[-5+j*4,-3]])
  return a
}
function arm(){
  const a=shell()
  bearing(a,0,0,0,8)
  a.hull(dark,[[-32,11,11],[-24,12,14],[-16,16,16],[-6,16,18]])
  a.curve(blue,[[-20,16,17],[-17,18,19],[-8,19,20],[-5,15,17]],.44,10)
  a.block(0x354059,0,-13,-9,11,12,3.4)
  for(const s of [-1,1]){
    a.tube(0x777886,[s*4,-18,-4],[s*4,-31,-4],2.2,2,8)
    a.tube(slate,[s*4,-18,5],[s*4,-31,5],1.6,1.5,8)
    a.profile(slate,s*7,1.7,[[-6,-20],[5,-20],[6,-26],[2,-30],[-4,-27]])
  }
  a.block(slate,0,-24,-6,4,7,2.8)
  a.block(dark,0,-26,-7,10,1.4,1.6)
  return a
}
function bracer(){
  const a=shell()
  bearing(a,0,0,0,7)
  a.hull(wine,[[-31,15,16],[-25,18,18],[-10,21,20],[-5,19,18]])
  a.curve(ruby,[[-32,17,19],[-30,21,21],[-23,20,21],[-21,18,19]],.44,10)
  a.hull(red,[[-19,19,19],[-9,23,21],[-4,21,18]])
  a.plate(ruby,-9,5,[[-8,-4],[6,-4],[10,-12],[6,-18],[-8,-18]])
  a.plate(dark,-11.7,3,[[-6,-7],[6,-7],[6,-16],[4,-25],[-5,-25]])
  a.profile(wine,9,7,[[-10,-17],[-6,-6],[5,11],[9,0],[10,-13],[6,-24]])
  a.profile(red,12,4,[[-9,-13],[4,11],[7,4],[9,-9],[5,-19]])
  a.profile(edge,14.1,.9,[[-8,-12],[4,11],[5,8],[-4,-10]])
  a.profile(blue,14,2,[[2,-10],[9,-8],[6,-16],[3,-18]])
  a.tube(silver,[9,-17,0],[14,-17,0],3,2.5,10)
  a.tube(dark,[0,-31,0],[0,-36,0],6,5.6,10)
  a.tube(slate,[0,-33,0],[0,-34,0],6.6,6.6,10)
  return a
}
// The two gold hooks sit side by side on the front of the cuff. The same
// pivot swings down to expose the opposing spur in flight.
function talons(){
  const a=shell()
  a.tube(dark,[-9,0,0],[9,0,0],3,3,8)
  for(const x of [-4.7,4.7]){
    a.profile(0xc5720d,x,7.4,[[-4,2],[0,6],[5,4],[8,-3],[7,-9],[3,-20],[0,-22],[1,-9],[-4,-6]])
    a.profile(gold,x,7.9,[[-4,2],[0,6],[5,4],[8,-3],[7,-6],[2,-9],[-4,-6]])
    a.hull(gold,[[-22,3,2.4,x,1],[-20,4.6,4,x,1.8],[-13,6,5.5,x,3.8],[-7,6.8,6,x,4.7]])
    a.profile(0xffda50,x,2.8,[[6,-8],[7.6,-6],[6.2,-13],[2,-20],[3,-14]])
    a.block(0x90541e,x,.3,6.5,2.8,5.4,1.1)
    a.block(blue,x,.2,7,1.6,4,.8)
    a.tube(0xb15a11,[x-4,-6,3],[x+4,-6,3],1.75,1.75,8)
    a.tube(0xffc533,[x-4.3,-6,3],[x+4.3,-6,3],1.1,1.1,8)
  }
  a.profile(0xe59b26,0,5,[[-3,1],[-9,-2],[-13,-9],[-11,-16],[-8,-10],[-1,-5]])
  return a
}
function guard(){
  const a=shell()
  a.plate(blue,0,12,[[-10,6],[0,21],[11,7],[9,-32],[0,-57],[-9,-32]])
  a.plate(red,-6,6,[[-9,4],[0,20],[8,7],[6,-25],[0,-39],[-7,-23]])
  a.plate(edge,-9,1,[[0,19],[2,-23],[0,-35],[-2,-22]])
  a.plate(wine,7,5,[[-9,6],[0,18],[9,6],[7,-23],[0,-46],[-7,-23]])
  a.plate(red,10,3,[[-7,3],[0,14],[7,3],[5,-20],[0,-39],[-5,-20]])
  a.plate(slate,12,2,[[-4,-3],[4,-3],[0,-25]])
  a.block(silver,0,-42,3,9,4,9)
  a.tube(blue,[0,-40,0],[0,-51,0],7.3,5.8,8)
  for(const s of [-1,1])a.spike(slate,[s*6,-17,0],[s*14,-44,-3],7,8)
  return a
}
function fist(){
  const a=shell()
  a.hull(dark,[[-12,10,12],[-9,14,16],[-2,14,15],[1,10,11]])
  a.profile(0x475164,6.7,3,[[-7,-4],[-4,-1],[5,-1],[7,-6],[3,-10],[-5,-10]])
  a.profile(blue,8.3,1.3,[[-5,-5],[-3,-3],[4,-3],[5,-7],[-2,-9]])
  for(let i=0;i<4;i++){
    a.block(slate,3.8,-9,4.95-3.3*i,6,5.6,2.8)
    a.block(0x3a455a,-.3,-11,4.95-3.3*i,7,4.7,2.9)
  }
  a.block(slate,-6,-5,-5,5.2,8,5.7)
  a.block(blue,-6,-9,-3,4,4.5,6)
  return a
}
function sword(){
  const a=shell()
  a.tube(dark,[0,0,20],[0,0,-27],2.6,3.9)
  for(const z of [17,11,-10,-18])a.tube(silver,[0,0,z],[0,0,z-2],3.7,4.3)
  a.block(blue,0,0,-15,8,24,6)
  a.tube(green,[0,0,-19],[0,0,-24],6,7)
  for(const s of [-1,1]){
    a.profile(blue,s*6,5,[[-11,0],[-20,-10],[-60,-2],[-31,7],[-20,12]])
    a.profile(slate,s*8.5,2,[[-19,8],[-26,-4],[-58,-2],[-32,3]])
    a.tube(silver,[s*7,0,-19],[s*10,0,-20],3)
    a.tube(green,[s*10,0,-20],[s*11,0,-20],1.8)
  }
  return a
}
function blade(){
  const a=shell()
  // A solid tapered edge keeps its width when the wrist rolls edge-on.
  a.tube(0x0afb38,[0,0,1],[0,0,-30],6.2,11,10)
  a.tube(0x0bdf45,[0,0,-30],[0,0,-158],11,5.3,10)
  a.tube(0x57ff36,[0,0,-158],[0,0,-bladeLength],5.3,.12,10)
  for(const s of [-1,1]){
    a.profile(0x0cca3c,0,5,[[-4,s*4],[-24,s*15],[-68,s*14],[-149,s*7],[-178,0],[-26,0]])
    for(let i=0;i<12;i++){
      const z=-12-i*12.3, width=15-i*.66-(i%3)*.48
      a.spike(0x5afe28,[0,s*width*.67,z],[0,s*(width+3.4),z-18-i%3*3],5.5,12)
    }
  }
  return a
}

// A single depth-tested strip follows the real blade from guard to point.
// Its width axis stays perpendicular to the eye, even during a backhand.
function plasmaSheath(){
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,side:DoubleSide,toneMapped:false,
    vertexShader:`
      varying vec2 beam;
      varying float charge;
      void main(){
        beam=vec2(position.x*2.,uv.y);
        vec3 line=(modelViewMatrix*vec4(0.,0.,-uv.y*${bladeLength}.0,1.)).xyz;
        vec3 across=cross(modelViewMatrix[2].xyz,line);
        across*=inversesqrt(max(.000001,dot(across,across)));
        float width=length(modelViewMatrix[0].xyz);
        // Only the extended blade stretches length faster than width.
        // Lift the hot filament to the surface, keeping normal cuts unchanged.
        charge=smoothstep(1.03,1.46,length(modelViewMatrix[2].xyz)/max(width,.00001));
        line-=normalize(line)*charge*width*11.5*(1.-beam.y*.72);
        line+=across*beam.x*width*39.;
        gl_Position=projectionMatrix*vec4(line,1.);
      }`,
    fragmentShader:`
      varying vec2 beam;
      varying float charge;
      void main(){
        float t=beam.y;
        float taper=(1.-.58*t)*(1.-smoothstep(.74,1.,t));
        float r=abs(beam.x)/max(.015,taper);
        float base=smoothstep(0.,.095,t);
        float aura=exp(-5.4*r*r);
        float filament=exp(-105.*r*r);
        float flare=1.-abs(fract(t*13.7+beam.x*.47)*2.-1.);
        float rim=1.-smoothstep(.0,.11,abs(r-.41+.083*flare));
        vec3 color=vec3(.015,1.,.095)*aura*.68 + vec3(.54,1.,.35)*filament
          + vec3(.68,1.,.065)*rim*.72;
        color+=charge*(vec3(.95,1.,.86)*filament+vec3(.19,.85,.49)*exp(-22.*r*r));
        float alpha=max(color.g,max(color.r,color.b));
        if(alpha*base<.012)discard;
        gl_FragColor=vec4(color/alpha,min(1.,alpha)*base);
      }`
  })
  material.forceSinglePass=true
  const glow=new Mesh(new PlaneGeometry(1,1),material)
  glow.name='beamGlow'
  glow.frustumCulled=false
  glow.renderOrder=2
  return glow
}
function leg(){
  const a=shell()
  a.hull(dark,[[-58,16,17],[-43,21,20],[-8,18,18],[0,15,18]])
  // The porcelain shells wrap a recessed knee yoke. The front seam hooks
  // into a real step in the outer shell instead of crossing the whole leg.
  a.curve(0xe1e1e7,[[-52,17,20,0,-2],[-47,23,24,0,-1],[-34,28,28],[-13,26,26],[-4,21,23]],.57,12)
  a.hull(0xedeef4,[[-36,28.4,28.5],[-31,29,29],[-16,27,28],[-9,24,25]],.38)
  a.plate(white,-12,5,[[-9,-12],[9,-12],[9,-33],[5,-39],[1,-42],[3,-36],[-8,-36]])
  a.plate(0xe6e8f0,-12,5,[[-9,-36.5],[2,-36.5],[0,-42],[8,-38],[6,-49],[0,-54],[-6,-51]],.08,0,-.028)
  a.plate(0xb6bfce,-14.65,.55,[[-8,-36],[2.6,-36],[.7,-41],[1,-37],[-7,-36.8]])
  for(const s of [-1,1]){
    a.profile(0xc6c8d6,12*s,4.5,[[-9,-13],[2,-8],[12,-13],[10,-28],[1,-43],[-7,-37]])
    a.profile(0xeae9ee,14*s,2,[[-6,-12],[0,-10],[9,-15],[8,-24],[1,-36],[-4,-34]])
    a.profile(blue,15*s,1.3,[[3,-15],[5,-16],[4,-28],[2,-31]])
    a.profile(0x8e97ab,11*s,3,[[13,-28],[9,-32],[2,-47],[3,-50],[10,-42]])
    a.tube(dark,[s*6,-10,12],[s*6,-36,12],2,2,8)
  }
  a.block(white,0,-28,13,9,25,4)
  a.block(slate,0,-49,9,12,14,5)
  return a
}
function shin(){
  const a=shell()
  bearing(a,0,0,0,10)
  a.hull(wine,[[-70,15,17],[-58,21,26],[-39,27,31],[-22,30,36],[-8,22,25],[0,18,18]])
  a.curve(ruby,[[-57,20,24,0,3],[-44,23,29,0,5],[-31,29,38,0,6],[-18,31,34,0,6],[-7,19,21,0,4]],.62,12)
  // Forked kneecap and long, narrow swept horn above the hinge.
  a.plate(wine,-14,11,[[-13,-15],[-12,4],[-8,7],[0,.5],[8,7],[12,4],[13,-15],[0,-32]])
  a.plate(dark,-19.5,2,[[0,3],[6,4],[0,-13],[-6,4]])
  a.profile(wine,0,2.15,[[-13,-11],[-21,-8],[-28,26],[-27,32],[-24,26],[-17,8]])
  a.spike(red,[0,-5,-20],[0,32,-27],4.2,5)
  a.spike(edge,[0,-6,-22.5],[0,32,-27],1.2,1.2)
  for(const s of [-1,1]){
    const p=mirror(a,s)
    p(red,-20,4,[[0,-11],[5,2],[10,7],[13,-12],[6,-21],[2,-19]],.18)
    p(ruby,-22.2,1.3,[[2,-11],[7,1],[11,3],[12,-11],[6,-18]],.18)
    p(edge,-22.8,.9,[[3,-9],[5,2],[10,7],[7,0]],.18)
    p(wine,-16,7,[[0,-33],[12,-15],[15,-32],[10,-58],[0,-61]],.24)
    p(red,-19,4,[[1,-35],[9,-22],[17,-14],[13,-34],[9,-53],[0,-55]],.24)
    p(0x3a192c,-21.4,1,[[8,-35],[13,-31],[10,-47],[7,-51]],.24)
    p(0x485063,-22,.7,[[8.3,-36],[12,-33],[10,-40],[8,-42]],.24)
    a.profile(blue,s*12,4,[[-14,-25],[-4,-31],[-2,-51],[-9,-57],[-15,-43]])
    a.profile(red,s*14,4,[[-11,-17],[-2,-8],[14,-19],[10,-33],[4,-43],[-4,-37]])
    a.profile(ruby,s*16,2,[[-9,-19],[-2,-11],[11,-19],[8,-29],[1,-35]])
    a.profile(wine,s*17,1,[[2,-22],[9,-17],[7,-26],[1,-32]])
    a.spike(ruby,[s*12,-28,5],[s*20,-6,16],10,16)
    a.tube(silver,[s*7,-41,8],[s*7,-65,4],1.6)
    a.profile(dark,s*13,6,[[5,-67],[16,-68],[29,-39],[29,-34],[17,-47]])
    a.profile(blue,s*16,3,[[6,-65],[15,-67],[28,-38],[28,-35],[16,-49]])
    a.profile(slate,s*17.5,1,[[14,-57],[27,-36],[28,-39],[19,-52]])
  }
  a.plate(wine,-20,6,[[-5,-17],[0,-14],[5,-17],[3,-31],[0,-47],[-3,-31]])
  a.spike(red,[0,-16,-23],[0,-45,-22],9,9)
  a.spike(edge,[0,-19,-27],[0,-40,-23],1.4,1.8)
  a.plate(dark,23,4,[[-9,-22],[9,-22],[8,-36],[-8,-36]])
  for(let j=0;j<4;j++)a.block(slate,0,-24-j*3.5,25-j*.25,15,1.7,3)
  // Flared ankle bell over the toe rails, separated from the calf by a dark gasket.
  a.hull(dark,[[-68,21,24],[-56,21,23]])
  a.hull(red,[[-72,29,32,0,-1],[-68,32,35,0,-2],[-57,24,27],[-54,20,23]])
  a.plate(wine,-18,6,[[-16,-74],[-12,-60],[12,-60],[16,-74],[10,-70],[-10,-70]])
  a.plate(red,-6.5,5,[[-16,-74],[-12,-60],[-7,-56],[7,-56],[12,-60],[16,-74],[9,-67],[-9,-67]],.1,0,.21)
  for(const s of [-1,1]){
    a.profile(ruby,s*13,6,[[-22,-72],[-18,-59],[7,-61],[14,-56],[16,-68],[3,-76]])
    a.profile(wine,s*16,1,[[1,-74],[1,-69],[5,-68],[5,-73]])
    a.block(dark,s*5,-64,-22,2.9,6,3)
    a.block(silver,s*5,-64,-23.5,1.35,4.4,1)
  }
  return a
}
function boot(){
  const a=shell()
  // The instep becomes the crown. Recess the gold rails between two red
  // cheek plates and keep a separate charcoal jaw below the eye slit.
  a.hull(dark,[[-18,18,50,0,-12],[-15,23,55,0,-13],[-9,24,53,0,-12],[-1,18,29]])
  a.hull(red,[[-16,20,56,0,-13],[-13,25,59,0,-13],[-10,26,58,0,-13],[-8,21,49,0,-10]])
  a.profile(blue,0,18,[[8,-10],[-40,-10],[-37,-6],[-27,-3],[-4,3],[9,0]])
  for(const s of [-1,1]){
    a.profile(wine,s*10,6,[[12,-2],[4,3],[-24,-4],[-39,-12],[-7,-13]])
    a.profile(red,s*11,5,[[13,6],[-8,1],[-23,-4],[-38,-10],[-18,-9],[8,-6]])
    a.profile(edge,s*13.6,1,[[8,3],[-19,-4],[-29,-8],[-9,-3]])
    a.profile(gold,s*4,3.8,[[-5,2],[-8,4],[-28,-1.8],[-35,-6],[-7,-2]])
    a.profile(black,s*12,3,[[-32,-10],[-11,-5],[-19,-11],[-30,-12]])
    a.spike(silver,[s*9,-11,-33],[s*9,-16,-31],3,3)
  }
  a.hull(ruby,[[-17,17,15,0,-34],[-15,20,16,0,-34],[-11,20,15,0,-34],[-9,17,11,0,-33]])
  for(const s of [-1,1]){
    a.profile(wine,s*10,1.9,[[-41,-16],[-39,-11],[-37,-11],[-39,-16]])
    a.profile(wine,s*11,2,[[-36,-16],[-34,-10],[-32,-10],[-34,-16]])
    a.profile(blue,s*11,4,[[-34,-10],[-13,0],[1,2],[-5,-6],[-21,-9]])
    a.plate(red,-41.4,2,[[s*1,-16],[s*1,-11],[s*7,-11],[s*9,-15],[s*8,-16]])
    a.profile(dark,s*13.6,1.6,[[-34,-10],[-15,-4],[-18,-10],[-30,-11]])
    a.profile(0x206a32,s*14.5,.7,[[-31,-9.6],[-17,-5.4],[-19,-9],[-24,-10]])
    a.profile(0x489449,s*14.9,.5,[[-30,-9.6],[-19,-6.5],[-20,-8.6],[-25,-9.7]])
    a.tube(slate,[s*8,-11,0],[s*13,-11,0],4.6,4.1,10)
    a.tube(black,[s*13,-11,0],[s*13.6,-11,0],2.9,2.9,10)
  }
  a.hull(blue,[[-10,16,10,0,-35],[-7,15,10,0,-35],[-5,13,7,0,-32]])
  a.block(dark,0,-9,-40,10,3,1.5)
  a.block(0x4ea949,0,-9,-41,6,1,1)
  a.tube(slate,[0,-14,0],[0,-18,0],7)
  a.tube(green,[0,-18,0],[0,-18.7,0],4)
  return a
}
// Build the binder in overlapping solid leaves. A raised, kinked blue
// spar frames each lower edge and remains legible from the chase camera.
function sail(){
  const a=new Armor(1.13)
  const foil:Path=[[1,-5],[5,15],[29,30],[66,28],[94,16],[135,-30],[101,-21],[82,-11],[66,-13],[37,-12],[18,-18]]
  a.plate(wine,0,11,foil)
  a.plate(red,0,14,[[1,4],[13,27],[28,38],[46,44],[37,32],[61,28],[47,4],[19,-10]])
  a.plate(blue,0,8,[[18,-4],[39,1],[77,0],[98,-16],[124,-60],[91,-43],[72,-27],[43,-27],[25,-20]])
  a.plate(ruby,0,10,[[13,10],[36,9],[73,5],[94,-14],[117,-54],[94,-43],[74,-24],[45,-24],[27,-18]])
  for(const s of [-1,1]){
    const p=(color:number,z:number,d:number,path:Path)=>a.plate(color,s*z,d,path)
    // Recessed mechanism behind the shoulder of the leading edge.
    p(ruby,7,3,[[4,5],[16,28],[30,38],[45,43],[37,32],[47,29],[32,17],[19,-5]])
    p(edge,8.7,1.1,[[8,14],[17,29],[30,38],[45,43],[29,36],[19,28]])
    p(wine,8.6,1.2,[[26,35],[27,37],[34,36],[38,32],[35,30],[31,34]])
    p(dark,7,3,[[36,30],[47,33],[66,27],[57,19],[41,20]])
    a.tube(slate,[38,29,s*8.6],[58,25,s*8.6],2,2,8)
    for(const x of [42,52])a.tube(silver,[x,36.6-x*.2,s*8.6],[x+1.5,36.3-x*.2,s*8.6],2.2,2.2,8)
    p(red,8.9,2.6,[[33,28],[43,26],[49,23],[59,22],[65,27],[92,16],[110,-3],[101,-3],[83,4],[54,9],[41,2],[24,0]])
    p(0xc2374b,8.7,3,[[66,28],[94,17],[133,-28],[121,-22],[89,12],[65,23]])
    p(edge,10.4,.8,[[66,28],[94,17],[130,-24],[93,15],[68,26]])
    p(wine,10.3,.7,[[69,24],[71,25],[87,18],[85,18]])
    p(ruby,7.3,3.6,[[82,9],[90,11],[130,-27],[95,-17],[80,-9],[72,-9],[71,3]])
    p(red,7.2,3.5,[[18,-4],[39,10],[58,12],[81,7],[74,-9],[61,-12],[41,-12],[25,-17]])
    p(wine,10.2,.9,[[40,2],[54,10],[72,8],[80,4],[72,7],[54,9]])
    p(blue,10.4,2.4,[[37,9],[46,7],[64,5],[71,3],[76,-1],[80,-8],[88,-12],[111,-18],[135,-30],[119,-27],[92,-19],[78,-13],[71,-4],[65,-1],[42,2]])
    p(slate,11.7,.7,[[44,7],[65,5],[71,3],[76,-1],[80,-8],[88,-12],[116,-21],[87,-13],[79,-9],[74,-2],[65,4]])
    p(blue,9.2,2.8,[[80,-10],[91,-18],[97,-25],[124,-60],[112,-52],[89,-24],[68,-23],[62,-16]])
    p(ruby,6.6,2.6,[[32,-12],[58,-10],[79,-12],[93,-22],[119,-55],[93,-41],[74,-25],[47,-24]])
    p(red,8,1.8,[[36,-13],[63,-11],[78,-14],[88,-20],[108,-44],[91,-36],[70,-22],[48,-22]])
    p(blue,9.3,2.8,[[30,-5],[42,-6],[63,-9],[73,-14],[78,-23],[91,-34],[124,-60],[108,-53],[76,-29],[70,-19],[65,-16],[41,-12]])
    p(slate,10.8,.8,[[40,-6],[63,-9],[73,-14],[78,-23],[91,-34],[77,-24],[72,-15],[63,-10]])
    for(const x of [60,85]){
      const y=x===60?17:6
      p(wine,10.5,.9,[[x,y],[x+6,y-2],[x+6,y-3],[x,y-1]])
      p(0xf2a499,11,.6,[[x+.6,y-.3],[x+3,y-1.1],[x+3,y-1.6],[x+.6,y-.85]])
    }
    p(blue,8.7,2.5,[[4,16],[14,24],[20,24],[30,12],[26,3],[14,-1]])
    p(dark,10,1.6,[[9,15],[15,21],[19,21],[27,12],[24,6],[15,4]])
    for(let i=0;i<4;i++)p(slate,11,1.3,[[11+i*2.8,15+i],[12+i*2.8,16+i],[17+i*2.8,6+i],[16+i*2.8,6+i]])
    a.mark(0xcac1bb,2,55,15,s*10.35,8,2.2)
  }
  bearing(a,5,3,0,7)
  for(const s of [-1,1]){
    a.tube(blue,[6,2,0],[6,2,s*10],8,8,12)
    a.tube(slate,[6,2,s*10],[6,2,s*11],6.6,5.6,12)
    a.tube(dark,[6,2,s*11],[6,2,s*12],5,4.7,12)
    a.tube(ruby,[6,2,s*12],[6,2,s*13],3.6,3.2,10)
    a.tube(silver,[6,2,s*13],[6,2,s*13.5],1.65,1.5,6)
  }
  return a
}
function vane(){
  const a=new Armor(1.13)
  a.plate(blue,0,7,[[-5,4],[16,14],[49,3],[68,-13],[92,-59],[67,-46],[45,-30],[23,-30],[10,-21]])
  a.plate(wine,0,8,[[-4,4],[17,13],[46,4],[63,-12],[87,-53],[67,-43],[46,-25],[22,-26],[12,-19]])
  for(const s of [-1,1]){
    const p=(color:number,z:number,d:number,path:Path)=>a.plate(color,s*z,d,path)
    p(red,4.3,2.2,[[0,2],[19,11],[44,3],[61,-14],[85,-51],[66,-41],[48,-24],[30,-21],[18,-22]])
    p(ruby,5.4,1.4,[[17,-14],[34,-5],[46,-6],[59,-16],[80,-46],[55,-24],[36,-18],[21,-21]])
    p(wine,5.9,1.2,[[28,4],[42,1],[58,-14],[68,-31],[54,-14],[41,-1]])
    p(blue,6.4,2.1,[[15,-10],[37,-12],[48,-16],[54,-24],[66,-34],[92,-59],[78,-53],[51,-31],[45,-23],[35,-20],[17,-20]])
    p(slate,7.6,.8,[[19,-11],[37,-12],[48,-16],[54,-24],[66,-34],[53,-25],[47,-17],[37,-13]])
    p(blue,5.6,2,[[50,0],[66,-12],[88,-52],[73,-32],[63,-15]])
    p(dark,6.3,1.9,[[1,4],[15,8],[24,1],[19,-11],[11,-12]])
    for(let i=0;i<4;i++)p(slate,7.7,1.2,[[5+3*i,3],[7+3*i,3],[12+3*i,-8],[10+3*i,-8]])
  }
  return a
}
function link(){
  const a=shell()
  a.tube(blue,[0,1,0],[0,-10,0],5.1,2.9,8)
  a.spike(0x596683,[0,-3,0],[0,6,8],11,6)
  a.spike(blue,[0,-2,1],[0,5,9],8,5)
  a.tube(red,[-5.4,0,0],[5.4,0,0],1.8,1.8,7)
  return a
}

// Width, depth and optional height at each pivot. Keep the joints, sole
// plane and cable routing independent of the thickness of each shell.
const epyonFit = {
  waist:[.77,.82,.97], chest:[.87,.85,.96], pack:[.85,.85],
  shoulder:[.89,.74,.88], arm:[.87,.87], elbow:[.87,.85], hand:[.97,.93],
  thigh:[.91,.87], knee:[.89,.88], boot:[.91,1], head:[.61,.71,.73],
  // Scale the two shells separately so the folding vane keeps its travel in dragon form.
  sail:[1,.62], vane:[1,.55],
  talons:[.92,.92], shield:[.88,.84,.94],
} as const

export function buildEpyon(map:Texture|null){
  const model=packMech(epyonFrame(),new MeshStandardMaterial({map,vertexColors:true,metalness:.31,roughness:.42}),epyonFit)
  model.getObjectByName('edge')!.add(plasmaSheath())
  return model
}
function epyonFrame(){
  const frame=new Group()
  frame.name='mech'
  const {belt,neck,hip,thighLength,shinLength}=tallFrame
  const torso=chest().mount(frame,'chest',0,belt)
  const pelvis=skirt().mount(frame,'waist',0,belt)
  // Keep the links on the waist skeleton throughout. The pose solver
  // follows the left cuff until the shield docks on the pelvic rail.
  const shield=guard().mount(pelvis,'shield',0,-3,20)
  shield.scale.x=-1
  for(let i=0;i<16;i++)link().mount(shield,'lash',0,-45-i*9,0)
  // Flexible sword power lead. All sections share the same atlas island
  // and the suit's single opaque draw.
  for(let i=0;i<10;i++){
    const cable=shell()
    cable.tube(0x172033,[0,0,0],[0,-10.35,0],1.66,1.66,6)
    cable.mount(torso,'lead',0,0)
  }
  helm().mount(torso,'head',0,neck)
  const pod=shell(),jets=shell()
  pod.hull(blue,[[-22,28,23],[-6,39,28],[14,33,23],[21,17,16]])
  pod.plate(wine,14,5,[[-12,14],[0,22],[12,14],[7,-16],[0,-24],[-7,-16]])
  pod.plate(red,17,3,[[-9,0],[0,12],[9,0],[6,-12],[0,-18],[-6,-12]])
  for(const s of [-1,1]){
    pod.block(dark,s*13,2,13,8,21,9)
    for(let j=0;j<4;j++)pod.block(slate,s*13,10-j*4,18,7,1.6,2)
    pod.tube(silver,[s*7,-10,10],[s*7,16,12],1.2,1.55,8)
  }
  pod.hull(dark,[[-19,15,6,0,15],[-14,21,6,0,16],[1,18,6,0,17],[9,10,6,0,16]])
  pod.plate(ruby,20,4,[[-9,-7],[0,8],[9,-7],[6,-13],[0,-19],[-6,-13]])
  pod.plate(red,22.3,1.4,[[-3,-3],[0,5],[3,-3],[0,-15]])
  for(const s of [-1,1]){
    pod.tube(blue,[s*12,8,14],[s*12,8,21],4.8,4.6,10)
    pod.tube(slate,[s*12,8,21],[s*12,8,22],3.6,3.4,10)
    pod.tube(dark,[s*12,8,22],[s*12,8,22.6],2.6,2.6,10)
    pod.tube(0x3bd999,[s*12,8,22.6],[s*12,8,23],1.5,1.3,8)
  }
  const pack=pod.mount(torso,'pack',0,31,21)
  for(const s of [-1,1]){
    jets.tube(slate,[s*6.6,5,0],[s*6.6,-8,0],4,6,10)
    jets.tube(dark,[s*6.6,-7.8,0],[s*6.6,-8.5,0],5)
    jets.tube(green,[s*6.6,-8.5,0],[s*6.6,-9,0],3.6)
    const mirror=(parent:Object3D,name:string)=>{
      const joint=new Group()
      joint.scale.x=s;joint.name=name+s;parent.add(joint)
      return joint
    }
    const side=mirror(torso,'side')
    shoulder().mount(side,'shoulder',30,36)
    const upper=arm().mount(side,'arm',30,35)
    const elbow=bracer().mount(upper,'elbow',0,-32)
    const hand=fist().mount(elbow,'hand',0,-34)
    talons().mount(elbow,'talons',12,-16,0)
    if(s===1){
      const grip=sword().mount(hand,'saber',0,-6,0)
      blade().mount(grip,'edge',0,0,-25)
    }else{
      const socket=new Group()
      socket.name='whipSocket'
      socket.position.set(13,-12,0)
      socket.rotation.set(-.14,.18,0)
      elbow.add(socket)
    }
    const sideHip=mirror(frame,'hip')
    const thigh=leg().mount(sideHip,'thigh',12,hip)
    const knee=shin().mount(thigh,'knee',0,-thighLength)
    boot().mount(knee,'boot',0,-shinLength)
    const hinge=mirror(pack,'hinge')
    hinge.position.set(s*19,0,10)
    const wing=sail().mount(hinge,'sail',0,2,0)
    vane().mount(wing,'vane',21,-11,8)
  }
  jets.mount(pack,'engines',0,-13,15)
  return frame
}
