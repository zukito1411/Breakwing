import type { Enemy, Player, RaidDifficulty, Shot } from './types'

type Pattern = Enemy['chargePattern']
const clamp = (x: number, lo: number, hi: number) => Math.max(lo,Math.min(hi,x))

/** The host observes the next living pilot during recovery. Only the frozen
 * lane is used once a charge starts, even if a pilot dies or swaps places. */
export function watchBossTarget(enemy: Enemy, pilots: readonly Player[], fallback: Player, dt: number) {
  const slot = (enemy.specialStep ?? 0) % Math.max(1,pilots.length)
  const pilot = pilots[slot] ?? fallback
  if (enemy.bossReadSlot !== slot) {
    enemy.bossReadX = pilot.x
    enemy.bossReadSlot = slot
  }
  const previous = enemy.bossReadX ?? pilot.x
  enemy.bossReadX = previous + (pilot.x-previous)*(1-Math.exp(-dt*3.8))
  return pilot
}
// Keep bonus encounter choices independent of random draws made by normal
// attacks, particle effects or other enemies. One component per decision.
export function specialRoll(enemy: Enemy, component: number) {
  let n = Math.imul(enemy.id, 0x9e3779b1) ^ Math.imul(enemy.specialStep ?? 0,0x85ebca6b) ^ component
  n = Math.imul(n ^ (n >>> 16),0x7feb352d)
  n = Math.imul(n ^ (n >>> 15),0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0)/4294967296
}

export function commitSpecial(enemy: Enemy, target: Player, difficulty: RaidDifficulty) {
  const limit = difficulty==='easy' ? 3 : difficulty==='normal' ? 6 : 9
  enemy.bossDodgeX = clamp((target.x-(enemy.bossReadX ?? target.x))*.94,-limit,limit)
  enemy.specialStep = (enemy.specialStep ?? 0)+1
  return enemy.bossDodgeX
}

// The six faces take turns, alternating sides even across separate bursts.
// Impact uses the same frozen box as the warning, once at charge expiry.
export const DEVIL_BITE = { halfWidth:6.2, halfDepth:3.6, flightWidth:2.1, flightHeight:1.9, recovery:.38, heads:6 } as const

/** Large bubbles herd the pilot into a pair of marked strikes. Destroying
 * the parent before the first strike buys more time before the second. */
export function squidPressure(shots: readonly Shot[]) {
  for (const shot of shots) {
    if (shot.kind==='squidBubble' && !shot.splitLevel && (shot.hp ?? 1)>0) return true
  }
  return false
}
export function squidRecovery(step: number, hasBubble: boolean, hp: number) {
  if (step%3===0) return hp<.35 ? 2.6 : 3.15
  if (step%3===2) return hasBubble ? (hp<.35 ? .63 : .86) : 1.85
  return hasBubble ? 1.72 : 2.35
}

// Every second attack exploits the escape from a poison bank. The cue and
// collision code both use the same stored lane and height.
const banks = ['pincer','scatter','trident','single'] as const
export function serpentPattern(step: number, dodge: number, ratio: number, previous: Pattern): Pattern {
  if (step%2===0) return banks[(step>>1)%banks.length]
  if (previous==='pincer' || previous==='single') return 'cross'
  return ratio<.36 && Math.abs(dodge)<3 ? 'cross' : 'horizontal'
}
export function serpentRecovery(pattern: Pattern, ratio: number) {
  const strike = pattern==='cross' || pattern==='horizontal'
  return (strike ? 4.65 : 2.9) * (ratio<.34 ? .8 : ratio<.67 ? .91 : 1)
}

type Cloud = (x:number,y:number,radius:number,vx:number,vy:number,life:number)=>void
/** Author the cloud layout once for both the host and the cockpit warning.
 * y is the boss altitude, which stays fixed while preparing the attack. */
export function forEachVenomCloud(pattern: Pattern, lane: number, y: number, targetY: number, emit: Cloud) {
  if (pattern==='cross') {
    emit(lane,targetY,4.4,0,7.2,3.1)
  } else if (pattern==='horizontal') {
    for (let i=0;i<9;i++) emit(12+i*9.5,targetY+Math.sin(i*1.35)*1.8,i%2?3.1:3.8,Math.sin(i)*.45,3.8+i*.08,2.7)
  } else if (pattern==='scatter') {
    for (let i=0;i<5;i++) {
      const offset=(i-2)*14
      emit(lane+offset,y+16+i*2.2,3.7,offset*.08,9.5+i*.55,3.6)
    }
  } else if (pattern==='trident') {
    for (let i=0;i<3;i++) {
      const offset=(i-1)*18
      emit(lane+offset,y+18+i*8,4.1,offset*.06,10.5,3.8)
      emit(lane+offset*.62,y+34+i*4,2.8,offset*.04,8.8,3.2)
    }
  } else if (pattern==='pincer') {
    for (let row=0;row<4;row++) for (let side=-1;side<=1;side+=2) {
      emit(lane+side*(25-row*3),y+18+row*10,3.8,-side*(1.8+row*.35),9.2+row*.8,3.7)
    }
  } else {
    for (let row=0;row<5;row++) {
      const drift=Math.sin(row*1.2)*8
      emit(lane+drift,y+16+row*9,row%2?3.1:3.9,drift*.08,9.8+row*.7,3.5)
    }
  }
}

const opening = ['single','pincer','horizontal','trident','diagonal','rotate'] as const
const pressure = ['trident','cross','pincer','horizontal','scatter','rotate','diagonal'] as const
const critical = ['scatter','diagonal','rotate','pincer','cross','horizontal','trident'] as const
/** The mothership pairs perpendicular cuts, then returns to its normal cycle.
 * A long lateral dodge provokes a horizontal beam that must be dodged vertically. */
export function miragePattern(step: number, ratio: number, dodge: number, previous: Pattern, follow: boolean): Pattern {
  if (follow) {
    if (previous==='horizontal') return 'trident'
    if (previous==='diagonal' || previous==='cross') return 'pincer'
    return Math.abs(dodge)>3 ? 'horizontal' : 'diagonal'
  }
  const set = ratio<.34 ? critical : ratio<.68 ? pressure : opening
  const choice = set[step%set.length]
  return choice===previous ? set[(step+1)%set.length] : choice
}
export function mirageLane(pattern: Pattern, x: number, y: number, dodge: number) {
  if (pattern==='horizontal') return clamp(y,27,86)
  if (pattern==='rotate') return 50
  if (pattern==='diagonal' || pattern==='cross') return (x-50)*(y-50)>=0 ? 35 : 65
  const inset = pattern==='scatter' ? 38 : pattern==='trident' ? 30 : pattern==='pincer' ? 32 : 10
  // Offset pincer beams so one rail threatens the baited spot. Keep the
  // advertised space between beams intact, even when the pilot hugs a wall.
  const offset = pattern==='pincer' ? (x<=50 ? 24 : -24) : 0
  return clamp(x+offset+dodge,inset,100-inset)
}
