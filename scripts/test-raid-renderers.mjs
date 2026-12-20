import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Exercise the real lease manager with deterministic clocks and fake GL
// contexts. The production browser check also compares the live canvases.
const bundle = await build({
  entryPoints: ['src/components/games/raid/raidRenderers.ts'],
  write: false, bundle: true, format: 'esm',
  plugins: [{ name: 'renderer-fixture', setup(api) {
    api.onResolve({filter:/^\.\/(carrierAssets|background|threeShipPresentation|liveHullAssets|sectorPreparation)$/},
      ({path}) => ({path, namespace:'fixture'}))
    api.onLoad({filter:/.*/,namespace:'fixture'}, () => ({ contents: `
      export class ThreeShipPresentation {
        reusable = true
        prepared = new Set()
        init() { return Promise.resolve(true) }
        prepareHull(key) { this.prepared.add(key) }
        attach(host) { this.host = host }
        detach() { this.host = null }
        destroy() { this.reusable = false }
      }
      export class PixiRaidBackground extends ThreeShipPresentation {}
      export const preloadCarrierAssets = async () => {}
      export const loadHull = async () => {}, trimHullAssets = () => {}
      export const crewHulls = crew => new Set(crew), entryHulls = (_, mode, trial) => trial ? ['target'] : ['scout']
    ` }))
  } }],
})
const { mountInspection, mountRaid, warmMenuFlight } = await import('data:text/javascript;base64,' +
  Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const timers = new Map()
let id = 0
globalThis.window = Object.assign(new EventTarget(), {
  setTimeout(run, ms) { timers.set(++id,{run, ms}); return id },
  clearTimeout(key) { timers.delete(key) },
})
globalThis.document = Object.assign(new EventTarget(), { hidden: false, createElement: () => ({}) })
const advance = async ms => {
  for (const [key, timer] of [...timers]) if (timer.ms <= ms) {
    timers.delete(key)
    timer.run()
  }
  await new Promise(resolve => setImmediate(resolve))
}
const mount = () => mountRaid({}, {}, () => assert.fail('Unexpected renderer error'))
warmMenuFlight('cancelled', 'training')()
await advance(1000)
assert.equal(timers.size, 0)
warmMenuFlight('rocket', 'training')
await advance(1000)
const first = mount()
assert.ok(await first.ready)
assert.deepEqual([...first.ships.prepared], ['rocket', 'target'])
const inspection = mountInspection({}, () => {})
assert.notEqual(first.ships, inspection.ships)
inspection.release()
first.release()
assert.equal(first.ships.host, null)
const repeat = mount()
first.release()
assert.ok(await repeat.ready)
assert.equal(first.ships, repeat.ships)
assert.equal(first.background, repeat.background)
document.hidden = true
document.dispatchEvent(new Event('visibilitychange'))
await advance(20000)
assert.equal(inspection.ships.reusable, false)
assert.equal(repeat.ships.reusable, true)
repeat.release()
await advance(20000)
assert.equal(repeat.ships.reusable, false)
assert.equal(repeat.background.reusable, false)

document.hidden = false
warmMenuFlight('fast', 'campaign')
await advance(1000)
const stale = mount()
assert.deepEqual([...stale.ships.prepared], ['fast', 'scout', 'mesiahBlack'])
stale.release()
const live = mount()
assert.equal(await stale.ready, false)
assert.equal(await live.ready, true)
live.background.reusable = false
live.release()
const replacement = mount()
assert.notEqual(replacement.ships, live.ships)
assert.ok(await replacement.ready)
replacement.release()
await advance(180000)
assert.equal(replacement.ships.reusable, false)
assert.equal(timers.size, 0)
console.log('Warm reuse, stale callbacks, inspection isolation, context loss and idle retirement passed.')
