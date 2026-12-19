import { yoke, drive, binder, boat, jets, swordIII, gnBlade, gnHinge } from './raiserFlight'
import { Group, MeshStandardMaterial, type Texture } from 'three'
import { packMech } from './mechBody'
import { tallFrame } from './mechStance'
import { raiserHead } from './raiserHead'
import { Kit, white, pearl, mist, seam, royal, blue, indigo, azur, ruby, red, gold, sun, black, gap, ink, steel, alloy, jade, axle, strut } from './raiserKit'

// Keep the belt pivot at the standard deck height. The extra distance to
// the shoulder line belongs to the abdomen, clear of both hip sockets.
const midriff=6
function breast(){
  const a=new Kit()
  a.hull(ink,[[-midriff,22,17],[.2,24,18],[6,26,20],[16,35,26],[22,42,25],[31,44,25],[37,37,24]],.36)
  a.curve(steel,[[32,29,25],[35,26,23],[38,21,21],[39,17,17]],.74)
  a.curve(black,[[37,16,15],[39,13,13],[43,12,12],[46,14,14]],.84)
  for(let i=0;i<3;i++)a.tube(i===1?jade:ink,[0,40+i,0],[0,40.77+i,0],6.56)
  a.hull(gold,[[31,25,13,0,6],[37.5,26,16,0,6],[40,21,14,0,6]],.28)
  a.hull(indigo,[[-4,7,9,0,-7],[2,10,12,0,-7],[12,14.5,16,0,-9],[22,18,18,0,-10],[31,21,16,0,-9]],.27)
  a.foldedPanel([[29,-9,9,-14,-14,-6],[23,-8.1,8.1,-15,-15,-7.4],[17,-6.7,6.7,-13,-13,-7.45],
    [2,-4.92,4.92,-11,-11,-4.62],[-2,-4.2,4.2,-10.5,-10.5,-3.8],[-3.3,-3.56,3.56,-10,-10,-3.23]],
    [[0,.29,indigo],[.16,.83,blue],[.5,1,royal],[.84,.83,indigo],[1,.29,indigo]],indigo)
  // A high, open neck guard folds into the long narrow white chest plate.
  a.foldedPanel([[35,-10.1,10.1,-13,-13,-4.2],[31,-8.95,8.95,-14.4,-14.4,-5],
    [27,-5.7,5.7,-17,-17,-4.2],[21,-3.42,3.42,-20.51,-20.51,-2.5],[20.19,-3.11,3.11,-20.5,-20.5,-2.5]],
    [[0,.46,mist],[.13,.85,pearl],[.5,1,white],[.87,.85,pearl],[1,.46,pearl]],pearl)
  a.plate(blue,-19.64,.28,[[-1.1,31.34],[1.1,31.34],[.58,30.08],[-.58,30.08]])
  const h=new Kit()
  h.plate(steel,-10.38,5,[[5,24],[19.1,24],[17.8,15.2],[12,10.6],[7,10]],.12,.13)
  h.plate(ink,-12.97,.52,[[13.6,18],[14.67,18.8],[14.1,15.21],[10,12.18],[8,12.18],[8,12.82],[10,12.82],[13.48,15.55]],.1,.13)
  h.hull(red,[[-midriff,10.8,19.9,10,0],[-4.3,12.6,22.1,10.52,0],
    [.4,13.6,24.4,10.76,0],[8.4,11.7,23.2,10.66,0],[14.8,8,14,11.1,1]],.32)
  h.hull(ruby,[[-6.6,10.32,18.28,9.76,0],[-5.77,11.08,20.17,10,0]],.36)
  h.plate(red,-11.56,1.7,[[4.7,-3.7],[6.3,9.74],[11.84,10.22],[13.44,4.08],[12.5,-1.98],[9.79,-4.53]],.1,0,-.035)
  h.line(ruby,.12,[5.3,-2.91,-12.28],[9.45,.84,-12.51],[12.48,6.2,-12.71])
  h.hull(blue,[[18,7.5,16,19,1],[24,10,25,19,1],[33,11,27,18,1],[37,8,22,17,1]],.26)
  h.tube(steel,[18,31,0],[30,31,0],6.8)
  for(let i=0;i<4;i++)h.tube(black,[22+1.5*i,31,0],[23+1.5*i,31,0],7.13)
  h.hull(royal,[[17,5,10,21.7,-1],[20,11.9,17,17.92,-6],[25,17.4,22,15.85,-6.04],
    [30.5,16.4,21.35,15.77,-5],[35,14,16,16.55,-3],[37.66,8,9,18,-2]],.23)
  // A raked, recessed intake below each clavicle.
  const vent=new Kit()
  vent.plate(blue,0,4.7,[[-8.51,1],[-6.25,4],[6.78,4.43],[8.16,-1.88],[5.53,-3.68],[-6.23,-3.42]])
  vent.plate(indigo,-2.41,1.1,[[-6.44,1.36],[5.92,1.92],[6.31,-1.85],[-5.96,-1.85]])
  vent.plate(gap,-3,.26,[[-5.78,1.03],[5.46,1.42],[5.8,-1.52],[-5.67,-1.52]])
  vent.plate(gold,-3.41,.82,[[-5.41,.49],[5.16,.82],[5.33,-.76],[-5.17,-1]])
  vent.plate(sun,-3.85,.09,[[-5.24,.42],[5.03,.76],[4.99,.38],[-5.18,.17]])
  vent.plate(azur,-2.4,.14,[[-5.88,3.99],[5.84,4.23],[5.29,3.79],[-6.49,3.37]])
  vent.caution(3,-2.45,-2.46,.54,pearl)
  h.fit(vent,[15.2,25.3,-15.56],[-.14,-.14,.23])
  h.profile(gold,10.2,2.7,[[-13,32],[-12,37],[-5,40],[8,40],[9,38],[.5,34]])
  h.hull(white,[[29,1.2,6,8.64,-13.21],[33,2.1,7,9.39,-13.51],[36,1.65,5,10.5,-13.7],[46.9,.48,.84,12.97,-12.81]],.4)
  h.hull(white,[[33,5,7,7.29,-13.63],[36.8,4.43,5.57,7.53,-13.65],[37.7,3,4.67,7.83,-13.61]])
  h.hose(steel,[[14.8,5,6],[19.1,12,5],[21.89,19,2]],1.2,1.62,true)
  a.pair(h)
  a.line(seam,.064,[-3.86,25.29,-21.16],[0,25.29,-21.81],[3.86,25.29,-21.16])
  a.line(indigo,.121,[-4.31,17,-20.03],[0,17,-20.46],[4.31,17,-20.03])
  a.recess(0,38,-6,15)
  const chest=new Kit()
  chest.fit(a,[0,midriff,0])
  return chest
}

function pelvis(){
  const a=new Kit()
  a.curve(ink,[[-20,19,16],[-13,31,21],[-4,29,20],[2,23,19],[6,21,17]],.5)
  a.curve(steel,[[-4,26,21],[-3,28,22],[-1,28,22],[.3,26,21]],.68)
  a.tube(black,[-20,-9,0],[20,-9,0],6.2)
  a.hull(white,[[-29,5,6.8,0,-12],[-25.2,10.5,9,0,-12.6],[-18,14.8,12,0,-11.8],
    [-11,16.7,13,0,-11.1],[-4,13.5,8,0,-10]],.38)
  a.foldedPanel([[-16.8,-6.5,6.5,-15.7,-15.7,-3.6],[-20,-6,6,-16.4,-16.4,-3.1],
    [-25,-4.6,4.6,-15,-15,-2.7],[-29.4,-1.4,1.4,-14,-14,-1.6]],
    [[0,.04,mist],[.21,.75,pearl],[.5,1,white],[.79,.75,pearl],[1,.04,mist]],mist)
  a.hull(red,[[-17.6,6.1,4.6,0,-16.54],[-9.1,12.45,7,0,-15.65],[-4.6,10.3,5.27,0,-14.77]],.31)
  a.caution(-1.53,-9.5,-19.23,.87,white)
  a.caution(-1.3,-20.2,-19.75,.72,alloy)
  const h=new Kit()
  h.plate(pearl,-14.37,8,[[2,-24],[5.42,-7.44],[10,-5],[19,-2],[22,-5],[20.7,-11],[11.4,-15.35],[6.1,-25]],.16,.36)
  h.plate(white,-18.19,.89,[[5.4,-23.2],[6.55,-8.3],[18.21,-3],[19.84,-9.85],[10.37,-14.55]],.09,.36)
  h.line(mist,.107,[15.8,-4.8,-18.71],[17,-9.3,-18.72],[17.92,-10.36,-18.72])
  h.caution(9.74,-9.25,-18.71,.79,seam,.39)
  h.hull(pearl,[[-29,3.81,9,28.01,1],[-22,7.5,16,25.41,1],[-7,7.62,19,21.62,0],[-3,5.35,15,19.88,0]],.32)
  h.plate(white,-7.2,4.1,[[17.8,-4],[21.5,-3.2],[26.28,-10.6],[29.2,-27.76],[24.9,-24.4],[20.1,-9.1]])
  for(const y of [-10,-13.54])h.plate(ink,-9.31,.42,[[21.73,y],[24.85,y+.9],[25.11,y-.81],[22.17,y-1.65]])
  h.plate(white,10.9,6.7,[[2,-3],[15,-3],[21,-12],[18,-27],[8,-25],[2,-14]])
  h.profile(indigo,16,4,[[10,-4],[18,-7],[20,-32],[17,-34],[12,-22]])
  h.tube(steel,[15,-4,13],[15,-20,23],2.59)
  h.tube(white,[15,-16,20.5],[15,-36,33],1.98,1.23)
  a.pair(h)
  return a
}

function thigh(){
  const a=new Kit()
  a.curve(ink,[[-56.1,12,12,0,-1],[-49,14,15],[-33,16,17],[-17,16,17],[0,14,15]],.68)
  axle(a,7,-3,0,7)
  a.hull(steel,[[-49,12.9,17],[-39,14.4,23],[-27,14,20]],.46)
  a.curve(pearl,[[-46,12.7,17,0,1],[-41,17.4,19.55,0,1],[-32,18.51,23.3,0,.5],[-25,18.7,23.81],
    [-16,18.5,23.96],[-8,16.1,21.73],[-5,14.7,18.4]],.59,20)
  // Split distal shell around the knee slide.
  a.fairing(white,[[-32,10,0,-12.28,2.63],[-26.1,16.1,0,-13.33,4.1],[-22.6,18.9,0,-13.9,5.43],
    [-18,18.2,0,-13.62,5],[-10,16.6,0,-12.69,3.5],[-6,13.43,0,-11,2.19]])
  a.hull(black,[[-53,6,6,0,-9],[-35,6.12,6.9,0,-9.4],[-28,5.87,5.38,0,-9.68]],.16)
  a.plate(steel,-12.44,1.19,[[-2.37,-30.5],[2.37,-30.5],[2.4,-45],[1,-50],[-1,-50],[-2.4,-45]])
  a.block(alloy,0,-39.2,-13.08,3.63,15,.33)
  for(const s of [-1,1]){
    const side=new Kit()
    side.foldedPanel([[-23,3.26,9.16,-10,-5.6,-2.24],[-30,2.72,9.62,-10,-5.49,-2.78],
      [-42,3.09,8.98,-9.71,-4.5,-2.5],[-48,4.1,7.81,-8.65,-4.56,-2.1],[-50.8,6.6,7.2,-7,-5,-1]],
      [[0,.44,mist],[.13,.95,white],[.59,1,pearl],[1,.22,pearl]],mist)
    side.profile(white,8.2,2.26,[[-8,-13],[1,-10],[7,-18],[8,-32],[4,-43],[1,-48],[-6,-45],[-9,-31]])
    side.profile(seam,9.36,.18,[[1,-14],[2,-15],[2,-25],[4,-27],[4,-37],[3.68,-37],[3.68,-27.1],[1.68,-25],[1.68,-15]])
    a.fit(side,[0,0,0],[0,0,0],s)
  }
  a.plate(ink,-12.94,.24,[[-4.2,-8.4],[4.2,-8.4],[3.91,-11.93],[-3.91,-11.93]])
  for(let i=-1;i<=1;i++)a.block(mist,2.56*i,-10.13,-13.17,1.94,2.28,.4)
  a.caution(-2.3,-13.1,-13.55,1.19)
  a.plate(steel,11.72,.54,[[-5,-20],[5,-20],[4,-28],[-4,-28]])
  for(let i=0;i<3;i++)a.block(ink,0,-22-i*1.94,12.04,7.4,1.01,.59)
  for(const s of [-1,1]){
    a.line(seam,.089,[s*4.2,-19.12,-13.12],[s*6.1,-20.74,-12.39],[s*6.66,-24,-12.11])
    a.block(indigo,s*3.26,-24.32,-13.47,.57,.75,.24)
  }
  a.recess(0,-4,-6,13,.56)
  return a
}

function shin(){
  const a=new Kit()
  axle(a,9,-2,0,10.8)
  a.curve(ink,[[-70,10,11],[-54,11.51,14],[-31,16.7,19,0,2],[-11,19.9,23],[1,18,18]],.77)
  a.curve(pearl,[[-64,10.4,11],[-56,11.51,13.2,0,1],[-48,13.1,16.82,0,2.5],[-39,16.8,23.73,0,3.1],
    [-30.5,20.17,28.55,0,3.91],[-23,22.24,30.41,0,3.17],[-17,22.9,29.37,0,2.38],[-8,21.46,24.83,0,2],[-3,17.5,16]],.72,24)
  a.curve(white,[[-42,10.5,13,0,6.7],[-35,15.17,15.36,0,9],[-28,18,19,0,9.18],[-21,19,20,0,9],[-13,17.5,15,0,10],[-9,12.7,10,0,10]],.67)
  a.profile(white,9.06,3.76,[[-9,9],[-1,7],[9,-2],[13,-21],[9,-30],[6,-31],[-4,-28],[-10,-18],[-12,2]])
  a.profile(pearl,-9.2,2,[[-11,6],[-5,9],[7,-3],[10,-19],[6,-27],[-4,-28],[-10,-18]])
  a.condenser(12.49,-10.7,.4,10.74)
  a.tube(black,[-9.9,-10,0],[-11.93,-10,0],10.3,9.94,28)
  a.tube(mist,[-11.92,-10,0],[-12.82,-10,0],8.15,7.91,32)
  a.tube(pearl,[-12.75,-10,0],[-13.17,-10,0],7.83,7.5,32)
  a.profile(mist,-13.24,.15,[[-2.96,-15.21],[-1.96,-15.86],[3.81,-10.51],[4.2,-7.83],[3,-8.1],[2.76,-10.21]])
  a.profile(steel,-13.24,.17,[[-1.11,-16.95],[1,-16.95],[2.16,-13.33],[0,-13.9]])
  a.fairing(white,[[-34.6,6,0,-11.51,2],[-27,12.36,0,-14.38,4],[-15,17.41,0,-16.86,5.23],
    [-6,19,0,-17.5,6.32],[3,16.6,0,-16.5,5.46],[8.3,14.9,0,-15,4.21],[11,11,0,-13,2.72]])
  a.plate(black,-18.97,1.54,[[-3.3,-14.07],[3.3,-14.07],[2.82,-25.7],[1.96,-28.14],[-1.96,-28.14],[-2.82,-25.7]],.08,0,-.17)
  a.plate(steel,-19.74,.44,[[-2.54,-14.83],[2.54,-14.83],[2.43,-25.44],[-2.43,-25.44]],.09,0,-.17)
  a.caution(-2.65,-8.8,-17.64,1.46)
  a.caution(-1.66,-10.64,-17.5,.77)
  a.fairing(white,[[-68,15.6,0,-12.37,4.59],[-62,14.87,0,-11.6,4.04],[-53,11.98,0,-9.98,3.93],
    [-45,11.59,0,-9.8,3.27],[-39,13,0,-10.61,3.3],[-29,16,0,-13.72,4.56],[-23,18.82,0,-14.19,4.81]])
  a.plate(ink,-9.98,.63,[[-2.4,-43.72],[2.4,-43.72],[1.86,-49],[-1.86,-49]])
  a.caution(-1.52,-52.51,-10.1,.78)
  for(const s of [-1,1]){
    const panel=new Kit()
    panel.profile(ink,9.2,1.31,[[-5,-18],[2,-19],[7,-25],[1.07,-41],[-.69,-55],[-3.97,-57],[-3.73,-40],[-1.96,-29]],0,.047)
    panel.profile(white,8.36,2.77,[[3,-23],[8,-24],[13,-21],[16,-24],[7,-39],[3.2,-43],[.06,-54],[-.93,-53],[-.18,-38],[4.63,-29]],0,.044)
    panel.profile(pearl,7.7,1.76,[[-11,-33],[-5,-27],[-3.82,-39],[-4.47,-50],[-1.3,-61],[3,-59],[6,-65],[1,-72],[-6,-70],[-11,-66],[-7.9,-50]],0,.022)
    panel.line(seam,.12,[8.3,-35,10],[6.1,-36.85,14.3],[3.8,-38.8,14.44])
    strut(panel,[3,-39,8.07],[3,-66,4.72],1.57)
    a.fit(panel,[0,0,0],[0,0,0],s)
  }
  a.plate(ink,18.77,1.1,[[-4,-22],[4,-22],[3.4,-30],[-3.4,-30]])
  for(let i=0;i<3;i++)a.block(steel,0,-23.8-i*2,19.47,6.35,.86,.47)
  for(let i=0;i<4;i++){
    const y=-17-i*2.19
    a.block(ink,0,y,-20.08-.17*y,4.77,.41,.34)
  }
  a.recess(0,6,0,15)
  return a
}

// Loft along the length of the pointed toe. The arch stays clear between
// the red heel block and the forefoot even when viewed from below.
function boot(){
  const a=new Kit()
  axle(a,5.4,-1,0,6.6)
  a.hull(ink,[[-16.9,13,26,0,-4],[-10,12,26,0,-4],[-2,9,14]],.33)
  const toe=new Kit()
  toe.hull(red,[[-30.9,10.56,1.74,0,17.86],[-29.78,13.22,5.4,0,16.1],[-23.3,16.48,8.7,0,14.45],
    [-12,19.39,12.76,0,12.42],[-7.5,18.6,13,0,12.3],[-5.47,17.03,11.5,0,12.84]],.28)
  toe.hull(white,[[-24.6,7.71,1.67,0,10.46],[-21.8,10.38,4,0,9.4],[-10,13.53,8,0,6.4],[-6.8,10.38,9.1,0,5.6]],.34)
  toe.hull(black,[[-25,3.1,2,0,10.03],[-18,4.1,4.4,0,7.36],[-9,4.3,7,0,5.12],[-5.9,3.3,5,0,4.1]])
  toe.hull(steel,[[-20,1.52,1.5,0,5.97],[-9,2.13,2.3,0,2.27],[-6.1,1.77,1.6,0,2.7]])
  toe.plate(ruby,18.82,.16,[[-5,-29],[5,-29],[8,-14],[6,-7],[-6,-7],[-8,-14]])
  for(const y of [-27,-20,-13]){
    const w=5+(y+27)*.1
    toe.plate(red,19,.48,[[-w,y],[0,y+1.45],[w,y],[w,y+5],[0,y+6.48],[-w,y+5]])
  }
  a.fit(toe,[0,0,0],[Math.PI/2,0,0])
  a.hull(ruby,[[-18.79,13.94,13.46,0,7.71],[-17,15.8,13.87,0,7.44],[-8.5,15.82,13.27,0,7.03],[-4.48,12,10.19,0,6.9]],.23)
  a.plate(red,13.94,1.08,[[-6,-15.7],[-6.03,-9.61],[-3,-6.99],[3,-6.99],[6.03,-9.61],[6,-15.7]])
  a.block(black,0,-10.87,14.55,7.23,3.63,.51)
  a.block(steel,0,-10.82,14.94,5.62,1.46,.41)
  a.block(red,0,-18.96,7.38,10.29,.56,9.23)
  return a
}

function arm(){
  const a=new Kit()
  axle(a,7,-1,0,7.47)
  a.curve(black,[[-29,10,10],[-19,11.9,12],[-7,13.44,15.43],[-2,14,15]],.77)
  a.curve(white,[[-22,12,12.47],[-19.6,15.46,14.73],[-12,16.7,17],[-8,16,17.3],[-4,11,13]],.63)
  a.hull(blue,[[-8.31,14.61,14.25],[-5,18.63,18.73],[3.6,17.85,18],[8.4,11,12]],.23)
  a.plate(royal,-8.92,1.88,[[-8.45,2.93],[7.97,4.73],[9,-4.53],[4.14,-8.51],[-7.57,-7.45]])
  a.plate(indigo,-9.93,.2,[[-7.12,-.2],[7.5,1],[7.5,.65],[-7.12,-.96]])
  a.plate(ink,-7.48,1.22,[[-3.47,-9.31],[2.53,-10.4],[1.5,-17.81],[.86,-25],[-1.23,-25],[-2,-17.7]])
  a.plate(pearl,-8.12,.7,[[-3.28,-9.77],[2.4,-10.7],[1.23,-17.37],[-1.84,-17.37]])
  a.block(alloy,0,-21.5,-7.75,.98,7.7,1)
  a.profile(pearl,7.26,2.2,[[-6.18,-8.19],[5,-9.21],[6,-18.29],[0,-21],[-5.13,-18.14]])
  a.caution(1.3,-4.23,-10.1,1.22,pearl)
  for(const x of [-3,3])strut(a,[x,-17,5.4],[x,-28,3.8],1.18)
  return a
}
function forearm(){
  const a=new Kit()
  axle(a,6.32,0,0,6.23)
  a.condenser(7.71,0,0,5.59)
  a.hull(steel,[[-31,9.2,11],[-21,11,12],[-7,11,13],[0,8,9]],.31)
  a.hull(pearl,[[-25,12,13.5],[-19,14,16],[-11,16.31,17,0,.64],[-7,16.9,16.57,0,1],[-3.92,11.7,11.43,0,1]],.26)
  a.plate(white,-7.37,3.51,[[-5.9,-9],[.54,-3.74],[5.2,-6.07],[5.5,-11.16],[3.5,-14.6],[4.7,-22],[-3,-25],[-6.41,-18.7]])
  a.plate(ink,-9.17,.37,[[-5.8,-10.77],[-3,-13.9],[-2.66,-20.78],[-4.57,-19.51]])
  a.caution(.27,-9.3,-9.19,.95)
  a.profile(steel,7.96,1.06,[[-5,-5.64],[3.39,-5.61],[10.1,-10.16],[9.53,-17.51],[3.4,-22],[-5.8,-18.74],[-5.11,-11.68]])
  a.profile(white,8.46,1.16,[[.94,-5.36],[3.52,-5.38],[11.75,-9.3],[11.75,-14],[7.37,-20.66],[3.34,-22],[-.6,-19.39],[.29,-16.51],[-3.8,-14.61],[-3.8,-11.78],[.94,-10.01]])
  a.profile(white,8.32,1.21,[[-5.73,-5.17],[.55,-5.5],[.55,-9.58],[-4.39,-11.44],[-4.39,-15],[-.3,-16.79],[-1.15,-20.74],[-6.81,-21.1],[-8.26,-10.2]])
  a.profile(seam,9.09,.21,[[2.54,-10.63],[5.24,-10.63],[5.24,-11.7],[2.54,-11.7]])
  a.hull(blue,[[-31,12.89,11.55],[-28,14.29,14.48],[-23,13.6,15],[-20,9.73,12]],.21)
  a.plate(royal,-7.4,1.51,[[-8.87,-28.14],[-4.86,-23.2],[5.33,-23.1],[7.01,-27.51],[6,-30],[-9.11,-30.57]])
  a.condenser(8.64,-23.4,0,5.91)
  a.recess(0,0,0,9)
  return a
}
function hand(gripping:boolean){
  const a=new Kit()
  a.tube(black,[0,2,0],[0,-4,0],4.6)
  if(gripping){
    // Hollow under the knuckles leaves a channel along Z for the pistol grip.
    a.hull(ink,[[-9.45,3.36,10,2.77],[-6.6,5.16,11,1.94],[-4.77,8.97,11.02],[-2,7,9]],.26)
    a.tube(steel,[-4.09,-6,-3.74],[-4.16,-10.96,-3.89],1.71,1.46,8)
    a.tube(ink,[-4.16,-10.96,-3.89],[-1.66,-12.56,-3.89],1.47,1.24,8)
  }else a.hull(ink,[[-11,7.51,9.5],[-6,8.97,11.02],[-2,7,9]],.26)
  a.hull(steel,[[-10,4,4,-4,-1],[-7.48,4.67,5.21,-4.34,-2.93],[-3.16,4,4.76,-3,-3]],.41)
  a.profile(white,4.31,2.05,[[-5.86,-3.4],[4.7,-2.04],[5.51,-7.73],[4.6,-10.53],[-5.22,-9.82]])
  a.profile(ink,5.4,.25,[[-3.37,-8.27],[2.91,-8.75],[2.91,-9.34],[-3.37,-8.92]])
  return a
}

// Curl each finger around the pistol grip. The free hand opens as
// the blade draws back. The knuckles have their own hinges, not a hand swap.
function fingers(fist:Group){
  for(let i=0;i<4;i++){
    const digit=new Kit(),tip=new Kit(),k=i===3?.85:1
    digit.block(steel,0,-1.8*k,0,3.27,4.05*k,2.29)
    digit.block(ink,1.48,-1.17*k,0,.58,1.58,1.87)
    const base=digit.mount(fist,'digit'+i,2.07,-8.24,-3.84+i*2.5)
    tip.block(ink,0,-1.22*k,0,2.82,3.23*k,2.28)
    tip.block(steel,-.43,-3.92*k,0,2.74,2.84*k,2.16)
    tip.block(black,-1.21,-5.36*k,0,2.07,1.53*k,2.14)
    tip.mount(base,'joint'+i,0,-3.64*k,0)
  }
}

// Right and left extremities share the same local coordinates and UVs.
// Drive yokes are attached to the backpack frame, clear of the arm chain.
export function raiserFrame(){
  const {belt,hip,neck,thighLength,shinLength}=tallFrame
  const frame=new Group()
  frame.name='mech'
  const body=breast().mount(frame,'chest',0,belt)
  pelvis().mount(frame,'waist',0,belt)
  raiserHead().mount(body,'head',0,neck+midriff-3,-2.95)
  const pack=boat().mount(body,'pack',0,29+midriff,23.5)
  // Keep the docking point fixed and carry the jet sockets with the hull.
  pack.scale.set(1.2,1.18,1.14)
  pack.rotation.x=-.21
  jets().mount(pack,'engines',0,-22,-5)
  const mirror=(parent:Group,name:string,s:number)=>{
    const joint=new Group()
    joint.scale.x=s
    joint.name=name+s
    parent.add(joint)
    return joint
  }
  for(const s of [1,-1]){
    const side=mirror(body,'side',s)
    const shoulder=yoke().mount(side,'shoulder',18,32+midriff,0)
    const gn=drive().mount(shoulder,'drive',31,8,-2)
    binder().mount(gn,'binder',24,-1,1.4).scale.set(1.06,1.07,1.06)
    const upper=arm().mount(side,'arm',30,31+midriff,0)
    const elbow=forearm().mount(upper,'elbow',0,-29)
    const fist=hand(s>0).mount(elbow,'hand',0,-30)
    // Different palm geometry must have an independent atlas chart.
    if(s>0)fist.userData.panel.name='grippingPalm'
    fingers(fist)
    if(s>0){
      const rifle=swordIII().mount(fist,'swordIII')
      gnBlade().mount(rifle,'gnBlade',...gnHinge)
    }
    const root=mirror(frame,'hip',s)
    const leg=thigh().mount(root,'thigh',12,hip)
    const knee=shin().mount(leg,'knee',0,-thighLength)
    boot().mount(knee,'boot',0,-shinLength)
  }
  return frame
}

export function poseRaiser(frame:Group,flight=0,sweep=0){
  const joint=(name:string)=>frame.getObjectByName(name)!
  joint('gnBlade').rotation.x=-Math.PI*(1-Math.min(1,sweep*2))
  joint('head').rotation.set(-.053+.21*flight,-.37*flight+.45*sweep,.11*sweep)
  joint('chest').rotation.set(-.04-.31*flight,.44*flight-.93*sweep,-.2*flight-.16*sweep)
  for(const s of [1,-1]){
    const right=s===1
    const side=joint('side'+s),hip=joint('hip'+s)
    const leg=hip.getObjectByName('thigh')!, knee=hip.getObjectByName('knee')!,foot=hip.getObjectByName('boot')!
    leg.rotation.set(.112+(right?.15:1.11)*flight+(right?.34:.027)*sweep,-.15-.18*flight,.221+.28*flight,'ZXY')
    knee.rotation.x=-.181-(right?1.12:1.35)*flight-(right?.49:.62)*sweep
    foot.quaternion.copy(leg.quaternion).multiply(knee.quaternion).invert()
    foot.rotateY(-.24).rotateX((right?-1.51:-.77)*flight)
    side.getObjectByName('shoulder')!.rotation.z=.17*flight
    side.getObjectByName('drive')!.rotation.z=.41+.61*flight
    side.getObjectByName('binder')!.rotation.set(-.24-1.29*flight,.41-.31*flight,-.085+.05*flight+(right?.19:-.14)*sweep,'ZXY')
    side.getObjectByName('arm')!.rotation.set(-.053+(right?.44:-.49)*flight+(right?-.68:.98)*sweep,
      (right?-.18:.34)*sweep,.206+(right?.17:0)+(right?.23:.69)*flight+(right?.95:-.29)*sweep,'ZXY')
    side.getObjectByName('elbow')!.rotation.x=.31+(right?.34:.47)*flight-(right?.51:.06)*sweep
    side.getObjectByName('hand')!.rotation.set(right?.06+.28*flight:0,right?-.08-.31*sweep:0,right?-.08:-.094,'YXZ')
    const open=right?0:flight
    for(let i=0;i<4;i++){
      side.getObjectByName('digit'+i)!.rotation.set((.025+.17*open)*(1.5-i),0,-.12+.26*open)
      side.getObjectByName('joint'+i)!.rotation.z=-1.55+open*(1.37-.087*i)
    }
  }
  frame.updateMatrixWorld(true)
}

export function buildRaiserHull(map:Texture|null){
  return buildRaiser(new MeshStandardMaterial({map,transparent:true,vertexColors:true,metalness:.22,roughness:.52}))
}

export function buildRaiser(material:MeshStandardMaterial){
  const frame=raiserFrame()
  poseRaiser(frame)
  return packMech(frame,material)
}
