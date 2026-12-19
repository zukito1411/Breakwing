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

// Repeat the authored cuts at full speed throughout the rush. Clock time
// drives damage; local pose time wraps without resetting the target lock.
export const RAISER_RUSH_PASS_SECONDS=1.4
const POSE_RATE=RAISER_AUTHORED_BURST_SECONDS/RAISER_RUSH_PASS_SECONDS
export const raiserBurstContacts:number[]=[]
for(let start=0;start<RAISER_BURST_SECONDS;start+=RAISER_RUSH_PASS_SECONDS){
  for(const contact of contacts){
    const at=start+contact/POSE_RATE
    if(at<RAISER_BURST_SECONDS)raiserBurstContacts.push(at)
  }
}

export function raiserBurstPoseTime(seconds:number){
  if(seconds<=0)return seconds // Preserve the separate, negative-time windup.
  if(seconds>=RAISER_BURST_SECONDS)return RAISER_AUTHORED_BURST_SECONDS
  return (seconds%RAISER_RUSH_PASS_SECONDS)*POSE_RATE
}

export function raiserRushLastPass(seconds:number){
  return seconds>=RAISER_BURST_SECONDS-RAISER_RUSH_PASS_SECONDS-1e-8
}

// Share the previous, already lowered total damage budget across the faster
// hits. Difference the cumulative budget so rounding cannot add 25 bonuses.
export function raiserRushDamage(power:number,bossHp:number,step:number){
  const budget=Math.max(54*power,.48*bossHp)
  const N=raiserBurstContacts.length
  const split=(n:number)=>n===N?Math.ceil(budget):Math.ceil(budget*.90*n/(N-1))
  return split(step+1)-split(step)
}
