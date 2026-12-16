import { Armor } from './mechArmor'

const pearl=0xfcfdff, porcelain=0xe0e8f4, ice=0xb6c6db, alloy=0x8295ad
const dark=0x27334b, gap=0x0b1527, blue=0x1241b9, gold=0xffc327, cyan=0x27ffd7

// Each fan is a rigid panel in the shared suit draw. Curved sections give
// the overlapping vanes a convex leading edge and a thin swept tip.
function vane(a:Armor, x:number, y:number, z:number, span:number, sweep:number, width:number, color:number) {
  const depth=width*.36
  a.curve(color,[
    [y-span,.7,.56,x+sweep,z+3],
    [y-span*.90,width*.33,depth*.53,x+sweep*.91,z+1],
    [y-span*.59,width*.76,depth*.91,x+sweep*.54,z-1],
    [y-span*.26,width,depth,x+sweep*.19,z-1.6],
    [y-span*.09,width*.84,depth*.89,x+sweep*.04,z],
    [y,width*.34,depth*.68,x,z],
  ],.88,10)
}

export function wingArch() {
  const a=new Armor(1.12)
  a.plate(dark,0,11,[[-4,4],[17,39],[37,54],[49,54],[70,34],[63,22],[39,36],[23,24],[6,-6]])
  a.plate(alloy,0,13,[[0,4],[19,37],[34,46],[39,37],[23,30],[7,0]])
  a.tube(dark,[0,0,-8],[0,0,8],8)
  for(const s of [-1,1]){
    a.tube(alloy,[0,0,8*s],[0,0,9*s],5.7,5)
    a.tube(gold,[0,0,9*s],[0,0,9.6*s],3.4,3)
    a.plate(ice,6*s,4,[[10,14],[19,36],[33,47],[38,35],[25,26],[15,13]])
    a.plate(pearl,8*s,3,[[12,19],[20,36],[33,45],[31,33],[22,27]])
  }
  a.curve(pearl,[[17,9,14,60],[32,23,22,56],[49,32,27,46],[58,30,24,41],[64,22,19,40],[68,8,9,42]])
  a.spike(porcelain,[43,62,1],[55,80,4],10,8)
  a.spike(ice,[46,54,0],[71,54,4],11,9)
  for(const s of [-1,1]) for(let i=0;i<4;i++) {
    const x=33+i*7,y=57-i*7
    a.plate(i%2?porcelain:pearl,(11-i*.55)*s,7,
      [[x-6,y],[x+3,y+7],[x+15,y+8],[x+26,y+3],[x+41,y-9],
       [x+28,y-4],[x+18,y-3],[x+8,y-5],[x,y-11]],.21)
  }
  return a
}

export function wingFan() {
  const a=new Armor(.88)
  a.curve(ice,[[-58,9,8,0],[-32,34,17,2],[-9,39,23,1],[5,30,24],[14,15,13,-3]])
  for(let i=0;i<6;i++){
    const x=17-i*6, span=100+i*10
    vane(a,x,0,3-i*1.9,span,62-i*11,16+i*.5,i%2?pearl:porcelain)
    a.tube(ice,[x,-11,-3-i*1.75],[x+10-i*1.7,-span*.27,-6-i*1.75],1.7,.9,7)
  }
  for(const s of [-1,1]) for(let i=0;i<5;i++){
    const x=14-i*7, y=7-i*4
    vane(a,x,y,s*(8+i*1.65),57+i*8,39-i*7,17,i%2?porcelain:pearl)
    vane(a,x,y+3,s*(13+i*1.4),30+i*4,23-i*5,16,pearl)
  }
  return a
}

export function wingMantle() {
  const a=new Armor(.95)
  a.plate(dark,0,9,[[-4,4],[11,18],[26,6],[20,-37],[8,-53],[-6,-32]])
  for(let i=0;i<4;i++)vane(a,3+i*6,2,6-i*3,98+i*9,13+i*4,16,i%2?pearl:porcelain)
  for(const s of [-1,1]){
    vane(a,6,13,s*10,76,11,22,pearl)
    vane(a,18,8,s*8,64,12,17,porcelain)
    a.plate(pearl,12*s,4,[[1,13],[11,19],[20,7],[14,-21],[6,-33],[0,-11]])
    a.mark(dark,2,10,-3,14.1*s,8,2)
  }
  return a
}

export function wingShoulder() {
  const a=new Armor()
  a.tube(dark,[-10,0,0],[15,0,0],10,11,14)
  a.curve(blue,[[-9,16,20,1],[0,28,34,4],[11,29,28,8],[20,20,18,14],[28,10,10,22],[32,2,3,27]])
  for(const s of [-1,1]){
    a.tube(dark,[2,1,s*13],[2,1,s*18],10,9.5,16)
    a.tube(alloy,[2,1,s*18],[2,1,s*19],8,7.6,16)
    a.tube(blue,[2,1,s*19],[2,1,s*20],6.8,5.9,16)
    a.plate(gold,s*13,4,[[6,10],[18,24],[33,34],[22,16],[11,7]])
    for(let i=0;i<3;i++)a.plate(i===1?porcelain:pearl,(9-i*3)*s,7,
      [[12,5-i*6],[28,19-i*7],[44-i*3,23-i*9],[31,10-i*8],[18,-3-i*6]])
  }
  vane(a,13,-4,0,30,7,16,pearl)
  return a
}

// Visual props use the hand joint. Their tips also supply the projected
// origins of the two independent streaks in the flight renderer.
export const railTip = [0,-101,-10] as const
export function wingRail() {
  const a=new Armor()
  a.block(dark,0,-7,-5,6,7,16)
  a.hull(dark,[[-63,7,9,0,-10],[-49,11,14,0,-10],[-30,13,17,0,-10],[-5,14,15,0,-13],[15,11,12,0,-12],[23,8,7,0,-11]])
  a.hull(alloy,[[-44,7,5,0,-16],[-26,10,6,0,-18],[-10,10,7,0,-18],[4,9,5,0,-18]])
  a.block(gap,0,-14,-21,7,13,3)
  a.block(cyan,0,-14,-22.6,4,6,.6)
  for(const s of [-1,1]){
    a.profile(ice,s*6,3,[[-18,10],[-10,15],[-7,8],[-6,-22],[-12,-36],[-18,-19]])
    a.block(dark,4*s,-67,-10,3,46,7)
    a.block(alloy,4*s,-52,-10,3.6,18,8)
    a.block(cyan,s*2.3,-68,-13,1,36,1)
    for(let i=0;i<3;i++)a.block(gap,6*s,-25-i*4,-10,2,2,7)
  }
  a.tube(gap,[0,-50,-10],[0,-98,-10],3.8,3)
  a.tube(alloy,[0,-86,-10],[0,-98,-10],4.8,4.3)
  a.tube(dark,[0,-98,-10],[0,-101,-10],4.6,4.5)
  a.tube(cyan,[0,-101,-10],[0,-101.1,-10],2.7)
  return a
}
