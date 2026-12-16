import { packMech } from './mechBody'
import { DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, type Texture, type Object3D } from 'three'
import { Armor } from './mechArmor'

// Suit coordinates are in the same frame as the flight skeleton. The armor
// faces -Z. The toe sensors and paired fangs become the dragon heads.
const wine=0x75102c, red=0xb31a39, edge=0xe74250, ruby=0x95152d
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
  a.curve(dark,[[-2,12,12],[4,21,20],[12,22,21],[17,16,14],[19,6,7]])
  a.hull(blue,[[0,10,8,0,8],[13,16,10,0,8],[18,10,7,0,5]])
  a.plate(white,-11,4,[[-7,6],[-6,1],[0,-3],[6,1],[7,6],[0,8]])
  a.plate(red,-14,4,[[-3,1],[0,2],[3,1],[1,-5],[-1,-5]])
  for(const s of [-1,1]){
    const p=mirror(a,s)
    p(wine,0,10,[[8,1],[15,5],[24,22],[11,14]],.12)
    p(red,-5,5,[[10,1],[17,8],[21,19],[12,13]],.16)
    p(slate,-8,3,[[7,7],[13,9],[11,0],[6,-2]])
    p(black,-11,3,[[0,10],[10,12],[7,6],[2,5]])
    p(green,-13,1.8,[[1,8],[8,10],[6,7],[2,6.5]])
    p(ruby,-14,4,[[0,9],[6,12],[26,27],[10,10],[2,8]],.17)
    p(edge,-16,1,[[4,12],[26,27],[10,14]],.16)
    for(let j=0;j<2;j++)a.tube(black,[0,4-j*1.6,-13.1],[s*2.7,3.6-j*1.6,-13.1],.41)
    a.block(wine,s*9,6,5,5,13,9)
    a.tube(silver,[s*10,8,0],[s*12,8,0],2.1)
  }
  a.plate(red,-15,4,[[0,7],[-4,13],[-2,18],[2,18],[4,13]])
  a.block(slate,0,18,-9,6,6,9);a.block(green,0,18,-14,3.3,3,1)
  a.block(green,0,14,12,4,1,1)
  return a
}
function chest(){
  const a=shell()
  a.hull(wine,[[1,22,23],[8,32,27],[18,29,23],[38,47,34],[51,57,32],[58,40,24]])
  a.hull(dark,[[28,36,31],[45,60,40],[54,61,31],[61,38,24]])
  a.tube(slate,[0,55,0],[0,70,0],7,6)
  for(const s of [-1,1]){
    const p=mirror(a,s)
    p(blue,-18,10,[[8,33],[10,55],[26,57],[33,48],[22,34]],.14)
    p(slate,-23,1.6,[[10,53],[24,56],[30,51],[14,50]],.14)
    for(let i=0;i<2;i++)p(silver,-24,1.8,[[14+i*5,52],[18+i*5,52],[17+i*5,45]],.14)
    p(gold,-22,4,[[11,33],[26,40],[22,33],[12,30]],.13)
    p(red,-13,6,[[6,6],[15,11],[20,28],[7,27]],.06)
    p(ruby,15,4,[[5,27],[26,47],[17,25],[11,11]])
    a.hose(slate,[[s*20,34,-4],[s*15,21,5],[s*12,5,3]],2,1.7,true)
  }
  a.hull(red,[[17,12,14,0,-12],[31,26,23,0,-15],[49,25,20,0,-14],[58,15,14,0,-11]])
  a.plate(white,-26,6,[[-12,44],[-9,48],[9,48],[12,44],[9,32],[-9,32]])
  for(const [z,r,c] of [[-30,8,dark],[-31,6.8,silver],[-32,5.7,0x095448],[-33,4,green],[-33.6,2,mint]])
    a.tube(c,[0,40,-27],[0,40,z],r,r*.93,12)
  for(let i=0;i<3;i++)a.block(i===2?gold:blue,0,10+4*i,-14,11,3,5)
  return a
}
function skirt(){
  const a=shell()
  a.hull(dark,[[-14,31,23],[-5,43,30],[4,33,26],[9,24,21]])
  a.plate(red,-19,12,[[-8,4],[8,4],[5,-20],[0,-33],[-5,-20]])
  for(const s of [-1,1]){
    const p=mirror(a,s)
    p(blue,-13,9,[[7,3],[20,1],[28,-27],[11,-22]],.11)
    p(slate,-18,2,[[10,-2],[18,-2],[23,-19],[14,-14]],.11)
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
  a.spike(red,[10,10,0],[30,36,0],11,17)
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
  for(let i=0;i<3;i++)a.spike(gold,[8,-19,6-i*5],[12,-36,3-i*5],5,4)
  a.block(slate,0,-31,0,13,6,14)
  return a
}
function guard(){
  const a=shell()
  a.plate(blue,0,12,[[-10,6],[0,21],[11,7],[9,-32],[0,-57],[-9,-32]])
  a.plate(red,-6,6,[[-9,4],[0,20],[8,7],[6,-25],[0,-39],[-7,-23]])
  a.plate(edge,-9,1,[[0,19],[2,-23],[0,-35],[-2,-22]])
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
  a.curve(slate,[[-48,14,16],[-36,21,25],[-11,24,25],[0,17,20]],.52,12)
  a.plate(blue,-11,5,[[-9,-11],[9,-11],[7,-32],[0,-41],[-7,-32]])
  a.block(silver,0,-28,11,4,24,4)
  a.tube(dark,[0,-29,0],[0,-41,0],13,11,8)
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
    a.spike(wine,[s*10,-28,4],[s*17,6,13],8,11)
    a.spike(red,[s*11,-25,7],[s*13,1,18],7,9)
    a.tube(silver,[s*7,-31,7],[s*7,-55,4],1.6)
    for(let j=0;j<3;j++)a.block(slate,0,-21-j*4,22-j*.35,16,2,3)
  }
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
    a.plate(edge,s*7.8,1,[[7,12],[35,27],[79,19],[36,23]])
    a.plate(blue,s*7,3,[[86,-8],[105,-24],[132,-65],[118,-53]])
    a.plate(slate,s*8.7,1,[[96,-22],[117,-44],[101,-31]])
    a.plate(blue,s*8,2,[[27,-11],[40,9],[51,11],[38,-14]])
    for(let i=0;i<6;i++)a.plate(slate,s*9,1,[[31+2*i,-9],[38+2*i,8],[40+2*i,8],[33+2*i,-9]])
    a.plate(dark,s*7.6,2,[[51,17],[60,16],[68,9],[55,10]])
    a.block(silver,71,13,s*8,6,1,1.3)
    a.block(silver,62,-10,s*8,9,1.5,1.5)
  }
  bearing(a,5,3,0,7)
  return a
}
function vane(){
  const a=shell()
  a.plate(dark,0,8,[[-4,4],[17,15],[46,7],[74,-37],[62,-31],[91,-78],[58,-55],[21,-26]])
  for(const s of [-1,1]){
    a.plate(wine,s*4,3,[[0,2],[18,13],[40,6],[70,-33],[52,-20],[86,-74],[56,-51],[27,-26]])
    a.plate(red,s*6,2,[[4,1],[26,8],[47,-8],[78,-66],[49,-39]])
    a.plate(slate,s*7,1.5,[[13,-8],[25,-6],[41,-26],[28,-21]])
    a.plate(edge,s*7,1,[[25,8],[47,-8],[62,-37],[45,-12]])
  }
  return a
}
function link(){
  const a=shell()
  a.tube(blue,[0,1,0],[0,-10,0],4.8,2.2,7)
  a.spike(slate,[0,0,0],[0,8,7],10,7)
  a.tube(red,[-4,0,0],[4,0,0],1.7,1.7,7)
  return a
}

export function buildEpyon(map:Texture|null){
  const model=packMech(epyonFrame(),new MeshStandardMaterial({map,vertexColors:true,metalness:.31,roughness:.42}))
  model.getObjectByName('edge')!.add(plasmaSheath())
  return model
}
function epyonFrame(){
  const frame=new Group()
  frame.name='mech'
  const torso=chest().mount(frame,'chest',0,14)
  skirt().mount(frame,'waist',0,14)
  // Flexible sword power lead. All sections share the same atlas island
  // and the suit's single opaque draw.
  for(let i=0;i<10;i++){
    const cable=shell()
    cable.tube(0x172033,[0,0,0],[0,-10.35,0],1.66,1.66,6)
    cable.mount(torso,'lead',0,0)
  }
  helm().mount(torso,'head',0,66)
  const pod=shell(),jets=shell()
  pod.hull(blue,[[-22,28,23],[-6,39,28],[14,33,23],[21,17,16]])
  pod.plate(wine,14,5,[[-12,14],[0,22],[12,14],[7,-16],[0,-24],[-7,-16]])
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
    shoulder().mount(side,'shoulder',31,46)
    const upper=arm().mount(side,'arm',32,45)
    const elbow=bracer().mount(upper,'elbow',0,-32)
    const hand=fist().mount(elbow,'hand',0,-32)
    if(s===1){
      const grip=sword().mount(hand,'saber',0,-6,0)
      blade().mount(grip,'edge',0,0,-25)
    }else{
      const shield=guard().mount(elbow,'shield',13,-12,0)
      // Sibling pivots let every link follow the same continuous curve.
      for(let i=0;i<16;i++)link().mount(shield,'lash',0,-45-i*9,0)
    }
    const hip=mirror(frame,'hip')
    const thigh=leg().mount(hip,'thigh',15,13)
    const knee=shin().mount(thigh,'knee',0,-48)
    boot().mount(knee,'boot',0,-55)
    const hinge=mirror(pack,'hinge')
    hinge.position.set(s*16,-1,10)
    const wing=sail().mount(hinge,'sail',0,2,0)
    vane().mount(wing,'vane',21,-11,8)
  }
  jets.mount(pack,'engines',0,-13,15)
  return frame
}
