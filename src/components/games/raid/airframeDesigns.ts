import { HullLoft, type Station, type Stabilizer, type Plate } from './hullLoft'
import { buildFlightDetails } from './flightHullDetail'

type Airframe = {
  shell:number; stripe:number; edge:number; light:number
  chine:Station[]; wing:Station[]
  nacelle:Station[]; fin?:Stabilizer; winglet?:Stabilizer
  keel:[y:number,halfWidth:number,depth:number][]
  engine:Plate[]
}
const silver=0xc6d4e5, brass=0xf1af4f, ceramic=0xe0e7ef, crimson=0xd9243c
// Sections are measured at the wing root, shoulder, break and tip of the
// individual Blender hulls. Seats are heights in the original 288-unit rig.
const designs:Record<string,Airframe> = {
  rocket:{
    shell:0x416f9e,stripe:brass,edge:silver,light:0x39cafa,
    chine:[[3,122,.6,2,11],[10,86,5,7,13],[18,46,8,11,17],[21,11,7,12,19],[16,-34,3,7,21],[13,-66,.4,1,18]],
    wing:[[24,31,1,4,9],[34,4,9,11,7],[51,-27,12,10,5],[78,-61,10,7,3],[88,-85,6,4,4],[92,-117,.6,2,7]],
    nacelle:[[21,8,.8,2,19],[27,-22,10,14,14],[30,-58,13,14,12],[29,-90,11,10,12],[29,-116,8,5,12]],
    fin:[23,-48,-111,10,51,12,43,24],
    keel:[[113,3,6],[70,9,10],[25,15,14],[-44,15,14],[-82,10,12],[-107,6,7]],
    engine:[[16,46,3,6],[21,15,8,11],[26,-24,11,13],[28,-74,11,13],[29,-101,9,10],[29,-115,7,6]],
  },
  fast:{
    shell:0xb3c4d9,stripe:0xe7a323,edge:0x50647b,light:0xff920f,
    chine:[[11,67,2,5,14],[16,43,6,12,23],[21,16,7,14,26],[15,-17,5,9,29],[11,-44,.6,1,28]],
    wing:[[31,34,.6,2,10],[46,24,9,13,6],[74,10,11,10,6],[105,-8,8,7,4],[114,-32,3,6,6],[115,-52,.4,1,8]],
    nacelle:[[24,28,2,4,16],[29,-1,9,15,20],[31,-37,13,17,21],[32,-72,15,14,17],[31,-108,11,10,16],[31,-116,8,6,14]],
    fin:[29,-43,-117,14,58,18,49,29],
    keel:[[59,7,5],[40,12,10],[14,15,12],[-54,15,12],[-86,10,10],[-108,6,6]],
    engine:[[17,51,3,4],[23,29,8,9],[28,6,11,12],[30,-48,12,12],[31,-82,11,10],[31,-113,7,6]],
  },
  gatling:{
    shell:ceramic,stripe:crimson,edge:0x8ea1b4,light:0xff5123,
    chine:[[9,68,1,3,17],[17,49,8,9,25],[21,19,10,12,29],[19,-25,6,9,30],[14,-56,1,1,28]],
    wing:[[31,24,1,6,13],[49,8,11,13,6],[81,-12,11,9,4],[97,-25,8,7,4],[104,-68,1,2,5]],
    nacelle:[[25,20,1,4,29],[30,-9,12,12,27],[31,-46,15,16,22],[28,-83,13,13,16],[27,-113,8,6,12]],
    fin:[0,-59,-115,24,62,0,33,28],
    keel:[[60,6,6],[40,12,10],[10,16,13],[-66,16,13],[-96,10,10],[-108,5,7]],
    engine:[[16,53,3,5],[24,29,8,10],[28,0,11,12],[28,-56,12,14],[27,-88,10,11],[27,-113,7,6]],
  },
  laser:{
    shell:0xd4ecf7,stripe:0x17d7e4,edge:0x2d657c,light:0x22fff6,
    chine:[[3,115,.5,1,10],[12,84,5,7,14],[20,51,7,13,13],[15,13,6,10,18],[10,-33,1,2,16]],
    wing:[[27,72,.6,2,5],[36,36,7,9,6],[52,-5,13,11,6],[77,-52,13,8,5],[99,-97,7,5,4],[111,-126,.3,2,6]],
    nacelle:[[31,16,.6,4,8],[42,-25,8,12,8],[48,-67,13,16,10],[49,-96,12,13,14],[49,-116,8,5,13]],
    fin:[44,-52,-117,9,49,9,48,21],
    keel:[[113,3,5],[79,9,9],[28,14,12],[-56,14,12],[-88,10,10],[-111,5,6]],
    engine:[[23,44,2,4],[34,12,6,7],[42,-28,9,10],[48,-65,11,11],[49,-95,10,10],[49,-116,7,6]],
  },
  dreadnought:{
    shell:0x3e5271,stripe:0xffba49,edge:0x95a5bd,light:0xff8624,
    chine:[[3,125,.7,2,11],[16,89,8,11,15],[29,51,12,16,18],[25,12,10,13,23],[21,-38,6,10,22],[14,-95,1,4,18]],
    wing:[[39,28,1,2,12],[55,-3,12,13,6],[82,-23,15,10,5],[118,-39,11,9,4],[125,-64,6,7,5],[129,-94,.4,2,7]],
    nacelle:[[32,36,2,3,17],[39,9,12,14,14],[44,-39,14,17,9],[47,-91,13,11,9],[51,-126,2,7,9]],
    fin:[30,-44,-121,11,55,13,44,39],
    keel:[[118,4,7],[83,14,11],[43,20,15],[-42,20,15],[-88,17,13],[-111,9,8]],
    engine:[[25,63,4,6],[32,37,10,11],[37,9,14,14],[41,-51,14,14],[44,-91,11,10],[47,-116,5,5]],
  },
  spaceEt:{
    shell:ceramic,stripe:0x289bef,edge:0x88b9ea,light:0x44dfff,
    chine:[[4,116,.5,1,10],[10,68,5,7,11],[17,31,7,11,15],[19,-19,5,10,16],[13,-58,.5,2,18]],
    wing:[[17,58,1,3,11],[29,25,9,10,6],[55,-13,13,11,6],[86,-49,11,7,5],[103,-74,5,5,6],[108,-96,1,2,7]],
    nacelle:[[23,8,.5,2,13],[27,-25,10,13,10],[30,-63,13,15,10],[30,-104,11,10,11],[30,-116,8,6,12]],
    fin:[0,-58,-116,16,51,0,40,24],
    winglet:[101,-53,-86,4,23,6,22,14],
    keel:[[111,3,6],[64,8,9],[25,12,12],[-42,13,12],[-85,12,13],[-110,5,7]],
    engine:[[16,40,2,5],[21,10,6,8],[27,-24,9,11],[30,-70,11,12],[30,-100,9,9],[30,-116,6,6]],
  },
  xwing:{
    shell:0xd5dce4,stripe:crimson,edge:0x6c7d8e,light:0xff4354,
    chine:[[4,111,.5,2,12],[9,59,4,5,13],[14,23,5,11,14],[14,-6,4,8,18],[10,-34,.4,2,18]],
    wing:[[26,-10,1,1,22],[43,-22,9,6,23],[72,-31,10,7,35],[97,-37,8,5,46],[107,-43,1,2,51]],
    nacelle:[[20,-5,6,5,20],[24,-19,10,11,22],[24,-46,11,10,21],[24,-70,9,7,19],[24,-82,5,4,18]],
    keel:[[116,3,6],[70,6,9],[22,10,12],[-32,11,13],[-81,10,12],[-108,6,8]],
    engine:[[23,-10,6,24,17],[24,-21,10,30,16],[24,-44,11,32,17],[24,-65,10,30,17],[24,-85,7,26,18]],
  },
  mesiah:{
    shell:0x405e8b,stripe:brass,edge:0x97abc6,light:0x36d5ff,
    chine:[[4,117,.4,1,11],[13,88,6,9,12],[22,58,8,12,14],[21,21,9,14,18],[15,-9,6,12,20],[14,-55,1,3,19]],
    wing:[[34,44,1,3,9],[47,13,9,13,7],[68,-14,13,12,6],[99,-39,11,9,4],[110,-70,5,7,5],[113,-98,.5,2,8]],
    nacelle:[[27,57,1,3,12],[31,19,10,14,13],[30,-31,12,15,14],[25,-73,10,12,14],[25,-113,5,5,10]],
    fin:[34,-45,-118,10,50,14,46,32],
    keel:[[116,4,6],[80,11,10],[58,18,15],[-65,19,15],[-97,15,13],[-115,8,8]],
    engine:[[23,61,4,6],[28,39,10,12],[31,1,13,14],[30,-56,13,14],[26,-91,11,11],[25,-113,6,6]],
  },
  mesiahRaptor:{
    shell:0x465679,stripe:0xd72639,edge:0x8499bd,light:0xf72931,
    chine:[[3,122,.3,2,12],[13,82,6,11,13],[20,42,7,12,22],[18,8,9,12,24],[12,-49,1,4,23]],
    wing:[[32,52,1,3,12],[46,17,9,11,7],[78,-23,15,11,6],[102,-59,10,9,5],[121,-102,6,8,5],[123,-127,.4,2,8]],
    nacelle:[[25,43,1,3,20],[32,4,9,13,17],[31,-49,12,17,15],[27,-95,8,9,13],[25,-109,1,2,7]],
    fin:[16,-30,-98,15,55,22,46,26],
    keel:[[117,3,6],[76,10,10],[34,15,13],[-38,17,14],[-83,15,14],[-108,7,7]],
    engine:[[21,55,3,5],[27,22,8,10],[32,-8,12,12],[34,-54,12,13],[29,-86,10,11],[26,-104,5,6]],
  },
}

function airframe(key:string):Airframe|undefined {
  return designs[key.replace(/Elite$/,'').replace(/(Black|White)$/,'')]
}

// Recess the old rounded underside behind the new armor. Each section has a
// flat central floor and two sloping flanks. Keep the depth mapping monotonic
// so the original painted layers retain their order, even at UV splits.
export function shapeUnderbody(key:string,points:Float32Array) {
  const design=airframe(key)
  if(!design)return false
  const {keel}=design
  const nose=keel[0][0],tail=keel[keel.length-1][0]
  // The lower S-foils and all four engine tubes have their own flight axes.
  const beam=design===designs.xwing?12:Math.max(...design.engine.map(([x,,w])=>x+w))
  for(let i=0;i<points.length;i+=3) {
    const x=Math.abs(points[i]),y=points[i+1],depth=-points[i+2]
    if(depth<=3||x>=beam||y>=nose+10||y<=tail-10)continue
    let j=1
    while(j<keel.length-1&&y<keel[j][0])j++
    const [front,w0,d0]=keel[j-1],[rear,w1,d1]=keel[j]
    const t=Math.max(0,Math.min(1,(front-y)/(front-rear)))
    const width=w0+(w1-w0)*t, floor=d0+(d1-d0)*t
    const limit=Math.max(3,floor-3.8-.29*Math.max(0,x-width*.65))
    // Blend back into the nose, exhaust collars and wing skin at the margins.
    const blend=Math.min(1,(nose+10-y)/10,(y-tail+10)/10,(beam-x)/Math.min(6,beam*.2))
    if(depth>limit)points[i+2]+=(depth-limit)*.93*blend
  }
  return true
}

export function sculptFlight(key:string,deck:(x:number,y:number)=>number) {
  const base=buildFlightDetails(key,deck)
  if(!base)return
  const loft=new HullLoft(deck,base)
  const design=airframe(key)
  const elite=key.endsWith('Elite')
  if(design) {
    const {chine,wing,nacelle,fin,winglet,keel,engine,light,stripe}=design
    const white=key.includes('White')
    const body=white?ceramic:design.shell,edge=white?0x8298bb:design.edge
    const accent=elite?0xffc459:stripe
    loft.sweep(chine,body,accent,'foil')
    loft.sweep(wing,body,stripe,'foil')
    loft.sweep(nacelle,body,accent,'cowl')
    const [x,y,w,h,seat]=nacelle[2]
    loft.lens(x,y+2,w*.54,w*.81,3,light,accent,'port',true,(seat??0)+h*.85)
    if(fin)loft.stabilizer(fin,body,accent)
    if(winglet)loft.stabilizer(winglet,body,stripe)
    // The elite wing has a second raised spar along its trailing edge.
    if(elite)loft.sweep(wing.map(([x,y,w,h,z])=>[x,y-w*1.14,w*.34,h*.73,z]),edge,accent,'keel',true,3)
    loft.plate(keel.map(([y,w,d])=>[0,y,w,d]),body,edge,'keel')
    const [fore,fw,fd]=keel[2], [aft,aw,ad]=keel[3]
    // A framed service hatch follows the flat between the two keel breaks.
    loft.plate([[0,fore+10,fw*.28,fd+.35,fd-3],[0,fore,fw*.51,fd+2,fd-1],
      [0,fore*.65+aft*.35,fw*.51,fd+2.6,fd-1],[0,aft,aw*.51,ad+2.6,ad-1],
      [0,aft-7,aw*.35,ad+.4,ad-2]],edge,accent,'hatch')
    loft.plate(engine,body,accent,'engine')
    // Pick up the leading spar on the underside, following the split wing
    // elevation on Crosswing without bridging the gap between its foils.
    loft.plate(wing.map(([x,y,w,h,z=0])=>design===designs.xwing
      ?[x,y-6,w*.92,z+h,z-6]
      :[x,y-5,w*.94,2.5+h*.38,.6]),body,stripe,'wing')
  } else if(key.startsWith('coreLander')) {
    loft.sweep([[7,elite?74:102,1,2,12],[15,52,6,10,16],[20,18,7,13,15],[15,-22,6,9,17],[12,elite?-64:-38,1,2,12]],ceramic,crimson,'foil')
    if(key==='coreLanderElite')
      loft.sweep([[16,26,1,3,10],[31,-4,10,14,6],[47,-38,9,12,5],[48,-69,1,2,7]],ceramic,crimson,'cowl')
    else {
      const span=key==='coreLander'?128:114
      loft.sweep([[19,30,1,5,9],[40,8,7,10,5],[78,-37,elite?12:8,7,4],[span,-86,6,5,4],[span+9,-110,.5,2,6]],ceramic,crimson,'foil')
      if(key.includes('Burning'))
        loft.sweep([[20,9,1,4,7],[56,41,elite?11:6,9,4],[98,76,elite?9:5,6,3],[126,105,.5,2,7]],elite?crimson:ceramic,brass,'foil')
    }
  } else if(key==='graceFlyby') {
    loft.sweep([[16,93,2,2,12],[30,74,12,18,16],[32,19,13,21,14],[34,-46,14,21,13],[33,-106,13,10,15],[32,-132,8,7,15]],silver,brass,'cowl')
    loft.sweep([[0,58,1,2,20],[0,8,10,11,21],[0,-48,12,14,15],[0,-112,2,4,2]],silver,0x45859e,'foil',false)
  } else if(key==='rockyFlyby') {
    for(const side of [-1,1])loft.sweep([[39,137*side,1,3,14],[47,95*side,10,14,14],[52,40*side,12,15,13],[47,8*side,8,10,13]],0xae6540,brass,'cowl')
    loft.lens(37,0,16,20,10,0xff6812,brass,'core',true)
  }
  return loft.build()
}
