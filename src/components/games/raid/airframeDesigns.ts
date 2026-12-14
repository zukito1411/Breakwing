import { HullLoft } from './hullLoft'
import { buildFlightDetails } from './flightHullDetail'

const brass=0xf1af4f, ceramic=0xe0e7ef, crimson=0xd9243c

// Fittings for the four lander GLBs only.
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
  }
  return loft.build()
}
