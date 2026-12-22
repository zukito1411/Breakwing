import { guard, foil, cockpit, turbine, cuirass, finishFrame, blastDoor } from './fleetFoundry'
import { justiceFrame, lifterDepth } from './justiceArmor'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Group, Mesh, MeshStandardMaterial, Sphere, Vector3, Uint8BufferAttribute, type BufferGeometry, type Object3D, type Texture } from 'three'
import { freedomThigh, freedomShin, freedomBoot, freedomArm, freedomRifle, freedomWaist, freedomHipRails, freedomSkirt, freedomWings } from './freedomArmor'
import { godFrame, tallFrame } from './mechStance'
import { wingRail, wingWaist, wingArm, wingCuff, wingShield, wingThigh, wingShin, wingBoot } from './wingArmor'
import * as spiegel from './spiegelArmor'
import { Armor, unwrapArmor, SUIT_ATLAS_SIZE } from './mechArmor'

// Match the rear drawings in art/source-ships and the release and launch
// poses in public/assets/ships/sideview. Pivot dimensions are in hull units.
const pearl=0xf6f8fc, ice=0xb1c2d7, satin=0xd4deeb, alloy=0x73849e, joint=0x303e52, gap=0x101627
const black=0x343847, graphite=0x505a70, vermilion=0xe11832, crimson=0x980e29
const carbon=0x202333, gunmetal=0x424b62, bevel=0x727f9b, brass=0xb46114
const navy=0x142f77, gold=0xffc02b, amber=0xffdc62
const ultramarine=0x124487, midnight=0x0c2551, enamel=0x1151a0, ruby=0xd90926

// Build the two halves across the same centerline, including the rake of
// the plate. Local -Z faces the pilot's line of sight.
function flank(a:Armor,s:number){
  return (tint:number,z:number,depth:number,path:[number,number][],rake=0,tilt=0)=>
    a.plate(tint,z,depth,path.map(([x,y])=>[s*x,y]),.1,s*rake,tilt)
}

// On both skirts the dark line is a groove in the blue skin. The thin
// outside lip and the wider central ridge end together at the bevel.
const skirtCreases:[number,number,number][]=[
  [0,.23,midnight],[.07,.65,enamel],[.38,1,ultramarine],[.61,.86,gap],
  [.68,.54,joint],[.79,.51,midnight],[.84,.80,0x1f58a2],[.95,.64,midnight],[1,.18,midnight],
]

function hips() {
  const a=new Armor(1.46)
  a.hull(joint,[[-12,29,22],[4,42,30],[15,32,25]])
  // The belt follows the pelvis while the red abdominal shells telescope
  // inside the lower chest. The dark spine remains covered on a deep lean.
  a.curve(joint,[[7,28,24],[15,23,21],[26,22,20],[35,24,20]],.69)
  a.hull(crimson,[[11,24,21],[14,26,23],[19,23,22],[25,26,24]],.42)
  a.hull(ruby,[[13,25,22],[14,27,24],[20,24,23],[24,26,24]],.35)
  a.plate(vermilion,-12.25,1.3,[[-7,15],[0,13],[7,15],[5,19],[0,21],[-5,19]])
  a.hull(joint,[[11,26,9,0,11],[14,26,10,0,12],[23,25,10,0,11],[30,24,10,0,9]])
  a.plate(navy,17,4,[[-13,26],[13,26],[15,17],[8,14],[-8,14],[-15,17]])
  a.plate(joint,19,2,[[-8,18],[8,18],[6,12],[-6,12]])
  a.plate(pearl,18.7,2.7,[[-14,11],[14,11],[17,7],[15,4],[-15,4],[-17,7]])
  a.hull(pearl,[[3,42,31],[8,46,33],[12,42,32]],.32)
  a.plate(satin,16,4,[[-8,9],[8,9],[6,-4],[2,-9],[-6,-6]])
  a.plate(pearl,18,2,[[-6,8],[6,8],[5,-4],[1,-7],[-5,-5]])
  for(const s of [-1,1]){
    const panel=flank(a,s)
    // Vented upper corners curl over the skirt pivots. Keep the white
    // inner point clear of the central keel when viewed from above.
    a.hull(satin,[[3,9,26,s*17],[9,10,31,s*17],[12,8,24,s*16]])
    panel(ice,-17.5,3.4,[[4,10],[13,14],[21,10],[20,5],[14,0],[10,-13],[6,-6]],.105)
    panel(pearl,-19.9,2.4,[[4.5,10],[13,13.6],[20.6,10],[19,5],[13,0],[10,-12],[6,-5]],.105,.08)
    panel(satin,-21.25,.7,[[8,8],[10.5,9],[11,2],[10,-8]],.105,.08)
    panel(alloy,-21.62,.35,[[9.7,5],[10.3,5.7],[10,-5],[9.7,-3]],.105,.08)
    for(let j=0;j<2;j++){
      const y=5.1+j*2.7
      panel(ice,-21.4,.8,[[12.3,y],[17.3,y+.8],[17.5,y+2.9],[12.3,y+2.1]],.105,.08)
      panel(graphite,-21.93,.42,[[12.9,y+.5],[16.9,y+1.2],[17,y+2.45],[12.9,y+1.7]],.105,.08)
    }
    a.mark(ruby,1,s*15,11.1,-18.94,3.1,.68,s*.105,.08)
    // Each short grip seats in a socket on the side skirt. Use one
    // axis for the pommel and grip rings so they meet in profile.
    a.hull(satin,[[-16,3,12,s*29,3],[-9,6,17,s*26,2],[6,9,22,s*22],[11,6,16,s*21]])
    panel(pearl,-9.2,3.5,[[18,8],[24,8],[30,-15],[25,-12],[20,-5]],.055,.14)
    panel(ice,-11,.67,[[22,5],[23.7,6],[29,-13],[26.5,-10]],.055,.14)
    a.tube(satin,[s*27,-11,-10],[s*22,6,-10],2,2.4,10)
    a.profile(pearl,23.85*s,2,[[3,9],[-8,9],[-10,2],[-6,-8],[2,-15],[9,-8],[10,5]],-.08*s,-.31*s)
    a.profile(alloy,25*s,.6,[[-8.4,4],[-4,1],[6,-1],[6,-1.65],[-4,.4],[-8.1,3]],-.08*s,-.31*s)
    a.profile(ruby,25.14*s,.54,[[2,-9],[5,-6],[5,-7],[2.5,-10]],-.08*s,-.31*s)
    const grip=(t:number):[number,number,number]=>[s*(22+7*t),6-3*t,-9-13*t]
    a.tube(ice,grip(0),grip(.38),2.98,2.58)
    a.tube(pearl,grip(.32),grip(1),2.16,1.95)
    for(const t of [.42,.57,.72,.94])a.tube(ice,grip(t),grip(t+.034),2.26,2.26)
    a.tube(graphite,grip(1),grip(1.04),1.8,1.56)
    panel(pearl,14.6,5,[[3,11],[20,11],[21,2],[7,-4]])
    a.foldedPanel([[7,5*s,18*s,16,14,3.3],[-8,6*s,18*s,17,16,3],
      [-27,6*s,15*s,18.5,17,2.1],[-39,5*s,6*s,20,20,.8]],skirtCreases,navy)
    panel(pearl,19,2.2,[[4,11],[18,11],[17,5],[6,2]],-.08)
  }
  a.hull(satin,[[-29,2,3,0,-26],[-21,9,5,0,-24],[0,15,8,0,-18],[13,12,7,0,-16]],.4)
  a.foldedPanel([[13,-5.5,5.5,-17,-17,-4],[8,-7.7,7.7,-18,-18,-5],[-6,-8,8,-20.4,-20.4,-5.4],
    [-21,-5.4,5.4,-24,-24,-4],[-29,-1.1,1.1,-27,-27,-2.2]],
    [[0,.25,ice],[.11,.73,satin],[.5,1,pearl],[.89,.73,satin],[1,.25,ice]],ice)
  a.foldedPanel([[11,-3.7,3.7,-20,-20,-3.5],[8,-5.1,5.1,-21,-21,-4.6],
    [-3,-5.4,5.4,-22.75,-22.75,-4.65],[-10,-.46,.46,-25.2,-25.2,-2.9]],
    [[0,.36,crimson],[.12,.75,ruby],[.5,1,vermilion],[.88,.75,crimson],[1,.36,crimson]],crimson)
  for(const s of [-1,1]){
    const panel=flank(a,s)
    panel(ice,-25.5,.61,[[.1,-24],[4,-18],[5,-12],[4,-19]],.38,.11)
    panel(alloy,-25.9,.44,[[.3,-24],[4,-18.6],[4,-19.2],[.3,-24.6]],.38,.11)
  }
  a.hull(pearl,[[-8,7,8,0,17],[8,12,11,0,17],[14,8,8,0,15]])
  a.recess(0,14,0,25)
  return a
}

function upperArm() {
  const a=new Armor()
  a.tube(joint,[0,3,0],[0,-32,0],6.5)
  a.curve(pearl,[[-25,12,13,0,1],[-22,15,16],[-13,17,18],[-8,15,16],[-4,12,14]],.69)
  a.plate(satin,-6,6,[[-7,-11],[-7,-20],[-3,-24],[.5,-21],[5,-24],[7,-15],[4,-11]])
  a.plate(pearl,-9.2,2,[[-6,-10],[4,-9],[7,-17],[4,-21],[1,-20],[-5,-23]])
  a.plate(satin,-10.36,.7,[[-5,-20],[-.9,-18],[5,-19],[.5,-19],[-4.8,-21]])
  a.plate(graphite,-7.8,2,[[-5,-23],[4,-21],[6,-28],[2,-31],[-4,-29]])
  a.plate(carbon,-9.1,1.3,[[-3,-23],[3,-22],[3,-27],[1,-30],[-2,-28]])
  for(const s of [-1,1]){
    a.tube(alloy,[s*3.8,-21,-8.6],[s*3.8,-28.5,-8.6],.95,.85,8)
    a.profile(ice,s*8.1,1.7,[[-4,-10],[6,-11],[6,-19],[2,-23],[-5,-19]])
    a.profile(pearl,s*9,1.5,[[-4,-12],[5,-11],[4,-18],[1,-21],[-4,-19]])
    a.plate(ruby,6*s,3,[[6,-11],[8,-8],[10,-10],[8,-16],[6,-14]])
  }
  a.mark(gunmetal,3,1,-16,-10.36,5,1.05)
  a.tube(gap,[-7,-32,0],[7,-32,0],6.6)
  a.tube(graphite,[7,-32,0],[8,-32,0],5,4)
  a.tube(alloy,[8,-32,0],[8.2,-32,0],2.6)
  a.hull(joint,[[-34,9,13],[-29,12,16],[-23,10,14]])
  a.recess(0,-4,0,20,.65)
  a.recess(0,-30,0,13,.31)
  return a
}

function forearm() {
  const a=new Armor()
  a.tube(joint,[0,-6,0],[0,-34,0],6.3)
  // The forearm is the white inner sleeve. A dark blue dorsal rail
  // runs over the wrist, with a pair of separate gold claws on its flanks.
  a.curve(pearl,[[-31,12,14,-1],[-26,15,17,-1],[-13,17,19,-1],[-6,13,16]],.61)
  a.hull(satin,[[-32,13,14,-1],[-29,15,17,-1],[-26,15,16,-1]])
  a.hull(midnight,[[-35,5,11,7],[-29,12,18,5],[-13,18,23,4],[-5,15,21,5],[1,8,12,6,1]])
  a.hull(ultramarine,[[-34,6,10,8],[-22,15,19,7],[-7,16,24,6],[3,11,14,6,1],[16,4,5,7,4],[21,1,2,6,5]])
  for(const s of [-1,1]){
    const p=(color:number,z:number,d:number,path:[number,number][])=>a.plate(color,z*s,d,path)
    p(midnight,10.2,3,[[-5,-12],[2,1],[7,16],[10,0],[14,-10],[10,-29],[5,-34],[3,-20],[-4,-18]])
    p(ultramarine,11.5,2,[[-4,-12],[2,1],[7,15],[9,1],[13,-10],[9,-28],[5,-31],[4,-19],[-3,-17]])
    p(enamel,12.5,.9,[[-3,-10],[7,14],[5,1],[2,-8]])
    p(midnight,12.6,2,[[-5,-13],[2,-8],[11,-10],[11,-14],[5,-18],[-4,-16]])
    p(enamel,13.6,1.4,[[-5,-13],[2,-9],[10,-11],[9,-13],[5,-16],[-4,-15]])
    p(midnight,14.4,.55,[[-3,-12.6],[2,-10.4],[6,-11.7],[1,-11.5]])
    p(ultramarine,10.9,2.7,[[-3,-17],[5,-18],[6,-23],[1,-32],[-3,-28],[-5,-21]])
    p(enamel,12.15,1.1,[[-3,-18],[2,-19],[3,-24],[0,-29],[-2,-26]])
    p(midnight,12.9,.75,[[-2,-20],[2,-21],[2,-22.4],[-2,-21.6]])
    p(ultramarine,9.5,4,[[4,-25],[11,-27],[10,-37],[5,-34],[2,-30]])
    p(enamel,11.6,1.1,[[6,-28],[10,-29],[9,-35],[6,-33]])
    // A stepped knuckle and a long bevel on each gold blade.
    p(brass,5.6,5.4,[[10,-1],[14,2],[19,-4],[20,-15],[17,-28],[13,-22],[11,-12]])
    p(gold,7.5,3.5,[[11,-.4],[14,1.3],[18.5,-4.3],[19.5,-15],[17,-27],[14,-20],[12.8,-10]])
    p(amber,9.38,.7,[[11.7,-.3],[14,1],[16,-6],[17.2,-25],[14.3,-17],[13.2,-6]])
    p(0xe59019,9.37,.68,[[14.3,.6],[18.3,-4.5],[19,-14],[17.4,-25],[16.3,-6]])
    a.profile(brass,19.15,1.7,[[s*3,-5],[s*6,-2.1],[s*9,-7],[s*9.6,-18],[s*6,-27],[s*3.6,-19]],0,.088)
    a.profile(gold,20,1.2,[[s*3.2,-5.3],[s*6,-2.6],[s*8.6,-7],[s*9,-18],[s*6,-26],[s*4,-18]],0,.088)
    a.profile(amber,20.66,.46,[[s*5.9,-3.7],[s*7.7,-7],[s*7.9,-17],[s*6,-25],[s*6.5,-16]],0,.088)
    a.mark(satin,3,3.4,-14.1,14.38*s,6,1.19)
    a.mark(ice,1,7.7,-30,12.24*s,2.7,.7)
  }
  a.hull(midnight,[[-26,5,10,12],[-19,9,14,12],[-6,10,16,12],[1,6,12,12],[4,3,8,12]])
  a.profile(enamel,16,2,[[-4,-9],[0,-1],[4,-8],[2,-18],[0,-22],[-2,-18]])
  a.profile(ultramarine,17,1,[[-2,-8],[0,-3],[2,-8],[1,-16],[0,-20],[-1,-16]])
  a.recess(0,-2,0,17)
  return a
}

function hand(gilded=false, armored=false){
  const graphite=gilded?gold:0x505a70, joint=gilded?brass:0x303e52
  const a=new Armor()
  if(armored){
    // Kiln Titan punches with four independent hammer faces. The bronze
    // knuckle rail follows the fist, leaving the forearm free to extend.
    a.profile(midnight,6.12,4.25,[[-7,-3],[-5,.6],[5,.6],[7,-3],[7,-10],[-7,-10]])
    a.profile(vermilion,8.3,1.88,[[-6.1,-3],[-4,-.3],[4,-.3],[6.1,-3],[5,-9],[-5,-9]])
    a.profile(brass,9.31,.85,[[-4,-6.6],[0,-1.14],[4,-6.6],[0,-4.4]])
    for(let i=0;i<4;i++){
      const z=(i-1.5)*3.53, y=-10.62+Math.abs(i-1.5)*.66
      a.hull(brass,[[y-4.52,4.81,2.8,4.72,z],[y-3.2,6.14,3.24,4.8,z],[y+2.33,4.6,3.11,5.67,z]])
      a.block(gold,5.1,y-3,z,5.84,3.36,2.94)
      a.block(amber,7.62,y-2.9,z,1.27,2.04,1.94)
    }
  }
  a.tube(gap,[0,1,0],[0,-5,0],5.4)
  a.curve(joint,[[-10,10,12],[-6,12,14],[-2,10,12]],.55,12)
  if(gilded){
    a.curve(satin,[[-12,3,10,5],[-10,5.2,15,5],[-4,5.5,16,5],[-1,4,12,5]],.52)
    a.profile(pearl,7,2,[[-7,-4],[-5,-1],[6,-2],[7,-8],[3,-11],[-6,-10]])
    a.plate(pearl,-7.5,2,[[1,-3],[6,-2],[7,-10],[2,-9]])
    a.profile(alloy,8,.5,[[-5,-9],[-4,-8],[3,-9],[2,-9.5]])
  }else a.hull(graphite,[[-9,4,13,4.3],[-5,5,15,4],[-2,3,10,4]])
  for(let i=0;i<4;i++){
    const z=i*3.35-5, y=-9+Math.abs(i-1)*.57
    a.curve(graphite,[[y-4,4,2.55,1,z],[y-3,7,3.1,1,z],[y,8,3,1,z],[y+1,6,2.6,1,z]],.58,8)
    a.block(joint,-3,y-2,z,4.6,4,2.9)
    a.block(black,-4,y+1,z,3.5,2.5,2.8)
    if(armored){
      a.block(gunmetal,3.1,y-2.3,z,4.8,2.9,2.74)
      a.block(bevel,4.9,y-1.2,z,1.94,1.45,2.54)
    }
  }
  a.tube(graphite,[-4,-4,-5],[-7,-8,-3],2.5,2.2,8)
  a.tube(joint,[-7,-8,-3],[-6,-9,1],2.4,2,8)
  return a
}

function thigh() {
  const a=new Armor(1.55)
  a.tube(joint,[0,1,0],[0,-49,0],7.7)
  a.curve(pearl,[[-45,15,17],[-40,20,21],[-31,23,24,0,1],[-21,24,26,0,1],[-12,22,23],[-5,17,17]],.77,20)
  a.curve(satin,[[-44,14,11,0,2],[-39,18,15,0,4],[-32,19,16,0,5],[-18,16,17,0,5]],.8)
  a.curve(joint,[[-47,13,16],[-41,17,19],[-39,16,17]],.7)
  a.tube(joint,[-10,-48,0],[10,-48,0],8.6)
  a.tube(alloy,[10,-48,0],[11,-48,0],5.6,4.7)
  a.tube(graphite,[11,-48,0],[11.5,-48,0],3)
  // Overlapping tassets travel with the corresponding hip during a kick.
  // A single thin shell on each thigh. The tip converges toward the
  // inside knee and stands off the thigh just enough for a bent leg.
  a.hull(joint,[[-4,8,7,0,-12],[2,10,10,0,-12],[5,8,8,0,-12]])
  a.foldedPanel([[5,-7.5,5,-17.4,-15.6,-3.3],[-5,-9,7,-17.5,-16,-3.1],
    [-17,-9.5,6.5,-18,-16.6,-2.5],[-27,-10,4.7,-19.2,-17.6,-2.15],
    [-34,-10.7,-.8,-20.1,-18.9,-1.55],[-40.5,-10,-8.8,-20.83,-20.6,-.77]],skirtCreases,midnight)
  // The inset lines and registration marks travel with the thigh.
  a.plate(midnight,-20.32,.41,[[-7.5,-15.5],[-3,-18],[-.1,-17.6],[-3,-18.6],[-7.5,-16.2]],.06,.014)
  a.plate(enamel,-20.54,.25,[[-8.4,-28],[-3,-33],[-7,-31],[-8.5,-30]],.08,-.03,.012)
  a.mark(satin,3,-4.3,-24,-20.94,4.6,1.06,.035,.075)
  a.mark(ruby,1,-5.5,-25.25,-20.98,2.2,.68,.035,.075)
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

function shin() {
  const a=new Armor(1.55), shell=pearl, trim=satin
  a.tube(joint,[0,-53,0],[0,-1,0],7)
  a.curve(trim,[[-54,19,23,0,1],[-48,18,23],[-38,15,18],[-31,15,19],[-21,18,24,0,1],[-9,20,23,0,2]],.64)
  a.curve(shell,[[-35,14,17,0,1],[-28,19,24,0,2],[-20,24,30,0,3],[-13,26,34,0,4],[-8,25,32,0,5],[.5,19,21,0,5],[6,16,14,0,3]],.76,20)
  a.curve(trim,[[-32,5,6,0,9],[-26,12,12,0,11],[-17,16,13,0,14],[-10,17,13,0,15],[-5,15,10,0,14],[1,9,7,0,12]],.74)
  a.plate(joint,22.8,3,[[-6,-10],[6,-10],[4,-21],[-4,-21]],.1,0,.18)
  for(let j=0;j<3;j++)a.block(alloy,0,-18+j*3,21.7+j*.55,8+j,1.15,2)
  a.curve(pearl,[[-52,16,16,0,-5],[-45,15,15,0,-4],[-35,13,14,0,-4],[-25,16,17,0,-5],[-17,16,17,0,-5]],.78)
  a.curve(joint,[[-22,5,4,0,-10],[-16,12,10,0,-9],[-5,17,12,0,-9],[5,16,12,0,-9]],.72)
  // Convex kneecap, inset gold crest and white cheek panels. A shallow
  // groove runs from either side of the cap down to the shin.
  a.fairing(0x778699,[[-22,3,0,-14.4,2],[-16,10,0,-17.7,5],[-7,16.6,0,-19,6.5],
    [1,17,0,-18,7],[8,14,0,-16,6],[12,7,0,-12,4]])
  a.fairing(pearl,[[-21.3,2.6,0,-15.2,1.7],[-16,9.45,0,-18.3,5],[-7,15.8,0,-19.7,6.8],
    [1,16.4,0,-19.1,7],[8,13,0,-16.9,6],[12,7,0,-13.5,4]])
  a.plate(brass,-19.6,.85,[[-2.7,8],[2.7,8],[2,5.2],[0,3.8],[-2,5.2]],.1,0,.28)
  a.plate(gold,-20,.6,[[-2.3,7.65],[2.3,7.65],[1.7,5.4],[0,4.2],[-1.7,5.4]],.1,0,.28)
  a.plate(satin,-20.35,.46,[[-1.7,7.15],[1.7,7.15],[0,4.9]],.1,0,.28)
  for(const s of [-1,1]){
    const p=flank(a,s)
    p(satin,-12.3,3,[[5,5],[11.9,-5],[12.6,-12],[6,-24],[2,-26],[6,-16]],.18)
    p(pearl,-14.4,2,[[7,2],[11.5,-7],[12,-12],[6,-22],[2,-24],[6,-15]],.23)
    p(alloy,-16.2,.48,[[7.6,-9],[7.7,-12],[4,-19],[1,-22],[3.7,-18]],.21)
    p(ice,-12.55,.64,[[1,-26],[5,-23],[6,-29],[5,-26],[1,-26.7]],.16)
    p(alloy,-20.65,.43,[[2.5,-11],[3.3,-10],[2,-15],[.8,-17]],.24,-.082)
    p(crimson,-20.04,.36,[[4.4,-8],[4.9,-7.1],[4.7,-9.2],[4.15,-10.5]],.23,-.08)
    a.tube(alloy,[s*6,-24,9],[s*5,-35,7],1.34,1.6,8)
  }
  a.curve(pearl,[[-22,6,5,0,13],[-18,11,8,0,16],[-10,16,10,0,18],[-3,14,8,0,15],[1,9,8,0,12]],.7)
  a.plate(ice,21,2,[[-6,-11],[6,-11],[5,-20],[-5,-20]],.1,0,.19)
  a.plate(joint,22.2,1.2,[[-4,-13],[4,-13],[3,-18],[-3,-18]],.1,0,.19)
  a.mark(vermilion,2,0,-7,23.31,7,1.5)
  // Split calf shell over the ankle actuator and the rear cooling plenum.
  // The high outer calf bulges behind the knee and draws down into
  // a narrow ankle. Keep the diagonal break off the front of the leg.
  a.curve(satin,[[-32,3,6,7,2],[-25,7,14,8,3],[-15,9,23,9,4],
    [-10,8,21,9,5],[-5,5,13,8,4]],.88)
  a.profile(alloy,14.65,.8,[[-6,-17],[4,-15],[10,-11],[9,-13],[4,-16],[-5,-18]],0,.105)
  a.profile(pearl,14.45,1.25,[[-6,-16],[0,-7],[6,-6],[11,-11],[4,-15]],0,.105)
  a.profile(pearl,14.8,1.1,[[-6,-17.8],[5,-16],[10,-13],[7,-21],[0,-26],[-4,-25]],0,.135)
  a.profile(crimson,15,.7,[[0,-24],[4,-20],[4,-21],[1,-24.5]],0,.135)
  a.plate(trim,10.6,3.6,[[-6,-42],[0,-37],[6,-42],[7,-50],[-7,-50]])
  a.plate(joint,12.5,1.5,[[-5,-43],[5,-43],[4,-50],[-4,-50]])
  for(const s of [-1,1])a.tube(alloy,[s*3,-50,13],[s*3,-42,13],1.15,1.2,8)
  a.curve(pearl,[[-54,18,22],[-47,18,21],[-41,15,20],[-33,14,17]],.75)
  a.tube(joint,[-11,-55,0],[11,-55,0],5)
  a.tube(ice,[10,-55,0],[12,-55,0],4,3)
  // A continuous greave below the kneecap, split into recessed ankle flutes.
  a.fairing(pearl,[[-52,14,0,-13.9,3.4],[-45,14,0,-12.7,3],[-36,12.6,0,-11.5,2.2],
    [-27,15,0,-13.2,3],[-23,14,0,-14.7,3.5]])
  for(const s of [-1,1]){
    const p=flank(a,s)
    p(ice,-7.71,.47,[[2.5,-35],[4.9,-39],[5.6,-46],[4.8,-45],[4.45,-39]],.21,.126)
  }
  a.mark(graphite,2,0,-44,-12.78,4.5,1.12,0,.13)
  a.recess(0,-4,-9,22,.46)
  a.recess(0,-36,6,17,.3)
  a.recess(0,-55,0,15,.4)
  return a
}

function foot() {
  const a=new Armor(), shell=pearl, trim=ice
  // Narrow the toe by sweeping the forward section away from the heel.
  a.hull(crimson,[[-17.6,17,44,0,-10],[-16,20,49,0,-10.5],[-15,20,49,0,-10.5]],.49)
  a.hull(ruby,[[-15,20,37,0,-16.5],[-12.3,19,36,0,-16.5],[-10,18,31,0,-14.5],
    [-7,17,25,0,-13],[-3,16,18,0,-10]],.47)
  a.hull(vermilion,[[-15,19,16,0,6],[-13,21,16,0,6],[-6,21,15,0,6],[-4,15,13,0,6]])
  a.hull(joint,[[-11,13,24,0,-15],[-8,16,25,0,-12],[-1,17,20,0,-8],[4,14,11,0,-5]])
  a.hull(shell,[[-10,10,8,0,-23],[-7,12,11,0,-19],[1,15,14,0,-12],[5,14,11,0,-6]])
  a.hull(trim,[[-9,20,14,0,7],[-4,23,14,0,8],[4,19,12,0,9],[8,14,7,0,9]])
  a.curve(pearl,[[-5,25,21,0,-6],[-3,26,23,0,-6],[3,25,22,0,-5],[6,20,18,0,-4]],.52)
  a.profile(crimson,9.6,2.2,[[-23,-15],[-18,-11],[-5,-8],[1,-10],[1,-15]],.02)
  a.profile(vermilion,10.5,2.2,[[-19,-14],[-16,-11],[-5,-9],[-3,-10],[-4,-14]],.02)
  a.profile(trim,10.5,3.2,[[-4,-5],[-4,4],[6,8],[10,3],[9,-6],[1,-8]])
  a.tube(joint,[11,0,1],[12.4,0,1],4.2,4.1,12)
  a.tube(alloy,[12.4,0,1],[12.8,0,1],3.4,3.1,12)
  a.tube(trim,[12.8,0,1],[13.2,0,1],2.6,2.4,12)
  // A swept white instep meets the toe above the red sole. The
  // recessed black ankle band continues around both sides of the boot.
  a.hull(vermilion,[[-18,16,10,0,9],[-15,19,12,0,9],[-10,18,10,0,9]])
  // The instep is a ridged plate all the way to the toe. Its lower
  // rim sits on the red cap so the two sloping faces never cross.
  a.hull(satin,[[-11.2,8,6,0,-28],[-9,13,9,0,-24],[-4,16,11,0,-19],[1,16,10,0,-14]],.48)
  a.foldedPanel([[-1,-7,7,-19,-19,-2.8],[-6,-6.7,6.7,-24.6,-24.6,-3.65],
    [-10,-4.6,4.6,-29.6,-29.6,-2.6],[-11,-3,3,-31,-31,-1.6]],
    [[0,.25,alloy],[.08,.53,satin],[.22,.93,pearl],[.5,1,pearl],[.78,.93,satin],[.92,.53,alloy],[1,.25,alloy]],ice)
  a.plate(ruby,-22.13,.53,[[-1.75,-5.2],[0,-3.6],[1.75,-5.2],[0,-4.76]],.08,0,1.09)
  a.curve(pearl,[[-4.8,23,14,0,-13],[-3,26,16,0,-12.3],[2,26,16,0,-11.8],[4.6,25,14,0,-11.5]],.48)
  a.curve(gap,[[-2.8,26.3,16.4,0,-12.36],[1.1,26.42,16.5,0,-11.99]],.46)
  for(const s of [-1,1]){
    const panel=flank(a,s)
    a.profile(ice,s*12,2.7,[[-15,2],[-8,4],[2,6],[10,10],[11,6],[5,-4],[-5,-11],[-13,-8]],0,-s*.11)
    a.profile(pearl,s*13,1.7,[[-15,2],[-7,3],[2,5],[10,9],[8,4],[3,-4],[-5,-10],[-12,-7]],0,-s*.11)
    a.profile(gap,s*13.85,1,[[-15,-2.9],[-15,1.2],[-7,2.2],[1,3],[2,.4],[-8,-1.5]],0,-s*.11)
    panel(gap,-17.2,1.6,[[10,-2.7],[10,1],[13.6,1],[14.3,-2.7]],.36)
    a.profile(crimson,s*10.5,.8,[[-24,-15],[-16,-11],[-10,-11],[-17,-15]])
    panel(0xfa2532,-34.5,.56,[[.38,-14.9],[4.6,-14.9],[4.3,-12.5],[.38,-12.5]],.04,.055)
    a.mark(ice,2,s*3,-14.2,-35.56,2.8,.73,.04*s,.055)
  }
  a.hull(joint,[[-17.8,14,27,0,-1],[-16,18,31,0,-2]])
  a.plate(joint,13.5,3,[[-8,-4],[8,-4],[7,2],[-7,2]])
  for(let i=0;i<2;i++)a.block(alloy,0,-2.5+i*2.3,15,12,1,1.4)
  a.tube(alloy,[0,-17,0],[0,-18.4,0],6.3)
  a.tube(gap,[0,-18.4,0],[0,-18.8,0],4.8)
  for(let j=0;j<4;j++)a.block(joint,0,-17,-15-j*4,15-j,1.5,1.9)
  return a
}

// Shape the armor before baking. Leave joint spacing along the limb,
// sockets and the sole plane intact so flight and deck contacts still agree.
type ArmorFit = Record<string, readonly [number, number, number?]>
// The martial suit keeps its articulated chest cover and six binders.
// Match its shorter breastplate to the long thigh and shin pivots.
const godFit: ArmorFit = {
  head:[.764,.803,.884], chest:[.94,.96,.87], hatch:[.90,.90,.76],
  // Thin each folded or deployed fin in its own plane, keeping the hinge spacing.
  upper:[.965,.62], middle:[.965,.62], lower:[.965,.62],
  waist:[.95,.92,.95], shoulder:[1.02,.74,1.08], pack:[.87,.85,.84],
  arm:[.88,.86], elbow:[.87,.80], hand:[.99,.96],
  thigh:[.96,.90,godFrame.thighLength/48], knee:[.94,.89,godFrame.shinLength/55],
  boot:[.89,1],
}
const spiegelFit: ArmorFit = {
  head:[.704,.818,.868], hand:[.95,.96],
}
const freedomFit: ArmorFit = {
  // Keep the guide axes unscaled so detached pods still aim in world space.
  yoke:[1,.64], binder:[.91,.62], spar:[.92,.55], dragoon:[.99,.66], pack:[.95,.64],
  head:[.75,.84,.833], chest:[.94,.91,.96], waist:[.925,.9], hipRails:[.925,.9], apron:[.925,.9],
  arm:[.85,.86,.895], elbow:[.84,.85,.905], hand:[.94,.94], shoulder:[.96,.82,.93],
  thigh:[.945,.93], knee:[.88,.90], boot:[.88,.94],
}
const wingFit: ArmorFit = {
  waist:[.98,.89,1.12], chest:[.92,.87,.96], pack:[.83,.78], shoulder:[.91,.69,.94],
  arch:[1,.82], fan:[1,.78], mantle:[.84,.55],
  arm:[.87,.88], elbow:[.84,.85], hand:[.94,.95], rail:[.85,.9],
  thigh:[.94,.91], knee:[.90,.90], boot:[.91,.92], head:[.727,.788,.852],
}

// The center and diameter of the luminous throat in the tilted engine frame.
export function mechPorts(ninja:boolean) {
  return [-1,1].map(s=>[s*(ninja?17:6.6),-8,0,ninja?7:9])
}

function enginePair(ninja:boolean){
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
  return jets
}

export function buildMechHull(ninja:boolean, surface:Texture|null=null, variant:boolean|'strikeFreedom'|'infiniteJustice'=false) {
  const freedom=variant==='strikeFreedom', wing=!!variant
  const material=new MeshStandardMaterial({map:surface,transparent:true,vertexColors:true,metalness:.22,roughness:.52})
  const frame=new Group()
  frame.name='mech'
  if(variant==='infiniteJustice'){
    justiceFrame(frame,enginePair(false),hand)
    finishFrame(frame,'kestrel')
    return packMech(frame,material,{fatum:[1,lifterDepth],fatumWing:[1,.78],
      head:[.707,.775,.8],chest:[.826,.94,.97],arm:[.92,.94],elbow:[.95,.95],
      hand:[.92,.92],thigh:[.94,.94],knee:[.92,.80],boot:[.94,.94],shoulder:[.96,.94],guard:[.96,.95]})
  }
  const part=(armor:Armor,name:string,parent:Object3D,x=0,y=0,z=0)=>armor.mount(parent,name,x,y,z)
  const god=!ninja && !wing
  const style=freedom?'loom':wing?'cirrus':ninja?'mantis':'kiln'
  const {belt,neck,hip:hipY,thighLength,shinLength}=god ? godFrame : tallFrame
  const waist=part(freedom ? freedomWaist() : wing ? wingWaist() : ninja ? spiegel.waist() : hips(),'waist',frame,0,wing?belt:hipY)
  if(freedom)part(freedomHipRails(),'hipRails',waist,0,-9)
  const chest=part(cuirass(style),'chest',frame,0,belt)
  if(god)part(blastDoor(),'hatch',chest,0,21.8,-24.6)
  // Seat Kiln's jaw over the forward lip of its taller collar. Move the
  // neck pivot with it, so the same bearing stays seated during a punch.
  const headY=neck-(god?5.6:freedom?2:0)
  part(cockpit(style),'head',chest,0,headY,god?-1.55:0)
  const pack=part(turbine(style),'pack',chest,0,god?32:30,19)
  part(enginePair(ninja),'engines',pack,0,freedom?-16:ninja?-11:-6,freedom?14:ninja?16:21).rotation.x=-.71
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
    const shoulderX=ninja || god ? 32 : 30
    const shoulderY=34
    part(guard(style),'shoulder',side,shoulderX,shoulderY)
    const arm=part(freedom ? freedomArm() : wing ? wingArm() : ninja ? spiegel.upperArm() : upperArm(),'arm',side,shoulderX,shoulderY-1)
    const elbow=part(freedom ? freedomArm(true) : wing ? wingCuff() : ninja ? spiegel.forearm() : forearm(),'elbow',arm,0,freedom?-28.64:-32)
    const fist=part(hand(freedom,god),'hand',elbow,0,freedom?-28.96:-32)
    if(wing)part(freedom ? freedomRifle() : wingRail(),'rail',fist)
    if(wing && !freedom && s<0)part(wingShield(),'shield',elbow)
    const hip=new Group()
    hip.scale.x=s
    frame.add(hip)
    hip.name='hip'+s
    if(freedom)part(freedomSkirt(),'apron',hip,5.76,hipY+2,-13.8)
    const leg=part(freedom ? freedomThigh() : wing ? wingThigh() : ninja ? spiegel.thigh() : thigh(),'thigh',hip,wing?11:14,hipY)
    const knee=part(freedom ? freedomShin() : wing ? wingShin() : ninja ? spiegel.shin() : shin(),'knee',leg,0,-thighLength)
    part(freedom ? freedomBoot() : wing ? wingBoot() : ninja ? spiegel.boot() : foot(),'boot',knee,0,-shinLength)
    if(freedom)freedomWings(pack,s)
    else if(!ninja){
      const root=new Group()
      root.name='hinge'+s
      root.scale.x=s
      root.position.set(s*24,-7,9)
      pack.add(root)
      if(wing){
        const arch=part(foil(style,'arch'),'arch',root,0,9,3)
        part(foil(style,'fan'),'fan',arch,59,26,2)
        part(foil(style,'mantle'),'mantle',root,-11,4,16)
      }else{
        part(foil(style,'upper'),'upper',root)
        part(foil(style,'middle'),'middle',root)
        part(foil(style,'lower'),'lower',root).scale.y=-1
      }
    }
  }
  finishFrame(frame,style)
  return packMech(frame,material,freedom ? freedomFit : wing ? wingFit : god ? godFit : spiegelFit)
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
      // Only the plasma tube on this joint changes color in TRANS-AM.
      if(bone.name==='gnSaber' && r>.8 && g<.35)light[i]=5
      else if(bone.name==='edge' || bone.name==='blade' || bone.name==='greave' || bone.name==='wingEdge')light[i]=4
      else if(bone.name==='halo')light[i]=3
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
