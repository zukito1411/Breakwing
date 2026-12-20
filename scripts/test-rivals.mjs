import assert from 'node:assert/strict'
import { build } from 'esbuild'

const bundle = await build({
  stdin: { resolveDir: process.cwd() + '/src/components/games/raid', contents: `
    export * from './rivals'
    export { SHIP_OPTIONS } from './constants'
    export { enemyHullKey } from './enemyHulls'
    export { compactMotion, cloneEnemy, interpolateEnemyVisual } from './network'
    export { getRaidBgmTrack, RAID_SOUNDTRACK_URLS } from './raidSoundtrack'
  ` },
  bundle: true, write: false, platform: 'browser', format: 'esm',
  define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' },
})
const { SHIP_OPTIONS, rivalModel, RivalRoute, equipRival, advanceRival, activeRival,
  strikeHits, RIVAL_RADIUS, enemyHullKey, compactMotion, cloneEnemy, interpolateEnemyVisual, getRaidBgmTrack,
  RAID_SOUNDTRACK_URLS } = await import('data:text/javascript;base64,' +
  Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

const pairs = [['wingGundam','epyon'], ['spiegel','godGundam'], ['infiniteJustice','strikeFreedom']]
for (const [a,b] of pairs) {
  assert.equal(rivalModel(a), b)
  assert.equal(rivalModel(b), a)
}
const rollAll = (pilot, count) => new Set(Array.from({ length: count },
  (_, i) => rivalModel(pilot, () => (i + .5) / count)))
assert.deepEqual(rollAll('ooRaiser', 6), new Set(pairs.flat()))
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
  assert.equal(enemy.hp, 215)
  assert.equal(activeRival([enemy]), enemy)
  assert.equal(activeRival([{...enemy, hp: 0}]), undefined)
  return enemy
}
for (const model of [...ships, ...pairs.flat()]) {
  const enemy = challenger(model)
  const pilot = {x: 50, y: 82}
  const shots = []
  let marks = 0, volleys = 0
  for (let i = 0; i < 60 * 22; i++) {
    const action = advanceRival(enemy, pilot, [], 1/60, 1, 80, shot => shots.push(shot))
    if (action === 'mark') marks++
    if (action === 'fire') volleys++
    assert.ok(Number.isFinite(enemy.x + enemy.y))
  }
  assert.ok(volleys >= 3 && shots.every(s => Number.isFinite(s.vx + s.vy)))
  const melee = ['epyon','godGundam','spiegel','infiniteJustice'].includes(model)
  assert.ok(melee ? marks >= 6 : marks === 0, model)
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
      assert.ok(Math.abs(enemy.x - locked.x) < .01)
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
const actor = challenger('epyon')
const mark = {index: 0, x: 20, y: 82, fromX: 50, fromY: 22, age: .8, reach: 0, warning: 1}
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
assert.ok(dodger.vx < 0 && dodger.fireCooldown > 0)
const track = getRaidBgmTrack(2, 'rival', null)
assert.ok(RAID_SOUNDTRACK_URLS.includes(track) && track.endsWith('/redshift-duel.ogg'))
assert.notEqual(track, getRaidBgmTrack(2, 'boss', 'squid'))
assert.notEqual(track, getRaidBgmTrack(2, 'combat', null))
console.log('Verified rival pairings, recurring encounters, all 14 opponents, evasions, co-op marks, strike windows and duel music.')
