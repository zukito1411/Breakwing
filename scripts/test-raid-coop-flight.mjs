import assert from 'node:assert/strict'
import { build } from 'esbuild'

const {outputFiles:[code]}=await build({
  stdin:{contents:`
    export { refitDockedGundam, getInitialPlayer, getPlayerCoreLanderCombatModel, getShipByKey } from './src/components/games/raid/state'
    export { ChaseFlight } from './src/components/games/raid/chaseFlight'
    export { ChaseView } from './src/components/games/raid/chaseView'
    export { compactMotion, compactVec } from './src/components/games/raid/network'
    export { CoopLink, readCoopInput } from './src/components/games/raid/coopLink'
    export { movePlayerWithInput } from './src/components/games/raid/mechanics'
  `,resolveDir:process.cwd()},
  bundle:true,write:false,platform:'node',format:'esm',define:{'import.meta.env.BASE_URL':'"/"','import.meta.env.DEV':'false'},
})
const {ChaseFlight, ChaseView, CoopLink, readCoopInput, movePlayerWithInput, compactMotion, compactVec,
  refitDockedGundam, getInitialPlayer, getPlayerCoreLanderCombatModel, getShipByKey}=
  await import('data:text/javascript;base64,'+Buffer.from(code.text).toString('base64'))
// Swapping at the carrier must change combat models for one pilot only.
const gundam = getShipByKey('coreLander')
const pilot = getInitialPlayer(gundam, 'epyon')
const wingman = getInitialPlayer(gundam, 'wingGundam')
Object.assign(pilot, {score: 3456, rank: 5, hp: 2, shield: 7, specialCooldown: 9, epyon: {excaliburCooldown: 3}})
pilot.weapons.laser = 2
const beforeRefit = structuredClone(pilot)
refitDockedGundam(pilot, 'epyon')
assert.deepEqual(pilot, beforeRefit)
refitDockedGundam(pilot, 'ooRaiser')
assert.equal(pilot.epyon, undefined)
for (const key of ['hp', 'rank', 'score', 'specialCooldown', 'shield', 'weapons', 'weaponTimers']) {
  assert.deepEqual(pilot[key], beforeRefit[key], 'Carrier refit changed ' + key)
}
assert.equal(getPlayerCoreLanderCombatModel(pilot), 'ooRaiser')
assert.equal(getPlayerCoreLanderCombatModel(wingman), 'wingGundam')
const fighter = getInitialPlayer()
const before = structuredClone(fighter)
refitDockedGundam(fighter, 'infiniteJustice')
assert.deepEqual(fighter, before)

const makePilot=(x)=>({x,y:82,ship:{speed:1},engineBoost:0,hp:6})
const host=makePilot(36), guest=makePilot(64), a=new ChaseFlight(), b=new ChaseFlight()
a.begin(host,0,true)
b.begin(guest,0,true)
const dt=1/60
function move(flight,pilot,key,n){
  for(let i=0;i<n;i++){
    const {x,y}=pilot
    pilot.y=flight.controlY
    movePlayerWithInput(pilot,dt,null,new Set([key]),null)
    flight.finishMove(pilot,y,dt,x)
  }
}
move(a,host,'w',35)
assert.equal(guest.chaseY,53)
move(b,guest,'arrowdown',35)
assert.equal(host.y,82)
assert.equal(guest.y,82)
assert.ok(a.pilotLift(host)>6)
assert.ok(a.pilotLift(guest)<-6)
const camera=new ChaseView(a)
camera.update(0,0,host,false,false,true,0,undefined,undefined,844,480)
assert.ok(camera.yAt(host.y,a.pilotLift(host))<camera.yAt(guest.y,a.pilotLift(guest)))
assert.ok(camera.yAt(guest.y,a.pilotLift(guest))<94,'diving pilot leaves shared screen')

const shot={id:1,x:guest.x,y:guest.y-4,vx:0,vy:-80,kind:'pulse',damage:1,radius:1}
b.sight(guest,[],0,-40)
b.launch(shot,guest)
b.writeShotPath(shot,guest)
a.track(shot,false,host,[])
assert.ok(a.shotLift(shot)<-5,'guest shot came from host altitude')
assert.notEqual(a.shotLift(shot,shot.y-40),a.shotLift(shot))
const wire=JSON.parse(JSON.stringify(shot))
assert.equal(new ChaseFlight().shotLift(wire),a.shotLift(shot))
const beforeReverse=guest.chaseY
move(b,guest,'arrowup',20)
assert.ok(guest.chaseY<beforeReverse-3,'guest ascent did not reverse the dive')
b.correctControlY(guest,beforeReverse)
const enemy={x:64,y:32,id:34}
const beam={id:2,x:64,y:30,vx:0,vy:1,damage:1,kind:'beam',radius:2,life:1,maxLife:1}
a.registerVolley(enemy,[beam],0,guest,[],false)
assert.ok(a.beamHits(beam,guest,3))
assert.ok(!a.beamHits(beam,{...guest,chaseY:host.chaseY},3),'climb did not dodge a beam fired at the other altitude')

for(const local of [true,false]){
  const link=new CoopLink()
  link.configure(local,'test')
  const seq=link.remember({x:guest.x,y:guest.chaseY})
  assert.equal(link.acceptInput(seq),true)
  assert.equal(link.acceptInput(seq),false)
  assert.deepEqual(link.correction({seq,x:guest.x,y:guest.chaseY-2}),{x:0,y:-2})
  assert.equal(link.correction({seq,x:0,y:0}),null)
  const input=readCoopInput({at:1,seq,keys:['w'],nuke:0,chase:true,positionChase:true,
    position:{x:guest.x,y:guest.chaseY}})
  assert.equal(input.chase,true)
  assert.equal(input.positionChase,true)
  assert.equal(input.position.y,guest.chaseY)
  assert.equal(readCoopInput({...input,chase:'yes'}).chase,undefined)
  assert.equal(readCoopInput({...input,positionChase:'yes'}).positionChase,false)
}
const flat=new ChaseFlight()
flat.begin(host,1,true,false,false,true)
assert.equal(flat.enemyLift(enemy),0,'mixed views place targets on the common plane')
const samples=Array.from({length:90},(_,i)=>({id:i,x:50.123456789,y:20.7654321,
  vx:Math.cos(i)*21.5678912345,vy:Math.sin(i)*66.78912345,kind:'pulse',damage:1,radius:1}))
const plainBytes=Buffer.byteLength(JSON.stringify(samples.map(compactVec)))
const compactBytes=Buffer.byteLength(JSON.stringify(samples.map(compactMotion)))
assert.ok(compactBytes < plainBytes*.85)
console.log(`Synthetic 90-shot snapshot: ${plainBytes} → ${compactBytes} bytes (motion fields only)`)
console.log('Independent climb, in-frame shared camera, gun and beam altitude, network input and reconciliation passed')
