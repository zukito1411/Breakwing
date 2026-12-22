import { guard as guardPlate, cockpit, turbine, foil, cuirass, finishFrame } from './fleetFoundry'
import { bladeLength } from './epyonMotion'
import { packMech } from './mechBody'
import { DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, type Texture, type Object3D } from 'three'
import { tallFrame } from './mechStance'
import { Armor } from './mechArmor'

// Suit coordinates are in the same frame as the flight skeleton. The armor
// faces -Z. The toe sensors and paired fangs become the dragon heads.
const wine=0x64172a, red=0xb52a43, edge=0xe45667, ruby=0x952039
const blue=0x28344b, dark=0x13182a, slate=0x515e76, silver=0x9ba8c5
const gold=0xffb821, green=0x29ff77, black=0x080d18
type Path=[number,number][]
const shell=()=>new Armor(1.24)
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
const obsidian=0x171926, iron=0x292c36, ash=0x434755

function skirt(){
  const a=shell()
  a.hull(dark,[[-23,22,20],[-14,41,28],[-4,43,29],[3,32,24]])
  // The spine projects below the two tassets. Step each segment forward
  // along the same rake, leaving a narrow shadow at each joint.
  a.hull(wine,[[-46,1.8,3,0,-27],[-33,8,7,0,-24],[-12,14,9,0,-19],[2,14,9,0,-16]])
  for(const [top,low,w,h] of [[2,-6,7.2,7.6],[-6.5,-16,7.6,6.4],[-16.5,-28,6.4,5],[-28.5,-40,5,3],[-40.5,-46,3,.51]]){
    a.foldedPanel([[top,-w,w,-19.1+top*.19,-19.1+top*.19,-5.2],[low,-h,h,-19.1+low*.19,-19.1+low*.19,-4.5]],
      [[0,.29,wine],[.11,.82,0xbe3246],[.52,1,ruby],[.89,.82,wine],[1,.29,wine]],wine)
  }
  a.plate(wine,-24.58,.9,[[-1.74,.34],[1.74,.34],[1.34,-4.3],[-1.34,-4.3]],.13,0,.19)
  a.block(red,0,-2,-25.47,1.64,3.45,.57)
  for(const s of [-1,1]){
    const p=mirror(a,s)
    // Thin charcoal aprons fold away from a raised diagonal rib.
    const panel=(ink:number,z:number,d:number,path:Path)=>a.plate(ink,z,d,path.map(([x,y])=>[x*s,y]),.085,s*.24,.18)
    panel(black,-19.5,6.7,[[6,3],[20,3],[25,-3],[29,-23],[22,-29],[20,-29],[8,-41],[6,-27]])
    panel(0x293246,-22.54,3.4,[[7,2],[19.3,2],[24.2,-3],[28.4,-22.6],[21.5,-27.8],[19.2,-27.7],[8.16,-38],[6.5,-27]])
    panel(ash,-24.29,.82,[[7,2],[18.81,2],[21.7,-2],[19.44,-9],[13.5,-14.63],[7.14,-16.2]])
    panel(obsidian,-24.57,.91,[[7.14,-16.21],[13.6,-14.63],[19.4,-9],[21.6,-2],[22.8,-3],[20.4,-10.48],[14,-16.5],[7.2,-18]])
    panel(iron,-24.52,1.42,[[8,-19.3],[13.7,-17.3],[19.6,-12],[26,-17],[27.24,-22],[20.46,-26],[18.67,-25.9],[8,-34]])
    panel(slate,-24.87,.66,[[6.9,2],[19.38,2],[20.24,.6],[7.1,.6]])
    panel(black,-25.29,.71,[[9,-32.5],[17.68,-25.5],[18.45,-26],[9.1,-35.7]])
    for(let i=0;i<4;i++){
      const x=9.72+i*2.11, y=-32.31+i*1.67
      panel(ash,-25.78,.52,[[x,y],[x+1.36,y+1.12],[x+1.43,y-1],[x+.11,y-2.2]])
    }
    a.mark(0xe0e4eb,4,s*13,-2.28,-24.86+.24*13-.18*2.28,6.53,1.92,s*.24,.18)
    panel(silver,-25,.55,[[21,-8],[23,-7.45],[24.4,-13],[22.42,-14.7]])
    // Outboard pods hang off the belt, with open louvres at the hem.
    a.hull(wine,[[-31,5,15,s*33,1],[-20,10,22,s*30,0],[-6,11,23,s*24,0],[2,6,16,s*21,0]])
    p(ruby,-11,5,[[19,2],[24,2],[32,-10],[36,-22],[34,-31],[30,-28],[26,-13],[21,-7]])
    p(red,-13.61,1.46,[[22,-1],[24,-1],[30,-10],[35,-21],[32,-23],[26,-11],[21,-7]])
    const side=(ink:number,x:number,d:number,path:Path)=>a.profile(ink,s*x,d,path,0,-s*.36)
    side(ruby,26.08,3.51,[[-11,-6],[-7,1],[8,1],[12,-9],[12,-27],[-9,-30]])
    side(red,27.93,1.84,[[-11,-8],[-8,-2],[5,-1],[10,-9],[11,-20],[-10,-22]])
    side(wine,28.91,.73,[[-7,-6],[1,-5],[2,-8],[-6,-10]])
    side(black,28.61,.81,[[-8,-23],[10,-21.2],[10,-26.6],[-8,-28.6]])
    for(let i=0;i<4;i++)side(iron,29.19,.84,[[i*4-6,-23],[i*4-5,-23],[i*4-4,-27],[i*4-5,-27]])
    a.tube(iron,[s*10,5,13],[s*10,-6,15],2.4,2.1,8)
  }
  // Overlapping, pointed tail plates on the back of the pelvis.
  a.hull(black,[[-42,4,4,0,24],[-27,33,7,0,21],[-9,39,10,0,16],[2,29,8,0,13]])
  for(const [y,w,h,z] of [[-9,20,34,18],[-4,19,25,19],[2,15,15,19.6]]){
    a.foldedPanel([[y,-w,w,z-4,z-4,6.5],[y-h*.56,-w*.85,w*.85,z,z,6.7],
      [y-h,-.39,.39,z+6,z+6,3]],[[0,.15,black],[.065,.36,iron],[.48,1,ash],[.51,1,0x353948],[.94,.35,black],[1,.15,black]],black)
  }
  return a
}
function arm(){
  const a=shell()
  bearing(a,0,0,0,8)
  a.hull(black,[[-32,11,11],[-24,12,14],[-16,16,16],[-6,16,18]])
  a.curve(iron,[[-19,15,16],[-16,18,18],[-8,19,20],[-5,15,17]],.45,12)
  a.plate(0x404553,-8.5,3.9,[[-6,-6],[6,-6],[7,-15],[4,-20],[-4,-20],[-7,-15]])
  a.block(black,0,-13,-10.47,4.67,4.7,.93)
  a.block(slate,0,-13,-11.03,3.27,3.54,.49)
  for(const s of [-1,1]){
    a.tube(0x898b99,[s*4,-17,-4.9],[s*4,-31,-4.9],1.98,1.53,8)
    a.tube(slate,[s*4,-18,5],[s*4,-31,5],1.6,1.5,8)
    a.profile(ash,s*7,1.7,[[-6,-20],[5,-20],[6,-26],[2,-30],[-4,-27]])
  }
  a.block(ash,0,-23.4,-6,4,8,2.8)
  a.block(dark,0,-26,-7,10,1.4,1.6)
  return a
}
function bracer(){
  const a=shell()
  bearing(a,0,0,0,7)
  // Splayed elbow cup, then two rounded bands tightening into the wrist.
  a.curve(wine,[[-33,13,16],[-28,19,18],[-16,21,21],[-4,17,18]],.6,12)
  a.curve(0xab283d,[[-32,17,18],[-30,21,21],[-23,20,21],[-22,19,20]],.61,12)
  a.curve(ruby,[[-21,19,20],[-20,21,21],[-15,21,21],[-12,20,20]],.61,12)
  a.curve(red,[[-15,18,19],[-12,22,22],[-7,23,22],[-3,20,19]],.57,12)
  a.plate(dark,-10.15,2.7,[[-6,-7],[6,-7],[6,-16],[4,-25],[-5,-25]])
  a.profile(wine,8.91,6,[[-10,-13],[-6,-6],[4,7],[9,4],[10,-8],[6,-18]])
  a.profile(red,10.41,4,[[-9,-12],[3,7],[7,5],[9,-8],[5,-15]])
  a.profile(edge,12.49,.55,[[-8,-11],[3,7],[5,6],[-4,-8]])
  a.profile(iron,12.5,1,[[2,-8],[8,-7],[6,-12],[3,-14]])
  a.tube(silver,[9,-17,0],[11.1,-17,0],2.75,2.31,10)
  a.tube(dark,[0,-31,0],[0,-36,0],6,5.6,10)
  a.tube(ash,[0,-33,0],[0,-34,0],6.6,6.6,10)
  return a
}
// The two gold hooks sit side by side on the front of the cuff. The same
// pivot swings down to expose the opposing spur in flight.
function talons(){
  const a=shell()
  a.tube(dark,[-9,0,0],[9,0,0],3,3,8)
  for(const x of [-4.53,4.53]){
    a.profile(0xbc620c,x,6.64,[[-4,2],[0,6],[5,4],[9,-3],[8,-10],[2,-21],[-2,-25],[1,-10],[-4,-6]])
    a.hull(0xffc227,[[-25,.55,1.41,x,-1.56],[-21,3.34,4,x,1.42],[-11,6.61,6.18,x,4.68],
      [-6,7.43,7.43,x,5.72],[1,7.13,8.14,x,2.97],[5,6.2,5,x,1]],.32)
    a.profile(0xffe274,x,2.65,[[6.76,.92],[9.54,-5.85],[8,-11],[2.35,-21.5],[6.81,-10.26],[8.1,-6]])
    a.tube(0x985018,[x-3.82,-6,3],[x+3.82,-6,3],1.75,1.75,8)
    a.tube(gold,[x-4.1,-6,3],[x+4.1,-6,3],1.1,1.1,8)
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
  a.hull(iron,[[-11,9,11],[-8,12,14],[-2,13,14],[1,9,11]])
  a.profile(ash,6.43,3,[[-7,-4],[-4,-1],[5,-1],[7,-5],[3,-8],[-5,-8]])
  a.profile(0x737784,7.84,1.43,[[-6,-5],[-3,-2],[4,-2],[6,-5],[2,-7],[-5,-7]])
  for(let i=0;i<4;i++){
    const z=5.32-3.56*i,drop=i===0?.9:0
    a.block(0x636978,5.11,-9+drop,z,5.66,5.52,3.06)
    a.block(iron,2,-10+drop,z,3.02,4.7,2.9)
    a.block(0x515667,.08,-11.23+drop,z,6.41,4.48,3.14)
    a.block(ash,-3.72,-9.55+drop,z,3.01,4.11,2.86)
  }
  a.block(0x666c7b,-5.6,-4.71,-5.57,5,6.1,5.1)
  a.block(ash,-6,-8.94,-3.64,4.2,4.5,5.62)
  return a
}
function sword(){
  const a=shell()
  a.tube(dark,[0,0,20],[0,0,-27],2.6,3.9)
  for(const z of [17,11,-10,-18])a.tube(silver,[0,0,z],[0,0,z-2],3.7,4.3)
  a.tube(gold,[0,0,-16],[0,0,-21],5.2,7.8,8)
  a.tube(black,[0,0,-21],[0,0,-25],7.46,6.6,8)
  a.tube(0xff1427,[0,0,-24],[0,0,-27],5.6,5.7,12)
  // Swept guards frame a transverse bearing. The cable still terminates
  // at the pommel, on the other side of the fist from the emitter.
  for(const s of [-1,1]){
    a.profile(dark,s*6.3,4.6,[[-10,0],[-16,-9],[-28,-10],[-46,-5],[-30,2],[-22,10],[-17,9]])
    a.profile(red,s*8.53,1.6,[[-15,-3],[-23,-8],[-44,-5],[-31,-2],[-24,6],[-17,8]])
    a.profile(gold,s*9.41,.6,[[-18,7],[-22,7],[-31,-2],[-42,-4],[-28,-4]])
    for(const [x,r,c] of [[9.6,5.1,black],[10,4.3,gold],[10.3,3.3,wine],[10.61,2.2,0xff2630]])
      a.tube(c,[s*(x-1),0,-20],[s*x,0,-20],r,r,10)
    a.profile(wine,0,5.3,[[-12,s*2],[-17,s*11],[-10,s*23],[-22,s*16],[-29,s*4]])
    a.profile(gold,0,5.7,[[-11,s*22],[-20,s*15],[-27,s*7],[-22,s*14]])
  }
  return a
}
function blade(){
  const a=shell()
  // Faceted plasma with a raised hot spine. Both cutting bevels taper
  // to the very same tip used by the projected trail and Excalibur.
  a.tube(0xfd0b1b,[0,0,1],[0,0,-26],5.31,6.2,8)
  a.tube(0xff1821,[0,0,-26],[0,0,-bladeLength],6.2,.08,8)
  for(const s of [-1,1]){
    a.profile(0xe60414,0,3.9,[[-1,s*3],[-21,s*15],[-40,s*12.7],[-34,s*17],
      [-71,s*13.1],[-153,s*6],[-bladeLength,0],[-15,0]])
    a.profile(0xff3425,0,4.2,[[-8,s*5],[-27,s*11],[-97,s*9],[-161,s*4],[-bladeLength,0],[-43,s*4.1]])
    a.profile(0xff8972,s*2.32,.74,[[-4,0],[-21,6.4],[-81,4.5],[-179,0],[-81,-4.5],[-21,-6.4]])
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
      varying float charge;
      void main(){
        beam=vec2(position.x*2.,uv.y);
        vec3 line=(modelViewMatrix*vec4(0.,0.,-uv.y*${bladeLength}.0,1.)).xyz;
        vec3 across=cross(modelViewMatrix[2].xyz,line);
        across*=inversesqrt(max(.000001,dot(across,across)));
        float width=length(modelViewMatrix[0].xyz);
        // Only the extended blade stretches length faster than width.
        // Keep the filament just ahead of the spine in either pose.
        charge=smoothstep(1.03,1.46,length(modelViewMatrix[2].xyz)/max(width,.00001));
        line-=normalize(line)*width*(6.45+charge*.7)*(1.-beam.y*.83);
        line+=across*beam.x*width*39.;
        gl_Position=projectionMatrix*vec4(line,1.);
      }`,
    fragmentShader:`
      varying vec2 beam;
      varying float charge;
      void main(){
        float t=beam.y;
        float taper=(1.-.58*t)*(1.-smoothstep(.74,1.,t));
        float r=abs(beam.x)/max(.015,taper);
        float base=smoothstep(0.,.095,t);
        float aura=exp(-5.4*r*r);
        float filament=exp(-105.*r*r);
        float flare=1.-abs(fract(t*4.7+beam.x*.47)*2.-1.);
        float rim=1.-smoothstep(.0,.11,abs(r-.41+.083*flare));
        vec3 color=vec3(1.,.007,.029)*aura*.72 + vec3(1.,.62,.48)*filament
          + vec3(1.,.073,.014)*rim*.65;
        color+=charge*(vec3(1.,.86,.74)*filament+vec3(.98,.12,.053)*exp(-22.*r*r));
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
  a.hull(iron,[[-58,15,16],[-43,15,16],[-8,14,15],[0,14,16]])
  // A narrow grey thigh with a continuous outer radius. Its bottom edge
  // steps up at the back to leave room for the folding knee.
  a.curve(0x747786,[[-50,16,17,0,-1],[-48,18.5,19],[-46,20,21],[-36,23.6,24,0,1],
    [-21,24.48,24.67,0,.63],[-12,22,22],[-4,18,18]],.72)
  a.fairing(0x838593,[[-50,5,0,-9.31,2],[-47,12,0,-10.67,3.3],[-39,17,0,-12.04,4.6],
    [-26,17,0,-12.24,4.63],[-10,13,0,-11.27,3.91]])
  a.curve(iron,[[-59,14,14],[-54,17,18],[-50,17,17],[-49,15,15]],.51,12)
  for(const s of [-1,1]){
    a.profile(ash,s*10.46,2.7,[[-6,-17],[6,-19],[7,-34],[1,-43],[-4,-46],[-2,-37]])
    a.profile(0x818492,s*11.34,1.78,[[-5,-17],[5,-19],[6,-33],[1,-41],[-3,-43],[-1,-37]])
    a.profile(iron,s*12.15,.58,[[.5,-24],[2,-24],[1.8,-31],[-.5,-35]])
    const p=mirror(a,s)
    p(ash,-12.33,.69,[[6,-40],[10.5,-33],[9,-39],[5,-44]],.26)
    p(0xbcc0c9,-12.74,.57,[[5.1,-43.7],[10,-36],[9,-39.5],[5.1,-45]],.26)
    a.tube(ash,[s*4.36,-34,9.63],[s*4.36,-46.2,9.18],1.7,1.5,8)
    a.tube(silver,[s*4.36,-46.2,9.18],[s*4,-54.7,7.17],1.1,1,8)
  }
  a.plate(iron,12.3,4.4,[[-7,-25],[7,-25],[7,-35],[0,-43],[-7,-35]])
  a.plate(0x737784,14.65,1.28,[[-6,-25.7],[6,-25.7],[6,-34.65],[0,-41.46],[-6,-34.65]])
  a.block(ash,0,-32,15.41,4.5,6.4,.82)
  a.block(iron,0,-48,9,4.5,10.3,4)
  return a
}

function shin(){
  const a=shell()
  bearing(a,0,0,0,8.6)
  a.curve(iron,[[-70,15,16],[-44,18,19],[-31,21,24],[-11,19,20],[-2,16,17]],.62,12)
  a.curve(0x952238,[[-56,16,18,0,1],[-45,19,23,0,3],[-36,22,26,0,4.5],
    [-25,26,30,0,4.6],[-17,27.1,29.43,0,4.3],[-8,22,22,0,3],[-3,17,18,0,1]],.78)
  // The upper and lower cups have independent swept rims. Keep a dark
  // throat open at the joint so the knee spindle remains visible.
  a.fairing(wine,[[-30,5,0,-13,2],[-23,18,0,-17,6],[-16,25,0,-17.7,9],
    [-5,24,0,-15.6,9],[1,19,0,-13,7]])
  a.plate(black,-13,4.42,[[-10,4],[0,-2],[10,4],[7,-12],[0,-19],[-7,-12]])
  a.fairing(0xb32d44,[[-28.77,3.1,0,-17,1.56],[-21.27,17,0,-18.9,6.64],[-16.44,23,0,-19.64,8.74],[-11,24,0,-17.8,9]])
  a.fairing(red,[[-56.57,15,0,-10.45,5.14],[-50.8,18,0,-12.33,6.42],[-40.36,22,0,-14.28,7.68],
    [-33.16,25,0,-15.49,9.61],[-27.47,22.23,0,-14,8.51]])
  a.plate(iron,-17.51,2.43,[[-4,-23.5],[4,-23.5],[2.83,-32],[-2.83,-32]])
  a.block(ash,0,-29,-18.56,2.3,5.83,1.26)
  // A swept blade emerges from the centre of the curved kneecap.
  a.hull(wine,[[-22,2.42,5,0,-16.3],[-12,5.18,6.4,0,-17.75],[6,3.89,5,0,-20.16],[24,.76,2,0,-24]],.51)
  a.spike(0xc2344b,[0,-14,-20.67],[0,25,-24.94],4.32,4.25)
  a.spike(edge,[0,-13,-22.7],[0,25,-24.94],.96,.92)
  for(const s of [-1,1]){
    const p=mirror(a,s)
    p(wine,-19.24,4.65,[[1,-16.22],[6,-3],[12,6],[14,-10],[10,-18],[2,-25]],.57)
    p(red,-21.41,2.61,[[1,-16.22],[7,-3.81],[12,6],[13.66,-8],[10,-16.71],[1,-23.11]],.57)
    p(0xc43a4d,-22.82,.74,[[2,-15.81],[8,-2.04],[11,2.68],[9,-7.18],[5,-14.76]],.57)
    p(0xf0dadb,-23.31,.56,[[6.86,-7.15],[10.86,-.2],[10.55,-2.89],[7.6,-8.22]],.57)
    p(wine,-16.8,4.3,[[0,-37],[5,-29.82],[15,-19],[13,-34],[8,-46],[2,-45]],.48)
    p(red,-18.64,2.46,[[0,-37],[6,-29.67],[15,-19],[12.83,-32],[7.36,-41.16],[2,-43.69]],.48)
    p(0xb7aebb,-20.14,.51,[[6.46,-31.07],[13.44,-23.14],[13.12,-25.05],[6.46,-32.33]],.48)
    a.profile(ruby,s*11,4,[[-12,-12],[-3,1],[10,-10],[13,-21],[4,-24],[-6,-20]])
    a.profile(red,s*12.63,1.78,[[-11,-12],[-3,.31],[9,-10],[11,-18],[5,-20],[-6,-18]])
    a.profile(wine,s*11.2,3.73,[[-11,-31],[-5,-18],[11,-24],[8,-33],[4,-41],[-5,-45]])
    a.profile(red,s*12.63,1.7,[[-11,-31],[-5,-20],[10,-25],[8,-33],[4,-39],[-5,-43]])
    a.spike(ruby,[s*11,-30,1],[s*15,-11,11],6.4,9)
    a.tube(ash,[s*5,-40,10.03],[s*5,-63,6],1.48,1.19,8)
  }
  a.fairing(0xb63146,[[-46.34,8,0,-13.86,1.31],[-42.1,14.34,0,-16.52,4.3],
    [-38.64,17,0,-18.96,6.3],[-36.05,11.1,0,-18.4,6],[-34.63,7,0,-16.51,4]])
  a.mark(0xf3e0e4,3,0,-39.3,-18.97,6.43,1.68,0,-.64)
  a.plate(wine,17,4,[[-9,-16],[0,-21],[9,-16],[7,-31],[0,-37],[-7,-31]])
  a.plate(red,19.13,1.4,[[-8,-17],[0,-22],[8,-17],[6,-30],[0,-35],[-6,-30]])
  a.plate(iron,16.09,3,[[-6,-31],[6,-31],[5,-40],[-5,-40]])
  for(let j=0;j<3;j++)a.block(ash,0,-33-j*2.46,17.48,9-j,1.16,1.43)
  // Single outboard spur on each ankle, mirrored by the hip.
  a.profile(black,10.23,5.3,[[2,-67],[13,-66],[26,-36],[25,-33],[7,-50]])
  a.profile(iron,12.76,1.6,[[4,-65],[12,-65],[25,-36],[8,-51]])
  a.profile(ash,13.56,.51,[[10,-51],[24,-37],[23,-40],[12,-52]])
  a.curve(dark,[[-70,19,21],[-56,18,19]],.67,12)
  a.curve(wine,[[-71,21,22],[-66,22,22],[-58,18,19],[-54,16,16]],.68)
  a.archedShell(0xb72d45,[
    [[0,-66,-18],[7,-67,-18],[13,-75,-16],[14,-73,-5],[13,-71,7],[8,-69,13],[0,-68,14]],
    [[0,-63,-17],[7,-64,-16],[12,-67,-13],[13,-66,-5],[12,-65,6],[8,-64,12],[0,-64,13]],
    [[0,-57,-12],[6,-57,-11],[9.6,-58,-8],[10,-58,-3],[9,-57,5],[6,-57,10],[0,-57,11]],
    [[0,-55,-10],[5.2,-55,-9],[8,-55,-6],[9,-55,-1],[8,-55,5],[5,-55,8.7],[0,-55,9.6]]])
  for(const s of [-1,1]){
    const p=mirror(a,s)
    p(wine,-17.82,2.46,[[6,-68],[13,-75],[14,-71],[11,-65]],.16)
    p(0xe3cacc,-19.2,.63,[[7,-67.8],[12,-72],[12,-70.52],[8,-67.21]],.16)
    a.profile(ruby,s*10.72,4,[[-15,-73],[-10,-61],[4,-58],[12,-63],[10,-71],[-2,-75]])
  }
  return a
}

function boot(){
  const a=shell()
  // The instep is also the snout in flight. The eye wraps around the
  // leading edge, under the dark crown and between the two red cheeks.
  a.hull(iron,[[-18,15,39,0,-14],[-14,19,44,0,-13],[-8,18,31,0,-8],[2,15,23]],.27)
  a.hull(wine,[[-17.68,16,35,0,-19],[-16,20,38,0,-18],[-11,22,35,0,-17]],.32)
  a.hull(red,[[-16.72,18.18,37,0,-18.72],[-14.31,20.4,38,0,-18.21],[-10.11,22,33,0,-16.17],
    [-7.12,21,24,0,-11.68],[-2,20,16,0,-6]],.35)
  a.hull(ruby,[[-17.83,14,11,0,9],[-15.17,17,14,0,8],[-8,18,13,0,8],[1,15,11,0,8]])
  a.hull(black,[[-11.74,13,16,0,-26],[-9.69,18,21,0,-23.88],[-4,19,19,0,-14],[2,15,16,0,-9]])
  a.hull(0x249755,[[-11.67,13,14,0,-27.7],[-10.2,14.1,15,0,-27.35],[-9,16,15,0,-25.53]],.42)
  a.plate(0x70de86,-35.24,.58,[[-4,-11.12],[4,-11.12],[4.14,-9.89],[-4.14,-9.89]])
  a.hull(0x242e42,[[-9.94,14.52,16,0,-27.43],[-8.61,16.17,18,0,-25.58],
    [-4.81,18.17,20,0,-17.71],[2,16.43,18,0,-10],[4,13,12,0,-6]],.39)
  for(const s of [-1,1]){
    a.profile(wine,s*8.76,3.57,[[13,-1],[1,3],[-21,-6],[-33,-13],[-12,-15],[10,-9]])
    a.profile(red,s*9.42,3.63,[[13,4],[3,4],[-12,-2],[-16,-8],[-26,-9],[-33,-14],
      [-21,-14],[-11,-11],[1,-6],[8,-11],[13,-9]])
    a.profile(edge,s*11.27,.51,[[-4,-.15],[-11,-2.76],[-15,-7.47],[-11,-4.65]])
    a.profile(iron,s*8.61,2.43,[[-32,-10.12],[-16,-3],[-18,-8],[-26,-12]])
    a.profile(0x2a9342,s*9.91,.42,[[-30,-10.48],[-18,-5.62],[-19,-7.87],[-26,-10.99]])
    a.hull(gold,[[-5.61,.72,1.94,s*3.57,-30.78],[-3.62,2.68,5.31,s*3.67,-28.82],
      [1.73,3.45,7.16,s*3.81,-21.36],[4.16,3.69,7.44,s*3.81,-17.91],[5.64,3.23,4.68,s*3.81,-14.62]],.34)
    a.spike(0xffe563,[s*3.81,4.26,-21.44],[s*3.61,-5.31,-31.67],1.1,1.46)
    a.tube(iron,[s*8,-6,2],[s*11.22,-6,2],3.41,3.29,12)
    a.tube(ash,[s*11.22,-6,2],[s*11.78,-6,2],2.07,2.04,12)
    a.spike(silver,[s*7.76,-11.2,-28],[s*7.76,-15.67,-30],2.61,2.61)
  }
  a.tube(slate,[0,-14,0],[0,-18,0],7)
  a.tube(iron,[0,-18,0],[0,-18.5,0],5.71)
  a.tube(green,[0,-18.5,0],[0,-18.7,0],4)
  return a
}
// Build the binder in overlapping solid leaves. A raised, kinked blue
// spar frames each lower edge and remains legible from the chase camera.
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
  waist:[.87,.77,.94], chest:[.96,.83,.98], pack:[.85,.85],
  shoulder:[.91,.69,.91], arm:[.82,.79], elbow:[.8,.76], hand:[.97,.93],
  thigh:[.91,.88], knee:[.91,.81], boot:[.92,.94], head:[.71,.71,.73],
  // Scale the two shells separately so the folding vane keeps its travel in dragon form.
  sail:[1,.62], vane:[1,.55],
  talons:[.85,.91], shield:[.88,.84,.94],
} as const

export function buildEpyon(map:Texture|null){
  const model=packMech(epyonFrame(),new MeshStandardMaterial({map,vertexColors:true,metalness:.31,roughness:.42}),epyonFit)
  model.getObjectByName('edge')!.add(plasmaSheath())
  return model
}
function epyonFrame(){
  const frame=new Group()
  frame.name='mech'
  const {belt,neck,hip,thighLength,shinLength}=tallFrame
  const torso=cuirass('hound').mount(frame,'chest',0,belt)
  const pelvis=skirt().mount(frame,'waist',0,belt)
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
  cockpit('hound').mount(torso,'head',0,neck)
  const jets=shell()
  const pack=turbine('hound').mount(torso,'pack',0,31,21)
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
    guardPlate('hound').mount(side,'shoulder',30,36)
    const upper=arm().mount(side,'arm',30,35)
    const elbow=bracer().mount(upper,'elbow',0,-32)
    const hand=fist().mount(elbow,'hand',0,-34)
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
    const sideHip=mirror(frame,'hip')
    const thigh=leg().mount(sideHip,'thigh',12,hip)
    const knee=shin().mount(thigh,'knee',0,-thighLength)
    boot().mount(knee,'boot',0,-shinLength)
    const hinge=mirror(pack,'hinge')
    hinge.position.set(s*19,0,10)
    const wing=foil('hound','sail').mount(hinge,'sail',0,2,0)
    foil('hound','vane').mount(wing,'vane',21,-11,8)
  }
  jets.mount(pack,'engines',0,-13,15)
  finishFrame(frame,'hound')
  return frame
}
