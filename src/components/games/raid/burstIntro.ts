import { windupSeconds } from './justiceMotion'
import type { CoreLanderCombatModel } from './types'

// An accepted special owns the combat clock until the camera hands it back.
// Only this small record crosses the wire. No renderer can schedule a hit.
export type BurstIntro = { model:CoreLanderCombatModel; second:boolean; age:number }
export const burstSeconds:Record<CoreLanderCombatModel,number>={
  reborns:1, ooRaiser:1.32, infiniteJustice:windupSeconds, wingGundam:1.82, strikeFreedom:2.04, epyon:1.76, godGundam:1.48, spiegel:1.38,
}

export function burstModel(model:CoreLanderCombatModel|null,held:boolean){
  if(!model)return null
  return held===(model==='reborns' || model==='infiniteJustice' || model==='strikeFreedom' || model==='epyon') ? model : null
}

export function advanceBurstIntro(intro:BurstIntro,dt:number){
  intro.age+=dt
  return intro.age+1e-8>=burstSeconds[intro.model]
}

export function ease(a:number,b:number,x:number){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}

export function burstFocus(t:number){
  return ease(0,.32,t)*(1-ease(.76,1,t))
}
