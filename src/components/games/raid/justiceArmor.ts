import { guard as guardPlate, cockpit, cuirass, foil } from './fleetFoundry'
import { Group, type Object3D } from 'three'
import { Armor } from './mechArmor'
import { tallFrame } from './mechStance'

// ZGMF-X19A. The crown points up the Y axis, the face looks down -Z.
// The shield and rifle have different meshes but share the mirrored wrists.
const red=0xd92b57, rose=0xfa4768, scarlet=0xbc1742, ruby=0x8b1139, wine=0x61122f
const white=0xf6faff, pearl=0xdce4ee, gray=0x9eacbc, metal=0x59687c
const black=0x101524, ink=0x222837, carbon=0x343a49, gap=0x060912, teal=0x00877d
const aqua=0x2dffcc, gold=0xffc11e, sun=0xffea6b, ochre=0xbd6510, plum=0x93214b
type Path=[number,number][]
const mirrored=(a:Armor,s:number)=>(color:number,z:number,d:number,v:Path,rake=0,lean=0)=>
  a.plate(color,z,d,v.map(([x,y])=>[s*x,y]),.1,s*rake,lean)
function hinge(a:Armor,y:number,z:number,x:number,r:number){
  for(const [start,end,w,c] of [[-x,x,r,carbon],[x,x+.8,.85*r,metal],[x+.8,x+1,.72*r,black],
    [x+1,x+1.5,.55*r,gray],[x+1.5,x+1.6,.39*r,ink],[x+1.6,x+1.75,.21*r,metal]])
    a.tube(c,[start,y,z],[end,y,z],w,w,12)
}

function arm(lower:boolean){
  const a=new Armor(1.1)
  a.tube(carbon,[0,1,0],[0,-30,0],4.3,4.88)
  hinge(a,0,0,6,5.5)
  for(const s of [-1,1]){
    a.tube(metal,[s*3,-5,-3],[s*3,-27,-3],2.1,1.71)
    a.tube(gray,[s*3,-18,-4],[s*3,-27,-4],1.23)
  }
  if(!lower){
    a.hull(red,[[-22,12,13],[-20,14,15],[-10,16,17],[-5,13,13]])
    a.profile(scarlet,7.25,2.35,[[-7,-10],[6,-9],[4,-23],[-5,-19]])
    a.plate(rose,-7.36,1,[[-6,-19],[-7.1,-10],[7,-10],[6,-19]])
    a.mark(white,3,1,-16,-8.69,5.8,1.63)
    a.block(ink,0,-26,-5,6,8,2.55)
    a.block(gray,0,-26,-6.6,4,6,1.2)
    a.block(metal,0,-26,-7.36,3,1.35,.45)
  }else{
    a.hull(red,[[-29,9,11],[-25,14,14],[-17,16,19,0,1],[-3,14,14,0,2]])
    a.profile(scarlet,7.41,2.6,[[-7,-7],[5,-3],[12,-8],[6,-26],[-6,-23]])
    a.plate(rose,-7.86,2.01,[[-7,-18],[-6,-5],[-3,-5],[-2,-9],[2,-9],[3,-5],[6,-5],[7,-18]])
    a.plate(ruby,-8.83,.39,[[-7,-18],[7,-18],[6.6,-18.61],[-6.68,-18.61]])
    a.block(ruby,0,-24,-7,1,2,.7)
    a.mark(pearl,4,3,-14,-8.98,4.8,1.44)
    a.tube(black,[0,-26,0],[0,-31,0],5.04,4.32)
  }
  return a
}

function waist(){
  const a=new Armor(1.13)
  a.hull(carbon,[[-28,19,14],[-14,37,19],[-4,33,19],[1,19,16]])
  // The centre keel ends above the two longer front skirt tips.
  a.hull(ruby,[[-37,10,10,0,-12],[-31,14,14,0,-12],[-8,16,14,0,-11],[0,10,10,0,-9]])
  a.foldedPanel([[.5,-4.4,4.4,-12.3,-12.3,-5],[-10,-7.6,7.6,-13,-13,-7.6],
    [-30,-6.8,6.8,-14,-14,-5.6],[-36,-5.4,5.4,-13.9,-13.9,-5.33]],
    [[0,0,ruby],[.1,.64,scarlet],[.29,.93,red],[.75,.93,rose],[.92,.64,scarlet],[1,0,ruby]],ruby)
  a.plate(rose,-17.9,1.95,[[-5.2,-11],[-3.6,-1],[3.6,-1],[5.2,-11]],.09,0,.21)
  a.block(ruby,0,-14.6,-21,.77,1.81,.7)
  a.plate(ink,-20.77,6.4,[[-3.22,-35],[-4.56,-20],[-2,-17.2],[3,-17.2],[4.56,-20],[3.22,-35]],.12,0,-.035)
  a.plate(teal,-24.17,.64,[[-2.6,-33.7],[-3.53,-20.33],[3.45,-20.33],[2.6,-33.7]],.1,0,-.035)
  for(let i=-1;i<=1;i++)a.block(gap,1.69*i,-26.57,-23.49,1.14,10.83,.66)
  for(const s of [-1,1]){
    const p=mirrored(a,s)
    // Rear armour wraps the frame to the outside of each hamstring.
    p(ruby,12,7,[[1,-37],[20,-43],[25,-30],[18,-4],[1,0]],-.1,-.11)
    p(red,15,3,[[2,-35],[18,-40],[23,-30],[16,-5],[2,-4]],-.1,-.11)
    p(scarlet,16.65,.76,[[3,-24],[21.5,-27.51],[21.41,-28.31],[3,-24.76]],-.1,-.11)
    p(ink,17,1.1,[[5,-33.5],[15,-36],[16.2,-30.9],[5,-28.95]],-.1,-.11)
    for(let k=0;k<2;k++)p(metal,17.58,.65,[[6,-30-k*1.85],[15,-31.88-k*1.85],[14.8,-32.67-k*1.85],[6,-30.8-k*1.85]],-.1,-.11)
    a.tube(carbon,[s*11,-7,0],[s*24,-7,0],6,5.37)
  }
  return a
}

function hipGuard(){
  const a=new Armor(1.09)
  a.hull(scarlet,[[-40,4,12,3],[-24,9,19,2],[-8,10.9,21],[0,6,13]])
  a.profile(ruby,5.17,3.64,[[-11,-6],[-4,.85],[7,-2],[11,-25],[4,-41],[-8,-20]])
  a.profile(red,6.58,2.51,[[-10.77,-6],[-4,.37],[6,-2],[9.72,-25],[4.12,-39],[-7.12,-19]])
  a.profile(rose,7.85,.94,[[-10.65,-6],[-4,.13],[6,-2],[6,-3.22],[-4,-1.18],[-10.31,-7.15]])
  a.profile(wine,8,.64,[[-7.67,-11],[7.79,-14],[7.8,-14.82],[-7.34,-11.72]])
  a.profile(ink,8,.51,[[-5,-15],[4,-17],[3,-19],[-4,-17]])
  a.tube(white,[2,-14,6],[4.3,-50,9],2.81,2.18)
  a.tube(ruby,[2,-11,6],[3.25,-33,8],3.51,3.07)
  return a
}

function apron(){
  const a=new Armor(1.21)
  const outline:Path=[[.2,5.2],[11.2,5.2],[17.75,-17],[17.5,-24],[2.07,-44],[.1,-42]]
  a.plate(ruby,0,4.3,outline,.1,.23,.16)
  a.foldedPanel([[5.2,.36,11.2,-2.42,.42,-3.09],[-10,.14,15.14,-5.01,-1.42,-3.72],
    [-23.7,.45,17.77,-7.73,-3.13,-3.94],[-34,.97,9.77,-9.31,-7.13,-3.54],
    [-43.74,1.67,2.32,-10.82,-10.51,-2.19]],
    [[0,0,ruby],[.047,.58,scarlet],[.21,.92,red],[.70,.84,red],[.93,.48,rose],[1,0,ruby]],ruby)
  a.plate(scarlet,-5.9,1.36,[[1.79,5.59],[9.8,5.62],[8.5,-3.97],[2.9,-3.97]],.09,.23,.16)
  a.plate(rose,-6.52,1.17,[[2.1,5.69],[9.5,5.69],[8.22,-3.1],[3.09,-3.1]],.09,.23,.16)
  a.plate(ruby,-7.18,.39,[[5,1],[5.76,1],[5.76,-1.77],[5,-1.77]],.1,.23,.16)
  // A raised gunmetal trim follows the diagonal break above the point.
  a.plate(metal,-6.6,2.41,[[7,-36],[16.7,-24.5],[15,-21.7],[6.19,-32.24]],.1,.19,.16)
  a.plate(black,-7.92,.45,[[7.51,-34.43],[15.69,-24.47],[15.17,-23.54],[7.21,-33.12]],.1,.19,.16)
  a.mark(white,2,9.37,-17.12,-8.22,5.55,1.3,.21,.17)
  a.plate(wine,-6.09,.47,[[2.33,-37],[3.2,-37],[3.2,-39.47],[2.33,-39.47]],.08,.17,.16)
  return a
}

function thigh(){
  const a=new Armor(1.03)
  a.curve(carbon,[[-54,13,15],[-27,16,21],[-5,13,18],[4,17,16]])
  for(const s of [-1,1]){
    a.tube(metal,[s*4,-39,-2],[s*4,-59,-2],3.1,2.23)
    a.tube(gray,[s*4,-44,-4],[s*4,-56,-4],1.51)
  }
  a.hull(ruby,[[-52,14,14],[-43,19,20],[-12,23,24],[-4,16,19]])
  a.hull(red,[[-49,14,15,0,-1],[-42,19,20,0,-1],[-19,22,23,0,-1],[-9,19,20,0,-1]])
  a.plate(red,-8.2,5,[[-8,-38],[-10,-18],[10,-18],[8,-38],[5,-49],[-5,-49]],.1,0,-.094)
  a.profile(scarlet,9.87,2.32,[[-8,-16],[8,-15],[5,-42],[-4,-49],[-8,-41]])
  a.profile(wine,11,.56,[[-5,-42],[5,-34],[5,-33],[-5,-41]])
  a.block(metal,0,-52,-3,9,7.5,5)
  a.block(ink,0,-52,-5,6,6,3)
  a.mark(pearl,3,4,-31,-12.88,6,1.33,0,-.094)
  a.plate(ruby,-10.89,.49,[[-7,-39],[-4,-43],[5,-43],[5,-43.56],[-4.32,-43.56],[-7.1,-39.84]],.08,0,-.094)
  // Recessed popliteal actuator, visible when the leg folds for a kick.
  a.plate(wine,9.64,2.2,[[-7,-33],[7,-33],[6,-49],[-6,-49]],.1,0,.056)
  a.block(ink,0,-46,8.78,9,10,2)
  for(const s of [-1,1]){
    a.tube(gray,[s*2.5,-53,8.7],[s*2.5,-40,10.1],1.27)
    a.tube(metal,[s*2.5,-46,9.45],[s*2.5,-38,10.31],1.98)
    a.tube(carbon,[s*2.5,-46,9.45],[s*2.5,-44,9.65],2.15)
  }
  return a
}
// Keep the flanking ducts tangent to the sloping white cuff. The grille
// blades share its rake, so the recess stays deep in a three-quarter view.
function calfDuct(a:Armor,s:number){
  const plate=mirrored(a,s)
  const vent:Path=[[6.3,-11],[13.91,-12.88],[13.26,-23.09],[10.82,-25.44],[6.11,-23.55]]
  plate(gray,-18.22,4.6,vent,.71,.018)
  plate(metal,-20.26,1.86,[[6.59,-11.4],[13.93,-13.44],[13.39,-23.09],[10.77,-25.17],[6.18,-23.28]],.71,.018)
  plate(gap,-21.24,.61,[[7.31,-12.67],[13.12,-14.14],[12.58,-22.16],[10.69,-23.92],[6.98,-22.61]],.71,.018)
  for(let i=0;i<3;i++){
    const y=-14.56-i*2.81,x=13.11-i*.23
    plate(carbon,-21.36,1.66,[[7,y],[x,y-1.45],[x,y-2.52],[7,y-1.03]],.71,.018)
    plate(gray,-22.09,.58,[[7.1,y],[x,y-1.36],[x,y-1.86],[7.09,y-.51]],.71,.018)
  }
}

function kneeCap(a:Armor){
  // The red guard rises out of the shin, with an exposed steel knuckle
  // at the top. The depth increases towards the lower lip of the cap.
  a.hull(wine,[[-24,8,10,0,-11],[-17,14,17,0,-9],[-8,16,19,0,-6],[2,13,16,0,-5],[6,9,11,0,-6]])
  a.hull(red,[[-22,10,9,0,-12],[-17,14.49,13.5,0,-10.8],[-11,16,15,0,-9],
    [-4,13.45,16,0,-6.74],[3,10.92,13,0,-5.78],[6.38,9.74,10.26,0,-5.77]])
  a.foldedPanel([[6.44,-4.68,4.68,-9.41,-9.41,-2.78],[4.15,-5.44,5.44,-10.43,-10.43,-2.68],
    [-6,-6.64,6.64,-13.23,-13.23,-2.9],[-12,-7.34,7.34,-14.82,-14.82,-3.15],
    [-17,-6.51,6.51,-15.6,-15.6,-3.24],[-21.74,-4.62,4.62,-14.47,-14.47,-2.68]],
    [[0,.12,scarlet],[.12,.82,red],[.29,.99,red],[.71,.99,red],[.88,.82,scarlet],[1,.12,ruby]],scarlet)
  const slot:Path=[[-2.23,3.31],[2.23,3.31],[2.95,1.54],[2.69,-8.94],[1.47,-10.4],[-1.47,-10.4],[-2.69,-8.94],[-2.95,1.54]]
  a.plate(ruby,-14.31,1.11,slot,.18,0,.279)
  a.plate(metal,-14.76,1.04,[[-1.6,2.65],[1.6,2.65],[2.56,1.39],[2.33,-8.83],[1.32,-9.7],[-1.32,-9.7],[-2.33,-8.83],[-2.56,1.39]],.2,0,.279)
  a.plate(black,-15.26,.69,[[-1.19,1.81],[1.19,1.81],[1.85,.83],[1.74,-8.08],[.93,-9],[-.93,-9],[-1.74,-8.08],[-1.85,.83]],.21,0,.279)
  a.plate(gap,-15.57,.44,[[-1.17,.97],[1.17,.97],[1.1,-7.88],[-1.1,-7.88]],.16,0,.279)
  a.plate(0x034440,-15.8,.29,[[-1.16,-6.19],[1.16,-6.19],[1,-7.57],[-1,-7.57]],.12,0,.279)
  a.plate(ruby,-18.56,.46,[[-3.22,-17.1],[3.22,-17.1],[2.16,-18.01],[-2.18,-18.01]],.1,0,0)
  for(const s of [-1,1]){
    const side=(c:number,x:number,d:number,v:Path)=>a.profile(c,x*s,d,v)
    side(scarlet,5.84,3.97,[[-5,3.3],[-1,-2],[5,-4],[11,-12],[6,-13],[-4,-9],[-10,-14],[-15,-11],[-11,-2]])
    side(red,7.13,2.38,[[-10.69,-1.7],[-3.2,-1.6],[4,-4],[10.96,-10.42],[10.17,-12.57],[3.91,-9.51],[-5.81,-8.17],[-13.9,-11.8]])
    side(rose,8.16,.77,[[-9.88,-2.02],[-3,-2.05],[4.01,-4.08],[8.2,-8.13],[3.08,-5.3],[-9.91,-3.39]])
    a.tube(carbon,[s*3.22,1.43,-7.53],[s*3.19,9.04,-5.81],1.36,1.27,12)
    a.tube(gray,[s*3.22,5.41,-6.66],[s*3.21,9.24,-5.96],.92,.91,12)
  }
}

function shin(){
  const a=new Armor(1.03)
  hinge(a,0,0,7.5,6.06)
  a.tube(ink,[0,0,0],[0,-70,0],6.5,5.64,16)
  // The white skin and the curved red calf meet at a shared edge. Each
  // station specifies y, half-width, shin depth, colour break and heel depth.
  const stations=[
    [-19,12.17,-14.11,4,15.4],[-25,11.57,-13.57,4.2,15.94],
    [-31.48,10.62,-12.89,3.03,14.19],[-36.11,9.27,-12.06,2.32,12.86],
    [-39.18,8.83,-11.66,1.97,11.96],
    [-43.82,8.23,-11.33,1.26,10.98],[-47.56,7.39,-11.34,.07,10.4],[-50.71,7.09,-11.45,-.42,10.22],
    [-54.46,6.98,-11.59,-.58,10.21],[-56.8,7.12,-12,-.45,10.39],[-59.38,7.43,-12.69,-.13,10.78],
    [-63.55,8.13,-12.51,.55,10.39],[-66.8,7.41,-11.21,.6,8.29],
  ]
  for(const s of [-1,1]){
    a.wrap(s,[white,white,pearl,pearl,scarlet,red,red,red,scarlet],stations.map(([y,r,z,seam,heel])=>[
      [0,y,z],[r*.64,y,z+.52],[r*.84,y,z+2.97],[r*.97,y,z*.46],[r,y,seam],
      [r*.997,y,seam+.5],[r*.95,y,seam+(heel-seam)*.48],[r*.8,y,heel-2.55],[r*.51,y,heel-.53],[0,y,heel],
    ]))
    a.wrap(s,[ruby,red],stations.slice(2,-1).map(([y,r,,seam,heel])=>[
      [r*.957,y,seam+(heel-seam)*.44],[r*.975,y,seam+(heel-seam)*.51],[r*.846,y,heel-2.49],
    ]))
  }
  a.curve(red,[[-68,12.28,14],[-66.8,14.52,17.6,0,-1],[-61,14.36,15,0,1]],.67)
  // The white intake band is widest just under the knee. Its rear edge
  // follows the calf instead of projecting beyond the service hatch.
  a.curve(white,[[-28.7,18.94,24,0,2.6],[-26.16,23.78,27,0,2.44],[-22.4,26.7,29.45,0,2],
    [-16,28.1,29.8,0,1.88],[-11,27.33,28.25,0,1.67],[-8,24.19,24.42,0,1.36],[-5.33,18,18.2,0,.72]],.57,24)
  a.foldedPanel([[-21,-6,6,-13.3,-13.3,-1.63],[-29,-6.1,6.1,-12.3,-12.3,-1.82],
    [-44,-4.74,4.74,-10.61,-10.61,-1.56],[-52,-4.44,4.44,-10.61,-10.61,-1.49],
    [-60,-4.18,4.18,-11.89,-11.89,-1.31],[-64,-4.1,4.1,-11.94,-11.94,-1.23]],
    [[0,.19,gray],[.1,.61,pearl],[.34,.92,white],[.66,.92,white],[.9,.61,pearl],[1,.11,gray]],gray)
  a.block(metal,0,-43.95,-11.85,9.9,.38,.68)
  a.block(gray,0,-44.52,-11.81,9.58,.38,.61)
  a.block(ink,0,-59.81,-13.11,.76,3.34,.51)
  a.mark(red,2,0,-54,-12.6,5.61,1.43,0,.13)
  for(const s of [-1,1]){
    calfDuct(a,s)
    a.wrap(s,[metal,metal,metal],[
      [[4.57,-43.77,-11.64],[7.06,-43.77,-8.58],[8.08,-43.77,-5.23],[8.37,-43.77,1.27]],
      [[4.57,-44.23,-11.64],[7.06,-44.23,-8.58],[8.08,-44.23,-5.23],[8.37,-44.23,1.27]],
    ])
  }
  kneeCap(a)
  // Rear service hatch bridges the ceramic cuff and red calf.
  a.fairing(scarlet,[[-44,3.1,0,11.24,1.31],[-38,10.43,0,13.52,2.54],
    [-29,17.11,0,16.77,3.64],[-22,16.71,0,17.57,3.46],[-20,14,0,17.12,2.76]])
  a.fairing(red,[[-42,1.8,0,11.91,.71],[-32,9,0,16.12,2.41],[-24,13.71,0,18.25,2.33],[-20,12,0,17.73,1.95]])
  a.plate(ink,24.58,1.42,[[-3,-24.2],[3,-24.2],[2.71,-33.6],[1.51,-35],[-1.51,-35],[-2.71,-33.6]],.19,0,.26)
  a.plate(teal,25.24,.61,[[-2.13,-25.06],[2.13,-25.06],[1.85,-33.07],[1,-33.84],[-1,-33.84],[-1.85,-33.07]],.17,0,.26)
  a.plate(gap,25.6,.42,[[-1.34,-26],[1.34,-26],[1.16,-32.42],[-1.16,-32.42]],.12,0,.26)
  a.hull(metal,[[-21,10,5,0,14.7],[-18,11,6,0,14.43],[-9,9,4,0,13.13]])
  a.block(ink,0,-15.26,16.83,9.1,9.42,1.09)
  for(let i=0;i<3;i++)a.block(gray,0,-18+i*2.68,17.47-i*.32,8.1,.81,.82)
  a.tube(black,[0,-64,0],[0,-71,0],5.73)
  return a
}
function boot(){
  const a=new Armor(1.19)
  // Separate toe and heel contact pads share the planted height used by
  // the deck solver. The instep crosses the arch above the exposed pivot.
  a.hull(black,[[-16,12,29,0,-5],[-9,15,26,0,-4],[-2,13,18]])
  a.hull(ruby,[[-18.8,13,24,0,-21],[-18.52,15.97,27.7,0,-21.4],
    [-16.5,17.61,29.42,0,-21.07],[-14.54,17.74,29.81,0,-20.9]],.45)
  a.hull(wine,[[-18.8,13.46,9.47,0,8],[-17.91,15.21,10.66,0,8],[-16,15.61,10.69,0,8]])
  a.hull(red,[[-17.85,15.31,10.16,0,8],[-15.1,17.14,12,0,7.34],[-8,18.42,13,0,6.5],
    [-2.43,16.32,11.6,0,7.2],[.71,14.26,8.04,0,8.1]],.32)
  a.plate(scarlet,12.87,1.84,[[-7,-15.3],[-6.8,-6],[6.8,-6],[7,-15.3]])
  a.plate(ruby,13.78,.61,[[-5.77,-13.48],[-5.21,-8.47],[5.21,-8.47],[5.77,-13.48]])
  for(let i=0;i<3;i++)a.block(0x921832,0,-9.35-i*1.53,14.08,9.67,.72,.63)
  a.block(red,0,-4.24,12.51,9.46,4.68,2.11)
  a.mark(pearl,3,0,-3.84,13.68,5.44,1.32)
  // A low chisel nose widens smoothly through the ball of the foot. The
  // red surround and white toe insert have independent crown lines.
  for(const s of [-1,1]){
    a.wrap(s,[red,red,scarlet,red,scarlet,ruby],[
      [[0,-.8,2],[5.1,-1.22,2],[7,-2.16,2],[8.68,-5,2],[8.7,-10.7,2],[7,-13,2],[0,-12.52,2]],
      [[0,-.06,-9.2],[6.7,-.48,-9.2],[8.61,-2.83,-9.2],[9.14,-5.38,-9.2],[9.5,-13.71,-9.2],[8.41,-16.2,-9.2],[0,-16.66,-9.2]],
      [[0,-4.37,-18],[6.89,-4.88,-18],[8.12,-6.04,-18],[9.72,-8.74,-18],[9.73,-15.2,-18],[9.09,-17.46,-18],[0,-17.67,-18]],
      [[0,-9.56,-28.52],[6.12,-9.84,-28.06],[7.66,-10.44,-28.01],[9.33,-12.11,-28.15],[9.41,-15.41,-28],[8.88,-17.57,-27.69],[0,-18.08,-27.87]],
      [[0,-11.22,-32.41],[5.14,-11.47,-32.4],[6.26,-12,-32.25],[8.22,-13.44,-31.79],[8.36,-15.7,-31.65],[7.24,-17.55,-31.84],[0,-18.19,-32.56]],
      [[0,-12.48,-36.84],[4.32,-12.62,-36.66],[5.49,-13.21,-36.25],[6.39,-13.92,-35.92],[6.5,-15.61,-35.92],[5.52,-17.08,-36.03],[0,-17.25,-36.74]],
      [[0,-13.85,-37.55],[4.42,-13.96,-37.41],[5.21,-14.31,-36.84],[5.56,-14.57,-36.78],[5.67,-15.65,-36.73],[5.26,-16.63,-36.69],[0,-16.82,-37.44]],
    ])
    a.wrap(s,[white,pearl,gray],[
      [[0,.3,-10.9],[4.84,.04,-11.16],[6.36,-.81,-11.5],[7.32,-2.4,-11.61]],
      [[0,-1.19,-14.74],[4.63,-1.48,-14.62],[6.5,-2.56,-14.8],[7.31,-4.21,-14.79]],
      [[0,-4.89,-22.8],[4.87,-5.13,-22.8],[6.41,-6.34,-22.68],[7.04,-7.56,-22.68]],
      [[0,-8.31,-29.86],[4.45,-8.49,-29.57],[5.73,-9.73,-29.38],[6.31,-10.89,-29.07]],
      [[0,-9.94,-32.32],[3.61,-10.13,-32.23],[4.41,-10.65,-31.72],[5.34,-11.9,-31.61]],
      [[0,-11.12,-33.05],[3.4,-11.11,-32.85],[4.18,-11.46,-32.41],[5,-12.2,-32.41]],
    ])
    a.profile(ruby,9.41*s,.91,[[-26,-15.4],[-18,-14.71],[-9,-12.38],[-9,-13.27],[-18,-15.31],[-26,-16.21]])
    a.profile(red,s*9.34,.68,[[-27,-12.29],[-17,-8.26],[-10,-5.81],[-12,-7.53],[-25,-12.4]])
    a.block(carbon,s*6.1,-18.51,-19,1.92,.54,12.89)
  }
  a.plate(red,-36.81,1.51,[[-5.67,-16.68],[-5.42,-13.53],[5.42,-13.53],[5.67,-16.68]])
  a.plate(rose,-37.56,.41,[[-5,-13.67],[5,-13.67],[4.77,-14.31],[-4.72,-14.31]])
  // Long rounded toe vent on the same slope as the white inlay.
  a.plate(gray,-13.36,2.51,[[-1.24,-8.74],[-2.21,-8.17],[-2.21,-4.06],[-1.16,-3.31],
    [1.16,-3.31],[2.21,-4.06],[2.21,-8.17],[1.24,-8.74]],.21,0,2.06)
  a.plate(ink,-14.57,1.26,[[-.98,-8.21],[-1.54,-7.93],[-1.54,-4.29],[-.89,-3.9],
    [.89,-3.9],[1.54,-4.29],[1.54,-7.93],[.98,-8.21]],.16,0,2.06)
  a.plate(gap,-15.21,.62,[[-.87,-7.86],[-.87,-4.34],[.87,-4.34],[.87,-7.86]],.14,0,2.06)
  // The black ankle guard wraps around the upper boot, returning at both
  // trunnions. Leave the white shin visible between the two raised ends.
  a.hull(ink,[[-4.5,20.84,8,0,-10.08],[-3.61,23.22,9,0,-10.33],[2.4,23.77,9.7,0,-10.37],[4.17,21.33,8.09,0,-10.37]])
  a.plate(black,-14.79,1.79,[[-10.64,-3.21],[-10.34,3.08],[10.34,3.08],[10.64,-3.21]],.12,0,-.09)
  a.plate(ink,-15.66,.86,[[-7.82,-2.5],[-8.08,2.68],[8.08,2.68],[7.82,-2.5]],.14,0,-.09)
  for(const s of [-1,1]){
    a.profile(black,9.2*s,5.37,[[-14,3.68],[-3,6.64],[3,5.22],[7,-2.39],[5,-4.89],[-7,-6.44],[-15,-3.16]])
    a.profile(ink,11.89*s,1.02,[[-13,2.63],[-3,5.54],[2,4.56],[4,-1.77],[1.21,-3.6],[-10,-4.28],[-13,-2.16]])
    for(const [x,r,c] of [[12.21,3.65,black],[12.41,2.77,carbon],[12.61,1.66,ink],[12.71,.8,metal]])
      a.tube(c,[s*(x-.61),.49,-2.08],[s*x,.49,-2.08],r,r*.97,12)
    a.block(carbon,s*9.67,-.25,-15.84,1.31,4.17,1.24)
  }
  a.block(black,0,-18.37,-21,10.74,.85,22.12)
  for(let i=0;i<5;i++)a.block(metal,0,-18.72,-28+i*3.54,8.56,.41,1.32)
  return a
}

export const justiceTip=[0,-89,-9] as const
function rifle(){
  const a=new Armor(1.08)
  a.block(black,0,-6,-5,4,7,22)
  a.hull(ink,[[-73,5,8,0,-9],[-35,7,11,0,-10],[-17,9,14,0,-11],[9,8,11,0,-11],[17,6,10,0,-10]])
  a.block(carbon,0,12,-11,10,6,13)
  a.block(pearl,0,-50,-10,6,44,7.6)
  a.block(red,0,-51,-14,5,42,4)
  a.block(wine,0,-48,-16,2,33,1.14)
  for(const s of [-1,1]){
    a.profile(white,4.41*s,2.6,[[-15,4],[-20,-4],[-17,-33],[-12,-40],[-8,-32],[-8,-16],[-4,-13],[-6,3]])
    a.profile(black,s*5.81,1,[[-16.4,-6],[-15,-4],[-13,-5],[-13,-25],[-15,-27]])
    a.profile(pearl,s*3.2,1.61,[[-12,-35],[-7,-31],[-7,-69],[-11,-69]])
    a.tube(red,[s*5,-10,-8],[s*7.33,-10,-8],4.3)
    a.tube(black,[s*7.33,-10,-8],[s*7.61,-10,-8],3.44)
    a.tube(metal,[s*7.61,-10,-8],[s*7.87,-10,-8],1.74)
    for(const y of [-65,-59])a.tube(carbon,[3.8*s,y,-9.8],[4.32*s,y,-9.8],1.34)
  }
  a.tube(ink,[0,-24,-17],[0,-36,-17],3.4)
  a.tube(pearl,[0,-32,-17],[0,-35,-17],3.82)
  a.tube(aqua,[0,-35,-17],[0,-35.42,-17],2.65)
  for(let i=0;i<5;i++)a.block(metal,0,-42-i*2.48,-4.75,5.19,1.6,2)
  // Single carbine with a downturned red bayonet and an open sight.
  a.profile(ink,0,4.6,[[-9,-44],[.4,-48],[3,-64],[-3,-87],[-4.1,-62],[-8,-56]])
  a.profile(red,0,4.91,[[-7,-47],[-.7,-50],[2,-64],[-3,-87],[-2,-64],[-5,-55]])
  a.profile(white,0,5.03,[[1.41,-62],[2.1,-64],[-3,-87],[-1.7,-76]])
  a.profile(black,0,3.87,[[-14,-55],[-20,-62],[-19,-72],[-11,-78],[-14,-72],[-17,-69],[-17,-64],[-13,-61]])
  for(const s of [-1,1]){
    a.profile(scarlet,3.71*s,2.5,[[-14,-31],[-10,-37],[-9,-66],[-12,-76],[-16,-63]])
    a.profile(gold,5.02*s,.69,[[-14,-37],[-12,-42],[-12,-62],[-14.6,-57]])
  }
  a.tube(carbon,[0,-71,-9],[0,-89,-9],2.54,1.76)
  a.tube(black,[0,-86,-9],[0,-89,-9],2.03)
  a.tube(aqua,[0,-88.99,-9],[0,-89.19,-9],1.31)
  return a
}

function shield(){
  const a=new Armor(.92)
  hinge(a,-17,0,12,5)
  a.block(metal,11,-16,0,6,31,9)
  const edge:Path=[[-8,32],[9,32],[18,9],[15,-26],[4,-73],[-4,-76],[-16,-33],[-18,6]]
  a.profile(ink,14,5.6,edge)
  a.profile(white,16.7,4.32,edge)
  a.profile(pearl,19,2.3,[[-10,26],[7,26],[14,10],[11,-18],[2,-55],[-9,-32],[-15,8]])
  a.profile(black,20,1.52,[[-10,24],[8,24],[11,4],[7,-21],[2,-44],[-4,-29],[-2,-9],[-12,1]])
  a.profile(plum,20.81,2,[[-10,24],[8,24],[11,4],[6,-15],[-3,-15],[-12,1]])
  a.profile(pearl,21.89,.97,[[-5,-12],[-1,-21],[2,-39],[6,-14],[9,-11],[5,-26],[2,-42],[-7,-24]])
  a.profile(red,19.31,5.51,[[-18,5],[-12,-1],[-10,-21],[-1,-64],[-4,-80],[-15,-41]])
  a.profile(rose,22,1.3,[[-18,5],[-16,-3],[-11,-31],[-4,-71],[-4,-78],[-15,-41]])
  a.profile(ruby,23.4,4.54,[[-5,12],[2,14],[8,7],[6,-10],[1,-17],[-5,-7]])
  a.profile(scarlet,26.1,3,[[-4,8],[1,12],[6,7],[3,-9],[1,-14],[-3,-8]])
  a.profile(gold,28.15,1.19,[[-2.9,10],[4.45,10],[.86,3.45]])
  a.profile(wine,28.77,.72,[[-1.47,9],[2.85,9],[.86,5.53]])
  for(let j=0;j<4;j++)a.block(ink,21.47,-34-j*1.9,-7,1,1,2.9)
  return a
}
function grip(){
  const a=new Armor(1)
  a.tube(white,[0,-21,0],[0,7,0],1.95,2.16)
  for(const y of [-18,-11,-3,5])a.tube(ruby,[0,y,0],[0,y+2.64,0],2.23)
  a.tube(gray,[0,-22,0],[0,-18,0],2.69,2.35)
  a.tube(gap,[0,-22.1,0],[0,-22,0],1.91)
  return a
}
function beam(length:number){
  const a=new Armor(.68)
  a.tube(0xff2885,[0,0,0],[0,-length,0],2.72,.18,8)
  for(const z of [-1.81,1.81])a.tube(0xffdead,[0,0,z],[0,-length,0],1.36,.17,6)
  return a
}

// The local Y axis is the flight path. Keep these in the lifter's space
// so the exhaust, muzzle flashes and deployed cannon beams follow its bank.
const podX=29, ductOffset=5.26
const gunPivot=16
// Shape the skin in local space so the wing pivots, round barrels and
// detached aircraft retain rigid transforms. Scale only the Z offsets.
export const lifterDepth=.63
export const cannonTip=[12.25,65,6*lifterDepth] as const
export const fatumPorts=[-podX,podX].map(x=>[x,-49.5,2*lifterDepth,15])
// At shoulder range each engine's two nozzle throats are visible separately.
export const fatumLiftPorts=[-podX,podX].flatMap(x=>[-ductOffset,ductOffset].map(dx=>[x+dx,-49.9,2*lifterDepth,7.8]))
const claret=0x771035, cerise=0xac2354, berry=0xb83160, orchid=0xd04974

// A pair of drawn-out ram intakes, waisted at the wing pivot. Each aft
// shroud covers two exposed longitudinal actuators and rolls over a gold lip.
function nacelle(a:Armor,s:number){
  const x=s*podX, p=mirrored(a,s)
  a.curve(claret,[
    [-46,20,13,x,1],[-39,23,17,x,0],[-25,21,16,x,0],[-10,18,13,x,-1],
    [-3,20,16,x,-1],[9,26,20,x,-1],[19,24,18,x,-1],[23,22,15,x,-1],
  ],.51,20)
  // Smooth, scooped shoulders narrow to a pair of points over the ducts.
  a.curve(cerise,[[-9,16,8,x,3],[-4,22,14,x,4],[6,24,19,x,4.4],[14,25,17,x,4],
    [17,25,17,x,3.7],[20,23,16,x,3]],.48,24)
  a.fairing(berry,[[-6,19,x,12.4,3.3],[2,23,x,14.66,3.5],[14,24,x,13.85,2.8],[17,24,x,13.2,2.5]])
  // The intake lips step down toward the tips of the wings.
  for(const k of [-1,1]){
    const v=x+k*ductOffset
    a.curve(ink,[[-28,6,6,v,9],[-14,7.7,8,v,10.2],[-6,7.5,7.5,v,10.6],[-3,5,5,v,10]],.9)
    for(let i=0;i<5;i++){
      const y=-19+i*2.22
      a.tube(i===0?metal:carbon,[v,y,10.2],[v,y+.88,10.2],4.01,3.84,12)
    }
    a.tube(black,[v,-16,13.94],[v,-8,13.94],.69,.47,8)
    a.tube(metal,[v,-16,14.28],[v,-8.7,14.28],.29,.21,8)
    // Keep each grille in the same inclined plane as the lip.
    const u=podX+k*5.9
    const row=(z:number,drop:number):[number,number,number][]=>[u-5.28,u+5.28].map(
      q=>[q,32.6-(q-16)*.405-drop,z])
    a.wrap(s,[gap],[row(7.4,1.1),row(-6.9,1.1)])
    for(let i=0;i<6;i++){
      const z=6.4-i*2.1
      a.wrap(s,[carbon],[row(z,.51),row(z-.53,.46),row(z-1.34,.91)])
    }
    // A second, downward-facing nozzle, recessed under the gold cowl.
    a.tube(metal,[v,-44,2],[v,-49,2],5.37,5.23,16)
    a.tube(black,[v,-49,2],[v,-49.34,2],4.68,4.5,16)
    for(let j=0;j<12;j++){
      const b=j*Math.PI/6,u=v+3.87*Math.cos(b),z=2+3.87*Math.sin(b)
      a.tube(carbon,[u,-49.3,z],[u,-49.77,z],.68,.45,6)
    }
    for(const [r,c,d] of [[3.1,metal,0],[2.52,ink,.19],[1.85,0x1677b0,.29],[1.21,aqua,.41],[.67,white,.5]])
      a.tube(c,[v,-49.24,2],[v,-49.45-d,2],r,r*.95,14)
  }
  // Sloping silver shoulder, high on the fuselage side. The two ducts
  // sit in a platinum frame with a dark divider between the intakes.
  p(claret,1,18.6,[[16,23],[42,11],[42,6],[32,3],[17,6]])
  for(const z of [-7.45,8.1])p(pearl,z,2.16,[[16,33],[41.8,22.53],[41.8,13.3],[16,21.6]])
  for(const u of [16.62,29,41.21]){
    const y=33-(u-16)*.405
    p(gray,0,15.58,[[u-.72,y],[u+.72,y-.54],[u+.72,y-9.5],[u-.72,y-10]])
  }
  p(gray,10.1,5.19,[[16,32.71],[41.9,22.21],[41.9,13],[16,21.3]])
  p(pearl,15,2.38,[[16.12,32.18],[41.71,21.79],[41.71,14.17],[16.12,22.71]],0,-.128)
  p(white,16.3,.49,[[16.66,31.9],[40.77,22.16],[39.1,21.84],[17.03,30.74]],0,-.128)
  p(metal,16.22,.44,[[37.76,22.14],[40.11,21.15],[40.11,18.24],[39.55,18.49],[39.55,20.63],[37.76,21.34]],0,-.128)
  p(berry,12,3.8,[[16.1,22.7],[41.7,14.4],[41.2,3.1],[39,-4],[37.4,-6],[35.4,-2],[31,-2],[29.2,-6],[26.4,-2],[21,-3],[17,-9]],0,-.035)
  p(plum,14.13,.57,[[17.3,20.3],[40.6,12.9],[40.4,12.3],[17.3,19.7]],0,-.035)
  p(orchid,14.21,.56,[[16.5,22.4],[41.2,14.3],[40.5,13.4],[16.6,21.4]],0,-.035)
  a.mark(ruby,3,x+5*s,20.38,13.72,6.8,1.32,0,-.128)
  for(const i of [-1,1]){
    const cx=x+10.16*i
    a.fairing(cerise,[[-20,1.62,cx,11.89,1.23],[-12,3.97,cx,13.12,2.38],[-3,5.46,cx,13.1,2.4],[4,4.76,cx,13.56,2.77]])
  }
  a.fairing(berry,[[-13.5,.65,x,13.86,.96],[-7,2.29,x,14.23,1.92],[-3,6.12,x,14.91,2.3],[5,10.87,x,14.92,2.38],[16,5,x,13.71,1.8]])
  p(wine,14.77,.54,[[27.6,-4],[29,-10],[30.4,-4],[29.52,2],[29.43,12],[28.67,12],[28.46,2]],0,.01)
  p(cerise,15.12,.48,[[28.31,-4],[29,-8],[29.82,-4],[29.22,4],[28.91,4]])
  p(wine,14.14,.39,[[32,3],[37,6],[37,6.56],[32,3.84]],-.05,-.076)
  // The two exposed actuators disappear beneath an angular tail cowl.
  // The gold return wraps higher on the outboard face than at the keel.
  a.hull(ochre,[[-47.6,21,16,x,2],[-45,24,22,x,3],[-40,25,25,x,3.8]],.27)
  a.hull(gold,[[-46.9,22.5,18,x,3],[-45,24.2,22.6,x,3.4],[-41,25,25.5,x,4],
    [-37,25.6,25.5,x,4]],.24)
  a.hull(plum,[[-41.35,23.2,23.6,x,4.3],[-36,25.8,25.8,x,4.8],[-25,26,24,x,5.2],
    [-16,25.7,18,x,7.2],[-12.4,24.48,11.6,x,9.4]],.23)
  a.foldedPanel([[-11,17*s,41.6*s,13.2,12.8,3.35],[-15.2,16.5*s,42*s,14.3,14,4.35],
    [-27,16.5*s,41.7*s,15.19,15.1,4.02],[-39,17.1*s,40.8*s,15.4,14.8,3.12],
    [-41.2,18*s,39.9*s,15.2,14.6,2.95]],
    [[0,.08,claret],[.045,.63,plum],[.16,.9,cerise],[.48,1,berry],[.53,1,cerise],
      [.85,.89,plum],[.96,.57,claret],[1,.1,claret]],claret)
  p(gold,16.2,2.18,[[17.2,-39.8],[36.2,-39.8],[39.4,-37.8],[42,-22.7],[42,-33],[40.6,-42],[37.4,-45.7],[20,-45.7],[17.5,-44.4]])
  p(sun,17.22,.68,[[18,-40.3],[36.8,-40.4],[39.5,-38.3],[37.5,-41.2],[18.3,-41.3]])
  p(wine,19.24,.52,[[18.1,-18.8],[26.8,-19.74],[34,-18.66],[38.97,-19.5],[38.9,-20.1],[34,-19.15],[26.8,-20.32],[18,-19.32]],0,.027)
  a.foldedPanel([[-7.9,x-.22,x+.22,13.8,13.8,1.47],[-14,x-.9,x+.9,18.4,18.4,2.3],
    [-23,x-2.43,x+2.43,18.8,18.8,3],[-35,x-1.44,x+1.44,18,18,2.54],[-39.8,x-.35,x+.35,17.9,17.9,.82]],
    [[0,.13,claret],[.32,.9,berry],[.5,1,orchid],[.65,.9,plum],[1,.1,claret]],wine)
  a.profile(gold,s*41.25,2.42,[[-4,-15],[4,-14],[12,-20],[14.7,-40],[7,-44],[0,-42],[-3,-29]])
  a.profile(sun,s*42.48,.49,[[4,-14.4],[12,-20],[14,-36],[11.2,-20.25]])
  for(const k of [-1,1]){
    const u=x+k*5.72
    a.mark(white,2,u,-14.5,18.91,6.2,1.31,-k*.031,-.18)
    a.block(claret,u,-21.7,19.07,2.21,.48,.36)
  }
  // Dark double slot on the underside of each engine. The bright rim rolls
  // over the exhaust, with the silver splitter recessed below the lip.
  a.hull(ink,[[-48.84,20.5,5.56,x,-6],[-46.1,22.3,7.47,x,-5.87],[-37.26,19.8,6.83,x,-5.16]])
  for(const h of [-1,1]){
    const vx=x+h*4.87
    a.block(gap,vx,-48.24,-6.35,8.61,1.93,3.91)
    a.block(metal,vx,-49.07,-8.48,9.19,1.09,.61)
    a.block(carbon,vx,-49.06,-4.12,9.19,.94,.61)
    for(let i=-2;i<=2;i++)a.block(carbon,vx+i*1.37,-49.22,-6.29,.33,.33,2.43)
  }
  a.block(pearl,x,-48.95,-6.21,1.36,1.55,4.56)
  // Outer nacelle skin: inclined break line, paired cooling slots and locks.
  a.profile(claret,s*40.08,2.29,[[-6,13],[7,14.2],[12,6],[8,-5],[3,-10],[-6,-5]])
  a.profile(berry,s*41.22,1.11,[[-5.5,12],[7,13.1],[10.38,6],[7.11,-4],[3.2,-8.35],[-5,-4.41]])
  for(let i=0;i<3;i++){
    const y=6-i*2.19
    a.profile(wine,s*41.84,.59,[[-3,y],[3.61,y+1.71],[3.45,y+.62],[-3,y-1.17]])
  }
  for(const y of [-2,11]){
    a.tube(wine,[s*41,y,5],[s*42.24,y,5],.79,.76,8)
    a.tube(metal,[s*42.24,y,5],[s*42.47,y,5],.43,.37,8)
  }
  // Chordwise panels follow the crown on both sides of the raised spine.
  for(const k of [-1,1]){
    const u=x+k*5.76
    a.fairing(claret,[[-5,4.96,u,12.53,1.25,-k*.88],[-2,6.66,u,14.1,1.64,-k*.94],
      [10,7.07,u,14.54,1.8,-k*.81],[15,7.11,u,13.99,1.77,-k*.8]])
    a.fairing(berry,[[-3.73,4.95,u,13.74,1.51,-k*.74],[-1.56,6.17,u,14.56,1.73,-k*.84],
      [9.94,6.69,u,14.83,1.84,-k*.81],[14.61,6.5,u,14.22,1.76,-k*.81]])
    a.mark(pearl,3,u,11.74,14.97,5.47,1.19,-k*.19,-.11)
    a.tube(plum,[u,1.94,14.32],[u,1.94,14.99],.53,.46,10)
    a.tube(gray,[u,1.94,14.99],[u,1.94,15.06],.25,.23,8)
  }
  // Belly access panel, compressor grille and the swept trailing strake.
  p(plum,-9.42,4.61,[[18,16],[40,16],[39,-4],[35,-12],[37,-26],[29,-38],[21,-25],[22,-11],[18,0]])
  p(wine,-11.78,1.25,[[20,15],[38,15],[35,1],[29,-6],[23,1]])
  for(let i=0;i<5;i++)a.block(metal,x,3.7+i*2.09,-12.59,8.3+i,1.14,.7)
  a.fairing(berry,[[-41,4,x,-10.1,1.3],[-27,13.2,x,-12.43,2.6],[-18,17.82,x,-13.54,3.91],[-9,11,x,-13,3.3],[-3,5,x,-12.24,2.96]])
  a.mark(pearl,4,x,-19,-13.64,7.7,1.67)
}

function fatum(){
  const a=new Armor(.92)
  // A diamond keel sits behind the independent cannon cradles. The wing
  // spar crosses the middle only, so daylight can pass between the tails.
  a.hull(ink,[[-35,9,8,0,-2],[-18,29,11,0,-2],[-6,44,14,0,-2],[13,38,13,0,-2],[22,20,8,0,-2]])
  a.curve(plum,[[-47,8,8],[-42,16,12],[-23,29,14],[-8,34,16],[12,32,17],[22,17,13]],.5)
  a.hull(cerise,[[-45,10,7,0,5],[-40,17,9,0,5],[-24,26,9,0,5],[-17,24,9,0,6],[13,21,11,0,6],[26,10,10,0,4]])
  a.hull(pearl,[[-35,4,7,0,12],[-16,11,11,0,14],[6,15,13,0,15],[23,13,12,0,13],[32,11,10,0,11],[35,8,5,0,10]])
  a.fairing(white,[[-31,4.9,0,17.3,3],[-11,11.5,0,20.6,3.67],[7,13.78,0,22.5,3.55],[21,11.47,0,20.2,3.42],[31,8.38,0,16.38,2.8],[35,6,0,12.8,1.57]])
  a.hull(gold,[[-28,2.4,9,0,16],[-17,3.55,14,0,18],[-3,3.11,16,0,19],[8,2.61,8,0,21],[19,1.77,3,0,21]])
  a.profile(sun,1.68,.35,[[20,-25],[25,-14],[26,0],[23,-7]])
  a.hull(plum,[[-46,4,10,0,9],[-28,9,11,0,14],[-24,6,12,0,14],[-22,3,8,0,14]])
  a.hull(gold,[[-56,.72,1.61,0,10],[-49,2.72,8,0,10],[-40,5.27,13,0,11],[-30,4,10,0,14]])
  a.tube(black,[0,-28,17],[0,-28,21.2],3.22,2.97,6)
  a.tube(metal,[0,-28,21.18],[0,-28,21.52],2.96,2.67,6)
  a.tube(gap,[0,-28,21.5],[0,-28,21.64],1.93,1.78,6)
  for(const s of [-1,1]){
    const p=mirrored(a,s), x=s*cannonTip[0]
    a.tube(carbon,[s*5,-6,1],[s*33,-6,1],7.61,6.86)
    a.tube(ink,[s*7,11,0],[s*32,11,0],5.71,5.42)
    a.hull(cerise,[[-31,2,6,x,4],[-20,7,10,x,4],[-3,9,15,x,5],[18,9,16,x,5],[26,7,12,x,5]])
    a.hull(white,[[29,3,6,s*5.8,12],[34,4,8,s*5.9,13],[37,2.9,6,s*6,13],[38.2,.95,2,s*6,12]])
    // Recessed channels keep the two stowed barrels beside the keel.
    for(const k of [-1,1]){
      const vx=x+k*3.68
      a.profile(plum,vx,1.71,[[-.54,-19],[-1,26],[.5,34],[3,31],[10,22],[14,-3],[10,-14]])
      a.profile(berry,vx,.97,[[1,33],[3,29],[8,22],[12,-3],[10,-11],[7,-6]])
    }
    // The channel walls join in a single pointed cap behind each gun.
    a.hull(plum,[[19,8,5,x,-2],[30,8.63,5.1,x,-2],[36,7.64,4.7,x,-1.6],[44,1.3,2.4,x,-.8]],.36)
    p(claret,.64,1.15,[[8,23],[8.77,35],[12.25,43.37],[15.72,35],[16.45,23]])
    p(berry,1.25,.66,[[9.57,31.63],[12.25,41.52],[14.93,31.63]])
    p(plum,1.71,.46,[[10.68,32.45],[12.25,38.51],[13.82,32.45]])
    a.tube(berry,[x,21,1.23],[x,32.55,1.57],.96,.8,10)
    p(wine,12.85,1.51,[[8,-10],[16,-10],[16,21],[8.52,22]])
    for(let i=0;i<4;i++)a.block(ruby,x,11.52+i*1.82,13.78,6.23,.87,1.25)
    a.block(gold,x,20.27,13.04,7.24,2.1,2.53)
    p(wine,13.94,1.6,[[8,18],[16.3,18],[16,-21],[12,-28],[8.6,-18]])
    a.tube(metal,[x-3.7,gunPivot,11],[x+3.7,gunPivot,11],4.5,4.5,14)
    nacelle(a,s)
  }
  return a
}

// The two guns pivot together. At full extension their bores coincide
// with cannonTip in the aircraft frame, including during remote sorties.
function fatumCannons(){
  const a=new Armor(.92)
  for(const s of [-1,1]){
    const x=s*cannonTip[0]
    const barrel=(start:number,end:number,r:number,r2:number,c:number)=>
      a.tube(c,[x,start-gunPivot,0],[x,end-gunPivot,0],r,r2,16)
    barrel(gunPivot-2,28,4.09,3.24,plum)
    barrel(27,58,2.89,2.39,white)
    for(const [y0,y1,r,c] of [[16,18,4.4,gold],[24,25,3.82,wine],[25,26,3.47,berry],[27,28,3.28,ruby],
      [52,53,2.61,gray],[55,63,2.68,plum],[62,63,2.72,wine],[63,64,2.48,metal],[64,65,2.08,carbon]])
      barrel(y0,y1,r,r,c)
    barrel(65,65.08,1.48,1.39,gap)
  }
  return a
}

export function justiceFrame(frame:Group,engines:Armor,hand:()=>Armor){
  const {belt,hip,neck,thighLength,shinLength}=tallFrame
  const torso=cuirass('kestrel').mount(frame,'chest',0,belt)
  cockpit('kestrel').mount(torso,'head',0,neck-3,-2.95)
  const pelvis=waist().mount(frame,'waist',0,belt)
  const mount=new Armor()
  mount.hull(ink,[[-19,22,11],[-13,31,14],[4,34,12],[10,24,10]])
  for(const s of [-1,1]){
    mount.block(gray,10*s,0,6,5.48,17,4.4)
    mount.tube(carbon,[10*s,-16,3],[10*s,7,3],3)
  }
  const pack=mount.mount(torso,'pack',0,29,19)
  engines.mount(pack,'engines',0,-15,5)
  const jet=fatum().mount(pack,'fatum',0,-8,15)
  fatumCannons().mount(jet,'fatumCannons',0,gunPivot,cannonTip[2])
  const mirror=(parent:Object3D,name:string,s:number)=>{
    const bone=new Group()
    bone.name=name+s
    bone.scale.x=s
    parent.add(bone)
    return bone
  }
  for(const s of [-1,1]){
    const joint=mirror(jet,'sweep',s)
    const vane=foil('kestrel','panel').mount(joint,'fatumWing',36,-5,-2*lifterDepth)
    beam(92).mount(vane,'wingEdge',10,14,0).rotation.z=1.466
    const side=mirror(torso,'side',s)
    guardPlate('kestrel').mount(side,'shoulder',27.2,34,0)
    const upper=arm(false).mount(side,'arm',27.2,33)
    const lower=arm(true).mount(upper,'elbow',0,-29)
    const fist=hand().mount(lower,'hand',0,-29)
    if(s>0)rifle().mount(fist,'rail')
    else shield().mount(lower,'guard')
    const hilt=grip().mount(fist,'handle',0,-6)
    beam(91).mount(hilt,'blade',0,-22)
    const girdle=mirror(pelvis,'rack',s)
    grip().mount(girdle,'sheathed',21,-3,-7).rotation.x=1.57
    const root=mirror(frame,'hip',s)
    apron().mount(root,'apron',6.13,hip+2,-13.7)
    hipGuard().mount(root,'hipGuard',21.1,hip+2,0)
    const leg=thigh().mount(root,'thigh',11,hip)
    const knee=shin().mount(leg,'knee',0,-thighLength)
    boot().mount(knee,'boot',0,-shinLength)
    beam(94).mount(knee,'greave',0,-2,-17.85)
  }
}
