import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

const read = name => readFileSync(new URL('../src/components/games/raid/'+name, import.meta.url), 'utf8')
const source = read('GradiusRaidRuntime.tsx')
const push = source.slice(source.indexOf('    const pushMainShot = '), source.indexOf('    const emitMainShot = '))
const bundle = await build({bundle:true,write:false,format:'esm',stdin:{
  loader:'ts',resolveDir:fileURLToPath(new URL('../src/components/games/raid/',import.meta.url)),contents:`
  import { ChaseFlight } from './chaseFlight'
  const flight = new ChaseFlight(), pilotFlight = flight
  const WIDTH=100, HEIGHT=100, viewport={cssWidth:844,cssHeight:390}, muzzleTime=100
  export const player={x:50,y:80,ship:{key:'rocket'}}, muzzleFlashesRef={current:[]}, shots=[]
  let coreLanderCombatModel, pilotColor='pilot'
  const shipsRef={current:{mechReleaseOffset:(id,key)=>id===pilotColor
    ? {x:key==='spiegel'?42.2:0,y:-39} : undefined}}
  export const useModel=(key,chase=false)=>{
    coreLanderCombatModel=key
    flight.begin(player,1,chase)
  }
  const pushShot=shot=>shots.push(shot)
  const useCoOpAltitude = false
  ${source.slice(source.indexOf('    const pushPilotShot='), source.indexOf('    const baseDamage =', source.indexOf('    const pushPilotShot=')))}
  ${read('weaponPresentation.ts').replace(/^import .*\n/gm,'')}
  ${push}
  export { pushMainShot }
`}})
const js = bundle.outputFiles[0].contents
const {getWeaponIgnition, useModel, pushMainShot, player, muzzleFlashesRef, shots, sampleRaidMuzzleFlash} =
  await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const kinds = ['pulse','laser','spread','scatter','rocket','homing','coreBlast','spiegelKunai']
const styles = kinds.map(getWeaponIgnition)
assert.equal(new Set(styles).size, 3, 'ion, laser and hot exhaust share three cached light styles')
assert.equal(new Set(styles.map(style=>style.color)).size, 3)
for (const style of styles) {
  assert.ok(style.duration>0 && style.duration<=170 && style.size>0 && style.size<=60)
  assert.ok(style.rgb.length===3 && style.rgb.every(c=>c>=0 && c<=1))
}
const fire = (kind,x) => pushMainShot({x,y:76,vx:0,vy:-90,kind})
const flashes = muzzleFlashesRef.current
fire('pulse',50)
assert.equal(flashes.length,1)
const flash = flashes[0]
player.x = 60
assert.equal(flash.owner.x+flash.x,60,'ignition must follow the moving ship')
fire('laser',60)
fire('pulse',60)
assert.equal(flashes.length,1,'overlapping mounts should share a flash')
assert.equal(flash.kind,'laser','a simultaneous weak shot must preserve the brighter light')
assert.equal(sampleRaidMuzzleFlash(98,flash),0)
assert.equal(sampleRaidMuzzleFlash(100+getWeaponIgnition('laser').duration,flash),1)
fire('rocket',65)
assert.equal(flashes.length,2,'separate hardpoints keep separate flashes')
for (let i=0;i<12;i++) fire('homing',10+3*i)
assert.equal(flashes.length,6,'the flash pool must stay bounded')
assert.equal(shots.length,16,'flash merging must never discard projectiles')
for(const [model,kind,offset] of [['godGundam','coreBlast',0],['spiegel','spiegelKunai',5]]){
  useModel(model)
  fire(kind,51)
  assert.equal(shots.at(-1).x,player.x+offset,'hand offset in the flight plane')
  assert.equal(shots.at(-1).y,player.y-10)
  useModel(model,true)
  fire(kind,51)
  assert.equal(shots.at(-1).x,player.x+(model==='spiegel'?1.2:0),'chase uses the flight origin')
  assert.equal(shots.at(-1).y,player.y-2.35)
}
for (const [model,kind] of [[undefined,'laser'],['strikeFreedom','freedomRay']]) {
  flashes.length=0
  useModel(model,true)
  fire(kind,51)
  assert.equal(shots.at(-1).kind,kind)
  assert.equal(flashes.length,0,'third-person shots must not flash through the pilot')
  useModel(model)
  fire(kind,51)
  assert.equal(flashes.length,1,'normal muzzle flash returns outside third person')
}
console.log('Weapon presentation passed for attached origins, light lifetimes, priority, volley budget and third-person flashes')
