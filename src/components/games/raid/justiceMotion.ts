// Seconds relative to release. The camera move ends at zero, on the same
// recoil pose that begins the playable dash. Each limb has its own beats.
export const windupSeconds=2.12
export const contacts=[.17,.43,.70,.98,1.29] as const

// Cubic Hermite interpolation for non-uniform keys. Match velocity across
// a key, easing to rest at reversals so an elbow never overshoots its stop.
type Track=readonly (readonly number[])[]
function tangent(a:number,b:number){
  return a*b>0 ? 2*a*b/(a+b) : 0
}
export function sampleJointTrack(keys:Track,t:number,out:Float32Array){
  let j=1
  while(j<keys.length-1 && t>keys[j][0])j++
  const a=keys[j-1],b=keys[j],prev=keys[j-2],next=keys[j+1]
  const span=b[0]-a[0], u=Math.max(0,Math.min(1,(t-a[0])/span))
  const h=u*u*(3-2*u), inSpeed=u*(1-u)*(1-u)*span, outSpeed=u*u*(u-1)*span
  for(let k=1;k<a.length;k++){
    const delta=b[k]-a[k], slope=delta/span
    const m=prev?tangent((a[k]-prev[k])/(a[0]-prev[0]),slope):0
    const n=next?tangent(slope,(next[k]-b[k])/(next[0]-b[0])):0
    out[k-1]=a[k]+delta*h+m*inSpeed+n*outSpeed
  }
}

// Root pitch, yaw, roll, chest counterturn, chin, wing sweep and shield yaw.
// Keep the leading hip moving ahead of the shoulder through both cuts.
const body=[
  [-2.12, .08, .13, .04, .05,-.11, .29, .62],
  [-1.62,-.15,-.24, .12,-.25,-.19, .12, .37], // draw
  [-1.24,-.08, .19,-.06, .19, .04, .24, .45], // join at the pommels
  [-1.10,-.03, .17,-.05, .16, .02, .28, .52],
  [ -.88, .16,-.16, .06,-.18,-.03, .48, .83],
  [ -.71, .09,-.27, .13, .04,-.08, .56, .88], // one-handed staff
  [ -.32, .07,-.25, .12, .04,-.07, .52, .88],
  [ -.18,-.13,-.42, .22,-.26,-.03, .38, .67],
  [    0,-.26,-.42, .24,-.14, .09, .17, .48],
  [  .21,-.38, .59,-.41, .26, .21, .06, .27],
  [  .31,-.09, .47,-.21, .42, .03, .21, .78],
  [  .48, .03,-.61, .38,-.36,-.06, .54,1.19],
  [  .58, .11,-.70, .52,-.31,-.09, .35, .84],
  [  .71, .08,-.21, .07, .29,-.13, .08, .55], // extended heel
  [  .82, .12, .43, .12,-.19,-.09, .37, .22],
  [ 1.01,-.28,-.42,-.36,-.38, .12, .18, .93],
  [ 1.14, .32, .18, .02, .32,-.19, .62,1.14],
  [ 1.21, .27, .17, .03, .23,-.13, .55,1.22],
  [ 1.32,-.44,-.08, .17,-.16, .19, .05, .98], // twin descending slash
  [ 1.45,-.22,-.23, .11,-.18, .04, .23, .78],
  [ 1.58, .03,-.08, .05, .01, .02, .32, .64],
]

// Upper arm lift, swing and spread, elbow flex, then a blade axis in the
// torso's mirrored half-space. Blade direction is converted at the wrist.
const draw=[-1.61, .08, .16, .09, .29, .41,-.62,-.28]
// The clasp puts the hands one pommel length either side of centre.
// Roll the shaft upright as it passes the raised thigh on the way out.
const clasp=[.60,.428,.14,.87,1,0,0]
const staff=[-.74,.14,.67,.38,1,.167,.045]
const brace=[-.54,-.18,1.04,.31,1,0,0]
const high=[.12,-.28,1.42,.55, .59,.93,-.26]
const wide=[.27,-.13,1.19,.33,1,-.34,-.33]
const trailing=[-.73,-.32,.83,.46,.58,-.61,.49]
const thrust=[1.49,.22,.27,.12,-.14,.02,-1]
const follow=[1.18,1.01,.12,.81,-.93,-.76,-.15]
const guard=[.61,-.24,.58,1.36,.25,-.94,-.26]
const right=[
  draw,[-1.41,.45,.08,.27,.58,.88,-.33,-.48],
  [-1.24,...clasp],[-1.13,...clasp],
  [-.92,-.16,-.09,1.02,.41,.12,1,.08],[-.71,...staff],[-.32,...staff],
  [-.19,-.12,-.09,1.05,.43,.08,1,.12],[-.045,...clasp],[0,...clasp],
  [.08,1.03,-.27,.95,1.04,.51,.96,-.41],[.17,...thrust],[.24,...follow],
  [.36,.38,.27,.48,.83,-.38,-.78,-.51],[.49,...trailing],[.59,...wide],
  [.72,-.69,-.49,1.15,.16,.84,.46,.29],[.87,...trailing],
  [1.02,.42,-.28,1.12,.64,1,-.41,-.31],[1.15,...high],
  [1.22,1.66,.21,.61,.88,-.29,1,-.22],[1.29,...thrust],
  [1.39,.49,.25,.77,.21,-.56,-.86,-.28],[1.56,...wide],
]
const left=[
  draw,[-1.41,.45,.08,.27,.58,.88,-.33,-.48],
  [-1.24,...clasp],[-1.13,...clasp],[-.71,...brace],[-.32,...brace],
  [-.045,...clasp],[0,...clasp],[.09,...guard],
  [.21,...trailing],[.30,.05,-.23,1.34,.44,1,-.28,-.26],
  [.43,1.54,.24,.31,.12,-.21,.37,-1],[.51,1.63,.87,.21,.72,-.88,.78,-.34],
  [.65,...guard],[.75,.97,.24,.39,1.04,.41,-.81,-.18],[.86,...wide],
  [.98,...thrust],[1.05,1.38,.78,.23,.45,-.85,.39,-.31],[1.16,...high],
  [1.23,1.6,.18,.62,.92,-.31,.91,-.28],[1.30,...thrust],
  [1.39,.46,.23,.74,.21,-.63,-.79,-.27],[1.56,...wide],
]

// Hip flex, splay, knee bend and toe angle. The kick has its own chamber,
// full extension, and retraction, independent of the saber timing.
const folded=[1.03,.58,-1.55,-.63]
const pointed=[-.48,.25,-.45,-.64]
const rightLeg=[
  [-2,.26,.29,-.47,-.25],[-1.14,.67,.37,-1.03,-.4],
  [-.71,.78,.32,-1.96,-.54],[-.32,.78,.32,-1.96,-.54],
  [-.14,...folded],[.03,.16,.43,-1.04,-.49],[.24,...pointed],
  [.48,.91,.43,-1.33,-.33],[.59,1.41,.66,-2.04,-.51],
  [.692,1.75,.65,-.06,.13],[.733,1.78,.64,-.05,.18],[.83,...folded],
  [1.01,...pointed],[1.16,1.03,.51,-1.41,-.28],[1.34,.12,.52,-.69,-.49],[1.57,.42,.38,-.46,-.27],
]
const leftLeg=[
  [-2,.13,.36,-.51,-.28],[-1.14,.18,.35,-.61,-.37],[-.71,-.23,.39,-.18,-.81],[-.32,-.23,.39,-.18,-.81],
  [-.17,-.18,.38,-.61,-.53],[.18,...folded],[.34,.47,.61,-1.01,-.29],
  [.53,...pointed],[.72,-.42,.27,-.63,-.65],[.81,.12,.33,-1.09,-.39],
  [.96,1.09,.51,-1.06,-.24],[1.15,.32,.71,-.54,-.41],[1.33,...pointed],[1.56,.13,.27,-.63,-.29],
]
export function newPose(){
  return {body:new Float32Array(7),arms:[new Float32Array(7),new Float32Array(7)],legs:[new Float32Array(4),new Float32Array(4)]}
}
export function sampleJustice(pose:ReturnType<typeof newPose>,t:number){
  sampleJointTrack(body,t,pose.body)
  sampleJointTrack(right,t,pose.arms[1])
  sampleJointTrack(left,t,pose.arms[0])
  sampleJointTrack(rightLeg,t,pose.legs[1])
  sampleJointTrack(leftLeg,t,pose.legs[0])
}
