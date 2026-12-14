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
               export * from './bossFrames'
               export * from './bossHullDesigns'
               export * from './hullLampDesigns'
               export * from './enemyHulls'`,
    resolveDir: process.cwd() + '/src/components/games/raid',
  },
  bundle: true, platform: 'node', format: 'esm', write: false,
})
const { projectHull, buildFlightDetails, fairHull, sculptFlight, sculptHostile, buildBossFrame, BOSS_HULL_DESIGNS, bossDeckElevation, getHullLampDesign, ENEMY_HULL_SPECS, enemyHullKey } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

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

const keys = Object.keys(ENEMY_HULL_SPECS)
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
  const {family,bossStage,special} = ENEMY_HULL_SPECS[key]
  if (family === 'normal') {
    const { deck, stamp } = projectHull(grid, gridIndices)
    checkSculpt(key, sculptHostile(key, [.8, 1], deck), 0, deck, stamp)
    continue
  }

  // A structural boss must never receive the old image-space ribbons.
  assert.equal(sculptHostile(key,[1,1],()=>0),undefined)
  const {position,index,finish,uv}=buildBossFrame(key)
  const count=position.length/3
  assert.ok(count<65535 && count>6000, key+' vertex budget')
  assert.ok(index.length%3===0 && index.every(i=>i<count),key+' invalid triangle')
  assert.ok(index.length/3<35000,key+' frame triangle budget')
  assert.equal(finish.length,count*4)
  assert.equal(uv.length,count*2)
  assert.ok(position.every(Number.isFinite) && uv.every(Number.isFinite), key)
  assert.ok(finish.some((v,i)=>i%4===3 && v===255),key+' missing illuminated optics')
  bossShapes.add(createHash('sha256').update(position).digest('hex'))
  const {deck,underside}=projectHull(position,index,true)
  assert.ok(deck(0,0)-underside(0,0)>45,key+' missing central mass')

  // Check cross sections away from the center, too. Flat image shells or
  // a single raised lens cannot satisfy this volume requirement.
  let thick=0
  for(let x=-135;x<=135;x+=5)for(let y=-135;y<=135;y+=5) {
    if(deck(x,y)-underside(x,y)>28)thick++
  }
  assert.ok(thick>330,key+' missing flanks or belly')
  for(const {u,v} of getHullLampDesign(key)){
    assert.ok(Number.isFinite(deck((u-.5)*288,(.5-v)*288)),key+' light outside hull')
  }
  for(const gun of BOSS_HULL_DESIGNS[bossStage]?.barrels??[]){
    const u=gun.root[0]/512,v=gun.root[1]/512
    const floor=(bossDeckElevation(BOSS_HULL_DESIGNS[bossStage],u,v)-.86*gun.radius/512)*288
    assert.ok(deck((u-.5)*288,(.5-v)*288)>=floor,key+' detached mount')
  }
  if(special==='snake'||special==='squid'||family==='elite'){
    // Each individual anatomical surface is closed, has shared vertices,
    // and has no overlaid open strip even on the reverse side.
    const edges=new Map()
    for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++){
      const a=index[i+j],b=index[i+(j+1)%3],id=Math.min(a,b)*count+Math.max(a,b)
      edges.set(id,(edges.get(id)??0)+(a<b?1:-1))
    }
    assert.ok([...edges.values()].every(n=>n===0),key+' open seam')
    if(special==='squid')for(let i=0;i<4;i++)for(const side of [-1,1]){
      const x=288*side*(.11-.027*i),y=-288*.022*i,z=.065*288
      assert.ok(underside(x,y)<z && deck(x,y)>z,'arm root outside mantle '+i)
    }
    if(special==='snake')for(const bite of [0,.25,.5,.75,1]){
      const scale=288/(.9*(1-.18*bite))
      const y=(-.2+.1*bite)*scale,z=(.135-.28)*scale
      assert.ok(underside(0,y)<z && deck(0,y)>z,'neck outside hood at bite '+bite)
    }
  }
}
assert.equal(bossShapes.size,20)
assert.equal(keys.length,34)
console.log('Verified 14 fighter hulls and 20 distinct 3D bosses, including animated sockets and ventral volume')
