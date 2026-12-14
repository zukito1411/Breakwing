import { HullLoft, type Station } from './hullLoft'
import { buildFlightDetails } from './flightHullDetail'

type Airframe = {
  shell:number; stripe:number; edge:number; light:number
  chine:Station[]; wing:Station[]
  nacelle?:Station[]; fin?:Station[]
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
    fin:[[34,-48,1,4,13],[37,-78,4,18,15],[41,-99,3,21,14],[45,-114,.4,4,12]],
  },
  fast:{
    shell:0xb3c4d9,stripe:0xe7a323,edge:0x50647b,light:0xff920f,
    chine:[[11,67,2,5,14],[16,43,6,12,23],[21,16,7,14,26],[15,-17,5,9,29],[11,-44,.6,1,28]],
    wing:[[31,34,.6,2,10],[46,24,9,13,6],[74,10,11,10,6],[105,-8,8,7,4],[114,-32,3,6,6],[115,-52,.4,1,8]],
    nacelle:[[24,28,2,4,16],[29,-1,9,15,20],[31,-37,13,17,21],[32,-72,15,14,17],[31,-108,11,10,16],[31,-116,8,6,14]],
    fin:[[44,-28,1,4,9],[48,-51,5,13,8],[48,-87,4,16,9],[45,-106,1,6,7]],
  },
  gatling:{
    shell:ceramic,stripe:crimson,edge:0x8ea1b4,light:0xff5123,
    chine:[[9,68,1,3,17],[17,49,8,9,25],[21,19,10,12,29],[19,-25,6,9,30],[14,-56,1,1,28]],
    wing:[[31,24,1,6,13],[49,8,11,13,6],[81,-12,11,9,4],[97,-25,8,7,4],[104,-68,1,2,5]],
    nacelle:[[25,20,1,4,29],[30,-9,12,12,27],[31,-46,15,16,22],[28,-83,13,13,16],[27,-113,8,6,12]],
    fin:[[39,-29,1,2,18],[44,-57,5,16,14],[47,-82,4,23,11],[48,-106,.5,2,10]],
  },
  laser:{
    shell:0xd4ecf7,stripe:0x17d7e4,edge:0x2d657c,light:0x22fff6,
    chine:[[3,115,.5,1,10],[12,84,5,7,14],[20,51,7,13,13],[15,13,6,10,18],[10,-33,1,2,16]],
    wing:[[27,72,.6,2,5],[36,36,7,9,6],[52,-5,13,11,6],[77,-52,13,8,5],[99,-97,7,5,4],[111,-126,.3,2,6]],
    nacelle:[[31,16,.6,4,8],[42,-25,8,12,8],[48,-67,13,16,10],[49,-96,12,13,14],[49,-116,8,5,13]],
    fin:[[16,-39,1,3,13],[20,-64,4,16,13],[21,-94,3,21,11],[21,-126,.3,1,9]],
  },
  dreadnought:{
    shell:0x3e5271,stripe:0xffba49,edge:0x95a5bd,light:0xff8624,
    chine:[[3,125,.7,2,11],[16,89,8,11,15],[29,51,12,16,18],[25,12,10,13,23],[21,-38,6,10,22],[14,-95,1,4,18]],
    wing:[[39,28,1,2,12],[55,-3,12,13,6],[82,-23,15,10,5],[118,-39,11,9,4],[125,-64,6,7,5],[129,-94,.4,2,7]],
    nacelle:[[32,36,2,3,17],[39,9,12,14,14],[44,-39,14,17,9],[47,-91,13,11,9],[51,-126,2,7,9]],
    fin:[[45,-57,2,2,15],[50,-86,5,20,14],[57,-111,3,18,13],[64,-130,.5,1,10]],
  },
  spaceEt:{
    shell:ceramic,stripe:0x289bef,edge:0x88b9ea,light:0x44dfff,
    chine:[[4,116,.5,1,10],[10,68,5,7,11],[17,31,7,11,15],[19,-19,5,10,16],[13,-58,.5,2,18]],
    wing:[[17,58,1,3,11],[29,25,9,10,6],[55,-13,13,11,6],[86,-49,11,7,5],[103,-74,5,5,6],[108,-96,1,2,7]],
    nacelle:[[23,8,.5,2,13],[27,-25,10,13,10],[30,-63,13,15,10],[30,-104,11,10,11],[30,-116,8,6,12]],
    fin:[[92,-82,1,2,6],[100,-72,4,10,8],[104,-56,3,12,7],[104,-42,.3,1,8]],
  },
  xwing:{
    shell:0xd5dce4,stripe:crimson,edge:0x6c7d8e,light:0xff4354,
    chine:[[4,111,.5,2,12],[9,59,4,5,13],[14,23,5,11,14],[14,-6,4,8,18],[10,-34,.4,2,18]],
    wing:[[26,-10,1,1,22],[43,-22,9,6,23],[72,-31,10,7,35],[97,-37,8,5,46],[107,-43,1,2,51]],
    nacelle:[[20,-5,6,5,20],[24,-19,10,11,22],[24,-46,11,10,21],[24,-70,9,7,19],[24,-82,5,4,18]],
  },
  mesiah:{
    shell:0x405e8b,stripe:brass,edge:0x97abc6,light:0x36d5ff,
    chine:[[4,117,.4,1,11],[13,88,6,9,12],[22,58,8,12,14],[21,21,9,14,18],[15,-9,6,12,20],[14,-55,1,3,19]],
    wing:[[34,44,1,3,9],[47,13,9,13,7],[68,-14,13,12,6],[99,-39,11,9,4],[110,-70,5,7,5],[113,-98,.5,2,8]],
    nacelle:[[27,57,1,3,12],[31,19,10,14,13],[30,-31,12,15,14],[25,-73,10,12,14],[25,-113,5,5,10]],
    fin:[[34,-54,.5,1,11],[43,-75,7,11,7],[62,-99,7,16,7],[74,-132,.4,1,10]],
  },
  mesiahRaptor:{
    shell:0x465679,stripe:0xd72639,edge:0x8499bd,light:0xf72931,
    chine:[[3,122,.3,2,12],[13,82,6,11,13],[20,42,7,12,22],[18,8,9,12,24],[12,-49,1,4,23]],
    wing:[[32,52,1,3,12],[46,17,9,11,7],[78,-23,15,11,6],[102,-59,10,9,5],[121,-102,6,8,5],[123,-127,.4,2,8]],
    nacelle:[[25,43,1,3,20],[32,4,9,13,17],[31,-49,12,17,15],[27,-95,8,9,13],[25,-109,1,2,7]],
    fin:[[32,-38,1,2,15],[35,-70,5,21,17],[38,-97,3,24,15],[43,-119,.5,2,10]],
  },
}

export function sculptFlight(key:string,deck:(x:number,y:number)=>number) {
  const base=buildFlightDetails(key,deck)
  if(!base)return
  const loft=new HullLoft(deck,base)
  const design=designs[key.replace(/Elite$/,'').replace(/(Black|White)$/,'')]
  const elite=key.endsWith('Elite')
  if(design) {
    const {chine,wing,nacelle,fin,light,stripe}=design
    const white=key.includes('White')
    const body=white?ceramic:design.shell,edge=white?0x8298bb:design.edge
    const accent=elite?0xffc459:stripe
    loft.sweep(chine,body,accent,'foil')
    loft.sweep(wing,body,stripe,'foil')
    if(fin)loft.sweep(fin,elite?accent:edge,stripe,'tine')
    if(nacelle) {
      loft.sweep(nacelle,body,accent,'cowl')
      const [x,y,w,h,seat]=nacelle[2]
      loft.lens(x,y+2,w*.54,w*.81,3,light,accent,'port',true,(seat??0)+h*.85)
    }
    // The elite wing has a second raised spar along its trailing edge.
    if(elite)loft.sweep(wing.map(([x,y,w,h,z])=>[x,y-w*1.14,w*.34,h*.73,z]),edge,accent,'keel',true,3)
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
