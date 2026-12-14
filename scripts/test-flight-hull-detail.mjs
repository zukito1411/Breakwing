import './test-interceptor-frames.mjs'
import './test-flight-outlines.mjs'
import { readHull } from './flight-geometry.mjs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './flightHullDetail'
               export * from './hullOcclusionBake'
               export * from './hullFairing'
               export * from './airframeDesigns'
               export * from './hostileDesigns'
               export * from './enemyHulls'
               export * from './mobHullDesigns'`,
    resolveDir: process.cwd() + '/src/components/games/raid',
  },
  bundle: true, platform: 'node', format: 'esm', write: false,
})
const { projectHull, buildFlightDetails, fairHull, sculptFlight, sculptHostile, MOB_HULL_DESIGNS, ENEMY_HULL_SPECS, enemyHullKey } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

function readLander(path) {
  const { position: points, index } = readHull(path)
  const before = points.slice()
  fairHull(points, index, true)
  assert.ok(points.every((v,i) => Math.abs(v-before[i])<1.81))
  return projectHull(points, index)
}

// Original GLBs shipped in Android 1.0.153 (262a3b6).
const cruise = {
  graceFlyby: 'f02bdb3c325a102496977d74c06bac8dbda2663733b5dbdd23753a5a69790912',
  rockyFlyby: '99112ccc79cbd5fffdf641bb6c7b838e776072f6ea10a9970f9a6318cb2316c1',
}
let tested = 0
for (const directory of ['public/assets/ships/models/v1', 'public/assets/ships/scenery']) {
  for (const file of readdirSync(directory).filter(file => file.endsWith('.glb'))) {
    const key = file.slice(0,-4)
    if (directory.endsWith('/v1') && !key.startsWith('coreLander')) continue
    if (directory.endsWith('/scenery')) {
      assert.equal(createHash('sha256').update(readFileSync(directory + '/' + file)).digest('hex'), cruise[key], key)
      assert.equal(buildFlightDetails(key, () => 0), undefined)
      assert.equal(sculptFlight(key, () => 0), undefined)
      tested++
      continue
    }
    const field = readLander(directory + '/' + file)
    const details = buildFlightDetails(key, field.deck)
    assert.ok(details, key + ' missing its profile')
    const { position, finish, index } = details
    const count = position.length / 3
    assert.ok(position.every(Number.isFinite), key)
    assert.equal(finish.length, 4*count)
    assert.ok(index.length > 600 && index.length <= 3*1200, key + ' detail triangle budget')
    assert.ok(index.every(id => id < count), key + ' invalid face')
    assert.ok(finish.some((v,i) => i%4 === 3 && v === 85), key + ' missing alloy')
    assert.ok(finish.some((v,i) => i%4 === 3 && v === 170), key + ' missing canopy')
    let offDeck = 0, exposed = 0, sunk = 0
    for (let i = 0; i < position.length; i += 3) {
      const surface = field.deck(position[i],position[i+1])
      if (!Number.isFinite(surface)) offDeck++
      else if (position[i+2] > surface) exposed++
      else sunk++
    }
    assert.equal(offDeck, 0, key + ' extends outside the original footprint')
    assert.ok(exposed > count*.65 && sunk > 0, key + ' did not seat against the skin')
    const hull = sculptFlight(key,field.deck)
    checkSculpt(key, hull, index.length, field.deck, field.stamp)
    field.stamp(hull.position,hull.index)
    const ao = field.shade(hull.position)
    assert.ok(ao.every(x => x >= .57 && x <= 1), key + ' invalid fitted occlusion')
    tested++
  }
}
assert.equal(tested, 6)
assert.equal(buildFlightDetails('unknown', () => 0), undefined)
console.log('Verified lander fittings and original v153 Grace and Rocky models')

function checkSculpt(key, mesh, start, deck, stamp) {
  const { position, uv, finish, index } = mesh
  const count = position.length / 3
  assert.equal(finish.length, count * 4, key)
  assert.equal(uv.length, count * 2, key)
  assert.ok(position.every(Number.isFinite) && uv.every(Number.isFinite), key)
  assert.ok(index.every(id => id < count), key)
  assert.ok(index.length / 3 > 1600 && index.length / 3 <= 9000, key + ' sculpt budget')

  // Each loft emits contiguous vertices and faces, including its end caps.
  // Every edge must have exactly one partner running in the other direction.
  const groups = []
  let end = -1
  for (let i = start; i < index.length; i += 3) {
    const face = index.subarray(i, i + 3)
    const first = Math.min(...face)
    if (first > end) groups.push({ first, ids: new Set(), edges: new Set(), faces: [] })
    const part = groups.at(-1)
    end = Math.max(end, ...face)
    part.faces.push(...face)
    for (let j = 0; j < 3; j++) {
      const a = face[j], b = face[(j + 1) % 3]
      assert.ok(a !== b && !part.edges.has(a * count + b), key + ' repeated edge')
      part.edges.add(a * count + b)
      part.ids.add(a)
    }
  }
  assert.ok(groups.length, key + ' missing sculpted components')
  for (const { first, ids, edges, faces } of groups) {
    for (const edge of edges) {
      const a = Math.floor(edge / count), b = edge % count
      assert.ok(edges.has(b * count + a), key + ' open or inverted edge')
    }
    let seated = false, raised = false
    for (const id of ids) {
      const x = position[id*3], y = position[id*3+1], z = position[id*3+2]
      const surface = deck(x,y)
      if (!Number.isFinite(surface)) continue
      const outward = z-surface
      if (outward <= 0) seated = true
      if (outward > 1) raised = true
    }
    assert.ok(raised && seated, key + ' detached or buried part ' + first)
    stamp(position, faces)
  }
}

const keys = [...Object.keys(MOB_HULL_DESIGNS), ...Array.from({ length: 15 }, (_, i) =>
  ({ 5: 'abyssSquidHull', 10: 'serpentGuardianHull', 15: 'mirageMothershipHull' })[i+1] ?? 'commandHull' + (i+1))]
// A domed reference body lets us test the ship components without a browser
// image decoder. Stamp in build order so a lens may sit on an armored ridge.
const grid = [], gridIndices = [], side = 65
for (let row=0; row<side; row++) {
  for (let col=0; col<side; col++) {
    const x=(col-32)*5, y=(row-32)*5
    grid.push(x,y,16+18*Math.exp(-((x*x+y*y)/5200)))
    const v=row*side+col
    if (row && col) gridIndices.push(v-side-1,v-side,v, v-side-1,v,v-1)
  }
}
assert.equal(enemyHullKey({ isBoss: true, bossKind: 'devil' }), null)
assert.equal(sculptHostile('devil', [1, 1], () => 0), undefined)
const bossShapes = new Set()
for (const key of keys) {
  const { deck, stamp } = projectHull(grid, gridIndices)
  const hull = sculptHostile(key, [.8, 1], deck)
  checkSculpt(key, hull, 0, deck, stamp)
  if (ENEMY_HULL_SPECS[key].family === 'normal') continue
  // A paint swap alone should never be the difference between two bosses.
  bossShapes.add(createHash('sha256').update(hull.position).digest('hex'))
  const { finish, uv } = hull
  assert.ok(finish.some((v, i) => i % 4 === 3 && v === 255 && uv[(i >> 2) * 2] >= 2),
    key + ' missing light inserts on the shell')
}
assert.equal(bossShapes.size, 20)
assert.equal(keys.length, 34)
console.log('Verified armor, lenses, attachment and triangle budgets for all 34 hostile designs')
