import { BufferGeometry, Euler, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion,
  Sphere, Vector3, type Object3D, type Texture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Armor } from './mechArmor'
import type { DevilBossPose } from './types'

const black=0x151323, steel=0x48405c, gunmetal=0x28223d, violet=0x493a7b, edge=0x71629e
const red=0xa3212d, wine=0x571427, scarlet=0xe03a31, brass=0xa56724, gold=0xffb923
const ivory=0xede3d7, pearl=0xb7adb2, eye=0x45ff61, plasma=0xff4818
type Point=[number,number,number]
type Section=[number,number,number,number?,number?]
type Joint={bone:Group, pivot:Point}

// Trace the supplied 408 x 612 idle painting in its own pixel coordinates.
// Its centerline is at x=198. Depth is positive toward the viewer. Every
// plate is closed, including the surfaces revealed when a limb swings out.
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

function chest() {
  const body=new Panels()
  body.shell(gunmetal,[[108,70,65],[130,137,91],[154,158,105],[189,146,101],[221,97,77],[238,82,69]],.69)
  body.shell(black,[[144,84,59,0,28],[171,116,74,0,35],[202,89,65,0,36],[220,52,48,0,37]])
  body.shell(red,[[108,21,24,0,40],[125,36,27,0,51],[151,19,22,0,63],[161,8,15,0,65]])
  body.shell(ivory,[[170,45,26,0,65],[181,55,31,0,66],[199,39,29,0,67],[211,21,16,0,68]])
  body.shell(red,[[199,13,10,0,82],[206,18,16,0,80],[216,11,14,0,76]])
  body.plate(gunmetal,83,2,[[-1,176],[1,176],[1,199],[-1,199]])
  for(const side of [-1,1]){
    const p=new Panels(side,body.a)
    p.shell(violet,[[147,31,34,57,9],[173,40,56,62,14],[205,27,40,48,24],[222,18,35,37,18]])
    p.plate(pearl,56,21,[[11,112],[26,115],[44,150],[34,162],[18,151]],-.2)
    p.plate(ivory,66,5,[[13,119],[21,120],[32,141],[23,148]],-.21)
    p.plate(steel,53,12,[[26,113],[51,118],[66,142],[43,148]],-.16)
    p.plate(violet,49,12,[[51,124],[70,120],[82,151],[69,165]],-.12)
    for(let j=0;j<3;j++)p.pipe(black,[36+j*3,122+j*6,54],[50+j*3,124+j*6,50],1.4)
    p.pipe(brass,[31,132,57],[32,132,61],2.4)
    p.pipe(steel,[52,197,32],[64,179,21],7)
    p.plate(violet,59,17,[[26,172],[58,166],[51,200],[31,217],[18,207]],-.21)
    p.plate(steel,59,6,[[33,179],[51,176],[45,195],[27,207]],-.11)
    for(let i=0;i<3;i++){
      p.pipe(pearl,[23,181+i*6,74-i],[43,184+i*7,56-i],1.9,1)
      p.plate(black,83,1.4,[[0,179+i*6],[13,182+i*6],[10,184+i*6],[0,182+i*6]],-.18)
    }
    // The second face is a projecting mask, with separate sockets, lenses
    // and a split, ridged brow sweeping out past the shoulders.
    p.plate(black,78,8,[[2,162],[39,156],[25,174],[7,179]],-.25)
    p.plate(eye,83,3,[[7,173],[29,164],[21,173],[11,175]],-.25)
    p.spike(brass,[3,164,83],[119,91,27],24,14)
    p.spike(gold,[5,159,88],[119,91,27],12,10)
    p.spike(gold,[18,160,72],[91,133,43],8,6)
    for(let i=0;i<3;i++)p.spike(brass,[29,168+i*5,68],[63-i*3,155+i*12,43],5,5)
    p.shell(red,[[80,25,29,66,-7],[90,64,57,54,0],[110,55,55,57,4],[119,35,45,49,8]])
    for(let j=0;j<2;j++){
      const y=92+j*16
      p.plate(j?wine:red,30,11,[[22,y],[75,y-13],[84,y-8],[65,y+5],[32,y+12]],-.08)
      p.spike(gold,[65,y-5,10],[97+j*11,y-24,4],10,9)
    }
    // Two angled dorsal stacks with recessed caps.
    p.pipe(black,[22,111,-32],[51,48,-43],14,12)
    p.pipe(violet,[29,91,-36],[54,39,-46],14,10)
    p.pipe(edge,[50,48,-44],[52,44,-45],11.8,11)
    p.pipe(gunmetal,[54,39,-46],[56,35,-47],10,8)
    p.plate(violet,-54,17,[[4,112],[41,106],[70,133],[47,193],[8,207]])
    p.pipe(steel,[26,137,-65],[31,180,-66],13)
    for(let j=0;j<3;j++)p.pipe(brass,[21,139+9*j,-78],[35,140+9*j,-77],2)
  }
  body.plate(gold,90,8,[[-6,159],[6,159],[4,172],[-4,172]])
  return body
}

function crown() {
  const head=new Panels()
  head.shell(wine,[[65,19,23,0,5],[74,44,38,0,6],[97,49,40,0,7],[115,34,28,0,8]],.72)
  head.shell(black,[[79,27,17,0,19],[91,35,25,0,20],[108,21,17,0,21]])
  head.shell(pearl,[[79,10,7,0,31],[85,23,9,0,31],[92,16,8,0,30]])
  head.shell(ivory,[[92,7,6,0,34],[99,16,8,0,32],[105,10,7,0,32]])
  for(const s of [-1,1]){
    const p=new Panels(s,head.a)
    p.plate(red,19,9,[[11,78],[22,84],[26,105],[17,99],[14,89]])
    p.plate(ivory,30,6,[[7,94],[17,88],[15,98],[8,103]],-.1)
    p.plate(black,36,3,[[1,91],[13,86],[11,94],[5,95]])
    p.plate(plasma,38,1,[[2,92],[11,89],[8,93],[4,93]])
    p.spike(ivory,[10,101,33],[8,110,32],4,4)
    p.spike(red,[19,90,4],[32,72,0],6,8)
  }
  head.plate(steel,32,6,[[-12,105],[0,111],[12,105],[7,114],[-7,114]])
  head.plate(red,29,6,[[-4,67],[4,67],[6,78],[-6,78]])
  for(let i=-2;i<=2;i++)head.pipe(black,[i*2.6,99,36],[i*2.3,104,36],.55)
  return head
}

function waist() {
  const belt=new Panels()
  belt.shell(black,[[212,81,69],[239,119,87],[271,105,88],[303,55,65]])
  belt.shell(violet,[[222,28,15,0,45],[237,39,27,0,47],[273,44,25,0,52],[297,26,19,0,48]])
  belt.plate(violet,38,14,[[-26,265],[26,265],[20,308],[-18,308]])
  belt.plate(steel,48,6,[[-14,289],[15,289],[9,301],[-8,301]])
  for(let i=0;i<3;i++)belt.pipe(black,[-8,292+i*3,51],[8,292+i*3,51],.8)
  belt.plate(red,67,7,[[-13,242],[13,242],[10,269],[-10,269]])
  belt.plate(black,71,3,[[-9,247],[9,247],[7,265],[-7,265]])
  belt.plate(plasma,73,1,[[-6,249],[6,249],[6,252],[-6,252]])
  for(const s of [-1,1]){
    const p=new Panels(s,belt.a)
    p.plate(violet,50,22,[[19,219],[48,221],[68,255],[26,277],[17,258]],-.14)
    p.plate(edge,63,3,[[20,231],[49,229],[56,244],[23,254]],-.15)
    p.plate(gunmetal,49,13,[[50,221],[65,229],[85,283],[63,266]],-.32)
    p.plate(violet,-41,16,[[2,225],[53,225],[71,284],[20,301]])
    for(let j=0;j<3;j++)p.pipe(steel,[52,232+j*6,45],[61,232+j*6,41],1.6)
    // Flexible ribbed couplings wrap from the spine to the hip sockets.
    let last:Point=[47,198,-21]
    for(let j=1;j<=13;j++){
      const t=j/13
      const next:Point=[47+28*Math.sin(t*Math.PI),198+66*t,-21+48*t]
      p.pipe(j%2?0x817530:gunmetal,last,next,j%2?6.7:6)
      last=next
    }
  }
  return belt
}

function mantle(side:number) {
  const p=new Panels(side)
  p.shell(wine,[[117,12,20,104,-35],[142,47,55,108,-49],[218,96,56,122,-60],
    [290,80,43,151,-78],[368,43,24,183,-105],[424,3,6,201,-119]],.67)
  for(const back of [false,true]){
    const sign=back?-1:1
    p.plate(red,15+sign*23,12,[[108,138],[164,221],[192,304],[201,407],[171,344],[112,235]],0,-.31)
    p.plate(gold,20+sign*26,6,[[114,215],[177,268],[193,305],[140,260],[113,237]],0,-.31)
    p.plate(wine,18+sign*31,4,[[143,278],[177,316],[199,412],[175,369]],0,-.31)
  }
  p.shell(violet,[[115,19,31,99,-19],[137,52,59,102,-23],[184,49,62,109,-24],[228,21,33,118,-33],[264,4,12,113,-38]])
  p.plate(edge,12,8,[[95,124],[113,124],[129,183],[124,207],[113,173]],0,-.06)
  p.spike(gold,[123,163,-27],[171,243,-48],14,11)
  p.plate(violet,9,12,[[81,134],[93,120],[101,132],[116,200],[104,191]],0,-.09)
  p.plate(gunmetal,8,4,[[91,141],[97,142],[105,171],[99,170]])
  p.pipe(gunmetal,[93,136,-14],[126,139,-14],13)
  p.pipe(steel,[123,139,-14],[128,139,-14],11,9)
  return p
}

function arm(side:number) {
  const p=new Panels(side)
  p.pipe(black,[57,128,0],[85,148,0],24,21)
  p.shell(pearl,[[136,22,25,73],[148,35,39,77],[166,32,36,84,4],[178,20,24,88,6]],.74)
  p.plate(ivory,19,5,[[65,150],[84,145],[94,165],[80,170]])
  p.pipe(gunmetal,[74,180,8],[106,173,8],13)
  p.pipe(steel,[102,174,8],[107,173,8],9,8)
  return p
}
function gauntlet(side:number) {
  const p=new Panels(side)
  p.shell(violet,[[173,21,30,88,9],[184,39,43,91,12],[204,41,45,97,18],[222,31,34,104,24],[234,30,33,105,29]],.64)
  p.plate(edge,34,7,[[78,189],[90,180],[102,204],[98,222],[88,216]],0,.011)
  p.plate(gunmetal,35,6,[[96,181],[108,185],[119,213],[109,223],[103,206]])
  p.pipe(black,[100,215,23],[106,239,31],20,17)
  p.pipe(pearl,[102,219,25],[105,232,29],20,19)
  p.pipe(steel,[102,223,26],[103,225,27],20.7)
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
  p.pipe(black,[43,252,2],[67,337,4],23)
  p.shell(pearl,[[252,33,39,45],[271,52,55,48],[299,53,51,55],[328,39,37,65],[342,27,31,68]],.79)
  p.plate(ivory,22,7,[[38,277],[62,267],[75,297],[65,328],[52,310]])
  p.plate(steel,14,6,[[64,267],[75,277],[86,307],[78,319],[71,292]])
  p.plate(pearl,22,5,[[28,277],[37,272],[53,317],[51,321],[39,300]])
  p.pipe(steel,[42,283,27],[53,307,27],.8)
  p.pipe(steel,[53,307,27],[62,308,27],.8)
  for(let j=0;j<2;j++)p.pipe(black,[60+j*3,279,26],[62+j*3,283,26],.95)
  p.pipe(black,[44,343,0],[92,343,0],23)
  p.pipe(steel,[89,343,0],[95,343,0],17,15)
  p.pipe(gunmetal,[95,343,0],[97,343,0],11,10)
  return p
}
function shin(side:number) {
  const p=new Panels(side)
  p.shell(gunmetal,[[340,27,36,69,1],[360,52,64,74,-5],[388,65,77,87,-6],
    [417,55,63,99,-6],[449,37,46,111],[476,45,45,119,1],[501,38,37,130,4]],.75)
  p.shell(violet,[[314,15,21,65,23],[322,35,37,67,22],[348,41,43,69,24],[370,34,37,75,27],[382,21,21,79,28]])
  p.plate(edge,46,4,[[55,323],[70,319],[76,351],[69,366],[62,346]])
  p.plate(black,47,5,[[69,330],[80,326],[86,351],[79,364],[74,353]])
  p.plate(violet,28,15,[[67,373],[89,351],[111,375],[116,424],[143,468],[112,481],[94,439],[73,408]])
  p.plate(edge,37,5,[[78,381],[93,371],[101,410],[124,450],[111,455],[95,419]])
  p.plate(gunmetal,42,5,[[88,388],[101,384],[106,404],[93,410]])
  p.plate(black,45,2,[[92,390],[100,388],[102,400],[96,404]])
  p.shell(red,[[361,21,18,95,-26],[380,53,52,99,-29],[413,39,40,105,-27],[438,10,15,112,-22]],.94)
  p.a.profile(violet,side*113,12,[[-26,368],[9,374],[20,407],[-6,440],[-24,425]],.12*side)
  p.pipe(black,[116,395,-6],[123,395,-6],11)
  p.pipe(steel,[123,395,-6],[125,395,-6],8,7)
  p.pipe(red,[125,395,-6],[126,395,-6],3)
  p.plate(violet,-43,18,[[82,361],[113,366],[124,399],[113,422],[86,392]])
  p.pipe(steel,[107,452,29],[136,446,29],6)
  p.pipe(brass,[114,466,29],[129,462,29],6)
  return p
}
function boot(side:number) {
  const p=new Panels(side)
  p.shell(black,[[466,32,46,122],[491,63,65,132],[526,69,86,143,7],[552,68,98,149,14]])
  p.shell(red,[[502,52,52,144,4],[528,69,89,151,13],[552,70,108,157,19],[562,56,97,161,22]])
  p.shell(violet,[[478,34,41,127,15],[510,61,62,135,24],[533,51,45,150,38]])
  p.plate(scarlet,70,12,[[135,537],[162,532],[185,552],[185,562],[147,562]])
  p.plate(wine,77,3,[[164,534],[167,536],[179,561],[176,561]])
  p.plate(violet,58,15,[[118,499],[146,492],[165,525],[153,537],[128,521]])
  p.plate(edge,65,5,[[121,497],[132,494],[151,523],[143,528]])
  p.plate(black,66,4,[[131,492],[143,494],[146,504],[136,507]])
  p.pipe(brass,[135,498,69],[142,497,69],1.4)
  p.spike(steel,[147,495,17],[149,423,7],26,30)
  p.spike(gunmetal,[129,503,40],[69,453,39],26,25)
  p.spike(edge,[121,486,45],[69,453,39],9,9)
  p.pipe(steel,[116,487,38],[116,487,50],10,9)
  p.pipe(black,[116,487,50],[116,487,53],6)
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
  mount(core,'crown',crown(),[0,111,5])
  for(const side of [-1,1]){
    mount(core,'wing'+side,mantle(side),[83,135,-26])
    const upper=mount(core,'arm'+side,arm(side),[70,134,0])
    const elbow=mount(upper,'elbow'+side,gauntlet(side),[89,177,8])
    const palm=mount(elbow,'hand'+side,hand(side),[105,234,30])
    mount(palm,'claws'+side,fingers(side),[108,253,37])
    const leg=mount(pelvis,'thigh'+side,thigh(side),[44,264,0])
    const knee=mount(leg,'knee'+side,shin(side),[68,343,0])
    mount(knee,'foot'+side,boot(side),[123,474,4])
  }
  const geometry=mergeGeometries(panels)
  for(const panel of panels)panel.dispose()
  geometry.boundingSphere=new Sphere(new Vector3(),445)
  const mesh=new Mesh(geometry,new MeshStandardMaterial({
    map:paint,vertexColors:true,metalness:.31,roughness:.51,emissive:0xffffff,emissiveIntensity:0,
  }))
  mesh.scale.setScalar(288/560)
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
  mesh.material.customProgramCacheKey=()=>'devil-armor-v1-'+palette.length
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
        diffuseColor.rgb*=mix(vec3(1.),.63+min(vec3(.73),paint.rgb*2.3),paint.a);
      #endif
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.42,.022,.004)*devilHeat;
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
      wing:part('wing'+s),arm:part('arm'+s),elbow:part('elbow'+s),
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
    head.position.y=112+3*roar
    head.rotation.set(.03*breathe+.12*guard-.34*roar,-.22*reach,0)
    for(const p of sides){
      const {s}=p, lead=s<0?reach:0, trail=s>0?reach:0
      p.wing.rotation.set(.05*breathe+.22*reach+.17*roar,s*(.1+.17*idle-.15*roar),s*(.38*roar+.22*reach+.05*breathe))
      p.arm.position.set(s*(70-25*guard),84+8*guard,32*guard)
      p.arm.rotation.set(-.04*idle-.97*lead-.16*trail-.62*roar-1.1*guard,
        s*.22*roar,s*(.035*breathe+.14*idle+.33*roar+.17*lead-1.45*guard),'ZXY')
      p.elbow.rotation.set(-.11*idle-.39*lead-.79*trail-.78*roar,
        -s*.31*trail,-s*.08*idle,'ZXY')
      p.elbow.quaternion.slerp(p.guardElbow,guard)
      p.hand.rotation.set(1.36*lead+.58*roar-.08*guard,s*(.35*roar+.15*lead),s*.21*guard)
      p.claws.rotation.x=-1.50+1.73*lead+1.22*roar
      p.thigh.rotation.set(-.29*lead-1.06*trail-.07*idle,-s*.09*roar,s*(.05*idle+.15*roar+.16*reach))
      p.knee.rotation.x=.08*idle+1.96*trail+.09*lead+.11*roar
      p.foot.rotation.set(-.09*lead+.32*trail,s*.06*idle,s*.05*roar)
    }
    for(const {bone,parent,local} of transforms){
      bone.updateMatrix()
      local.multiplyMatrices(parent,bone.matrix)
    }
  }
  pose('',{pose:'idle',time:0,phase:0,rage:0,defeat:0,paused:false},false)
  return pose
}
