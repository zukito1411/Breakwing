import { Kit, white, pearl, mist, seam, royal, blue, indigo, black, gap, ink, steel, alloy, aqua, jade, glass } from './raiserKit'

export function drive(){
  const a=new Kit()
  const cone=new Kit()
  cone.curve(steel,[[-3,21,21],[0,21,21],[1,20,20],[12,13,13],[16,7,7]],1,32)
  cone.curve(white,[[.43,21.08,21.08],[1.29,21.43,21.43],[5.61,18.11,18.11],[6.2,17.22,17.22]],1,40)
  cone.curve(black,[[6.14,17.28,17.28],[7.3,16.62,16.62]],1,36)
  cone.curve(white,[[7.27,16.71,16.71],[8.06,16.45,16.45],[13.39,11.37,11.37]],1,36)
  cone.curve(royal,[[13.23,11.46,11.46],[14.66,10.16,10.16]],1,32)
  cone.curve(pearl,[[14.59,10.24,10.24],[19.4,4.84,4.84],[20.67,1.13,1.13]],1,28)
  for(let i=0;i<4;i++){
    const key=new Kit()
    key.block(ink,0,6.56,0,2.59,6.7,1.59)
    key.block(gap,0,6.43,-.94,1.7,4.02,.41)
    key.block(jade,0,6.46,-1.19,.97,3.36,.21)
    key.block(aqua,0,6.94,-1.32,.46,1.88,.12)
    const t=i*Math.PI/2
    // Tilt about the latch itself, then distribute the latches on the cone.
    const latch=new Kit()
    latch.fit(key,[0,.88,-11.05],[.395,0,0])
    cone.fit(latch,[0,0,0],[0,t,0])
  }
  a.fit(cone,[0,0,0],[0,0,-Math.PI/2])
  a.plate(steel,6.4,8,[[3,-6],[7,-9],[20,-10],[23,1],[17,4],[11,-2]])
  a.plate(ink,5,6.7,[[5,-5.44],[9,-7.67],[17,-7.57],[19,-3.11],[15,-2.66]])
  return a
}

// The interceptor locks nose-down, with its dorsal surface facing the
// chase camera. The thin delta and its canards sit clear of the hip armor.
// The two lift outlets on the underside still meet jets() at (±10,-22,-5).
export function interceptor(){
  const a=new Kit(), half=new Kit()
  const cobalt=0x1547ad, sky=0x397bea, amber=0xff8e19
  a.hull(ink,[[-27,14,6,0,1],[-20,27,13,0,-1],[1,31,17,0,-1],[12,26,12,0,0],[18,15,8,0,1]],.36)
  // A continuous, faceted keel supports the glazing and the fine nose.
  a.hull(cobalt,[[-94,1.14,1.1,0,7],[-76,6,3.5,0,6],[-56,11,6.4,0,5],
    [-35,18,10,0,3],[-17,21,12,0,4],[6,21,12,0,3],[18,9,6,0,3]],.45)
  a.hull(white,[[-95,.58,.7,0,7.4],[-84,3.3,2.37,0,7.5],[-64,10.6,5.85,0,7.3],
    [-43,15.7,8.3,0,6.8],[-24,18.4,10,0,6.1],[-8,22,11,0,5],[7,17,10,0,4],[20,4,4,0,4]],.44)
  // Cranked leading edge, a slotted elevon, two narrow recognition
  // chevrons. The inboard panel continues under the engine fairing.
  half.plate(indigo,3,2.9,[[6,-49],[13,-33],[21,-23],[44,13],[45,20],[26,11],[12,8],[6,-10]])
  half.plate(white,4.47,1.26,[[7,-43],[14,-31],[21,-22],[44,13],[45,19],[32,9],[20,4],[9,-16]])
  half.plate(cobalt,5.17,.76,[[10,-30],[23,-16],[44,15],[34,8],[20,1]])
  half.plate(sky,5.57,.32,[[21,-18],[25,-12],[41,10],[32,0]])
  half.plate(ink,5.56,.34,[[18,-10],[30,1],[34,7],[24,2]])
  half.plate(mist,5.8,.33,[[23,-5],[29,.5],[31,3],[24,-2]])
  half.plate(white,5.65,.28,[[29,-6],[31,-3.1],[29,-2.9],[26,-6.9]])
  half.plate(amber,5.61,.39,[[34,1],[35.6,3.2],[33.2,2.7],[32,1]])
  half.plate(pearl,2.9,2.3,[[15,-2],[28,9],[38,18],[20,12],[14,12]])
  half.plate(cobalt,4.09,.43,[[20,5],[25,8],[33,15],[20,10]])
  half.plate(white,6,1.6,[[5,-61],[8,-56],[21,-40],[20,-37],[6,-45]])
  half.plate(cobalt,6.84,.44,[[7,-56],[20,-40],[18,-40],[8,-48]])
  half.plate(ink,7.06,.26,[[8,-50],[16,-42],[9,-46]])
  // Side intake and hot section. The raised ringed exhaust faces the
  // trailing edge of the aircraft, opposite the downward lift nozzles.
  half.hull(steel,[[-21.8,10.4,10.4,10,-5],[-13,10.6,12,10,-4],[-2,11,9,10,-3]],.43)
  half.hull(pearl,[[-38,2.4,3.7,10,5],[-25,9,8.8,10.9,4],[-12,12,13,12,3],
    [2,13.5,15,12.5,2.7],[13,10.8,10.8,12.5,3]],.29)
  half.hull(cobalt,[[-30,2.5,2.4,11,7.3],[-13,9.3,7,12.6,7.6],
    [1,10.4,8.1,12.7,7.5],[10,8,6,12.5,6.4]],.35)
  half.plate(ink,10,2.3,[[9.1,-22],[11.6,-25],[15.7,-18],[15.3,-9],[10.2,-12]])
  for(let j=0;j<3;j++)half.plate(alloy,11.16,.51,[[10.6,-19+2*j],[14.9,-16+2*j],
    [14.9,-15.2+2*j],[10.6,-18.2+2*j]])
  half.plate(white,11.3,1.1,[[8.9,-10],[13.4,-6],[15,2],[13.1,7],[9.4,3]])
  half.plate(royal,11.93,.37,[[10,-8],[11.7,-5],[12.1,.4],[10.1,-1.3]])
  half.caution(11.1,.6,11.94,.57,steel)
  half.curve(ink,[[10,10.2,10.2,12.5,3],[14,9.4,9.4,12.5,3],[18,10.4,10.4,12.5,3]],.85,12)
  for(const [y,r,c] of [[12,5.1,alloy],[14.1,5,steel],[17.4,5.3,steel],[18,4.5,gap],[18.25,3.65,glass],
    [18.5,3.1,jade],[18.78,1.94,ink]])half.tube(c,[12.5,y-.52,3],[12.5,y+.14,3],r,r,12)
  // Lean the vertical tails outward to leave a clear channel above the spine.
  half.profile(cobalt,11,1.9,[[6,-11],[12,-6],[21,11],[22,21],[17,18],[7,8]],.39)
  half.profile(white,11.94,.46,[[11,-5],[20,11],[21,18],[16,10]],.39)
  half.profile(indigo,10.04,.42,[[10,-4],[20,12],[21,19],[16,13]],.39)
  half.profile(white,9.85,.27,[[16,7],[19,12],[19,14],[16,10]],.39)
  half.profile(amber,12.04,.42,[[16,7],[19,12],[19,14],[16,10]],.39)
  half.profile(ink,11.97,.45,[[10,0],[16,13],[10,8]],.39)
  half.plate(steel,10.57,1.3,[[3,-38],[7,-34],[9,-21],[5,-24]])
  half.plate(white,11.35,1,[[4.2,-37],[7,-32],[9.2,-18],[7,-9],[5,-22]])
  half.line(seam,.19,[.1,-72,9.73],[3.1,-70,9.37],[4.26,-67,8.51])
  a.pair(half)
  a.hull(ink,[[-31,6.3,5,0,10],[-16,10.8,6.2,0,10.5],[-2,7,5,0,10],[16,3.7,3,0,7]])
  a.fairing(white,[[-27,6.2,0,13.6,2.6],[-15,8,0,14,3.1],[-6,6.2,0,13.5,3],[18,1.8,0,8.2,2]])
  for(let i=0;i<4;i++)a.block(ink,0,-19+i*2.5,14,4-i*.39,.91,.63)
  // Smoked perimeter, amber glass and a narrow reflected strip running
  // along the canopy. All glass layers share the fuselage's tapered keel.
  a.fairing(black,[[-69,1,0,10.1,.81],[-59,8.8,0,13.4,3.8],[-46,12.7,0,16,5.9],
    [-34,11.8,0,16,5.74],[-26,7.2,0,13.5,3.8],[-23,4,0,12.1,2.2]])
  a.fairing(0xc6540e,[[-66,1.3,0,11.1,1.1],[-58,7.9,0,14,3.5],[-46,11.4,0,16.65,5.3],
    [-35,10.6,0,16.8,5.9],[-27,6.5,0,13.74,2.6],[-25,3.3,0,12.96,1.5]])
  a.fairing(amber,[[-63,1.7,0,12.32,.96],[-56,6,0,14.95,2.32],[-45,8.9,0,17.13,3.3],
    [-35,7.9,0,17.23,3.47],[-30,4,0,15.69,2.2]])
  a.fairing(0xffdf83,[[-59,.3,-.4,14,.5],[-54,1.26,-1,15.48,.7],[-44,1.69,-1.24,17.35,.7],[-37,.58,-1.67,17.41,1]])
  a.plate(cobalt,10.45,.53,[[-2,-64],[0,-68.8],[2,-64],[0,-65.4]])
  return a
}

// One narrow folding stabilizer per shoulder. The mount is the only full
// depth section. Both skins converge to the same tip aft of the drive.
export function stabilizer(){
  const a=new Kit(), cobalt=0x1547ad
  a.hull(ink,[[-44,2.3,3,-3,2],[-26,9,9,-1,1],[-12,16,13,0,0],[8,16,14,0,0],[18,9,10,-1]])
  a.tube(steel,[-8,0,0],[7,0,0],7.6,6.9,12)
  a.tube(ink,[7,0,0],[8,0,0],6.5,6.25,12)
  a.tube(alloy,[8,0,0],[8.44,0,0],5.7,5.55,12)
  a.tube(glass,[8.44,0,0],[8.7,0,0],4.8,4.75,14)
  a.tube(aqua,[8.7,0,0],[8.86,0,0],3.6,3.4,14)
  a.tube(jade,[8.86,0,0],[9,0,0],2.4,2.41,10)
  // Leave a tapering slot between the long ceramic edge and the short
  // blue control surface. Neutral offsets keep the yaw bearing centered.
  const tip:[number,number,number]=[-6,-108,0]
  a.plate(steel,0,6,[[-9,21],[-5,17],[-2,-14],[-16,-76],[-24,-108],[-25,-60],[-18,-8]],.11,0,0,false,tip)
  a.plate(white,0,10,[[-14,11],[-8,27],[-3,24],[6,13],[4,-12],[-9,-27],[-16,-11]])
  a.plate(indigo,0,6.4,[[-5,15],[7,14],[10,-8],[7,-41],[2,-82],[-4,-54],[-7,-28]],.13,0,0,false,tip)
  for(const s of [-1,1]){
    const plane=(c:number,z:number,d:number,path:[number,number][])=>a.plate(c,s*z,d,path,.1,0,0,false,tip)
    plane(white,3.58,2.2,[[-14,10],[-7,18],[-2,1],[-12,-50],[-24,-108],[-25,-60],[-20,-26]])
    plane(pearl,4.86,1.12,[[-10,-5],[-12,-46],[-23,-102],[-19,-46]])
    plane(seam,5.1,.59,[[-21,-36],[-14,-40],[-14.3,-41],[-21.4,-37]])
    plane(cobalt,4.81,.76,[[-21,-45],[-20,-61],[-24,-95],[-24,-61]])
    plane(mist,4.89,.7,[[-21,-40],[-16,-43],[-16,-45],[-21,-42]])
    plane(steel,5.59,.39,[[-17,-48],[-14,-49],[-15,-51],[-18,-50]])
    plane(ink,5.46,1.67,[[-12,13],[-6,25],[4,17],[7,9],[2,11],[-7,13],[-12,5]])
    plane(white,6.1,1.32,[[-13,12],[-7,28],[-3,27],[6,17],[7,11],[-3,19],[-8,18]])
    plane(pearl,6.6,.76,[[-12,8],[-9,15],[6,12],[7,3],[0,-5],[-8,-14]])
    plane(cobalt,6.47,2.5,[[-9,7],[-6,13],[4,10],[9,3],[8,-31],[2,-81],[-4,-42]])
    plane(0x3162d6,7.79,.94,[[-7,6],[-4,10],[4,7],[6,-15],[2,-70],[-1,-30]])
    plane(indigo,8.32,.65,[[4,5],[8,1],[6,-32],[2,-70],[4,-25]])
    plane(white,8.51,.44,[[-7,5],[-5,10],[4,7],[2,5]])
    plane(ink,8.73,.66,[[-5,1],[3,-1],[3,-12],[-4,-9]])
    for(let i=0;i<3;i++)plane(alloy,9.11,.42,[[-4,-1-i*2.8],[2,-2.5-i*2.8],[2,-3.32-i*2.8],[-4,-1.8-i*2.8]])
    plane(white,8.8,.65,[[-3,-19],[4,-21],[4,-22],[-3,-20]])
    plane(0xffb123,8.9,.5,[[-3,-22],[.2,-23],[.2,-24],[-3,-23]])
    plane(pearl,8.67,.6,[[-2,-28],[2,-34],[2,-63],[1,-36]])
  }
  // Recess the mouth into a stepped lip on the outer blue fairing.
  a.hull(indigo,[[-29.6,8.7,4.2,0,6.7],[-25,9.6,5.7,0,6],[-18,7.67,4.8,0,4.7]],.34)
  a.hull(cobalt,[[-29.1,8.2,2,0,8.3],[-24,9.4,2.1,0,7.5],[-14,6.6,2.1,0,5.63]],.27)
  a.plate(white,4.88,.4,[[-4,-23],[4,-24],[4,-25],[-4,-24]],.1,0,-.16)
  // Power wake originates at the opening of the outboard duct.
  a.tube(ink,[0,-20,2],[0,-28,3.8],4.45,3.92,10)
  a.tube(alloy,[0,-26,3.42],[0,-28.6,3.9],4.23,4.1,10)
  a.tube(glass,[0,-28.6,3.9],[0,-29,4],3.56,3.5,10)
  a.tube(jade,[0,-29,4],[0,-29.2,4.04],2.8,2.78,10)
  return a
}

export function jets(){
  const a=new Kit()
  for(const s of [-1,1]){
    const jet=new Kit()
    jet.socket(0,0,0,5.12,[[1,.97,ink],[1,.11,steel],[.92,0,alloy],[.78,0,black],[.71,.17,glass],[.69,.21,aqua],[.62,.26,ink],[.5,.37,jade]],16)
    a.fit(jet,[s*10,0,0],[-Math.PI/2,0,0])
  }
  return a
}

// Hand space. The fingers close around Z, the rifle fires along -Y.
// The barrel, pistol grip, wrist brace and axle always move together.
export const gnMuzzle=[-1,-36,0] as const
export const gnHinge=[10.8,-24,7.8] as const
export function swordIII(){
  const a=new Kit()
  a.tube(black,[-1,-8.56,-9],[-1,-8.56,6.2],1.8)
  for(let i=-4;i<=4;i++)a.tube(ink,[-1,-8.56,i*1.25],[-1,-8.56,i*1.25+.8],1.97,1.97,12)
  // Rails over the thumb, connecting the wrist cuff to the breech.
  a.hull(ink,[[-20,9,7,-1,-8],[-11,8.4,6,-1,-8.4],[-4,7,5,-1,-9],[4,7,4,-1,-9]],.26)
  a.hull(steel,[[-16,6,3,-1,-11],[-12,7,3,-1,-11],[1,6,2,-1,-11],[5,5,2,-1,-9]],.3)
  a.block(alloy,-1,-6,-12.57,4.3,4,.4)
  a.block(steel,-1,-8.56,6,6,4,1.85)
  a.block(ink,4,-8.56,6,7,3.5,2.1)
  a.tube(ink,[-1,-12,-4],[-1,-16,-4],.82)
  a.hull(black,[[-34,9.5,15,-1],[-24,12,19,-1],[-18,11,19,-1],[-15.5,9,13,-1,-1]],.24)
  for(const z of [-4.35,4.35]){
    a.hull(steel,[[-35.5,9,7.7,-1,z],[-33,10,8.1,-1,z],[-23,11,8.6,-1,z],[-18,10,8.4,-1,z]],.23)
    a.block(ink,-1,-35.61,z,7.1,.5,5.9)
    a.block(gap,-1,-35.92,z,5.96,.18,4.7)
    a.block(glass,-1,-36.04,z,4.9,.12,2.6)
    a.block(aqua,-1,-36.12,z,3.6,.08,.58)
  }
  a.hull(ink,[[-33,6,3,-1,-8],[-29,7,3,-1,-9],[-19,7,5,-1,-9],[-16,6,4,-1,-8]],.2)
  for(let i=0;i<4;i++)a.block(steel,-1,-28+i*2.4,-10.75,5.2,1.4,1.2)
  a.caution(-2,-18,-11.6,.64,white)
  // The outer blue cuff floats clear of the knuckles. An inset white
  // spar stops at the drive ring, leaving the lower blade rail exposed.
  a.block(ink,6,-23,0,6,12,13)
  a.profile(indigo,10,4,[[-6,22],[-9,-11],[-11,-16],[-10,-26],[-5,-32],[6,-32],[10,-25],[9,-14],[6,-8],[5,22]])
  a.profile(royal,12.1,2.4,[[-5,23],[-8,-11],[-11,-16],[-9,-26],[-5,-31],[6,-31],[10,-24],[9,-15],[5,-10],[4,23]])
  a.profile(blue,12.4,2,[[7,16],[7,-16],[12,-22],[14,-14],[11,13]])
  for(const [r,x,c] of [[8.3,13.6,indigo],[7.22,13.95,black],[6.82,14.18,alloy],[6.2,14.41,steel],[4.7,14.66,ink]]){
    a.tube(c,[x-.5,-19,0],[x,-19,0],r,r,12)
  }
  a.profile(pearl,14.8,1.4,[[-2.9,17],[-4.7,-9],[-3,-13],[-3.7,-25],[-2,-28],[3.7,-27],[3,-12],[4.85,-8],[2.52,17]])
  a.profile(white,15.53,.44,[[-2.45,15],[-3.41,-8],[-1.8,-12],[-2.26,-24],[.26,-26],[.8,15]])
  for(const y of [7,10])a.profile(seam,15.82,.15,[[-1.86,y],[.12,y],[.12,y-1],[-1.86,y-1]])
  // Ion Strider's twin ports have individual ceramic jackets. Keep the
  // moving edge on the other side of the hinge clear while it folds.
  for(const s of [-1,1]){
    a.profile(royal,s*5.47-1,2.11,[[-7.86,-19],[-2,-17],[7,-21],[8.8,-33],[4,-35],[-7.91,-32]])
    for(const z of [-4.35,4.35]){
      a.profile(white,s*6.53-1,1.11,[[z-3.41,-20],[z+1,-18],[z+3.37,-24],[z+3.36,-34],[z-3.11,-34]])
      a.profile(glass,s*7.12-1,.54,[[z-2,-21],[z+1,-23],[z+1.76,-33],[z-.72,-33]])
      a.profile(aqua,s*7.43-1,.22,[[z-1,-24],[z,-25],[z+.76,-32],[z-.25,-32]])
    }
  }
  const [x,y,z]=gnHinge
  a.tube(black,[x-4,y,z],[x+3.5,y,z],3.72,3.72,16)
  a.tube(alloy,[x+3.5,y,z],[x+4,y,z],2.67,2.67,16)
  a.tube(ink,[x+4,y,z],[x+4.2,y,z],1.97,1.97,8)
  return a
}

export function gnBlade(){
  const h=new Kit()
  // The green material wraps both edges and continues past the white spine.
  h.hull(glass,[[-125,.26,.24],[-116,4.3,1.55],[-93,13.4,2.84],[-59,19.64,3.44],[-35,20.47,3.5],[-29,17.52,3.7],[-23,15,3.9]],.68)
  for(const s of [-1,1]){
    const edge=new Kit()
    edge.hull(jade,[[-124,.63,.51,.13],[-116,2.98,1.74,1.22],[-93,3.07,3.17,5.52],[-59,3.03,3.81,8.96],
      [-36,3.85,3.98,8.73],[-29,3.48,3.61,7.3],[-24,3.53,3.88,6.08]],.54)
    edge.line(aqua,.24,[9.73,-36,-1.44],[9.88,-59,-1.26],[6.21,-93,-1.18],[1.71,-116,-.77],[0,-124,0])
    h.fit(edge,[0,0,0],[0,0,0],s)
    const face=new Kit()
    face.foldedPanel([[-23,-5.53,5.53,0,0,-4.91],[-31,-7.33,7.33,0,0,-4.25],[-37,-7.36,7.36,0,0,-4.22],
      [-39,-8.36,8.36,0,0,-4.11],[-59,-8.03,8.03,0,0,-3.88],[-91,-4.91,4.91,0,0,-2.6],[-115,-.28,.28,0,0,-.98]],
      [[0,.46,mist],[.17,.78,pearl],[.5,1,white],[.83,.78,pearl],[1,.46,mist]],mist)
    // Long blue spine with an emerald channel, visible in both modes.
    face.plate(indigo,-4.72,.8,[[-3.7,-29],[3.7,-29],[4.72,-54],[0,-98],[-4.65,-54]],.1,0,-.017)
    face.plate(jade,-5.14,.46,[[-1.17,-34],[1.17,-34],[2.82,-56],[0,-92],[-2.81,-56]],.1,0,-.017)
    face.plate(aqua,-5.44,.24,[[0,-38],[.89,-55],[0,-85],[-.89,-55]],.1,0,-.017)
    face.line(seam,.114,[-3,-43,-3.3],[-2.79,-57,-3.1],[-1.34,-59.8,-3.56],[-.72,-81,-2.84])
    face.caution(-2.18,-34.1,-4.26,1.19,indigo)
    h.fit(face,[0,0,0],[0,s>0?0:Math.PI,0])
  }
  // Offset from the axle so a half-turn moves the edge from the
  // barrel centerline to a parallel channel beneath the forearm.
  const blade=new Kit()
  blade.fit(h,[0,23,-gnHinge[2]],[0,Math.PI/2,0])
  blade.profile(steel,0,4.2,[[-13,-5],[-12,2],[-2,4],[3,1],[3,-3],[-2,-9]])
  blade.profile(ink,2.16,.6,[[-12,-4],[-10,1],[-4,2],[-2,-1],[-5,-5]])
  return blade
}
