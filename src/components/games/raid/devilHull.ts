import { BufferGeometry, Euler, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion,
  Sphere, Vector3, type Object3D, type Texture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Armor } from './mechArmor'
import type { DevilBossPose } from './types'

const black=0x151925, steel=0x626e81, gunmetal=0x343c50, graphite=0x293042
const red=0xc21a29, wine=0x721124, scarlet=0xf0382e, brass=0xbb6020, gold=0xffaa19
const cobalt=0x16318c, blue=0x235dc1, amber=0xffda54
const ivory=0xfff9ea, pearl=0xbfc7d3, eye=0x45ff61, plasma=0xff4818
type Point=[number,number,number]
type Section=[number,number,number,number?,number?]
type Joint={bone:Group, pivot:Point}

// Keep the existing idle paint as a surface detail map. Work in its pixel
// units with +Z toward the viewer, mirroring panels about the bind axis.
class Panels {
  constructor(readonly side = 1, readonly a = new Armor()) {}
  point([x,y,z]:Point):Point { return [this.side*x,-y,z] }
  shell(tint:number, sections:Section[], round=0) {
    const rings=sections.map(([y,w,d,x=0,z=0]):Section=>[-y,w,d,x*this.side,z]).reverse()
    if(round) this.a.curve(tint,rings,round,12)
    else this.a.hull(tint,rings)
  }
  plate(tint:number,z:number,d:number,path:[number,number][],slope=0,tilt=0) {
    this.a.plate(tint,z,d,path.map(([x,y])=>[x*this.side,-y]),.14,slope*this.side,-tilt)
  }
  pipe(tint:number,start:Point,end:Point,r:number,r2=r) {
    this.a.tube(tint,this.point(start),this.point(end),r,r2)
  }
  spike(tint:number,start:Point,end:Point,w:number,d:number) {
    this.a.spike(tint,this.point(start),this.point(end),w,d)
  }
}

// The small torso turns independently of the heavy lower head. The lower
// brow, face plate and chin must remain aligned with the hip sockets.
function chest() {
  const body=new Panels()
  body.shell(black,[[86,55,48],[114,112,73],[149,92,75],[173,59,51],[206,61,48]],.72)
  body.shell(red,[[95,78,55],[116,142,83],[144,121,89],[162,88,76],[174,65,63]])
  body.shell(cobalt,[[134,94,28,0,33],[143,109,36,0,36],[162,91,33,0,36],[172,67,25,0,32]],.68)
  body.shell(brass,[[166,58,50],[179,58,54],[215,60,54],[231,75,64]],.66)
  for(let j=0;j<4;j++){
    const y=173+10*j
    body.shell(j%2?gold:amber,[[y,61,60],[y+3,68,68],[y+8,63,65]])
  }
  body.shell(red,[[74,49,38,0,-7],[81,74,60,0,-9],[108,88,68,0,-9],[131,89,63,0,-6]],.7)
  body.pipe(steel,[0,106,34],[0,129,34],14)
  body.pipe(black,[0,149,46],[0,149,57],15,13)
  body.pipe(gold,[0,149,57],[0,149,60],12,10)
  body.pipe(eye,[0,149,60],[0,149,63],8,6.5)
  for(const side of [-1,1]){
    const p=new Panels(side,body.a)
    p.plate(scarlet,41,14,[[11,120],[34,96],[66,98],[61,131],[40,141],[16,135]],-.13)
    p.plate(wine,50,4,[[23,124],[35,108],[52,106],[48,125],[33,131]],-.13)
    p.plate(cobalt,51,10,[[12,142],[59,132],[57,149],[21,164]],-.14)
    p.plate(blue,57,4,[[24,145],[54,137],[51,143],[25,151]],-.12)
    for(let j=0;j<3;j++)p.pipe(steel,[33+j*5,117,50],[31+j*5,124,50],1.3)
    p.pipe(black,[30,119,-10],[106,126,-7],22,21)
    p.pipe(steel,[49,120,-8],[58,121,-8],24)
    p.pipe(wine,[18,111,-34],[29,170,-33],17)
    p.plate(red,-40,16,[[4,107],[32,107],[42,132],[36,170],[5,165]])
    for(let j=0;j<4;j++)p.pipe(gunmetal,[9,123+9*j,-51],[29,123+9*j,-51],2.7)
  }
  return body
}

function crown() {
  const head=new Panels()
  head.shell(ivory,[[74,15,24,0,32],[80,38,40,0,32],[96,44,46,0,32],[117,48,42,0,33],[123,32,37,0,32]],.78)
  head.shell(black,[[91,32,14,0,49],[102,38,14,0,51],[117,26,14,0,49]])
  head.shell(ivory,[[103,16,8,0,56],[110,22,11,0,55],[118,13,10,0,54]])
  head.shell(pearl,[[70,9,27,0,33],[77,14,37,0,34],[92,12,34,0,42]])
  head.plate(black,55,4,[[-5,79],[5,79],[5,86],[-5,86]])
  head.plate(eye,58,2,[[-3,80],[3,80],[3,84],[-3,84]])
  for(const s of [-1,1]){
    const p=new Panels(s,head.a)
    p.pipe(steel,[16,102,32],[24,102,32],8)
    p.pipe(pearl,[24,102,32],[26,102,32],6,5)
    p.plate(pearl,50,9,[[11,100],[20,93],[25,120],[18,122],[12,113]],-.15)
    p.plate(black,55,2,[[15,104],[19,101],[20,113],[16,112]],-.15)
    p.plate(eye,59,2,[[2,100],[15,96],[12,101],[5,103]])
    p.plate(ivory,60,4,[[0,93],[18,88],[17,95],[3,99]],-.19)
    p.spike(gold,[2,94,62],[39,68,42],8,5)
    p.spike(amber,[4,96,61],[33,84,46],5,4)
    for(let i=0;i<2;i++)p.pipe(black,[1,107+i*4,61],[7,109+i*4,61],.85)
  }
  head.plate(red,62,5,[[-5,88],[5,88],[4,97],[0,101],[-4,97]])
  head.plate(red,61,6,[[-4,112],[4,112],[5,120],[0,124],[-5,120]])
  return head
}

function waist() {
  const belt=new Panels()
  belt.shell(black,[[199,93,82],[216,151,129],[248,192,153],[289,189,155],
    [316,152,135],[335,90,108]],.68)
  belt.shell(cobalt,[[191,69,53,0,9],[197,106,87,0,11],[220,161,122,0,11],
    [238,174,130,0,11],[253,119,106,0,10]],.78)
  belt.shell(gunmetal,[[229,133,39,0,57],[247,149,45,0,60],[279,145,48,0,63],[310,105,43,0,64]])
  belt.shell(ivory,[[257,48,22,0,80],[267,86,33,0,83],[299,69,35,0,84],
    [315,46,30,0,83],[323,30,27,0,82]])
  // Build up the mask from the recessed eye band toward the projecting chin.
  for(const s of [-1,1]){
    const p=new Panels(s,belt.a)
    p.plate(steel,73,25,[[49,245],[88,235],[107,260],[90,304],[58,311]],-.34)
    p.plate(black,88,15,[[0,241],[76,226],[64,260],[25,269],[0,258]],-.23)
    p.plate(eye,98,4,[[7,252],[62,237],[45,253],[18,259]],-.23)
    p.plate(pearl,100,5,[[3,260],[17,257],[53,249],[42,256],[13,264],[5,266]],-.18)
    p.plate(cobalt,90,15,[[0,218],[56,211],[90,220],[80,235],[14,252],[0,252]],-.18)
    p.plate(blue,97,4,[[21,232],[77,217],[82,223],[20,241]],-.18)
    p.plate(ivory,93,14,[[11,263],[57,249],[73,252],[66,266],[55,275],[51,312],[33,324],[19,309]],-.27)
    p.plate(pearl,88,9,[[55,272],[67,266],[63,300],[53,312]],-.24)
    p.plate(gunmetal,100,5,[[37,275],[49,271],[47,293],[37,301]],-.20)
    p.plate(pearl,103,3,[[40,278],[45,276],[44,292],[40,295]],-.20)
    for(let i=0;i<3;i++){
      const y=270+i*11
      p.plate(black,102,3,[[3,y],[21,y+2],[19,y+8],[3,y+6]],-.06)
      p.plate(pearl,103,2,[[5,y+6],[18,y+8],[18,y+9],[5,y+8]],-.06)
    }
    // Sweep the old chest vanes behind the arms so the guard remains clear.
    p.spike(brass,[18,221,63],[194,135,-72],34,22)
    p.spike(gold,[17,214,69],[194,135,-72],25,19)
    p.spike(amber,[18,209,70],[194,135,-72],8,8)
    p.pipe(gunmetal,[62,235,-44],[93,239,-44],31)
    p.pipe(brass,[89,237,-44],[123,241,-44],25,22)
    p.pipe(gold,[97,238,-44],[123,241,-44],26,22)
    p.pipe(black,[123,241,-44],[125,241,-44],15)
    p.pipe(steel,[125,241,-44],[127,241,-44],10)
    p.plate(gunmetal,-71,15,[[0,228],[61,219],[77,264],[57,323],[8,321]])
    for(let j=0;j<5;j++)p.pipe(steel,[13,249+j*11,-81],[48,244+j*11,-81],3)
  }
  belt.shell(red,[[198,34,21,0,76],[209,51,27,0,81],[238,43,25,0,89],[251,12,15,0,91]])
  belt.plate(scarlet,103,4,[[-15,211],[15,211],[13,233],[0,245],[-13,233]])
  belt.shell(red,[[297,21,18,0,100],[306,38,32,0,102],[341,34,30,0,99],[353,21,21,0,94]])
  belt.plate(scarlet,118,4,[[-12,308],[12,308],[11,338],[0,345],[-11,338]])
  return belt
}

// Each red shoulder housing carries three radial ports and pivots independently of the arm.
function mantle(side:number) {
  const p=new Panels(side)
  p.shell(wine,[[55,76,73,118,-11],[76,115,100,118,-8],[125,123,110,118,-8],[150,95,89,111,-7]],.72)
  p.shell(red,[[48,59,63,115,-5],[58,105,91,116,-5],[85,131,110,119,-3],
    [114,139,120,120,-3],[139,119,104,116,-2],[157,73,76,107,1]],.78)
  p.plate(scarlet,54,20,[[55,94],[72,66],[137,58],[172,80],[165,120],[137,141],[82,148],[59,132]],-.075)
  p.plate(wine,65,10,[[66,86],[86,69],[141,67],[157,80],[150,113],[77,116]],-.08)
  p.plate(red,70,8,[[72,87],[87,74],[138,72],[151,82],[145,107],[81,110]],-.08)
  p.plate(brass,75,5,[[85,84],[138,81],[136,98],[88,101]],-.08)
  p.plate(amber,78,3,[[92,87],[133,85],[131,95],[92,97]],-.08)
  p.plate(red,66,7,[[77,119],[159,114],[135,134],[94,141]],-.075)
  p.plate(scarlet,-59,10,[[64,90],[146,72],[175,92],[162,130],[88,148]])
  for(let i=0;i<3;i++)p.pipe(wine,[86,92+i*9,-66],[140,88+i*9,-66],2.6)
  p.pipe(steel,[91,121,-4],[91,154,-4],25)
  for(const [x,y,z,dx,dy,dz] of [[115,58,-6,-2,-35,-7],[158,74,-19,30,-32,-12],[179,104,-6,42,-2,-4]]){
    const at=(t:number):Point=>[x+dx*t,y+dy*t,z+dz*t]
    p.pipe(wine,at(-.25),at(.21),23,22)
    p.pipe(brass,at(.10),at(.97),19,15)
    p.pipe(gold,at(.22),at(.96),18,15.5)
    p.pipe(amber,at(.88),at(1),16,15)
    p.pipe(gunmetal,at(1),at(1.02),10)
    p.pipe(black,at(1.02),at(1.04),7.2)
  }
  return p
}

function arm(side:number) {
  const p=new Panels(side)
  p.pipe(black,[57,128,0],[85,148,0],26,24)
  p.shell(pearl,[[136,33,37,73],[148,44,49,77],[166,40,43,84,4],[178,26,32,88,6]],.74)
  p.plate(ivory,24,6,[[65,150],[84,145],[94,165],[80,170]])
  p.pipe(gunmetal,[74,180,8],[106,173,8],13)
  p.pipe(steel,[102,174,8],[107,173,8],9,8)
  return p
}
function gauntlet(side:number) {
  const p=new Panels(side)
  p.shell(pearl,[[173,32,35,88,9],[184,53,54,91,12],[204,56,60,97,18],[222,50,54,104,24],[234,39,41,105,29]],.78)
  p.plate(ivory,44,9,[[78,189],[90,180],[102,204],[98,222],[88,216]],0,.011)
  p.plate(ivory,45,7,[[96,181],[108,185],[119,213],[109,223],[103,206]])
  p.pipe(black,[100,215,23],[106,239,31],24,21)
  p.pipe(ivory,[102,219,25],[105,232,29],25,23)
  p.pipe(steel,[102,223,26],[103,225,27],25.5)
  return p
}
function hand(side:number) {
  const p=new Panels(side)
  p.shell(gunmetal,[[232,19,23,106,30],[243,33,27,108,33],[257,29,24,109,37]],.75)
  p.pipe(black,[94,241,36],[89,251,46],5,4)
  p.pipe(steel,[89,251,46],[93,258,48],4,3)
  p.pipe(red,[108,245,46],[108,245,49],7,6)
  p.pipe(plasma,[108,245,49],[108,245,50],4)
  return p
}
function fingers(side:number) {
  const p=new Panels(side)
  for(let i=0;i<4;i++){
    const x=98+i*7, y=270-Math.abs(i-1)*2
    p.pipe(black,[x,251,36],[x,258,39],4)
    p.pipe(steel,[x,256,38],[x+(i-1),y,42],3.65,3.25)
    p.pipe(gunmetal,[x+(i-1),y,42],[x+(i-1)*2,y+6,47],3.3,2.8)
    p.spike(pearl,[x+(i-1)*2,y+6,47],[x+(i-1)*2,y+6,54],5,5)
  }
  return p
}
function thigh(side:number) {
  const p=new Panels(side)
  p.pipe(black,[56,279,-8],[104,277,-8],43)
  p.shell(black,[[243,52,69,86,-8],[255,85,103,92,-6],[287,97,126,95,-6],
    [343,89,131,104,-4],[372,81,110,107,-4]],.58)
  p.shell(gunmetal,[[250,43,54,94,20],[266,79,59,97,24],[306,78,51,101,34],[346,65,45,109,40]])
  p.plate(black,62,18,[[59,278],[82,249],[119,251],[140,279],[147,326],[137,362],[73,355]],.02)
  p.plate(steel,72,8,[[78,274],[111,265],[128,283],[129,307],[89,312]],.01)
  p.plate(black,77,5,[[87,277],[110,271],[123,285],[122,302],[90,304]])
  p.plate(pearl,74,15,[[84,305],[123,302],[130,352],[123,384],[101,387],[91,360]])
  p.plate(ivory,83,6,[[90,308],[120,306],[124,351],[119,375],[102,377],[96,359]])
  p.plate(steel,72,5,[[132,311],[139,320],[146,350],[134,364]])
  p.pipe(steel,[116,284,-12],[144,285,-12],29,25)
  p.pipe(black,[144,285,-12],[147,285,-12],20)
  p.pipe(brass,[147,285,-12],[149,285,-12],9)
  p.pipe(steel,[67,361,-6],[148,361,-6],36)
  p.pipe(black,[142,361,-6],[152,361,-6],28)
  p.pipe(gunmetal,[150,361,-6],[154,361,-6],21)
  return p
}

function shin(side:number) {
  const p=new Panels(side)
  // Broad greaves flare into armored skirts over the recessed ankle joint.
  p.shell(black,[[343,70,104,108,-8],[369,97,133,110,-6],[398,110,149,115,-8],
    [474,136,175,126,-12],[502,146,181,129,-10],[516,133,166,129,-8]],.51)
  p.shell(gunmetal,[[358,71,65,111,29],[378,93,73,112,37],[467,115,87,122,37],
    [500,128,87,128,38],[510,114,73,129,41]])
  p.plate(black,76,19,[[71,383],[143,373],[179,459],[181,490],[161,503],[75,502],[61,488],[64,428]])
  p.plate(gunmetal,86,6,[[73,388],[139,381],[158,433],[70,438]])
  p.plate(graphite,85,9,[[68,443],[158,438],[172,486],[147,496],[73,493]])
  p.plate(steel,91,4,[[95,402],[127,399],[133,416],[95,420]])
  p.plate(black,94,3,[[100,405],[124,403],[128,413],[100,416]])
  for(let i=0;i<3;i++){
    const y=452+9*i
    p.plate(black,91,5,[[93,y],[145,y-2],[148,y+4],[92,y+6]])
    p.plate(gunmetal,94,3,[[94,y+4],[147,y+2],[148,y+5],[93,y+7]])
  }
  p.plate(steel,90,5,[[78,447],[84,446],[83,482],[151,483],[156,490],[76,489]])
  p.plate(black,72,21,[[144,374],[159,381],[196,488],[177,516],[167,461]])
  p.plate(graphite,83,8,[[151,381],[159,385],[192,483],[179,499],[173,463]],-.03)
  p.plate(black,80,10,[[64,398],[74,388],[68,486],[55,507]])
  p.pipe(steel,[93,495,3],[93,525,3],18)
  p.pipe(black,[116,480,-11],[125,533,-11],38)
  p.plate(gunmetal,-86,15,[[62,405],[156,376],[187,497],[63,511]])
  for(let j=0;j<4;j++)p.pipe(black,[86,418+j*15,-96],[135,413+j*15,-96],4)
  // Outboard canisters are mounted in pairs, set behind the leg profile.
  for(const y of [393,469]){
    const x=y<420?147:170
    p.pipe(gunmetal,[x-13,y+1,-12],[x+4,y,-48],31,33)
    p.pipe(brass,[x-2,y,-37],[x+30,y-8,-115],28,25)
    p.pipe(gold,[x+3,y,-45],[x+27,y-8,-110],28,26)
    p.pipe(amber,[x+25,y-7,-105],[x+30,y-8,-116],27,25)
    p.pipe(black,[x+30,y-8,-116],[x+31,y-8,-119],18)
    p.pipe(steel,[x+31,y-8,-119],[x+32,y-8,-122],12)
  }
  return p
}

function boot(side:number) {
  const p=new Panels(side)
  p.shell(black,[[490,72,87,123,-8],[516,116,136,126,1],[546,125,143,130,2],[553,115,132,130,4]])
  p.shell(brass,[[503,88,78,124,15],[518,124,124,128,22],[538,131,133,130,23],[549,123,129,130,23]])
  for(const lane of [-1,1]){
    const x=127+lane*30
    p.shell(gold,[[505,41,42,x,57],[518,51,73,x,67],[543,57,92,x+lane*3,78],[551,53,90,x+lane*4,80]])
    p.shell(red,[[533,43,34,x+lane*2,108],[543,53,49,x+lane*3,114],[553,49,48,x+lane*4,116]])
    p.plate(scarlet,138,5,[[x-21,543],[x+21,543],[x+23,552],[x-23,552]])
    p.pipe(amber,[x-17,525,110],[x+17,525,110],2.7)
  }
  p.shell(gold,[[511,42,48,172,-12],[523,52,67,178,-16],[548,64,86,186,-19]])
  p.shell(red,[[529,15,28,205,-19],[547,27,41,210,-19],[553,21,38,211,-19]])
  return p
}

export function buildDevilHull(paint:Texture) {
  const model=new Group(), frame=new Group()
  frame.name='devil-frame'
  frame.position.y=300
  model.add(frame)
  const panels:BufferGeometry[]=[]
  const root:Joint={bone:frame,pivot:[0,0,0]}
  function mount(parent:Joint,name:string,p:Panels,at:Point):Joint {
    const pivot=p.point(at)
    const bone=p.a.mount(parent.bone,name,pivot[0]-parent.pivot[0],pivot[1]-parent.pivot[1],pivot[2]-parent.pivot[2])
    const geo:BufferGeometry=bone.userData.panel
    delete bone.userData.panel
    delete geo.userData.islands
    const {position,uv,color}=geo.attributes
    const flags=new Float32Array(position.count*2)
    for(let i=0;i<position.count;i++){
      uv.setXY(i,(198+position.getX(i))/408,-position.getY(i)/612)
      flags[2*i]=panels.length
      flags[2*i+1]=color.getY(i)>.42 && color.getX(i)<.1 ? 1 :
        color.getX(i)>.5 && color.getY(i)<.08 && color.getZ(i)<.013 ? 2 : 0
    }
    geo.translate(-pivot[0],-pivot[1],-pivot[2])
    geo.setAttribute('devilPart',new Float32BufferAttribute(flags,2))
    bone.userData.index=panels.length
    panels.push(geo)
    return {bone,pivot}
  }
  const pelvis=mount(root,'waist',waist(),[0,249,0])
  const core=mount(pelvis,'chest',chest(),[0,218,0])
  mount(core,'crown',crown(),[0,119,34])
  for(const side of [-1,1]){
    mount(core,'shoulder'+side,mantle(side),[75,116,-15])
    const upper=mount(core,'arm'+side,arm(side),[70,134,0])
    const elbow=mount(upper,'elbow'+side,gauntlet(side),[89,177,8])
    const palm=mount(elbow,'hand'+side,hand(side),[105,234,30])
    mount(palm,'claws'+side,fingers(side),[108,253,37])
    const leg=mount(pelvis,'thigh'+side,thigh(side),[86,272,-6])
    leg.bone.position.x=side*80
    const knee=mount(leg,'knee'+side,shin(side),[108,361,-6])
    mount(knee,'foot'+side,boot(side),[123,502,4])
  }
  const geometry=mergeGeometries(panels)
  for(const panel of panels)panel.dispose()
  geometry.boundingSphere=new Sphere(new Vector3(),445)
  const mesh=new Mesh(geometry,new MeshStandardMaterial({
    map:paint,vertexColors:true,metalness:.31,roughness:.51,emissive:0xffffff,emissiveIntensity:0,
  }))
  mesh.scale.setScalar(288/588)
  mesh.name='devil-shell'
  model.add(mesh)
  return model
}

export type DevilMotion = {
  pose:DevilBossPose
  time:number
  phase:number
  rage:number
  defeat:number
  paused:boolean
}

// Bind after cloning so co-op/replay actors never share a pose or clock.
// One rigid transform per part keeps the entire articulated boss in one draw.
export function bindDevilHull(object:Object3D) {
  const frame=object.getObjectByName('devil-frame')!
  const mesh=object.getObjectByName('devil-shell') as Mesh<BufferGeometry,MeshStandardMaterial>
  const palette:Matrix4[]=[], transforms:{bone:Object3D,parent:Matrix4,local:Matrix4}[]=[]
  function bind(bone:Object3D,parent:Matrix4) {
    const local=new Matrix4()
    transforms.push({bone,parent,local})
    if(bone.userData.index!==undefined)palette[bone.userData.index]=local
    for(const child of bone.children)bind(child,local)
  }
  bind(frame,new Matrix4())
  const power={value:0}
  mesh.material.customProgramCacheKey=()=>'devil-armor-v2-'+palette.length
  mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.devilBones={value:palette}
    shader.uniforms.devilHeat=power
    shader.vertexShader=`uniform mat4 devilBones[${palette.length}];
      attribute vec2 devilPart;
      varying float devilLight;
    `+shader.vertexShader
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      mat4 rigid=devilBones[int(devilPart.x)];
      objectNormal=mat3(rigid)*objectNormal;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed=(rigid*vec4(position,1.)).xyz;
      devilLight=devilPart.y;
    `)
    // Reuse the idle artwork's panel lines and weathering in the bind
    // pose. Its alpha never cuts holes into the volume or the shield mask.
    shader.fragmentShader='uniform float devilHeat; varying float devilLight;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #ifdef USE_MAP
        vec4 paint=texture2D(map,vMapUv);
        diffuseColor.rgb*=mix(vec3(1.),.73+min(vec3(.52),paint.rgb*1.8),paint.a);
      #endif
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.20,.011,.002)*devilHeat;
      if(devilLight>.5) {
        vec3 lightColor=devilLight<1.5?vec3(.16,1.,.09):vec3(1.,.075,.006);
        totalEmissiveRadiance+=lightColor*(1.65+2.4*devilHeat);
      }
    `)
  }
  const part=(name:string)=>frame.getObjectByName(name)!
  const core=part('chest'), head=part('crown'), pelvis=part('waist')
  // Solve the crossed guard in the chest frame. Offset the wrists in
  // height and depth so one forearm clears the other during the fold.
  const sides=[-1,1].map(s=>{
    const upper=new Quaternion().setFromEuler(new Euler(-1.1,0,-1.45*s,'ZXY'))
    const crossed=new Quaternion().setFromEuler(new Euler(-.14+s*.20,0,-s*(1.66+s*.22),'ZXY'))
    return {s,guardElbow:upper.invert().multiply(crossed),
      shoulder:part('shoulder'+s),arm:part('arm'+s),elbow:part('elbow'+s),
      hand:part('hand'+s),claws:part('claws'+s),thigh:part('thigh'+s),knee:part('knee'+s),foot:part('foot'+s)}
  })
  let last=-1, prior='', reach=0, guard=0, roar=0, idle=0
  function pose(id:string, state:DevilMotion, reduced:boolean) {
    const {time,phase,defeat}=state
    const reset=prior!==id || last<0 || time<last
    if (!reset && state.paused && !defeat) { last=time; return }
    const dt=Math.min(100,time-last)
    const blend=reset||reduced ? 1 : 1-Math.exp(-dt/80)
    prior=id
    last=time
    reach+=(Number(state.pose==='attack')-reach)*blend
    guard+=(Number(state.pose==='attack2')-guard)*blend
    roar+=(Number(state.pose==='rage')-roar)*blend
    idle+=(Number(state.pose==='idle2')-idle)*blend
    const breathe=reduced?0:Math.sin(time*.002+phase)
    power.value=state.rage*roar+.08*reach+defeat
    pelvis.position.y=-249+3*breathe-18*defeat
    pelvis.rotation.set(.04*idle+.35*defeat,.17*reach,.035*breathe-.14*defeat)
    core.rotation.set(.025*breathe+.2*reach-.19*roar,.14*reach-.08*idle,-.085*reach)
    head.position.y=99+3*roar
    head.rotation.set(.03*breathe+.12*guard-.34*roar,-.22*reach,0)
    for(const p of sides){
      const {s}=p, lead=s<0?reach:0, trail=s>0?reach:0
      p.shoulder.rotation.set(.035*breathe+.12*lead+.14*roar,s*(.09*idle-.12*roar),s*(.27*roar+.14*lead+.025*breathe))
      p.arm.position.set(s*(99-54*guard),84+8*guard,18+23*guard)
      p.arm.rotation.set(-.09-.04*idle-.95*lead-.16*trail-.62*roar-1.01*guard,
        s*.22*roar,s*(.035*breathe+.14*idle+.33*roar+.17*lead-1.45*guard),'ZXY')
      p.elbow.rotation.set(-.15-.11*idle-.30*lead-.67*trail-.66*roar,
        -s*.31*trail,-s*.08*idle,'ZXY')
      p.elbow.quaternion.slerp(p.guardElbow,guard)
      p.hand.rotation.set(1.36*lead+.58*roar-.08*guard,s*(.35*roar+.15*lead),s*.21*guard)
      p.claws.rotation.x=-1.50+1.73*lead+1.22*roar
      p.thigh.rotation.set(-.15*lead-.33*trail-.035*idle,-s*.06*roar,s*(.025*idle+.065*roar+.055*reach-.028))
      p.knee.rotation.x=.06*idle+.63*trail+.08*lead+.07*roar
      p.foot.rotation.set(-.04*lead-.17*trail,s*(.09+.04*idle),-s*.055*roar)
    }
    for(const {bone,parent,local} of transforms){
      bone.updateMatrix()
      local.multiplyMatrices(parent,bone.matrix)
    }
  }
  pose('',{pose:'idle',time:0,phase:0,rage:0,defeat:0,paused:false},false)
  return pose
}
