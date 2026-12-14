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
               export * from './mobHullDesigns'`,
    resolveDir: process.cwd() + '/src/components/games/raid',
  },
  bundle: true, platform: 'node', format: 'esm', write: false,
})
const { projectHull, buildFlightDetails, fairHull, shapeUnderbody, sculptFlight, sculptHostile, MOB_HULL_DESIGNS } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

// Same uncompressed, single indexed mesh and Y-up conversion as admission.
function readHull(path, key, playable) {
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
  const index = new Uint32Array(read(primitive.indices))
  const before = points.slice()
  fairHull(points, index, true)
  assert.ok(points.every((v,i) => Math.abs(v-before[i])<1.81))
  const original = points.slice()
  assert.equal(shapeUnderbody(key,points), playable, key + ' underbody scope')
  let raised = 0
  for (let i = 0; i < points.length; i++) {
    if (points[i] === original[i]) continue
    assert.ok(playable && i%3 === 2 && original[i] < points[i] && points[i] < 0, key + ' changed registration or upper skin')
    if (key.startsWith('xwing')) assert.ok(Math.abs(points[i-2]) < 12, 'moved S-foil or engine')
    raised++
  }
  if (playable) assert.ok(raised, key + ' missing lower hull shaping')
  return projectHull(points, index, playable)
}

let tested = 0
for (const directory of ['public/assets/ships/models/v1', 'public/assets/ships/scenery']) {
  for (const file of readdirSync(directory).filter(file => file.endsWith('.glb'))) {
    const key = file.slice(0,-4)
    const playable = directory.endsWith('/v1') && !key.startsWith('coreLander')
    const field = readHull(directory + '/' + file, key, playable)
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
    const hull = sculptFlight(key,field.deck)
    checkSculpt(key, hull, index.length, field.deck, field.stamp, field.underside)
    field.stamp(hull.position,hull.index)
    if (playable) {
      for (const y of [-62,-35,0,24]) {
        const z = field.underside(0,y)
        assert.ok(z <= -8 && z >= (key.startsWith('fast') ? -15 : -18), key + ' keel depth at ' + y + ' is ' + z)
      }
    }
    const ao = field.shade(hull.position)
    assert.ok(ao.every(x => x >= .57 && x <= 1), key + ' invalid fitted occlusion')
    tested++
  }
}
assert.equal(tested, 26)
assert.equal(buildFlightDetails('unknown', () => 0), undefined)
console.log('Verified fitted meshes, footprint, finish channels and cavity visibility for all 26 flight models')

// A closed mesh can still fold back on itself at a recessed hinge or grille.
// Faces lying on an extreme plane must point away from the section.
function checkCaps(key, position, ids, faces) {
  for (let axis = 0; axis < 3; axis++) {
    const coords = Array.from(ids, id => position[id*3+axis])
    const lo = Math.min(...coords), hi = Math.max(...coords)
    const u = (axis+1)%3, v = (axis+2)%3
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i]*3, b = faces[i+1]*3, c = faces[i+2]*3
      const plane = position[a+axis]
      if ((plane !== lo && plane !== hi) || position[b+axis] !== plane || position[c+axis] !== plane) continue
      const area = (position[b+u]-position[a+u])*(position[c+v]-position[a+v])
                 - (position[b+v]-position[a+v])*(position[c+u]-position[a+u])
      assert.ok(plane === lo ? area < 0 : area > 0, key + ' inverted cap at ' + faces[i])
    }
  }
}

function checkSculpt(key, mesh, start, deck, stamp, underside) {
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
  let plates = 0, fins = 0
  for (const { first, ids, edges, faces } of groups) {
    for (const edge of edges) {
      const a = Math.floor(edge / count), b = edge % count
      assert.ok(edges.has(b * count + a), key + ' open or inverted edge')
    }
    const lower = underside && [...ids].every(id => position[id*3+2] < 0)
    if (lower) {
      checkCaps(key, position, ids, faces)
      plates++
    }
    let seated = false, raised = false
    for (const id of ids) {
      const x = position[id*3], y = position[id*3+1], z = position[id*3+2]
      const surface = lower ? underside(x,y) : deck(x,y)
      if (!Number.isFinite(surface)) continue
      const outward = lower ? surface-z : z-surface
      if (outward <= 0) seated = true
      if (outward > 1) raised = true
    }
    assert.ok(raised && seated, key + ' detached or buried part ' + first)
    if (underside && !key.startsWith('xwing')) {
      const crown = Math.max(...Array.from(ids,id => position[id*3+2]))
      if (crown >= 48) {
        checkCaps(key, position, ids, faces)
        const tips = [...ids].filter(id => position[id*3+2] === crown).map(id => position[id*3+1])
        assert.ok(Math.max(...tips)-Math.min(...tips) >= 18, key + ' missing flat stabilizer tip')
        const root = Math.max(...Array.from(ids,id => position[id*3+1]))
        assert.ok(root - Math.max(...tips) >= 30, key + ' missing stabilizer sweep')
        fins++
      }
    }
    stamp(position, faces)
  }
  if (underside) {
    assert.equal(plates, 6, key + ' needs a keel, hatch, paired engine and wing plates')
    assert.equal(fins, /^(gatling|spaceEt)/.test(key) ? 1 : key.startsWith('xwing') ? 0 : 2, key + ' stabilizers')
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
for (const key of keys) {
  const { deck, stamp } = projectHull(grid, gridIndices)
  checkSculpt(key, sculptHostile(key, [.8, 1], deck), 0, deck, stamp)
}
assert.equal(keys.length, 34)
console.log('Verified armor, lenses, attachment and triangle budgets for all 34 hostile designs')
