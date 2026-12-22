import { BufferGeometry, Euler, Uint8BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion,
  Sphere, Vector3, Vector4, type Object3D, type Texture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Armor, SUIT_ATLAS_SIZE, unwrapArmor } from './mechArmor'
import type { DevilBossPose } from './types'

const black=0x141621, graphite=0x303440, gunmetal=0x474c57, steel=0x78808e, silver=0xb5bdca
const red=0x127c78, wine=0x0d3539, scarlet=0x2ab5a0, gold=0xffaa13, amber=0xffdf46
const basalt=0x232634, nickel=0x989fae, slate=0x586173, enamel=0x667ba5
const brass=0xb7680e, emerald=0x9eff59, ruby=0xaa4808
const cobalt=0x123942, blue=0x287770, mist=0x94a7cb, pine=0x224438, jade=0x26847c
const ivory=0xfde8c2, pearl=0xcdd7e5, eye=0x45ff61, plasma=0xff4818
type Point=[number,number,number]
type Section=[number,number,number,number?,number?]
type Joint={bone:Group, pivot:Point}

// Bind coordinates use +Y down and +Z toward the player. Mirror the
// mechanical frame only. The shoulder assemblies are deliberately different.
class Panels {
  constructor(readonly side = 1, readonly a = new Armor(.19)) {}
  point([x,y,z]:Point):Point { return [this.side*x,-y,z] }
  shell(tint:number, sections:Section[], round=0) {
    const rings=sections.map(([y,w,d,x=0,z=0]):Section=>[-y,w,d,x*this.side,z]).reverse()
    if(round) this.a.curve(tint,rings,round,12)
    else this.a.hull(tint,rings)
  }
  plate(tint:number,z:number,d:number,path:[number,number][],slope=0,tilt=0) {
    this.a.plate(tint,z,d,path.map(([x,y])=>[x*this.side,-y]),.14,slope*this.side,-tilt)
  }
  // Shell rows run from crown to chin. Reflect winding as well as X
  // because these surfaces face +Z, opposite the playable suits.
  wrap(colors:number[],rows:Point[][]){
    this.a.wrap(-this.side,colors,rows.map(row=>row.map(([x,y,z])=>[-x,-y,z])))
  }
  fold(rows:[number,number,number,number,number,number][],creases:Point[],edge:number){
    this.a.foldedPanel(rows.map(([y,l,r,z0,z1,d])=>[-y,l*this.side,r*this.side,z0,z1,d]),creases,edge)
  }
  sidePlate(color:number,x:number,d:number,path:[number,number][],rake=0,lean=0){
    this.a.profile(color,this.side*x,d,path.map(([z,y])=>[z,-y]),rake*this.side,-lean*this.side)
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
  // The short sockets under overhanging armor stay dark as the joint turns.
  recess(x:number,y:number,z:number,r:number,strength=.46){
    this.a.recess(this.side*x,-y,z,r,strength)
  }
  // Stepped axle with the center counterbored below the machined rim.
  socket(x:number,y:number,z:number,r:number) {
    this.pipe(black,[x,y,z-5],[x,y,z],r)
    this.pipe(slate,[x,y,z],[x,y,z+1.8],r*.95,r*.87)
    this.pipe(nickel,[x,y,z+1.8],[x,y,z+2.4],r*.78,r*.7)
    this.pipe(basalt,[x,y,z+2.4],[x,y,z+2.8],r*.65)
    this.pipe(gunmetal,[x,y,z+2.8],[x,y,z+3.5],r*.4,r*.36)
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
  const body=new Panels(1,new Armor(.4))
  body.shell(black,[[171,98,84],[193,174,118],[235,185,140],[272,124,114],[317,104,92]],.64)
  body.shell(graphite,[[201,86,46,0,48],[215,114,50,0,52],[259,86,40,0,63],[282,48,37,0,61]])
  body.shell(gunmetal,[[193,22,26,0,63],[204,46,28,0,69],[245,21,31,0,83],[263,8,24,0,81]])
  body.plate(black,97,6,[[-16,207],[16,207],[9,237],[0,250],[-9,237]])
  // Expose the ball of the reactor under the split breastplate.
  body.pipe(black,[0,287,49],[0,287,76],32,29)
  body.drive(0,287,77,28)
  body.shell(ruby,[[273,12,10,0,84],[279,28,26,0,84],[287,32,31,0,84],
    [296,25,25,0,84],[301,12,10,0,84]],.95)
  body.pipe(red,[0,287,96],[0,287,100],9,7)
  body.pipe(plasma,[0,287,100],[0,287,101],5,4)
  // Open retaining ring. The vanes sit behind the glass, not across it.
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4
    const at=(a:number,r:number):[number,number]=>[Math.sin(a+angle)*r,287+Math.cos(a+angle)*r]
    body.plate(black,90,13,[at(-.38,26),at(.38,26),at(.38,15),at(-.38,15)])
    body.plate(i%2?gunmetal:slate,97,5,[at(-.34,24),at(.33,23),at(.39,19),at(-.32,17)])
    body.plate(nickel,100,1.8,[at(-.31,19),at(.33,20),at(.37,18.6),at(-.34,17)])
  }
  body.recess(0,286,57,46)
  body.plate(wine,102,6,[[-9,210],[9,210],[6,231],[0,244],[-6,231]])
  body.fold([[199,-17,17,91,91,18],[212,-26,26,92,92,22],
    [228,-35,35,93,93,30],[244,-21,21,96,96,29],[251,-11,11,95,95,23]],
    [[0,.09,black],[.12,.62,gunmetal],[.28,.88,graphite],[.5,1,basalt],[.76,.87,graphite],[.92,.6,gunmetal],[1,.1,black]],black)
  for(let i=0;i<3;i++){
    const y=196+i*6,z=112+i*2
    body.plate(i===0?steel:nickel,z,5,[[-15,y],[15,y],[12,y+4],[-12,y+4]])
  }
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
    // A fluted collar overlaps the shoulder bearings. Split the lower
    // chest into curved ribs that leave the red core visible between them.
    p.plate(0x3a3e48,85,20,[[20,194],[34,181],[69,188],[88,204],[86,222],[68,210],[47,206]],-.19)
    p.plate(0x606572,94,9,[[34,189],[49,179],[69,184],[84,201],[64,193],[51,188]],-.18)
    p.plate(nickel,99,3,[[30,191],[47,181],[63,184],[67,188],[48,185]],-.18)
    p.plate(black,86,7,[[53,216],[79,225],[76,253],[66,249],[50,233]],-.11)
    for(let i=0;i<5;i++){
      const x=50+i*2, y=216+5*i
      p.plate(i%2?slate:gunmetal,90,6,[[x,y],[80,y+8],[78,y+12],[x+1,y+4]],-.1)
      p.pipe(nickel,[x,y,88],[78,y+8,85],1.2,1)
    }
    p.plate(graphite,95,12,[[9,250],[24,261],[46,256],[33,270],[15,280],[5,276]],-.14)
    p.plate(0x606572,102,5,[[7,254],[24,264],[41,259],[27,268],[16,273]],-.14)
    p.plate(black,99,6,[[4,201],[16,204],[15,234],[6,251],[13,222]],-.09)
    p.pipe(nickel,[19,205,102],[9,249,103],2,1.4)
    p.socket(16,208,101,4.8)
    p.pipe(steel,[41,255,74],[16,275,90],5,4)
    p.pipe(gunmetal,[13,266,91],[30,304,100],4,2.6)
    p.pipe(nickel,[14,271,92],[24,293,98],2.7,2)
    p.hose(black,5,3,[[48,192,23],[81,193,62],[90,216,72],[70,256,86],[46,270,82]])
    p.hose(pine,3,1.8,[[35,186,57],[65,180,62],[78,190,68],[82,212,74]])
    // A segmented collar channels the giant mask into the red core.
    p.wrap([basalt,graphite,0x3a3e48,0x606572,graphite,basalt],[
      [[15,194,82],[25,188,87],[41,180,88],[53,178,82],[68,183,70],[77,191,61],[82,201,52]],
      [[12,199,95],[24,194,99],[41,186,98],[53,184,94],[67,189,85],[79,197,74],[88,201,53]],
      [[13,207,98],[23,202,101],[44,196,99],[55,195,96],[73,201,86],[83,207,76],[90,215,55]],
      [[17,210,89],[30,206,96],[43,200,95],[56,199,90],[72,205,80],[84,214,70],[88,225,55]]])
    p.plate(0x3a3e48,98,6,[[12,208],[24,202],[36,210],[24,232],[17,234]],-.09)
    p.plate(0x606572,102,2,[[14,208],[24,204],[34,210],[29,211],[23,208]],-.09)
    p.plate(black,103,1.4,[[18,215],[24,211],[29,213],[21,228],[18,229]],-.09)
    for(let j=0;j<4;j++){
      const y=215+3*j
      p.pipe(j===0?amber:brass,[20,y+1,102],[27-j*1.7,y-1,102],.91)
    }
    p.plate(basalt,99,8,[[20,237],[37,218],[53,217],[49,228],[36,251],[23,261],[13,257]],-.18)
    p.plate(graphite,104,4,[[19,240],[37,219],[50,219],[42,235],[30,253],[18,255]],-.18)
    p.plate(0x3a3e48,107,2,[[19,241],[37,220],[44,220],[32,232],[20,249]],-.18)
    p.plate(0x606572,108.3,1,[[24,236],[37,220],[42,220],[34,225]],-.18)
    p.plate(black,108,2,[[28,240],[36,230],[40,230],[34,242],[28,247]],-.18)
    p.plate(ruby,109.4,1.5,[[30,240],[36,233],[38,233],[33,241],[30,244]],-.18)
    p.a.mark(titanium,3,s*26,-242,105,7,2.5,-s*.18,.72*s)
    p.recess(60,207,55,46)
    p.recess(0,188,57,41)
    p.plate(graphite,128,8,[[1,224],[11,218],[29,220],[37,230],[16,242],[4,247]],-.62)
    p.plate(gunmetal,131,3,[[1,225],[11,218],[29,220],[25,223],[11,222],[4,229]],-.62)
    p.plate(black,131,3,[[2,233],[18,225],[31,225],[19,230],[4,241]],-.62)
    p.pipe(steel,[31,221,112],[32,221,115],2,1.6)
    p.hose(basalt,5,3,[[17,245,110],[28,257,106],[35,277,103],[34,293,86],[27,304,65]])
    p.pipe(black,[6,244,108],[11,272,131],4,3)
    p.pipe(silver,[10,267,128],[12,277,133],3,1.4)
    // Splayed antenna masts sit behind the rider and ahead of the wings.
    p.pipe(black,[43,189,-19],[91,-7,-42],6,3.3)
    p.pipe(gunmetal,[48,169,-16],[78,47,-32],4,3)
    p.pipe(steel,[63,108,-23],[78,49,-30],1.3,.85)
    p.pipe(graphite,[47,173,-20],[55,144,-23],9,7)
    p.pipe(nickel,[55,145,-23],[56,142,-23],7,6)
    // The breather slats on the intact half of the chest face forward.
    if(s<0){
      p.plate(black,91,11,[[51,205],[82,210],[81,247],[51,248]],-.07)
      for(let j=0;j<5;j++){
        const y=208+j*7.6
        p.plate(steel,98,5,[[51,y],[83,y+3],[80,y+8],[53,y+5]],-.07)
        p.plate(nickel,101,1,[[51,y],[83,y+3],[80,y+4],[53,y+1]],-.07)
      }
    }
    p.spike(gunmetal,[9,253,97],[38,302,126],10,10)
    p.spike(steel,[11,255,102],[38,302,126],4,4)
    p.pipe(black,[69,195,-16],[76,158,-21],10,8)
    p.pipe(steel,[76,158,-21],[77,154,-22],9)
    p.pipe(graphite,[21,192,-54],[45,273,-48],29,21)
    for(let j=0;j<5;j++)p.pipe(gunmetal,[7,202+j*13,-74],[42,210+j*12,-70],4)
  }
  // The damaged half-mask sits on top of the right bank of ribs.
  // Keep its visor in front of the coolant lines, even in side view.
  body.shell(enamel,[[225,17,22,66,69],[236,40,41,70,75],[250,47,46,72,76],
    [266,39,40,73,77],[278,20,26,74,76]],.73)
  body.plate(slate,94,10,[[51,248],[57,234],[73,230],[95,239],[92,245],[73,241]])
  body.plate(black,100,6,[[53,245],[72,240],[92,246],[88,264],[62,257]])
  body.plate(eye,104,2,[[60,249],[77,253],[75,257],[65,255]])
  body.plate(mist,101,10,[[53,243],[72,236],[88,245],[84,253],[72,247],[55,246]])
  body.plate(steel,101,10,[[68,258],[83,255],[89,267],[78,276],[68,272]])
  body.plate(gunmetal,107,4,[[73,260],[83,257],[85,266],[78,273],[71,270]])
  body.plate(slate,96,10,[[51,248],[59,255],[61,268],[68,274],[55,269]])
  body.plate(mist,101,5,[[51,251],[54,252],[59,263],[57,267],[53,263]])
  body.plate(red,108,5,[[78,268],[84,266],[86,274],[82,278],[78,276]])
  body.spike(gold,[84,249,107],[42,220,109],11,9)
  body.spike(amber,[84,247,110],[43,220,109],5,4)
  body.spike(gold,[84,249,107],[98,211,98],11,9)
  body.plate(amber,111,4,[[78,245],[86,240],[89,246],[85,253],[80,250]])
  body.socket(54,240,91,6)
  return body
}

// Nested abyssal pressure bells. The large iris is an intake lined with
// ceramic teeth. The smaller turret has three independent optical ports.
function pressureBell(turret:boolean){
  const h=new Panels(1,new Armor(turret?1.08:.8))
  const k=turret?.46:1, y=turret?7:155, z=turret?31:41
  const at=(x:number,b:number,c:number):Point=>[k*x,y+k*b,z+k*c]
  h.shell(black,[[-45,18,20],[-35,70,59],[-15,100,75],[12,94,82],[32,74,66],[41,40,35]]
    .map(([b,w,d]):Section=>[y+k*b,w*k,d*k,0,z]),.83)
  const ring=(x:number,b:number,r:number,c:number,t:number,color:number,r2=r)=>{
    h.pipe(color,at(x,b,c),at(x,b,t),r*k,r2*k)
  }
  ring(0,0,43,3,30,cobalt,44)
  ring(0,0,44,30,36,jade,41)
  ring(0,0,39,35,39,brass,38)
  ring(0,0,36,39,42,black,34)
  for(let j=0;j<18;j++){
    const t=j*Math.PI/9
    const polar=(r:number,c:number,angle=t)=>at(Math.cos(angle)*r,Math.sin(angle)*r,c)
    h.pipe(j%3===1?amber:gunmetal,polar(40,34),polar(38,42),3.6*k,2*k)
    if(!turret)h.spike(j%2?ivory:pearl,polar(32,41),polar(j%3?21:16,53,t+.14),9*k,8*k)
  }
  for(const [x,b,r] of turret?[[0,-8,17],[-16,12,11],[16,12,11]]:[[0,0,18]]){
    ring(x,b,r,41,46,steel,r*.88)
    ring(x,b,r*.82,46,49,0x053439)
    ring(x,b,r*.68,49,51,eye,r*.54)
    ring(x,b,r*.48,51,52,0x00ad85,r*.34)
    ring(x,b,r*.24,52,53,ivory)
  }
  for(const side of [-1,1]){
    const p=new Panels(side,h.a)
    if(!turret){
      // Splayed gill fans cast a protective hood around the smaller turret.
      for(let j=0;j<5;j++){
        const x=99-j*5, b=-59+j*14
        p.spike(j%2?jade:cobalt,at(36,j*8-17,-5),at(x,b,-20),26,24)
        p.pipe(blue,at(39,j*8-19,5),at(x,b,-17),5,2)
        p.pipe(j%2?amber:eye,at(x-13,b+7,-10),at(x,b,-16),2,.6)
      }
    }
    p.hose(blue,12*k,5*k,[at(34,13,11),at(51,3,15),at(57,-24,17),at(39,-43,14),at(19,-46,16)],true)
    p.spike(brass,at(20,-46,16),at(13,-36,35),10*k,10*k)
    for(let i=0;i<4;i++){
      const b=i*11-16
      p.spike(i%2?jade:cobalt,at(38,b,4),at(67-i*4,b+21,-12),23*k,21*k)
      p.pipe(amber,at(41,b,22),at(52,b+7,14),2*k,1*k)
    }
    p.pipe(slate,at(30,28,11),at(44,24,29),13*k,9*k)
    p.spike(pearl,at(44,24,28),at(28,51,61),16*k,14*k)
  }
  return h
}

function crown(){return pressureBell(false)}

// The upper mobile suit is suspended from a flexible spine in the giant
// helmet. Its head and both arm chains have their own aiming pivots.
const lacquer=0x118c86, cherry=0x084955, hotRed=0x40cbb0, frost=0xe9f2ff
const violet=0x135649, indigo=0x10262c, titanium=0x929ead
function rider(){
  const top=new Panels(1,new Armor(.45))
  // The waist narrows into exposed vertebrae where both bodies meet.
  top.shell(black,[[68,64,46,0,22],[91,50,40,0,24],[114,44,34,0,21],
    [135,39,33,0,19],[144,27,25,0,17],[193,24,24,0,14],[214,34,34,0,14]],.72)
  // A separate armored abdomen gives the chest a waist before the
  // narrower flexible spine descends into the crown.
  top.shell(wine,[[80,63,44,0,26],[95,57,46,0,27],[109,52,41,0,26],[122,46,37,0,24],[130,35,29,0,22]],.54)
  // A red central keel overlaps the pale rib plates in the narrow waist.
  top.fold([[78,-16,16,47,47,17],[91,-18,18,44,44,24],[108,-13,13,42,42,22],
    [122,-9,9,39,39,20],[129,-5,5,40,40,12]],
    [[0,.1,wine],[.1,.5,cherry],[.24,.89,red],[.45,.99,lacquer],[.61,.99,ruby],[.81,.9,cherry],[1,.2,wine]],wine)
  for(let j=0;j<3;j++){
    const y=96+9*j,x=12-1.6*j
    top.plate(wine,67.8-j*2.2,1.5,[[-x,y],[0,y+3],[x,y],[x-2,y+2],[0,y+5],[2-x,y+2]])
  }
  top.shell(graphite,[[120,48,36,0,22],[126,56,42,0,22],[137,44,39,0,21],[143,31,26,0,20]])
  top.plate(basalt,46,7,[[-26,123],[0,129],[26,123],[22,133],[0,144],[-22,133]])
  top.plate(slate,50,3,[[-25,124],[0,130],[25,124],[22,127],[0,135],[-22,127]])
  top.plate(brass,52,4,[[-7,129],[0,131],[7,129],[5,136],[0,140],[-5,136]])
  for(let i=0;i<4;i++){
    const y=141+i*11,d=16-i*1.2
    top.shell(i===0?cherry:gunmetal,[[y,d*2,29,0,17],[y+4,d*2+2,31,0,17],[y+7,d*2-2,29,0,17]])
    top.plate(basalt,33,4,[[-d,y],[0,y+3],[d,y],[d-4,y+5],[0,y+9],[4-d,y+5]])
  }
  top.shell(indigo,[[33,28,33,0,13],[42,64,54,0,16],[60,93,56,0,17],[82,62,40,0,18]],.5)
  top.pipe(black,[0,24,28],[0,49,26],12,14)
  top.shell(wine,[[39,47,37,0,27],[48,88,55,0,29],[59,96,64,0,28],[81,65,54,0,28],[99,36,37,0,27]],.55)
  top.shell(lacquer,[[43,40,29,0,42],[51,55,33,0,43],[67,48,49,0,44],[84,31,35,0,42],[98,20,20,0,36]])
  top.fold([[39,-10,10,42,42,11],[47,-18,18,50,50,19],[62,-19,19,54,54,24],
    [74,-14,14,51,51,28],[85,-9,9,50,50,26],[93,-4,4,49,49,19]],
    [[0,.15,wine],[.13,.55,cherry],[.25,.87,lacquer],[.37,.96,hotRed],[.54,1,red],[.74,.91,ruby],[1,.1,wine]],wine)
  top.plate(indigo,73,8,[[-13,46],[13,46],[11,57],[7,62],[0,65],[-7,62],[-11,57]])
  top.plate(steel,77,3,[[-11.8,47],[11.8,47],[9,57],[5,60],[0,62],[-5,60],[-9,57]])
  top.plate(black,79,3,[[-10,48],[10,48],[8,56],[0,61],[-8,56]])
  top.pipe(pine,[0,54,80],[0,54,81.5],5.5,4.8)
  top.pipe(0x08bd70,[0,54,81.5],[0,54,82.6],4.4,3.8)
  top.pipe(eye,[0,54,82.6],[0,54,83.1],2.6,2.1)
  top.pipe(frost,[-1.6,52.3,83],[-1.6,52.3,83.5],.8)
  top.plate(cherry,79,3,[[-11,65],[11,65],[9,79],[0,88],[-9,79]])
  top.plate(red,81,2,[[-9,66],[9,66],[7,78],[0,85],[-7,78]])
  top.plate(hotRed,82.4,.9,[[-8.4,66.5],[8.4,66.5],[7,68],[-7,68]])
  top.plate(wine,82.3,.8,[[-2,73],[0,74],[2,73],[1.7,79],[0,81],[-1.7,79]])
  for(const side of [-1,1]){
    const p=new Panels(side,top.a)
    p.hose(steel,3,2,[[22,76,34],[30,96,28],[25,113,25],[17,135,23]])
    p.hose(black,4,2,[[18,130,20],[20,148,22],[14,164,25],[14,189,20]])
    p.hose(ruby,2,1,[[20,129,27],[18,144,29],[13,159,34],[10,185,25]])
    p.wrap([slate,ivory,pearl,silver,graphite],[
      [[15,77,51],[19,75,54],[27,75,53],[34,77,47],[40,80,38],[40,81,25]],
      [[15,90,54],[20,88,56],[27,89,55],[33,92,47],[36,94,37],[36,94,22]],
      [[12,107,52],[15,105,54],[20,107,53],[26,109,42],[30,109,33],[30,109,19]],
      [[9,120,43],[12,118,46],[16,119,44],[21,120,39],[24,118,31],[26,117,17]]])
    p.plate(titanium,56,1,[[17,94],[24,96],[26,96],[23,97],[17,95]],-.06)
    p.plate(graphite,55,1.3,[[15,103],[21,105],[19,107],[16,106]],-.065)
    p.plate(cherry,47,7,[[34,84],[39,80],[33,101],[23,119],[22,111]],-.22)
    p.plate(graphite,46,6,[[19,121],[28,114],[35,128],[28,139],[21,137]],-.21)
    p.pipe(black,[30,53,23],[58,53,20],15,16)
    // Two swept, armored boosters rise from the back of the smaller suit.
    p.pipe(black,[28,39,-1],[63,-30,-25],16,15)
    p.pipe(gunmetal,[42,9,-10],[49,-3,-15],19,18)
    p.pipe(brass,[47,0,-13],[49,-4,-14],18.5,18)
    p.pipe(indigo,[49,-3,-16],[81,-62,-37],19,14)
    p.pipe(slate,[78,-57,-35],[82,-64,-38],15,12)
    p.pipe(black,[81,-62,-37],[84,-67,-39],12,10)
    p.fold([[-69,78,85,-34,-36,11],[-62,69,94,-29,-33,18],[-48,58,90,-23,-29,25],
      [-21,44,79,-15,-21,27],[4,33,67,-2,-15,25],[20,28,53,3,-9,22],[40,22,44,6,0,20]],
      [[0,.18,indigo],[.1,.74,blue],[.22,.92,violet],[.42,1,cobalt],[.69,.93,violet],[.89,.74,indigo],[1,.1,indigo]],indigo)
    p.plate(slate,15,3,[[33,24],[51,-10],[86,-58],[78,-35],[53,11],[42,28]],-.06,.43)
    p.plate(black,18,3,[[37,21],[54,-10],[84,-54],[76,-34],[51,10],[42,25]],-.06,.43)
    p.plate(gold,20,2,[[40,20],[54,-8],[78,-44],[63,-11],[49,11]],-.06,.43)
    p.plate(amber,21.4,1,[[42,18],[55,-8],[78,-44],[58,-9]],-.06,.43)
    p.plate(indigo,23,3,[[53,-27],[67,-52],[87,-66],[92,-60],[76,-47],[60,-25]],-.15,.47)
    p.plate(violet,25,1.3,[[58,-34],[69,-53],[85,-64],[86,-62],[74,-49]],-.15,.47)
    p.plate(steel,25,.9,[[57,-30],[61,-37],[70,-43],[76,-43],[63,-34]],-.15,.47)
    p.plate(black,23,2,[[43,-4],[51,-19],[54,-19],[47,-4]],-.15,.47)
    p.pipe(black,[56,-23,-14],[57,-25,-14],19.1,19.1)
    p.pipe(steel,[57,-25,-14],[58,-27,-15],19.1,19.1)
    p.pipe(graphite,[35,11,12],[44,-4,4],5,4)
    p.pipe(silver,[43,-2,6],[47,-10,4],2.7,2.7)
    // Stacked shoulder pods are rounded over the arm joint and separated
    // by a dark intake. The twin gold spurs emerge from separate collars.
    for(let tier=0;tier<2;tier++){
      const dy=20*tier, dx=tier?4:0
      p.shell(wine,[[15+dy,15,20,78+dx,12],[20+dy,44,35,66+dx,12],[33+dy,55,48,65+dx,14],
        [43+dy,36,38,58+dx,18],[48+dy,18,23,54+dx,18]])
      p.wrap([wine,cherry,red,lacquer,ruby,wine],[
        [[33,34+dy,22],[42,28+dy,32],[58,20+dy,34],[75,15+dy,30],[86,13+dy,23],[91,15+dy,15],[91,20+dy,0]],
        [[33,39+dy,38],[42,33+dy,45],[59,25+dy,50],[78,19+dy,45],[90,17+dy,36],[96,19+dy,25],[99,22+dy,0]],
        [[35,48+dy,37],[44,44+dy,49],[62,39+dy,53],[80,32+dy,47],[92,28+dy,39],[98,26+dy,27],[100,26+dy,1]],
        [[39,51+dy,30],[46,49+dy,41],[62,46+dy,44],[79,39+dy,40],[92,33+dy,31],[97,31+dy,24],[99,30+dy,2]]])
      p.plate(wine,59,3,[[45,42+dy],[63,35+dy],[80,30+dy],[74,36+dy],[63,40+dy],[49,45+dy]],-.12)
      p.plate(black,61,1,[[50,42+dy],[68,35+dy],[77,32+dy],[70,37+dy],[64,39+dy],[51,43+dy]],-.12)
      p.plate(hotRed,62,.7,[[60,29+dy],[69,25+dy],[82,22+dy],[74,25+dy]],-.14)
      p.plate(cherry,68,7,[[70,27+dy],[87,18+dy],[94,21+dy],[94,29+dy],[84,35+dy],[74,37+dy]],-.33)
      p.plate(lacquer,72,2,[[71,27+dy],[86,19+dy],[93,21+dy],[90,24+dy],[74,31+dy]],-.33)
      p.plate(ruby,72,2,[[75,32+dy],[91,25+dy],[93,29+dy],[82,35+dy],[75,36+dy]],-.33)
      p.plate(black,73.4,1,[[85,29+dy],[91,26+dy],[91,29+dy],[85,32+dy]],-.33)
      p.a.mark(tier?silver:frost,tier?2:1,side*81,-25-dy,46.41,8,2.1,-side*.33,side*.41)
      const y=21+dy
      p.pipe(black,[82,y,30],[92,y-4,29],7.6,6.4)
      p.pipe(brass,[91,y-3,29],[96,y-6,28],6.8,5.6)
      p.pipe(gold,[94,y-5,28],[119+dx,y-23+9*tier,21],5.4,.16)
      p.pipe(amber,[94,y-7,30],[119+dx,y-23+9*tier,21],2.3,.14)
    }
    p.wrap([wine,cherry,lacquer,red,ruby],[
      [[9,47,48],[16,39,47],[25,36,44],[33,36,38],[40,38,34],[50,42,24]],
      [[10,50,64],[19,43,65],[28,40,62],[37,40,56],[45,42,49],[52,47,29]],
      [[11,59,67],[19,58,69],[29,55,66],[39,52,60],[47,49,52],[53,49,31]],
      [[12,66,62],[20,65,63],[30,61,61],[40,57,55],[47,54,46],[51,54,31]]])
    p.plate(slate,61,10,[[8,42],[15,33],[28,33],[37,40],[19,46]],-.2)
    p.plate(titanium,67,3,[[11,41],[17,34],[27,34],[31,37],[21,39]],-.2)
    p.plate(black,73,3,[[15,49],[26,46],[41,44],[37,55],[26,58],[15,59]],-.22)
    for(let j=0;j<3;j++){
      const y=50+j*3
      p.plate(j===0?amber:gold,75.5,1.2,[[17,y],[39-j*2,y-5],[38-j*2,y-3],[17,y+1.7]],-.22)
    }
    p.plate(basalt,59,12,[[16,61],[38,55],[49,50],[43,74],[29,85],[14,86]],-.17)
    p.plate(black,67,5,[[18,64],[45,55],[38,72],[29,81],[18,82]],-.17)
    for(let j=0;j<3;j++){
      const x=43-j*4,y=65+j*6
      p.plate(titanium,71,2,[[18,y],[x,y-7],[x-1,y-5],[18,y+2]],-.17)
      p.plate(gunmetal,71,2,[[18,y+2],[x-1,y-5],[x-3,y-3],[18,y+4]],-.17)
    }
    p.plate(cherry,59,9,[[15,78],[31,81],[24,98],[12,103]],-.15)
    p.recess(49,57,28,23)
  }
  return top
}

function upperHelmet(){return pressureBell(true)}

function upperBicep(side:number){
  const p=new Panels(side)
  p.pipe(black,[53,53,19],[67,98,26],10,8)
  p.shell(pearl,[[58,13,15,55,21],[65,20,22,58,23],[81,19,21,62,25],[91,13,16,65,26]],.76)
  p.plate(ivory,33,6,[[49,64],[64,61],[70,82],[64,89],[56,84]])
  p.plate(titanium,36,3,[[52,72],[65,68],[66,71],[53,75]])
  p.plate(slate,36,3,[[56,83],[68,80],[66,84],[60,86]])
  p.pipe(graphite,[56,98,26],[78,98,26],9)
  p.pipe(silver,[77,98,26],[80,98,26],7,5)
  p.pipe(gunmetal,[80,98,26],[81,98,26],4,3)
  return p
}

function upperCuff(side:number){
  const p=new Panels(side)
  p.pipe(basalt,[67,98,26],[71,134,33],8)
  p.shell(pearl,[[100,14,18,67,26],[106,22,25,69,28],[122,20,23,71,30],[132,15,19,71,32]],.63)
  p.fold([[96,78,84,25,22,8],[100,74,87,31,20,11],[114,75,86,33,23,14],[129,74,81,35,27,10],[133,73,75,34,30,6]],
    [[0,.11,slate],[.21,.9,frost],[.47,1,pearl],[.79,.71,titanium],[1,.12,slate]],steel)
  p.plate(slate,39,6,[[60,108],[71,101],[80,105],[77,124],[71,129],[64,125]])
  p.plate(ivory,43,4,[[61,108],[71,103],[78,106],[75,121],[71,126],[65,123]])
  p.plate(frost,38,6,[[74,106],[83,99],[82,117],[76,127]])
  p.plate(graphite,46,2,[[66,111],[74,110],[74,113],[66,114]])
  p.plate(wine,41,3,[[77,108],[82,102],[80,122],[74,128]])
  p.plate(titanium,46,2,[[62,110],[67,104],[76,105],[76,106],[68,106]])
  p.plate(black,47.5,1,[[65,112],[74,110],[74,113],[65,115]])
  p.plate(brass,48.2,.8,[[67,113],[72,111.7],[72,112.7],[67,114]])
  p.a.mark(ruby,2,side*70,-119,45.3,8.3,2.7,0,.1*side)
  p.pipe(basalt,[71,129,33],[71,140,33],8)
  p.pipe(titanium,[71,131,33],[71,134,33],9)
  // The smaller suit keeps a closed fist, showing the back of its hand.
  p.shell(graphite,[[135,15,15,71,34],[141,19,18,71,36],[149,16,15,72,39]])
  p.plate(slate,45,3,[[63,138],[78,138],[79,144],[65,144]])
  p.plate(titanium,47,2,[[64,138],[77,138],[78,140],[65,141]])
  for(let j=0;j<4;j++){
    const x=65+j*4.4
    p.pipe(gunmetal,[x,144,44],[x,151,44],2.2,2)
    p.pipe(black,[x,151,44],[x,150,36],2.2)
  }
  p.pipe(gunmetal,[62,141,40],[61,148,36],3.2)
  p.pipe(graphite,[61,148,36],[65,149,31],3.2)
  return p
}

function shoulder(side:number) {
  const p=new Panels(side)
  p.pipe(graphite,[102,200,0],[182,196,0],39,34)
  p.pipe(steel,[121,200,0],[127,199,0],40)
  p.hose(pine,5,4,[[109,184,-4],[107,222,34],[144,232,38],[163,215,4]])
  if(side<0){
    // Oversized, outward-facing blue helmet with a stepped brow and cheek.
    p.shell(enamel,[[137,32,37,146,3],[144,77,71,148,4],[171,98,94,148,6],
      [186,101,98,148,7],[213,92,87,147,8],[232,66,63,146,4]],.82)
    p.shell(mist,[[145,51,51,149,1],[156,81,80,147,3],[181,98,92,148,6],
      [215,90,84,146,7],[232,59,60,146,3]],.64)
    p.plate(gunmetal,40,16,[[104,167],[118,141],[155,134],[181,142],[194,161],[173,157],[127,155]])
    p.plate(silver,48,6,[[121,143],[151,137],[178,145],[183,151],[153,145],[119,151]])
    p.plate(black,53,13,[[133,179],[194,170],[196,197],[177,210],[145,202]])
    p.plate(mist,58,13,[[107,183],[143,159],[163,171],[153,198],[149,220],[129,231],[112,217]])
    p.plate(pearl,63,8,[[127,182],[147,165],[157,175],[144,185],[134,207]])
    p.plate(mist,63,11,[[177,194],[196,190],[199,212],[181,222],[169,210]])
    p.plate(mist,63,9,[[149,172],[179,156],[203,167],[193,176],[151,184]])
    p.plate(red,68,9,[[191,207],[202,205],[201,222],[192,224]])
    // A broken crown follows the shoulder's outward-facing helmet.
    p.plate(enamel,58,12,[[148,147],[161,137],[183,149],[202,166],[202,183],[181,182],[159,166]])
    p.plate(mist,65,7,[[126,162],[146,147],[177,147],[194,158],[173,159],[153,171]])
    p.plate(silver,69,3,[[141,154],[149,149],[177,149],[184,153],[165,152]])
    p.plate(graphite,68,9,[[149,179],[182,166],[202,170],[196,182],[173,181],[152,187]])
    p.plate(enamel,73,6,[[147,177],[182,164],[198,169],[196,177],[175,177],[152,183]])
    p.plate(mist,77,3,[[150,176],[186,164],[197,170],[182,170],[156,178]])
    p.plate(black,64,6,[[153,185],[181,179],[197,182],[184,193],[156,200]])
    p.plate(eye,69,4,[[157,187],[184,181],[178,187],[165,192]])
    p.plate(emerald,71,2,[[163,187],[182,181],[177,185],[164,189]])
    p.plate(brass,78,9,[[193,168],[190,183],[171,167],[117,121],[162,146]])
    p.plate(gold,83,6,[[193,168],[190,180],[166,159],[117,121],[160,147]])
    p.plate(amber,86,2,[[193,168],[190,174],[153,150],[117,121],[156,145]])
    p.spike(gold,[188,173,80],[123,151,88],11,12)
    p.spike(amber,[190,171,86],[123,151,88],6,5)
    p.plate(gold,87,7,[[183,169],[196,161],[201,174],[195,184],[185,180]])
    p.plate(amber,91,2,[[187,170],[194,165],[198,174],[194,178]])
    p.plate(slate,72,6,[[166,197],[174,202],[179,214],[187,219],[175,225],[164,213]])
    p.plate(silver,75,4,[[172,210],[182,215],[188,220],[180,223]])
    p.plate(graphite,58,14,[[109,166],[120,150],[152,132],[173,137],[180,146],[154,142],[132,155],[126,167]])
    p.plate(nickel,66,3,[[120,154],[150,134],[171,138],[168,141],[150,138],[128,156]])
    p.socket(128,151,67,4)
    p.socket(166,140,67,3.5)
    p.plate(gunmetal,56,10,[[103,179],[117,168],[130,179],[122,204],[108,218],[102,210]])
    p.plate(enamel,67,7,[[105,178],[121,169],[127,180],[119,195],[112,210],[103,204]])
    p.plate(mist,71,3,[[106,180],[120,171],[122,182],[117,188],[108,191]])
    p.pipe(graphite,[119,141,13],[107,114,16],7,6)
    p.pipe(steel,[107,114,16],[106,112,16],7,6.7)
    p.pipe(black,[106,112,16],[105,111,16],4,4)
    p.spike(gold,[187,173,66],[207,133,31],13,11)
    p.plate(steel,61,9,[[117,173],[135,161],[141,164],[135,189],[125,212],[118,211]])
    p.plate(mist,65,7,[[119,176],[133,166],[130,191],[124,204]])
    p.plate(graphite,65,6,[[135,193],[150,184],[146,210],[132,217]])
    p.plate(silver,69,4,[[136,194],[145,189],[142,205],[134,212]])
    p.plate(silver,69,7,[[176,196],[195,190],[198,209],[189,215],[174,207]])
    for(let j=0;j<3;j++)p.pipe(graphite,[181,198+j*4,74],[193,196+j*4,74],1.1)
    p.socket(116,202,74,12.5)
    p.socket(132,175,70,4)
    p.plate(steel,70,6,[[142,194],[157,185],[152,207],[147,220],[134,227]])
    p.plate(mist,74,3,[[145,199],[154,189],[149,211],[143,219],[138,220]])
    p.recess(128,201,51,29)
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
    // Roll cage behind the damaged helmet and a second, smaller face
    // above the exposed turbine on the opposite shoulder.
    p.shell(basalt,[[133,20,28,113,9],[143,39,41,116,13],[157,42,47,118,18],[172,28,32,118,22]],.7)
    p.plate(gunmetal,38,12,[[98,148],[108,133],[126,130],[140,145],[118,142],[105,152]])
    p.plate(steel,44,5,[[103,144],[113,134],[126,133],[136,142],[122,138]])
    p.plate(black,42,9,[[101,147],[126,144],[139,151],[133,158],[106,158]])
    p.plate(eye,47,2,[[109,147],[125,149],[119,152],[113,151]])
    p.plate(slate,45,8,[[102,152],[110,153],[114,166],[104,162]])
    p.plate(slate,56,8,[[117,154],[132,151],[137,160],[131,169],[119,163]])
    for(let i=0;i<2;i++)p.pipe(black,[122,155+3*i,60],[130,154+3*i,60],.85)
    p.plate(red,61,5,[[130,157],[136,156],[140,164],[135,168]])
    p.spike(slate,[122,147,41],[172,113,40],13,9)
    p.spike(nickel,[122,145,46],[172,113,40],5,4)
    p.pipe(graphite,[160,157,14],[188,123,32],7,5)
    p.pipe(silver,[179,134,26],[186,125,30],7,6)
    p.pipe(black,[186,125,30],[189,122,32],7,6)
    p.plate(gunmetal,56,10,[[147,158],[168,144],[190,151],[204,159],[197,172],[174,161],[146,169]])
    p.plate(slate,62,4,[[154,157],[169,146],[186,152],[194,158],[181,154],[166,155]])
    p.socket(169,153,64,5)
    p.pipe(basalt,[186,184,7],[228,184,7],37,34)
    for(let j=0;j<3;j++)p.pipe(j===2?graphite:gunmetal,[209+9*j,184,7],[214+9*j,184,7],36-j,36-j)
    p.pipe(graphite,[228,184,7],[232,184,7],27,23)
    p.pipe(steel,[232,184,7],[234,184,7],21,19)
    p.pipe(black,[234,184,7],[235,184,7],17)
    for(let j=0;j<8;j++){
      const a=j*Math.PI*.25,y=184+Math.cos(a)*13,z=7+Math.sin(a)*13
      p.pipe(gunmetal,[235,y,z],[236,y,z],3,2.6)
    }
    p.pipe(steel,[179,179,54],[221,179,39],4,3)
    p.pipe(basalt,[200,179,46],[213,179,42],8,8)
    p.pipe(black,[200,163,12],[202,141,19],6)
    p.pipe(steel,[201,149,17],[202,143,19],7)
    p.pipe(gunmetal,[172,164,46],[202,161,43],6)
    p.pipe(steel,[180,163,46],[193,162,44],4)
    p.pipe(graphite,[142,213,45],[189,202,43],7)
    p.pipe(nickel,[155,211,49],[181,205,48],3)
    p.pipe(steel,[144,184,63],[177,180,59],3)
    p.pipe(steel,[144,201,64],[177,196,60],3)
    p.socket(181,189,58,11)
    p.plate(basalt,54,8,[[191,164],[204,159],[214,169],[215,193],[204,202],[190,195]])
    for(let j=0;j<3;j++)p.pipe(slate,[195+j*6,164,59],[196+j*6,197,56],2)
    p.pipe(black,[124,193,67],[124,193,72],20,18)
    p.pipe(steel,[124,193,72],[124,193,75],17,16)
    p.pipe(silver,[124,193,75],[124,193,77],15,13)
    p.pipe(graphite,[124,193,77],[124,193,78],10,9)
    p.pipe(black,[124,193,78],[124,193,79],6,6)
    p.pipe(silver,[124,193,79],[124,193,81],5.9)
    p.pipe(black,[124,193,81],[124,193,82],3.2)
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6
      const point=(angle:number,r:number):[number,number]=>[124+Math.cos(t+angle)*r,193+Math.sin(t+angle)*r]
      p.plate(i%3?gunmetal:slate,75,6,[point(0,18),point(.04,31),point(.46,31),point(.48,18)])
    }
    for(let i=0;i<8;i++){
      const t=Math.PI*.25*i
      const x=124+26*Math.cos(t),y=193+26*Math.sin(t)
      p.pipe(nickel,[x,y,63],[x,y,69],2.2,1.8)
    }
    p.recess(125,189,38,40)
  }
  p.hose(black,5,4,[[92,189,19],[104,224,55],[135,233,42],[155,222,8]])
  p.hose(jade,3.5,3,[[96,197,37],[104,218,57],[127,231,51],[150,225,25]])
  return p
}

// The triceps, elbow ram, wrist bearing and palm meet at their actual
// pivots. With palms forward and fingers down, the thumb and index
// finger belong on the outside of each wrist, away from the torso.
function arm(side:number) {
  const p=new Panels(side)
  p.pipe(black,[125,208,3],[140,287,20],31,23)
  p.shell(graphite,[[216,52,48,125],[232,65,70,126,6],[257,53,53,133,12],[273,39,40,138,18]],.64)
  p.shell(slate,[[228,34,32,123,19],[239,52,45,126,19],[254,44,41,132,19],[264,26,30,133,18]])
  p.plate(graphite,40,12,[[110,226],[136,227],[150,249],[145,261],[128,260],[116,250]])
  for(let j=0;j<4;j++)p.pipe(j===0?steel:gunmetal,[116+j*3,235+j*6,47],[142+j*2,232+j*6,45],2)
  p.hose(pine,6,4,[[146,202,15],[161,235,12],[163,252,33],[157,277,27]])
  p.hose(wine,3,2,[[112,195,18],[101,233,18],[109,261,30],[124,274,32]])
  for(const x of [113,141]){
    p.pipe(black,[x,245,17],[x+8,282,39],8,7)
    p.pipe(titanium,[x+4,261,29],[x+8,279,39],4)
    p.pipe(steel,[x+2,256,25],[x+4,262,29],8)
  }
  p.pipe(black,[106,287,20],[173,287,20],22)
  p.pipe(gunmetal,[159,287,20],[175,287,20],21,19)
  p.pipe(steel,[175,287,20],[177,287,20],14,12)
  p.pipe(basalt,[177,287,20],[179,287,20],10,8)
  p.recess(139,267,23,27)
  return p
}

function gauntlet(side:number) {
  const p=new Panels(side)
  p.shell(black,[[276,40,40,140,19],[291,69,70,140,23],[330,65,62,143,36],[359,45,43,144,47]],.53)
  p.shell(gunmetal,[[283,46,43,140,18],[299,81,78,142,25],[326,70,72,145,34],[347,58,52,145,42]])
  p.plate(graphite,59,31,[[104,305],[118,283],[157,278],[177,303],[162,337],[153,346],[121,341]])
  p.plate(0x606572,76,9,[[104,305],[118,283],[157,278],[168,293],[147,287],[124,295],[116,320],[118,333]])
  p.plate(0x3a3e48,77,12,[[116,308],[128,290],[155,286],[169,300],[157,336],[147,344],[122,334]])
  p.plate(black,84,7,[[122,306],[132,297],[160,294],[153,322],[129,330]])
  for(let j=0;j<4;j++){
    const y=302+6*j
    p.pipe(j?gunmetal:nickel,[129+j*.5,y+4,88],[159-j*2,y-2,88],2.6,2.3)
    p.pipe(steel,[129+j*.5,y+3,90],[159-j*2,y-3,90],.85)
  }
  // Split outer shield and its exposed high-pressure feed.
  p.plate(basalt,31,36,[[163,301],[203,250],[189,314],[165,346],[156,347]])
  p.plate(cherry,48,18,[[166,307],[202,252],[182,322],[161,347]])
  p.plate(0x821f2c,58,4,[[173,304],[201,254],[183,309],[166,337]])
  p.pipe(black,[171,295,49],[158,338,73],7)
  p.pipe(steel,[168,305,55],[162,326,67],4)
  p.pipe(gunmetal,[168,305,55],[166,311,58],7)
  p.fold([[283,149,160,66,58,12],[294,158,173,70,56,14],[313,155,168,76,67,16],
    [329,151,161,76,67,14]],[[0,.2,basalt],[.24,.83,0x3a3e48],[.57,1,graphite],[.86,.69,basalt],[1,.15,basalt]],basalt)
  p.plate(0x3a3e48,86,4,[[109,306],[117,293],[125,307],[129,330],[117,332]])
  p.plate(0x606572,89,2,[[111,305],[117,296],[117,308],[123,327],[119,328]])
  p.plate(basalt,89,2,[[118,303],[124,308],[127,328],[125,328]])
  p.a.mark(silver,1,side*118,-313,90.4,6,2.6)
  p.a.mark(silver,4,side*144,-295,83.36,15,3.6,0,side*.16)
  p.socket(160,290,77,8)
  p.socket(119,297,76,7)
  p.hose(pine,5,4,[[119,284,38],[100,305,48],[110,336,56],[124,349,52]])
  p.shell(basalt,[[331,60,61,144,40],[340,70,71,144,43],[350,65,62,144,46],[354,55,57,144,47]])
  p.plate(gunmetal,78,13,[[109,338],[121,330],[159,328],[177,339],[165,353],[125,357]])
  p.plate(steel,85,4,[[112,339],[121,331],[157,329],[173,338],[159,335],[124,338]])
  p.plate(basalt,86,6,[[122,340],[161,335],[167,341],[159,349],[128,352]])
  for(const x of [128,141,154])p.pipe(x===141?0x821f2c:steel,[x,343,90],[x+3,348,90],1.7)
  // Layer the underside of the cuff, exposed as the wrist turns up.
  p.plate(black,4,22,[[106,302],[124,279],[157,275],[177,299],[173,330],[151,349],[113,332]])
  p.plate(gunmetal,-9,9,[[111,301],[125,283],[157,279],[172,299],[169,323],[152,343],[117,329]])
  p.plate(basalt,-16,7,[[115,304],[127,287],[153,284],[166,301],[163,319],[147,334],[122,322]])
  p.pipe(black,[143,306,-15],[143,306,-19],17)
  p.pipe(steel,[143,306,-19],[143,306,-23],15,14)
  p.pipe(graphite,[143,306,-23],[143,306,-25],12)
  for(let j=0;j<4;j++)p.pipe(gunmetal,[135,300+j*4,-26],[151,300+j*4,-26],1.2)
  p.pipe(black,[144,350,47],[144,372,47],22)
  p.pipe(steel,[144,354,47],[144,360,47],24,23)
  return p
}

function hand(side:number) {
  const p=new Panels(side)
  p.shell(black,[[354,38,34,144,47],[369,62,43,145,50],[390,68,40,146,53],[402,56,31,147,56]])
  p.shell(gunmetal,[[361,38,36,145,47],[371,64,50,146,49],[389,71,48,145,53],[396,60,40,146,55]])
  p.plate(graphite,76,10,[[118,373],[141,363],[167,371],[176,387],[161,398],[134,397]])
  p.plate(0x606572,81,6,[[122,372],[142,365],[166,373],[171,385],[163,380],[151,374],[132,381]])
  p.socket(146,384,81,12)
  p.pipe(ruby,[146,384,84],[146,384,86],5)
  p.pipe(silver,[146,384,86],[146,384,87],2.6)
  // Recessed palm, opposed hydraulic tendons and metacarpal rail.
  p.plate(black,23,13,[[113,385],[120,368],[144,360],[175,370],[179,390],[171,399],[121,399]])
  p.plate(gunmetal,16,6,[[118,382],[123,371],[144,365],[170,372],[175,389],[162,397],[127,396]])
  p.plate(basalt,12,5,[[125,385],[141,368],[162,373],[168,388],[156,394],[134,394]])
  p.pipe(black,[143,383,14],[143,383,8],11)
  p.pipe(steel,[143,383,8],[143,383,6],9,8)
  p.pipe(graphite,[143,383,6],[143,383,5],7)
  for(let i=0;i<4;i++){
    const x=122+i*16
    p.hose(black,3,2,[[x,393,17],[x,399,25],[x,400,41],[x,398,56]])
    p.pipe(nickel,[x-4,396,15],[x+4,396,15],2)
  }
  p.pipe(basalt,[113,399,58],[178,399,58],10)
  for(let i=0;i<4;i++){
    const x=122+i*16
    p.pipe(steel,[x-6,399,58],[x+6,399,58],10)
    p.pipe(graphite,[x-5,399,58],[x+5,399,58],10.5)
    p.pipe(black,[x,391,69],[x,398,65],5)
  }
  return p
}

// Pair the index/middle and ring/little fingers on two drives. Vary
// phalanx lengths and curl so their tips form an arc around the palm.
function fingers(side:number,first:number) {
  const p=new Panels(side)
  for(let i=first;i<first+2;i++){
    const x=122+16*i, spread=(i-1.55)*6
    const y=[419,425,428,424][i], k=x+spread, t=k+spread*.5, z=66-i*1.7
    p.shell(gunmetal,[[400,12,15,x,57],[405,16,21,x+spread*.18,57],[y-5,14,19,k,59],[y,11,15,k,z]])
    p.plate(0x3a3e48,68,4,[[x-6,405],[x+6,405],[k+5,y-6],[k-6,y-5]])
    p.pipe(black,[k-8,y,z],[k+8,y,z],8)
    p.pipe(nickel,[k-5,y,z],[k+5,y,z],8.4)
    p.plate(black,48,5,[[x-6,406],[x+6,406],[k+6,y-4],[k-5,y-4]])
    p.plate(gunmetal,45,2,[[x-5,407],[x+5,407],[k+4,y-7],[k-4,y-6]])
    p.pipe(steel,[x-4,407,45],[x+4,407,45],1.6)
    p.shell(graphite,[[y,11,15,k,z],[y+5,15,20,k,z+4],[y+15,14,19,t,z+12],[y+18,11,14,t,z+16]])
    p.pipe(black,[t-7,y+17,z+16],[t+7,y+17,z+16],7)
    p.shell(gunmetal,[[y+14,8,11,t,z+20],[y+18,14,24,t,z+26],[y+24,12,20,t,z+27],[y+27,7,13,t,z+25]])
    // Hook the talon toward the palm as the distal joint turns.
    p.shell(gunmetal,[[y+19,10,9,t,z+33],[y+25,13,15,t,z+33],
      [y+35,9,11,t-spread*.2,z+39],[y+43,5,7,t-spread*.5,z+50],[y+46,1,1,t-spread*.8,z+61]])
    p.plate(steel,z+39,4,[[t-5,y+20],[t+5,y+20],[t,y+30]])
  }
  return p
}

function thumb(side:number) {
  const p=new Panels(side)
  // Offset the saddle joint forward from the palm so the tip can fold
  // over the index finger without passing through the knuckle rail.
  p.shell(graphite,[[363,14,22,171,56],[372,27,31,177,59],[385,27,27,187,69],[392,19,20,192,73]])
  p.socket(178,376,75,10)
  p.pipe(black,[183,392,73],[201,392,73],10)
  p.shell(slate,[[388,17,18,192,74],[396,23,27,195,80],[408,17,23,194,92],[412,11,18,191,94]])
  p.pipe(black,[184,410,94],[198,410,94],8)
  p.shell(graphite,[[404,12,13,188,102],[412,18,26,186,104],[420,14,19,182,105],[422,8,11,181,104]])
  p.shell(slate,[[410,9,12,181,112],[418,15,15,179,113],[425,10,13,171,118],[429,1,1,157,126]])
  return p
}

// Colony wings. Each spar carries a torn section of the dark mantle.
// Leave real gaps between the panels so space shows through from both sides.
function wing(side:number) {
  const p=new Panels(side,new Armor(.13))
  // The inner knuckle is above the shoulder. A second, much higher
  // knuckle carries the fan. Both spars narrow into the rear shell.
  const ash=0x4f5158, iron=0x61616a, rim=0x80828a, oxblood=0x711421
  const tear=side
  p.pipe(black,[42,195,-45],[142,8,-86],38,27)
  p.pipe(graphite,[142,8,-86],[226,-228,-142],32,23)
  p.pipe(slate,[49,188,-28],[141,12,-56],13,9)
  p.pipe(nickel,[62,155,-21],[147,-8,-55],4,4)
  p.pipe(black,[74,166,-25],[91,131,-34],10,8)
  p.plate(basalt,-58,43,[[29,173],[84,84],[132,-35],[168,-137],[206,-259],
    [234,-288],[246,-248],[312,-269],[378,-240],[429,-206],[353,-163],
    [275,-62],[218,19],[166,125],[80,206]],-.26)
  // Torn webs are recessed behind the long interlocking armor leaves.
  // Stagger their ends and cut away sections down to the through gaps.
  type Outline=[number,number][]
  const webs:Outline[]=[
    [[157,-48],[260,-228],[354,-227],[456,-192],[538,-121],[491,-131],
      [488,-112],[433,-123],[461,-78],[335,-101],[328,-56],[278,-87],[216,-23]],
    [[205,-11],[305,-161],[377,-158],[435,-99],[497,-52],[449,-62],[473,-7],
      [431,-27],[427,-5],[394,-33],[370,-49],[377,11],[340,-4],[284,-31],[250,4]],
    [[165,65],[236,-74],[314,-86],[367,-53],[429,35],[401,21],[395,59],
      [378,46],[363,72],[338,26],[338,88],[295,53],[301,112],[275,78],[233,94]],
    [[123,88],[177,1],[262,-21],[300,63],[298,134],[275,100],[266,138],
      [240,118],[231,177],[208,150],[207,182],[166,151],[126,169],[121,212],[93,181]]
  ]
  for(const [i,shape] of webs.entries()){
    p.plate(i%2?ash:iron,-73,11,shape,-.245)
  }
  // Each row follows a blade's leading edge from root through elbow to
  // torn tip. A raised spine, inset panel and dark return give it depth.
  const blades:[number,number,number,number,number,number,number][]=[
    [207,-199,335,-263,494,-235,53],
    [234,-214,391,-214,548,-152,62],
    [242,-182,416,-157,531,-68+14*tear,62],
    [214,-133,376,-109,514,-13,61],
    [201,-91,345,-62,474,55-18*tear,65],
    [198,-48,317,-21,405,118,72],
    [173,-14,275,30,349,172+16*tear,60],
    [145,27,243,70,286,213,57],
    [123,72,191,113,218,246-11*tear,55],
    [86,114,149,165,155,262,44],
  ]
  for(const [i,[x,y,m,n,u,v,w]] of blades.entries()){
    const z=-51+(i%3)*4
    const length=Math.hypot(u-m,v-n)
    const dx=(n-v)*w/length,dy=(u-m)*w/length
    const tip=(t:number,h:number):[number,number]=>[m+(u-m)*t+dx*h,n+(v-n)*t+dy*h]
    const root=(t:number,h:number):[number,number]=>[x+(m-x)*t+dx*h,y+(n-y)*t+dy*h]
    const nick=.53+.07*((i+side+3)%4)
    p.plate(i%2?ash:0x40414b,z,22,[root(0,0),root(.7,-.09),tip(0,-.13),tip(.28,-.11),
      [u,v],tip(nick,.29),tip(nick+.033,.18),tip(nick-.1,.24),tip(.46,.58),
      tip(.22,.63),tip(.15,.84),root(.82,.72),root(.28,.67),root(0,.37)],-.24)
    p.plate(i%3?iron:slate,z+12,7,[root(.1,.06),root(.73,-.06),tip(.02,-.06),
      tip(.36,-.04),tip(.84,.012),tip(.32,.12),tip(-.04,.14),root(.61,.29)],-.24)
    p.plate(i%2?0x36383e:ash,z+14,5,[root(.4,.42),tip(-.08,.21),tip(.24,.17),tip(.54,.19),
      tip(.38,.42),tip(.16,.49),tip(.09,.68),root(.79,.55)],-.24)
    p.plate(rim,z+16,2,[root(.37,.039),tip(0,-.062),tip(.3,-.049),tip(.025,.002)],-.24)
    p.plate(black,z+18,3,[root(.47,.21),tip(.02,.049),tip(.44,.008),
      tip(.21,.094),tip(.025,.13),root(.53,.26)],-.24)
    p.plate(ruby,z+20,1.7,[root(.51,.22),tip(.02,.074),tip(.41,.017),
      tip(.014,.1)],-.24)
    if((i+side+1)%3!==0) {
      p.plate(black,z+18,2,[tip(.02,.25),tip(.24,.21),tip(.21,.38),tip(.005,.47)],-.24)
      for(let j=0;j<5;j++){
        const a=.04+j*.038
        p.plate(j%2?iron:rim,z+19,2,[tip(a,.25),tip(a+.016,.245),
          tip(a-.003,.44-a*.36),tip(a-.019,.44-a*.36)],-.24)
      }
    }
    const [ax,ay]=root(.78,.24)
    p.socket(ax,ay,z+20-.24*ax,i%3?5:8)
    // Splintered secondary vanes extend past the webs on only one side.
    if((i+side+1)%4===1 || i===6){
      const [bx,by]=tip(.19,.45),[tx,ty]=tip(.78,.55)
      p.spike(graphite,[bx,by,z-.25*bx],[tx,ty,z-.28*tx],26,14)
      p.spike(iron,[bx,by,z+8-.25*bx],[tx,ty,z-.28*tx],9,6)
    }
  }
  // Split dorsal ridge, heavy hinge armor and the narrow crimson inlay.
  // Folded shell panels bridge the struts. The break line changes
  // direction at each hinge and leaves the torn outer edges exposed.
  for(const [x,y,w,h] of [[132,62,76,108],[175,-27,97,119],[210,-111,131,113],[250,-203,125,90]]){
    const z=-20-.24*x
    const at=(a:number,b:number):[number,number]=>[x+a*w,y+b*h]
    p.plate(ash,z,16,[at(0,0),at(.29,-.3),at(.84,-.25),at(1.2,-.09),
      at(.82,.004),at(.64,.23),at(.59,.16),at(.16,.55)],-.082)
    p.plate(iron,z+9,7,[at(.05,.02),at(.27,-.23),at(.74,-.19),at(.38,-.13),at(.12,.25)],-.082)
    p.plate(basalt,z+11,3,[at(.13,.26),at(.4,-.1),at(.99,-.08),at(.45,-.03)],-.082)
    p.plate(rim,z+14,2,[at(.24,.03),at(.39,-.14),at(.63,-.17),at(.42,-.11)],-.082)
    for(let k=0;k<4;k++){
      const a=.13+k*.054
      p.pipe(steel,[x+w*a,y+(1.1-2*a)*h*.11,z+11-x*.082],
        [x+w*a,y+(1.1-2*a)*h*.11,z+14-x*.082],1.7,1.1)
    }
  }
  p.plate(graphite,-25,28,[[45,168],[85,91],[124,-19],[153,-128],[206,-262],
    [213,-328],[251,-269],[306,-280],[374,-266],[406,-239],[310,-246],[252,-224],
    [226,-161],[194,-108],[178,-51],[162,13],[120,91],[92,170]],-.245)
  p.plate(iron,-9,12,[[64,143],[108,32],[133,-30],[162,-126],[198,-213],[218,-293],
    [233,-257],[213,-178],[169,-94],[145,-22],[129,45]],-.245)
  p.plate(rim,-2,4,[[106,37],[135,-32],[162,-126],[185,-172],[169,-121],[141,-24]],-.245)
  p.plate(black,1,7,[[96,83],[168,-98],[212,-176],[183,-87],[166,-61],[150,2]],-.245)
  p.plate(oxblood,5,3,[[100,75],[168,-97],[210,-171],[172,-92]],-.245)
  p.plate(gunmetal,-15,24,[[163,-107],[186,-214],[217,-265],[249,-289],[300,-298],
    [364,-276],[307,-269],[238,-232],[203,-142]],-.245)
  p.plate(ash,2,13,[[175,-128],[198,-217],[233,-251],[296,-286],[264,-247],
    [220,-207],[207,-166]],-.245)
  p.plate(iron,-5,9,[[224,-241],[257,-289],[273,-341],[283,-286],[257,-250]],-.245)
  p.plate(black,-17,11,[[275,-252],[316,-298],[380,-316],[345,-276],[311,-256]],-.245)
  p.pipe(black,[137,30,-55],[206,-143,-88],9,8)
  p.pipe(steel,[156,-20,-53],[197,-122,-74],4.5)
  p.hose(black,6,4,[[58,158,-32],[113,75,-33],[157,9,-48],[195,-71,-61],[259,-137,-91],[334,-176,-111]])
  p.hose(wine,2,1.3,[[59,161,-25],[116,76,-26],[160,10,-41],[199,-70,-54],[263,-135,-84],[334,-174,-106]])
  for(const [x,y,r] of [[97,114,18],[146,18,27],[196,-120,16],[237,-200,35],[331,-179,15]]){
    const z=(r>20?17:4)-.24*x
    p.pipe(basalt,[x,y,z-54],[x,y,z-3],r+7,r+3)
    p.pipe(gunmetal,[x,y,z-7],[x,y,z-4],r+5,r+4)
    p.drive(x,y,z,r)
    if(r<30)p.pipe(iron,[x,y,z+10],[x,y,z+13],r*.29,r*.22)
    for(let j=0;j<8;j++){
      const angle=j*Math.PI*.25,a=x+Math.cos(angle)*r*.91,b=y+Math.sin(angle)*r*.91
      p.pipe(steel,[a,b,z+1],[a,b,z+4],1.9,1.5)
    }
  }
  // Plate over the exposed sides of the root cylinder. Thread the
  // battens under each hinge and expose a piston in the two widest gaps.
  for(const [x,y,d] of [[115,76,49],[164,-39,55],[218,-167,38],[273,-234,51]]){
    const z=-.245*x
    p.plate(ash,z-12,27,[[x-17,y+34],[x-25,y+25],[x-11,y-17],[x+26,y-d],[x+15,y+4],[x+1,y+28]])
    p.plate(iron,z+4,7,[[x-17,y+24],[x-8,y-13],[x+21,y-d+4],[x+4,y-5],[x-1,y+16]])
    p.pipe(black,[x,y+23,z+14],[x+23,y-d+13,z+11],5,4)
    p.pipe(steel,[x+4,y+12,z+18],[x+19,y-d+28,z+16],2.4)
    p.pipe(gunmetal,[x+2,y+18,z+17],[x+7,y+4,z+17],4.2)
    p.socket(x-11,y+12,z+17,4)
  }
  p.hose(basalt,11,6,[[44,164,-50],[106,10,-95],[141,-113,-110],[204,-273,-120]])
  p.hose(gunmetal,3,2,[[37,164,-45],[98,10,-91],[135,-113,-104],[201,-273,-117]])
  p.pipe(black,[125,54,-32],[167,-43,-48],7)
  p.pipe(nickel,[127,48,-25],[151,-9,-35],3.4)
  p.socket(181,-59,-32,8)
  p.recess(150,17,-43,55)
  return p
}

// The bottom of the colony is a mass of torn deck sections, couplers and
// collapsed armor held by the DG cells, with no leg or hip assembly.
function colonyDebris(p:Panels) {
  const d=p.side>0?14:-8
  // Ruptured colony sections under the shoulders. The outer tubes run
  // through the broken hull, then turn into the independently moving necks.
  p.shell(basalt,[[323,29,45,90,-19],[367,114,104,121,-11],
    [405,202,134,142,-12],[442,208,133,163,-25],[473,141,106,147,-21]],.63)
  for(let i=0;i<5;i++){
    const x=49+i*37, y=326+i*22+Math.sin(i*7+p.side)*11,z=76-i*10
    p.plate(i%2?graphite:gunmetal,z,27,[[x-30,y+5],[x,y-24],[x+33,y],[x+41,y+30],
      [x+20,y+71],[x-5,y+64],[x-13,y+37],[x-31,y+26]],-.055)
    p.plate(basalt,z+14,10,[[x-21,y+8],[x,y-17],[x+27,y+1],[x+29,y+27],[x+14,y+35],[x-2,y+20]],-.055)
    p.pipe(black,[x,y-12,z+10],[x+21,y+8,z+15],5,4)
    p.socket(x+3,y+1,z+21-.055*x,9)
    for(let k=0;k<3;k++)p.pipe(steel,[x+k*4,y+14,z+22],[x+9+k*4,y+27,z+21],1.1)
    p.hose(i%2?black:graphite,6,3,[[x-20,y+1,z+9],[x+2,y+24,z+20],
      [x+27,y+30,z+13],[x+19,y+65,z+10],[x+4,y+73,z+4]])
  }
  p.hose(basalt,18,9,[[66,349,-56],[134,379,-72],[203,354,-61],[251,411,-58],[268,438,-31]])
  p.hose(gunmetal,5,2,[[66,345,-36],[134,367,-53],[205,342,-52],[254,400,-42],[270,445,-14]])
  p.shell(basalt,[[372,51,67,116,-26],[408,134,83,154,-21],
    [441,143,100,155,-12],[471,116,77,131,-8],[492,48,42,113,-4]],.64)
  p.plate(graphite,25,64,[[52,401],[157,369],[208,397],[218,418],[245,419],
    [231,442],[256,467+d],[213,459],[181,490],[172,481],[125,508],[68,465]],-.08)
  for(let j=0;j<4;j++){
    const y=417+j*9,x=239+j*3
    p.pipe(gunmetal,[x,y,-21],[x+14,y+8,30],6,5)
    p.pipe(basalt,[x+4,y+2,-6],[x+12,y+6,18],6.5)
  }
  p.plate(slate,56,16,[[132,402],[185,402],[212,421],[235,426],
    [197,431],[179,452],[172,438],[155,456]],-.08)
  p.plate(graphite,63,14,[[130,411],[182,413],[208,428],[179,449],[180,475],
    [155,472],[128,494],[124,473],[82,480],[115,443]],-.08)
  p.plate(gunmetal,69,8,[[135,443],[196,424],[177,445],[162,450],[148,478],[125,491]],-.08)
  p.plate(slate,72,4,[[139,448],[180,431],[153,449],[146,470],[132,482]],-.08)
  p.spike(basalt,[157,432,13],[266,389+d,-15],45,34)
  p.spike(slate,[164,428,31],[265,389+d,-9],15,10)
  p.spike(graphite,[199,428,8],[275,431-d,-24],32,27)
  p.spike(steel,[206,424,21],[274,431-d,-21],7,6)
  p.spike(graphite,[117,466,1],[170,531+d,-14],54,51)
  p.spike(gunmetal,[131,465,33],[170,531+d,-11],23,17)
  p.spike(basalt,[70,450,9],[69,532-d,-18],44,33)
  p.spike(gunmetal,[69,456,28],[69,530-d,-15],14,10)
  p.pipe(black,[107,458,0],[111,459,54],26,22)
  p.drive(111,459,55,20)
  p.socket(166,437,61,11)
  p.pipe(black,[155,462,35],[231,439,37],9,7)
  p.pipe(gunmetal,[172,457,35],[225,441,37],10)
  for(let i=0;i<4;i++){
    const x=180+11*i,y=454-i*3
    p.pipe(steel,[x,y,35],[x+4,y-1,35],11)
  }
  p.hose(pine,12,6,[[38,341,7],[85,396,12],[107,440,52],
    [138,462,71],[177,456,68],[211,421,25],[244,432+d,-36]])
  p.hose(steel,3,1,[[97,430,34],[123,465,66],[164,470,64],[222,449,26],[222,414,-5]])
  p.hose(black,7,3,[[39,412,59],[62,447,75],[80,484,60],[136,481,40],[142,446,17]])
  p.hose(wine,4,1,[[48,426,69],[68,454,80],[91,487,56],[159,479,42],[189,467,9]])
  p.hose(graphite,10,4,[[31,375,65],[29,419,107],[42,448,87],[39,472,65],[63,513+d,32]])
  p.hose(steel,2,1,[[35,389,88],[37,419,112],[52,453,87],[46,470,67],[66,511+d,35]])
  p.hose(pine,6,2,[[11,403,86],[24,455,82],[14,478,72],[42,531-d,41]])
}

function trunk(){
  const core=new Panels()
  core.shell(black,[[272,82,73],[308,111,104],[340,179,126],[379,240,156],
    [417,232,136],[449,166,113],[467,78,71]],.75)
  core.shell(graphite,[[305,56,48,0,27],[337,111,73,0,32],[388,148,84,0,42],
    [418,127,72,0,45],[457,57,61,0,31]],.62)
  for(const side of [-1,1]){
    const p=new Panels(side,core.a)
    colonyDebris(p)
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
    // A skirt of broken armor grows around the six hose couplings.
    // Interrupt the fan at different depths so the hanging bundles
    // still show through the openings when viewed from the side.
    p.shell(basalt,[[319,20,31,61,-9],[347,72,90,68,-12],[395,113,113,94,-9],
      [428,82,94,104,-14],[452,41,48,84,-15]],.75)
    p.plate(graphite,27,47,[[35,306],[83,322],[124,338],[152,374],[189,385],
      [172,418],[126,441],[104,455],[57,426]],-.14)
    p.plate(gunmetal,55,19,[[50,312],[81,322],[96,347],[132,359],[161,396],[135,398],[89,371],[60,356]],-.15)
    p.plate(slate,62,8,[[58,315],[80,324],[88,343],[124,355],[111,354],[78,340]],-.15)
    p.spike(basalt,[104,367,1],[165,304,-54],39,39)
    p.spike(gunmetal,[101,363,13],[163,305,-50],21,26)
    p.spike(graphite,[133,385,30],[205,347,36],36,20)
    p.spike(slate,[137,379,38],[204,347,38],11,9)
    p.plate(basalt,53,21,[[75,422],[113,399],[163,392],[184,384],[159,430],
      [143,460],[131,447],[105,467],[109,445],[82,456]],-.15)
    p.plate(slate,64,7,[[96,425],[134,411],[164,400],[138,419],[126,439],[119,431],[101,447]],-.15)
    p.plate(graphite,69,7,[[105,425],[154,407],[136,439],[136,427],[113,452],[120,429]],-.15)
    p.plate(basalt,75,11,[[57,428],[87,415],[113,422],[89,449],[76,476],[70,458],[53,467]])
    p.plate(gunmetal,81,8,[[61,438],[77,425],[94,428],[78,449],[74,469],[68,447]])
    p.socket(76,436,86,7)
    p.hose(black,6,3,[[29,316,80],[57,324,97],[85,350,93],[115,368,85],[134,402,59]])
    p.hose(nickel,2,1.8,[[42,316,79],[72,332,94],[85,349,99],[123,374,83],[140,404,55]])
    p.hose(0x36543f,8,5,[[73,320,37],[119,349,58],[154,374,75],[177,408,54],[143,423,31]])
    p.hose(ruby,3,2,[[49,329,53],[97,346,77],[136,384,75],[132,416,64],[123,426,55]])
    p.hose(gunmetal,5,3,[[27,381,71],[29,427,86],[55,461,65],[79,479,31],[105,454,-11]])
    p.pipe(gunmetal,[100,367,54],[119,360,69],15,14)
    p.socket(119,360,72,15)
    for(let j=0;j<3;j++){
      const x=117+j*10,y=384+5*j
      p.pipe(gunmetal,[x-7,y+4,52],[x,y,75],6)
      p.pipe(silver,[x,y,75],[x,y,77],6.5,5.8)
      p.pipe(black,[x,y,77],[x,y,78],4.2)
    }
    p.plate(basalt,95,11,[[0,324],[20,308],[39,323],[28,342],[15,357],[0,382]])
    p.plate(gunmetal,102,7,[[1,328],[19,312],[34,324],[20,332],[7,362]])
    p.plate(slate,106,3,[[4,330],[18,314],[30,323],[15,322]])
    p.plate(black,106,3,[[8,333],[15,327],[23,328],[11,343]])
    for(let j=0;j<3;j++)p.pipe(j===2?red:steel,[9,333+j*3,109],[20-j*3,329+j*4,109],1.1)
    p.socket(25,323,106,4.5)
    p.recess(99,388,23,73)
    p.recess(35,337,69,41)
    p.hub(108,375,44,9)
    p.hub(126,402,18,13)
    for(let i=0;i<3;i++){
      const x=8+10*i
      p.pipe(black,[x,421,68],[x+10,449,55],9)
      p.pipe(steel,[x+8,437,61],[x+11,442,58],10)
    }
  }
  for(let i=0;i<6;i++){
    const y=356+15*i
    core.shell(black,[[y,25,21,0,92],[y+7,26,16,0,94],[y+16,19,19,0,89]])
    core.plate(graphite,101,9,[[-15,y],[0,y+4],[15,y],[10,y+10],[0,y+18],[-10,y+10]])
    core.plate(i%2?gunmetal:slate,106,5,[[-12,y+2],[0,y+7],[12,y+2],[8,y+8],[0,y+14],[-8,y+8]])
    core.pipe(i===0?plasma:ruby,[0,y+8,108],[0,y+8,110],2.3)
  }
  return core
}

// Vary the end offsets, lengths and depth of each trailing bundle. The
// anchors stay hidden inside the lower shell even at maximum deflection.
function cables(side:number) {
  const p=new Panels(side), d=side>0?14:-8
  for(let i=0;i<8;i++){
    const x=10+i*12, y=443-i*6, z=58-i*11
    const spread=i*14+22*Math.sin(i*3.1+side*1.7), fall=582-i*12+side*(i%3)*13
    const tint=[steel,black,gunmetal,wine,graphite,pine,graphite,silver][i]
    p.hose(tint,i%3===0?7:12,1.3,[[x,y-23,z],[x+4,y+9,z+10],
      [x+spread*.35,y+53,z+17],[x+spread*.92+side*17,fall-34,z-8],
      [x+spread*.72+side*36,fall,z-60]])
  }
  p.hose(black,13,2,[[122,459,5],[167,488,-18],[211,480,-32],[260,497+d,-18],[242,541+d,-4]])
  p.hose(gunmetal,5,1,[[120,464,13],[170,495,-11],[210,485,-22],[255,499+d,-11],[242,541+d,-1]])
  p.hose(pine,9,2,[[0,429,50],[5,486,42],[42,519,20],[103,550+d,17],[153,529,21]])
  p.hose(steel,4,1,[[20,405,46],[13,446,86],[25,521,61],[103+side*41,569,46],[166+side*52,613,8]])
  p.hose(graphite,6,.6,[[33,414,47],[21,461,63],[39,530,38],[96+side*36,571,21],[160+side*57,618,16]])
  // Split tendrils just below each armored root.
  p.hose(basalt,10,2,[[105,419,-9],[141,450,12],[138,494,26],[107,528,37],[119,559,35]])
  p.hose(steel,3,1,[[113,425,-4],[149,449,19],[146,497,30],[110,532,40],[119,558,35]])
  p.hose(wine,4,.7,[[130,409,13],[161,446,25],[164,490,32],[204,529,41],[178,555,36]])
  p.hose(graphite,7,2,[[56,426,48],[47,466,64],[71,490,70],[102,513,55],[116,483,12],[86,431,3]])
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
  p.hose(i===1 ? 0x213c30 : 0x182f27,i===0?24:17,i===0?16:11,[[x,y,z],[x,y,z+1]],true)
  return p
}

// Each head has a hinged lower mandible, paired fangs, optics, cheek vents
// and a segmented ferrule where the flexible hose enters the skull.
function serpent(){
  const head=new Panels(1,new Armor(.82))
  head.pipe(black,[0,0,-19],[0,0,1],13,18)
  head.pipe(gunmetal,[0,0,-15],[0,0,-9],17,16)
  head.pipe(steel,[0,0,-17],[0,0,-15],16,17)
  head.pipe(gold,[0,0,-10],[0,0,-7],16,17)
  head.shell(0x173732,[[-23,12,14,0,-4],[-19,33,34,0,-4],[-10,46,41,0,-4],[4,44,32,0,-3]],.7)
  head.shell(pine,[[-21,12,19,0,-1],[-16,35,33,0,-1],[-7,46,40,0,0],[7,41,35,0,-1],[14,28,25,0,-3]],.76)
  head.shell(black,[[-11,27,16,0,11],[-4,36,17,0,12],[7,27,14,0,12],[12,21,11,0,9]])
  head.shell(black,[[1,24,24,0,10],[8,29,30,0,10],[16,19,18,0,6]])
  head.plate(wine,24,4,[[-12,5],[12,5],[9,14],[0,17],[-9,14]])
  head.pipe(ruby,[0,10,25],[0,10,26],4.8,3.8)
  head.pipe(plasma,[0,10,26],[0,10,27],2.5,1.8)
  for(const s of [-1,1]){
    const p=new Panels(s,head.a)
    p.plate(jade,16,9,[[2,-17],[13,-16],[22,-9],[20,-4],[9,-8],[3,-9]],-.22)
    p.plate(black,21,6,[[0,-8],[21,-11],[17,2],[10,5],[1,5]],-.09)
    p.plate(0x09c36e,25,2,[[1,-1],[18,-8],[13,1],[4,3]],-.19)
    p.plate(eye,26.5,1.4,[[3,-1],[17,-7],[12,-1],[4,1]],-.19)
    p.wrap([titanium,pearl,silver,slate,graphite],[
      [[11,2,23],[15,-3,22],[18,-6,21],[22,-9,17],[24,-10,9],[23,-9,0]],
      [[12,7,24],[16,3,24],[19,0,22],[23,-3,18],[25,-3,9],[25,-3,1]],
      [[12,11,23],[15,14,22],[18,13,20],[23,8,17],[24,7,8],[24,5,1]],
      [[12,12,21],[15,17,18],[19,14,16],[21,10,13],[22,8,8],[22,7,3]]])
    p.plate(black,27,2,[[14,2],[21,-4],[20,6],[15,11]],-.21)
    for(let j=0;j<3;j++)p.pipe(silver,[14.5,3+j*2.7,25],[20,-1+j*2.7,23.8],.66)
    p.pipe(cobalt,[12,-8,18],[16,-9,24],7,6)
    p.pipe(eye,[16,-9,24],[16,-9,26],4,3)
    p.spike(jade,[17,-14,2],[25,-31,-15],11,12)
    p.plate(brass,9,8,[[16,-17],[25,-12],[27,0],[21,16],[19,11],[21,-4]],-.17)
    p.plate(gold,15,4,[[17,-16],[24,-12],[26,-1],[22,10],[22,-4]],-.17)
    p.plate(jade,13,7,[[6,-11],[14,-26],[18,-14],[21,-9],[14,-10]],-.12)
    p.pipe(gold,[12,-13,16],[19,-9,15],1.25)
    p.pipe(gunmetal,[16,4,3],[23,4,3],6,5)
    p.pipe(amber,[23,4,3],[24,4,3],2.4)
    // The long canines project beyond the pivoting chin even when closed.
    p.plate(black,27,4,[[0,3],[13,0],[14,6],[0,8]],-.1)
    p.plate(pearl,30,3,[[0,1],[12,3],[13,6],[0,5]],-.29)
    p.plate(black,32,1,[[1,2],[6,3],[6,4],[1,3]],-.29)
    p.shell(ivory,[[4,5,6,10,30],[7,7,8,10,31],[14,4,6,10,33],[21,.5,1,7,32]])
    p.pipe(pearl,[4,5,30],[3,10,31],2,.25)
  }
  head.fold([[-21,-.5,.5,14,14,2],[-13,-4,4,20,20,9],[-9,-5,5,23,23,12],
    [-4,-3.5,3.5,25,25,10],[1,-.5,.5,26,26,6]],
    [[0,.1,wine],[.14,.81,cherry],[.36,.96,hotRed],[.52,1,red],[.78,.88,ruby],[1,.12,wine]],ruby)
  return head
}

function jaw(){
  const lower=new Panels(1,new Armor(.94))
  lower.shell(graphite,[[8,21,12,0,6],[15,31,28,0,10],[21,24,28,0,12],[24,11,16,0,13]])
  lower.plate(black,23,6,[[-14,13],[14,13],[10,20],[-10,20]])
  lower.plate(wine,26,3,[[-11,14],[11,14],[7,17],[-7,17]])
  lower.plate(red,27,6,[[-7,17],[7,17],[6,24],[0,28],[-6,24]])
  lower.plate(scarlet,30,2,[[-5,18],[5,18],[4,23],[0,26],[-4,23]])
  for(const s of [-1,1]){
    const p=new Panels(s,lower.a)
    p.pipe(pearl,[12,16,24],[14,7,27],2.9,.22)
    p.pipe(ivory,[5,17,27],[5,11,28],2,.18)
    p.plate(steel,23,5,[[6,18],[15,12],[14,18],[7,24]])
  }
  return lower
}

export function buildDevilHull(paint:Texture) {
  const model=new Group(), frame=new Group()
  frame.name='devil-frame'
  frame.position.y=140
  model.add(frame)
  const panels:BufferGeometry[]=[]
  const root:Joint={bone:frame,pivot:[0,0,0]}
  function mount(parent:Joint,name:string,p:Panels,at:Point,neckSlot=-1):Joint {
    const pivot=p.point(at)
    const bone=p.a.mount(parent.bone,name,pivot[0]-parent.pivot[0],pivot[1]-parent.pivot[1],pivot[2]-parent.pivot[2])
    const geo:BufferGeometry=bone.userData.panel
    delete bone.userData.panel
    // All six skulls share a single set of texture coordinates. The
    // separate jaw and hinge matrices still follow each individual head.
    if(name.startsWith('serpent'))geo.name='serpent'
    if(name.startsWith('jaw'))geo.name='jaw'
    // Reserve the atlas for surfaces that cover at least one texel.
    // Thin bevels and wire ends sample the neutral texel instead.
    const {position,color,uv}=geo.attributes
    geo.userData.islands=geo.userData.islands.filter(({first,end,width,height}:{first:number,end:number,width:number,height:number})=>{
      if(height>=1 && width*height>=6)return true
      uv.array.fill(3/SUIT_ATLAS_SIZE,first,end)
      return false
    })
    // Pack the rigid index into one byte. Reuse the fourth byte
    // for the finish so no extra material or per-fragment test is needed.
    // Preserve the shared UV layout while varying the salvage on each
    // pair. Dark cheek armor on the outer pair, brass jaws on the inner.
    const outerMask=name==='serpent1-0'||name==='serpent-1-0'
    const brassJaw=name==='jaw1-1'||name==='jaw-1-1'
    const flags=new Uint8Array(position.count*4)
    for(let i=0;i<position.count;i++){
      const r=color.getX(i), g=color.getY(i), b=color.getZ(i)
      if(outerMask && b>.25 && g>.25 && r>.22)color.setXYZ(i,r*.28,g*.34,b*.28)
      if(brassJaw && r>g*1.3 && r>.16)color.setXYZ(i,r*.89,r*.42,r*.082)
      flags[4*i]=panels.length
      flags[4*i+1]=g>.42 && r<g*.42 && b<g*.4 ? 1 : !brassJaw && r>.5 && g<.08 && b<.013 ? 2 : 0
      flags[4*i+2]=neckSlot+1
      const goldTrim=(r>.38 && g>.12 && b<.17) || (brassJaw && r>g*1.3 && r>.16)
      const metal=Math.abs(r-b)<.12 && b>.013
      flags[4*i+3]=goldTrim ? 255 : metal ? Math.min(232,Math.round(b*1280)) : 0
    }
    geo.translate(-pivot[0],-pivot[1],-pivot[2])
    // The main head fits between the collars. The pilot has a separate
    // scale and articulation, so its waist stays seated on the helmet.
    if(name==='crown')geo.scale(.71,.65,.78)
    if(neckSlot>=0){
      // Reinforce every fourth rib of the existing sleeve. The position
      // along Z remains the curve parameter during a lunge.
      for(let i=0;i<position.count;i++){
        const ring=Math.round(position.getZ(i)*22)
        if(ring%4!==2)continue
        position.setXY(i,position.getX(i)*1.06,position.getY(i)*1.06)
        color.setXYZ(i,.025,.047,.035)
        flags[4*i+3]=132
      }
    }
    geo.setAttribute('devilPart',new Uint8BufferAttribute(flags,4))
    bone.userData.index=panels.length
    panels.push(geo)
    return {bone,pivot}
  }
  // Reuse the authored contours. Each mount still gets its own geometry
  // attributes, pivot and animation matrix.
  const skull=serpent(), mandible=jaw()
  const rootBody=mount(root,'trunk',trunk(),[0,305,0])
  const core=mount(rootBody,'chest',chest(),[0,293,0])
  const head=mount(core,'crown',crown(),[0,180,35])
  head.bone.position.set(0,293-174,55)
  // Scale around the seat in the crown, keeping the spine planted as the
  // smaller mobile suit turns. The helmet has its own neck pivot.
  const torso=mount(head,'rider',rider(),[0,210,14])
  torso.bone.position.set(0,174-135,43-55)
  torso.bone.scale.setScalar(.38)
  mount(torso,'upperHelmet',upperHelmet(),[0,30,30]).bone.scale.setScalar(.78)
  for(const side of [-1,1]){
    const bicep=mount(torso,'upperBicep'+side,upperBicep(side),[53,53,19])
    bicep.bone.scale.setScalar(1.12)
    mount(bicep,'upperCuff'+side,upperCuff(side),[67,98,26])
    mount(core,'wing'+side,wing(side),[48,193,-44])
    mount(core,'shoulder'+side,shoulder(side),[113,202,0])
    const upper=mount(core,'arm'+side,arm(side),[125,211,3])
    const elbow=mount(upper,'elbow'+side,gauntlet(side),[140,287,20])
    const palm=mount(elbow,'hand'+side,hand(side),[144,362,47])
    mount(palm,'claws'+side,fingers(side,0),[130,399,57])
    mount(palm,'outerClaws'+side,fingers(side,2),[162,399,57])
    mount(palm,'thumb'+side,thumb(side),[174,379,55])
    mount(rootBody,'cables'+side,cables(side),[61,403,0]).bone.scale.set(1.24,.59,1)
    for(const i of neckIds){
      const name=side+'-'+i
      const slot=2*i+(side>0?1:0)
      const stem=mount(rootBody,'neck'+name,neck(side,i),anchors[i],slot)
      const mask=mount(stem,'serpent'+name,skull,[0,0,0])
      mount(mask,'jaw'+name,mandible,[0,4,3])
    }
  }
  unwrapArmor(panels)
  const geometry=mergeGeometries(panels)
  for(const panel of panels)panel.dispose()
  geometry.boundingSphere=new Sphere(new Vector3(),530)
  const mesh=new Mesh(geometry,new MeshStandardMaterial({
    map:paint,vertexColors:true,metalness:.32,roughness:.48,emissive:0xffffff,emissiveIntensity:0,
  }))
  mesh.scale.setScalar(288/1130)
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
  riderScale?:number
  spread?:number
  mouths?:Vector3[]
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
  mesh.material.customProgramCacheKey=()=>'devil-armor-v5-'+palette.length
  mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.devilBones={value:palette}
    shader.uniforms.devilHeat=power
    shader.uniforms.devilCurves={value:curves}
    shader.vertexShader=`uniform mat4 devilBones[${palette.length}];
      uniform vec4 devilCurves[${curves.length}];
      attribute vec4 devilPart;
      varying float devilLight, devilSleeve, devilFinish;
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
      devilFinish=devilPart.w/255.;
      devilSleeve=devilPart.z>0. ? 1.+position.z : 0.;
    `)
    // Cavity shading is baked in each rigid part's own frame, so its
    // shadows follow the armor when the suit turns or the jaws open.
    shader.fragmentShader='uniform float devilHeat; varying float devilLight, devilSleeve, devilFinish;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #ifdef USE_MAP
        float cavity=texture2D(map,vMapUv).r;
        if(vMapUv.y>.004 && vMapUv.y<.058) {
          if(cavity>.5)discard;
        } else {
          diffuseColor.rgb*=.14+.86*cavity;
        }
      #endif
      // Lock the dark seams to the sleeve rings as the neck stretches.
      // Fade them before they become smaller than a pixel.
      float rib=(devilSleeve-1.)*22.;
      float width=max(.001,fwidth(rib));
      if(devilSleeve>.5) {
        float groove=abs(fract(rib)-.5);
        float visible=1.-smoothstep(.18,.76,width);
        float seam=1.-smoothstep(.03,.11+width*.42,groove);
        float rim=1.-smoothstep(.01,.065+width*.36,abs(groove-.16));
        diffuseColor.rgb*=1.12+visible*(.78*rim-.76*seam);
      }
      // This hook runs before Three multiplies the surface by its vertex color.
      // Heat follows red conduits, leaving the dark steel legible in rage.
      float conduit=smoothstep(.035,.23,vColor.r-max(vColor.g,vColor.b))*(1.-smoothstep(.09,.26,vColor.g));
      totalEmissiveRadiance+=(vec3(.012,.0008,.0004)+vec3(1.25,.05,.009)*conduit)*devilHeat;
      // Narrow cool reflections separate overlapping graphite vanes.
      #ifndef FLAT_SHADED
        float vaneEdge=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
        totalEmissiveRadiance+=vec3(.011,.021,.042)*vaneEdge*vaneEdge*vaneEdge*(1.-.65*devilHeat);
      #endif
      if(devilLight>.5) {
        vec3 lightColor=devilLight<1.5?vec3(.16,1.,.09):vec3(1.,.075,.006);
        float intensity=devilLight<1.5 ? mix(.3,1.72,smoothstep(.43,1.,vColor.g)) : 1.65;
        totalEmissiveRadiance+=lightColor*(intensity+2.4*devilHeat);
      }
    `).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      // Separate polished bearings, satin paint and the flexible sleeve
      // without splitting the articulated mesh into extra draw calls.
      metalnessFactor=mix(.24,.61,devilFinish);
      roughnessFactor=mix(.48,.31,devilFinish);
      if(devilFinish>.94)totalEmissiveRadiance+=vColor.rgb*.18;
      if(devilSleeve>.5) {
        roughnessFactor=.54;
        metalnessFactor=.14;
      }
    `)
  }
  const part=(name:string)=>frame.getObjectByName(name)!
  const upperHead=part('upperHelmet')
  const core=part('chest'), head=part('crown'), rider=part('rider'), body=part('trunk')
  // Solve the crossed guard in the chest frame. Offset the wrists in
  // height and depth so one forearm clears the other during the fold.
  const sides=[-1,1].map(s=>{
    const upper=new Quaternion().setFromEuler(new Euler(-1.1,0,-1.45*s,'ZXY'))
    const crossed=new Quaternion().setFromEuler(new Euler(-.14+s*.20,0,-s*(1.66+s*.22),'ZXY'))
    return {s,guardElbow:upper.invert().multiply(crossed),
      bicep:part('upperBicep'+s),cuff:part('upperCuff'+s),
      wing:part('wing'+s),cables:part('cables'+s),
      serpents:neckIds.map(i=>{
        const name=s+'-'+i,slot=2*i+(s>0?1:0)
        return {i,slot,stem:part('neck'+name),mask:part('serpent'+name),lower:part('jaw'+name),
          a:curves[slot*3],b:curves[slot*3+1],c:curves[slot*3+2]}
      }),
      shoulder:part('shoulder'+s),arm:part('arm'+s),elbow:part('elbow'+s),
      hand:part('hand'+s),claws:part('claws'+s),outer:part('outerClaws'+s),thumb:part('thumb'+s)}
  })
  let lastScale=1, lastSpread=1
  let last=-1, prior='', reach=0, guard=0, roar=0, idle=0
  function sampleMouths(out:Vector3[]) {
    mesh.updateWorldMatrix(true,false)
    for(const side of sides) for(const {mask,lower,slot} of side.serpents) {
      // Halfway between the upper fangs and the moving lower teeth.
      const top=end.set(0,-6,32).applyMatrix4(palette[mask.userData.index])
      out[slot].set(0,-9,25).applyMatrix4(palette[lower.userData.index])
        .lerp(top,.5).applyMatrix4(mesh.matrixWorld)
    }
  }
  function pose(id:string, state:DevilMotion, reduced:boolean, worldTarget?:Vector3) {
    const {time,phase,defeat,riderScale=1,spread=1}=state
    const reset=prior!==id || last<0 || time<last
    if (!reset && state.paused && !defeat && riderScale===lastScale && spread===lastSpread) { last=time; if(state.mouths)sampleMouths(state.mouths); return }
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
    lastScale=riderScale
    lastSpread=spread
    rider.scale.setScalar(.38*riderScale)
    rider.rotation.set(.05*breathe+.15*roar,.17*idle-.11*reach,-.045*breathe)
    upperHead.rotation.set(.1-.05*breathe-.22*roar+.14*guard,.22*reach-.21*idle,.04*breathe)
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
      p.bicep.rotation.set(.025-.38*lead-.30*roar-.12*guard,
        s*(.16*roar-.34*guard),s*(-.055+.025*breathe+.58*roar-.16*guard),'ZXY')
      p.cuff.rotation.set(-.33-.044*s-.47*trail-.32*roar-.55*guard,
        -s*(.18+.13*idle),-s*(.14+.06*idle+.49*guard))
      p.wing.rotation.set(.06*breathe+.12*lead,-s*(.04*idle+.15*guard-.09*roar),
        s*(.03*breathe+.125*roar-.065*guard-.22*defeat))
      p.shoulder.rotation.set(.035*breathe+.13*lead,s*(.06*idle-.09*roar),s*(.14*roar+.1*lead+.025*breathe))
      const flex=.5+.5*s, grip=guard+.38*trail+.16*idle
      p.arm.position.set(s*(125-66*guard),82+(5-15*s)*guard,3+(62+14*s)*guard)
      p.arm.rotation.set(.28-.08*idle-1.34*lead-.22*trail-.62*roar-1.38*guard,
        s*.16*roar,s*(.20+.025*breathe+.10*idle+.25*roar+.13*lead-1.65*guard),'ZXY')
      p.elbow.rotation.set(-1.14-.12*flex-.10*idle+.70*lead+.10*trail+.21*roar,
        -s*(.08+.32*trail),s*(-.18+.1*flex-.12*idle),'ZXY')
      p.elbow.quaternion.slerp(p.guardElbow,guard)
      p.hand.rotation.set(-.20-.09*flex+.46*lead+.14*roar+.61*guard,
        s*(.29+.10*flex+.08*idle-.39*guard),s*(.17+.06*breathe-.04*guard))
      // The inner (little and ring) fingers close first. Oppose the
      // thumb against the outside pair as the hands form the guard.
      p.claws.rotation.set(-.37-1.10*grip+.29*lead+.15*roar+.14*breathe,-s*.12,-s*(.05+.13*roar))
      p.outer.rotation.set(-.22-1.27*grip+.14*lead+.11*roar+.09*breathe,0,s*(.04+.1*roar))
      p.thumb.rotation.set(-.12-.46*grip+.1*breathe,-s*(-.03+.81*grip),s*(.36-.62*grip+.08*roar))
      const drift=reduced?0:Math.sin(time*.0017+phase+s*.7)
      p.cables.rotation.set(.045*drift+.14*reach,-s*.08*idle,.08*drift+s*(.125*roar-.06*guard))
      for(const {i,slot,stem,mask,lower,a,b,c} of p.serpents){
        const bite=worldTarget && state.bite?.slot===slot ? state.bite : undefined
        const strike=bite?.reach ?? 0, coil=bite?.coil ?? 0
        const clock=phase+slot*2.39+time*(.0022+.00027*i+.00013*s)
        const sway=reduced ? 0 : Math.sin(clock)
        const lift=reduced ? 0 : Math.sin(clock*1.21+.9)
        const curl=reduced ? 0 : Math.cos(clock*.93)
        // Keep the inner pair clear of the raised palms during the roar.
        // Fold the necks in portrait without flattening the skulls or wings.
        const width=(i===0 ? 457 : i===1 ? 308+8*roar : 371)*spread
        const height=i===0?96-s*17-39*roar-120*(1-spread):i===1?222+s*8-22*roar:329-s*13-34*roar
        const [x,y,z]=anchors[i]
        // Root at the lower hull, not at the animated chest or wrist.
        mask.position.set(s*(width-x+17*sway-20*coil),y-height+14*lift+31*coil-17*defeat,
          46+18*i-z+19*curl+16*idle-24*coil+roar*44)
        if(strike)mask.position.lerp(localTarget.copy(impact).sub(stem.position),strike)
        const rest=i===0 ? 1.25 : i===1 ? .91 : .94
        const size=rest*(1+.14*coil)+(1.56-rest)*strike
        mask.scale.setScalar(size)
        const turning=1-strike
        mask.rotation.set((.15*lift-.16*roar)*turning+.22*strike,
          s*(.21*curl+(i===0?-.56:i===1 ? .17 : -.25))*turning,s*(.24*sway-.08*guard)*turning)
        if(strike){
          localTarget.copy(mask.position)
          localTarget.z+=.91*localTarget.length()
          aim.setFromUnitVectors(forward,localTarget.normalize())
          mask.quaternion.slerp(aim,.82*strike)
        }
        lower.rotation.x=(bite ? 1.04*bite.gape : .19+.13*(1+lift)+.52*roar)
        // Match the last ring to the back of the skull, including rotation.
        end.set(0,0,-12*size).applyQuaternion(mask.quaternion).add(mask.position)
        const out=(i===0 ? 409 : i===1 ? 206 : 237)*spread
        a.set(s*(out+12*curl+strike*71),-112+17*i+14*lift+end.y*strike*.25,
          4+end.z*strike*.28,clock*1.7)
        const wave=strike*Math.min(105,end.length()*.063)
        // Bow each neck out behind its skull, then curl back into the bite.
        const bend=i===0 ? -4 : i===1 ? -18 : 28
        const arch=i===0 ? -92 : i===1 ? -100 : -99
        b.set(s*(width-x+bend+21*sway),y-height+arch+24*curl,28+i*8,reduced?0:14+wave)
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
    if(state.mouths)sampleMouths(state.mouths)
  }
  pose('',{pose:'idle',time:0,phase:0,rage:0,defeat:0,paused:false},false)
  return pose
}
