import { guard as guardPlate, cockpit, cuirass, foil, sternSight, finishFrame } from './fleetFoundry'
import { Group, MeshStandardMaterial, type Texture } from 'three'
import { Kit, white, pearl, seam, ruby, red, scarlet, gold, black, ink, steel, alloy, jade, axle, strut } from './raiserKit'
import { packMech } from './mechBody'
import { tallFrame } from './mechStance'

const wine=0x770523, lemon=0xffda58

function waist(){
  const a=new Kit(), h=new Kit()
  a.hull(ink,[[-23,14,14],[-13,35,23],[-3,34,22],[1,25,19]])
  a.hull(white,[[-27,4,6,0,-11],[-18,11,10,0,-12],[-9,18,10,0,-11],[-2,16,8,0,-10]])
  a.tube(steel,[-19,-9,0],[19,-9,0],6.4)
  // The central crest stays on the belt as the skirt plates swing forward.
  a.hull(white,[[-24,6.5,5.36,0,-13.72],[-17,10.17,7,0,-14.2],[-10,10.81,7.45,0,-13.86]],.37)
  a.hull(pearl,[[-3.88,35.92,28.53,0,-2],[-1.78,35.82,30.07,0,-1.7],[1.21,26.72,25.83,0,-1.4]],.29)
  a.hull(gold,[[-20.9,1.58,3,0,-20],[-12,5.97,5.34,0,-18.67],[-.69,9.53,5.75,0,-17.25],[1.17,6.52,4.23,0,-16.38]],.6)
  a.foldedPanel([[.46,-4.42,4.42,-18.96,-18.96,-3.67],[-4.29,-4.98,4.98,-19.8,-19.8,-4.45],
    [-17.06,-1.97,1.97,-20.27,-20.27,-3.22],[-21.11,-.55,.55,-20.46,-20.46,-1.54]],
    [[0,.21,lemon],[.5,1,lemon],[1,.21,gold]],gold)
  h.plate(gold,-17.84,3.76,[[2.17,-1.12],[12.87,-3.31],[11.63,-9.63],[3.41,-14.34]],.13,.083)
  h.plate(lemon,-19.16,2.28,[[3.91,-1.36],[12.58,-3.41],[11.22,-9.19],[3.74,-13.06]],.11,.083)
  h.line(gold,.148,[6.56,-2,-19.84],[5.34,-8,-19.96],[7.01,-11.19,-19.84])
  h.hull(ruby,[[-30,5,7,9,14],[-12,16,14,10,10],[-1,13,12,9,9]])
  h.plate(red,15,6,[[1,-3],[17,-2],[19,-11],[14,-27],[5,-28]])
  h.plate(lemon,18.1,1.52,[[5,-5],[14,-5],[15,-13],[14,-18],[6,-18],[5,-15]])
  h.line(wine,.17,[7,-16,18.91],[13,-16,18.91])
  h.hull(red,[[-34,5,11,29,1.1],[-22,8,18,25,1],[-6,8.4,15,20,0]],.36)
  h.hull(white,[[-32,3.17,11,31,-2],[-25,9.67,18.73,27.86,-2.1],[-9,10.7,19.83,23.39,-1.63],
    [-4,9.11,19.1,21.77,-.65],[-.32,5,14.03,20.36,-.47]],.33)
  h.profile(seam,24.39,1.32,[[-9,-5.27],[4,-3.59],[8,-9.2],[7,-16.33],[-3,-17.77],[-8,-13]],.035,-.254)
  h.profile(white,24.68,1.38,[[-8.81,-5.52],[3.94,-3.92],[7.69,-9.1],[6.89,-15.82],[-3,-17.34],[-7.73,-12.84]],.035,-.254)
  h.line(seam,.138,[19.91,-5.25,-9.49],[23.59,-15.07,-11.81],[28.07,-17.61,-10.8])
  h.profile(ruby,26,3,[[4,-3],[10,-5],[17,-31],[9,-32],[2,-13]],0,.06)
  a.pair(h)
  return a
}

function apron(){
  const a=new Kit()
  // A continuous dark reveal under the ivory chevron. The bevel of
  // the long lower vane meets a short return toward the outer hip.
  const shell=(tint:number,front:number,d:number,points:[number,number][])=>a.plate(tint,front+d/2,d,points,.087,.066,.14)
  shell(pearl,-17.37,5.81,[[11.88,0],[18.27,1.8],[21.3,-3],[26.47,-24.61],[21.42,-21.66],
    [7.29,-39.74],[6.04,-24],[6.04,-12.34],[10.4,-9.74]])
  shell(black,-18.88,2,[[6.59,-21.29],[20.04,-10.67],[19.17,.6],[16.18,1.24],[16.63,-8.92],[6.31,-16.24]])
  shell(white,-19.27,2.34,[[6.41,-16.94],[17.02,-8.9],[16.07,.82],[13.26,.55],[12.22,-7.25],[6.43,-11.22]])
  shell(white,-19.58,2.7,[[6.64,-20.04],[20.04,-10.28],[21.88,-19.27],[7.55,-39.44]])
  shell(white,-18.83,2.1,[[19.33,.16],[21.75,-3.87],[26.44,-24.34],[21.48,-20.13],[19.69,-9.48]])
  a.line(seam,.121,[11.35,-32.38,-23.34],[11.42,-27.37,-22.73],[15.71,-22.53,-21.7])
  a.caution(8.48,-23.02,-22.41,.73)
  return a
}

function thigh(){
  const a=new Kit()
  a.tube(steel,[0,0,0],[0,-55,0],7.2)
  a.hull(ruby,[[-53,12,14],[-47,21,20],[-29,22,24],[-15,23,23],[-5,17,19]])
  a.hull(red,[[-50,12,17,3,1],[-43,16,22,3,2],[-28,18,24,3,2],[-10,16,19,3,1]])
  // Fold the white thigh plate around the red core. The dogleg above
  // the pivot leaves a strip of dark joint liner along the outside edge.
  const thighCap=(edge:number,z:number,paint:number,side:number)=>a.foldedPanel([
    [-12,-8.14-edge,7.53+edge,-8.36,-8.18,z],
    [-21,-9.6-edge,9.63+edge,-8.65,-8.3,z-.41],
    [-31,-9.12-edge,9.46+edge,-9.31,-8.44,z-.78],
    [-36,-8.2-edge,7.42+edge,-9.28,-9.06,z-.63],
    [-40.5,-6.66-edge,3.83+edge,-9.3,-9.43,z-.24],
    [-46.8,-5.41-edge,5.13+edge,-8.67,-9.53,z+.47]
  ],[[0,.14,side],[.145,.63,paint],[.52,1,paint],[.88,.66,side],[1,.18,side]],side)
  thighCap(.91,-5.27,ink,black)
  thighCap(0,-6.39,white,pearl)
  a.line(seam,.123,[-9.12,-31.01,-10.37],[-6.42,-31.01,-13.75],[.54,-31.01,-16.13],
    [7.25,-31.01,-13.34],[9.46,-31.01,-9.79])
  a.line(alloy,.119,[-5.33,-46.3,-9.73],[-3.95,-46.3,-12.59],[.016,-46.3,-15.15],[3.8,-46.3,-13.41],[4.99,-46.3,-10.69])
  a.profile(wine,11.1,1,[[0,-26],[7,-24],[8,-38],[4,-43],[0,-40]])
  a.profile(red,11.6,1,[[1,-27],[6,-26],[7,-38],[4,-42],[1,-40]])
  a.hull(ink,[[-54,11,16],[-49,15,20],[-45,17,19]])
  a.profile(red,9.76,3.35,[[-4,-20],[6,-20],[11,-39],[7,-48],[2.49,-47],[4.44,-44.12],[4.13,-40.46],[1.3,-38.11],[-3,-37]])
  a.profile(ruby,11.4,.97,[[1,-28],[5.31,-25],[8.88,-38],[5,-42],[2,-41],[3,-37]])
  a.line(wine,.16,[11.58,-27,0],[11.58,-39,-1],[11.58,-42,2])
  a.hull(red,[[-49,13.8,6,0,7],[-42,19.9,8,0,9],[-29,19,9,0,10.57],[-22,15.5,8,0,9.6]],.41)
  a.line(wine,.169,[-8,-39,12.86],[-3,-42,13.17],[3,-42,13.17],[8,-39,12.86])
  a.profile(steel,8.24,2.5,[[-8,-43],[1,-46],[6.52,-49],[5,-54],[-6,-55]])
  a.hull(ink,[[-60,9.8,10],[-55,13.9,15],[-50,14.1,16.81],[-47,12.62,15.5]],.32)
  for(let i=0;i<3;i++)a.block(steel,0,-49.8-i*2.11,-8.36+i*.21,8.19,.86,.81)
  for(const side of [1,-1]){
    for(const [depth,r,tint] of [[10.31,5.28,wine],[10.67,4.51,steel],[10.95,3.63,black],[11.16,2.9,ruby],[11.31,2.23,red]])
      a.tube(tint,[side*(depth-.61),-43,0],[side*depth,-43,0],r,r*.97,18)
    a.tube(ink,[10.99*side,-43,0],[11.44*side,-43,0],1.25,1.23,8)
  }
  strut(a,[0,-34,11],[0,-59,6],2.5)
  return a
}

function shin(){
  const a=new Kit(),h=new Kit()
  axle(a,8.1,0,0,8.7)
  a.curve(ink,[[-70,10,11],[-48,14,17],[-27,16,22,0,3],[-11,17,18],[0,12,12]])
  // A recessed channel separates the two calf shells from knee to cuff.
  a.hull(steel,[[-53,3.1,5,0,9],[-30,4.4,6,0,14.7],[-17,4.4,6,0,15.6],[-6,4.1,6,0,11]])
  a.hull(black,[[-49,1.3,2,0,12.3],[-30,1.6,2,0,17.1],[-17,1.6,2,0,18.1],[-9,1.5,2,0,15]])
  h.curve(ruby,[[-53,6,10,4,5],[-44,9,17,5,5],[-26,12,24,6,5],[-13,11,18,6,5],[-7,6,12,5,6]],.76)
  h.curve(red,[[-51,6.4,11,4.45,6],[-47,8.6,14.8,4.97,6.6],[-39,10.47,20.9,5.84,6.3],
    [-29,12.19,24.73,6.91,6.4],[-21,12.52,25.94,7.36,6.5],[-15,12.34,24.39,7.19,6.71],
    [-10,10.7,20,6.4,6.91],[-7,7.9,14.7,5.4,6.6],[-5.8,4.8,7.8,4.12,6.2]],.72,24)
  h.line(wine,.15,[3.35,-10,16.04],[6.4,-10,16.99],[9.28,-10,16.3],[11.4,-11.6,12.7])
  h.profile(ruby,13.03,.71,[[3,-17],[6,-18],[7,-25],[3,-27],[1,-22]])
  h.profile(red,13.43,.57,[[3,-17.6],[5.8,-18.6],[6.57,-24.6],[3.4,-26],[1.5,-22]])
  h.tube(steel,[13.47,-21,4],[13.89,-21,4],.89,.78,12)
  h.tube(wine,[13.88,-21,4],[13.95,-21,4],.5,.49,8)
  strut(h,[4,-40,9],[4,-65,4],1.58)
  h.hull(ruby,[[-67,6,7,7.7,8.1],[-55,9,15,5.2,6],[-50,7,13,4.37,5.6]])
  // Two peaked ankle guards expose the turning joint and overlap the instep.
  h.profile(red,8.32,3.4,[[.45,-53],[10.7,-52],[14.86,-62.82],[12.6,-68],[4,-65],[-1,-61]],.043,-.013)
  h.line(wine,.132,[11.15,-62,13],[10.73,-59,3.5],[10.54,-60,1])
  h.profile(white,8.72,3.74,[[-16.63,-57.89],[-12.45,-48.2],[-6.1,-44.29],[-.8,-45.72],
    [3.01,-54.25],[2.91,-63],[.88,-69.21],[-7.79,-63.67],[-13.62,-60.54]],.04,-.019)
  // A continuous break around the flared cuff, lined up with the shin spine.
  h.line(seam,.141,[10.92,-53.74,-13.87],[11.29,-51.17,-8.22],[11.6,-52.51,-1.71],[11.74,-53.47,2.3])
  h.line(seam,.119,[11.6,-52.51,-1.71],[11.66,-56.13,-2.42],[11.6,-58.36,-4.65],[11.67,-64.66,-5.7])
  h.profile(pearl,8.77,3.11,[[-7,-4],[2,-8],[1,-19],[-3,-40],[-1,-46],[-8,-51],[-12,-38],[-12,-19]],.015,.049)
  h.line(seam,.135,[8.55,-37,-9],[8.78,-36,-5.5],[8.72,-34,-1.5])
  // Recessed axle disks remain visible in a deep bend.
  for(const [x,r,c] of [[9.93,5.14,black],[10.17,4.33,steel],[10.33,3.26,ink],[10.48,2.49,alloy],[10.56,1.71,steel]])
    h.tube(c,[x-.36,0,0],[x,0,0],r,r,16)
  h.tube(black,[10.45,0,0],[10.61,0,0],1.1,1.05,6)
  a.pair(h)
  a.hull(red,[[-65,16,12,0,8.7],[-61,20,15,0,7.61],[-57,18,13,0,7],[-51,15,12,0,6.6]],.37)
  a.hull(ink,[[-52,14.9,11,0,6.25],[-50.9,15.6,12,0,6.7]])
  a.line(wine,.16,[-7,-57,13.54],[0,-56,13.43],[7,-57,13.54])
  a.hull(white,[[-58,14,17,0,-6],[-51,17,18,0,-5],[-43,14.14,17,0,-4],
    [-35,14,17,0,-4],[-20,18.77,19,0,-4],[-8,20,18,0,-4],[-3,17,16,0,-3]],.38)
  // Stepped instep and a peaked, continuous shin shell. The cuff
  // overhangs the ankle and follows the two diagonal panel breaks.
  a.foldedPanel([
    [-26,-7.91,7.91,-9.71,-9.71,-4.91],[-34,-7.44,7.44,-10.1,-10.1,-5.2],
    [-42,-7.58,7.58,-10.26,-10.26,-5.89],[-49.1,-9.45,9.45,-10.5,-10.5,-6.18],
    [-55.8,-11.11,11.11,-11.72,-11.72,-6.71],[-59.1,-10.14,10.14,-12.59,-12.59,-6.32],
    [-63.67,-1.26,1.26,-14.53,-14.53,-4.53]
  ],[[0,.14,pearl],[.19,.67,white],[.5,1,white],[.81,.67,pearl],[1,.14,pearl]],pearl)
  for(const side of [-1,1]){
    a.line(seam,.134,[10.93*side,-55.76,-13.04],[6.12*side,-51.16,-15.26],[0,-48.08,-16.72])
    a.line(seam,.112,[.86*side,-62.85,-18.77],[6.26*side,-58.29,-16.96],[10.77*side,-57.6,-13.27])
  }
  a.line(seam,.127,[0,-48.08,-16.72],[0,-42,-16.25])
  const marking=new Kit()
  marking.caution(0,0,0,.76)
  a.fit(marking,[1.26,-55.3,-18.14],[.16,-.31,0])
  // Use the same sections for the gold shroud and its surrounding
  // socket. The retaining lip stays behind the gold on every facet.
  a.fairing(white,[[-36,2.2,0,-16.4,3],[-32,11.53,0,-17.12,5.61],
    [-19,17.9,0,-17.83,6],[-7,20.93,0,-17.36,7.4],[-2.51,18.73,0,-14.57,6.34]])
  const guard=(border:number,depth:number,face:number,flank:number)=>a.foldedPanel([
    [3.56,-5.7-border,5.7+border,-10.91,-10.91,-4.6-depth],
    [1.06,-7.59-border,7.59+border,-10.85,-10.85,-7.1-depth],
    [-7.46,-7.34-border,7.34+border,-11.72,-11.72,-9.04-depth],
    [-19.4,-5.33-border,5.33+border,-13.58,-13.58,-7.13-depth],
    [-28.68,-3.19-border,3.19+border,-14.13,-14.13,-5.33-depth],
    [-32.81-border,-.59-border,.59+border,-15.45,-15.45,-2.65-depth]
  ],[[0,.14,flank],[.117,.62,face],[.5,1,face],[.883,.62,flank],[1,.14,flank]],flank)
  guard(1.13,0,black,ink)
  guard(0,1.21,lemon,gold)
  a.line(gold,.122,[0,3.52,-16.78],[0,1.03,-19.26],[0,-7.46,-22.04],[0,-19.4,-22.01],[0,-28.68,-20.76],[0,-32.77,-19.39])
  a.hull(ink,[[1.19,7.9,7,0,-10.4],[3.67,7.65,3.38,0,-11.64],[4.1,5.25,3,0,-11.52]])
  a.block(steel,0,3.91,-11.96,4.64,.64,1.58)
  a.recess(0,2,0,12)
  return a
}

// Build the pointed shoe along Z in sections of (Z, width, thickness, X, -Y).
// The toe and raised heel share the deck plane at -18.8, leaving the arch open.
function boot(){
  const a=new Kit(), toe=new Kit(), trim=new Kit()
  axle(a,6.19,2.32,0,6.72)
  a.hull(black,[[-5,9,11,0,1],[.5,12,15],[6,10,12,0,-1]])
  // Narrow leading facet, broad metatarsal joint and upward sweep to the ankle.
  toe.hull(red,[[-39.3,1.84,1.06,0,18.27],[-37,6,3.7,0,16.95],[-33.8,9.6,5.5,0,16.05],
    [-26.5,13,6.5,0,15.55],[-23,13.9,7,0,14.38],[-15.5,15.36,9.07,0,9.08],
    [-8,15.8,11.6,0,3.45],[-1,14.58,10,0,1],[4.88,12.5,9.21,0,.9]],.32)
  toe.hull(ruby,[[-38.8,2.84,.56,0,18.52],[-35.3,8.86,1.15,0,18.225],[-26.4,13.34,1.14,0,18.23],
    [-22.91,14.01,1.11,0,17.29],[-15.5,15.48,1.15,0,13.02],[-7,14.85,1.24,0,7.83]],.23)
  // The stepped ivory cap follows the sole in plan view. A raised spine
  // ends just behind the red lip so the toe also reads from above.
  toe.hull(pearl,[[-35.5,2.4,1.73,0,14.46],[-32.6,6.24,2.61,0,12.99],[-26.82,9.99,3.68,0,10.45],
    [-17,11.8,6.97,0,4.4],[-9,13.41,9.66,0,-.42],[-4,11.73,9.58,0,-3.25]],.55)
  const cap:[number,number,number,number,number,number][]=[
    [-4,-5.47,5.47,-1,-1,-7.1],[-10,-6.32,6.32,.17,.17,-5.65],
    [-18,-5.54,5.54,4.5,4.5,-4.44],[-26.1,-4.5,4.5,9.48,9.48,-3.15],
    [-30.28,-3.56,3.56,11.34,11.34,-2.56],[-33.81,-1.69,1.69,13.87,13.87,-1.4]]
  toe.foldedPanel(cap,[[0,.17,pearl],[.135,.64,white],[.5,1,white],[.865,.64,pearl],[1,.17,pearl]],pearl)
  for(const s of [-1,1]){
    toe.line(seam,.112,[0,-33.8,12.37],[1.23*s,-33.8,12.88],[2.61*s,-30.28,9.64],
      [3.27*s,-26.1,7.4],[4.04*s,-18,1.6],[4.61*s,-10,-3.54])
    toe.line(wine,.107,[6.99*s,-23.15,14.62],[7.7*s,-15.5,9.2],[7.95*s,-8,4.11])
    toe.line(ruby,.15,[2.92*s,-36.8,15.78],[4.34*s,-34.43,14.64],[5.02*s,-32.8,13.85])
  }
  toe.plate(wine,18.62,.28,[[-2.31,-35],[2.31,-35],[4.95,-27.26],[-4.95,-27.26]])
  for(let j=0;j<3;j++)toe.block(ruby,0,-33.5+j*2.18,18.72,4.66+j*1.39,1.36,.16)
  a.fit(toe,[0,0,0],[Math.PI/2,0,0])

  // An inset pivot and two tapered cheeks bridge the arch to the narrow
  // rear contact. Leave the telescoping Cannon striker free at the back.
  a.hull(ruby,[[-18.8,8.88,8.45,0,11.44],[-16.72,9.62,9.8,0,11.32],
    [-10,11.93,12.68,0,9.81],[-3,14.23,14.78,0,7.57],[5,12.6,14,0,6.78],[8.5,9.21,10.44,0,5.41]],.31)
  a.hull(red,[[-16.86,9.9,10,0,11.28],[-11.6,11.47,12.2,0,10.55],[-4.8,13.79,14.9,0,8.3],[4,14.1,14.8,0,6.28]],.35)
  trim.profile(red,6.73,1.14,[[2.14,-2.5],[8.44,2.19],[12.84,-1.4],[15.64,-11.53],[11.3,-14.8],[6.88,-13.92],[5.71,-9.76]],.017,.114)
  trim.line(wine,.117,[6.99,-3.5,4.41],[6.71,-6.84,6.9],[6.28,-10.82,8.15],[6.23,-11.93,11.81],[6.57,-9.7,14.11])
  for(const [x,r,tint] of [[7.53,4.22,steel],[7.71,3.48,ink],[7.87,2.42,alloy],[7.93,1.65,black],[8,1.17,steel]])
    trim.tube(tint,[x-.33,1.23,.55],[x,1.23,.55],r,r,16)
  a.pair(trim)
  a.block(wine,0,-18.55,11.3,6.12,.5,6.89)
  a.block(ink,0,-6.24,15.82,7.66,3.8,.85)
  for(let i=0;i<3;i++)a.block(steel,0,-7.35+i*1.11,16.3,6.4,.47,.53)
  return a
}

function heel(){
  const a=new Kit()
  a.hull(red,[[-18.8,8.11,3.21,0,1.56],[-16.8,9.28,4.08,0,1.79],[-11.5,11.26,3.53,0,1.79],[-6.9,8,1.74,0,.84]],.34)
  a.line(wine,.122,[-3.52,-15.32,3.76],[0,-15.28,3.78],[3.52,-15.32,3.76])
  return a
}

function upperArm(){
  const a=new Kit()
  a.curve(steel,[[-29,10,12],[-8,11,12],[-1,15,15],[5,10,13]])
  a.hull(white,[[-16,12,14],[-12,16,17],[-4,17,17],[2,13,13]])
  a.block(ink,0,-21,0,8,11,13)
  a.block(steel,0,-21,-6,5,11,2)
  a.tube(black,[-8,-27,0],[8,-27,0],6.8)
  return a
}

function bracer(shieldArm:boolean){
  const a=new Kit()
  axle(a,8,0,0,6.45)
  a.hull(red,[[-13,14,17],[-7,21,23],[3,19,18],[6,15,16]])
  a.plate(ink,-10,2,[[-4,6],[4,6],[5,-6],[-5,-6]])
  a.hull(ink,[[-31,9,9],[-22,14,15],[-8,18,17]])
  a.hull(lemon,[[-23,14,15,0,0],[-16,19,19],[-9,20,22],[-6,19,20]],.34)
  a.plate(black,-10.43,1.3,[[-6,-12],[6,-11],[5,-20],[-5,-20]])
  a.hull(white,[[-32,10,11],[-26,15,17],[-21,13,19],[-15,8,12,0,-6]],.46)
  a.profile(lemon,8.69,2.7,[[-6,-8],[7,-9],[6,-18],[0,-24],[-4,-21]])
  a.caution(3,-9,-11.45,.59,wine)
  a.plate(ink,-10.95,1.3,[[-8,-6.8],[-4.7,-7.45],[-5,-9.66],[-8,-9.35]])
  a.block(gold,-6.42,-8.31,-11.65,1.65,.93,.47)
  a.line(gold,.17,[4.14,-6,-10.29],[4.05,-10.93,-11.14],[6.48,-16.46,-8.92])
  a.profile(ink,9.8,1.38,[[-3,-9],[2,-8],[3,-18],[-1,-19],[-3,-17]])
  a.profile(lemon,10.43,.68,[[-2.45,-9.32],[1.5,-8.91],[2.48,-17.7],[-.87,-18.2],[-2.66,-16.32]])
  a.profile(pearl,6.76,2,[[-6.14,-21.57],[3,-20.55],[6.33,-26],[2,-30.55],[-6,-30]])
  a.line(seam,.13,[7.81,-26,5],[7.81,-27.3,1.34],[7.81,-27.3,-5.3])
  a.tube(steel,[0,-28.1,0],[0,-31.51,0],5.55,4.6,16)
  a.block(black,0,-3.46,-11.25,6,2.18,.42)
  a.block(steel,0,-3.41,-11.51,4.9,.74,.34)
  a.hull(red,[[-23,10,5,0,10],[-10,16,9,0,10],[5,14,9,0,9],[12,8,6,0,8]])
  const bearing=shieldArm?-22:-17
  a.tube(ruby,[7.9,bearing,0],[10.57,bearing,0],5.78,5.52,20)
  a.tube(steel,[10.51,bearing,0],[11.12,bearing,0],4.96,4.73,20)
  const drive=new Kit()
  drive.tube(ruby,[0,0,0],[0,2,0],9.3,9.1,24)
  drive.tube(steel,[0,1.9,0],[0,3.7,0],8.8,8.33,24)
  drive.tube(black,[0,3.7,0],[0,5,0],8.32,8.11,24)
  drive.curve(white,[[4.3,16.4,16.4],[6,16,16],[8,13.97,13.97],[10,10.89,10.89],[12,7,7],[14,3.3,3.3]],1,24)
  drive.tube(steel,[0,13.8,0],[0,14.3,0],1.8,1.4,16)
  drive.tube(scarlet,[0,14.31,0],[0,14.49,0],.85,.82,16)
  for(let i=0;i<3;i++){
    const mark=new Kit()
    mark.line(seam,.14,[0,4.5,8.26],[0,6,8.11],[0,8,7.06],[0,10,5.53],[0,12,3.56],[0,14,1.69])
    mark.block(black,0,5.45,8.08,1.34,1.47,.5)
    drive.fit(mark,[0,0,0],[0,i*Math.PI*2/3,0])
  }
  a.fit(drive,[0,0,9.3],[Math.PI/2,0,0])
  return a
}

function hand(){
  const a=new Kit()
  a.tube(black,[0,2,0],[0,-9,0],4.9)
  a.hull(white,[[-10.27,3.36,8.75,4],[-8.64,4.09,11.63,4.2],[-3.81,4.24,11.76,4.2],[-1.65,3.14,8.65,3.87]],.31)
  a.profile(pearl,6.31,.64,[[-4,-3],[4,-3],[3,-8.88],[-3,-8.88]])
  a.profile(steel,6.76,.41,[[-3,-4.21],[3,-4.21],[2.29,-5.8],[-2.29,-5.8]])
  a.tube(ink,[0,-2,0],[0,.28,0],5.3,5.1,18)
  for(let i=0;i<4;i++){
    const z=i*2.68-4
    a.block(steel,1,-10,z,7,4,2.43)
    a.block(ink,1.76,-12,z,2.9,.53,2.06)
    a.block(steel,-2.91,-7.12,z,4.11,.66,2.22)
    a.block(ink,-3,-8.63,z,3.6,5.4,2.46)
    a.block(steel,-3.86,-5.23,z,2.92,3.1,2.27)
  }
  a.block(steel,-4,-4,-4,4,5,5)
  a.block(ink,-1,-5,-6,5,4,3)
  return a
}

function rifle(){
  const a=new Kit()
  // The grip crosses the palm. The long stock follows the outside of
  // the white cuff while the hinged red support passes under the fist.
  a.block(black,0,-5,-4,4.21,5.65,16.52)
  a.profile(ink,0,6.9,[[-8.6,-2.1],[-8.62,5.4],[-10.75,8.36],[-11.48,13.16],
    [-14.81,13.16],[-17.91,8.54],[-17.23,-4.43]])
  a.profile(steel,0,5.49,[[-8.15,1.26],[-6.91,4.58],[-8.56,11.65],[-11.6,12.88],[-12.33,7.1]])
  a.profile(steel,0,4.91,[[-8.27,-6.29],[-5.67,-8.12],[-5.41,-13.65],[-8.67,-15.24],
    [-8.2,-16.77],[-3.56,-14.38],[-3.61,-7.24],[-8.42,-3.02]])
  // A transverse hinge joins the lower receiver to the red brace.
  a.profile(ink,0,5.82,[[-13,-12],[-6.11,-11.84],[-1.15,-17.32],[-1.11,-21.62],[-7,-24.68],[-13.7,-20.73]])
  a.tube(steel,[-4.16,-20,-3.62],[4.16,-20,-3.62],2.42,2.42,16)
  for(const s of [-1,1]){
    a.profile(ink,3.22*s,1.31,[[-13.65,-41],[-8,-42],[-9,-63],[-12.31,-71],[-13.8,-69.3]])
    a.profile(steel,3.87*s,.74,[[-13.32,-42],[-9.21,-45],[-9.77,-62.45],[-12.56,-67.31]])
    a.profile(black,4.11*s,.37,[[-16.21,-20],[-15.21,-20],[-14.72,-27.61],[-11.95,-30.81],[-11.95,-36.53],[-12.92,-36.53],[-12.92,-31.09],[-15.72,-28.11]])
    a.block(alloy,4.28*s,-23.23,-12.08,.33,2.42,.84)
    a.tube(ink,[s*4.23,-18,-14],[s*4.72,-18,-14],1.32,1.16,14)
    a.tube(alloy,[s*4.72,-18,-14],[s*4.88,-18,-14],.79,.75,12)
  }
  a.profile(ink,0,6,[[-7,10],[-17,15],[-19,-10],[-17,-34],[-14,-48],[-7,-51],[-5,-38],[-7,-16]])
  a.profile(steel,0,8,[[-8,6],[-17,12],[-18,-27],[-14,-41],[-7,-36],[-5,-15]])
  a.profile(steel,0,6,[[-7,-26],[-14,-40],[-14,-73],[-10,-74],[-6,-67]])
  a.profile(black,0,5,[[-18,9],[-20,10],[-20,-34],[-17,-36]])
  a.tube(steel,[0,-67,-12],[0,-82,-12],2.79)
  a.tube(black,[0,-82.1,-12],[0,-82.31,-12],2.02)
  a.tube(0xff235f,[0,-82.31,-12],[0,-82.36,-12],1.26)
  // The braced cannon has a separate heat shroud and four vent fins.
  // Stop behind the muzzle and leave the underside free for the stock.
  a.hull(wine,[[-77,7,5,0,-12],[-67,11,13,0,-13],[-48,13,19,0,-13],[-33,10,14,0,-14]])
  for(const s of [-1,1]){
    a.profile(red,5.87*s,2.6,[[-20,-34],[-10,-41],[-6,-52],[-12,-76],[-18,-66],[-22,-49]])
    a.profile(white,7.28*s,.71,[[-20,-41],[-16,-47],[-14,-68],[-19,-59]])
    a.profile(gold,7.57*s,.56,[[-17,-46],[-12,-51],[-12.54,-66],[-15,-61]])
    a.profile(ink,7.19*s,.64,[[-12,-44],[-8,-50],[-11,-62],[-12,-55]])
  }
  for(let j=0;j<4;j++){
    const y=-39-j*6
    a.profile(ink,0,7.43,[[-18,y+1],[-26+j*.92,y-6],[-27+j*.92,y-9],[-17,y-4]])
    a.profile(scarlet,0,7.82,[[-21,y-2.46],[-26+j*.92,y-6],[-27+j*.92,y-8.31],[-21,y-4.29]])
  }
  a.block(ink,0,-29,-2,4,19,2)
  a.block(steel,0,-39,-5,4,3,10)
  for(const side of [-1,1]){
    a.profile(ink,side*4.21,.81,[[-8.01,5.1],[-13.04,9.44],[-16.98,8.19],
      [-17.36,-4.57],[-15.13,-4.21],[-14.62,2.06],[-11.76,5.21]])
    a.profile(alloy,side*4.32,.47,[[-11.23,2.5],[-13.19,3.61],[-12.79,-4.45],[-10.96,-5.21]])
    a.profile(ink,side*4.16,.66,[[-7.17,-14.77],[-1.36,-18.51],[-1.6,-21.76],[-6.79,-24.09],[-11.53,-20.21]])
    a.tube(black,[side*4.24,-20,-3.62],[side*4.77,-20,-3.62],1.79,1.69,12)
  }
  for(let i=0;i<4;i++){
    a.block(steel,0,-47-i*5,-8,5.2,3.65,2.1)
    a.block(ink,0,-47-i*5,-6.93,4.1,2.6,.3)
  }
  a.tube(ink,[0,-75,-12],[0,-77,-12],3.01)
  a.tube(black,[0,-80,-12],[0,-80.48,-12],2.89)
  a.tube(steel,[0,-80.48,-12],[0,-81.71,-12],2.99)
  a.block(ink,0,-18,-19,5,3,4)
  a.block(jade,0,-19.61,-19.4,3.2,.34,1.7)
  for(const s of [-1,1]){
    for(const [x,r,c] of [[4.52,7.65,black],[5,7,steel],[5.6,5.9,ink],[6.1,4.6,0x36334a],[6.35,3.36,steel]])
      a.tube(c,[s*(x-1),-12,-12],[s*x,-12,-12],r,r,24)
    a.profile(ink,s*6.48,.57,[[-13.57,-5.6],[-11.04,-4.7],[-11.02,-10.46],
      [-9.63,-11.68],[-9.52,-19.13],[-12.45,-18.26],[-12.41,-13.21],[-13.63,-12.32]])
    a.tube(black,[s*6.56,-12,-12],[s*6.81,-12,-12],1.26,1.22,8)
    a.line(alloy,.15,[s*4.11,-19,-15],[s*4.11,-29,-15],[s*4.11,-32,-11])
    for(let i=0;i<3;i++)a.block(black,4*s,-2+i*2,-12,.6,1,6)
  }
  return a
}

// Underarm link, from the rear cuff lug to the receiver hinge. The
// open bend follows the underside of the white gauntlet and fingers.
function rifleBrace(){
  const a=new Kit()
  a.tube(steel,[-4.74,0,0],[4.74,0,0],3.65,3.65,18)
  a.profile(ruby,0,7.49,[[-2,2.3],[2.38,1.94],[7.23,-13.06],[13.74,-24.06],[14.92,-32.18],
    [4.61,-41.65],[0,-43],[-1.23,-40.44],[8.5,-30.15],[7.23,-24.11],[2,-14.6],[-2.6,-6.11]])
  a.profile(red,0,8.22,[[1.18,-1.25],[4.23,-3.1],[8.36,-13.43],[14.3,-23.71],[15.21,-31.84],
    [4.7,-41.71],[.68,-41.35],[9.8,-31],[8.33,-23.97],[3.84,-14.8]])
  a.tube(ink,[-4.37,-42,0],[4.37,-42,0],2.4,2.4,16)
  for(const sign of [-1,1]){
    a.profile(scarlet,sign*4.04,.57,[[8.92,-17.16],[13.85,-24.18],[14.65,-31.48],[10.88,-34.92],[10.28,-30.54]])
    a.line(wine,.12,[sign*4.35,-23.91,11.49],[sign*4.35,-29.78,12.81],[sign*4.35,-32.31,11.79])
    a.tube(steel,[sign*4.35,-42,0],[sign*4.57,-42,0],1.59,1.47,12)
  }
  return a
}

// Distance down the shell to the forearm bearing, behind the broad
// white panel. Register the shell and its four launch rails to this axis.
const shieldSeat=34
function shield(){
  const a=new Kit(),h=new Kit()
  a.hull(ruby,[[-101.7,5.17,1.8],[-99.2,7.3,2.91],[-66,14,4.24],[-47,19.5,5.15],
    [-28,21.4,6.6],[-17,18.4,6.35],[-3,13,5.4],[-1.2,9.6,4.6]],.4)
  // The recessed red channel runs between two raised knife edges and
  // returns over the nose. All three layers merge into the same bevel.
  const tip:[number,number,number]=[-56,-110,-1.15]
  a.plate(red,-2.42,2.27,[[-3.43,-101.3],[3.43,-101.3],[9.69,-48],[6.64,-39],[-6.64,-39],[-9.69,-48]],.1,0,0,false,tip)
  a.plate(wine,-3.62,.58,[[-2.02,-98.72],[2.02,-98.72],[7.48,-47],[-7.48,-47]],.13,0,0,false,tip)
  a.plate(red,-3.89,.62,[[-1.46,-97.67],[1.46,-97.67],[6.71,-50],[-6.71,-50]],.12,0,0,false,tip)
  h.plate(red,-4.21,3.91,[[2,-99.04],[3.51,-99.93],[9.84,-52.03],[10.73,-44.62],[7.7,-43.78]],.13,0,0,false,tip)
  h.plate(scarlet,-6.32,.46,[[2.85,-96],[3.61,-96.46],[9.82,-49.06],[8.51,-49.48]],.14,0,0,false,tip)
  h.plate(red,-3.31,4.53,[[4.63,1.18],[8.33,1.18],[10.57,-18.36],[15.6,-27.11],
    [15.36,-42.31],[10.31,-50.6],[7.13,-46.86],[6.57,-17.52]])
  h.plate(wine,-5.61,.43,[[8,-16.27],[10.63,-19.09],[15.96,-26.64],[15.61,-42],
    [10.17,-51.17],[7.1,-48.63],[7.95,-31]])
  h.plate(scarlet,-6.37,1.61,[[8.03,-17.48],[10.21,-19.6],[15.49,-26.92],[15.16,-41.8],
    [10.28,-50.28],[7.71,-48.28],[8.52,-31.7]])
  h.plate(red,-7.07,.97,[[8.62,-21.13],[14.22,-27.84],[13.77,-40.69],[10.59,-46.68],[8.1,-43.06]])
  h.line(wine,.128,[9.52,-23.36,-7.62],[12.81,-28.15,-7.62],[12.53,-39.74,-7.62],[10.27,-43.97,-7.62])
  h.line(wine,.142,[7.98,-1.75,-5.6],[7.19,-9.65,-5.6],[6.59,-16,-5.6])
  h.plate(ruby,-5.75,1.48,[[6.18,-10.76],[9.59,-10.76],[10.43,-17.7],[7.22,-21.51]])
  // Paired guide tracks on the underside flank the dark launch slots.
  h.plate(ink,3.16,2.33,[[3.25,-12],[10.69,-16],[11.2,-42],[6.38,-58],[2,-60]])
  h.plate(red,4.27,2.4,[[10.39,-20],[13.21,-27],[12.19,-42],[8.18,-49],[9.57,-36]])
  h.plate(steel,3.72,1.51,[[1.51,-33],[2.82,-33],[3.61,-61],[2.41,-61]])
  h.line(ruby,.31,[4.7,-57,2.49],[3.16,-79,1.92],[1.78,-95,1.52])
  h.line(wine,.17,[3.62,-97,-1.67],[5.81,-80,-2.17],[8.67,-58,-2.58])
  // White central shell flares around the socket before narrowing again.
  h.wrap(1,[white,pearl,white],[
    [[0,-15.6,-7.76],[4.21,-15.6,-7.73],[4.84,-15.6,-6.97],[5.13,-15.6,-4.11]],
    [[0,-24.2,-8.49],[6.52,-24.2,-8.11],[9.31,-24.2,-6.84],[9.64,-24.2,-4.26]],
    [[0,-35.48,-8.62],[6.53,-35.48,-8.21],[9.08,-35.48,-6.78],[9.4,-35.48,-4.37]],
    [[0,-43.08,-8.28],[4.16,-43.08,-7.86],[5.61,-43.08,-6.52],[5.88,-43.08,-4.55]]
  ])
  a.pair(h)
  a.plate(wine,-5.48,2.03,[[-4,-3],[4,-3],[4.5,-13],[10.02,-23.3],[9.93,-36],[6.22,-44.2],
    [4.3,-68],[1.86,-75.1],[-1.86,-75.1],[-4.3,-68],[-6.22,-44.2],[-9.93,-36],[-10.02,-23.3],[-4.5,-13]])
  a.hull(pearl,[[-74.33,3.54,1.3,0,-6.67],[-69.74,7.28,2.62,0,-6.6],
    [-47.33,10.57,3.28,0,-6.41],[-43.21,11.06,3.74,0,-6.16]],.4)
  a.plate(white,-7.49,1.43,[[-1.57,-73.79],[1.57,-73.79],[2.97,-68.81],[4.17,-47.34],[3.64,-43.74],
    [-3.64,-43.74],[-4.17,-47.34],[-2.97,-68.81]])
  a.plate(seam,-8.07,.5,[[-4,-12],[4,-12],[4,-22.12],[-4,-22.12]])
  a.plate(white,-7.68,2.21,[[-3.24,-2.5],[3.24,-2.5],[3.24,-21.54],[-3.24,-21.54]])
  a.line(seam,.131,[-8.92,-35.33,-6.97],[-6.5,-35.32,-8.32],[0,-35.35,-8.71],[6.5,-35.32,-8.32],[8.92,-35.33,-6.97])
  a.line(seam,.14,[-4.02,-47.34,-8.19],[-2.35,-47.35,-8.26],[2.35,-47.35,-8.26],[4.02,-47.34,-8.19])
  a.caution(-1.55,-29.62,-8.63,.88)
  const assembly=new Kit()
  assembly.fit(a,[0,shieldSeat,0])
  assembly.block(ink,0,0,4,10.5,12,3)
  assembly.tube(steel,[0,0,5],[0,0,8.95],5.36,4.27,20)
  assembly.tube(ruby,[0,0,7.2],[0,0,8.12],4.96,4.96,20)
  assembly.tube(black,[0,0,8.95],[0,0,10.6],4.26,4,20)
  return assembly
}

function socket(){
  const a=new Kit()
  axle(a,6,0,0,5.11)
  a.hull(red,[[-6,12,11],[2,14,14],[16,13,12],[21,9,9]])
  a.block(wine,0,14,6.5,9,9,3)
  a.block(ink,0,16,7,6,6,3)
  a.hull(white,[[15,6,7],[25,6,7],[42,4,6],[47,3,5],[48,1,2]])
  a.block(seam,0,27,0,6,.38,7)
  for(let i=0;i<3;i++)a.block(steel,0,13+i*1.97,8.72,5.14,.65,.58)
  a.hull(pearl,[[27.2,5.32,6.5],[29,5.85,6.85],[31,5.63,6.59]],.32)
  a.hull(alloy,[[43.69,3.7,5.97],[44.12,3.58,5.91]])
  a.tube(ink,[0,46.8,0],[0,48.22,0],1.43,1.22,16)
  return a
}

function small(){
  const a=new Kit()
  a.hull(ink,[[-31,3,2],[-8,5,4],[1,5,4]])
  for(const s of [-1,1])a.hull(red,[[-32,3,.85,0,1.24*s],[-13,6,3,0,2*s],[-7,7,4,0,2*s],[1,5,3,0,2*s]])
  a.block(ruby,0,-10,0,6.1,.45,7.7)
  return a
}

function saber(){
  const a=new Kit()
  a.tube(white,[0,-6,6],[0,-6,-14],1.55)
  a.tube(steel,[0,-6,-11],[0,-6,-14],2.2)
  a.tube(0xff82bf,[0,-6,-14],[0,-6,-101],2.4,.2,14)
  return a
}

function mirror(parent:Group,name:string,s:number){
  const joint=new Group()
  joint.scale.x=s
  joint.name=name+s
  parent.add(joint)
  return joint
}

export function buildRebornsHull(map:Texture|null){
  const frame=new Group()
  frame.name='mech'
  const {belt,hip,thighLength,shinLength}=tallFrame
  const body=cuirass('vesper').mount(frame,'chest',0,belt)
  // This pivot carries both hips and the skirt. Preserve the common
  // flight rig's coordinates, including its crouch and deck offsets.
  const pivot=new Group(),lower=new Group()
  pivot.name='hipSway'
  pivot.position.y=hip
  lower.position.y=-hip
  frame.add(pivot)
  pivot.add(lower)
  const beltPlate=waist().mount(lower,'waist',0,belt)
  cockpit('vesper').mount(body,'head',0,45,-2)
  sternSight().mount(body,'monoEye',0,38,14).rotation.y=Math.PI
  const engines=new Kit()
  for(const s of [-1,1])engines.tube(ink,[s*7,0,0],[s*7,-5,0],4.5,5)
  engines.mount(body,'engines',0,10,12)
  for(const s of [1,-1]){
    const side=mirror(body,'side',s)
    guardPlate('vesper').mount(side,'shoulder',21.85,35)
    const arm=upperArm().mount(side,'arm',32.3,34)
    const elbow=bracer(s<0).mount(arm,'elbow',0,-28)
    const fist=hand().mount(elbow,'hand',0,-31)
    if(s>0){
      rifle().mount(fist,'buster')
      rifleBrace().mount(elbow,'rifleBrace',0,-15,10.4)
    }else {
      const guard=shield().mount(elbow,'shield',19.8,-22,0)
      guard.rotation.y=-Math.PI/2
      guard.scale.y=1.11
      saber().mount(fist,'gnSaber')
      // Outer pair straddles the hub, inner pair docks below it.
      for(let i=0;i<4;i++)small().mount(guard,'shieldFang'+i,(i%2?1:-1)*(i<2?9.2:3.5),
        shieldSeat-(i<2?15:42),i<2?5.55:5.26)
    }
    const rack=socket().mount(side,'rack',18,35,18)
    foil('vesper','upper').mount(rack,'topFang',0,.78,7.5)
    foil('vesper','panel').mount(side,'bottomFang',18.1,23.6,19.4)
    const skirt=mirror(beltPlate,'skirt',s)
    for(let i=0;i<2;i++)small().mount(skirt,'hipFang'+i,4+12*i,-5,19)
    const root=mirror(lower,'hip',s)
    apron().mount(root,'apron',0,hip+8)
    const leg=thigh().mount(root,'thigh',11,hip)
    const knee=shin().mount(leg,'knee',0,-thighLength)
    const foot=boot().mount(knee,'boot',0,-shinLength)
    heel().mount(foot,'heel',0,0,13.5)
  }
  finishFrame(frame,'vesper')
  return packMech(frame,new MeshStandardMaterial({map,transparent:true,vertexColors:true,metalness:.22,roughness:.52}),{head:[.823,.856,.812]})
}
