import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './flightHullDetail'
               export * from './hullOcclusionBake'`,
    resolveDir: process.cwd() + '/src/components/games/raid',
  },
  bundle: true, platform: 'node', format: 'esm', write: false,
})
const { projectHull, buildFlightDetails } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

// Same uncompressed, single indexed mesh and Y-up conversion as admission.
function readHull(path) {
  const bytes = readFileSync(path), length = bytes.readUInt32LE(12)
  const gltf = JSON.parse(bytes.subarray(20, 20+length))
  const primitive = gltf.meshes[0].primitives[0]
  function read(id) {
    const a = gltf.accessors[id], view = gltf.bufferViews[a.bufferView]
    const Type = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType]
    const components = a.type === 'VEC3' ? 3 : 1
    assert.ok(!view.byteStride || view.byteStride === components * Type.BYTES_PER_ELEMENT)
    return new Type(bytes.buffer, bytes.byteOffset + length + 28 + (view.byteOffset ?? 0) + (a.byteOffset ?? 0), a.count * components)
  }
  const points = read(primitive.attributes.POSITION).slice()
  for (let i = 0; i < points.length; i += 3) {
    const z = points[i+1]
    points[i+1] = -points[i+2]
    points[i+2] = z
  }
  return projectHull(points, read(primitive.indices))
}

let tested = 0
for (const directory of ['public/assets/ships/models/v1', 'public/assets/ships/scenery']) {
  for (const file of readdirSync(directory).filter(file => file.endsWith('.glb'))) {
    const key = file.slice(0,-4), field = readHull(directory + '/' + file)
    const details = buildFlightDetails(key, field.deck)
    assert.ok(details, key + ' missing its profile')
    const { position, finish, index } = details
    const count = position.length / 3
    assert.ok(position.every(Number.isFinite), key)
    assert.equal(finish.length, 4*count)
    assert.ok(index.length > 600 && index.length <= 3*1200, key + ' detail triangle budget')
    assert.ok(index.every(id => id < count), key + ' invalid face')
    assert.ok(finish.some((v,i) => i%4 === 3 && v === 85), key + ' missing alloy')
    if (key !== 'rockyFlyby') assert.ok(finish.some((v,i) => i%4 === 3 && v === 170), key + ' missing canopy')
    let offDeck = 0, exposed = 0, sunk = 0
    for (let i = 0; i < position.length; i += 3) {
      const surface = field.deck(position[i],position[i+1])
      if (!Number.isFinite(surface)) offDeck++
      else if (position[i+2] > surface) exposed++
      else sunk++
    }
    assert.equal(offDeck, 0, key + ' extends outside the original footprint')
    assert.ok(exposed > count*.65 && sunk > 0, key + ' did not seat against the skin')
    field.stamp(position,index)
    const ao = field.shade(position)
    assert.ok(ao.every(x => x >= .57 && x <= 1), key + ' invalid fitted occlusion')
    tested++
  }
}
assert.equal(tested, 26)
assert.equal(buildFlightDetails('unknown', () => 0), undefined)
console.log('Verified fitted meshes, footprint, finish channels and cavity visibility for all 26 flight models')
