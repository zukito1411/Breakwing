import assert from 'node:assert/strict'
import { build } from 'esbuild'

const bundle = await build({
  stdin: { resolveDir: process.cwd() + '/src/components/games/raid', contents: `
    export * from './sectorPreparation'
    export { normalEnemyHullKey, ENEMY_HULL_KEYS } from './enemyHulls'
    export { LEGACY_FIGHTER_COUNT } from './stageEncounters'
  ` },
  bundle: true, write: false, format: 'esm', platform: 'browser',
  define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false' },
})
const { crewHulls, entryHulls, sectorBosses, sectorHulls, streamSector, normalEnemyHullKey,
  LEGACY_FIGHTER_COUNT, ENEMY_HULL_KEYS } = await import('data:text/javascript;base64,' +
  Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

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

const jobs = new Map()
let id = 0
globalThis.window = {
  requestIdleCallback(run) { jobs.set(++id, run); return id },
  cancelIdleCallback(key) { jobs.delete(key) },
}
const loaded = []
const ships = { reusable:true, prepareHull: async key => { loaded.push(key) } }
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
await tick()
assert.deepEqual(loaded, ['terrain'])
cancel()
assert.equal(jobs.size, 0)
streamSector(ships, sky, 3, 'bossRush', null, 15)
while (jobs.size) await tick()
assert.deepEqual(loaded.slice(1), ['final', ...sectorHulls(3, 'bossRush', 15)])
console.log('Entry ships, campaign, endless, custom routes, idle admission and cancellation passed.')
