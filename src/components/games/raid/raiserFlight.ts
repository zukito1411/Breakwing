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
