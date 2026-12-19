import { contacts } from './justiceMotion'
import type { Player } from './types'

export const RAISER_BURST_SECONDS=7
export const RAISER_AUTHORED_BURST_SECONDS=1.58
export const RAISER_TRANS_AM_HP=3
export const RAISER_TRANS_AM_DAMAGE=1.15
const TRANS_AM_SPEED=1.12

export function isRaiserTransAm(pilot: Pick<Player,'visualShipKey'|'hp'>, model=pilot.visualShipKey){
  return model==='ooRaiser' && pilot.hp>0 && pilot.hp<=RAISER_TRANS_AM_HP
}

export function raiserMoveSpeed(pilot: Pick<Player,'visualShipKey'|'hp'>, model=pilot.visualShipKey){
  return isRaiserTransAm(pilot,model)?TRANS_AM_SPEED:1
}

// Give each approach room, but keep the contact beats quick. The renderer
// samples the original joint track through this same clock the damage uses.
export const raiserBurstContacts=[.78,2.04,3.30,4.56,6.32] as const
const beats=[{seconds:0,pose:0}]
for(const [i,seconds] of raiserBurstContacts.entries()){
  for(const j of [-1,0,1]){
    beats.push({seconds:seconds+j*.12,pose:contacts[i]+j*.06})
  }
}
beats.push({seconds:RAISER_BURST_SECONDS,pose:RAISER_AUTHORED_BURST_SECONDS})

export function raiserBurstPoseTime(seconds:number){
  if(seconds<=0)return seconds // Preserve the separate, negative-time windup.
  let i=1
  while(i<beats.length-1 && seconds>beats[i].seconds)i++
  const a=beats[i-1],b=beats[i]
  return a.pose+(b.pose-a.pose)*Math.min(1,(seconds-a.seconds)/(b.seconds-a.seconds))
}
