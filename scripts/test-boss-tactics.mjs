import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

// Exercise the actual host charge/release path. Only audiovisual side effects,
// player damage and unrelated formation logic are stubbed here.
const read=name=>readFileSync(new URL('../src/components/games/raid/'+name,import.meta.url),'utf8')
const strip=s=>s.replace(/^import .*\n/gm,'')
const runtime=read('GradiusRaidRuntime.tsx')
const start=runtime.indexOf('    const enemies = enemiesRef.current',runtime.indexOf('  const updateGame = useCallback('))
const end=runtime.indexOf('    enemies.length = liveEnemyCount',start)
const fire=runtime.slice(runtime.indexOf('  const devilMuzzle = useCallback('),runtime.indexOf('  const beginCarrierRecovery = useCallback('))
assert.ok(start>0 && end>start && fire.includes('squidSpine'))
const constants=read('constants.ts').match(/^export const (?:BOSS_RUSH_\w+_SCALE|FINAL_BOSS_BEAM_\w+|MULTIPLAYER_MAX_ENEMY_SHOTS) = [0-9.]+$/gm)
const source=[
  read('state.ts').match(/export function getGodGundamGameplayRenderSize[^]+?\n}/)[0],
  strip(read('devilFraming.ts')), strip(read('playerMuzzle.ts')).split('export function createRaidMainShotEmitter')[0],
  strip(read('chaseFlight.ts')), 'export const flight = new ChaseFlight()',
  constants.join('\n'),strip(read('structuralDamage.ts')),strip(read('bossTactics.ts')),strip(read('bossAttacks.ts')),
  strip(read('bossCatalog.ts')),strip(read('stageEncounters.ts')),
  read('network.ts').split('export function interpolateEnemyVisual(').slice(1).map(v=>'export function interpolateEnemyVisual('+v.split('function getEnemyIdMap')[0]).join(''),
  `
const WIDTH=100, HEIGHT=100, COMMAND_SHOT_LIMIT=120, useCallback=f=>f
const devilMouths=${read('devilMouths.json')}
const viewportMetricsRef={current:{cssWidth:390,cssHeight:844}},landscapeRef={current:false}
const shipsRef={current:null},chaseCamera=null,shipSizeRef={current:1.2}
const emitCommandBossShot=shot=>enemyShotsRef.current.push(shot)
function getEnemyCanvasSize${read('assets.ts').split('export function getEnemyCanvasSize')[1]}
const cloneEnemy=e=>({...e}), getCommandBossProfile=()=>undefined
const getPowerScore=()=>0, enemyTactics={update(){}}, sceneryRunTokenRef={current:0}
const noop=()=>{}, triggerScreenShake=noop,spawnSparks=noop, playGameSound=noop
export const hits=[]
const damagePlayer=(damage,pilot)=>hits.push({damage,pilot})
const addRipple=noop, playBossCriticalStinger=noop,markBossAttack=noop
const bossAlertRef={current:0},bossMessageRef={current:null},nukeFlashRef={current:0}
const player={x:20,y:82,hp:10},playerRef={current:player},partner={x:80,y:72,hp:10},remotePlayerRef={current:null}
const livingPlayersThisTick=[player], getNearestLivingPlayerThisTick=()=>player
const enemiesRef={current:[]}, enemyShotsRef={current:[]},stageRef={current:1},waveRef={current:1}
const raidDifficultyRef={current:'normal'},raidModeRef={current:'campaign'}
let shotId=0,seed=314159
const Math=Object.create(globalThis.Math)
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
`,fire,`
export function reset(e,stage,mode,difficulty,coop) {
  seed=314159
  enemiesRef.current=[e]; enemyShotsRef.current.length=0
  stageRef.current=waveRef.current=stage; raidModeRef.current=mode; raidDifficultyRef.current=difficulty
  livingPlayersThisTick.length=1; if(coop) livingPlayersThisTick.push(partner)
  remotePlayerRef.current=coop?partner:null
  return {player,partner,shots:enemyShotsRef.current}
}
export function tick(dt,nowSeconds) {
 const now=nowSeconds*1000,blackHole=null
`,runtime.slice(start,end),'}'
].join('\n')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const m=await import('data:text/javascript;base64,'+Buffer.from(js+'\n//# sourceURL=raid-boss-tactics.js').toString('base64'))

// Force two three-bite bursts. All six jaws must be used, with no flying
// projectile or repeat damage while the same head is pulling back.
{
  const boss={id:35,x:50,y:24,radius:12.8,hp:900,maxHp:1000,isBoss:true,bossKind:'devil',
    shieldTime:0,phase:.1,vy:4,vx:0,chargeTimer:0,chargeCooldown:0,chargeLane:50,
    chargePattern:'single',chargeTargetY:50,fireCooldown:10,pathSpeed:.05,originX:50,amplitude:0}
  const {player,partner,shots}=m.reset(boss,16,'campaign','normal',true)
  const pilots=[player,partner]
  for(let slot=0;slot<6;slot++) {
    const pilot=pilots[slot%2]
    player.x=20; partner.x=80
    boss.chargeCooldown=0
    boss.devilSnakeBurstLeft=3-slot%3
    m.tick(.01,slot)
    assert.equal(boss.devilBiteHead,slot)
    assert.equal(boss.chargeLane,pilot.x)
    assert.equal(boss.chargeTargetY,pilot.y)
    m.hits.length=0
    const dodge=slot%3===1
    if(dodge) pilot.x+=pilot===player ? 20 : -20
    boss.chargeTimer=.025
    m.tick(.016,slot+.5)
    assert.equal(m.hits.length,0,'warning must not deal damage')
    m.tick(.016,slot+.516)
    assert.equal(boss.beamVolleyRecovery,m.DEVIL_BITE.recovery)
    m.tick(.016,slot+.532)
    assert.equal(m.hits.length,dodge ? 0 : 1)
    if(!dodge)assert.deepEqual(m.hits[0],{pilot,damage:1})
    assert.equal(shots.length,0,'a bite must not leave an enemy shot')
  }
  m.hits.length=0
}
const bosses=[[5,'squid'],[10,'snake'],[15,'final'],[16,'devil']]
function fight(stage,kind,fps,mode,difficulty,coop,hp,damage=0) {
 const e={id:1,x:50,y:20,radius:stage===5?22:stage===10?11.8:25,hp,maxHp:1000,isBoss:true,bossKind:kind,shieldTime:0,phase:.1,vy:5,vx:0,
   chargeTimer:0,chargeCooldown:.1,chargeLane:50,chargePattern:'single',chargeTargetY:50,
   mirageCooldown:12,fireCooldown:1,trainSlot:0,pathSpeed:.05,originX:50,pattern:0,amplitude:0}
 if (damage&1) m.strikeBoss(e,20,240)
 if (damage&2) m.strikeBoss(e,80,240)
 assert.equal(e.portLoss===1,!!(damage&1))
 assert.equal(e.starboardLoss===1,!!(damage&2))
 const {player,partner,shots}=m.reset(e,stage,mode,difficulty,coop)
 const launches=[],times=[],forms=[],dt=1/fps
 let peak=0,lock
 for(let frame=0;frame<fps*90;frame++) {
  const t=frame*dt
  player.x=(coop?21:50)+Math.sin(t*1.5)*(coop?12:34)
  partner.x=78+Math.cos(t*2)*10
  for(let i=shots.length-1;i>=0;i--) {
   const shot=shots[i]
   shot.life=(shot.life??4)-dt
   if(shot.life<=0)shots.splice(i,1)
  }
  const oldForm=e.mirageKind,oldStep=e.specialStep??0
  m.tick(dt,t)
  if(e.mirageKind && oldForm!==e.mirageKind)forms.push(e.mirageKind)
  if((e.specialStep??0)>oldStep) {
    assert.equal(lock,undefined,'new attack replaced a warning')
    lock={x:e.chargeLane,y:e.chargeTargetY,pattern:e.chargePattern,form:e.mirageKind,time:t,seconds:e.chargeTimer}
    assert.ok(lock.seconds>=.7 && lock.x>=0 && lock.x<=100)
    if (coop && kind==='squid') assert.equal(lock.x<50,oldStep%2===0,'co-op bait failed to alternate')
  }
  if(lock) {
    assert.equal(e.chargeLane,lock.x)
    assert.equal(e.chargeTargetY,lock.y)
    assert.equal(e.chargePattern,lock.pattern)
    assert.equal(e.mirageKind,lock.form,'form changed before impact')
    if(e.chargeTimer<=0) {
      assert.ok(Math.abs(t-lock.time-lock.seconds)<dt+.0001)
      if (kind==='final' && !lock.form) {
        const beams=shots.filter(s=>s.kind==='beam')
        assert.ok(beams.length>0)
        assert.ok(beams.every(s=>s.life===s.maxLife),'overlapping live beam sequences')
      }
      launches.push(lock.pattern)
      times.push(t)
      lock=undefined
    }
  }
  assert.ok(Number.isFinite(e.x+e.y+e.fireCooldown+e.chargeTimer))
  peak=Math.max(peak,shots.length)
  assert.ok(shots.every(s=>Number.isFinite(s.x+s.y+s.vx+s.vy+s.radius)))
 }
 assert.ok(launches.length>=(damage && kind==='squid'?3:9) && peak<=120,kind+' stalled or flooded the arena')
 if (damage) {
   if (kind==='squid') {
     if (damage===3) assert.deepEqual([...new Set(launches)],['rotate'])
     else {
       assert.deepEqual(launches.slice(0,2),['rotate','single'])
       for (let i=1;i<launches.length;i++) if (launches[i]==='single' && launches[i-1]==='single')
         assert.ok(times[i]-times[i-1]>3, 'second whip still available on a broken arm')
     }
   }
   if (kind==='snake') {
     if (damage&1) assert.ok(!launches.includes('cross'))
     if (damage&2) assert.ok(!launches.includes('scatter') && !launches.includes('horizontal'))
   }
   if (kind==='final') {
     if (damage&1) assert.ok(!forms.includes('squid'))
     if (damage&2) assert.ok(!forms.includes('snake'))
     if (damage===3) assert.ok(!launches.includes('rotate') && !launches.includes('trident'))
   }
   return launches.length
 }
 if(kind==='squid')assert.deepEqual(launches.slice(0,3),['rotate','single','single'])
 if(kind==='snake')assert.deepEqual(launches.slice(0,4),['pincer','cross','scatter','horizontal'])
 if(kind==='final') {
   assert.ok(forms.length>=2 && forms.every((f,i)=>f!==forms[i-1]))
   assert.ok(launches.includes('rotate') && launches.includes('trident'))
 }
 return launches.length
}
let count=0
for(const [stage,kind] of bosses) for(const [mode,difficulty,coop,hp] of [
 ['campaign','normal',false,1000],['campaign','easy',true,600],['bossRush','hard',false,600],['campaign','expert',true,200]
]) {
 if(kind==='devil' && mode==='bossRush')continue
 const rates=[30,60,144].map(fps=>fight(stage,kind,fps,mode,difficulty,coop,hp))
 assert.ok(Math.max(...rates)-Math.min(...rates)<=2,kind+' timing drift '+rates)
 count+=rates.length
}
for (const [stage,kind] of bosses.slice(0,3)) for (let damage=1;damage<=3;damage++) {
  const rates=[30,60,144].map(fps=>fight(stage,kind,fps,'campaign','hard',true,500,damage))
  assert.ok(Math.max(...rates)-Math.min(...rates)<=2,kind+' damaged timing drift '+rates)
  count+=rates.length
}
// Run each Mirage release through the real scheduler. A climb between
// lock and discharge must not steer the shot towards the new position.
let run=0
for(const pattern of ['single','trident','pincer','scatter','cross','diagonal','rotate','horizontal']) {
  const e={id:1,x:50,y:23,radius:25,hp:900,maxHp:1000,isBoss:true,bossKind:'final',shieldTime:0,phase:.1,vy:5,vx:0,
    chargeTimer:.01,chargeCooldown:99,chargeLane:pattern==='cross'||pattern==='diagonal'?35:50,chargePattern:pattern,chargeTargetY:53,
    mirageCooldown:30,fireCooldown:1,trainSlot:0,pathSpeed:.05,originX:50,pattern:0,amplitude:0}
  const {player,shots}=m.reset(e,15,'campaign','normal',false)
  player.x=50
  m.flight.begin(player,++run,true)
  m.flight.windup(e,1)
  m.flight.controlY=23
  m.tick(1/60,0)
  const beams=shots.filter(s=>s.kind==='beam')
  assert.equal(beams.length,pattern==='cross'||pattern==='rotate'?2:m.getFinalBossBeamLaneCount(pattern),pattern)
  const ports=new Set()
  for(const beam of beams) {
    const ray=m.flight.beamRay(beam)
    assert.equal(ray.owner,e)
    assert.equal(ray.lift,0)
    ports.add(ray.port)
    if(pattern==='single') {
      assert(!m.flight.beamHits(beam,player,3.2))
      m.flight.controlY=53
      assert(m.flight.beamHits(beam,player,3.2))
    }
  }
  assert.equal(ports.size,beams.length,pattern+' emitters')
}
// A targeted bite must use the pilot's original altitude in chase mode.
for (const climb of [false,true]) {
  const boss={id:12,x:50,y:23,radius:13,hp:800,maxHp:1000,isBoss:true,bossKind:'devil',shieldTime:0,phase:.1,
    vy:4,vx:0,chargeTimer:.01,chargeCooldown:99,chargeLane:50,chargePattern:'diagonal',chargeTargetY:82,
    devilBiteHead:3,fireCooldown:1,trainSlot:0,pathSpeed:.05,originX:50,pattern:0,amplitude:0}
  const {player,shots}=m.reset(boss,16,'campaign','normal',false)
  player.x=50
  m.flight.begin(player,++run,true)
  m.flight.windup(boss,1)
  if(climb)m.flight.controlY=43
  m.hits.length=0
  m.tick(1/60,0)
  assert.equal(m.hits.length,climb?0:1,'committed strike height must allow vertical dodges')
  assert.equal(shots.length,0)
}
const prev={isBoss:true,specialStep:1,chargePattern:'cross',chargeLane:12,chargeTimer:0,chargeTargetY:60}
const next={...prev,specialStep:2,chargeTimer:1.08,chargeLane:87,chargeTargetY:78}
const visual=m.interpolateEnemyVisual(prev,next,.25)
assert.equal(visual.chargeLane,87)
assert.equal(visual.chargeTimer,1.08)
assert.equal(m.interpolateEnemyVisual(next,{...next,chargeTimer:0},.25).chargeTimer,0)
assert.ok(m.squidRecovery(2,true,.8)<m.squidRecovery(2,false,.8))
console.log(count+' scripted 90-second boss encounters passed. Verified timing, warnings, form changes, pilot selection and shot bounds.')
