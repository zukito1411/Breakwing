import { Group, Mesh } from 'three'
import {
  Panels, TRACK_X, trackZ, type Pair, type Point, type Surface,
  white, pearl, cool, seam, edge, slate, rubber, black, blue, cobalt,
  grey, lilac, red, crimson, wine, brass, gold, ice, amber,
} from './archangelPanels'
import { flightDeck, battery, foredeck, missileBays, guideLights } from './archangelDeck'

export { TRACK_X, trackZ, TRACK_ANGLE } from './archangelPanels'

function catapult(h:Panels,lights:Panels,s:number) {
  const x=s*TRACK_X
  // Red keel, rounded dark prow and the white upper cheeks of the two legs.
  h.hull(x,[[-69,13,-17,0],[-44,24,-25,4],[2,27,-34,2],[62,24,-31,-2],
    [134,21,-27,-5],[170,17,-20,-7],[193,9,-14,-8]],red,crimson,wine)
  h.hull(x,[[-65,14,-7,12],[-45,24,-8,22],[-12,29,-7,28],[13,30,-7,27],
    [30,29,-9,16],[79,26,-10,11.1],[145,24,-11,4.5],[177,23,-10,1.3],
    [192,21,-9,-1],[201,17,-8,-2],[207,10,-7,-3],[209,2,-6,-3]],white,pearl,cool,.32)
  h.hull(x,[[120,22,-15,-10],[143,24,-15,-6],[168,24.4,-14,-3],[184,24,-14,-1],
    [196,22,-13,-.89],[201,19.2,-12,-.93],[206,15.4,-11,-1.46],[210,10,-10,-2],[212,4,-8,-2.8]],slate,rubber,black,.35)
  // Shoulder cap with an inset lavender service hatch and dark seal.
  h.hull(x,[[-46,15,20,24],[-34,21,21,28],[2,22,25,31],[17,18,22,30],[23.18,9,19,27]],rubber,slate)
  h.hull(x,[[-44,14,23,26],[-32,19,24,30],[0,19.8,26,32.5],[15,16.5,24,31],[21,9,23,28]],grey,lilac,seam)
  h.hull(x,[[-37,10,28,30],[-32,12,29,31],[1,12,30,33],[8,8,30,32.5]],lilac,edge)
  for(const sign of [-1,1]){
    const a=x+sign*13.7
    h.bar([a,-32,30.2],[a,8,32],.47,seam)
    h.bar([a,-31,30.8],[a,-20,31.5],.67,white)
    // Inspection recesses and latches on the beveled shoulder.
    const shoulder:Surface=(y,z)=>[x+sign*(29.1+(y+10)*.04),y,z]
    h.quad(seam,shoulder,-12,13.4,18,2.7)
    for(let j=0;j<6;j++)lights.quad(j===0?amber:ice,
      (y,z)=>[x+sign*(29.35+(y+10)*.04),y,z],-11+j*2.9,14,1.88,1.29)
    for(const [y,z] of [[-29,24.82],[4,27.44],[13,27.04]]){
      h.bar([x+sign*19.2,y,z],[x+sign*22.9,y,z],.54,edge)
      h.bar([x+sign*22.9,y,z],[x+sign*25.3,y,z-1.75],.49,seam)
    }
    const lip=x+sign*17
    h.bar([lip,22,25],[lip,31,18],.86,edge)
  }
  flightDeck(h,lights,x,s)
  for(const sign of [-1,1]){
    const a=x+sign*28.9
    for(const y of [-24,-5,12]){
      const b=a-sign*(y<-8?1.4:0)
      h.panel([[y,-.5],[y+10,1],[y+11,11],[y+3,12]],b,sign*.55,slate,edge,true)
      for(let i=0;i<4;i++)h.bar([b+sign*.65,y+3,2+i*2.3],[b+sign*.65,y+9,3+i*2.3],.58,edge)
    }
    // Surface follows the taper of the launch leg. Break the long white
    // flank into access plates above the recessed red pressure hull.
    const width=(y:number)=>y<79 ? 29-(y-30)*3/49 : 26-(y-79)/33
    const wall=(depth:number):Surface=>(y,z)=>[x+sign*(width(y)+depth),y,z]
    const shell=wall(.26)
    for(const y of [30,55,81,108,135,159]){
      const z=trackZ(y)-5.8
      h.line(edge,shell,y,-3.88,y+2,z,.42)
      h.line(seam,shell,y+2,z,y+6,z-.42,.47)
      h.line(edge,shell,y+6,z-.42,y+8,trackZ(y)-3.5,.35)
    }
    for(const y of [33,84,138]){
      const z=trackZ(y)-7.6
      h.quad(rubber,shell,y,z-2.7,15,3.1)
      for(let j=0;j<4;j++)lights.quad(j===3?amber:ice,wall(.42),y+1+j*3.5,z-1.97,2.42,1.43)
    }
    h.line(cool,shell,52,-4.7,121,-8,.87)
    for(const y of [62,116]){
      const z=trackZ(y)-7
      h.quad(seam,shell,y,z-2.6,9,4.5)
      for(let j=0;j<4;j++)h.line(cool,wall(.44),y+1+j*2,z-2.34,y+2.3+j*2,z+1.5,.93)
    }
    h.panel([[141,-10],[151,-7],[173,-4],[189,-3],[190,-7],[183,-12],[151,-14]],x+sign*20,sign*4.45,rubber,slate,true)
    for(let i=0;i<3;i++){
      const y=166+i*6
      h.bar([x+sign*24.55,y,-7.8],[x+sign*24.55,y+3,-7.3],.69,seam)
    }
    lights.bar([x+sign*24.6,184,-6.4],[x+sign*24.6,189,-6.1],.65,ice)
    // Covers over the retracted bow cannon, with a matching keel line.
    const keel:Surface=(y,z)=>[x+sign*(25-(y-38)*.045),y,z]
    h.line(wine,keel,42,-16,137,-19,.91)
    for(const y of [48,84,120]){
      h.line(wine,keel,y,-16,y+5,-12,.81)
      h.line(red,keel,y+6,-12,y+24,-12,.71)
    }
  }
}

function turbine(h:Panels,lights:Panels,s:number){
  const x=91*s
  // Swept lower wings and the red return along the outboard nacelles.
  const wing:Pair[]=[[62,29],[80,24],[147,-9],[159,-8],[157,-22],[136,-24],[75,-20]]
  const mirror=(p:Pair[]):Pair[]=>p.map(([a,b])=>[a*s,b])
  h.panel(mirror(wing),-26,5,red,crimson)
  h.panel(mirror([[65,28],[81,23],[148,-10],[157,-10],[154,-18],[132,-20],[71,-15]]),-21,2,white,cool)
  h.panel(mirror([[72,18],[85,16],[132,-10],[135,-15],[91,-9]]),-19,1.9,cool,seam)
  const wingTop:Surface=(a,b)=>[s*a,b,-16.96]
  for(const a of [91,108,124]){
    const y=14-(a-85)*.49
    h.line(edge,wingTop,a,y,a+5,y-6,.5)
    h.line(seam,wingTop,a+5,y-6,a+8,y-6.4,.5)
  }
  h.panel(mirror([[137,-10],[149,-12],[154,-11],[151,-15],[141,-16]]),-19,.31,red)
  h.bar([155*s,-17,-22],[161*s,-31,-19],.92,red,.08)
  lights.bar([156*s,-19,-19],[157*s,-18,-19],.62,s<0?0xff4e43:0x63ffb6)
  h.hull(x,[[-183,7,-5,7],[-166,16,-12,18],[-129,19,-19,22],[-85,23,-24,21],
    [-59,18,-22,14],[-37,10,-20,1,-s*6],[-16,4,-19,-12,-s*15]],pearl,cool,slate)
  const outer=x+17*s
  h.panel([[-141,-9],[-122,-21],[-76,-25],[-50,-20],[-19,-14],[-33,-7],[-55,-9],[-74,0],[-85,20],[-97,21],[-88,-4],[-101,-13]],outer,-s*18,crimson,red,true)
  h.panel([[-164,7],[-129,23],[-83,22],[-75,7],[-88,-14],[-116,-18],[-144,-10]],outer,s*3,pearl,cool,true)
  // Swept intake fairing and a crimson return to the leading edge.
  h.panel([[-94,19],[-85,23],[-71,11],[-56,-2],[-35,-8],[-23,-13],[-51,-17],[-69,-11],[-81,-3]],x+15*s,7*s,pearl,cool,true)
  h.panel([[-97,21],[-89,23],[-82,15],[-78,0],[-67,-10],[-54,-14],[-37,-13],[-26,-11],[-32,-16],[-53,-22],[-71,-19],[-89,-10]],x+21*s,2.5*s,red,crimson,true)
  h.panel([[-161,4],[-139,13],[-120,17],[-126,1],[-145,-6],[-159,-5]],outer+3*s,s,slate,seam,true)
  for(let j=0;j<6;j++){
    const y=-154+j*4.2
    h.bar([outer+4.1*s,y,-3],[outer+4.1*s,y+2,5+j*1.26],.82,edge)
  }
  // Large inset blue circular drive covers.
  for(const [d,r,c] of [[0,18.7,slate],[2,17.6,cobalt],[3,15.7,blue],[4,12.3,rubber],[5,11.4,grey],[6,10,slate],[6.4,8.8,seam]]){
    h.bar([outer+s*d,-108,1],[outer+s*(d+2),-108,1],r,c,r-.55,36)
  }
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5, y=-108+14*Math.cos(a),z=1+14*Math.sin(a)
    h.bar([outer+5*s,y,z],[outer+6*s,y,z],.44,cool)
  }
  const rotor=(r:number,a:number,d:number):Point=>[outer+s*d,-108+r*Math.cos(a),1+r*Math.sin(a)]
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    h.face(edge,rotor(4,a,8.55),rotor(8.28,a+.32,8.55),rotor(8.28,a+.58,8.55),rotor(4,a+.28,8.55))
    if(i%3===0)lights.bar(rotor(13.9,a+.12,5.3),rotor(13.9,a+.38,5.3),.47,ice)
  }
  h.bar(rotor(0,0,8.35),rotor(0,0,10),4.5,rubber,4.1,16)
  h.bar(rotor(0,0,10),rotor(0,0,10.4),2.99,cool,2.75,16)
  h.bar(rotor(0,0,10.4),rotor(0,0,10.6),1.59,cobalt)
  // High, knife-edged fins and blue-tipped twin tail booms.
  const fin:Pair[]=[[-201,77],[-186,58],[-132,16],[-88,9],[-84,20],[-103,31],[-173,71],[-192,77]]
  h.panel(fin,x-2.4*s,4.8*s,white,cool,true)
  for(const a of [-1,1]){
    // Both faces are visible from the cockpit camera as it rounds the bow.
    const finFace:Surface=(y,z)=>[x+a*3.08,y,z]
    h.panel([[-198,75],[-187,60],[-135,20],[-104,19],[-111,32],[-177,70]],x+2.39*a,.5*a,pearl,cool,true)
    h.panel([[-192,74],[-171,69],[-107,31],[-128,36],[-177,65]],x+2.9*a,.25*a,grey,edge,true)
    h.bar([x+a*3.36,-179,67.4],[x+a*3.36,-121,34.7],.56,slate)
    h.line(edge,finFace,-185,63,-166,53,.54)
    h.line(edge,finFace,-166,53,-162,53.5,.54)
    h.line(seam,finFace,-161,53.5,-128,27,.57)
    h.line(edge,finFace,-128,27,-109,25,.64)
    h.line(cobalt,finFace,-189,64,-179,61,.76)
    for(let j=0;j<3;j++){
      const y=-143+j*4
      h.line(slate,finFace,y,34-2.5*j,y+2,35-2.5*j,1.02)
    }
    h.panel([[-122,18],[-109,21],[-86,19],[-79,9],[-101,5]],x+a*3,.9*a,red,crimson,true)
  }
  h.bar([x,-95,25],[x,-134,49],1.08,white,.65)
  h.panel([[-95,29],[-83,20],[-70,-8],[-56,-15],[-40,-14],[-56,-20],[-75,-19],[-96,20]],x-3,6,red,crimson,true)
  h.hull(x,[[-212,3,16,21],[-201,8,12,25],[-170,9,9,24],[-145,9,8,24],[-108,6,14,24]],white,pearl,cool)
  h.hull(x,[[-216,2,16,20],[-210,6,14,23],[-199,8.2,11.6,25.5],[-196,8.6,11.7,25.55]],blue,cobalt)
  for(const y of [-193,-182,-171,-160,-149]){
    h.bar([x+9*s,y,12],[x+9*s,y-2,19],.44,seam)
  }
  for(const sign of [-1,1]){
    const a=x+sign*3.3
    h.bar([a,-157,60],[a+sign*2,-157,60],4.7,brass,4.3,16)
    h.bar([a+sign*2,-157,60],[a+sign*2.25,-157,60],3.6,rubber,3.58,16)
    lights.bar([a+sign*2.25,-157,60],[a+sign*2.5,-157,60],2.62,gold,2.4,16)
  }
  // The forward wing station carries a short, upturned red-tipped fin.
  const f=s*83
  h.hull(f,[[-56,3,8,17],[-50,6,6,22],[-39,6,6,19],[-30,4,4,16]],pearl,cool,edge)
  h.bar([f,-53,17],[f,-48,24],1.56,slate)
  lights.bar([f,-52,19],[f,-50,21],.84,ice)
  h.panel([[-46,8],[-49,41],[-42,46],[-38,26],[-30,9]],f,2*s,pearl,cool,true)
  h.panel([[-50,11],[-51,43],[-48,48],[-42,48],[-42,43],[-46,41],[-44,15]],f-.5*s,3*s,red,crimson,true)
  h.bar([f,-43,47],[f,-58,48],.87,red,.08)
  h.bar([f,-45,42],[f,-55,43],.53,seam,.12)
}

function bridge(h:Panels,lights:Panels){
  h.hull(0,[[-93,17,10,25],[-74,23,9,29],[-38,19,13,28],[-4,12,9,14]],red,crimson,wine)
  h.hull(0,[[-84,14,22,41],[-68,18,22,45],[-49,16,20,45],[-25,14,15,31],[5,12,11,17]],white,pearl,cool)
  // The forward observation blister sits proud of the sloping tower.
  h.hull(0,[[-88,12,40,47],[-74,20,40,50],[-49,23,38,48],[-31,15,38,44],[-19,6,39,43]],white,pearl,slate)
  h.hull(0,[[-60,18,44,52],[-42,19,43,52],[-30,15,43,51],[-18,6,42,49]],rubber,black)
  h.hull(0,[[-66,16,51,55],[-49,20,51,57],[-30,16,49,55],[-17,6.5,48,51]],pearl,white,cool)
  h.hull(0,[[-87,6,43,57],[-74,9,46,62],[-56,8,47,59],[-47,5,50,56]],pearl,white)
  h.hull(0,[[-80,4,59,61],[-73,6,60,63],[-56,4,58,60]],edge,cool)
  h.hull(0,[[-49,7,55,58],[-43,9,55,59],[-28,5,53,56],[-23,3,51,54]],white,cool)
  h.bar([0,-78,60],[0,-78,72],1.4,rubber,.38)
  h.bar([-9,-78,65],[9,-78,65],.86,pearl)
  lights.bar([0,-78,71.9],[0,-78,73],.56,red)
  for(const s of [-1,1]){
    // Recessed glazing under an overhanging brow, including the side panes.
    for(let i=0;i<6;i++){
      const glass:Surface=(u,v)=>{
        const d=i+u
        if(d<=1)return [s*(.2+5.8*d),-17.85,44+v]
        if(d<=4)return [s*(6+3*(d-1)),-18-4*(d-1)+.28,44+v+(d-1)*.27]
        return [s*(15.22+2*(d-4)),-30-6*(d-4),44.8+v]
      }
      lights.quad(i===0?0x51d1ea:0x237eb2,glass,.065,.22,.86,3.22)
      lights.quad(ice,(u,v)=>{
        const p=glass(u,v)
        p[0]+=.06*s;p[1]+=.09
        return p
      },.065,2.96,.86,.48)
    }
    h.bar([s*15,-64,43],[s*26,-64,43],11,red,8.4,20)
    h.bar([s*26,-64,43],[s*29,-64,43],7,black,5.6,20)
    h.bar([s*28,-64,43],[s*32,-64,43],5,edge,3.4,18)
    h.bar([s*31,-64,43],[s*34,-64,43],2.9,brass,2.5)
    // Folded gold antenna blades with a darker return along the lower edge.
    const blade=(a:Point,b:Point,c:Point,d:Point)=>{
      h.face(gold,a,b,c)
      h.face(brass,a,c,d)
    }
    blade([s*31,-63,44],[s*40,-61,44],[s*48,-57,38],[s*37,-61,39])
    blade([s*31,-64,45],[s*30,-66,51],[s*42,-68,57],[s*36,-66,47])
    blade([s*32,-63,43],[s*36,-60,40],[s*38,-58,32],[s*33,-62,37])
    h.hull(s*20,[[-91,1,48,55],[-73,3,45,56],[-57,3.7,44,53],[-48,2.4,44,49]],red,crimson,wine)
    h.bar([s*20,-65,52],[s*22,-107,61],1.64,red,.32)
    h.bar([s*18,-55,46],[s*19,-94,45],1.5,crimson,.3)
    h.bar([s*19,-51,42],[s*19,-36,42],3,blue,2)
    lights.bar([s*19,-36,42],[s*19,-35.6,42],1.2,ice)
    blade([s*1,-43,57],[s*5,-44,63],[s*22,-51,69],[s*10,-45,59])
    blade([s*1,-43,58],[s*3,-42,62],[s*11,-43,64],[s*5,-43,58])
    h.bar([s*5,-76,58],[s*7,-82,70],.76,slate,.2)
    lights.bar([s*7,-82,70],[s*7,-82,71],.51,amber)
    // Service spine and paired portholes above the centreline hatch.
    const tower:Surface=(x,y)=>[s*x,y,17.13+(5-y)*14/30]
    h.line(seam,tower,10,-23,9,-4,.46)
    h.line(edge,tower,2,-19,2,-4,.42)
    for(let i=0;i<4;i++){
      const y=-7-i*5.2,z=17+(5-y)*14/30
      h.bar([s*6,y,z-.24],[s*6,y-.66,z+1.21],1.68,rubber,1.52,10)
      lights.bar([s*6,y-.66,z+1.21],[s*6,y-.77,z+1.39],.87,ice,.84)
    }
  }
  // Aft observation deck, screened equipment room and navigation array.
  h.hull(0,[[-92,9,43,48],[-84,13,41,49]],pearl,cool,seam)
  for(let i=-2;i<=2;i++){
    h.bar([i*3.3-1.26,-92.16,46],[i*3.3+1.26,-92.16,46],1.09,rubber)
    lights.bar([i*3.3-1.07,-93.25,46],[i*3.3+1.07,-93.25,46],.63,ice)
  }
  h.hull(0,[[-85,9.5,28,39],[-81,11,25,40]],slate,rubber)
  for(let j=0;j<4;j++)h.bar([-8,-85,30+j*2.4],[8,-85,30+j*2.4],.69,edge)
  h.bar([0,-45,54],[0,-44,61],3.5,red,1.87)
  lights.bar([0,-41.9,58],[0,-41.4,58],1.14,ice)
}

// Clustered drives. Each bell has an open, faceted skirt, a recessed
// luminous throat and vanes between the two rims, all in the hull batches.
function engine(h:Panels,lights:Panels,x:number,y:number,z:number,r:number) {
  const ring=(i:number,depth:number,radius:number):Point=>{
    const a=i*Math.PI/10
    return [x+r*radius*Math.cos(a),y-r*depth,z+r*radius*Math.sin(a)]
  }
  h.bar([x,y+3,z],[x,y-r*.47,z],r,rubber,r*.92,20)
  for(let i=0;i<20;i++){
    const wall=(d:number,w:number,e:number,v:number,c:number)=>{
      h.face(c,ring(i,d,w),ring(i+1,d,w),ring(i+1,e,v),ring(i,e,v))
    }
    wall(.38,.89,1.08,1,i%2 ? seam : slate)
    wall(1.08,1,1.28,.98,cool)
    wall(1.28,.98,1.29,.85,rubber)
    wall(1.29,.85,.71,.7,i%2 ? black : cobalt)
    wall(.71,.7,.52,.57,blue)
    lights.face(0x319cee,ring(i,.54,.6),ring(i+1,.54,.6),ring(i+1,.49,.44),ring(i,.49,.44))
    lights.face(ice,ring(i,.49,.44),ring(i+1,.49,.44),[x,y-r*.49,z])
  }
}

export function buildArchangel(){
  const root=new Group(),h=new Panels(),lights=new Panels()
  root.name='Archangel'
  h.hull(0,[[-178,33,-12,6],[-154,45,-23,13],[-94,40,-31,15],[-41,38,-32,12],
    [18,34,-30,9],[52,31,-31,7],[76,22,-25,6],[88,13,-20,4],[93,6,-14,3]],pearl,white,slate)
  h.hull(0,[[-146,31,-31,-10],[-95,39,-37,-12],[-45,28,-42,-15],[18,25,-43,-17],
    [56,23,-42,-15],[78,16,-34,-13],[92,8,-24,-8]],red,crimson,wine)
  h.hull(0,[[-157,33,10,17],[-117,36,12,21],[-91,33,12,21],[-70,24,9,15]],white,pearl)
  h.hull(0,[[-141,19,18,23],[-123,23,19,25],[-97,20,19,24],[-86,12,16,21]],slate,black)
  h.hull(0,[[-139,16,22,24],[-117,20,23,26],[-96,15,22,25]],grey,lilac)
  h.hull(0,[[-19,21,9,14],[6,29,8,16],[48,30,6,14],[71,22,4,10],[84,13,2,8],[89,6,1,7]],white,pearl,cool)
  h.hull(0,[[-9,15,13,18],[12,23,13,20],[45,24,10,18],[57,20,8,17],[69,12,7,14],[72,5,7,12]],black,slate)
  h.hull(0,[[-7,13,17,19],[11,20,18,22],[42,22,16,21],[57,18,15,19],[66,11,13,16],[69,4,11,15]],lilac,grey)
  foredeck(h,lights)
  missileBays(h,lights)
  for(const s of [-1,1]){
    catapult(h,lights,s)
    turbine(h,lights,s)
    const mirror=(pts:Pair[]):Pair[]=>pts.map(([a,b])=>[a*s,b])
    h.panel(mirror([[14,8],[31,34],[55,-16],[85,-39],[96,-94],[85,-133],[35,-122],[19,-85]]),-12,17,cool,slate)
    h.panel(mirror([[18,-68],[65,-38],[88,-74],[85,-125],[45,-117]]),5,6,pearl,edge)
    h.panel(mirror([[41,-80],[68,-62],[78,-81],[77,-109],[43,-102]]),11,1,white,edge)
    h.hull(s*32,[[-109,5,8,15],[-80,9,5,20],[-58,8,7,22],[-36,6,6,15]],white,pearl,cool)
    h.hull(s*33,[[-32,7,-3,11],[9,10,-2,16],[61,7,0,12],[85,4,1,9],[93,1,3,7]],white,pearl,cool)
    // Protective sleeves around the paired bow guns.
    for(const x of [30,34]){
      const at=(y:number):Point=>[s*x,y,16-(y-31)*.109]
      h.bar(at(32),at(77),1.62,seam,1.15)
      h.bar(at(34),at(48),1.94,white,1.79)
      h.bar(at(49),at(62),1.73,cool,1.54)
      h.bar(at(71),at(77),1.44,slate,1.29)
      h.bar(at(76),at(77.15),1.4,edge,1.37)
      h.bar(at(77.15),at(77.27),1.01,black)
    }
    for(const y of [-107,-42]){
      const x=s*(y===-107?32:27)
      h.bar([x,y,12],[x,y,18],6.5,seam,5.4,16)
      h.hull(x,[[y-7,4,17,20],[y-3,5,17,23],[y+6,4,17,22]],pearl,cool)
      for(const a of [-1,1])h.bar([x+a*2,y+4,20],[x+a*2,y+23,20],1.08,slate,.77)
    }
    // Side-by-side main engines, the two outboard nacelles and verniers.
    h.hull(s*20,[[-178,21,-16,11],[-166,23,-19,10],[-152,22,-22,11]],pearl,cool,slate)
    h.hull(s*91,[[-185,11.2,-10,12],[-174,13.6,-11,14],[-165,16,-12,16],[-149,17,-16,15]],cool,pearl,slate)
    engine(h,lights,s*10.8,-178,-4,10.35)
    engine(h,lights,s*31,-178,-4,9.45)
    engine(h,lights,s*91,-185,.5,10.8)
    for(const v of [-1,1])engine(h,lights,s*(54+v*5.45),-134,-3,4.8)
    h.hull(s*54,[[-134,11.8,-10,6],[-123,12.6,-11,7],[-115,14,-12,7],[-105,14,-11,9]],pearl,edge,slate)
    for(let i=0;i<5;i++){
      h.bar([s*(6+6*i),-178.1,9],[s*(9+6*i),-178.1,9],.91,rubber)
      lights.bar([s*(6+6*i),-178.9,9],[s*(9+6*i),-178.9,9],.43,i===2?amber:ice)
    }
    for(let k=0;k<8;k++){
      h.bar([s*53,-68-k*3.6,10],[s*71,-75-k*3.6,13],.64,seam)
      lights.bar([s*26,-158+k*3,17],[s*28,-158+k*3,17],.47,ice)
    }
  }
  bridge(h,lights)
  const rails=[-1,1].map(s=>{
    const sled=new Group(),bed=new Panels(),strip=new Panels()
    sled.name=s<0?'Port catapult':'Starboard catapult'
    bed.hull(0,[[-11,9,0,.86],[-8,12,0,1.1],[8,12,0,1.1],[11,8,0,.86]],slate,rubber)
    for(const sign of [-1,1]){
      // Left and right foot pads run parallel to the rail
      bed.hull(4.35*sign,[[-6,2.7,1,1.3],[6,2.7,1,1.3]],rubber)
      bed.hull(3.95*sign,[[-5.7,2.25,1.28,1.34],[5.7,2.25,1.28,1.34]],black)
      // Insulated tread pads, actuator channels and sliding stop housings.
      for(const a of [-1,1]){
        const u=sign*4.35+a*2.4
        bed.bar([u,-5.6,1.25],[u,5.6,1.25],.15,edge)
      }
      for(let i=0;i<6;i++){
        const y=-5+i*2
        bed.quad(seam,(u,v)=>[u,v,1.36],sign*3.95-1.93,y,3.86,.42)
        bed.quad(black,(u,v)=>[u,v,1.14],sign*8.66-.73,y,.99,.98)
      }
      bed.hull(sign*10.2,[[-8,1.26,0,1.43],[8,1.26,0,1.43]],seam,rubber)
      for(const a of [-8,8]){
        bed.bar([sign*2,a,1.18],[sign*8,a,1.18],.48,black)
        strip.bar([sign*2.4,a,1.36],[sign*7.6,a,1.36],.32,0xffffff)
      }
      for(let j=0;j<5;j++)strip.bar([sign*10,-6+j*2.8,1.48],[sign*11,-5+j*2.8,1.48],.38,0xffffff)
    }
    const signals=strip.mesh('Catapult status',true)
    sled.add(bed.mesh('Launch shoe'),signals)
    const locks=[-1,1].map(sign=>{
      const claw=new Panels()
      claw.hull(0,[[-5,.83,1,2],[-3,1.12,1,3.5],[3,1.12,1,3.5],[5,.83,1,2]],gold,brass)
      for(const y of [-2.5,-.6,1.3]){
        claw.quad(rubber,(u,v)=>[u,v,3.53],-.82,y,1.64,.86)
      }
      const guard=claw.mesh('Boot stop')
      guard.position.x=sign*6.45
      sled.add(guard)
      return guard
    })
    const guides=guideLights(s*TRACK_X)
    const guns=battery(h,s*TRACK_X,s)
    root.add(sled,guides.lights,guns.turret)
    return {s,sled,locks,signals,guides,guns}
  })
  root.add(h.mesh('Armour'),lights.mesh('Guidance and engines',true))
  return {root,rails,dispose(){
    root.removeFromParent()
    root.traverse(child=>{if(child instanceof Mesh){child.geometry.dispose();child.material.dispose()}})
  }}
}
