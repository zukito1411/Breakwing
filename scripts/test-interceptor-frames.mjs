// Exercise the same 20 frames that the admission worker builds, independently
// of the archived GLBs. Run with node scripts/test-interceptor-frames.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshStandardMaterial, Raycaster, Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
    export * from './interceptor'
    export * from './mesiahBay'
    export * from './flightKeys'
    export * from './flightFrames'
    export * from './hullOcclusionBake'
    export * from './hullLampDesigns'
  `,
    resolveDir: process.cwd() + '/src/components/games/raid',
  },
  platform: 'node',
  bundle: true,
  format: 'esm',
  write: false,
})
const { cutMesiahBay, buildInterceptor, isInterceptor, frames, projectHull, getHullLampDesign } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64')
)
const fleet = JSON.parse(readFileSync('public/assets/ships/models/v1/manifest.json', 'utf8'))
const keys = Object.keys(fleet).filter(isInterceptor)
assert.deepEqual(
  keys,
  Object.keys(fleet).filter(key => !key.startsWith('coreLander'))
)
assert.equal(keys.length, 20)
for (const k of ['rockyFlyby', 'graceFlyby', 'spiegel', 'commandHull3', 'alienHull1']) assert.ok(!isInterceptor(k))

// Check both launch paths through the actual worker geometry, double sided.
{
  const {position,index}=buildInterceptor('mesiahBlack',fleet.mesiahBlack.nozzles)
  const original=new BufferGeometry()
  original.setAttribute('position',new BufferAttribute(position,3))
  original.setIndex(new BufferAttribute(index,1))
  const before=index.slice()
  const bay=cutMesiahBay(original)
  assert.deepEqual(index,before,'the playable fighter must retain its closed hull')
  assert.ok(bay.drawRange.count < index.length && bay.drawRange.count > index.length*.5)
  const carrier=new Mesh(bay,new MeshStandardMaterial({side:DoubleSide}))
  const cast=(start,direction)=>new Raycaster(new Vector3(...start),new Vector3(...direction)).intersectObject(carrier)
  for (const x of [-8,0,8]) {
    for (const z of [-4,2,7]) assert.equal(cast([x,-200,z],[0,1,0]).length,0,'blocked recovery lane')
    for (const y of [25,50,75]) assert.equal(cast([x,y,0],[0,0,1]).length,0,'blocked launch')
  }
  for (const x of [-40,40]) assert.ok(cast([x,0,200],[0,0,-1]).length,'missing wing')
  carrier.material.dispose()
  original.dispose()
  bay.dispose()
}

function checkPanels(key, { position, index, uv, finish }) {
  const n = position.length / 3
  assert.ok(n < 65536, key + ' exceeds 16-bit vertex budget')
  assert.ok(index.length / 3 > 3000 && index.length / 3 < 9000, key + ' triangle budget')
  assert.ok(index.every(i => i < n))
  assert.ok(
    position.every(x => Number.isFinite(x) && Math.abs(x) <= 144),
    key + ' outside flight coordinates'
  )
  assert.equal(finish.length, n * 4)
  assert.equal(uv.length, n * 2)
  assert.ok(uv.every(t => t > 0 && t < 1))
  // Weld the position splits for topology checks only. A hard crease
  // must keep separate normal and UV indices on its adjacent surfaces.
  const welded = new Map(),
    ids = [],
    pairs = new Map(),
    tags = new Set()
  for (let i = 0; i < n; i++) {
    const p = position.subarray(3 * i, 3 * i + 3).join(',')
    if (!welded.has(p)) welded.set(p, welded.size)
    ids.push(welded.get(p))
    tags.add(finish[4 * i + 3])
  }
  assert.ok(welded.size < n * 0.5, key + ' has lost panel splits')
  assert.deepEqual(tags, new Set([0, 170, 255]), key + ' metal, glazing and lamps')
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    a.fromArray(position, 3 * index[i])
    b.fromArray(position, 3 * index[i + 1])
    c.fromArray(position, 3 * index[i + 2])
    assert.ok(Math.abs(a.z) + Math.abs(b.z) + Math.abs(c.z) > 0.001, key + ' equatorial plane')
    assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-8, key + ' collapsed face ' + i)
    for (let j = 0; j < 3; j++) {
      const v = ids[index[i + j]],
        w = ids[index[i + ((j + 1) % 3)]]
      const edge = Math.min(v, w) * n + Math.max(v, w)
      pairs.set(edge, (pairs.get(edge) ?? 0) + (v < w ? 1 : -1))
    }
  }
  for (const v of pairs.values()) assert.equal(v, 0, key + ' open or reversed edge')
}

let triangles = 0
for (const key of keys) {
  const registration = fleet[key],
    model = buildInterceptor(key, registration.nozzles)
  const { position, index, finish } = model
  checkPanels(key, model)
  assert.equal(model.joints.length,position.length/3*2)
  const joints=new Set(model.joints.filter((_,i)=>i%2===0))
  assert.deepEqual(joints,new Set([0,1,2,3,-3]),key+" missing actuator")
  for(let j=0;j<index.length;j+=3) {
    const part=model.joints[index[j]*2]
    assert.equal(model.joints[index[j+1]*2],part)
    assert.equal(model.joints[index[j+2]*2],part)
  }
  triangles += index.length / 3
  const field = projectHull(position, index, true)
  assert.ok(field.shade(position).every(v => v >= 0.58 - 1e-6 && v <= 1))
  for (const y of [-62, -35, 0, 24]) {
    const depth = field.underside(0, y)
    assert.ok(depth <= -8 && depth >= (key.startsWith('fast') ? -15 : -18), key + ' keel ' + y + ' ' + depth)
    assert.ok(field.deck(0, y) > 8, key + ' broken spine')
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setIndex(new BufferAttribute(new Uint16Array(index), 1))
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, new MeshStandardMaterial())
  const hit = (x, y, z, dx, dy, dz) =>
    new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz)).intersectObject(mesh, false)[0]
  const { cab, tail, shoulder } = frames[key.replace(/Elite$/, '').replace(/(Black|White)$/, '')]
  const glass = hit(0, cab[0], 180, 0, 0, -1)
  assert.equal(finish[4 * glass.face.a + 3], 170, key + ' canopy covered')
  if (tail) {
    const [x, front, rear, , height, sweep, cant] = tail
    const tips = []
    for (let i = 0; i < position.length; i += 3) if (position[i + 2] === height) tips.push(position[i + 1])
    assert.ok(Math.max(...tips) - Math.min(...tips) > 18, key + ' clipped tip')
    assert.ok(front - Math.max(...tips) >= 28, key + ' stabilizer rake')
    assert.ok(
      hit(x + cant, (front + rear - sweep * 1.37) * 0.5, 180, 0, 0, -1)?.point.z >= height - 0.01,
      key + ' reversed fin cap'
    )
  }
  for (const [x, y, z] of registration.nozzles) {
    const rear = hit(x, -180, z, 0, 1, 0)
    assert.ok(rear && Math.abs(rear.point.y - y - 10) < 0.01, key + ' misaligned exhaust')
    assert.equal(finish[4 * rear.face.a + 3], 255, key + ' blocked exhaust')
  }
  for (const [x, y, z] of registration.wing)
    assert.ok(hit(x, 180, z, 0, -1, 0)?.point.distanceTo(new Vector3(x, y, z)) < 0.01)
  for (const { u, v } of getHullLampDesign(key)) {
    assert.ok(
      [1, 0.955, 0.91, 0.865, 0.82].some(f => hit((u - 0.5) * 288 * f, (0.5 - v) * 288 * f, 180, 0, 0, -1)),
      key + ' missing lamp'
    )
  }
  // A forward ray at the outer part of each intake should pass through
  // the rim and enter the duct without striking a wing root.
  if (!key.startsWith('xwing')) {
    const [cx, y, , w] = shoulder
    for (const sign of [-1, 1]) {
      const inlet = hit(sign * (cx + 0.17 * w), 180, 5, 0, -1, 0)
      assert.ok(inlet && inlet.point.y < y - 2, key + ' blocked duct at ' + inlet?.point.y)
    }
  }
  geometry.dispose()
  mesh.material.dispose()
}
console.log(
  'Verified ' +
    keys.length +
    ' structural frames, ' +
    triangles +
    ' triangles, all exhausts, tips, apertures, lamps and surface closures'
)
