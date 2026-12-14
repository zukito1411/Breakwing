import { carrier, reaper, razor } from './capitalShips'
import { fortress, hydra } from './citadels'
import { orrery } from './orbitalBosses'
import { eliteBeast } from './eliteBeasts'
import { abyssSquid, serpentGuardian } from './leviathans'

export function buildBossFrame(key:string) {
  if(key==='abyssSquidHull') return abyssSquid()
  if(key==='serpentGuardianHull') return serpentGuardian()
  if(key.startsWith('eliteHull')) return eliteBeast(key)
  switch(key){
    case 'commandHull2': return orrery(2).build()
    case 'commandHull8': return orrery(8).build()
    case 'commandHull14': return orrery(14).build()
    case 'mirageMothershipHull': return orrery(15).build()
    case 'commandHull1': return carrier(1).build()
    case 'commandHull7': return carrier(7).build()
    case 'commandHull13': return carrier(13).build()
    case 'commandHull3': return reaper(false).build()
    case 'commandHull9': return reaper(true).build()
    case 'commandHull4': return razor().build()
    case 'commandHull6': return fortress(false).build()
    case 'commandHull12': return fortress(true).build()
    case 'commandHull11': return hydra().build()
    default: throw new Error('Unknown boss frame: '+key)
  }
}
