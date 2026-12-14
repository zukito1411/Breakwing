import { HullLoft } from './hullLoft'
import { buildFlightDetails } from './flightHullDetail'

const silver=0xc6d4e5, brass=0xf1af4f, ceramic=0xe0e7ef, crimson=0xd9243c

// Fittings for the four lander GLBs and two cruise models only.
export function sculptFlight(key:string,deck:(x:number,y:number)=>number) {
  const base=buildFlightDetails(key,deck)
  if(!base)return
  const loft=new HullLoft(deck,base)
  const elite=key.endsWith('Elite')
  if(key.startsWith('coreLander')) {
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
