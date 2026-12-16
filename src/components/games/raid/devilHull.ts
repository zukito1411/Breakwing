import { BufferGeometry, Euler, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion,
  Sphere, Vector3, Vector4, type Object3D, type Texture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Armor } from './mechArmor'
import type { DevilBossPose } from './types'

const black=0x141621, graphite=0x303440, gunmetal=0x474c57, steel=0x78808e, silver=0xb5bdca
const red=0xbb162b, wine=0x65162d, scarlet=0xe53332, gold=0xffaa13, amber=0xffdf46
const cobalt=0x272269, blue=0x4f4dc4, mist=0x94a7cb, pine=0x224438, jade=0x48735a
const ivory=0xfff9ea, pearl=0xcdd7e5, eye=0x45ff61, plasma=0xff4818
type Point=[number,number,number]
type Section=[number,number,number,number?,number?]
type Joint={bone:Group, pivot:Point}

// Bind coordinates use +Y down and +Z toward the player. Mirror the
// mechanical frame only. The shoulder assemblies are deliberately different.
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
    this.a.tube(tint,this.point(start),this.point(end),r,r2,r<4?6:10)
  }
  hose(tint:number,r:number,end:number,path:Point[],ribbed=false) {
    this.a.hose(tint,path.map(v=>this.point(v)),r,end,ribbed)
  }
  spike(tint:number,start:Point,end:Point,w:number,d:number) {
    this.a.spike(tint,this.point(start),this.point(end),w,d)
  }
  // A recessed drive with separated vanes, locking ring and an exposed spindle.
  drive(x:number,y:number,z:number,r:number) {
    this.hub(x,y,z,r)
    for(let i=0;i<10;i++){
      const t=Math.PI*.2*i
      const at=(d:number,a:number):[number,number]=>[x+r*d*Math.cos(t+a),y+r*d*Math.sin(t+a)]
      this.plate(i%2?gunmetal:steel,z+5,4,[at(.38,0),at(.8,.14),at(.84,.45),at(.49,.3)])
    }
    this.pipe(black,[x,y,z+5],[x,y,z+8],r*.48)
    this.pipe(silver,[x,y,z+8],[x,y,z+10],r*.39,r*.31)
    this.pipe(wine,[x,y,z+10],[x,y,z+11],r*.26)
    this.pipe(plasma,[x,y,z+11],[x,y,z+12],r*.13)
  }
  hub(x:number,y:number,z:number,r:number,lamp=false) {
    this.pipe(black,[x,y,z-8],[x,y,z],r)
    this.pipe(steel,[x,y,z],[x,y,z+3],r*.84,r*.75)
    this.pipe(graphite,[x,y,z+3],[x,y,z+5],r*.58)
    this.pipe(lamp?plasma:silver,[x,y,z+5],[x,y,z+7],r*.32)
  }
}

function chest() {
  const body=new Panels()
  body.shell(black,[[171,98,84],[193,174,118],[235,185,140],[272,124,114],[317,104,92]],.64)
  body.shell(graphite,[[201,86,46,0,48],[215,114,50,0,52],[259,86,40,0,63],[282,48,37,0,61]])
  body.shell(gunmetal,[[193,22,26,0,63],[204,46,28,0,69],[245,21,31,0,83],[263,8,24,0,81]])
  body.plate(black,97,6,[[-16,207],[16,207],[9,237],[0,250],[-9,237]])
  body.drive(0,292,57,24)
  body.plate(wine,102,6,[[-9,210],[9,210],[6,231],[0,244],[-6,231]])
  body.plate(plasma,106,3,[[-3,213],[3,213],[0,236]])
  for(const s of [-1,1]){
    const p=new Panels(s,body.a)
    p.pipe(gunmetal,[54,202,0],[152,204,0],37,31)
    p.pipe(black,[83,202,0],[99,203,0],42)
    p.pipe(steel,[93,202,0],[97,202,0],42)
    p.plate(gunmetal,67,18,[[18,194],[48,179],[91,200],[80,237],[52,229],[26,218]],-.21)
    p.plate(steel,77,6,[[28,191],[48,183],[83,199],[76,203],[45,191]],-.21)
    p.plate(graphite,78,13,[[10,256],[31,207],[58,222],[73,255],[43,262],[25,279],[0,281]],-.12)
    p.plate(steel,85,5,[[7,263],[32,219],[40,222],[16,261],[0,274]],-.10)
    p.plate(black,91,8,[[26,248],[42,226],[56,244],[52,254]],-.13)
    // Ribbed cheek plates frame the central heat vent.
    p.plate(gunmetal,86,10,[[19,203],[40,195],[71,208],[73,216],[45,211],[34,216]])
    p.plate(steel,94,4,[[25,204],[39,199],[63,209],[45,206],[36,208]])
    p.plate(wine,93,6,[[23,257],[37,229],[49,242],[36,256]])
    for(let j=0;j<3;j++){
      const x=29+j*3,y=252-j*6
      p.pipe(j===2?red:steel,[x,y,97],[x+10,y-2,97],1.8)
    }
    p.hose(gunmetal,5,3,[[76,202,39],[92,222,55],[70,253,77],[47,264,73],[40,283,51]])
    p.hose(silver,2,1.5,[[81,207,40],[97,222,58],[72,257,81],[51,267,77],[45,284,51]])
    p.hub(49,214,83,6)
    p.pipe(silver,[6,210,102],[3,233,103],1.9,1)
    p.hose(steel,4,2,[[11,206,93],[14,220,98],[9,244,96],[2,255,92]])
    p.hose(pine,6,4,[[40,189,22],[96,168,37],[113,219,58],[80,258,31]])
    p.hose(wine,3,2,[[109,200,31],[101,218,60],[94,252,51],[71,265,43]])
    p.hose(black,5,4,[[69,182,23],[87,191,53],[78,242,76],[50,249,77]])
    for(let i=0;i<5;i++)p.pipe(i%2?silver:steel,[53,207+i*7,68],[79,219+i*7,59],3,3.5)
    for(let i=0;i<3;i++){
      const x=17+13*i
      p.pipe(gunmetal,[6+i*8,269,63],[x,311-i*6,91],5,3.6)
      p.pipe(silver,[x,311-i*6,91],[x+2,317-i*6,94],4,3.5)
    }
    p.pipe(steel,[47,185,-16],[68,103,-33],5,3)
    p.pipe(black,[69,195,-16],[76,158,-21],10,8)
    p.pipe(steel,[76,158,-21],[77,154,-22],9)
    p.pipe(graphite,[21,192,-54],[45,273,-48],29,21)
    for(let j=0;j<5;j++)p.pipe(gunmetal,[7,202+j*13,-74],[42,210+j*12,-70],4)
  }
  // A second, smaller mask is embedded under the exposed turbine.
  body.shell(mist,[[232,24,25,72,47],[244,47,43,75,51],[265,36,40,77,52],[277,21,29,77,52]],.66)
  body.plate(black,73,5,[[59,244],[84,249],[89,261],[67,257]])
  body.plate(eye,76,2,[[64,247],[81,251],[79,255],[70,253]])
  body.plate(steel,74,7,[[67,257],[84,258],[88,271],[75,275]])
  body.spike(gold,[83,249,76],[43,222,81],10,9)
  body.spike(amber,[84,249,76],[97,217,66],10,10)
  body.pipe(red,[82,267,73],[83,275,73],5,4)
  return body
}

function crown() {
  const head=new Panels()
  head.shell(cobalt,[[126,38,34,0,26],[138,83,60,0,28],[171,87,68,0,32],[188,60,63,0,34]],.73)
  head.shell(black,[[143,54,20,0,59],[162,56,23,0,61],[184,38,21,0,61]])
  head.shell(ivory,[[157,12,16,0,71],[164,34,22,0,70],[181,31,23,0,70],[187,17,18,0,68]])
  for(const s of [-1,1]){
    const p=new Panels(s,head.a)
    p.plate(blue,57,15,[[21,136],[36,135],[45,153],[39,182],[24,180]],-.16)
    p.plate(cobalt,65,8,[[26,140],[33,140],[38,157],[35,177],[27,176]],-.14)
    p.plate(gunmetal,65,9,[[29,135],[39,142],[44,161],[39,177],[32,179],[35,154]],-.12)
    p.plate(blue,68,6,[[29,144],[35,145],[38,159],[36,167],[31,158]],-.09)
    p.plate(pearl,75,6,[[15,161],[21,158],[21,175],[15,181]],-.12)
    p.hub(25,170,68,5)
    p.pipe(silver,[27,146,69],[30,153,69],1.4)
    p.plate(eye,74,3,[[2,156],[23,150],[18,157],[7,160]])
    p.plate(graphite,76,6,[[1,146],[26,142],[24,150],[2,156]])
    p.spike(gold,[0,147,80],[87,91,50],16,12)
    p.spike(amber,[1,145,85],[70,97,56],8,6)
    p.spike(gold,[3,146,77],[55,83,54],9,9)
    p.spike(amber,[5,141,77],[23,100,75],7,5)
    p.spike(gold,[21,161,64],[64,145,47],6,5)
    p.spike(gold,[12,177,77],[34,196,74],6,4)
    for(let i=0;i<3;i++)p.pipe(graphite,[2,165+i*4,82],[10,167+i*4,82],.9)
  }
  head.plate(red,79,9,[[-9,122],[0,113],[9,122],[6,138],[0,143],[-6,138]])
  head.plate(amber,85,7,[[-10,135],[0,138],[10,135],[7,147],[0,153],[-7,147]])
  head.plate(red,83,9,[[-6,177],[6,177],[9,188],[0,194],[-9,188]])
  return head
}

// The red upper body rises on an exposed vertebral column above the mask.
function rider() {
  const top=new Panels()
  top.pipe(black,[0,146,12],[0,73,28],12,9)
  for(let i=0;i<4;i++)top.pipe(steel,[0,126-i*8,16+i*2],[0,123-i*8,17+i*2],12,11)
  top.shell(wine,[[68,28,27,0,21],[78,66,36,0,22],[88,41,33,0,23],[108,21,26,0,21]],.7)
  top.shell(ivory,[[51,9,13,0,30],[58,22,24,0,31],[70,21,22,0,32],[75,13,14,0,32]],.84)
  top.plate(black,43,3,[[-10,59],[0,62],[10,59],[7,66],[-7,66]])
  top.plate(graphite,39,5,[[-14,84],[0,86],[14,84],[10,98],[0,102],[-10,98]])
  top.plate(scarlet,42,4,[[-7,84],[7,84],[4,101],[-4,101]])
  top.pipe(red,[0,69,43],[0,74,43],3)
  for(const side of [-1,1]){
    const p=new Panels(side,top.a)
    p.spike(cobalt,[25,73,10],[63,4,-13],18,17)
    p.spike(blue,[29,66,16],[61,6,-8],10,9)
    p.spike(gold,[31,62,21],[58,15,3],5,4)
    p.spike(blue,[19,69,13],[31,28,6],10,8)
    p.spike(ivory,[4,62,42],[20,48,38],4,4)
    p.plate(eye,45,2,[[1,63],[8,61],[6,64],[2,65]])
    p.plate(red,32,19,[[9,72],[34,56],[49,59],[39,75],[31,83],[12,88]],-.22)
    p.plate(scarlet,42,6,[[4,78],[23,69],[47,65],[30,79],[11,86]],-.18)
    p.plate(wine,42,5,[[12,75],[21,70],[34,71],[21,78],[13,79]])
    p.pipe(gold,[13,76,45],[23,72,44],1.4)
    p.plate(pearl,42,4,[[7,64],[10,62],[11,70],[7,72]])
    p.pipe(graphite,[1,67,44],[5,68,44],.65)
    p.pipe(silver,[26,80,19],[27,95,24],5,4)
    p.pipe(graphite,[27,94,24],[27,107,32],4)
    p.pipe(pearl,[27,99,27],[29,111,35],5,4)
    p.pipe(black,[29,111,35],[30,118,39],4,3)
  }
  return top
}

function shoulder(side:number) {
  const p=new Panels(side)
  p.pipe(graphite,[102,200,0],[182,196,0],39,34)
  p.pipe(steel,[121,200,0],[127,199,0],40)
  p.hose(pine,5,4,[[109,184,-4],[107,222,34],[144,232,38],[163,215,4]])
  if(side<0){
    // Oversized, outward-facing blue helmet with a stepped brow and cheek.
    p.shell(mist,[[145,51,51,149,1],[156,81,80,147,3],[181,98,92,148,6],
      [215,90,84,146,7],[232,59,60,146,3]],.64)
    p.plate(gunmetal,40,16,[[104,167],[118,141],[155,134],[181,142],[194,161],[173,157],[127,155]])
    p.plate(silver,48,6,[[121,143],[151,137],[178,145],[183,151],[153,145],[119,151]])
    p.plate(black,53,13,[[133,179],[194,170],[196,197],[177,210],[145,202]])
    p.plate(eye,61,3,[[157,186],[182,179],[177,187],[164,191]])
    p.plate(mist,58,13,[[107,183],[143,159],[163,171],[153,198],[149,220],[129,231],[112,217]])
    p.plate(pearl,63,8,[[127,182],[147,165],[157,175],[144,185],[134,207]])
    p.plate(mist,63,11,[[177,194],[196,190],[199,212],[181,222],[169,210]])
    p.plate(mist,63,9,[[149,172],[179,156],[203,167],[193,176],[151,184]])
    p.plate(red,68,9,[[191,207],[202,205],[201,222],[192,224]])
    p.spike(gold,[185,173,73],[126,122,66],17,14)
    p.spike(amber,[184,174,77],[126,154,84],11,12)
    p.spike(gold,[187,173,66],[207,133,31],13,11)
    p.plate(steel,61,9,[[117,173],[135,161],[141,164],[135,189],[125,212],[118,211]])
    p.plate(mist,65,7,[[119,176],[133,166],[130,191],[124,204]])
    p.plate(graphite,65,6,[[135,193],[150,184],[146,210],[132,217]])
    p.plate(silver,69,4,[[136,194],[145,189],[142,205],[134,212]])
    p.plate(silver,69,7,[[176,196],[195,190],[198,209],[189,215],[174,207]])
    for(let j=0;j<3;j++)p.pipe(graphite,[181,198+j*4,74],[193,196+j*4,74],1.1)
    p.hub(117,202,61,11)
    p.hose(graphite,4,3,[[114,183,43],[97,198,61],[111,224,52],[141,231,25]])
  } else {
    // Exposed rotary drive. Run the bracing rails behind its circular face.
    p.pipe(black,[131,190,6],[208,178,4],30,29)
    for(const x of [165,187,201])p.pipe(steel,[x,184,4],[x+7,183,4],32,31)
    p.pipe(gunmetal,[208,178,4],[215,178,4],25,22)
    p.pipe(black,[215,178,4],[218,178,4],15)
    p.plate(graphite,42,25,[[89,195],[106,161],[143,151],[189,164],[199,191],[174,215],[132,222]])
    p.plate(steel,56,9,[[105,182],[118,161],[146,154],[179,164],[155,167],[135,165]])
    for(const offset of [-10,10]){
      p.pipe(black,[126,192+offset,53],[186,184+offset,45],8)
      p.pipe(silver,[131,192+offset,59],[184,184+offset,51],3.5)
    }
    p.drive(124,193,60,33)
    p.pipe(gunmetal,[148,190,51],[189,185,48],7,6)
    p.pipe(steel,[158,189,55],[177,187,53],5)
    p.pipe(gold,[177,187,53],[180,186,53],6)
    p.hub(181,185,46,10)
    p.plate(graphite,34,9,[[174,165],[192,152],[207,154],[216,179],[212,200],[199,208],[191,191]])
    for(let j=0;j<4;j++)p.pipe(steel,[194+j*3,158+j*3,40],[187+j*4,170+j*4,41],1.8)
    p.hose(wine,3,2,[[190,194,25],[166,229,30],[149,226,34],[134,216,42]])
    p.spike(gunmetal,[107,168,3],[161,98,-31],23,17)
  }
  return p
}

function arm(side:number) {
  const p=new Panels(side)
  p.pipe(black,[72,131,0],[89,177,8],29,24)
  p.pipe(graphite,[61,129,0],[89,132,0],29)
  p.hose(black,5,4,[[72,132,11],[106,141,16],[112,161,28],[101,189,28]])
  p.pipe(steel,[61,142,13],[71,175,19],6,5)
  p.pipe(gunmetal,[81,138,-1],[98,169,3],7,5)
  p.plate(graphite,26,15,[[56,134],[84,129],[101,158],[85,179],[69,163]])
  p.plate(gunmetal,34,8,[[68,141],[80,137],[94,158],[86,167]])
  p.hose(pine,4,4,[[58,129,9],[58,158,26],[82,174,28],[91,182,13]])
  p.pipe(graphite,[65,178,8],[115,177,8],18)
  p.pipe(silver,[108,177,8],[115,177,8],15,13)
  p.hub(90,176,22,12)
  return p
}

function gauntlet(side:number) {
  const p=new Panels(side)
  p.shell(black,[[169,38,48,89,7],[181,59,61,92,12],[206,60,71,98,19],[227,48,53,104,24],[239,32,36,105,29]],.56)
  p.plate(gunmetal,44,15,[[66,187],[97,172],[117,182],[129,213],[111,229],[85,223]])
  p.plate(graphite,52,10,[[74,189],[96,178],[111,187],[121,214],[90,220]])
  p.plate(steel,59,5,[[79,193],[104,185],[109,189],[85,198]])
  p.plate(black,59,6,[[87,202],[112,194],[117,209],[95,215]])
  for(let i=0;i<3;i++)p.pipe(steel,[90+i*3,202+i*5,63],[108+i*2,197+i*5,63],1.5)
  p.pipe(graphite,[114,177,14],[135,218,24],8,10)
  p.pipe(silver,[125,195,24],[134,216,32],3)
  p.pipe(steel,[101,220,24],[102,226,27],26,25)
  p.pipe(graphite,[102,226,27],[106,239,31],25,19)
  p.hub(110,219,48,6)
  p.plate(steel,48,8,[[64,190],[72,185],[85,215],[83,226],[75,220]])
  p.pipe(gunmetal,[75,191,51],[88,225,52],4,3)
  p.pipe(amber,[81,207,52],[82,210,52],4.6)
  p.hose(wine,2.5,2.2,[[101,173,27],[127,184,42],[132,215,43],[108,231,38]])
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
    p.pipe(silver,[x+(i-1),y-3,41],[x+(i-1),y,42],3.8)
    p.pipe(gunmetal,[x+(i-1),y,42],[x+(i-1)*2,y+6,47],3.3,2.8)
    p.spike(pearl,[x+(i-1)*2,y+6,47],[x+(i-1)*2,y+6,54],5,5)
  }
  return p
}

// Detached ribs and gaps between the vanes give the trailing edges their
// torn outline from either side. The leading beam carries the wing load.
function wing(side:number) {
  const p=new Panels(side)
  p.pipe(black,[41,203,-46],[142,83,-90],29,19)
  p.pipe(steel,[47,176,-28],[140,81,-68],6,4)
  p.plate(graphite,-51,25,[[39,176],[89,110],[125,92],[202,31],[256,18],[306,53],
    [335,102],[282,81],[205,77],[131,142],[72,212]],-.18)
  p.plate(steel,-38,10,[[65,144],[126,89],[185,39],[250,15],[281,30],[242,24],
    [191,46],[132,98],[112,129]],-.18)
  p.plate(gunmetal,-33,16,[[87,143],[131,99],[190,48],[246,25],[280,42],[209,64],
    [151,116],[110,157]],-.17)
  p.plate(graphite,-24,9,[[117,126],[138,100],[193,55],[228,40],[206,60],[159,105],[144,109]],-.17)
  p.plate(steel,-21,4,[[246,40],[270,45],[292,57],[269,50]],-.17)
  p.hose(wine,3,1,[[81,148,-34],[137,97,-40],[212,43,-66],[269,34,-89]])
  p.hose(black,4,2,[[47,156,-53],[105,94,-82],[157,55,-101],[217,41,-115]])
  // Stepped leading edges and inset seams catch the light as the wings bank.
  p.plate(gunmetal,-34,9,[[188,61],[242,30],[278,41],[314,70],[292,66],[263,51],[232,54],[204,73]],-.17)
  p.plate(steel,-27,7,[[208,49],[242,32],[277,42],[248,40]],-.17)
  p.plate(graphite,-39,8,[[227,59],[258,51],[293,68],[316,87],[283,76],[260,63]],-.18)
  p.pipe(wine,[196,62,-60],[215,71,-66],3)
  p.pipe(red,[215,71,-66],[263,52,-70],2.2)
  p.pipe(steel,[107,135,-41],[164,87,-54],3,2)
  p.drive(81,158,-29,24)
  p.hose(steel,4,2,[[84,147,-46],[115,102,-55],[190,46,-74],[249,25,-83]])
  p.plate(gunmetal,-34,12,[[108,122],[129,94],[170,66],[150,97],[133,107],[117,132]],-.06)
  p.plate(silver,-28,5,[[110,123],[131,96],[158,78],[128,107]],-.06)
  p.plate(wine,-25,6,[[104,146],[127,118],[154,100],[138,118],[129,120]])
  p.plate(steel,-31,6,[[172,66],[195,47],[237,31],[211,48],[187,57],[179,69]],-.09)
  p.hub(166,76,-48,13)
  // Increasing rear sweep keeps the tips behind the shoulders as they open.
  const vanes:[number,number,number,number,number][]=[
    [253,54,343,151,53],[216,55,314,205+16*side,65],[182,80,270,200-13*side,59],
    [148,111,223,207,51],[112,137,177,237,48],[86,164,129,233,41],
  ]
  for(const [i,[x,y,u,v,w]] of vanes.entries()){
    const z=-102+i*10, h=v-y, dx=u-x
    const at=(t:number,d:number):[number,number]=>[x+dx*t+w*d,y+t*h]
    const notch=(i+side+1)%3===0?.52:.68
    p.pipe(black,[x,y,z-3],[x,y,-45-.18*x],11)
    p.plate(i%2?graphite:gunmetal,z,14,[at(0,-.39),at(-.06,.19),at(.23,.46),at(.52,.43),
      at(.49,.27),at(.85,.25),at(.76,.13),at(1,0),at(notch,-.12),at(.58,-.27),
      at(.81,-.38),at(.52,-.48),at(.20,-.44)])
    p.plate(i%2?gunmetal:steel,z+8,6,[at(0,-.24),at(.14,.12),at(.45,.24),at(.84,.05),at(.43,.04)])
    p.plate(black,z+10,5,[at(.26,-.39),at(.13,-.23),at(.29,-.12),at(.56,-.19),at(.42,-.31)])
    p.pipe(wine,[...at(.27,-.36),z+14],[...at(.4,-.21),z+14],2.8,1.7)
    p.pipe(red,[...at(.4,-.21),z+14],[...at(.53,-.23),z+14],1.7,1)
    // Offset overlapping outer shells to expose the inner broken struts.
    p.plate(graphite,z+14,7,[at(.18,-.08),at(.25,.17),at(.45,.25),at(.56,.16),
      at(.83,.12),at(.59,-.05),at(.35,-.09)])
    p.plate(steel,z+18,4,[at(.29,.12),at(.33,.18),at(.52,.18),at(.48,.12)])
    p.plate(gunmetal,z+16,5,[at(.45,-.32),at(.34,-.24),at(.47,-.13),
      at(.67,-.14),at(.59,-.23),at(.77,-.25)])
    p.spike(steel,[...at(.31,-.42),z+11],[...at(.78,-.4),z+3],5,4)
    p.spike(graphite,[...at(.25,-.45),z],[...at(.89,-.59),z-18],11,9)
  }
  return p
}

function trunk(){
  const core=new Panels()
  core.shell(black,[[272,82,73],[308,111,104],[340,179,126],[379,240,156],
    [417,232,136],[449,166,113],[467,78,71]],.75)
  core.shell(graphite,[[305,56,48,0,27],[337,111,73,0,32],[388,148,84,0,42],
    [418,127,72,0,45],[457,57,61,0,31]],.62)
  for(const side of [-1,1]){
    const p=new Panels(side,core.a)
    p.hose(pine,19,13,[[40,308,7],[80,341,9],[140,393,1],[173,414,-21],[194,396,-58]])
    p.hose(black,11,8,[[50,313,31],[104,357,45],[140,389,59],[164,421,-16]])
    p.hose(steel,4,3,[[45,317,45],[95,349,53],[119,379,64],[164,420,-12]])
    for(let i=0;i<5;i++){
      const y=317+i*25, x=52+Math.sin(i*.81)*38
      p.plate(i%2?graphite:gunmetal,81-i,13,[[5,y+6],[x-9,y-4],[x+27,y+16],[x+13,y+30],[x-8,y+15],[9,y+27]],-.25)
      p.pipe(steel,[11,y+11,87],[x-7,y+2,86-x*.24],2.2)
      p.pipe(black,[x,y+6,60],[x+27,y+26,53],7,6)
    }
    p.hose(graphite,10,6,[[53,305,24],[23,335,85],[42,397,100],[71,443,59],[68,458,13]])
    p.hose(steel,2.6,2,[[51,309,34],[20,337,94],[37,398,108],[67,446,65],[67,458,13]])
    p.hose(wine,5,3,[[63,318,30],[45,338,71],[62,394,83],[92,419,67]])
    p.hose(black,7,6,[[45,286,24],[101,343,23],[136,373,46],[110,420,51],[57,438,20]])
    p.hose(graphite,5,4,[[26,312,17],[54,344,88],[101,388,82],[74,424,77],[53,435,32]])
    p.hose(silver,2,2,[[26,315,17],[56,341,94],[106,389,82],[79,428,77],[59,438,32]])
    p.hub(50,356,83,13)
    p.drive(89,402,66,22)
    p.plate(steel,76,11,[[12,362],[31,369],[25,408],[11,423],[14,398]])
    p.plate(graphite,82,9,[[13,368],[25,374],[21,402],[10,418],[16,390]])
    p.hose(wine,4,3,[[7,345,78],[28,363,90],[49,402,100],[35,430,79],[10,442,58]])
    for(let j=0;j<4;j++){
      const y=372+j*14
      p.pipe(gunmetal,[6,y,92],[27,y+3,96],4,3)
      p.pipe(silver,[17,y+2,96],[22,y+3,97],4)
    }
    p.pipe(steel,[37,423,74],[54,451,54],8,7)
    p.pipe(black,[45,435,67],[49,443,61],9)
    p.pipe(amber,[48,440,65],[49,443,63],9)
    p.hub(108,375,44,9)
    p.hub(126,402,18,13)
    for(let i=0;i<3;i++){
      const x=8+10*i
      p.pipe(black,[x,421,68],[x+10,449,55],9)
      p.pipe(steel,[x+8,437,61],[x+11,442,58],10)
    }
  }
  for(let i=0;i<6;i++)core.pipe(gunmetal,[0,332+17*i,85],[0,343+17*i,88],12,9)
  return core
}

// Vary the end offsets, lengths and depth of each trailing bundle. The
// anchors stay hidden inside the lower shell even at maximum deflection.
function cables(side:number) {
  const p=new Panels(side)
  for(let i=0;i<8;i++){
    const x=10+i*12, y=443-i*6, z=58-i*11
    const spread=i*14+22*Math.sin(i*3.1+side*1.7), fall=582-i*12+side*(i%3)*13
    const tint=[steel,black,gunmetal,wine,graphite,pine,graphite,silver][i]
    p.hose(tint,i%3===0?6:10,.65,[[x,y-23,z],[x+4,y+9,z+10],
      [x+spread*.35,y+53,z+17],[x+spread*.92+side*17,fall-34,z-8],
      [x+spread*.72+side*36,fall,z-60]])
  }
  p.hose(steel,4,1,[[20,405,46],[13,446,86],[25,521,61],[103+side*41,569,46],[166+side*52,613,8]])
  p.hose(graphite,6,.6,[[33,414,47],[21,461,63],[39,530,38],[96+side*36,571,21],[160+side*57,618,16]])
  p.hose(pine,14,3,[[80,386,-21],[143,424,-30],[200,428,-23],[228,462,-15],[190,505,27]])
  p.hose(graphite,11,1,[[29,433,24],[77,482,38],[61,535,46],[24,553,51],[27,573,57]])
  p.hose(silver,3,1,[[28,433,34],[72,481,48],[57,531,56],[20,550,58],[26,577,58]])
  return p
}

// In bind space a neck is a ribbed sleeve along Z. The vertex shader bends
// its rings along the animated spine without scaling their cross sections.
const neckIds=[0,1,2] as const
const anchors:Point[]=[[99,395,-36],[88,375,-38],[88,415,2]]
function neck(side:number,i:number){
  const p=new Panels(side)
  const [x,y,z]=anchors[i]
  p.hose(i===1 ? pine : jade,i===0?20:15,i===0?13:10,[[x,y,z],[x,y,z+1]],true)
  return p
}

// Each head has a hinged lower mandible, paired fangs, optics, cheek vents
// and a segmented ferrule where the flexible hose enters the skull.
function serpent(){
  const head=new Panels()
  head.pipe(black,[0,0,-19],[0,0,1],13,18)
  head.pipe(gunmetal,[0,0,-15],[0,0,-9],17,16)
  head.pipe(gold,[0,0,-10],[0,0,-7],16,17)
  head.shell(pine,[[-21,12,19,0,-1],[-16,35,33,0,-1],[-7,46,40,0,0],[7,41,35,0,-1],[14,28,25,0,-3]],.76)
  head.shell(black,[[-11,27,16,0,11],[-4,36,17,0,12],[7,27,14,0,12],[12,21,11,0,9]])
  head.plate(wine,20,4,[[-12,3],[12,3],[9,10],[-9,10]])
  head.plate(red,20,7,[[-4,-10],[0,-17],[4,-10],[3,-2],[0,1],[-3,-2]])
  for(const s of [-1,1]){
    const p=new Panels(s,head.a)
    p.plate(jade,16,9,[[2,-17],[13,-16],[22,-9],[20,-4],[9,-8],[3,-9]],-.22)
    p.plate(eye,22,2,[[2,0],[16,-5],[12,1],[4,3]],-.09)
    p.spike(ivory,[1,-5,23],[31,-24,9],7,6)
    p.spike(amber,[3,-6,22],[14,-22,11],4,4)
    p.plate(silver,16,9,[[13,2],[21,-3],[19,10],[16,16],[11,6]],-.13)
    p.plate(gunmetal,13,6,[[7,-18],[17,-15],[21,-8],[18,-5],[11,-10]],-.12)
    p.pipe(gold,[12,-13,16],[19,-9,15],1.25)
    p.pipe(gunmetal,[16,4,3],[23,4,3],6,5)
    p.pipe(amber,[23,4,3],[24,4,3],2.4)
    p.spike(ivory,[10,4,23],[8,16,27],6,5)
    p.spike(pearl,[5,4,22],[4,10,25],4,3)
  }
  return head
}

function jaw(){
  const lower=new Panels()
  lower.shell(gunmetal,[[6,26,20,0,10],[13,29,24,0,9],[19,19,21,0,10],[21,12,13,0,11]])
  lower.plate(red,22,6,[[-6,12],[6,12],[5,21],[0,24],[-5,21]])
  lower.pipe(plasma,[0,6,11],[0,6,17],4,3)
  for(const s of [-1,1]){
    const p=new Panels(s,lower.a)
    p.spike(pearl,[11,11,20],[13,2,23],5,4)
    p.plate(steel,19,5,[[6,14],[13,9],[14,14],[8,20]])
  }
  return lower
}

export function buildDevilHull(paint:Texture) {
  const model=new Group(), frame=new Group()
  frame.name='devil-frame'
  frame.position.y=300
  model.add(frame)
  const panels:BufferGeometry[]=[]
  const root:Joint={bone:frame,pivot:[0,0,0]}
  function mount(parent:Joint,name:string,p:Panels,at:Point,neckSlot=-1):Joint {
    const pivot=p.point(at)
    const bone=p.a.mount(parent.bone,name,pivot[0]-parent.pivot[0],pivot[1]-parent.pivot[1],pivot[2]-parent.pivot[2])
    const geo:BufferGeometry=bone.userData.panel
    delete bone.userData.panel
    delete geo.userData.islands
    const {position,uv,color}=geo.attributes
    const flags=new Float32Array(position.count*3)
    for(let i=0;i<position.count;i++){
      uv.setXY(i,.5+position.getX(i)/712,-position.getY(i)/612)
      flags[3*i]=panels.length
      flags[3*i+2]=neckSlot+1
      flags[3*i+1]=color.getY(i)>.42 && color.getX(i)<.1 ? 1 :
        color.getX(i)>.5 && color.getY(i)<.08 && color.getZ(i)<.013 ? 2 : 0
    }
    geo.translate(-pivot[0],-pivot[1],-pivot[2])
    geo.setAttribute('devilPart',new Float32BufferAttribute(flags,3))
    bone.userData.index=panels.length
    panels.push(geo)
    return {bone,pivot}
  }
  const rootBody=mount(root,'trunk',trunk(),[0,305,0])
  const core=mount(rootBody,'chest',chest(),[0,293,0])
  const head=mount(core,'crown',crown(),[0,180,35])
  mount(head,'rider',rider(),[0,139,16])
  for(const side of [-1,1]){
    mount(core,'wing'+side,wing(side),[48,193,-44])
    mount(core,'shoulder'+side,shoulder(side),[113,202,0])
    const upper=mount(core,'arm'+side,arm(side),[70,134,0])
    const elbow=mount(upper,'elbow'+side,gauntlet(side),[89,177,8])
    const palm=mount(elbow,'hand'+side,hand(side),[105,234,30])
    mount(palm,'claws'+side,fingers(side),[108,253,37])
    mount(rootBody,'cables'+side,cables(side),[61,403,0])
    for(const i of neckIds){
      const name=side+'-'+i
      const slot=2*i+(side>0?1:0)
      const stem=mount(rootBody,'neck'+name,neck(side,i),anchors[i],slot)
      const mask=mount(stem,'serpent'+name,serpent(),[0,0,0])
      mount(mask,'jaw'+name,jaw(),[0,4,3])
    }
  }
  const geometry=mergeGeometries(panels)
  for(const panel of panels)panel.dispose()
  geometry.boundingSphere=new Sphere(new Vector3(),530)
  const mesh=new Mesh(geometry,new MeshStandardMaterial({
    map:paint,vertexColors:true,metalness:.32,roughness:.48,emissive:0xffffff,emissiveIntensity:0,
  }))
  mesh.scale.setScalar(288/743)
  mesh.name='devil-shell'
  model.add(mesh)
  return model
}

export type DevilBite = {
  slot:number
  reach:number
  coil:number
  gape:number
  dx:number
  dy:number
}

export type DevilMotion = {
  bite?:DevilBite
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
  const curves=Array.from({length:neckIds.length*2*3},()=>new Vector4())
  const forward=new Vector3(0,0,1), aim=new Quaternion()
  const impact=new Vector3(),localTarget=new Vector3(),end=new Vector3(),inverse=new Matrix4()
  mesh.material.customProgramCacheKey=()=>'devil-fangs-v2-'+palette.length
  mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.devilBones={value:palette}
    shader.uniforms.devilHeat=power
    shader.uniforms.devilCurves={value:curves}
    shader.vertexShader=`uniform mat4 devilBones[${palette.length}];
      uniform vec4 devilCurves[${curves.length}];
      attribute vec3 devilPart;
      varying float devilLight;
    `+shader.vertexShader
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      mat4 rigid=devilBones[int(devilPart.x)];
      vec3 localPoint=position;
      if(devilPart.z>0.) {
        int n=(int(devilPart.z)-1)*3;
        vec4 a=devilCurves[n], b=devilCurves[n+1], c=devilCurves[n+2];
        float t=clamp(position.z,0.,1.), u=1.-t;
        vec3 center=3.*u*u*t*a.xyz+3.*u*t*t*b.xyz+t*t*t*c.xyz;
        vec3 tangent=3.*(u*u*a.xyz+2.*u*t*(b.xyz-a.xyz)+t*t*(c.xyz-b.xyz));
        // A travelling wave with zero displacement at the socket and jaw.
        float phase=a.w-9.*t;
        float amp=4.*u*t*b.w;
        vec3 lateral=vec3(.86,.2,.48);
        center+=lateral*amp*sin(phase);
        tangent+=lateral*(4.*(1.-2.*t)*b.w*sin(phase)-9.*amp*cos(phase));
        vec3 axis=normalize(tangent+vec3(.0001));
        vec3 across=normalize(cross(axis,abs(axis.z)>.95 ? vec3(0.,1.,0.) : vec3(0.,0.,1.)));
        vec3 up=cross(axis,across);
        localPoint=center+(across*position.x+up*position.y)*mix(1.,c.w,t);
        objectNormal=across*normal.x+up*normal.y;
      }
      objectNormal=mat3(rigid)*objectNormal;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed=(rigid*vec4(localPoint,1.)).xyz;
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
      // This hook runs before Three multiplies the surface by its vertex color.
      // Heat follows red conduits, leaving the dark steel legible in rage.
      float conduit=smoothstep(.035,.23,vColor.r-max(vColor.g,vColor.b));
      totalEmissiveRadiance+=(vec3(.038,.002,.001)+vec3(.75,.034,.005)*conduit)*devilHeat;
      // Narrow cool reflections separate overlapping graphite vanes.
      #ifndef FLAT_SHADED
        float vaneEdge=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
        totalEmissiveRadiance+=vec3(.045,.081,.135)*vaneEdge*vaneEdge*vaneEdge*(1.-.65*devilHeat);
      #endif
      if(devilLight>.5) {
        vec3 lightColor=devilLight<1.5?vec3(.16,1.,.09):vec3(1.,.075,.006);
        totalEmissiveRadiance+=lightColor*(1.65+2.4*devilHeat);
      }
    `)
  }
  const part=(name:string)=>frame.getObjectByName(name)!
  const core=part('chest'), head=part('crown'), rider=part('rider'), body=part('trunk')
  // Solve the crossed guard in the chest frame. Offset the wrists in
  // height and depth so one forearm clears the other during the fold.
  const sides=[-1,1].map(s=>{
    const upper=new Quaternion().setFromEuler(new Euler(-1.1,0,-1.45*s,'ZXY'))
    const crossed=new Quaternion().setFromEuler(new Euler(-.14+s*.20,0,-s*(1.66+s*.22),'ZXY'))
    return {s,guardElbow:upper.invert().multiply(crossed),
      wing:part('wing'+s),cables:part('cables'+s),
      serpents:neckIds.map(i=>{
        const name=s+'-'+i,slot=2*i+(s>0?1:0)
        return {i,slot,stem:part('neck'+name),mask:part('serpent'+name),lower:part('jaw'+name),
          a:curves[slot*3],b:curves[slot*3+1],c:curves[slot*3+2]}
      }),
      shoulder:part('shoulder'+s),arm:part('arm'+s),elbow:part('elbow'+s),
      hand:part('hand'+s),claws:part('claws'+s)}
  })
  let last=-1, prior='', reach=0, guard=0, roar=0, idle=0
  function pose(id:string, state:DevilMotion, reduced:boolean, worldTarget?:Vector3) {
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
    body.position.y=-305+3*breathe-18*defeat
    body.rotation.set(.04*idle+.21*defeat,.11*reach,.02*breathe-.07*defeat)
    core.rotation.set(.025*breathe+.2*reach-.19*roar,.14*reach-.08*idle,-.085*reach)
    rider.rotation.set(.07*breathe+.16*roar,.15*idle-.13*reach,-.05*breathe)
    head.rotation.set(.03*breathe+.08*guard-.13*roar,-.15*reach,0)
    if(state.bite && worldTarget){
      // The sleeve, the rigid skull and the protection mask all use the
      // same model-space point, even for a banked or side-facing boss.
      mesh.worldToLocal(impact.copy(worldTarget))
      frame.updateMatrix()
      body.updateMatrix()
      impact.applyMatrix4(inverse.multiplyMatrices(frame.matrix,body.matrix).invert())
    }
    for(const p of sides){
      const {s}=p, lead=s<0?reach:0, trail=s>0?reach:0
      p.wing.rotation.set(.06*breathe+.12*lead,-s*(.04*idle+.15*guard-.09*roar),
        s*(.037*breathe+.09*roar-.1*guard-.22*defeat))
      p.shoulder.rotation.set(.035*breathe+.13*lead,s*(.06*idle-.09*roar),s*(.14*roar+.1*lead+.025*breathe))
      p.arm.position.set(s*(131-86*guard),75+4*guard,12+58*guard)
      p.arm.rotation.set(-.09-.04*idle-.95*lead-.16*trail-.62*roar-1.01*guard,
        s*.22*roar,s*(.035*breathe+.14*idle+.33*roar+.17*lead-1.45*guard),'ZXY')
      p.elbow.rotation.set(-.15-.11*idle-.30*lead-.67*trail-.66*roar,
        -s*.31*trail,-s*.08*idle,'ZXY')
      p.elbow.quaternion.slerp(p.guardElbow,guard)
      p.hand.rotation.set(1.36*lead+.58*roar-.08*guard,s*(.35*roar+.15*lead),s*.21*guard)
      p.claws.rotation.x=-1.50+1.73*lead+1.22*roar
      const drift=reduced?0:Math.sin(time*.0017+phase+s*.7)
      p.cables.rotation.set(.045*drift+.14*reach,-s*.08*idle,.08*drift+s*(.125*roar-.06*guard))
      for(const {i,slot,stem,mask,lower,a,b,c} of p.serpents){
        const bite=worldTarget && state.bite?.slot===slot ? state.bite : undefined
        const strike=bite?.reach ?? 0, coil=bite?.coil ?? 0
        const clock=phase+slot*2.39+time*(.0022+.00027*i+.00013*s)
        const sway=reduced ? 0 : Math.sin(clock)
        const lift=reduced ? 0 : Math.sin(clock*1.21+.9)
        const curl=reduced ? 0 : Math.cos(clock*.93)
        const width=i===0?308:i===1?221:265
        const height=i===0?265-s*14:i===1?252+s*10:342-s*14
        const rise=(i===0?27:i===1?18:-9)*roar
        const [x,y,z]=anchors[i]
        // Root at the lower hull, not at the animated chest or wrist.
        mask.position.set(s*(width-x+17*sway-20*coil),y-height+14*lift+rise+31*coil-17*defeat,
          46+18*i-z+19*curl+16*idle-24*coil)
        if(strike)mask.position.lerp(localTarget.copy(impact).sub(stem.position),strike)
        const size=(i===0?1:.82)*(1+.14*coil)+(i===0?.56:.74)*strike
        mask.scale.setScalar(size)
        const turning=1-strike
        mask.rotation.set((.15*lift-.16*roar)*turning+.22*strike,
          s*(.31*curl+(i===0?.18:i===1?-.27:-.58))*turning,s*(.24*sway-.08*guard)*turning)
        if(strike){
          localTarget.copy(mask.position)
          localTarget.z+=.91*localTarget.length()
          aim.setFromUnitVectors(forward,localTarget.normalize())
          mask.quaternion.slerp(aim,.82*strike)
        }
        lower.rotation.x=(bite ? 1.04*bite.gape : .085*(1+lift)+.44*roar)
        // Match the last ring to the back of the skull, including rotation.
        end.set(0,0,-12*size).applyQuaternion(mask.quaternion).add(mask.position)
        const out=i===0?124:i===1?94:112
        a.set(s*(out+12*curl+strike*71),-38-18*i+14*lift+end.y*strike*.25,
          4+end.z*strike*.28,clock*1.7)
        const wave=strike*Math.min(105,end.length()*.063)
        b.set(s*(width-x-62+19*sway),y-height+44+22*curl,54+i*8,reduced?0:10+wave)
        b.x+=(end.x*.64+s*(73-wave)-b.x)*strike
        b.y+=(end.y*.73+49-b.y)*strike
        b.z+=(end.z*.67-b.z)*strike
        c.set(end.x,end.y,end.z,1+strike*.45)
      }
    }
    for(const {bone,parent,local} of transforms){
      bone.updateMatrix()
      local.multiplyMatrices(parent,bone.matrix)
    }
  }
  pose('',{pose:'idle',time:0,phase:0,rage:0,defeat:0,paused:false},false)
  return pose
}
