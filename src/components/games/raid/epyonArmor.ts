import { packMech } from './mechBody'
import { DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, type Texture, type Object3D } from 'three'
import { Armor } from './mechArmor'

// Suit coordinates are in the same frame as the flight skeleton. The armor
// faces -Z. The toe sensors and paired fangs become the dragon heads.
const wine=0x641329, red=0xb5203f, edge=0xe54d62, ruby=0x921933
const blue=0x293351, dark=0x13182a, slate=0x485276, silver=0x9ba8c5, white=0xedefff
const gold=0xffb821, green=0x29ff77, mint=0x78ff98, black=0x080d18
type Path=[number,number][]
const shell=()=>new Armor(1.32)
function mirror(a:Armor,s:number){
  return (ink:number,z:number,d:number,path:Path,rake=0)=>
    a.plate(ink,z,d,path.map(([x,y])=>[s*x,y]),.085,rake*s)
}
function bearing(a:Armor,x:number,y:number,z:number,r:number) {
  a.tube(dark,[x-r,y,z],[x+r,y,z],r,r,12)
  for(const sign of [-1,1])for(const [color,k,h] of [[slate,.84,1.12],[black,.61,1.18],[silver,.33,1.24]]){
    a.tube(color,[x+sign*r,y,z],[x+sign*r*h,y,z],r*k,r*k,10)
  }
}
function helm(){
  const a=shell()
  a.curve(0x252938,[[-3,12,11],[3,22,20],[13,24,22],[19,17,16],[20,10,10]])
  a.hull(blue,[[2,13,7,0,8],[13,17,10,0,8],[18,10,7,0,5]])
  // Recess the optics in a continuous brow above the split face plate.
  a.plate(black,-11,4,[[-10,13],[0,11],[10,13],[8,6],[0,4],[-8,6]])
  a.plate(white,-13,4,[[-6,6],[0,7],[6,6],[5,0],[2,-3],[-2,-3],[-5,0]])
  for(const s of [-1,1]){
    const p=mirror(a,s)
    p(slate,-9,4,[[4,4],[10,13],[11,1],[5,-2]],.1)
    p(silver,-14,2,[[3,5],[7,7],[5,1],[3,0]],.10)
    p(0x12ec83,-14,1.4,[[1,8.6],[8.7,11],[6.9,8.3],[2.2,7.1]])
    p(0x343747,-13.5,3,[[0,10],[8,17],[11,14],[7,11],[2,9]],.09)
    p(wine,1,11,[[8,1],[11,14],[25,26],[20,11],[14,2]],.05)
    p(red,-5,5,[[9,4],[14,14],[25,26],[17,9],[12,5]],.12)
    p(edge,-7.7,1,[[12,10],[25,26],[19,16]],.12)
    p(0x471121,-7,2,[[10,2],[12,8],[17,12],[14,4]])
    for(let j=0;j<2;j++)p(ruby,-8,1,[[10,3+j*2],[16,7+j*2],[13,4+j*2]])
    // A second, slimmer pair of swept blades crosses the temples.
    p(wine,-14,3,[[0,10],[4,15],[29,30],[11,12],[2,8]],.19)
    p(red,-16,2,[[1,11],[5,15],[29,30],[9,13]],.19)
    p(0xff7070,-17,1,[[5,15],[29,30],[16,21]],.19)
    for(let j=0;j<2;j++)a.tube(dark,[0,4-j*1.7,-15.15],[s*2.6,3.2-j*1.7,-15.15],.42)
    a.tube(silver,[s*9,8,1],[s*12.5,8,1],2.4,2.1)
    a.block(wine,s*9,7,6,5,14,8)
    a.block(ruby,s*4,12,10,2,10,4)
  }
  a.plate(red,-15,5,[[0,-5],[-2.7,0],[0,1],[2.7,0]])
  a.block(blue,0,18,-9,7.4,9,10)
  a.block(0x175744,0,19,-14.3,5,5,1)
  a.block(mint,0,19.6,-15,2.8,2.4,1)
  a.plate(ruby,-16,4,[[0,7],[-5,14],[-3,17],[3,17],[5,14]])
  a.plate(edge,-18.2,1,[[0,8],[-3,16],[0,15]])
  a.block(green,0,14,13,5,2,1)
  return a
}
function chest(){
  const a=shell()
  a.hull(wine,[[0,22,23],[10,32,27],[21,27,24],[37,49,33],[50,56,33],[56,39,25]])
  a.hull(dark,[[27,36,25],[44,64,41],[54,62,33],[61,38,25]])
  a.tube(black,[0,54,0],[0,69,0],9,6)
  a.tube(slate,[0,61,0],[0,65,0],7.9,7.2)
  for(const s of [-1,1]){
    const p=mirror(a,s)
    // Sloping charcoal breastplates with paired intake teeth and a gold lower lip.
    p(0x292939,-20,10,[[7,33],[11,55],[20,59],[31,55],[34,45],[24,33],[14,30]],.23)
    p(0x4b4b61,-25,2,[[11,54],[19,58],[29,56],[31,51],[19,53]],.23)
    p(black,-25,2,[[13,52],[25,53],[28,47],[22,40],[14,41]],.23)
    for(let j=0;j<2;j++){
      const x=14+j*6
      p(silver,-27,2.6,[[x,52],[x+4.3,52],[x+4,48],[x+2,43]],.23)
      p(0x55596d,-28.6,.9,[[x,52],[x+2,51],[x+2,43]],.23)
    }
    p(0x4b4f60,-26,2.5,[[13,41],[23,40],[32,47],[28,40],[14,34]],.23)
    p(0xee9c0b,-25,5,[[9,35],[31,43],[25,35],[11,29]],.19)
    p(0xffdc62,-28,1,[[11,35],[30,42],[24,38],[11,32]],.19)
    p(wine,-12,5,[[4,50],[16,58],[24,62],[15,62],[5,56]])
    p(red,-15,2.2,[[4,55],[21,62],[13,61],[6,58]])
    p(blue,15,7,[[5,27],[26,47],[18,23],[11,12]])
    p(ruby,19,3,[[8,22],[23,40],[18,26],[12,15]])
    a.hose(slate,[[s*20,34,-4],[s*15,21,5],[s*12,5,3]],2.2,1.7,true)
    a.tube(silver,[s*17,31,-8],[s*12,10,-10],2,1.25,8)
    for(let j=0;j<3;j++){
      const y=7+j*6
      p(j===2?red:ruby,-14-j,5,[[5,y+2],[16+j*2,y+6],[15+j*2,y-1],[7,y-4]],.17)
      p(edge,-17-j,1,[[7,y+1],[16+j*2,y+6],[11,y+2]],.17)
    }
  }
  a.hull(red,[[19,12,13,0,-12],[30,27,22,0,-16],[48,27,21,0,-15],[58,17,14,0,-10]])
  a.plate(ruby,-23,6,[[-10,34],[10,34],[8,22],[0,16],[-8,22]])
  a.plate(0x721125,-27,2,[[-8,30],[8,30],[5,23],[0,19],[-5,23]])
  a.plate(white,-26,6.4,[[-13,43],[-9,49],[9,49],[13,43],[10,32],[7,30],[-7,30],[-10,32]])
  // Faceted emerald glass over a recessed reactor, with a shaded upper eyelid.
  for(const [z,r,t,c] of [[-29,9,8.6,0x14131d],[-30,8.6,7.7,silver],[-31,7.7,7,0x042623],
      [-32,7,6.1,0x01694d],[-33,6.1,4.8,0x02a761],[-34,4.8,2.8,0x03d776],[-34.4,2.8,1.1,0x48ffb4]])
    a.tube(c,[0,40,z],[0,40,z-1.2],r,t,16)
  a.tube(white,[-2.7,42.9,-34.1],[-2.7,42.9,-35.2],1.15,.84,8)
  a.plate(blue,-16,5,[[-6,17],[6,17],[6,6],[0,2],[-6,6]])
  a.plate(gold,-19,1.7,[[-4,14],[4,14],[3,7],[0,5],[-3,7]])
  return a
}
function skirt(){
  const a=shell()
  a.hull(dark,[[-14,31,23],[-5,43,30],[4,33,26],[9,24,21]])
  a.plate(wine,-18,10,[[-10,5],[10,5],[7,-22],[0,-35],[-7,-22]])
  a.plate(red,-24,4,[[-9,3],[9,3],[5,-20],[0,-32],[-5,-20]])
  a.plate(ruby,-26.4,1,[[0,1],[8,2],[4,-20],[0,-31]])
  a.plate(blue,-27,2,[[-7,3],[7,3],[4,-4],[-4,-4]])
  a.plate(silver,-28.3,1,[[-5,2],[5,2],[3,0],[-3,0]])
  // Recessed saddle and two rails for the shield's locking pins.
  a.block(slate,0,-1,15,27,17,7)
  a.block(black,0,-1,19,18,14,4)
  for(const s of [-1,1]){
    const p=mirror(a,s)
    p(blue,-13,9,[[7,3],[20,1],[28,-27],[11,-22]],.11)
    p(0x535971,-19,3,[[8,-1],[19,0],[26,-25],[12,-20]],.14)
    p(blue,-21,2,[[10,-3],[17,-3],[23,-21],[15,-17]],.14)
    p(silver,-22,1,[[12,-4],[15,-4],[16,-10]],.14)
    p(black,-21,2,[[15,-11],[22,-15],[23,-18],[16,-14]],.14)
    a.tube(silver,[s*11,6,18],[s*11,-7,18],2.6,2.2,8)
    p(wine,15,8,[[1,2],[19,3],[27,-27],[5,-19]])
    p(red,1,17,[[16,1],[25,0],[34,-19],[30,-31],[24,-14]])
    p(edge,-7,2,[[19,-1],[24,-1],[30,-15]])
  }
  return a
}
function shoulder(){
  const a=shell()
  a.hull(dark,[[-11,18,23],[0,35,35],[11,32,32],[18,23,22]])
  for(const s of [-1,1]){
    a.plate(wine,s*13,10,[[-12,8],[7,23],[28,32],[23,10],[9,-15],[-8,-10]],.12,-s*.08)
    a.plate(red,s*18,4,[[-10,8],[7,20],[26,31],[17,9],[6,-9],[-3,-5]],.1,-s*.08)
    a.plate(edge,s*20,1.5,[[-9,9],[24,29],[7,15]],.1,-s*.08)
    a.plate(blue,s*20,2,[[5,0],[14,14],[21,19],[12,1]],.1,-s*.08)
    for(let j=0;j<3;j++)a.block(slate,j*3+10,j*3+4,s*(20-j*.24),1,4,2)
  }
  a.spike(wine,[10,10,1],[36,37,0],15,27)
  a.spike(red,[10,10,-6],[36,37,0],12,21)
  a.profile(blue,20,10,[[-12,13],[-4,23],[12,17],[16,4],[0,-5],[-10,-4]])
  a.profile(black,25,2,[[-10,9],[-4,16],[10,14],[11,3],[4,-3],[-7,-1]])
  for(let j=0;j<4;j++)a.profile(slate,26.5,2,[[-7+j*4,10],[-5+j*4,12],[-2+j*4,2],[-4+j*4,0]])
  a.plate(ruby,0,22,[[10,0],[22,14],[30,13],[20,-8],[14,-10]])
  // Step the dark rim around the crimson shoulder cap.
  a.plate(blue,-21,2,[[-8,1],[5,3],[21,22],[10,0],[4,-4],[-6,-4]])
  a.plate(silver,-22.1,.8,[[-7,0],[5,2],[17,16],[6,0]])
  a.tube(silver,[1,6,-18],[1,6,-22],3.3,2.9)
  a.tube(wine,[1,6,-22],[1,6,-22.7],2.1)
  return a
}
function arm(){
  const a=shell()
  bearing(a,0,0,0,8)
  a.curve(slate,[[-33,12,13],[-26,17,16],[-15,16,18],[-6,12,12]],.54,8)
  a.block(blue,0,-19,-8,11,13,4)
  a.tube(silver,[5,-11,4],[5,-30,5],1.6)
  return a
}
function bracer(){
  const a=shell()
  bearing(a,0,0,0,7)
  a.hull(wine,[[-32,13,13],[-25,18,18],[-7,22,20],[1,13,13]])
  a.plate(red,-9,6,[[-6,-3],[11,3],[11,-16],[2,-29],[-7,-25]])
  a.plate(edge,-12,1.3,[[9,2],[10,-16],[6,-18]])
  a.spike(blue,[8,-12,4],[19,8,10],7,8)
  a.profile(dark,10,4,[[9,-7],[-8,-8],[-7,-23],[6,-27]])
  a.profile(ruby,12,3,[[7,-9],[-7,-11],[-6,-18],[4,-23]])
  a.tube(silver,[9,-19,0],[14,-19,0],3,2.5,10)
  a.block(slate,0,-31,0,13,6,14)
  a.plate(wine,-12,1.7,[[-5,-9],[5,-12],[7,-20],[1,-28],[-6,-21]])
  a.plate(ruby,-13,1.6,[[-3,-12],[4,-14],[6,-20],[1,-26],[-3,-20]])
  a.plate(silver,-13,1,[[-4,-5],[5,-9],[2,-9],[-5,-7]])
  return a
}
// A single pivot on each cuff carries the amber armor blades. They roll
// under the wrist to form three hooked toes and an opposing rear spur.
function talons(){
  const a=shell()
  a.hull(0xae5819,[[-7,16,9],[-3,19,13],[3,13,11],[6,10,8]])
  a.hull(gold,[[-5,17,11],[-1,18,14],[3,14,10],[6,7,6]])
  for(const i of [-1,0,1]){
    const x=i*6, y=Math.abs(i)*3
    a.tube(0x754221,[x,-5,1],[x,-9+y,2],2.6,2.2,7)
    a.profile(gold,x,4.8,[[1,-4+y],[5,-6+y],[9,-12+y],[8,-20+y],[4,-25+y],
      [5,-17+y],[3,-13+y],[-2,-9+y],[-1,-5+y]])
    a.profile(0xffdf71,x,3,[[6,-7+y],[9.5,-13+y],[8.5,-20+y],[7,-15+y]])
    a.tube(0xcd7920,[x-2.6,-8+y,2],[x+2.6,-8+y,2],1.45,1.45,6)
  }
  a.profile(0xe59b26,0,5,[[-3,1],[-9,-2],[-13,-9],[-11,-16],[-8,-10],[-1,-5]])
  return a
}
function guard(){
  const a=shell()
  a.plate(blue,0,12,[[-10,6],[0,21],[11,7],[9,-32],[0,-57],[-9,-32]])
  a.plate(red,-6,6,[[-9,4],[0,20],[8,7],[6,-25],[0,-39],[-7,-23]])
  a.plate(edge,-9,1,[[0,19],[2,-23],[0,-35],[-2,-22]])
  a.plate(wine,7,5,[[-9,6],[0,18],[9,6],[7,-23],[0,-46],[-7,-23]])
  a.plate(red,10,3,[[-7,3],[0,14],[7,3],[5,-20],[0,-39],[-5,-20]])
  a.plate(slate,12,2,[[-4,-3],[4,-3],[0,-25]])
  a.block(silver,0,-42,3,9,4,9)
  a.tube(blue,[0,-40,0],[0,-51,0],7.3,5.8,8)
  for(const s of [-1,1])a.spike(slate,[s*6,-17,0],[s*14,-44,-3],7,8)
  return a
}
function fist(){
  const a=shell()
  a.block(dark,0,-5,0,12,12,14)
  for(let i=0;i<4;i++){
    a.block(slate,4,-6,4.5-3*i,6,8,2.6)
    a.block(blue,0,-10,4.5-3*i,7,4,2.6)
  }
  a.block(slate,-5,-4,-4,5,7,6)
  return a
}
const bladeLength=198
function sword(){
  const a=shell()
  a.tube(dark,[0,0,20],[0,0,-27],2.6,3.9)
  for(const z of [17,11,-10,-18])a.tube(silver,[0,0,z],[0,0,z-2],3.7,4.3)
  a.block(blue,0,0,-15,8,24,6)
  a.tube(green,[0,0,-19],[0,0,-24],6,7)
  for(const s of [-1,1]){
    a.profile(blue,s*6,5,[[-11,0],[-20,-10],[-60,-2],[-31,7],[-20,12]])
    a.profile(slate,s*8.5,2,[[-19,8],[-26,-4],[-58,-2],[-32,3]])
    a.tube(silver,[s*7,0,-19],[s*10,0,-20],3)
    a.tube(green,[s*10,0,-20],[s*11,0,-20],1.8)
  }
  return a
}
function blade(){
  const a=shell()
  // A solid tapered edge keeps its width when the wrist rolls edge-on.
  a.tube(0x0afb38,[0,0,1],[0,0,-30],6.2,11,10)
  a.tube(0x0bdf45,[0,0,-30],[0,0,-158],11,5.3,10)
  a.tube(0x57ff36,[0,0,-158],[0,0,-bladeLength],5.3,.12,10)
  for(const s of [-1,1]){
    a.profile(0x0cca3c,0,5,[[-4,s*4],[-24,s*15],[-68,s*14],[-149,s*7],[-178,0],[-26,0]])
    for(let i=0;i<12;i++){
      const z=-12-i*12.3, width=15-i*.66-(i%3)*.48
      a.spike(0x5afe28,[0,s*width*.67,z],[0,s*(width+3.4),z-18-i%3*3],5.5,12)
    }
  }
  return a
}

// A single depth-tested strip follows the real blade from guard to point.
// Its width axis stays perpendicular to the eye, even during a backhand.
function plasmaSheath(){
  const material=new ShaderMaterial({
    transparent:true,depthWrite:false,side:DoubleSide,toneMapped:false,
    vertexShader:`
      varying vec2 beam;
      void main(){
        beam=vec2(position.x*2.,uv.y);
        vec3 line=(modelViewMatrix*vec4(0.,0.,-uv.y*${bladeLength}.0,1.)).xyz;
        vec3 across=cross(modelViewMatrix[2].xyz,line);
        across*=inversesqrt(max(.000001,dot(across,across)));
        line+=across*beam.x*length(modelViewMatrix[0].xyz)*39.;
        gl_Position=projectionMatrix*vec4(line,1.);
      }`,
    fragmentShader:`
      varying vec2 beam;
      void main(){
        float t=beam.y;
        float taper=(1.-.58*t)*(1.-smoothstep(.74,1.,t));
        float r=abs(beam.x)/max(.015,taper);
        float base=smoothstep(0.,.095,t);
        float aura=exp(-5.4*r*r);
        float filament=exp(-105.*r*r);
        float flare=1.-abs(fract(t*13.7+beam.x*.47)*2.-1.);
        float rim=1.-smoothstep(.0,.11,abs(r-.41+.083*flare));
        vec3 color=vec3(.015,1.,.095)*aura*.68 + vec3(.54,1.,.35)*filament
          + vec3(.68,1.,.065)*rim*.72;
        float alpha=max(color.g,max(color.r,color.b));
        if(alpha*base<.012)discard;
        gl_FragColor=vec4(color/alpha,min(1.,alpha)*base);
      }`
  })
  material.forceSinglePass=true
  const glow=new Mesh(new PlaneGeometry(1,1),material)
  glow.name='beamGlow'
  glow.frustumCulled=false
  glow.renderOrder=2
  return glow
}
function leg(){
  const a=shell()
  a.curve(0xcbd3e4,[[-48,14,16],[-36,21,25],[-11,24,25],[0,17,20]],.52,12)
  a.plate(0xe3e8ef,-11,5,[[-9,-11],[9,-11],[7,-32],[0,-41],[-7,-32]])
  a.plate(white,-13.7,1,[[-8,-12],[0,-10],[-1,-32],[-6,-31]])
  a.plate(slate,-13.9,1,[[3,-24],[8,-20],[6,-28],[2,-32]])
  a.plate(blue,-14.5,1,[[4,-25],[7,-22],[5,-28],[3,-30]])
  a.block(silver,0,-28,11,4,24,4)
  for(const s of [-1,1]){
    a.profile(0x909cb7,10*s,6,[[-9,-12],[2,-7],[12,-9],[9,-26],[3,-38],[-6,-34]])
    a.profile(0xd2d8e5,13*s,2,[[1,-10],[9,-11],[8,-24],[3,-31],[-1,-23]])
    a.profile(silver,14*s,1,[[6,-13],[8,-16],[4,-26],[4,-22]])
    a.tube(black,[s*6,-9,11],[s*6,-36,10],2,2,8)
  }
  a.tube(dark,[0,-34,0],[0,-45,0],11,9,8)
  return a
}
function shin(){
  const a=shell()
  bearing(a,0,0,0,10)
  a.hull(wine,[[-56,16,18],[-44,24,30],[-20,27,38],[-6,19,26],[3,16,18]])
  a.curve(red,[[-44,21,22,0,3],[-34,27,34,0,4],[-18,28,34,0,5],[-4,19,18,0,2]],.6,10)
  a.plate(ruby,-16,13,[[-10,-19],[-6,5],[0,21],[6,5],[10,-19],[0,-40]])
  a.plate(edge,-23,2,[[0,20],[4,0],[0,-28],[-3,-3]])
  a.plate(blue,-17,7,[[-11,-27],[0,-38],[11,-27],[8,-44],[0,-52],[-8,-44]])
  for(const s of [-1,1]){
    a.profile(dark,s*13,3,[[-16,-8],[-7,-18],[-8,-34],[-12,-40],[-17,-24]])
    a.profile(red,s*15,3,[[-8,-12],[1,-7],[12,-15],[10,-32],[1,-41],[-6,-31]])
    a.profile(edge,s*16.7,1,[[-7,-14],[2,-9],[8,-13],[1,-12]])
    a.profile(wine,s*17,1,[[1,-20],[9,-15],[7,-30],[1,-38]])
    for(let j=0;j<3;j++)a.profile(slate,s*15,2,[[-13,-17-j*4],[-10,-20-j*4],[-10,-22-j*4],[-13,-19-j*4]])
    a.spike(wine,[s*10,-28,4],[s*17,6,13],8,11)
    a.spike(red,[s*11,-25,7],[s*13,1,18],7,9)
    a.tube(silver,[s*7,-31,7],[s*7,-55,4],1.6)
  }
  for(let j=0;j<3;j++)a.block(slate,0,-21-j*4,22-j*.35,16,2,3)
  a.plate(red,-23,2,[[-9,-18],[0,18],[-1,-36]])
  a.plate(0xf57773,-24.5,1,[[0,19],[2,-6],[0,-15]])
  a.hull(red,[[-58,26,29,0,1],[-50,23,23],[-45,17,20]])
  a.spike(slate,[0,-50,11],[0,-38,25],6,7)
  return a
}
function boot(){
  const a=shell()
  // The instep becomes the crown. Recess the gold rails between two red
  // cheek plates and keep a separate charcoal jaw below the eye slit.
  a.hull(dark,[[-18,18,50,0,-12],[-15,23,55,0,-13],[-9,24,53,0,-12],[-1,18,29]])
  a.hull(red,[[-16,20,56,0,-13],[-13,25,59,0,-13],[-10,26,58,0,-13],[-8,21,49,0,-10]])
  a.profile(blue,0,18,[[8,-10],[-40,-10],[-37,-6],[-27,-3],[-4,3],[9,0]])
  for(const s of [-1,1]){
    a.profile(wine,s*10,6,[[12,-2],[4,3],[-24,-4],[-39,-12],[-7,-13]])
    a.profile(red,s*11,5,[[13,6],[-8,1],[-23,-4],[-38,-10],[-18,-9],[8,-6]])
    a.profile(edge,s*13.6,1,[[8,3],[-19,-4],[-29,-8],[-9,-3]])
    a.profile(gold,s*4,3.8,[[-5,2],[-8,4],[-28,-1.8],[-35,-6],[-7,-2]])
    a.profile(black,s*12,3,[[-32,-10],[-11,-5],[-19,-11],[-30,-12]])
    a.tube(green,[s*13.6,-10,-31],[s*13.6,-7,-17],.65,1.75)
    a.spike(silver,[s*9,-11,-33],[s*9,-16,-31],3,3)
  }
  a.block(green,0,-9,-40,11,2,2)
  a.tube(slate,[0,-14,0],[0,-18,0],7)
  a.tube(green,[0,-18,0],[0,-18.7,0],4)
  return a
}
function sail(){
  const a=shell()
  const path:Path=[[0,-6],[3,13],[34,29],[85,19],[99,5],[87,6],[110,-18],[102,-18],[135,-67],[92,-49],[70,-30],[64,-35],[39,-20],[24,-22]]
  a.plate(dark,0,11,path)
  for(const s of [-1,1]){
    a.plate(red,s*6,3,[[2,0],[8,12],[36,27],[81,18],[94,6],[76,10],[93,-8],[75,-20],[46,-10],[24,-14]])
    a.plate(ruby,s*5,4,[[60,3],[85,-1],[102,-17],[94,-17],[130,-62],[98,-47],[65,-19]])
    // Overlapping leading-edge plates come to a swept crest above
    // the root. Dark, stepped spars separate the three flight panels.
    a.plate(wine,s*5,5,[[5,8],[18,32],[53,46],[39,27],[65,19],[33,11]])
    a.plate(red,s*8,2,[[8,11],[20,31],[53,46],[34,25],[50,21],[29,14]])
    a.plate(edge,s*9.3,1,[[12,17],[20,31],[53,46],[23,29]])
    a.plate(blue,s*9,2,[[36,3],[65,9],[74,-3],[96,-11],[106,-25],[89,-16],[69,-10],[62,2]])
    a.plate(slate,s*10.2,1,[[40,3],[65,9],[74,-3],[96,-11],[72,-5],[63,6]])
    a.plate(blue,s*8,2,[[67,-10],[80,-22],[94,-24],[121,-55],[91,-30],[76,-28]])
    a.plate(slate,s*9.4,1,[[70,-14],[80,-22],[94,-24],[103,-35],[92,-26],[79,-25]])
    a.plate(edge,s*7.8,1,[[7,12],[35,27],[79,19],[36,23]])
    a.plate(blue,s*7,3,[[86,-8],[105,-24],[132,-65],[118,-53]])
    a.plate(slate,s*8.7,1,[[96,-22],[117,-44],[101,-31]])
    a.plate(blue,s*8,2,[[27,-11],[40,9],[51,11],[38,-14]])
    for(let i=0;i<6;i++)a.plate(slate,s*9,1,[[31+2*i,-9],[38+2*i,8],[40+2*i,8],[33+2*i,-9]])
    a.plate(dark,s*7.6,2,[[51,17],[60,16],[68,9],[55,10]])
    a.plate(0x3c1424,s*8,1.7,[[34,24],[54,21],[62,13],[55,13],[47,19],[37,19]])
    a.plate(0xd33e51,s*8,1,[[50,5],[66,0],[86,3],[67,3]])
    a.plate(wine,s*8,2,[[84,1],[98,-16],[91,-15],[83,-8],[76,-9],[62,-5]])
    a.plate(blue,s*8,1.8,[[69,-17],[95,-24],[114,-51],[103,-43]])
    a.plate(red,s*9.1,1,[[79,-23],[94,-27],[106,-43]])
    a.plate(0xf96969,s*8.2,1,[[74,18],[88,16],[95,8]])
    for(let j=0;j<3;j++)a.plate(slate,s*9,1.6,[[16+j*4,9],[18+j*4,10],[21+j*4,17],[19+j*4,16]])
    a.block(silver,71,13,s*8,6,1,1.3)
    a.block(silver,62,-10,s*8,9,1.5,1.5)
  }
  bearing(a,5,3,0,7)
  a.tube(blue,[6,2,-10],[6,2,10],8,8,10)
  a.tube(silver,[6,2,-11],[6,2,11],5.1,5.1,10)
  a.tube(ruby,[6,2,-12],[6,2,12],3.9,3.9,10)
  return a
}
function vane(){
  const a=shell()
  a.plate(dark,0,8,[[-4,4],[17,15],[46,7],[74,-37],[62,-31],[91,-78],[58,-55],[21,-26]])
  a.plate(blue,0,5,[[18,-19],[32,-21],[48,-50],[43,-48],[60,-85],[34,-62],[23,-42]])
  for(const s of [-1,1]){
    a.plate(wine,s*4,3,[[0,2],[18,13],[40,6],[70,-33],[52,-20],[86,-74],[56,-51],[27,-26]])
    a.plate(red,s*6,2,[[4,1],[26,8],[47,-8],[78,-66],[49,-39]])
    a.plate(slate,s*7,1.5,[[13,-8],[25,-6],[41,-26],[28,-21]])
    a.plate(edge,s*7,1,[[25,8],[47,-8],[62,-37],[45,-12]])
    a.plate(ruby,s*3.1,2,[[21,-27],[39,-40],[55,-79],[38,-62],[31,-47]])
    a.plate(red,s*4.3,1,[[24,-33],[36,-46],[46,-63],[37,-56]])
    a.plate(silver,s*7.2,1,[[56,-36],[68,-51],[60,-43]])
  }
  return a
}
function link(){
  const a=shell()
  a.tube(blue,[0,1,0],[0,-10,0],5.1,2.9,8)
  a.spike(0x596683,[0,-3,0],[0,6,8],11,6)
  a.spike(blue,[0,-2,1],[0,5,9],8,5)
  a.tube(red,[-5.4,0,0],[5.4,0,0],1.8,1.8,7)
  return a
}

// Width, depth and optional height at each pivot. Keep the joints, sole
// plane and cable routing independent of the thickness of each shell.
const epyonFit = {
  waist:[.77,.80,.85], chest:[.84,.81,1.08], pack:[.85,.85],
  shoulder:[.84,.73,.77], arm:[.80,.83], elbow:[.78,.79], hand:[.88,.89],
  thigh:[.77,.78], knee:[.74,.75], boot:[.77,1], head:[.90,.93,.96],
  talons:[.87,.87], shield:[.88,.84,.94],
} as const

export function buildEpyon(map:Texture|null){
  const model=packMech(epyonFrame(),new MeshStandardMaterial({map,vertexColors:true,metalness:.31,roughness:.42}),epyonFit)
  model.getObjectByName('edge')!.add(plasmaSheath())
  return model
}
function epyonFrame(){
  const frame=new Group()
  frame.name='mech'
  const torso=chest().mount(frame,'chest',0,14)
  const pelvis=skirt().mount(frame,'waist',0,14)
  // Keep the links on the waist skeleton throughout. The pose solver
  // follows the left cuff until the shield docks on the pelvic rail.
  const shield=guard().mount(pelvis,'shield',0,-3,20)
  shield.scale.x=-1
  for(let i=0;i<16;i++)link().mount(shield,'lash',0,-45-i*9,0)
  // Flexible sword power lead. All sections share the same atlas island
  // and the suit's single opaque draw.
  for(let i=0;i<10;i++){
    const cable=shell()
    cable.tube(0x172033,[0,0,0],[0,-10.35,0],1.66,1.66,6)
    cable.mount(torso,'lead',0,0)
  }
  helm().mount(torso,'head',0,71)
  const pod=shell(),jets=shell()
  pod.hull(blue,[[-22,28,23],[-6,39,28],[14,33,23],[21,17,16]])
  pod.plate(wine,14,5,[[-12,14],[0,22],[12,14],[7,-16],[0,-24],[-7,-16]])
  pod.plate(red,17,3,[[-9,0],[0,12],[9,0],[6,-12],[0,-18],[-6,-12]])
  for(const s of [-1,1]){
    pod.block(dark,s*13,2,13,8,21,9)
    for(let j=0;j<4;j++)pod.block(slate,s*13,10-j*4,18,7,1.6,2)
    pod.tube(silver,[s*7,-10,10],[s*7,16,12],1.2,1.55,8)
  }
  const pack=pod.mount(torso,'pack',0,42,22)
  for(const s of [-1,1]){
    jets.tube(slate,[s*6.6,5,0],[s*6.6,-8,0],4,6,10)
    jets.tube(dark,[s*6.6,-7.8,0],[s*6.6,-8.5,0],5)
    jets.tube(green,[s*6.6,-8.5,0],[s*6.6,-9,0],3.6)
    const mirror=(parent:Object3D,name:string)=>{
      const joint=new Group()
      joint.scale.x=s;joint.name=name+s;parent.add(joint)
      return joint
    }
    const side=mirror(torso,'side')
    shoulder().mount(side,'shoulder',29,51)
    const upper=arm().mount(side,'arm',29,50)
    const elbow=bracer().mount(upper,'elbow',0,-32)
    const hand=fist().mount(elbow,'hand',0,-32)
    talons().mount(elbow,'talons',12,-16,0)
    if(s===1){
      const grip=sword().mount(hand,'saber',0,-6,0)
      blade().mount(grip,'edge',0,0,-25)
    }else{
      const socket=new Group()
      socket.name='whipSocket'
      socket.position.set(13,-12,0)
      socket.rotation.set(-.14,.18,0)
      elbow.add(socket)
    }
    const hip=mirror(frame,'hip')
    const thigh=leg().mount(hip,'thigh',11,13)
    const knee=shin().mount(thigh,'knee',0,-48)
    boot().mount(knee,'boot',0,-55)
    const hinge=mirror(pack,'hinge')
    hinge.position.set(s*19,0,10)
    const wing=sail().mount(hinge,'sail',0,2,0)
    vane().mount(wing,'vane',21,-11,8)
  }
  jets.mount(pack,'engines',0,-13,15)
  return frame
}
