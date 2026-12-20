import assert from 'node:assert/strict'
import { Worker as Thread } from 'node:worker_threads'
import { build } from 'esbuild'
import { BoxGeometry, BufferAttribute, Matrix4 } from 'three'

// Run the actual worker message handlers, including ArrayBuffer transfers.
const dir = process.cwd() + '/src/components/games/raid'
async function bundle(contents, format) {
  const result = await build({ stdin: { contents, resolveDir: dir }, format, bundle: true,
    write: false, platform: 'node', define: { 'import.meta.url': '"file:///raid/"' } })
  return result.outputFiles[0].text
}
const sources = new Map()
for (const file of ['planetBake.worker.ts', 'hullFracture.worker.ts']) {
  sources.set('/raid/' + file, await bundle(`
    const { parentPort } = require('node:worker_threads')
    globalThis.self = { postMessage: (value, transfer) => parentPort.postMessage(value, transfer) }
    require('./${file}')
    parentPort.on('message', data => self.onmessage({data}))
  `, 'cjs'))
}
const active = new Set()
const errors = []
globalThis.Worker = class {
  constructor(url) {
    this.thread = new Thread(sources.get(url.pathname), { eval: true })
    this.thread.on('message', data => this.onmessage({data}))
    this.thread.on('error', error => { errors.push(error); this.onerror(error) })
    active.add(this)
  }
  postMessage(data, transfer) { this.thread.postMessage(data, transfer) }
  terminate() { active.delete(this); void this.thread.terminate() }
}
const api = await bundle(`
  export * from './preparePlanets'
  export * from './planetBake'
  export * from './hullFracture'
  export * from './hullFractureQueue'
`, 'esm')
const { preparePlanets, bakePlanets, packGeometry, fractureHulls, HullFractureQueue } =
  await import('data:text/javascript;base64,' + Buffer.from(api).toString('base64'))

const gradients = () => ({
  pelagic: new Uint8ClampedArray(1024 * 512 * 4).fill(112),
  cinder: new Uint8ClampedArray(1024 * 512 * 4).fill(58),
  needsGround: false,
})
const queue = new HullFractureQueue()
try {
  const abort = new AbortController()
  const input = gradients()
  const planets = await preparePlanets(() => input, abort.signal)
  assert.equal(input.pelagic.byteLength, 0)
  assert.equal(active.size, 0)
  assert.equal(planets.pelagic.ground, undefined)
  assert.deepEqual(planets, bakePlanets(gradients()))
  const retired = preparePlanets(gradients, abort.signal)
  abort.abort()
  assert.equal(await retired, undefined)
  assert.equal(active.size, 0)

  const hull = new BoxGeometry(12, 22, 3, 5, 6, 2)
  const count = hull.attributes.position.count
  hull.setAttribute('raidFinish', new BufferAttribute(new Uint8Array(count * 4).fill(111), 4, true))
  hull.setAttribute('raidOcclusion', new BufferAttribute(new Uint8Array(count * 4), 4, true))
  const matrix = new Matrix4().makeTranslation(3, 1, 2)
  const data = { min: [-3, -10, .5], max: [9, 12, 3.5],
    meshes: [hull, hull.toNonIndexed()].map(mesh => ({ geometry: packGeometry(mesh), matrix: matrix.toArray() })) }
  // Different placements can reference one shared source geometry.
  data.meshes.push({ geometry: data.meshes[0].geometry, matrix: new Matrix4().toArray() })
  const original = structuredClone(data)
  const expected = fractureHulls(data)
  const [first, second] = await Promise.all([queue.build(data), queue.build({ ...data, meshes: [] })])
  assert.deepEqual(data, original, 'live buffers changed or detached')
  assert.deepEqual(first, expected)
  assert.deepEqual(second, [])
  assert.equal(first[0].attributes.position.array[0] - first[2].attributes.position.array[0], 3)
  assert.equal(first[0].attributes.raidOcclusion, undefined)
  assert.ok(first[0].attributes.raidFinish.normalized)
  assert.deepEqual(first[0].groups, hull.groups)
  for (const geometry of first) {
    const attributes = geometry.attributes
    assert.equal(geometry.index.length, hull.index.count)
    assert.equal(attributes.raidBreakPivot.array.length, attributes.position.array.length)
    assert.ok(attributes.raidBreakMotion.array.every(Number.isFinite))
    assert.ok(attributes.raidBreakSpin.array.every(Number.isFinite))
    assert.ok(geometry.index.every(i => i * 3 < attributes.position.array.length))
  }
  assert.equal(active.size, 1)
  const late = queue.build(data)
  queue.stop()
  assert.equal(await late, undefined)
  assert.equal(active.size, 0)
  assert.deepEqual(errors, [])
  // A blocked worker must still produce complete geometry.
  globalThis.Worker = class { constructor() { throw new Error('unavailable') } }
  assert.deepEqual(await queue.build(data), expected)
  assert.deepEqual(data, original)
  console.log('Planet textures, terrain buffers, fragment geometry, transfer ownership, cancellation and fallback passed.')
} finally {
  queue.stop()
  for (const worker of active) worker.terminate()
}
