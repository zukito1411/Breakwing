import assert from 'node:assert/strict'
import { build } from 'esbuild'

const bundle = await build({
  stdin: { resolveDir: process.cwd() + '/src/components/games/raid', contents: `
    export * from './sectorPreparation'
    export { normalEnemyHullKey, ENEMY_HULL_KEYS } from './enemyHulls'
    export { shouldRecoverBeforeEndlessBoss } from './carrierRecovery'
    export { enemyHullKey } from './enemyHulls'
    export { LEGACY_FIGHTER_COUNT } from './stageEncounters'
  ` },
  bundle: true, write: false, format: 'esm', platform: 'browser',
  define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' },
})
const { flightHulls, prepareFlightHulls, canStreamSector, crewHulls, entryHulls, sectorBosses, sectorHulls, streamSector, normalEnemyHullKey,
  LEGACY_FIGHTER_COUNT, ENEMY_HULL_KEYS, prepareCarrierEncounter, shouldRecoverBeforeEndlessBoss, enemyHullKey } = await import('data:text/javascript;base64,' +
  Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

const flight = { launching: false, recovering: false, bossTimer: 30 }
for (const raidMode of ['campaign', 'endless']) {
  const game = { raidMode, phase: 'playing', stageClear: 0 }
  assert.ok(canStreamSector(game, flight))
  for (const phase of ['select', 'briefing', 'paused', 'gameover', 'victory'])
    assert.ok(!canStreamSector({ ...game, phase }, flight))
  assert.ok(!canStreamSector(game, { ...flight, launching: true }))
  assert.ok(!canStreamSector(game, { ...flight, recovering: true }))
  assert.ok(!canStreamSector({ ...game, stageClear: 2 }, flight))
  assert.equal(canStreamSector(game, { ...flight, bossTimer: 0 }), raidMode === 'campaign')
}
for (const phase of ['briefing', 'playing'])
  assert.ok(canStreamSector({ raidMode: 'bossRush', phase, stageClear: 0 }, { ...flight, launching: true }))

assert.deepEqual([...crewHulls(['rocket'])], ['rocket'])
assert.deepEqual([...crewHulls(['dreadnoughtElite', 'mesiahWhite', 'rocket'])],
  ['dreadnoughtElite', 'mesiahWhite', 'rocket', 'spaceEt', 'mesiahRaptorWhite'])
assert.deepEqual(entryHulls(1, 'campaign', true), [normalEnemyHullKey(0)])
assert.deepEqual(entryHulls(1, 'campaign', false), [normalEnemyHullKey(LEGACY_FIGHTER_COUNT)])
assert.deepEqual(entryHulls(16, 'campaign', false), ['devilGundamHull'])
assert.deepEqual(sectorBosses(5, 'bossRush').map(b => b.stage), [5,10])
assert.deepEqual(sectorBosses(3, 'bossRush', 8).map(b => b.stage), [3,8])
assert.deepEqual(sectorBosses(8, 'bossRush', null).map(b => b.stage), [8])
assert.ok(sectorHulls(3, 'bossRush', 8).includes(entryHulls(8, 'bossRush', false)[0]))
assert.ok(sectorHulls(15, 'campaign').includes('devilGundamHull'))
assert.ok(!sectorHulls(1, 'campaign').includes('devilGundamHull'))
assert.ok(sectorBosses(9, 'endless').some(b => b.kind === 'final'))
const playable = ['fighterJade','fighterViolet','rocket','gatling','mesiahBlack','dreadnought','devilGundamHull']
for (const mode of ['campaign','endless','bossRush']) {
  for (let stage = 1; stage <= 15; stage++) {
    const keys = sectorHulls(stage, mode)
    assert.equal(keys.length, new Set(keys).size)
    for (const key of keys) assert.ok(ENEMY_HULL_KEYS.includes(key) || playable.includes(key), key)
  }
}

// Ordinary bosses can arrive directly. Interceptions wait for a real roll.
for (const stage of [1, 4, 5, 9, 10, 13, 15, 16, 30]) {
  const keys = sectorHulls(stage, 'endless')
  for (const { kind } of sectorBosses(stage, 'endless')) {
    const key = enemyHullKey({ isBoss: true, bossKind: kind, bossArtStage: stage })
    // Super and carrier share the stage 13 model from that point onward.
    if (kind === 'super' && stage >= 13) continue
    assert.equal(keys.includes(key), !shouldRecoverBeforeEndlessBoss(kind), stage + ' ' + kind)
  }
}

// Every encounter up to the next dock should use the existing GPU pool.
for (const [start, end] of [[1,4], [5,9], [10,14], [15,15]]) {
  const set = flightHulls(start, 'campaign')
  assert.ok(set.length <= 29, 'reserve room for pilots on low-memory devices')
  for (let stage = start; stage <= end; stage++) {
    assert.ok(set.includes(entryHulls(stage, 'bossRush', false)[0]))
    for (const key of sectorHulls(stage, 'campaign'))
      if (stage < end || !key.endsWith('Hull')) assert.ok(set.includes(key), key)
  }
  assert.ok(!set.includes(end === 15 ? 'devilGundamHull' : entryHulls(end + 1, 'bossRush', false)[0]))
}
assert.deepEqual(flightHulls(1, 'bossRush'), [])
for (let stage = 1; stage <= 30; stage++) {
  const keys = flightHulls(stage, 'endless')
  assert.ok(keys.length <= 29)
  for (const key of sectorHulls(stage, 'endless')) assert.ok(keys.includes(key))
}
const jobs = new Map()
const delays = []
let id = 0
globalThis.window = {
  setTimeout(run, ms) { delays.push(ms); jobs.set(++id, run); return id },
  clearTimeout(key) { jobs.delete(key) },
  requestIdleCallback(run) { jobs.set(++id, run); return id },
  cancelIdleCallback(key) { jobs.delete(key) },
}
const loaded = []
const ships = { reusable:true, hasPreparedHull: () => false, prepareHull: async key => { loaded.push(key) } }
const sky = { reusable:true, prepareTerrain: async () => { loaded.push('terrain') },
  prepareScenery: async group => { loaded.push(group) } }
async function tick() {
  const [key, run] = jobs.entries().next().value
  jobs.delete(key)
  run()
  await new Promise(resolve => setImmediate(resolve))
}
const cancel = streamSector(ships, sky, 4, 'campaign')
assert.equal(jobs.size, 1)
assert.ok(delays[0] >= 1000)
await tick()
assert.deepEqual(loaded, [], 'the timer must still yield to the idle queue')
await tick()
assert.deepEqual(loaded, ['terrain'])
cancel()
assert.equal(jobs.size, 0)
streamSector(ships, sky, 3, 'bossRush', null, 15)
while (jobs.size) await tick()
assert.deepEqual(loaded.slice(1), ['final', ...sectorHulls(3, 'bossRush', 15)])
loaded.length = 0
const cancelIdle = streamSector(ships, sky, 1, 'endless')
await tick()
cancelIdle()
assert.equal(jobs.size, 0)

delete window.requestIdleCallback
streamSector(ships, sky, 1, 'endless', 'godGundam')
while (jobs.size) await tick()
assert.deepEqual(loaded, sectorHulls(1, 'endless'), 'no speculative terrain, scenery or assist')
assert.ok(delays.slice(-loaded.length).every(ms => ms >= 200), 'fallback timers must also pace uploads')

for (const [kind, expected] of [
  ['devil', ['devilGundamHull', 'final', 'godGundam']],
  ['snake', ['serpentGuardianHull', 'terrain']],
  ['squid', ['abyssSquidHull', 'terrain']],
  ['super', ['commandHull13']],
  ['final', [entryHulls(15, 'bossRush', false)[0], 'final']],
]) {
  loaded.length = 0
  await prepareCarrierEncounter(ships, sky, 1, kind, 'godGundam')
  assert.deepEqual(loaded, expected)
}

const warm = new Set(['rocket'])
const progress = []
let inFlight = 0
const cached = { reusable: true, hasPreparedHull: key => warm.has(key), prepareHull: async key => {
  assert.ok(!warm.has(key))
  assert.ok(++inFlight <= 2)
  await Promise.resolve()
  warm.add(key)
  inFlight--
} }
await prepareFlightHulls(cached, 1, 'endless', () => true, pct => progress.push(pct))
assert.equal(progress.at(-1), 100)
assert.equal(progress.length, flightHulls(1, 'endless').length)
streamSector(cached, sky, 1, 'endless', null, null, true)
assert.equal(jobs.size, 0, 'preflight left follow-up uploads during live combat')
await prepareFlightHulls(cached, 1, 'endless', () => true, () => assert.fail('warm restart'))
let active = true
const cancelled = []
await prepareFlightHulls({ ...ships, prepareHull: async key => { cancelled.push(key); active = false } },
  1, 'campaign', () => active, () => {})
assert.equal(cancelled.length, 1)
let release
const slow = { reusable: true, hasPreparedHull: () => false, prepareHull: () => new Promise(resolve => { release = resolve }) }
const stop = streamSector(slow, sky, 1, 'endless')
await tick()
assert.equal(jobs.size, 0)
stop()
release()
await new Promise(resolve => setImmediate(resolve))
assert.equal(jobs.size, 0, 'a late model completion must not restart the queue')
console.log('Entry ships, campaign, Endless interceptions, custom routes, paced loading and cancellation passed.')
