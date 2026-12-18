import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, ShapeUtils, Vector2, Vector3,
} from 'three'

// Metres in the launch frame. +Y is the bow, +Z is up. Both bow tracks
// follow the same shallow slope, including the sled and the pilot's boots.
export const TRACK_X = 58
export const trackZ = (y:number) => 19 - .1*y
export const TRACK_ANGLE = -Math.atan(.1)
type Point = [number,number,number]
type Pair = [number,number]
type Station = [y:number, halfWidth:number, bottom:number, top:number, offset?:number]

const white=0xf0f5fa, pearl=0xdce6ef, cool=0xbacbdb, seam=0x54667e, edge=0x95aac2
const slate=0x45516b, rubber=0x202b43, black=0x0b1426, blue=0x214591, cobalt=0x173470
const grey=0xa9abc2, lilac=0xc2c4d6, red=0xda2737, crimson=0xb11229, wine=0x711025
const brass=0xb4771f, gold=0xffbf3f, ice=0x96f5ff, amber=0xffb336

// Batch the armour and the self-lit apertures separately. The hard edges
// between adjacent sections are the hull's chines and panel bevels.
class Panels {
  private xyz:number[]=[]
  private rgb:number[]=[]
  private tint=new Color()
  private vertex(p:Point) {
    this.xyz.push(...p)
    this.rgb.push(this.tint.r,this.tint.g,this.tint.b)
  }
  face(color:number,a:Point,b:Point,c:Point,d?:Point) {
    this.tint.setHex(color)
    this.vertex(a); this.vertex(b); this.vertex(c)
    if(d){this.vertex(a); this.vertex(c); this.vertex(d)}
  }
  // Closed sections run aft to fore. The upper bevel leaves a flat deck.
  hull(x:number, stations:Station[], top:number, side=top, base=side, bevel=.26) {
    let prev:Point[]=[]
    for(const [y,w,lo,hi,dx=0] of stations) {
      const a=x+dx,h=hi-lo,b=Math.min(w*bevel,h*.34)
      const ring:Point[]=[
        [a-w+b,y,hi],[a+w-b,y,hi],[a+w-b*.24,y,hi-b*.46],
        [a+w,y,hi-b*1.15],[a+w*.95,y,lo+h*.24],[a+w*.73,y,lo],
        [a-w*.73,y,lo],[a-w*.95,y,lo+h*.24],[a-w,y,hi-b*1.15],[a-w+b*.24,y,hi-b*.46],
      ]
      for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length
        if(prev.length)this.face(i===0?top:i>=4&&i<=6?base:side,prev[i],prev[j],ring[j],ring[i])
        else this.face(base,[a,y,(hi+lo)*.5],ring[j],ring[i])
      }
      prev=ring
    }
    for(let i=1;i<prev.length-1;i++)this.face(side,prev[0],prev[i],prev[i+1])
  }
  // Extrude a plan or side profile. Triangulation also handles the hook
  // under each turbine and the notched trailing edge of a stabilizer.
  panel(outline:Pair[], at:number, depth:number, color:number, rim=color, vertical=false) {
    const point=([u,v]:Pair,d:number):Point=>vertical?[d,u,v]:[u,v,d]
    const face=outline.map(p=>point(p,at+depth)),back=outline.map(p=>point(p,at))
    for(const [a,b,c] of ShapeUtils.triangulateShape(outline.map(p=>new Vector2(...p)),[])){
      this.face(color,face[a],face[b],face[c])
      this.face(color,back[c],back[b],back[a])
    }
    for(let i=0;i<outline.length;i++){
      const j=(i+1)%outline.length
      this.face(rim,back[i],back[j],face[j],face[i])
    }
  }
  bar(a:Point,b:Point,r:number,color:number,end=r,n=8) {
    const from=new Vector3(...a),axis=new Vector3(...b).sub(from).normalize()
    const u=new Vector3(0,0,1)
    if(Math.abs(axis.z)>.95)u.set(1,0,0)
    u.cross(axis).normalize()
    const v=new Vector3().crossVectors(axis,u)
    let prev:Point=a,last:Point=b
    for(let i=0;i<=n;i++){
      const t=2*Math.PI*i/n,cs=Math.cos(t),sn=Math.sin(t)
      const point=(p:Point,w:number):Point=>[p[0]+w*(cs*u.x+sn*v.x),p[1]+w*(cs*u.y+sn*v.y),p[2]+w*(cs*u.z+sn*v.z)]
      const p=point(a,r),q=point(b,end)
      if(i){ this.face(color,prev,p,q,last); this.face(color,a,p,prev); this.face(color,b,last,q) }
      prev=p;last=q
    }
  }
  // Sloped catapult panels share the exact plane of the moving shoes.
  strip(x:number,w:number,y:number,to:number,z:number,color:number) {
    this.face(color,[x-w,y,trackZ(y)+z],[x+w,y,trackZ(y)+z],[x+w,to,trackZ(to)+z],[x-w,to,trackZ(to)+z])
  }
  mesh(name:string,lit=false){
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(this.xyz,3))
    geometry.setAttribute('color',new Float32BufferAttribute(this.rgb,3))
    geometry.computeVertexNormals()
    const opts={vertexColors:true,side:DoubleSide}
    const mat=lit?new MeshBasicMaterial({...opts,toneMapped:false}):
      new MeshStandardMaterial({...opts,metalness:.27,roughness:.54})
    const mesh=new Mesh(geometry,mat)
    mesh.name=name
    return mesh
  }
}

function catapult(h:Panels,lights:Panels,s:number) {
  const x=s*TRACK_X
  // Red keel, rounded dark prow and the white upper cheeks of the two legs.
  h.hull(x,[[-69,13,-17,0],[-44,24,-25,4],[2,27,-34,2],[62,24,-31,-2],
    [134,21,-27,-5],[170,17,-20,-7],[193,9,-14,-8]],red,crimson,wine)
  h.hull(x,[[-65,14,-7,12],[-45,24,-8,22],[-12,29,-7,28],[13,30,-7,27],
    [30,29,-9,16],[79,26,-10,11.1],[145,24,-11,4.5],[177,23,-10,1.3],
    [192,21,-9,-1],[201,17,-8,-2],[207,10,-7,-3],[209,2,-6,-3]],white,pearl,cool,.32)
  h.hull(x,[[120,22,-15,-10],[143,24,-15,-6],[168,24,-14,-4],[184,23.8,-14,-2],
    [196,21,-13,-1.5],[205,16,-12,-2],[210,9,-10,-3],[212,2,-8,-4]],slate,rubber,black,.35)
  // Shoulder cap with an inset lavender service hatch and dark seal.
  h.hull(x,[[-46,15,20,24],[-34,21,21,28],[2,22,25,31],[17,18,22,30],[23.18,9,19,27]],rubber,slate)
  h.hull(x,[[-44,14,23,26],[-32,19,24,30],[0,19.8,26,32.5],[15,16.5,24,31],[21,9,23,28]],grey,lilac,seam)
  h.hull(x,[[-37,10,28,30],[-32,12,29,31],[1,12,30,33],[8,8,30,32.5]],lilac,edge)
  for(const sign of [-1,1]){
    const a=x+sign*13.7
    h.bar([a,-32,30.2],[a,8,32],.47,seam)
    h.bar([a,-31,30.8],[a,-20,31.5],.67,white)
    const lip=x+sign*17
    h.bar([lip,22,25],[lip,31,18],.86,edge)
  }
  // Recessed opening behind the launch rail, with a segmented blast door.
  h.hull(x,[[23,18,14,27],[26,16.5,14,26],[27,15,15,25]],cool,white)
  h.hull(x,[[27.1,14.6,15.5,24.5],[27.6,14.1,15.5,24.1]],black)
  for(let j=-3;j<=3;j++){
    h.bar([x+j*3.8,27.7,16.2],[x+j*3.8,27.7,22.8],.24,slate)
    lights.bar([x+j*3.8-1.25,27.8,23],[x+j*3.8+1.25,27.8,23],.26,amber)
  }
  // Rounded track tip and a fine, split centre line.
  const end:Pair[]=[[25,17.4],[67,16.8],[141,16],[171,15.6],[183,14.5],[190,12],[195,8],[198,2]]
  for(let j=1;j<end.length;j++){
    const [a,w]=end[j-1],[b,v]=end[j]
    for(const [inset,z,c] of [[0,.14,slate],[.7,.22,lilac],[1.35,.26,grey]]){
      h.face(c,[x-w+inset,a,trackZ(a)+z],[x+w-inset,a,trackZ(a)+z],
        [x+v-inset,b,trackZ(b)+z],[x-v+inset,b,trackZ(b)+z])
    }
  }
  h.strip(x,1.45,28,193,.32,seam)
  h.strip(x,.86,28,193,.36,black)
  h.strip(x,.16,28,193,.40,edge)
  for(const sign of [-1,1]){
    h.strip(x+sign*10,.25,29,175,.34,slate)
    h.strip(x+sign*10.5,.24,29,175,.35,lilac)
    for(let i=0;i<12;i++){
      const a=32+i*12.5
      const rail=x+sign*12.8
      h.strip(rail,.78,a,a+5,.36,seam)
      lights.strip(rail,.37,a+.6,a+4.4,.42,i%4===0?amber:ice)
      h.strip(x+sign*6,.9,a,a+.29,.4,white)
      // Serrated tie-downs, hatch seams and service panels along each track.
      h.strip(x+sign*8,.26,a+.55,a+1.8,.39,seam)
      h.strip(x+sign*8,.26,a+2.15,a+3.4,.39,seam)
      if(i%3===0)h.strip(x+sign*6.1,4.1,a+5,a+5.25,.38,edge)
    }
    for(const y of [58,112,154]){
      const station=x+sign*5.5
      h.strip(station,2.3,y,y+5.7,.32,seam)
      h.strip(station,2,y+.28,y+5.4,.37,grey)
      for(let j=0;j<4;j++)h.strip(station,1.3,y+1.25+j*.86,y+1.59+j*.86,.44,slate)
    }
    for(const y of [30,98,151,181]){
      const w=y>179?12:15
      h.strip(x+sign*(w+2)/2,(w-2)/2,y,y+.36,.41,seam)
    }
  }
  for(const a of [44,105,161]){
    for(const sign of [-1,1]){
      const line=(u:number,v:number):Point=>[x+sign*u,v,trackZ(v)+.5]
      h.bar(line(2,a+4),line(6,a),.34,white)
    }
  }
  for(const sign of [-1,1]){
    const a=x+sign*28.9
    for(const y of [-24,-5,12]){
      const b=a-sign*(y<-8?1.4:0)
      h.panel([[y,-.5],[y+10,1],[y+11,11],[y+3,12]],b,sign*.55,slate,edge,true)
      for(let i=0;i<4;i++)h.bar([b+sign*.65,y+3,2+i*2.3],[b+sign*.65,y+9,3+i*2.3],.58,edge)
    }
    for(const y of [22,49,87,128]){
      const b=x+sign*(y<30?29:y<70?27.9:y<100?25.85:24.85)
      h.bar([b,y,-7],[b,y+2,trackZ(y)-4],.19,seam)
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
  h.bar([155*s,-17,-22],[161*s,-31,-19],.92,red,.08)
  lights.bar([156*s,-19,-19],[157*s,-18,-19],.62,s<0?0xff4e43:0x63ffb6)
  h.hull(x,[[-183,7,-5,7],[-166,16,-12,18],[-129,19,-19,22],[-85,23,-24,21],
    [-59,18,-22,14],[-37,10,-20,1,-s*6],[-16,4,-19,-12,-s*15]],pearl,cool,slate)
  const outer=x+17*s
  h.panel([[-141,-9],[-122,-21],[-76,-25],[-50,-20],[-19,-14],[-33,-7],[-55,-9],[-74,0],[-85,20],[-97,21],[-88,-4],[-101,-13]],outer,-s*18,crimson,red,true)
  h.panel([[-164,7],[-129,23],[-83,22],[-75,7],[-88,-14],[-116,-18],[-144,-10]],outer,s*3,pearl,cool,true)
  // Large inset blue circular drive covers.
  for(const [d,r,c] of [[0,18.7,slate],[2,17.6,cobalt],[3,15.7,blue],[4,12.3,rubber],[5,11.4,grey],[6,10,slate],[6.4,8.8,seam]]){
    h.bar([outer+s*d,-108,1],[outer+s*(d+2),-108,1],r,c,r-.55,36)
  }
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5, y=-108+14*Math.cos(a),z=1+14*Math.sin(a)
    h.bar([outer+5*s,y,z],[outer+6*s,y,z],.44,cool)
  }
  // High, knife-edged fins and blue-tipped twin tail booms.
  const fin:Pair[]=[[-201,77],[-186,58],[-132,16],[-88,9],[-84,20],[-103,31],[-173,71],[-192,77]]
  h.panel(fin,x-2.4*s,4.8*s,white,cool,true)
  h.panel([[-191,74],[-168,67],[-108,29],[-126,33],[-179,66]],x+2.5*s,.38*s,grey,seam,true)
  h.bar([x+3*s,-179,66],[x+3*s,-129,35],.48,slate)
  h.bar([x,-95,25],[x,-134,49],1.08,white,.65)
  h.panel([[-95,29],[-83,20],[-70,-8],[-56,-15],[-40,-14],[-56,-20],[-75,-19],[-96,20]],x-3,6,red,crimson,true)
  h.hull(x,[[-212,3,16,21],[-201,8,12,25],[-170,9,9,24],[-145,9,8,24],[-108,6,14,24]],white,pearl,cool)
  h.hull(x,[[-216,2,16,20],[-210,6,14,23],[-199,8.2,11.6,25.5],[-196,8.6,11.7,25.55]],blue,cobalt)
  for(const y of [-193,-182,-171,-160,-149]){
    h.bar([x+9*s,y,12],[x+9*s,y-2,19],.44,seam)
  }
  for(const sign of [-1,1]){
    const a=x+sign*2.9
    h.bar([a,-157,60],[a+sign*2,-157,60],4.7,brass,4.3,16)
    lights.bar([a+sign*2,-157,60],[a+sign*2.25,-157,60],3.3,gold,3,16)
  }
  // The forward wing station carries a short, upturned red-tipped fin.
  const f=s*83
  h.panel([[-46,8],[-49,41],[-42,46],[-38,26],[-30,9]],f,2*s,pearl,cool,true)
  h.panel([[-50,11],[-51,43],[-48,48],[-42,48],[-42,43],[-46,41],[-44,15]],f-.5*s,3*s,red,crimson,true)
  h.bar([f,-43,47],[f,-58,48],.87,red,.08)
  h.bar([f,-45,42],[f,-55,43],.53,seam,.12)
}

function bridge(h:Panels,lights:Panels){
  h.hull(0,[[-93,17,10,25],[-74,23,9,29],[-38,19,13,28],[-4,12,9,14]],red,crimson,wine)
  h.hull(0,[[-84,14,22,41],[-68,18,22,45],[-49,16,20,45],[-25,14,15,31],[5,12,11,17]],white,pearl,cool)
  h.hull(0,[[-88,12,40,47],[-74,20,40,50],[-49,23,38,49],[-30,13,38,47],[-23,5,40,45]],white,pearl,slate)
  h.hull(0,[[-58,15,46,52],[-43,15,44,51],[-29,9,44,49],[-26,3,44,47]],rubber,black)
  h.hull(0,[[-64,16,51,53],[-45,16,50,54],[-31,12,48,52],[-24,4,46.7,50]],white,cool)
  h.hull(0,[[-87,5,43,57],[-74,7,46,60],[-56,6,47,55],[-47,3,48,52]],pearl,white)
  for(const s of [-1,1]){
    h.bar([s*15,-64,41],[s*26,-64,41],10.5,red,8.4,20)
    h.bar([s*26,-64,41],[s*29,-64,41],7,black,5.6,20)
    h.bar([s*28,-64,41],[s*32,-64,41],5,edge,3.4,18)
    h.bar([s*31,-64,41],[s*33,-64,41],2.9,brass,2.5)
    h.bar([s*32,-64,41],[s*48,-58,36],3,gold,.16)
    h.bar([s*32,-64,41],[s*40,-68,53],2.1,gold,.2)
    h.bar([s*32,-64,41],[s*37,-60,31],1.9,brass,.16)
    h.bar([s*19,-52,49],[s*21,-103,60],2.1,red,.28)
    h.bar([s*18,-55,46],[s*19,-94,45],1.5,crimson,.3)
    h.bar([s*19,-51,41],[s*19,-39,41],3,blue,1.8)
    h.bar([s*1,-45,53],[s*17,-50,64],2.4,gold,.15)
    h.bar([s*1,-45,53],[s*8,-42,59],1.6,brass,.18)
    for(let i=0;i<4;i++){
      const a=i*3
      lights.bar([s*(1+a),-26.6-a*.87,46],[s*(3.4+a),-28.6-a*.87,46.6],.67,ice)
      h.bar([s*6,-10-i*5,24+i*2.5],[s*6,-12-i*5,25+i*2.5],1.2,slate)
    }
    h.bar([s*4,-76,57],[s*5,-82,69],.65,slate,.2)
    lights.bar([s*5,-82,69],[s*5,-82,70],.45,amber)
  }
  h.bar([0,-46,51],[0,-46,57],2.9,red,1.6)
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
  for(const s of [-1,1]){
    catapult(h,lights,s)
    turbine(h,lights,s)
    const mirror=(pts:Pair[]):Pair[]=>pts.map(([a,b])=>[a*s,b])
    h.panel(mirror([[14,8],[31,34],[55,-16],[85,-39],[96,-94],[85,-133],[35,-122],[19,-85]]),-12,17,cool,slate)
    h.panel(mirror([[18,-68],[65,-38],[88,-74],[85,-125],[45,-117]]),5,6,pearl,edge)
    h.panel(mirror([[41,-80],[68,-62],[78,-81],[77,-109],[43,-102]]),11,1,white,edge)
    h.hull(s*32,[[-109,5,8,15],[-80,9,5,20],[-58,8,7,22],[-36,6,6,15]],white,pearl,cool)
    h.hull(s*33,[[-32,7,-3,11],[9,10,-2,16],[61,7,0,12],[85,4,1,9],[93,1,3,7]],white,pearl,cool)
    h.bar([s*34,31,16],[s*34,77,11],1.7,cool,1.2)
    h.bar([s*30,30,16],[s*30,77,11],1.7,cool,1.2)
    for(const y of [-107,-42]){
      const x=s*(y===-107?32:27)
      h.bar([x,y,12],[x,y,18],6.5,seam,5.4,16)
      h.hull(x,[[y-7,4,17,20],[y-3,5,17,23],[y+6,4,17,22]],pearl,cool)
      for(const a of [-1,1])h.bar([x+a*2,y+4,20],[x+a*2,y+23,20],1.08,slate,.77)
    }
    for(const x of [12,31,90]){
      const y=x===90?-174:-175,z=x===90?1:-4
      for(const [d,r,c] of [[0,10.5,slate],[5,9.8,rubber],[9,9,edge],[10,8,black],[11,6.5,blue]]){
        h.bar([s*x,y-d,z],[s*x,y-d-4,z],r,c,r-.3,20)
      }
      lights.bar([s*x,y-15,z],[s*x,y-15.5,z],5.2,ice,4.7,20)
    }
    for(let k=0;k<8;k++){
      h.bar([s*53,-68-k*3.6,10],[s*71,-75-k*3.6,13],.64,seam)
      lights.bar([s*26,-158+k*3,17],[s*28,-158+k*3,17],.47,ice)
    }
  }
  bridge(h,lights)
  root.add(h.mesh('Armour'),lights.mesh('Guidance and engines',true))
  const rails=[-1,1].map(s=>{
    const sled=new Group(),bed=new Panels(),strip=new Panels()
    sled.name=s<0?'Port catapult':'Starboard catapult'
    bed.hull(0,[[-11,9,0,.86],[-8,12,0,1.1],[8,12,0,1.1],[11,8,0,.86]],slate,rubber)
    for(const sign of [-1,1]){
      // Left and right foot pads run parallel to the rail
      bed.hull(4.35*sign,[[-6,2.7,1,1.3],[6,2.7,1,1.3]],rubber)
      bed.hull(3.95*sign,[[-5.7,2.25,1.28,1.34],[5.7,2.25,1.28,1.34]],black)
      for(const a of [-8,8]){
        bed.bar([sign*2,a,1.18],[sign*8,a,1.18],.48,black)
        strip.bar([sign*2.4,a,1.36],[sign*7.6,a,1.36],.32,0xffffff)
      }
      for(let j=0;j<5;j++)strip.bar([sign*10,-6+j*2.8,1.25],[sign*11,-5+j*2.8,1.25],.38,0xffffff)
    }
    const signals=strip.mesh('Catapult status',true)
    sled.add(bed.mesh('Launch shoe'),signals)
    const locks=[-1,1].map(sign=>{
      const claw=new Panels()
      claw.hull(0,[[-5,.83,1,2],[-3,1.12,1,3.5],[3,1.12,1,3.5],[5,.83,1,2]],gold,brass)
      const guard=claw.mesh('Boot stop')
      guard.position.x=sign*6.45
      sled.add(guard)
      return guard
    })
    root.add(sled)
    return {s,sled,locks,signals}
  })
  return {root,rails,dispose(){
    root.removeFromParent()
    root.traverse(child=>{if(child instanceof Mesh){child.geometry.dispose();child.material.dispose()}})
  }}
}
