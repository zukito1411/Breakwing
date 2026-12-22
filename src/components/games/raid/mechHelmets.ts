import { Armor } from './mechArmor'
import type { Frame } from './fleetFoundry'

// +Y up, -Z forward. All pieces share the existing neck joint. The brow,
// face and jaw sit on separate planes so the eye recess works in profile.
const white=0xf8fcff, pearl=0xd4e1ef, mist=0x91a5c1, steel=0x465469, ink=0x162038, gap=0x050a15
const gold=0xffb626, brass=0xac5711, glint=0xffe47c, red=0xd71631, wine=0x7e102a, cobalt=0x134cb4
const sides=[-1,1]
type Outline=[number,number][]
type Head={
  shell:number, skirt:number, brow:number, eye:number, chin:number,
  // Outer eye corner, height of the inside corner, jaw width, chin width and cheek tip.
  eyeX:number, eyeY:number, inner:number, jaw:number, keel:number, tip:[number,number]
}
const heads:Record<Frame,Head>={
  kiln:    {shell:white,skirt:pearl,brow:white,eye:0x17fd46,chin:red,eyeX:8.9,eyeY:16.9,inner:14.3,jaw:6.1,keel:5.8,tip:[6.4,1.6]},
  mantis:  {shell:0x24314b,skirt:ink,brow:mist,eye:0x19eeb1,chin:ink,eyeX:9.9,eyeY:15.7,inner:14.6,jaw:5.2,keel:4,tip:[4.7,2.7]},
  cirrus:  {shell:white,skirt:pearl,brow:white,eye:0x00ed66,chin:red,eyeX:8.5,eyeY:16.5,inner:14.1,jaw:5.45,keel:4.5,tip:[4.6,-.35]},
  hound:   {shell:0xa51531,skirt:0x490d24,brow:0xca1532,eye:0xff970d,chin:red,eyeX:9.7,eyeY:18.4,inner:13.7,jaw:5.4,keel:4.2,tip:[6.5,-1.2]},
  loom:    {shell:white,skirt:0x1d3871,brow:pearl,eye:0x12e6ff,chin:0xb41430,eyeX:9.3,eyeY:17.1,inner:13.85,jaw:5.5,keel:4.3,tip:[5.35,.5]},
  kestrel: {shell:0xc41634,skirt:wine,brow:white,eye:0x09f88c,chin:wine,eyeX:9.35,eyeY:16,inner:13.85,jaw:5.85,keel:4.7,tip:[8,1.2]},
  tide:    {shell:white,skirt:0x1a4083,brow:cobalt,eye:0x2aff65,chin:red,eyeX:8.65,eyeY:16.3,inner:14.65,jaw:5.95,keel:5.1,tip:[6.9,3.3]},
  vesper:  {shell:pearl,skirt:0x561328,brow:gold,eye:0x23bbff,chin:0xb11228,eyeX:8.2,eyeY:17.4,inner:14.2,jaw:5.3,keel:4.35,tip:[4.9,.65]},
}
function flank(a:Armor,s:number){
  return (paint:number,z:number,depth:number,path:Outline,rake=0,tilt=0)=>
    a.plate(paint,z,depth,path.map(([x,y])=>[s*x,y]),.1,s*rake,tilt)
}

function shell(a:Armor,id:Frame,h:Head){
  const cap=h.shell, low=id==='mantis'||id==='tide', high=id==='kestrel'||id==='loom'
  const top=low?25.6:high?29:27.6
  a.tube(steel,[0,-6,0],[0,6,0],6.2,6.8,14)
  a.curve(ink,[[1,14,15],[5,19,19],[14,22,21],[20,21,20],[24,15,16]],.74)
  a.curve(h.skirt,[[4,16,10,0,5],[7,22,16,0,4],[17,24,22,0,3],[22,20,18,0,3]],.75)
  a.archedShell(cap,[
    [[0,17,-10],[6,17,-10],[10,16,-8],[12,14,-3],[12,11,4],[10,7,9],[6,6,12],[0,7,13]],
    [[0,21,-12],[6,21,-11],[10,20,-8],[12,19,-3],[12,17,4],[10.6,16,9],[6,15,13],[0,15,14.3]],
    [[0,top-3,-9],[5,top-3,-8],[9,top-4,-5],[11,top-5,-1],[11,top-5,4],[9,top-5,9],[5,top-6,12],[0,top-6,13]],
    [[0,top,-4],[4,top-.3,-3],[6,top-.8,-1],[7,top-1,1],[7,top-1.2,4],[6,top-2,7],[4,top-3,10],[0,top-3,11]],
    [[0,top+.3,0],[1.5,top+.3,0],[2,top+.3,1],[3,top+.3,2],[3,top+.3,4],[2,top+.3,6],[1.5,top+.3,7],[0,top+.3,7]],
  ])
  a.hull(gap,[[4,11,9,0,-8],[11,19,11,0,-9],[17,21,10,0,-9],[21,16,9,0,-7]],.48)
  for(const s of sides){
    const f=flank(a,s)
    // Separate rear plates remain visible under the flight camera.
    a.profile(h.skirt,s*11.2,3.1,[[-2,6],[9,13],[8,21],[12,18],[14,5],[6,2.8]])
    a.profile(cap,s*12.7,1.5,[[4,5],[7,10],[6,19],[10,17],[13,5],[8,4]])
    a.profile(steel,s*13.4,.52,[[6,6.3],[12,8],[12,8.5],[6,7.2]])
    f(ink,12.55,2,[[.5,5.8],[8,7],[10,16],[6,22],[1,23]])
    f(cap,13.35,1.8,[[1,6.2],[7.5,8],[9,16],[5,21],[1,22]])
    for(let i=0;i<3;i++)f(steel,14.4,1,[[2,9+i*2.4],[6.8,10+i*2.4],[7,11+i*2.4],[2,10+i*2.4]])
    a.profile(ink,s*4.35,.78,[[-11,top-5],[-4,top],[3,top+.5],[10,top-3],[7,top-4],[1,top-1]])
    a.profile(cap,s*4.8,1,[[-11,top-5],[-4,top+.5],[3,top+1],[10,top-3],[5,top-2],[0,top-.2]])
    a.wrap(s,[cap,cap,h.skirt],[
      [[0,top,-4],[5,top-1,-4],[9,top-4,-5],[11.2,21,-1]],
      [[0,21,-14],[5,22,-13],[9,21,-11.5],[12,19,-5]],
      [[0,h.inner+.9,-17.3],[5,16.9,-16.1],[9.7,h.eyeY+1.2,-14.2],[12,16,-6]],
    ])
  }
  a.hull(h.skirt,[[18,7,4,0,12],[23,7,4,0,11],[top,4,5,0,8]])
  a.block(gap,0,20.6,14,6.5,3.6,1.4)
  a.block(h.eye,0,20.6,14.8,4.2,1.5,.6)
}

function eyes(a:Armor,s:number,id:Frame,h:Head){
  const f=flank(a,s), {eyeX:x,eyeY:y,inner:i}=h
  const narrow=id==='mantis'||id==='hound', lower=narrow?i-1.05:i-1.37
  // Black gaskets surround two independent recessed lenses. Keep a band
  // of shadow above each eye even after the material adds its emission.
  f(gap,-16.3,2.9,[[.15,12],[1,17],[11,20.5],[10.6,14],[6.2,10.4],[1.5,11.3]],.33)
  f(id==='hound'?brass:steel,-17.92,.45,[[1.15,i-.35],[x+.35,y+.17],[x-1,y-1.9],[5.4,lower-.56],[2.3,lower-.28]],.33)
  f(h.eye,-18.12,.4,[[1.58,i-.2],[x,y],[x-1.84,y-1.57],[5.2,lower],[2.68,lower+.12]],.33)
  f(id==='hound'?glint:0xbaffca,-18.36,.11,[[2.69,i-.46],[x-1.64,y-.64],[5.23,lower+.6],[3.9,lower+.56]],.33)
  f(ink,-18.45,.8,[[.5,i+.04],[x+.5,y+.21],[11,19.7],[2.5,17.2]],.33)
  f(h.brow,-18.98,1.12,[[0,i-.54],[1.8,i+2.58],[11.6,y+3.5],[10.6,y+.97],[4,i+1.3]],.33)
  // Close the negative space under the optics with a tapered orbital rim.
  const rim=id==='hound'?wine:id==='mantis'?steel:id==='tide'?cobalt:pearl
  f(rim,-18.25,.56,[[1.46,11.96],[5.38,lower-.62],[x-.22,y-1.44],
    [7.4,10.9],[5.96,9.08],[4.69,10.44]],.36)
  if(id==='kiln'||id==='loom'||id==='kestrel'){
    f(id==='loom'?gold:red,-18.62,.45,[[2,lower-.31],[5.5,lower-.5],[x-.52,y-1.61],[7.2,11.76],[4.6,11.35]],.34)
  }
}

// The primary surface folds back from a narrow bridge. Vents follow the
// slope of each half, instead of floating on a second flat face.
function mask(a:Armor,s:number,id:Frame,h:Head){
  const f=flank(a,s), j=h.jaw, predator=id==='hound', scout=id==='mantis'
  const face=predator?0x495366:scout?pearl:white
  const lip=predator?ink:scout?mist:pearl
  const peak=id==='kestrel'?13.5:12.68
  a.wrap(s,[face,face,lip,steel],[
    [[0,peak,-18.54],[1.45,12.01,-17.92],[j-.8,10.96,-16.58],[j+.43,11.84,-14.3],[8.57,12.8,-10]],
    [[0,10.14,-19.22],[1.15,9.82,-18.74],[j,9.44,-16.37],[j+.9,10,-14.56],[8.3,10,-9]],
    [[0,6.09,-18.84],[1.35,6.12,-18.15],[j-.61,6.46,-16.35],[j+.31,7,-14.29],[7.6,8,-9]],
    [[0,2.15,-16.17],[1.96,2.65,-16.07],[3.1,3.52,-15.37],[4.6,4.36,-13.3],[6.8,6.3,-9]],
  ])
  if(id==='kiln'||id==='cirrus'||id==='loom'){
    const count=id==='kiln'?3:2, pitch=count===3?1.29:1.66
    for(let k=0;k<count;k++){
      const y=6.64+k*pitch, end=j-.82+k*.28, lift=id==='loom'?1.24:id==='kiln'?.29:.63
      f(steel,-19.43,.35,[[1.01,y],[end,y+lift],[end+.15,y+lift+1.09],[1.12,y+.77]],.49)
      f(gap,-19.62,.15,[[1.36,y+.18],[end-.13,y+lift+.18],[end,y+lift+.85],[1.41,y+.65]],.49)
    }
  }else if(predator){
    f(gap,-19.34,.52,[[.71,10.46],[5.4,8.9],[4.64,5.54],[2.3,4.26]],.48)
    for(let k=0;k<3;k++){
      const x=1.13+k*1.48
      f(k?mist:pearl,-19.72,.43,[[x,10.18-k*.4],[x+1.23,9.75-k*.39],[x+.71,5.53+k*.67]],.46)
    }
    f(gold,-18.1,1.2,[[3.82,3.92],[5.84,10.5],[8.2,12.16],[6.7,6.65]],.31)
  }else if(scout){
    f(ink,-19.58,.54,[[.36,9.1],[5.66,11.14],[5.13,8.28],[2.57,4.75],[.32,6.2]],.5)
    for(let k=0;k<3;k++){
      const x=1.1+k*1.18
      f(mist,-19.88,.19,[[x,8.6+k*.46],[x+.56,8.81+k*.46],[x+.14,5.97+k*.58],[x-.34,6.21+k*.5]],.49)
    }
  }else if(id==='tide'){
    f(steel,-19.53,.39,[[3,5.69],[4.6,10.94],[5.84,10.58],[4.62,7.23]],.5)
    f(ink,-19.78,.14,[[3.53,6.68],[4.86,10.33],[5.48,10.35],[4.4,7.64]],.5)
  }else if(id==='kestrel'){
    f(pearl,-19.36,.46,[[0,12.43],[4.9,10.52],[3.48,7.64],[0,5.31]],.47)
    f(wine,-19.13,.53,[[2.6,4.95],[5.21,10.61],[6.1,11.12],[4.52,6.71]],.47)
  }else{
    f(brass,-19.2,.62,[[1.83,5.36],[4.53,10.4],[6.5,11],[5.14,6.06],[3.45,4.13]],.49)
    f(glint,-19.56,.24,[[2.31,5.73],[4.81,10.12],[5.87,10.5],[3.81,6.17]],.49)
  }
}

function cheeks(a:Armor,s:number,id:Frame,h:Head){
  const f=flank(a,s), [x,y]=h.tip, cap=h.shell
  const outer=id==='mantis'?ink:id==='vesper'?white:cap
  a.wrap(s,[h.skirt,outer,outer,h.skirt],[
    [[8.4,19,-13.8],[10.2,20,-12.4],[11.4,20,-9.4],[12.7,21,-4],[12.2,19,1]],
    [[8.4,13.2,-14.25],[9.5,14.6,-14],[11.6,16,-10.5],[13,14.3,-4],[12.6,13,2]],
    [[6.9,7.2,-14.9],[8.6,8,-14.8],[11,10,-11.8],[12.1,9.5,-5.2],[12,8.4,1]],
    [[x-1.22,y+.4,-14.12],[x,y,-14.4],[9.67,y+3.8,-11.2],[11.4,5.6,-5.3],[10.5,5,2]],
  ])
  f(gap,-15.86,.86,[[x-1.6,y+.6],[6.05,9.64],[10.3,17.48],[8.8,7.55]],.12)
  if(id==='kiln'||id==='tide'){
    f(outer,-16.15,1.36,[[x-1.93,y+.22],[5.94,5.3],[9.58,12.63],[10.91,9.2],[9.56,5.68],[x+.61,y]],.12)
    f(id==='kiln'?red:cobalt,-16.9,.57,[[x-.67,y+1],[7.3,6.14],[9.59,10.27],[8.7,6.1]],.13)
    for(let k=0;k<2;k++)f(steel,-17.11,.26,[[7.25+k*.71,5.31+k*1.5],[9.7+k*.38,7.42+k*1.4],[9.16+k*.38,6.19+k*1.4],[7.02+k*.71,4.92+k*1.5]],.13)
  }else if(id==='hound'||id==='mantis'){
    f(h.skirt,-16.7,1.65,[[x-1.8,y],[6.1,8.2],[10.68,17],[10.94,8],[x+1.67,y+2.14]],.16)
    f(id==='hound'?red:steel,-17.72,.9,[[x-1.3,y+.16],[7.14,7.83],[10.2,14.8],[9.04,7.75]],.17)
    f(id==='hound'?pearl:h.eye,-18.04,.5,[[x-1.8,y-.9],[6.53,8.56],[8.35,10.96],[7.6,6.6]],.17)
  }else{
    f(outer,-16.35,1.36,[[x-1.17,y],[6.36,6.42],[10.5,15.11],[10.82,10.18],[9.6,6.22],[x+.18,y]],.12)
    f(h.skirt,-17.02,.61,[[x-.62,y+1.31],[7.95,8.06],[10.04,12.34],[9.24,8.17]],.12)
    f(id==='loom'?gold:id==='kestrel'?white:mist,-17.45,.32,[[x-.66,y+1.02],[7.4,6.68],[9.09,9.43],[7.86,6.26]],.12)
  }
}

function temple(a:Armor,s:number,id:Frame,h:Head){
  const c=h.shell, shade=h.skirt
  a.profile(gap,12.22*s,2.8,[[-9,20],[-3,23],[6,19],[8,10],[3,5],[-6,5]])
  a.profile(c,12.71*s,2.29,[[-8,20],[-2,21.93],[4,19],[6,9],[1,5],[-6,4.3],[-9,9]])
  if(id==='tide'||id==='loom'||id==='kestrel'){
    const size=id==='tide'?1.16:id==='loom'?.85:.72
    const bezel=id==='tide'?cobalt:id==='kestrel'?white:gold
    for(const [x,r,t] of [[13,6.2,ink],[13.55,5.8,c],[14,5.2,bezel],[14.4,4.69,steel],
      [14.7,4.1,gap],[15,3.72,id==='tide'?0x088449:ink],[15.3,3,h.eye],[15.66,1.12,white]]){
      a.tube(t,[s*x,13.3,-.7],[s*(x+.49),13.3,-.7],r*size,r*.97*size,16)
    }
    a.profile(c,14*s,2.4,[[.1,6.1],[4.3,11.5],[3.6,18],[8,16],[8.65,7],[4,4.35]])
    a.profile(shade,15.2*s,.5,[[3,7],[4,8],[8.4,10],[8.4,9.4],[4.2,7.55]])
  }else{
    a.profile(gap,13.74*s,1.64,[[-7,18],[-2,19],[4,16],[3,8],[-5,7]])
    for(let j=0;j<4;j++){
      const y=8.35+j*2.26
      a.profile(j===3?h.brow:mist,14.37*s,1.4,[[-5.8,y-.5],[2.9,y+.76],[3.2,y+1.7],[-5.7,y+.55]])
    }
    a.profile(c,s*14.2,1.71,[[-8,18],[-6.41,19],[-6,7],[1,5],[-6,4],[-8.4,7]])
  }
  switch(id){
    case 'kiln':
      a.profile(red,14.3*s,2,[[0,16],[3,21],[14,27],[11,18],[6,14]])
      a.profile(white,15.2*s,1.5,[[-1,16],[5,18],[14,24],[9,16],[5,14]])
      a.profile(gold,16*s,.7,[[2,16],[8,19],[6,16.5]])
      break
    case 'mantis':
      a.profile(ink,s*13,3.4,[[-4,19],[6,23],[24,29],[14,16],[5,12]])
      a.profile(steel,s*14.6,1.17,[[0,19],[6,22],[22,28],[10,20]])
      a.profile(gold,15.3*s,.7,[[2,18],[17,24],[10,19]])
      if(s>0){ // Rangefinder with a separate sight on the left temple.
        a.tube(ink,[13.3,17,1],[13.3,17,-10],3.3,3.02,8)
        a.socket(13.3,17,-10.3,2.72,[[1,.2,steel],[1,0,steel],[.82,0,gap],[.68,.05,0x126578],[.46,.01,h.eye]])
      }
      break
    case 'cirrus':
      for(let j=0;j<3;j++){
        const y=8.6+3.62*j
        a.profile(j?white:cobalt,s*(14+j*.58),1.76,[[1,y],[6,y+4],[22+j*2,y+6+j],[15,y+2],[6,y-1.4]])
        a.profile(j?mist:ink,s*(14.9+j*.58),.32,[[3,y+.53],[16,y+3.87],[7,y+.3]])
      }
      break
    case 'hound':
      a.profile(shade,11.3*s,4.2,[[-8,18],[6,24],[25,32],[16,18],[9,13],[3,12]])
      a.profile(c,13.31*s,1.85,[[-5,18],[3,22],[25,32],[13,21],[7,17]])
      a.profile(gold,14.29*s,.7,[[-3,18],[14,26],[6,21]])
      a.spike(c,[s*11,9,2],[s*18,-1.5,15],6,6)
      break
    case 'loom':
      a.profile(shade,s*13,2.6,[[2,18],[6,21],[16,31],[14,17],[6,12]])
      a.profile(white,s*14.21,1.26,[[5,14],[6,20],[16,31],[12,18]])
      a.spike(gold,[s*14,17,3],[s*20,29,13],2.24,2.6)
      break
    case 'kestrel':
      a.profile(wine,13*s,3,[[1,17],[4,21],[25,27],[13,15],[6,12]])
      a.profile(white,14.56*s,1.2,[[3,17],[23,26],[13,18]])
      a.profile(red,14.86*s,1.65,[[3,10],[9,14],[23,16],[13,11]])
      break
    case 'tide':
      a.profile(cobalt,s*13.7,2.43,[[4,15],[6,20],[20,23],[13,15]])
      a.profile(white,s*15,1.31,[[6,16],[20,23],[15,17]])
      break
    case 'vesper':
      a.profile(red,13.1*s,3.41,[[0,17],[5,21],[13,31],[12,19],[5,14]])
      a.profile(white,s*14.63,1.65,[[1,16],[8,21],[19,26],[11,16]])
      a.profile(gold,s*15.45,.56,[[3,16],[13,21],[8,16.5]])
  }
}

// Creased vanes have a thin tip, a wider knuckle and a closed root. Each
// station gives its elevation, inner and outer spans, depth and thickness.
type Station=[number,number,number,number,number]
function vane(a:Armor,s:number,c:number,stations:Station[]){
  const back=c===gold?brass:c===white?mist:c===red?wine:ink
  const light=c===gold?glint:c===white?pearl:c===red?0xfc3541:steel
  a.foldedPanel(stations.map(([y,x0,x1,z,d])=>[y,x0*s,x1*s,z,z+d*.24,-d]),
    [[0,.08,back],[.09,.51,c],[.45,1,light],[.91,.51,c],[1,.08,back]],back)
}

function crest(a:Armor,s:number,id:Frame){
  const f=flank(a,s)
  switch(id){
    case 'kiln': // Split flame with an exposed red root.
      vane(a,s,red,[[40,10.1,10.25,-7,.32],[27,6.1,11.1,-13.2,2.6],[19,3,8,-16.9,2.4],[16,1,4,-18.14,1.2]])
      vane(a,s,gold,[[36,27.91,28.05,-5,.24],[25,13.7,20,-13.39,2.7],[21,6,16.8,-16.4,2.4],[17,1.36,9,-18.2,2.25],[15,1.3,3.6,-19.23,1]])
      f(brass,-19.17,.6,[[7,19.44],[14.8,23.67],[13,21.4],[8.23,18.94]],.24)
      break
    case 'mantis': // Antennae mounted behind the temples, with a short brow fork.
      vane(a,s,ink,[[39,17.2,17.35,8,.22],[26,11.28,15.07,-2,2.2],[17,9.4,14,-6,1.8]])
      vane(a,s,gold,[[34,24.82,24.97,2,.26],[22.7,10.12,15.4,-13,2.1],[18.85,3.44,11.1,-16,2],[16.1,1.18,4.91,-18.6,1.17]])
      f(ink,-19.5,1.2,[[0,14.1],[3.4,18.46],[14.03,21.15],[11,18.1],[4,15.56]],.26)
      f(mist,-20,.5,[[3.8,16.7],[12.12,20.05],[8,17.96]],.26)
      break
    case 'cirrus': // A single long, swept pair with a porcelain trailing bevel.
      vane(a,s,white,[[28,25.2,25.4,-5,.25],[20.43,8,15,-15.4,2.1],[16.15,1.8,5,-18.14,1.88]])
      vane(a,s,gold,[[36,27.7,27.84,-5,.21],[23,10.14,15.72,-15.1,2.3],[18.7,3.06,11.12,-18,2],[14.8,.8,2.24,-19.32,1.11]])
      break
    case 'hound': // Reverse-curved horns with inner gold cutting edges.
      vane(a,s,ink,[[40,19.65,19.8,8,.25],[27.6,11.15,17.73,-6.5,3.3],[21,5.2,15.06,-14,3.5],[16,1.2,6.47,-17.72,2.09]])
      vane(a,s,red,[[40,19.56,19.71,7,.28],[27.37,12.29,17.51,-9.8,2.5],[21,6.64,15.62,-16.1,2.51],[15.4,1.15,5.8,-18.83,1.5]])
      vane(a,s,gold,[[35.5,16.92,17.04,1,.18],[27.4,10.74,12.9,-11,1.2],[20,4.34,8.6,-17.7,1.2],[15.2,1.21,2.71,-19.31,.86]])
      a.spike(red,[s*10,18,-12],[s*25,26,3],4.85,4.53)
      break
    case 'loom': // High gold lancets over a wide two-step ivory diadem.
      vane(a,s,gold,[[45,16.3,16.46,-4,.31],[29,6.87,12.26,-12.45,2.31],[22,4.76,9.57,-16.46,2.05],[16,1.29,3.87,-18.39,1.1]])
      vane(a,s,white,[[34,31.9,32.1,-6,.23],[24,13.87,21.27,-13.55,2.34],[20,7,16,-16.85,2.3],[15,.96,4.39,-19.04,1.67]])
      vane(a,s,gold,[[24,21,21.2,-12,.24],[19,8.7,14.89,-16.86,1.32],[15,2.73,4.35,-19.2,.93]])
      break
    case 'kestrel': // Short canards leave the tall center knife in silhouette.
      vane(a,s,white,[[28,25.21,25.4,1,.31],[22,10.45,20.43,-13,2.52],[18,3.38,11.13,-17,2.1],[15,1,4,-18.87,1.18]])
      vane(a,s,gold,[[23.8,20.38,20.51,-10,.23],[19,7.56,14.65,-17.47,1.3],[15.32,1.5,5.11,-19.21,1.13]])
      break
    case 'tide': // Low split blades follow the blue receiver behind the eyes.
      vane(a,s,cobalt,[[29,21.5,21.65,-4,.35],[20.5,8.1,15,-15.2,2.5],[16,2.3,6.5,-18.8,1.24]])
      vane(a,s,white,[[35,23.3,23.47,1,.21],[24.43,12,18.63,-13,2.27],[20,5.4,14.87,-16.46,2.38],[15.6,1.7,5.12,-19.01,1.25]])
      a.spike(white,[s*11,19,-12],[s*26.5,24.61,-1.9],3.35,3.47)
      break
    case 'vesper': // Inverted red inner pair between the two swept gold horns.
      vane(a,s,white,[[38,9.47,9.63,-5,.29],[26,5.24,10.06,-12.89,2.27],[17.4,2,7,-17.66,1.61]])
      vane(a,s,red,[[34,9.04,9.21,-8.6,.16],[23,5.22,8.56,-16.33,1.64],[17.71,2,5.44,-19,1.1]])
      vane(a,s,gold,[[33,29,29.21,-4,.23],[23.82,10.06,17.78,-15,2.15],[18.68,4.62,10.42,-18.37,2.23],[15.17,1.17,3.88,-19.66,1.03]])
      a.spike(white,[s*8,18,-15],[s*24.4,24,-6],3.25,3.66)
  }
}

function forehead(a:Armor,id:Frame,h:Head){
  const crestColor=id==='kiln'||id==='loom'||id==='vesper'?red:id==='hound'||id==='mantis'?ink:id==='tide'?cobalt:h.shell
  const tall=id==='kestrel', low=id==='mantis'||id==='tide'
  const top=tall?43:low?28:id==='hound'?35:31
  a.profile(h.skirt,0,5.48,[[-16,19],[-15,25],[-8,top],[1,low?27:30],[11,26],[14,20],[5,20]])
  a.profile(h.shell,0,4.58,[[-16,21],[-14,26],[-7,top+.86],[2,low?27.6:30.4],[10,26.6],[14,21],[4,19]])
  if(tall){
    a.profile(white,0,3.2,[[-15.8,23],[-7.2,45],[-4.56,40.61],[-4.17,28],[-8,23]])
    for(const s of sides)a.profile(gold,1.63*s,.41,[[-10.4,35],[-5.4,36.83],[-5.4,37.61],[-10,36.31]])
  }
  const w=id==='kiln'?9.45:id==='tide'?6.7:id==='mantis'?8.5:7.44
  a.hull(gap,[[13.66,.57,1,0,-19.43],[18,w+.64,4.68,0,-18.6],[22,w,6,0,-16.83],[26,5.6,6,0,-11.2]])
  a.hull(crestColor,[[14.11,.49,1.23,0,-20.24],[18.58,w,4.27,0,-19.4],[22.37,w-.46,4.3,0,-18.03],[25.31,5,5,0,-14.25]],.43)
  if(id==='cirrus'||id==='hound'){
    a.lens(19.74,-22.14,id==='hound'?2.63:3.31,id==='hound'?gold:steel,id==='hound'?wine:0x037953,id==='hound'?0xff273b:0x0bfba1)
  }else if(id==='vesper'||id==='loom'){
    a.plate(id==='loom'?gold:ink,-21.57,.7,[[0,15.23],[2.45,19.52],[0,22.31],[-2.45,19.52]])
    a.plate(id==='loom'?0x174692:h.eye,-22,.37,[[0,16.5],[1.71,19.46],[0,21.13],[-1.71,19.46]])
  }else if(id==='kiln'||id==='mantis'){
    for(let k=0;k<2;k++)a.plate(id==='kiln'?wine:mist,-21.56,.43,[[-2.48,18.51+k*1.12],[2.48,18.51+k*1.12],[2.61,19.17+k*1.12],[-2.61,19.17+k*1.12]])
  }
  const hood=id==='vesper'?gold:id==='hound'?red:h.shell
  a.hull(hood,[[21.7,6.45,4,0,-17.83],[25.66,6.74,4.8,0,-15.62],[low?27.24:28.95,4.41,5.71,0,-10]],.34)
  // A low sight slit, recessed in the raked spine. The round optics and
  // the double-faced pilot already have their own front sensors.
  if(id==='cirrus'||id==='hound'||id==='vesper')return
  const u=id==='mantis'?3.6:id==='tide'?3.13:2.45
  const y=id==='kestrel'?23.8:22.48
  const v=id==='mantis'?1.62:id==='loom'?2.14:2.82
  const z=-20.12-.53*22.48
  a.plate(hood,z+.66,1.63,[[-u-.48,y-.34],[u+.48,y-.34],[u+.11,y+v+.62],[-u-.11,y+v+.62]],.1,0,.53)
  a.plate(gap,z-.25,.46,[[-u,y],[u,y],[u-.26,y+v],[-u+.26,y+v]],.1,0,.53)
  a.plate(h.eye,z-.56,.27,[[.5-u,y+.39],[u-.5,y+.39],[u-.71,y+v-.39],[.71-u,y+v-.39]],.1,0,.53)
}

export function cockpit(id:Frame){
  const a=new Armor(1.55),h=heads[id]
  shell(a,id,h)
  for(const s of sides){
    mask(a,s,id,h)
    eyes(a,s,id,h)
    cheeks(a,s,id,h)
    temple(a,s,id,h)
    crest(a,s,id)
  }
  const w=h.keel, long=id==='hound'||id==='kestrel'
  a.hull(h.chin,[[long?-.84:.04,w*.51,2.41,0,-15.98],[1.55,w,4.3,0,-17.37],
    [4.8,w*.91,4.4,0,-17.86],[long?6.65:5.75,w*.53,2.34,0,-18.03]],.44)
  a.plate(id==='mantis'?steel:long?gold:0xf43239,-20.02,.36,
    [[-w*.22,1.54],[0,.86],[w*.22,1.54],[w*.17,4.71],[0,5.38],[-w*.17,4.71]],.09,0,-.086)
  forehead(a,id,h)
  return a
}
