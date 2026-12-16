import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Group, Mesh, MeshStandardMaterial, Sphere, Vector3, Uint8BufferAttribute, type BufferGeometry, type Object3D, type Texture } from 'three'
import { tallFrame } from './mechStance'
import { wingArch, wingFan, wingMantle, wingShoulder, wingRail, wingChest, wingWaist,
  wingArm, wingCuff, wingThigh, wingShin, wingBoot } from './wingArmor'
import { Armor, unwrapArmor, SUIT_ATLAS_SIZE } from './mechArmor'

// Match the rear drawings in art/source-ships and the release and launch
// poses in public/assets/ships/sideview. Pivot dimensions are in hull units.
const pearl=0xf6f8fc, ice=0xb1c2d7, satin=0xd4deeb, alloy=0x73849e, joint=0x303e52, gap=0x101627
const black=0x343847, graphite=0x505a70, vermilion=0xe11832, crimson=0x980e29
const cobalt=0x1649ba, navy=0x142f77, gold=0xffc02b, amber=0xffdc62, sensor=0x26ffb6

// Build the two halves across the same centerline, including the rake of
// the plate. Local -Z faces the pilot's line of sight.
function flank(a:Armor,s:number){
  return (tint:number,z:number,depth:number,path:[number,number][],rake=0,tilt=0)=>
    a.plate(tint,z,depth,path.map(([x,y])=>[s*x,y]),.1,s*rake,tilt)
}

// Wing's helmet has a high camera housing behind a second, green sight.
// The side vanes wrap around the ears, clear of the cheek intakes.
function wingHelmet() {
  const a=new Armor(), emerald=0x74fa45, lens=0x35eb52
  a.curve(pearl,[[1,14,12,0,4],[4,21,17,0,2],[13,22,21,0,1],
    [18,21,19,0,1],[22,15,16,0,1],[24,8,9,0,1],[24.5,3,4,0,1]],.88,24)
  a.hull(satin,[[1,17,8,0,7],[6,23,11,0,6],[14,21,13,0,4]])
  a.hull(joint,[[0,8,6,0,-6],[5,17,8,0,-8],[12,19,8,0,-7],[16,14,7,0,-6]])
  a.hull(pearl,[[16,7,21,0,-3],[22,8,24,0,-1],[25.4,7,19,0,0],[26,5,16,0,0]])
  a.plate(gap,-13,2,[[-3.2,19.3],[3.2,19.3],[2.7,24.8],[-2.7,24.8]])
  a.plate(0x494574,-14.1,.55,[[-2.35,20],[2.35,20],[2,24.2],[-2,24.2]])
  a.plate(0xb2bbdf,-14.44,.2,[[-1.8,20.35],[1.8,20.35],[1.85,21.6],[.3,20.8]])
  a.block(joint,0,21,10.7,6,4,2)
  a.block(lens,0,21,11.85,4.4,2.15,.55)
  for (const s of [-1,1]) {
    const panel=flank(a,s)
    a.tube(joint,[9*s,11,0],[12.2*s,11,0],5.1)
    a.tube(alloy,[12*s,11,0],[12.8*s,11,0],3.9,3.1)
    a.hull(satin,[[.6,2.6,5,6*s,-5],[6,6,12,9*s,-4],[13,4,10,9*s,-3]])
    panel(pearl,8,5,[[2,3],[10,.7],[11,10],[7,16],[3,13]],-.16)
    panel(joint,11.7,1,[[4,4],[9,2.6],[9,5],[4,6]],-.12)
    panel(satin,11.1,2.6,[[.8,8],[6,7],[9,11],[6.5,16],[1,18]],-.23)
    panel(pearl,12.5,1.2,[[1,10],[5,9],[8,12],[5,16],[1,19]],-.23)
    panel(ice,11.8,1.6,[[1,18.7],[6,16.4],[5,19.3],[1,22]],-.23)
    panel(joint,12.3,1.4,[[1,6],[6,6.5],[4,5],[1,4.8]],-.23)
    // Split, forward-swept cobalt fins with a dark lower facet.
    panel(navy,-3,6,[[8,4],[13,7],[15,14],[22,24],[11,17],[9,13]],.28)
    panel(cobalt,-6.25,2,[[9,9],[10,16],[21.9,24],[15,15],[13,10]],.26)
    panel(0x296cea,-7.4,.68,[[10,14.6],[11,17],[21.8,24],[14,16]],.26)
    panel(navy,-8,1,[[9,5],[13.7,7],[13.2,10],[9.3,9]],.2)
    panel(cobalt,-8.6,1,[[9.2,5.4],[13,7.2],[13.5,9.5],[9,8.8]],.2)
    panel(ice,-9,4,[[6,12],[7.5,19],[10,16.2],[10.7,10],[7.7,8.5]],.17)
    panel(joint,-11.7,1.4,[[7.8,9],[9.5,9.5],[9.5,14],[8,14]],.17)
    panel(gap,-13.4,1.6,[[0,9.4],[.3,13],[7.3,14.5],[6,9.3],[2,8.6]],.21)
    panel(emerald,-14.5,.7,[[.9,9.6],[6.35,12.12],[5.35,10.15],[2.25,9.26]],.20)
    panel(pearl,-13.8,2.7,[[0,10.1],[7.35,12.7],[7.7,16.5],[5.7,20],[0,18]],.23)
    panel(satin,-15.25,.88,[[2.55,11.1],[6.95,14.7],[6,12.2],[3,10.76]],.23)
    // Each box intake has two deep vertical apertures and a white divider.
    panel(pearl,-12.95,3.1,[[4.3,8.6],[8.3,9.45],[9.4,8.4],[9,4.1],[6.55,3],[4.3,4]],.2)
    panel(gap,-14.55,.78,[[5,7.65],[8.3,8.2],[8.2,4.8],[6.6,3.85],[5.3,4.55]],.2)
    panel(satin,-15,.65,[[6.18,7.95],[6.98,8.1],[7,4.1],[6.28,3.9]],.2)
    panel(ice,-12.6,1.6,[[5.4,4],[8.6,4.1],[6.2,1],[5.3,.7]],.17)
    panel(ice,-15.5,2.7,[[0,9.8],[4.8,8.5],[4,3.6],[1.9,1.35],[0,3]],.45)
    panel(pearl,-17,1.65,[[0,9.13],[3.9,8.1],[3.4,4.25],[1.2,2.1],[0,3.6]],.51)
    for(const y of [6.55,7.35,8.15])
      panel(joint,-17.96,.43,[[0,y],[2.25,y-.59],[2.25,y-.12],[0,y+.49]],.51)
    // Twin tall antennae behind the broad, ridged V.
    a.spike(gold,[s*1.6,16,-14],[s*6.4,33,-10],2.95,2.1)
    panel(gold,-15.1,2.4,[[1.2,11.2],[2,15],[20.5,27.6],[7.4,14.9],[3,11.6]],.12)
    panel(amber,-16.42,.66,[[2,14.1],[2.2,15.1],[20.4,27.55],[6.6,16.5]],.12)
  }
  a.plate(gold,-16.2,3.6,[[-1.7,9.75],[1.7,9.75],[2.67,18.6],[2.1,20],[-2.1,20],[-2.67,18.6]])
  a.plate(amber,-18.15,.5,[[-2.4,16.9],[2.4,16.9],[2,19.5],[-2,19.5]])
  a.plate(gap,-18.35,.56,[[-1.32,10.55],[1.32,10.55],[1.85,16.7],[-1.85,16.7]])
  a.plate(lens,-18.7,.42,[[-1,11],[1,11],[1.34,16.2],[-1.34,16.2]])
  a.plate(0xcfff8f,-18.95,.22,[[-.82,11.2],[.8,11.2],[.96,13.75],[-.83,12.55]])
  a.hull(crimson,[[-.9,1.9,3,0,-15.3],[1,3.25,4.4,0,-15.75],[4.9,2.1,4,0,-16],[5.65,1.5,2,0,-16.4]])
  a.plate(vermilion,-18.05,.68,[[-.7,-.64],[.7,-.64],[1.22,1.6],[.8,4.75],[-.8,4.75],[-1.22,1.6]])
  a.recess(0,0,0,15,.49)
  return a
}

function helmet(ninja:boolean) {
  const a=new Armor(), shell=ninja?black:pearl, trim=ninja?graphite:satin
  a.curve(shell,[[.5,17,14,0,3],[4,21,17,0,2],[13,22,21,0,.8],[17,21,20,0,1],
    [20,18,17,0,1],[22,13,13,0,1],[23.4,7,8,0,1],[23.8,2,3,0,1]],.94,24)
  a.curve(trim,[[1,ninja?26:21,12,0,6],[4,23,13,0,5],[10,21,12,0,5],[15,19,11,0,4]])
  // Recessed brow, two-piece cheek guards and flared helmet skirts.
  a.curve(gap,[[3,12,8,0,-6],[10,18,9,0,-7],[15,19,8,0,-6]])
  a.hull(shell,[[15,6,16,0,-4],[21,6.5,22,0,-.3],[24,6,18],[25.4,5,12,0,.2]])
  for(const s of [-1,1]){
    const panel=flank(a,s)
    a.tube(joint,[s*9,10,0],[s*11.3,10,0],5.4)
    a.tube(trim,[s*11.3,10,0],[s*12.3,10,0],4.8,4)
    a.tube(joint,[s*12.3,10,0],[s*12.7,10,0],3.4)
    a.tube(shell,[s*12.7,10,0],[s*13.1,10,0],2.9,2.5)
    a.tube(alloy,[s*13.1,10,0],[s*13.3,10,0],1.2,1)
    a.hull(shell,[[.2,4,7,10.8*s,3],[5,5,11,s*9.7,2],[11,3,9,s*9.6,1]])
    panel(trim,-8.7,4,[[8,.2],[12,-.2],[11,6],[9,11],[7,8]],.23)
    panel(gap,-11,1.2,[[10,2],[11.5,1.6],[11.1,4.8],[10,6]],.23)
    panel(ice,-8,4,[[4,18],[5,21],[8,19],[11,12],[9,11]],.26)
    a.tube(joint,[s*8,15.9,-7],[s*8,15.9,-10.4],1.4)
    a.tube(ninja?alloy:gold,[s*8,15.9,-10.4],[s*8,15.9,-10.9],1.08,.92)
    a.tube(gap,[s*8,15.9,-10.9],[s*8,15.9,-11.1],.56)
    a.hull(ninja?pearl:trim,[[1,3.6,6,s*8,-6],[4,5,8,s*8.5,-6.6],[11,5,10,s*8.3,-6],[14,3,7,s*8,-6]])
    panel(pearl,-12,2.3,[[5.3,9.6],[8,11],[10.6,9],[10.5,2.5],[6,.2],[5.2,3]],.13)
    if(ninja){
      panel(gap,-13.6,1.2,[[7,9.3],[9.5,9.5],[9.1,3.8],[7.2,2.6]],.16)
      for(const y of [5.5,7.6])panel(ice,-14,.9,[[7.4,y],[9.4,y+.2],[9.4,y+.91],[7.4,y+.7]],.16)
      panel(shell,-13.1,2.7,[[1,13],[7,16],[11.7,13.8],[12,16],[8,21],[0,19]],.28)
    }else for(let i=0;i<3;i++)panel(joint,-13.65,.65,[[7,2.5+i*2.25],[9.6,3.6+i*2.25],[9.6,4.6+i*2.25],[7,3.6+i*2.25]],.16)
    panel(gap,-13.35,2,[[0,11.8],[8.3,14],[7,10],[1,9]],.24)
    panel(sensor,-14.1,1.4,[[.94,11.2],[7.75,13.42],[6,11],[2.4,10.02]],.24)
    panel(shell,-13.5,3,[[0,11.7],[9.8,14.6],[10.4,16],[7.1,19.7],[0,18]],.37)
    panel(trim,-14.8,1.6,[[0,12.2],[10,15],[8.4,16.1],[0,14.7]],.32)
    panel(ice,-15.6,3,[[0,10.9],[5.9,9],[5.4,3],[2,.4],[0,1]],.54)
    panel(pearl,-16.65,2.2,[[.1,10.1],[4.9,8.25],[4.4,3],[1.9,1.8],[.1,4]],.61)
    panel(satin,-17.6,1.3,[[0,11.9],[1,10.5],[2.9,8.9],[0,9.3]],.56)
    panel(trim,8.5,5,[[2,3],[9,1],[11,9],[6,15],[3,12]],-.17)
    panel(gap,11.5,1,[[4,4],[8,3],[8,5],[4,6]],-.12)
    a.spike(gold,[s*2,16,-14],[s*(ninja?24.5:30),ninja?41:34,-12],6.25,4.5)
    if(!ninja)a.spike(amber,[s*2.7,16.7,-12],[s*15.5,39,-4],4,3.2)
  }
  a.block(gap,0,22.2,-11.3,5,4,2.6)
  a.block(sensor,0,22.4,-12.8,3.5,2.3,1)
  a.block(gap,0,21.5,10.4,5,4,1.4)
  a.block(ninja?vermilion:sensor,0,21.5,11.2,3.3,1.9,1)
  if(!ninja)a.spike(gold,[0,18,-14],[0,32,-17],3.1,2)
  a.plate(ninja?gold:pearl,-15.6,3.7,[[-3.8,20],[3.8,20],[3,15],[0,12.4],[-3,15]])
  a.plate(ninja?pearl:gap,-17.6,1,[[-2.5,18.7],[2.5,18.7],[1.9,15.6],[0,14],[-1.9,15.6]])
  a.plate(ninja?gold:sensor,-18.3,.7,[[-1.8,18.1],[1.8,18.1],[1.2,16.1],[0,15],[-1.2,16.1]])
  if(ninja){
    a.plate(ice,-17.6,1.2,[[-3,8],[-4,9],[0,10],[4,9],[3,8],[0,6.2]])
    a.plate(pearl,-18,.76,[[-3.3,8.65],[0,9.65],[3.3,8.65],[2,7.85],[0,7]])
  }else for(let i=0;i<2;i++)a.block(gap,0,6.3+i*1.5,-17.83,4.6-i,.54,.64)
  a.hull(vermilion,[[-1.3,2.5,3,0,-14],[1,4.5,5,0,-15],[4.6,3.6,5,0,-15.5],[5.9,1.8,2,0,-16]])
  a.recess(0,0,0,15,.49)
  return a
}

function torso(ninja:boolean) {
  const a=new Armor(), shell=ninja?black:cobalt
  a.curve(joint,[[8,26,21],[24,29,24],[40,38,25],[53,39,23],[62,17,16]])
  a.tube(gap,[0,58,0],[0,72,0],7.8,6.5)
  a.tube(alloy,[0,64,0],[0,69,0],6.9,7.1)
  a.curve(ninja?graphite:navy,[[59,27,23],[63,26,20],[65,21,18]],.55)
  for(const s of [-1,1]){
    a.tube(joint,[s*5,60,-6],[s*4,69,-4],2,1.7)
    a.tube(alloy,[s*5,63,-6],[s*4.6,66,-5],1.8)
    a.hull(ninja?pearl:cobalt,[[57,8,16,s*10,1],[62,8,23,s*11,1],[65,6,15,s*11,4],[67,5,8,s*11,6]])
  }
  a.curve(ninja?black:crimson,[[13,34,26],[18,32,28],[25,36,30],[33,42,31]],.55)
  a.hull(ninja?graphite:vermilion,[[17,30,26],[21,35,29],[30,40,33],[34,39,31]])
  for(const s of [-1,1]){
    const panel=flank(a,s)
    panel(ninja?graphite:crimson,-15,3,[[3,16],[16,19],[19,22],[18,29],[3,33]],.12)
    for(let i=0;i<2;i++)panel(ninja?black:vermilion,-17,2,[[6,17+i*5],[16,19+i*5],[18,23+i*5],[7,21+i*5]],.12)
    a.tube(alloy,[s*15,12,5],[s*20,33,6],2,1.5)
    a.tube(joint,[s*15,14,5],[s*18,24,5.6],2.6,2.5)
  }
  a.curve(shell,[[29,36,28],[33,46,34],[41,54,37],[52,57,37],[58,51,32],[62,37,25]],.48)
  for(const s of [-1,1]) {
    const panel=flank(a,s)
    a.tube(joint,[s*20,48,0],[s*36,48,0],7)
    a.hull(ninja?graphite:navy,[[27,8,10,s*18,10],[45,14,17,s*20,10],[59,10,16,s*16,6]])
    for(let i=0;i<3;i++)a.block(alloy,s*21,35+3*i,18,6,1.3,2)
    if(ninja){
      panel(pearl,-20,9,[[0,17],[5,17],[17,36],[23,42],[23,56],[18,60],[0,60]],.23)
      panel(satin,-24,5,[[0,23],[6,23],[18,46],[18,56],[0,59]],.25)
      panel(joint,-26.8,2,[[6,35],[12,35],[17,45],[7,46]],.25)
      for(let i=0;i<2;i++)panel(pearl,-28,1.4,[[7.5,36+i*4.1],[11.8+2*i,36+i*4.1],[13.5+i*2,39+i*4.1],[7.5,40+i*4.1]],.25)
      for(const [x,y] of [[19,54],[17,41],[11,32]]){
        const z=-25+.23*x
        a.tube(joint,[s*x,y,z+3],[s*x,y,z-.6],3.7,3.6,14)
        a.tube(gold,[s*x,y,z-.6],[s*x,y,z-2.6],3.25,2.67,12)
        a.tube(amber,[s*x,y,z-2.6],[s*x,y,z-2.9],2.3,2.05,12)
      }
      panel(crimson,-10,8,[[16,30],[23,34],[26,41],[23,29],[17,25]])
    }else{
      panel(cobalt,-18,12,[[7,34],[19,32],[26,36],[28,52],[22,59],[9,56]],.22)
      a.hull(satin,[[52,10,16,s*17,-8],[60,11,26,s*17,-4],[64,9,19,s*17,-2]])
      a.hull(pearl,[[57,9,14,s*17,-10],[64.7,8,13,s*17,-6]])
      a.tube(gap,[s*17,57,-14],[s*17,57,-18],2.4)
      a.tube(gold,[s*17,57,-18],[s*17,57,-19],1.55)
      panel(gold,-24.5,6,[[9.3,35],[23.7,38.5],[24.9,52.4],[9.5,50.2]],.24)
      panel(0x8a470c,-27.8,1.4,[[11,37.3],[22.4,40.1],[23,50.5],[11,49]],.24)
      for(let i=0;i<3;i++)panel(amber,-28.6,2,[[11,37.8+i*3.7],[22.3,40.3+i*3.4],[22.7,42+i*3.4],[11,39.7+i*3.7]],.24)
      panel(gold,-22.5,6,[[0,52],[8.1,52],[14,56.8],[8,60],[0,60]],.23)
    }
  }
  if(ninja){
    a.hull(pearl,[[19,9,6,0,-22],[27,12,6,0,-24],[33,12,7,0,-25],[57,18,9,0,-25],[60,15,11,0,-19]])
    a.plate(satin,-29.1,2,[[-7.6,56],[7.6,56],[4.7,32],[-4.7,32]])
    for(const s of [-1,1]){
      const panel=flank(a,s)
      panel(pearl,-27.1,2,[[9,57],[17,56],[16,48],[10,47]],.26)
      panel(ice,-30.45,1,[[.4,35],[4.4,39],[5.4,49],[7,52],[5.1,36],[.4,33]])
      panel(satin,-30.8,1.3,[[0,35],[4.4,39],[6.2,52],[0,53]])
    }
    a.mark(joint,2,0,47,-31.56,7.5,1.8)
    a.plate(pearl,-30.4,1,[[-7,56],[7,56],[5.6,53],[-5.6,53]])
  }else{
    a.hull(cobalt,[[19,4,7,0,-17],[29,16,12,0,-19],[36,21,12,0,-20],[50,17,8,0,-17]])
    a.tube(gold,[0,44,-19],[0,44,-25],8.7,8,16)
    a.tube(joint,[0,44,-25],[0,44,-26],6.7,6.2,16)
    a.curve(sensor,[[39,2,3,0,-25],[41,8,7,0,-25],[44,10,8,0,-25],[47,8,7,0,-25],[49,2,3,0,-25]])
  }
  a.recess(0,65,0,22)
  a.recess(0,36,-5,28)
  for(const s of [-1,1])a.recess(s*28,48,0,21)
  return a
}

// Hinges down from the lower chest as the three pairs of binders deploy.
function breastplate() {
  const a=new Armor()
  a.hull(navy,[[-3,5,6,0,3],[4,19.5,9,0,2],[17,20,9,0,2],[20,14,7,0,3]])
  a.curve(cobalt,[[-3,3,4,0,1],[1,13,5,0,-.6],[6,19,7,0,-1],[14,20,7,0,-1],[18.5,17,6,0,.1],[19.5,14,5,0,.5]],.51)
  for(const s of [-1,1]){
    const panel=flank(a,s)
    panel(navy,-3.35,2.6,[[0,-1],[8,5],[9.2,13],[7.5,17.5],[3,17],[0,11]],.19)
    panel(cobalt,-4.45,2.3,[[0,-.5],[7,5.8],[8.5,13],[7.3,18.4],[2,18.4],[0,15]],.21)
    panel(0x215ece,-5.66,1.5,[[0,1],[3.4,5.4],[3,15],[0,18]],.35)
    panel(ice,-5.98,1.15,[[4,17],[6.7,17],[7,16],[4,16]],.21)
  }
  a.recess(0,0,2,9,.27)
  return a
}

function hips(ninja:boolean) {
  const a=new Armor()
  a.hull(joint,[[-12,29,22],[4,42,30],[15,32,25]])
  a.curve(ninja?black:crimson,[[6,42,29],[10,45,32],[15,37,28]],.5)
  for(const s of [-1,1]){
    const panel=flank(a,s)
    if(ninja){
      a.hull(black,[[-29,3,26,s*33,1],[-15,8,33,s*29,0],[9,11,29,s*23,0],[14,8,24,s*22,0]])
      a.hull(graphite,[[-10,7,20,s*30,1],[9,12,26,s*25,0],[13,8,21,s*24,0]])
      panel(black,14,12,[[0,13],[21,13],[35,-26],[21,-34],[0,-34]],-.17,-.16)
      panel(graphite,20.7,3,[[2,10],[18,11],[29,-24],[18,-31],[2,-30]],-.17,-.16)
      panel(black,22,3.5,[[5,7],[16,8],[22,-13],[12,-19],[6,-14]],-.17,-.16)
      for(const y of [2,-6])a.tube(gold,[s*13,y,18],[s*13,y,23-.16*y],2.1)
      panel(black,23,2,[[3,-22],[10,-21],[19,-23],[27,-19],[28,-22],[19,-29],[3,-29]],-.17,-.16)
      panel(crimson,24.3,1,[[18,-27],[26,-21],[25,-24],[20,-28]],-.17,-.16)
      a.mark(ice,2,s*10,-26,24.25-1.7+4.16,10,2,-s*.17,-.16)
    }else{
      a.hull(pearl,[[-24,3,19,s*32,3],[-14,8,26,s*29,2],[6,11,26,s*23],[11,8,20,s*22]])
      a.tube(alloy,[s*30,-14,-9],[s*24,10,-9],2.6)
      a.tube(pearl,[s*24,10,-9],[s*23,15,-9],3.1)
      a.tube(ice,[s*23,15,-9],[s*22.8,16,-9],2.45)
      a.hull(satin,[[3,10,30,s*17],[11,11,33,s*17],[13,10,26,s*16]])
      for(let i=0;i<2;i++)a.block(joint,s*17,6+i*3.5,-16.8,6.6,2.1,2)
      panel(pearl,14,11,[[2,13],[19,12],[24,-16],[4,-8]])
      panel(navy,19,6,[[5,9],[18,10],[26,-13],[18,-38],[9,-20]],-.09,-.12)
      panel(cobalt,22,3.6,[[7,6],[16,8],[23,-12],[17,-33],[10,-20]],-.09,-.12)
      panel(0x245ed4,23,3.1,[[10,3],[17,4],[19,-13],[16,-26],[13,-18]],-.09,-.12)
      panel(navy,24.4,1.4,[[14,-18],[20,-8],[19,-14],[16,-21]],-.09,-.12)
      a.mark(ice,3,s*14,-4,24.8-1.26+.48,7,1.5,-s*.09,-.12)
      panel(ice,22,5,[[5,10],[18,12],[17,5],[6,3]],-.09)
    }
  }
  if(ninja){
    a.hull(pearl,[[-22,6,6,0,-23],[-19,10,9,0,-23],[-8,12,12,0,-22],[10,10,10,0,-17],[15,9,7,0,-16]])
    a.hull(vermilion,[[2,10,5,0,-24],[11,9,5,0,-21],[15,8,4,0,-19]])
    a.plate(joint,-28.2,1,[[-4,-11],[4,-11],[2.5,-20],[-2.5,-20]])
    for(let i=0;i<4;i++)a.block(ice,0,-12-i*2,-28.8,6-i*.55,.95,1)
  }else{
    a.hull(pearl,[[-33,4,4,0,-26],[-21,10,8,0,-24],[-5,14,10,0,-21],[10,13,10,0,-18],[15,9,7,0,-15]],.45)
    a.hull(vermilion,[[-7,2,3,0,-26],[3,9,6,0,-24],[10,6,5,0,-22],[11,4,3,0,-21]])
  }
  a.hull(ninja?graphite:pearl,[[-8,7,8,0,17],[8,12,11,0,17],[14,8,8,0,15]])
  a.recess(0,14,0,25)
  return a
}

function pauldron(ninja:boolean) {
  const a=new Armor()
  if(ninja) {
    a.plate(black,0,26,[[-12,8],[8,18],[30,16],[30,3],[11,-11],[-10,-13]])
    a.profile(graphite,29.5,2.5,[[-12,14],[11,14],[9,4],[-9,4]],0,.04)
    a.profile(black,30.5,2.5,[[-8,13],[8,13],[6,6],[-6,6]],0,.04)
    for(let j=0;j<3;j++)a.profile(joint,31.9,1,[[-5,7+j*2],[5,7+j*2],[5,8+j*2],[-5,8+j*2]],0,.04)
    a.plate(crimson,0,22,[[10,-12],[28,2],[28,-1],[15,-12]])
    for(const z of [-1,1]){
      const panel=(tint:number,d:number,path:[number,number][])=>a.plate(tint,13*z,d,path,.1,-.06*z)
      panel(graphite,5,[[-11,7],[8,17],[28,15],[28,4],[10,-9],[-9,-12]])
      panel(black,6,[[-10,6],[8,16],[26,14],[26,5],[9,-8],[-8,-11]])
      panel(gap,8,[[-10,4],[3,2],[3,-5],[-8,-9]])
      panel(gold,9.3,[[-9,3],[2,1],[2,-4],[-8,-8]])
      panel(amber,10.1,[[-8,2],[1,.5],[.6,-1],[-8,-1]])
      panel(graphite,7.6,[[-9,6],[9,16],[26,14],[24,12],[9,12],[2,7]])
      panel(0x3c4254,7.3,[[3,6],[10,11],[17.5,11],[17.5,6],[24,5],[7,-6],[3,-6]])
      panel(black,8.1,[[4,-4],[12,-2],[18,2],[22,2],[10,-7],[5,-8]])
      panel(vermilion,8.5,[[9,-7],[19,.1],[21,.3],[13,-6]])
      a.mark(satin,0,10.1,5,z*(17.12-.606),12,3.4,-.06*z)
      a.mark(alloy,2,7,.7,z*(17.08-.42),7.6,1.5,-.06*z)
      panel(graphite,7,[[19,11],[27,14],[27,6],[19,6]])
    }
  } else {
    a.curve(pearl,[[-9,13,15,-2],[-3,21,22],[6,26,25,2],[13,20,22,5],[19,13,17,9],[24,6,10,13]],.88)
    a.hull(crimson,[[-9,6,16,3],[-2,15,25,6],[8,11,25,11],[18,7,23,14],[25,4,19,14]],.4)
    a.profile(gap,12,3,[[-12,8],[-5,19],[5,19],[12,8],[10,1],[0,-5],[-10,1]],0,.28)
    a.profile(vermilion,13.1,3,[[-12,8],[-5,18],[5,18],[12,8],[10,2],[0,-3],[-10,2]],0,.28)
    a.profile(crimson,14.4,1.8,[[-7,9],[-3,16],[3,16],[7,9],[0,3]],0,.28)
    for(const s of [-1,1]){
      const panel=(tint:number,z:number,d:number,path:[number,number][])=>a.plate(tint,z*s,d,path,.105,-.08*s)
      panel(vermilion,11.9,4,[[-8,-2],[7,4],[17,23],[19,26],[19,15],[12,-5],[0,-10],[-8,-6]])
      panel(joint,13.4,3,[[-10,5],[4,11],[13,26],[16,25],[16,18],[7,3],[-10,-3]])
      panel(pearl,13.8,3.5,[[-10,6],[-4,13],[8,23],[14,25],[12,17],[4,7],[-8,3]])
      panel(vermilion,15.6,3.1,[[-11,4],[2,8],[12.5,21],[13,27],[16,27],[15,19],[5,4],[-10,-1]])
      panel(satin,15.4,1.9,[[-8.4,7],[-3,12.9],[8.2,22.4],[10,23],[8,17],[.2,9]])
      panel(pearl,16,2.1,[[-3,12],[2,18],[9,23],[7,18.5],[1,12]])
      panel(joint,16.1,1.3,[[-3,9],[3,12],[8,18],[4,11]])
      panel(0xff3d42,17,1.5,[[-9,3.8],[3,7.8],[5,10],[3,7],[-9,2]])
      panel(0xba0829,15,2.6,[[2,-4],[10,-1],[16,10],[12,-3],[3,-8]])
      panel(gap,15.8,2,[[3,-4],[9,-2],[11,.8],[10,-3],[4,-5.7]])
      a.mark(pearl,2,6.5,-3.55,s*(17.18-.52),5.5,1.08,-.08*s)
      panel(crimson,17.1,1.1,[[-8,3],[-5,4],[-5,1],[-8,.3]])
    }
    for(let i=0;i<3;i++)a.profile(joint,15,2,[[-4,7+i*2],[4,7+i*2],[4,8+i*2],[-4,8+i*2]],0,.28)
    a.hull(satin,[[12,4,18,14],[19,5,24,15.5],[26,3,24,15]])
    a.profile(pearl,17,2,[[-11,24],[-9,26],[9,26],[11,24],[8,18],[-8,18]],0,-.04)
    a.profile(ice,18,1,[[-7,24],[7,24],[6,21],[-6,21]],0,-.04)
  }
  a.recess(-11,-5,0,22)
  return a
}

function upperArm(ninja:boolean) {
  const a=new Armor()
  a.tube(joint,[0,3,0],[0,-32,0],6.5)
  a.curve(pearl,[[-25,12,13,0,1],[-22,15,16],[-13,17,18],[-8,15,16],[-4,12,14]],.69)
  a.plate(satin,-6,6,[[-7,-11],[-7,-20],[-3,-24],[.5,-21],[5,-24],[7,-15],[4,-11]])
  if(!ninja)a.block(joint,1,-18,-9,6,2.5,1.5)
  a.tube(gap,[-7,-32,0],[7,-32,0],6.6)
  a.tube(graphite,[7,-32,0],[8,-32,0],5,4)
  a.tube(alloy,[8,-32,0],[8.2,-32,0],2.6)
  a.hull(joint,[[-34,9,13],[-29,12,16],[-23,10,14]])
  a.recess(0,-4,0,20,.65)
  a.recess(0,-30,0,13,.31)
  return a
}

function forearm(ninja:boolean) {
  const a=new Armor()
  a.tube(joint,[0,-6,0],[0,-34,0],6.3)
  if(ninja) {
    a.curve(black,[[-29,14,16],[-21,16,19,1],[-11,18,22,1],[-4,15,18,1],[.5,9,9,2,2]],.82)
    a.hull(graphite,[[-30,16,17],[-29,17,19],[-24,18,20],[-23,16,18]])
    a.plate(black,1,14,[[6,-20],[16,-17],[19,6],[13,10],[7,6]])
    a.profile(graphite,16.8,2,[[-6,-13],[-7,4],[-4,8],[5,8],[8,4],[6,-13],[0,-17]],0,.11)
    a.profile(black,17.7,1.5,[[-4,-10],[-5,3],[5,3],[4,-10],[0,-13]],0,.11)
    a.tube(graphite,[8,-6,-6],[8,-6,-10],3.8,3)
    a.spike(ice,[14.8,5,1],[41,73,1],13,7)
    a.spike(pearl,[12.8,5,1],[41,73,1],9.5,7.3)
    a.plate(alloy,-1.4,2,[[15,9],[19,10],[22,24],[18,15]])
    a.tube(joint,[9,-7,6],[9,-7,11],3.7,3.15)
    a.tube(ice,[9,-7,11],[9,-7,11.5],2.1,1.7)
    for(const s of [-1,1]){
      a.plate(graphite,10*s,2.2,[[-5,-10],[-1,-5],[3,-7],[5,-20],[-2,-23],[-5,-18]])
      a.plate(black,11*s,1.6,[[-4,-11],[0,-7],[4,-17],[1,-20],[-4,-18]])
      a.mark(satin,2,0,-16,12.1*s,6.5,1.5)
    }
  } else {
    a.curve(pearl,[[-31,13,14],[-23,16,19],[-9,16,20],[-5,13,15]],.63)
    a.hull(navy,[[-35,4,11,7],[-29,9,18,6],[-13,14,23,5],[-5,13,21,5],[1,7,12,6,1]])
    a.hull(cobalt,[[-34,5,9,8],[-22,11,18,8],[-7,14,24,7],[4,11,15,7,1],[19,5,6,7,3],[23,1,2,6,4]])
    for(const s of [-1,1]){
      a.plate(cobalt,s*10.4,3,[[-5,-9],[6,-4],[12,-8],[12,-16],[3,-18],[-4,-15]])
      a.plate(navy,s*12,1.7,[[-3,-12],[1,-10],[7,-10],[11,-13],[4,-16],[-2,-15]])
      a.plate(0x2961ce,s*12.8,1.3,[[0,-11],[6,-11],[10,-13],[4,-15]])
      a.mark(ice,2,4.5,-13,13.61*s,5,1.1)
      a.plate(cobalt,s*10,2.6,[[2,-19],[6,-18],[6,-25],[2,-29],[-1,-25],[-1,-20]])
      a.plate(gold,s*6,5,[[10,-2],[14,1],[18,-5],[20,-17],[18,-29],[14,-22],[12,-12]])
      a.spike(amber,[16,-8,s*8],[18,-29,s*8],5,3)
    }
    a.profile(navy,14,2.2,[[-4,-19],[-4,-6],[0,1],[4,-6],[4,-19],[0,-25]])
    a.profile(cobalt,15,2,[[-3,-16],[-3,-6],[0,-2],[3,-6],[3,-16],[0,-20]])
    a.hull(pearl,[[-31,12,15,-1],[-30,14,17,-1],[-27,15,17,-1]])
  }
  a.recess(0,-2,0,17)
  return a
}

function hand(){
  const a=new Armor()
  a.tube(gap,[0,1,0],[0,-5,0],5.4)
  a.curve(joint,[[-10,10,12],[-6,12,14],[-2,10,12]],.55,12)
  a.hull(graphite,[[-9,4,13,4.3],[-5,5,15,4],[-2,3,10,4]])
  for(let i=0;i<4;i++){
    const z=i*3.35-5, y=-9+Math.abs(i-1)*.57
    a.curve(graphite,[[y-4,4,2.55,1,z],[y-3,7,3.1,1,z],[y,8,3,1,z],[y+1,6,2.6,1,z]],.58,8)
    a.block(joint,-3,y-2,z,4.6,4,2.9)
    a.block(black,-4,y+1,z,3.5,2.5,2.8)
  }
  a.tube(graphite,[-4,-4,-5],[-7,-8,-3],2.5,2.2,8)
  a.tube(joint,[-7,-8,-3],[-6,-9,1],2.4,2,8)
  return a
}

function thigh(ninja:boolean) {
  const a=new Armor()
  a.tube(joint,[0,1,0],[0,-49,0],7.7)
  a.curve(pearl,[[-45,15,17],[-40,20,21],[-31,23,24,0,1],[-21,24,26,0,1],[-12,22,23],[-5,17,17]],.77,20)
  a.curve(satin,[[-44,14,11,0,2],[-39,18,15,0,4],[-32,19,16,0,5],[-18,16,17,0,5]],.8)
  a.curve(joint,[[-47,13,16],[-41,17,19],[-39,16,17]],.7)
  a.tube(joint,[-10,-48,0],[10,-48,0],8.6)
  a.tube(alloy,[10,-48,0],[11,-48,0],5.6,4.7)
  a.tube(graphite,[11,-48,0],[11.5,-48,0],3)
  // Overlapping tassets travel with the corresponding hip during a kick.
  if(ninja){
    a.plate(black,-16,8,[[-9,12],[6,12],[15,-12],[3,-29],[-8,-22]],.08,.21,.16)
    a.plate(graphite,-20,2.3,[[-8,9],[5,10],[13,-12],[3,-25],[-7,-20]],.08,.21,.16)
    a.plate(black,-21.3,2,[[-9,11],[5,11],[8,2],[-8,-5]],.08,.21,.16)
    a.plate(graphite,-22.4,1,[[-7,9],[4,9],[5,3],[-7,-2]],.08,.21,.16)
    a.plate(black,-21.7,1.8,[[-6,-6],[9,-.2],[12,-11],[4,-22],[-5,-18]],.12,.21,.16)
    a.plate(graphite,-22.7,1.4,[[-5,-9],[7,-4],[10,-11],[3,-20],[-5,-17]],.12,.21,.16)
    a.mark(satin,2,1,-13,-25.58,10,2.58,.21,.16)
    a.mark(gold,1,1,-16.4,-26.1,6,1.3,.21,.16)
  }else{
    a.hull(navy,[[-39,1,4,2,-21],[-27,11,8,2,-20],[-9,18,12,0,-17],[6,16,12,-1,-14],[11,12,10,-2,-13]])
    a.plate(joint,-21.3,3,[[0,5],[6,-8],[6,-25],[2,-34],[-3,-25],[-5,-6]],.12,.14,.1)
    a.plate(cobalt,-22.9,4,[[-6,8],[0,6],[3,-8],[3,-24],[1,-32],[-6,-21],[-9,-6]],.09,-.22,.1)
    a.plate(cobalt,-22.6,3,[[3,5],[10,-9],[8,-24],[2,-36],[6,-23],[6,-8]],.09,.23,.1)
    a.plate(navy,-24.8,1.7,[[-6,-10],[-1,-7],[3,-8],[2,-22],[-4,-19]],.09,-.22,.1)
    a.plate(0x245bcb,-25.5,1.4,[[-5,-11],[-1,-8],[2,-9],[1,-20],[-3,-18]],.09,-.22,.1)
    a.mark(satin,2,-1.7,-14,-27.48,5.5,1.5,-.22,.1)
    a.plate(pearl,-21,4,[[-9,12],[1,10],[-3,2],[-7,-4],[-10,-2]],.12,-.04,.12)
  }
  a.profile(ice,10.5,2.2,[[-5,-12],[7,-12],[8,-24],[2,-36],[-6,-34],[-8,-21]])
  a.profile(pearl,11.7,1.7,[[-6,-17],[6,-17],[7,-25],[1,-33],[-5,-32]])
  a.plate(ice,12,3,[[-7,-25],[-5,-20],[5,-20],[7,-25],[4,-35],[-4,-35]])
  a.plate(joint,13.4,2,[[-5,-27],[5,-27],[3,-33],[-3,-33]])
  for(let j=0;j<2;j++)a.block(alloy,0,-29-j*2.1,14.6,7-j,.85,.7)
  a.recess(0,-15,0,29,.44)
  a.recess(0,-48,0,19)
  a.recess(0,6,0,22,.38)
  return a
}

function shin(ninja:boolean) {
  const a=new Armor(), shell=ninja?black:pearl, trim=ninja?graphite:satin
  a.tube(joint,[0,-53,0],[0,-1,0],7)
  a.curve(trim,[[-54,19,23,0,1],[-48,18,23],[-38,15,18],[-31,15,19],[-21,18,24,0,1],[-9,20,23,0,2]],.64)
  a.curve(shell,[[-35,14,17,0,1],[-28,19,24,0,2],[-20,24,30,0,3],[-13,26,34,0,4],[-8,25,32,0,5],[.5,19,21,0,5],[6,16,14,0,3]],.76,20)
  a.curve(trim,[[-32,5,6,0,9],[-26,12,12,0,11],[-17,16,13,0,14],[-10,17,13,0,15],[-5,15,10,0,14],[1,9,7,0,12]],.74)
  a.plate(joint,22.8,3,[[-6,-10],[6,-10],[4,-21],[-4,-21]],.1,0,.18)
  for(let j=0;j<3;j++)a.block(alloy,0,-18+j*3,21.7+j*.55,8+j,1.15,2)
  a.curve(shell,[[-52,17,16,0,-5],[-45,16,15,0,-4],[-35,14,14,0,-4],[-25,16,16,0,-5],[-19,13,14,0,-6]],.68)
  a.curve(joint,[[-26,6,6,0,-10],[-19,13,11,0,-9],[-5,19,13,0,-9],[5,16,12,0,-9]],.66)
  if(ninja){
    a.hull(black,[[-25,7,7,0,-11],[-15,13,12,0,-11],[1,18,14,0,-11],[11,15,10,0,-10],[13,12,8,0,-9]],.38)
    a.plate(graphite,-16.5,4,[[-5,12],[5,12],[7,-3],[4,-16],[0,-21],[-4,-16],[-7,-3]],.15,0,-.1)
    a.plate(black,-18,2,[[-4,10],[4,10],[5,-4],[3,-15],[0,-18],[-3,-15],[-5,-4]],.12,0,-.1)
    a.mark(ice,2,0,-3,-19.05,7,1.73,0,-.1)
  }else{
    a.curve(pearl,[[-25,4,5,0,-12],[-21,9,9,0,-12],[-9,14,14,0,-12],[1,16,15,0,-11],[8,14,14,0,-10],[12,9,10,0,-10],[14,3,4,0,-9]],.76)
    a.plate(ice,-17,2,[[-4,8],[0,11],[4,8],[0,3]])
    a.plate(gold,-18,1.5,[[-3,8],[3,8],[0,4]])
    a.plate(satin,-17,4,[[-5,1],[5,1],[3,-13],[0,-21],[-3,-13]],.1,0,-.08)
    a.plate(pearl,-19,2.7,[[-4,.5],[4,.5],[2,-12],[0,-17],[-2,-12]],.1,0,-.08)
    a.mark(joint,2,0,-3,-20.25,6.5,1.46,0,-.08)
    for(const s of [-1,1])flank(a,s)(satin,-10.6,5,[[7,-7],[11,3],[12,-11],[5,-25],[3,-26]],.29)
  }
  // Split calf shell over the ankle actuator and the rear cooling plenum.
  a.profile(trim,13,2,[[-6,-11],[-2,-4],[7,-5],[13,-10],[14,-18],[7,-24],[0,-26],[-5,-18]],0,.085)
  a.profile(shell,14,2.1,[[-5,-12],[-2,-6],[6,-7],[10,-11],[10,-18],[4,-23],[0,-24]],0,.085)
  a.profile(trim,14.7,1.4,[[1,-12],[8,-12],[7,-16],[4,-19],[1,-19]],0,.085)
  a.profile(joint,15.3,.9,[[2,-13],[7,-13],[6,-15],[2,-15]],0,.085)
  a.profile(joint,11,2.4,[[-6,-23],[10,-21],[6,-27],[2,-32],[-3,-29]],0,.08)
  a.profile(shell,11.8,2.9,[[-6,-24],[9,-22],[4,-27],[0,-33],[-4,-31]],0,.08)
  a.plate(trim,10.6,3.6,[[-6,-42],[0,-37],[6,-42],[7,-50],[-7,-50]])
  a.plate(joint,12.5,1.5,[[-5,-43],[5,-43],[4,-50],[-4,-50]])
  for(const s of [-1,1])a.tube(alloy,[s*3,-50,13],[s*3,-42,13],1.15,1.2,8)
  a.hull(shell,[[-56,20,21],[-51,21,24],[-43,16,21],[-40,10,18]])
  a.tube(joint,[-11,-55,0],[11,-55,0],5)
  a.tube(ice,[10,-55,0],[12,-55,0],4,3)
  a.plate(trim,-11,3,[[-6,-43],[-5,-36],[0,-30],[5,-36],[6,-43],[0,-48]],.11,0,.035)
  a.plate(shell,-12,3,[[-5,-43],[-4,-37],[0,-32],[4,-37],[5,-43],[0,-47]],.11,0,.035)
  a.plate(joint,-13.25,1,[[-3,-43],[-3,-41],[3,-41],[3,-43]],.12,0,.035)
  a.plate(alloy,-13.45,1,[[-2,-42.6],[-2,-41.5],[2,-41.5],[2,-42.6]],.12,0,.035)
  a.recess(0,-4,-9,22,.46)
  a.recess(0,-36,6,17,.3)
  a.recess(0,-55,0,15,.4)
  return a
}

function foot(ninja:boolean) {
  const a=new Armor(), shell=ninja?black:pearl, trim=ninja?graphite:ice
  // Narrow the toe by sweeping the forward section away from the heel.
  a.hull(crimson,[[-17,18,45,0,-10],[-15,21,47,0,-10],[-11,22,46,0,-10]],.43)
  a.hull(vermilion,[[-15,22,34,0,-17],[-12,22,35,0,-17],[-9,21,29,0,-14],[-5,20,22,0,-10],[-2,16,16,0,-7]],.47)
  a.hull(vermilion,[[-15,19,16,0,6],[-13,21,16,0,6],[-6,21,15,0,6],[-4,15,13,0,6]])
  a.hull(joint,[[-11,13,24,0,-15],[-8,16,25,0,-12],[-1,17,20,0,-8],[4,14,11,0,-5]])
  a.hull(shell,[[-10,10,8,0,-23],[-7,12,11,0,-19],[1,15,14,0,-12],[5,14,11,0,-6]])
  a.hull(trim,[[-9,20,14,0,7],[-4,23,14,0,8],[4,19,12,0,9],[8,14,7,0,9]])
  a.curve(pearl,[[-5,25,21,0,-6],[-3,26,23,0,-6],[3,25,22,0,-5],[6,20,18,0,-4]],.52)
  if(!ninja)a.curve(graphite,[[-2,26.5,23.4,0,-6],[.5,26.4,23.4,0,-5.7]],.51)
  a.profile(crimson,9.6,2.2,[[-23,-15],[-18,-11],[-5,-8],[1,-10],[1,-15]],.02)
  a.profile(vermilion,10.5,2.2,[[-19,-14],[-16,-11],[-5,-9],[-3,-10],[-4,-14]],.02)
  a.profile(trim,10.5,3.2,[[-4,-5],[-4,4],[6,8],[10,3],[9,-6],[1,-8]])
  a.tube(joint,[11,0,1],[12.4,0,1],4.2,4.1,12)
  a.tube(alloy,[12.4,0,1],[12.8,0,1],3.4,3.1,12)
  a.tube(trim,[12.8,0,1],[13.2,0,1],2.6,2.4,12)
  a.plate(crimson,-32.4,1.4,[[-3.6,-15],[-2.1,-11],[2.1,-11],[3.6,-15]],.1,0,-.07)
  a.hull(joint,[[-17.8,14,27,0,-1],[-16,18,31,0,-2]])
  a.plate(vermilion,-33,1.2,[[-5,-15],[-4,-12],[4,-12],[5,-15]])
  a.plate(0xff4a4a,-33.75,.75,[[-3,-14],[-2,-12.8],[2,-12.8],[3,-14]])
  a.plate(joint,13.5,3,[[-8,-4],[8,-4],[7,2],[-7,2]])
  for(let i=0;i<2;i++)a.block(alloy,0,-2.5+i*2.3,15,12,1,1.4)
  a.plate(trim,-26,3,[[-5,-9],[-3,-7],[3,-7],[5,-9],[2,-10],[-2,-10]],.08,0,.1)
  a.plate(joint,-27.6,1,[[-3,-9],[3,-9],[2,-9.8],[-2,-9.8]],.08,0,.1)
  a.tube(alloy,[0,-17,0],[0,-18.4,0],6.3)
  a.tube(gap,[0,-18.4,0],[0,-18.8,0],4.8)
  for(let j=0;j<4;j++)a.block(joint,0,-17,-15-j*4,15-j,1.5,1.9)
  return a
}

function backpack(ninja:boolean) {
  const a=new Armor()
  a.hull(joint,[[-17,32,15],[-7,44,19],[13,43,18],[17,34,15]])
  a.hull(ninja?pearl:navy,[[-18,21,10,0,9],[2,37,17,0,9],[17,31,13,0,7],[22,20,9,0,5]])
  a.hull(ninja?satin:cobalt,[[-9,10,12,0,13],[2,18,16,0,13],[18,15,14,0,11],[24,6,9,0,8]])
  a.tube(alloy,[0,6,17],[0,6,21],5.2,4.6,16)
  a.tube(gap,[0,6,21],[0,6,22],3.7,3.3,16)
  a.tube(ninja?vermilion:sensor,[0,6,22],[0,6,22.3],1.9,1.8)
  for(const s of [-1,1]) {
    const panel=flank(a,s)
    a.hull(ninja?black:cobalt,[[-19,7,12,s*16,8],[-6,16,20,s*17,11],[12,17,21,s*17,10],[20,13,14,s*16,8],[23,8,10,s*16,7]])
    panel(ninja?vermilion:navy,19,6,[[9,16],[14,20],[24,15],[24,-1],[11,-4]],-.05)
    panel(gap,22,2,[[11,15],[14,17],[22,14],[22,.3],[12,-1]],-.05)
    for(let i=0;i<4;i++)a.block(ninja?crimson:alloy,s*16.6,1.6+i*3.5,22.2,9,1.4,2)
    panel(ninja?satin:0x2160cb,19,4,[[9,17],[15,22],[24,18],[24,14],[15,18],[10,15]],-.05)
    panel(ninja?graphite:navy,19,4,[[24,14],[26,12],[25,0],[22,-4],[23,7]],-.05)
    a.mark(ninja?joint:pearl,1,s*16.9,18.8,20.48,6,1.4,-.05*s)
    a.tube(alloy,[s*8,12,15],[s*8,-8,16],1.5,1.8)
    a.tube(joint,[s*8,12,15],[s*8,4,15.4],2.1)
    panel(ninja?pearl:ice,17,4,[[10,-6],[22,-4],[20,-14],[15,-19],[12,-15]])
    if(!ninja){
      a.hull(cobalt,[[-33,2,4,s*6,9],[-15,8,9,s*6,12],[12,7,13,s*6,10],[24,4,6,s*6,7]])
      a.tube(alloy,[s*24,-7,6],[s*24,-7,16],6)
      a.tube(crimson,[s*24,-7,16],[s*24,-7,19],4)
    }else{
      a.hull(pearl,[[7,9,15,s*16,2],[20,13,20,s*16,2],[25,10,16,s*16,1]])
      a.hull(vermilion,[[19,8,16,s*16,4],[24,8,18,s*16,3],[26,7,11,s*16,2]])
    }
  }
  a.plate(ninja?pearl:navy,18,4,[[-7,19],[7,19],[6,12],[0,9],[-6,12]],.1,0,-.035)
  a.mark(ninja?joint:pearl,0,0,15.24,19.72,10.8,2.66,0,-.035)
  a.plate(ninja?black:navy,19,4,[[-6,1],[6,1],[4,-7],[-4,-7]])
  a.plate(gap,21,2,[[-4,0],[4,0],[3,-5],[-3,-5]])
  for(let j=0;j<2;j++)a.block(alloy,0,-1-j*2,22,6,1,1.4)
  a.recess(0,-5,1,23)
  a.recess(0,0,0,23,.31)
  return a
}

function binders(red:boolean) {
  const a=new Armor()
  if(red){
    a.plate(crimson,0,7,[[0,5],[14,10],[64,7],[73,4],[103,3],[103,-3],[73,-4],[65,-7],[18,-9],[0,-4]])
    a.plate(vermilion,0,10,[[7,2],[21,8],[63,6],[72,2],[66,-4],[38,-6],[10,-5]])
    a.plate(0xff5d45,0,11,[[19,4],[61,3],[54,1],[19,2]])
    a.plate(vermilion,0,8,[[73,2],[102,2],[102,-1],[74,-2]])
  }else{
    a.plate(ice,0,6,[[0,5],[33,10],[103,9],[136,-2],[111,-9],[39,-10],[0,-5]])
    a.plate(pearl,0,8,[[3,3],[34,9],[99,8],[117,-1],[99,-7],[40,-8],[7,-4]])
    a.plate(satin,0,8,[[101,8],[136,-2],[119,-1]])
    a.plate(pearl,0,8,[[119,-2],[135,-2],[111,-8],[102,-7]])
    a.plate(ice,0,9,[[37,6],[45,7],[37,2],[19,1]])
    a.plate(satin,0,9,[[44,-4],[92,-2],[102,-5],[54,-6]])
    a.plate(alloy,0,9,[[28,9],[29,9],[33,-9],[32,-9]])
    a.plate(alloy,0,8.9,[[43,6],[91,5],[98,1],[91,4],[42,5]])
    a.plate(ice,0,9,[[103,5],[119,-2],[110,-6],[117,-2]])
    a.plate(joint,0,10,[[4,4],[23,7],[26,1],[11,-3],[3,-3]])
    a.plate(navy,0,11,[[5,3],[22,6],[24,2],[11,-2],[4,-2]])
  }
  for(const s of [-1,1]){
    if(red){
      a.plate(0xd91126,5.5*s,1.6,[[12,1],[26,6],[57,5],[66,2],[54,-1],[23,-3]],.09)
      a.plate(0xff4e35,6.2*s,1.2,[[22,4],[56,4],[59,3],[27,2]])
      a.plate(crimson,5.1*s,2,[[54,-3],[64,1],[68,1],[61,-4]])
      a.mark(pearl,2,30,-.35,6.53*s,11,2.36)
      a.plate(gap,4.2*s,2,[[72,3],[81,3],[81,-2],[74,-2]])
      for(let j=0;j<3;j++)a.block(alloy,75+j*2.2,0,5.3*s,.92,4,1)
      a.plate(vermilion,4*s,2,[[83,3],[101,3],[107,0],[101,-3],[83,-3]])
    }else{
      a.plate(satin,4.3*s,2,[[32,7],[51,8],[69,4],[56,2],[39,2]])
      a.plate(pearl,5.1*s,1.9,[[37,7],[50,7],[63,4],[55,3],[42,3]])
      a.plate(alloy,4.4*s,1.7,[[36,-6],[67,-5],[90,1],[92,0],[69,-6]])
      a.plate(pearl,4.8*s,1.8,[[38,-4],[70,-4],[89,2],[79,3],[60,.2],[40,.6]])
      a.plate(satin,4.5*s,1.6,[[70,7],[101,7],[113,0],[100,4],[90,3]])
      a.plate(joint,4.8*s,1.4,[[101,6],[103,5],[111,-.3],[103,-5],[108,-.3]])
      a.plate(vermilion,5.2*s,1.4,[[117,2],[133,-2],[123,-4],[118,-3],[126,-2]])
      a.plate(ice,4.5*s,1.8,[[29,6],[31,6],[35,-6],[33,-6]])
      a.mark(joint,0,53,-1.6,5.93*s,12.4,3.1)
      a.mark(crimson,2,87,5.48,5.48*s,10,2.15)
      a.mark(ice,1,15,2.8,5.77*s,8,2)
    }
  }
  a.tube(alloy,[0,0,-5],[0,0,5],5)
  a.tube(joint,[0,0,5],[0,0,6.4],4)
  a.tube(gold,[0,0,6.4],[0,0,6.9],2.6,2.4)
  a.tube(joint,[0,0,6.9],[0,0,7.4],1.6,1.45)
  return a
}


// Shape the armor before baking. Leave joint spacing along the limb,
// sockets and the sole plane intact so flight and deck contacts still agree.
type ArmorFit = Record<string, readonly [number, number, number?]>
const wingFit: ArmorFit = {
  waist:[.90,.87], chest:[.93,.90,.96], pack:[.87,.83], shoulder:[.91,.77,.94],
  arm:[.87,.88], elbow:[.84,.85], hand:[.94,.95], rail:[.93,.9],
  thigh:[.94,.91], knee:[.90,.90], boot:[.91,.92], head:[.87,.86,.85],
}

// The center and diameter of the luminous throat in the tilted engine frame.
export function mechPorts(ninja:boolean) {
  return [-1,1].map(s=>[s*(ninja?17:6.6),-8,0,ninja?7:9])
}

export function buildMechHull(ninja:boolean, surface:Texture|null=null, wing=false) {
  const material=new MeshStandardMaterial({map:surface,transparent:true,vertexColors:true,metalness:.22,roughness:.52})
  const frame=new Group()
  frame.name='mech'
  const part=(armor:Armor,name:string,parent:Object3D,x=0,y=0,z=0)=>armor.mount(parent,name,x,y,z)
  const belt=wing?tallFrame.belt:14
  part(wing ? wingWaist() : hips(ninja),'waist',frame,0,belt)
  const chest=part(wing ? wingChest() : torso(ninja),'chest',frame,0,belt)
  if(!ninja && !wing)part(breastplate(),'hatch',chest,0,33,-27)
  part(wing ? wingHelmet() : helmet(ninja),'head',chest,0,wing?tallFrame.neck:66)
  const pack=part(backpack(ninja),'pack',chest,0,wing?30:45,wing?19:21)
  const jets=new Armor()
  for(const [x,y,z,d] of mechPorts(ninja)){
    jets.tube(joint,[x,6,z],[x,y,z],d*.51,d*.7,14)
    jets.tube(alloy,[x,y+3,z],[x,y-.1,z],d*.69,d*.7,14)
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      jets.tube(joint,[x+d*.58*Math.cos(a),y+5,z+d*.58*Math.sin(a)],
        [x+d*.69*Math.cos(a),y,z+d*.69*Math.sin(a)],.43,.43,5)
    }
    jets.tube(joint,[x,y+.3,z],[x,y-.12,z],d*.64,d*.62,20)
    jets.tube(0x28b5fe,[x,y-.12,z],[x,y-.22,z],d*.57,d*.57,20)
    jets.tube(gap,[x,y,z],[x,y-.3,z],d*.55)
    jets.tube(0x51edff,[x,y-.3,z],[x,y-.5,z],d*.43,d*.42,16)
    jets.tube(0xcbfbff,[x,y-.5,z],[x,y-.6,z],d*.26,d*.24,16)
  }
  part(jets,'engines',pack,0,ninja?-11:-6,ninja?16:21).rotation.x=-.71
  if(!ninja && !wing) {
    const halo=new Armor()
    halo.corona(amber)
    part(halo,'halo',pack,0,-8,-18)
  }
  for(const s of [-1,1]){
    const side=new Group()
    side.scale.x=s
    side.name='side'+s
    chest.add(side)
    const shoulderX=wing ? 30 : ninja ? 37 : 35
    const shoulderY=wing ? 34 : 48
    part(wing ? wingShoulder() : pauldron(ninja),'shoulder',side,shoulderX,shoulderY)
    const arm=part(wing ? wingArm() : upperArm(ninja),'arm',side,shoulderX,shoulderY-1)
    const elbow=part(wing ? wingCuff() : forearm(ninja),'elbow',arm,0,-32)
    const fist=part(hand(),'hand',elbow,0,-32)
    if(wing)part(wingRail(),'rail',fist)
    const hip=new Group()
    hip.scale.x=s
    frame.add(hip)
    hip.name='hip'+s
    const leg=part(wing ? wingThigh() : thigh(ninja),'thigh',hip,wing?11:14,wing?tallFrame.hip:13)
    const knee=part(wing ? wingShin() : shin(ninja),'knee',leg,0,wing?-tallFrame.thighLength:-48)
    part(wing ? wingBoot() : foot(ninja),'boot',knee,0,wing?-tallFrame.shinLength:-55)
    if(!ninja){
      const root=new Group()
      root.name='hinge'+s
      root.scale.x=s
      root.position.set(s*24,-7,9)
      pack.add(root)
      if(wing){
        const arch=part(wingArch(),'arch',root,0,9,3)
        part(wingFan(),'fan',arch,59,26,2)
        part(wingMantle(),'mantle',root,-11,4,16)
      }else{
        part(binders(false),'upper',root,0,3,-8)
        part(binders(true),'middle',root,0,0,-1)
        part(binders(false),'lower',root,0,-3,6)
      }
    }
  }
  return packMech(frame,material,wing ? wingFit : undefined)
}

export function packMech(frame:Group,material:MeshStandardMaterial,armorFit?:ArmorFit) {
  // All panels on one pivot have a single rigid transform. Pack both sides
  // into one draw while retaining the pivot tree for ports and animation.
  const panels:BufferGeometry[]=[]
  frame.updateMatrixWorld(true)
  frame.traverse(bone=>{
    const panel=bone.userData.panel as BufferGeometry | undefined
    if(!panel)return
    delete bone.userData.panel
    const fit=armorFit?.[bone.name]
    if(fit)panel.scale(fit[0],fit[2]??1,fit[1])
    const index=panel.index!.array
    if(bone.matrixWorld.determinant()<0){
      panel.userData.flipMarks=true
      for(let i=0;i<index.length;i+=3){
        const temp=index[i+1]; index[i+1]=index[i+2]; index[i+2]=temp
      }
    }
    bone.userData.pivot=panels.length
    panel.setAttribute('mechPivot',new Uint8BufferAttribute(new Uint8Array(panel.attributes.position.count).fill(panels.length),1))
    const light=new Uint8Array(panel.attributes.position.count)
    const finish=new Uint8Array(light.length)
    const paint=panel.attributes.color
    for(let i=0;i<light.length;i++){
      const r=paint.getX(i), g=paint.getY(i), b=paint.getZ(i)
      // Separate bare metal and gilding from the lacquered outer shells.
      if((r>.7 && b<.12 && g>.25) || (r<.19 && g<.26 && b<.36 && g>r*1.23))finish[i]=1
      if(bone.name==='halo')light[i]=3
      else if(bone.name==='hand')light[i]=2
      else if(paint.getY(i)>.51 && paint.getX(i)<.15)light[i]=1
    }
    panel.setAttribute('mechLight',new Uint8BufferAttribute(light,1))
    panel.setAttribute('mechFinish',new Uint8BufferAttribute(finish,1))
    panels.push(panel)
  })
  unwrapArmor(panels)
  for(const panel of panels)if(panel.userData.flipMarks){
      // The second half shares the porcelain charts. Only reverse the
      // stencils, which are unique to the first 92 rows of the atlas.
      const uv=panel.attributes.uv
      for(let i=0;i<uv.count;i++)if(uv.getY(i)>.004 && uv.getY(i)<.056){
        const u=uv.getX(i)*SUIT_ATLAS_SIZE
        uv.setX(i,(310+600*Math.floor(u/300)-u)/SUIT_ATLAS_SIZE)
      }
  }
  // Blend the corona over the completed armor. Otherwise its transparent
  // edge can write depth before a shin and cut a hole through the pilot.
  const ring=panels.findIndex(panel=>panel.name==='halo')
  if(ring>=0)panels.push(...panels.splice(ring,1))
  const geometry=mergeGeometries(panels)
  geometry.boundingSphere=new Sphere(new Vector3(),frame.getObjectByName('saber') ? 360 : armorFit ? 295 : 225)
  const model=new Group()
  model.add(frame,new Mesh(geometry,material))
  return model
}
