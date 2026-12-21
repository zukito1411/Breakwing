import assert from 'node:assert/strict'
import { build } from 'esbuild'

const bundle = await build({
  stdin: { resolveDir: process.cwd() + '/src/components/games/raid', contents: `
    export * from './rivals'
    export { epyonWave } from './epyonWave'
    export { rivalPods } from './rivalRender'
    export { SHIP_OPTIONS } from './constants'
    export { enemyHullKey } from './enemyHulls'
    export { compactMotion, cloneEnemy, interpolateEnemyVisual } from './network'
    export { getRaidBgmTrack, RAID_SOUNDTRACK_URLS } from './raidSoundtrack'
  ` },
  bundle: true, write: false, platform: 'browser', format: 'esm',
  define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' },
})
const { SHIP_OPTIONS, rivalModel, RivalRoute, equipRival, advanceRival, activeRival,
  beginRivalExit, advanceRivalExit, RIVAL_EXIT_SECONDS, epyonWave, rivalPods,
  strikeHits, RIVAL_RADIUS, enemyHullKey, compactMotion, cloneEnemy, interpolateEnemyVisual, getRaidBgmTrack,
  RAID_SOUNDTRACK_URLS } = await import('data:text/javascript;base64,' +
  Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

const pairs = [['ooRaiser','reborns'], ['wingGundam','epyon'], ['spiegel','godGundam'], ['infiniteJustice','strikeFreedom']]
for (const [a,b] of pairs) {
  assert.equal(rivalModel(a), b)
  assert.equal(rivalModel(b), a)
}
const rollAll = (pilot, count) => new Set(Array.from({ length: count },
  (_, i) => rivalModel(pilot, () => (i + .5) / count)))
// Only these two can draw each other, even after retries or alternate art.
for (const [pilot, opponent] of [['ooRaiser','reborns'],['reborns','ooRaiser']]) {
  assert.deepEqual(rollAll(pilot, 64), new Set([opponent]))
  for (const key of [pilot, pilot+'Elite']) for (const roll of [0, .999]) {
    const sortie = new RivalRoute(key, 1, () => roll)
    for (let stage=1;stage<45;stage++) {
      if (!sortie.due(stage, 'endless')) continue
      assert.equal(sortie.model, opponent)
      sortie.engage(stage)
      sortie.retry(stage)
      assert.ok(sortie.due(stage, 'endless'))
      assert.equal(sortie.model, opponent)
      sortie.engage(stage)
    }
  }
}
const ships = SHIP_OPTIONS.filter(s => s.key !== 'coreLander').map(s => s.key === 'mesiah' ? 'mesiahBlack' : s.key)
for (const key of ships) {
  const options = new Set(ships.filter(other => other !== key))
  assert.deepEqual(rollAll(key, options.size), options)
  assert.deepEqual(rollAll((key === 'mesiahBlack' ? 'mesiahWhite' : key) + 'Elite', options.size), options)
}

const route = new RivalRoute('wingGundam', 1, () => 0)
assert.equal(route.due(1, 'bossRush'), false)
assert.ok(route.due(1, 'campaign'))
route.engage(1)
assert.ok(route.engaged(1))
assert.ok(!route.due(1, 'campaign') && !route.due(2, 'campaign') && route.due(3, 'campaign'))
route.retry(1)
assert.ok(route.due(1, 'campaign') && !route.engaged(1))
const endless = new RivalRoute('rocket', 15, () => .99)
const original = endless.model
assert.ok(!endless.due(16, 'campaign'))
for (let stage = 16; stage < 50; stage += 3) {
  assert.ok(endless.due(stage, 'endless'))
  endless.engage(stage)
  assert.ok(!endless.due(stage, 'endless') && !endless.due(stage + 2, 'endless'))
  assert.equal(endless.model, original)
}

const challenger = model => {
  const enemy = { id: 7, isMiniBoss: true, maxHp: 100, chargeTimer: 0 }
  equipRival(enemy, model)
  assert.equal(enemyHullKey(enemy), model)
  assert.equal(enemy.maxHp, 430)
  assert.equal(enemy.hp, enemy.maxHp)
  assert.equal(activeRival([enemy]), enemy)
  assert.equal(activeRival([{...enemy, hp: 0}]), undefined)
  return enemy
}
const weapons = {
  ooRaiser:['freedomRay','melee',3], reborns:['freedomRay','dragoons',4],
  wingGundam: ['laser', 'buster', 6], epyon: ['epyonSlash', 'whip', 1],
  godGundam: ['coreBlast', 'melee', 5], spiegel: ['spiegelKunai', 'melee', 3],
  strikeFreedom: ['freedomRay', 'dragoons', 6], infiniteJustice: ['freedomRay', 'melee', 3],
}
for (const model of [...ships, ...pairs.flat()]) {
  const enemy = challenger(model)
  const pilot = {x: 50, y: 82}
  const shots = []
  let marks = 0, volleys = 0, impacts = 0
  for (let i = 0; i < 60 * 22; i++) {
    const first=shots.length
    const action = advanceRival(enemy, pilot, [], 1/60, 1, 80, shot => shots.push(shot))
    if(model==='reborns' && action==='fire' && enemy.rivalFold>.5){
      assert.deepEqual(shots.slice(first).map(shot=>shot.gnPort),[1,2,3,4])
      assert.equal(new Set(shots.slice(first).map(shot=>shot.x)).size,4)
    }
    if (action === 'mark') {
      if (!marks) assert.equal(shots.length, weapons[model][2], model)
      assert.equal(enemy.rivalStrike.weapon, weapons[model][1])
      marks++
    }
    if (action === 'impact') {
      const strike = enemy.rivalStrike
      impacts++
      if (strike.weapon === 'melee') assert.ok(Math.abs(enemy.x - strike.x) < .01)
      if (strike.weapon === 'dragoons' && model==='strikeFreedom') {
        const pods = rivalPods(enemy, strike).pods
        assert.equal(pods.length, 8)
        assert.ok(pods.every(p => p.flash > 0 && p.tx === pilot.x && p.ty === pilot.y))
        assert.equal(new Set(pods.map(p => p.x)).size, 8)
      }
    }
    if (action === 'fire') volleys++
    assert.ok(Number.isFinite(enemy.x + enemy.y))
  }
  assert.ok(volleys >= 3 && shots.every(s => Number.isFinite(s.vx + s.vy)))
  const melee = ['ooRaiser','epyon','godGundam','spiegel','infiniteJustice'].includes(model)
  assert.ok(melee ? marks >= 6 : weapons[model] ? marks >= 2 : marks === 0, model)
  assert.ok(impacts >= marks - 1)
  assert.ok(shots.every(s => s.rivalId === enemy.id))
  if (weapons[model]) {
    assert.ok(shots.every(s => s.kind === weapons[model][0] && s.damage === 1 && s.vy > 0), model)
    if (model === 'epyon') assert.deepEqual(shots.slice(0,3).map(s=>s.angle), [-.64,.64,0])
  }
  beginRivalExit(enemy)
  assert.equal(activeRival([enemy]), undefined)
  assert.equal(enemy.rivalVolley ?? enemy.rivalStrike ?? enemy.rivalEpyon, undefined)
  let elapsed = 0
  while (advanceRivalExit(enemy, 1/60)) {
    elapsed += 1/60
    assert.ok(elapsed < RIVAL_EXIT_SECONDS)
  }
  assert.ok(elapsed > 1 && enemy.y < -30 && enemy.vy < 0 && enemy.hp === 0)
}

for (const dt of [1/24, 1/60, 1/120]) for (const lift of [undefined, 3]) {
  const enemy = challenger('epyon')
  const pilot = {x: 40, y: 82}
  const warnings = []
  let impacts = 0, locked, impactTime
  for (let elapsed = 0; elapsed < 12; elapsed += dt) {
    const action = advanceRival(enemy, pilot, [], dt, 1, 80, () => {}, lift)
    if (action === 'mark') {
      assert.equal(impacts, warnings.length)
      const packet = JSON.parse(JSON.stringify(compactMotion(cloneEnemy(enemy))))
      assert.equal(packet.rival, 'epyon')
      locked = packet.rivalStrike
      assert.equal(locked.index, impacts)
      assert.equal(locked.x, pilot.x)
      assert.equal(locked.lift, lift)
      warnings.push(locked.warning)
      pilot.x = pilot.x === 40 ? 60 : 40
    } else if (action === 'impact') {
      const mark = enemy.rivalStrike
      assert.equal(locked.x, mark.x)
      assert.ok(mark.age >= locked.warning && mark.age < locked.warning + dt)
      assert.equal(mark.reach, 0)
      assert.ok(enemy.y < 40 && Math.abs(enemy.x - locked.fromX) > .1)
      assert.equal(enemy.rivalEpyon.move, 3 + impacts)
      assert.equal(enemy.rivalEpyon.x, locked.x)
      assert.equal(enemy.rivalEpyon.y, locked.y)
      assert.ok(enemy.rivalEpyon.fired && enemy.rivalEpyon.phase >= .54)
      assert.equal(strikeHits(mark, pilot, lift), false)
      assert.ok(strikeHits(mark, locked, lift))
      const outside = RIVAL_RADIUS + .1
      assert.ok(!strikeHits(mark, {...locked, y: locked.y + outside}, (lift ?? 0) + outside * .32))
      impacts++
      impactTime = elapsed
    } else if (impacts === 3 && elapsed > impactTime + 1.5) break
    else if (warnings.length) assert.equal(action, undefined)
  }
  assert.deepEqual(warnings, [1.05, .87, .75])
  assert.equal(impacts, 3)
  assert.equal(enemy.rivalStrike, undefined)
}
// The hostile arc has a mirrored ridge. A wide cut can hit either pilot
// once, and leaves the hollow behind the crest safe.
const slash = { x: 50, y: 72, angle: 0, epyonAge: .3, radius: 5.4, rivalId: 7 }
const arc = epyonWave(slash).update(slash, 440, 800, false, false)
assert.ok(arc.hit({ id: 0, x: 50, y: 74, radius: 1 }))
assert.ok(!arc.hit({ id: 0, x: 50, y: 74, radius: 1 }))
assert.ok(arc.hit({ id: 1, x: 70, y: 68, radius: 1 }))
assert.ok(!arc.hit({ id: 2, x: 50, y: 67, radius: 1 }))
const actor = challenger('godGundam')
const mark = {weapon: 'melee', index: 0, x: 20, y: 82, fromX: 50, fromY: 22, age: .8, reach: 0, warning: 1}
const first = {...actor, rivalStrike: mark}
const second = {...actor, rivalStrike: {...mark, age: 1, reach: 1}}
const halfway = interpolateEnemyVisual(first, second, .5)
assert.equal(halfway.rivalStrike.age, .9)
assert.equal(halfway.x, 35)
assert.equal(interpolateEnemyVisual(first, second, 1.5).x, 20)
const next = {...actor, rivalStrike: {...mark, x: 70, index: 1, age: 0}}
assert.deepEqual(interpolateEnemyVisual(second, next, .5).rivalStrike, next.rivalStrike)
const dodger = challenger('fast')
dodger.y = 23
advanceRival(dodger, {x: 50,y: 80}, [{x: 50,y: 33,vx: 0,vy: -30,radius: 1}], 1/60, 1, 80, () => {})
assert.ok(Math.abs(dodger.vx) > 0 && dodger.fireCooldown > 0)
// Cover one flank during an incoming volley. Choose the other side,
// including with the positions reversed, at different simulation rates.
for (const dt of [1/24, 1/60, 1/120]) for (const side of [-1, 1]) {
  const pilot = { x: 50, y: 82 }
  const e = challenger('epyon')
  e.y = 24
  const shots = [0, 12, 18, 23].map(offset => ({x: 50 + side * offset, y: 51, vx: 0, vy: -82, radius: 2}))
  for (let t = 0; t < .34; t += dt) {
    const x = e.x, y = e.y
    advanceRival(e,pilot,shots,dt,1,80,()=>{})
    assert.ok(Math.abs(e.x - x) <= 75*dt+.01 && Math.abs(e.y-y) <= 36*dt+.01)
    for (const shot of shots) shot.y += shot.vy * dt
  }
  assert.ok((e.x - 50) * side < -12, 'should evade the covered flank')
  assert.ok(e.fireCooldown > .5, 'cannot chain dodges without recovery')
  const b = challenger('wingGundam')
  b.y = 22
  for (let t = 0; t < .4; t += dt)
    advanceRival(b,pilot,[],dt,1,80,()=>{},undefined,undefined,{ ...pilot, dx: 0, up: 0, lift: 0 })
  assert.ok(Math.abs(b.x - 50) > 14 && b.fireCooldown > 0, 'escape a co-op beam')
}
const track = getRaidBgmTrack(2, 'rival', null)
assert.ok(RAID_SOUNDTRACK_URLS.includes(track) && track.endsWith('/redshift-duel.ogg'))
assert.notEqual(track, getRaidBgmTrack(2, 'boss', 'squid'))
assert.notEqual(track, getRaidBgmTrack(2, 'combat', null))
console.log('Verified rival pairings, recurring encounters, all 16 opponents, playable weapons, route selection, co-op dodges, locked strikes, retreat and duel music.')
