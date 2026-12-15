import type { ChaseFlight } from './chaseFlight'
import type { AsteroidHazard, Enemy, NukeStrike, Player, Shot } from './types'

export type StrikePoint = { x:number; y:number; lift:number }

function onScreen(body:{x:number;y:number}) {
  return body.x>=0 && body.x<=100 && body.y>=0 && body.y<=100
}

// Keep the launch point in world space. Movement of the pilot after
// release affects the camera only, including during a climb or a rift.
export function beginChaseStrike(strike:NukeStrike, flight:ChaseFlight, pilot:Player,
  enemies:readonly Enemy[], rocks:readonly AsteroidHazard[], bubbles:readonly Shot[]) {
  const side=pilot.x>50 ? -1 : 1
  strike.startX=pilot.x+side*1.48
  strike.startY=pilot.y-.84
  strike.startLift=flight.pilotLift(pilot)+.48
  strike.targetLift=0
  // Bank inward over the playfield. Both classic views use the same
  // logical axes, including when the whole viewport is rotated.
  if(!flight.chase)strike.bank=side*6

  // Choose an actual hull near the formation centre. A passed fighter
  // must not pull the camera's destination back through the cockpit.
  let best=Infinity
  for(const e of enemies) {
    const gap=pilot.y-e.y
    if(e.hp<=0 || (flight.chase ? gap<10 : !onScreen(e))) continue
    const score=(e.isBoss ? -400 : e.isMiniBoss ? -200 : 0)
      +Math.abs(e.x-strike.targetX)+.45*Math.abs(e.y-strike.targetY)+Math.max(0,35-gap)*2
    if(score>=best) continue
    best=score
    strike.focusKind='enemy'
    strike.focusId=e.id
  }
  if(!strike.focusKind) {
    for(const rock of rocks) {
      if(rock.hp<=0 || (flight.chase ? rock.y>pilot.y-10 : !onScreen(rock))) continue
      const score=Math.abs(rock.x-pilot.x)+Math.abs(rock.y-strike.targetY)
      if(score>=best) continue
      best=score
      strike.focusKind='rock'
      strike.focusId=rock.id
    }
  }
  if(!strike.focusKind) for(const shot of bubbles) {
    if(flight.chase ? shot.y>pilot.y-10 : !onScreen(shot))continue
    strike.focusKind='bubble'
    strike.focusId=shot.id
    break
  }
  if(!strike.focusKind && flight.chase) {
    strike.targetX=pilot.x+(50-pilot.x)*.32
    strike.targetY=Math.max(0,pilot.y-42)
  }
  trackChaseStrike(strike,flight,enemies,rocks,bubbles)
}

// A destroyed contact leaves a last known position. Never retarget or
// jump to a different altitude when the victim disappears at detonation.
export function trackChaseStrike(strike:NukeStrike, flight:ChaseFlight, enemies:readonly Enemy[],
  rocks:readonly AsteroidHazard[], shots:readonly Shot[]) {
  if(!strike.focusKind)return
  const contacts=strike.focusKind==='enemy' ? enemies : strike.focusKind==='rock' ? rocks : shots
  for(const body of contacts) {
    if(body.id!==strike.focusId)continue
    if((body.hp ?? 1)<=0 || (flight.chase ? body.y>strike.startY-8 || body.y< -18 : !onScreen(body)))break
    strike.targetX=body.x
    strike.targetY=body.y
    strike.targetLift=strike.focusKind==='enemy' ? flight.enemyLift(body as Enemy)
      : strike.focusKind==='rock' ? flight.rockLift(body as AsteroidHazard) : flight.shotLift(body as Shot)
    return
  }
  strike.focusKind=undefined
  strike.focusId=undefined
}

// One time parameter drives the mesh, its wake and rift intersection.
// Gain height before accelerating away, then dive into the target plane.
export function sampleChaseStrike(s:NukeStrike,t:number,out:StrikePoint) {
  // Let the rocket clear its mount before the engine reaches full thrust.
  t=t*(.28+.72*t*(2-t))
  const turn=t*t*(3-2*t)
  const forward=t*(.22+.78*t)
  const start=s.startLift ?? 0, end=s.targetLift ?? 0
  // A high target already supplies most of the climb. Limit the extra
  // rise from a deep dive so the arc stays below the HUD, without steering
  // the rocket with subsequent camera motion.
  const arch=Math.max(3,10+Math.min(5,Math.abs(s.startY-s.targetY)*.08)
    +Math.max(0,start-end)*.25-Math.max(0,end-start-3)*.5)
  out.x=s.startX+(s.targetX-s.startX)*turn+(s.bank ?? 0)*4*t*(1-t)
  out.y=s.startY+(s.targetY-s.startY)*forward
  out.lift=start+(end-start)*turn+4*t*(1-t)*arch
  return out
}
